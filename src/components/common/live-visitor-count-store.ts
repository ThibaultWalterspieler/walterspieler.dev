import {
  LIVE_VISITORS_URL,
  parseLiveVisitorMessage,
  reconnectDelayMs,
} from "@/lib/live-visitors";

/*
  One browser, one connection: the count is of visitors, not of tabs. The tabs
  of a browser queue for a Web Lock; the one holding it keeps the WebSocket
  and passes each count to the others over a BroadcastChannel. No identifier
  is stored for this.

  A tab queues only while it is visible, and leaves the moment it is hidden:
  a browser may suspend a hidden tab without running another line of it, and
  a suspended tab holding the lock would leave the visible ones without a
  count. The presence Worker waits before telling the others about a
  departure, so switching tabs or reloading does not make the count dip.
*/
const LOCK_NAME = "live-visitor-count";

// The presence Worker drops a connection silent for 60s (presence.ts).
const PING_EVERY_MS = 20_000;

// A network that died without closing the socket (Wi-Fi to cellular, sleep)
// leaves it "open" for minutes: an unanswered ping is how we find out.
const PONG_DUE_WITHIN_MS = 10_000;

let count: number | null = null;
const listeners = new Set<() => void>();

let channel: BroadcastChannel | undefined;
let leave: AbortController | undefined;
let isWatchingPage = false;

const setCount = (next: number | null) => {
  if (next === count) return;

  count = next;
  listeners.forEach((listener) => listener());
};

// Resolves when `signal` aborts: the Web Lock is held for as long as this runs.
const holdConnection = (url: string, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    let socket: WebSocket | undefined;
    let pingTimer: ReturnType<typeof setInterval> | undefined;
    let pongTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;

    const publish = (next: number | null) => {
      setCount(next);
      channel?.postMessage(next);
    };

    const answerHello = ({ data }: MessageEvent) => {
      if (data === "hello") channel?.postMessage(count);
    };

    const disconnect = () => {
      clearInterval(pingTimer);
      clearTimeout(pongTimer);
      pongTimer = undefined;

      if (!socket) return;

      socket.onclose = null;
      socket.onmessage = null;
      socket.close();
    };

    const reconnect = () => {
      disconnect();
      publish(null);
      retryTimer = setTimeout(connect, reconnectDelayMs(failures++));
    };

    const connect = () => {
      socket = new WebSocket(url);

      socket.onopen = () => {
        failures = 0;
        pingTimer = setInterval(() => {
          socket?.send("ping");
          pongTimer ??= setTimeout(reconnect, PONG_DUE_WITHIN_MS);
        }, PING_EVERY_MS);
      };

      socket.onmessage = (event) => {
        if (event.data !== "pong") {
          publish(parseLiveVisitorMessage(event.data));

          return;
        }

        clearTimeout(pongTimer);
        pongTimer = undefined;
      };

      socket.onclose = reconnect;
    };

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(retryTimer);
        disconnect();
        channel?.removeEventListener("message", answerHello);
        resolve();
      },
      { once: true },
    );

    channel?.addEventListener("message", answerHello);
    connect();
  });

const join = (url: string) => {
  if (leave) return;

  leave = new AbortController();
  const { signal } = leave;

  if (!channel) {
    channel = new BroadcastChannel(LOCK_NAME);
    channel.onmessage = ({ data }) => {
      if (data !== "hello") setCount(typeof data === "number" ? data : null);
    };
  }

  // The tab holding the connection answers with the count it has.
  channel.postMessage("hello");

  // Without Web Locks (an insecure context) each tab connects on its own.
  if (!navigator.locks) {
    void holdConnection(url, signal);

    return;
  }

  navigator.locks
    .request(LOCK_NAME, { signal }, () => holdConnection(url, signal))
    // Aborted while still queueing: this tab left before its turn.
    .catch(() => {});
};

const leaveNow = () => {
  leave?.abort();
  leave = undefined;
  // Not a count to show again on return: it may be minutes old by then.
  setCount(null);
};

const syncPresence = () => {
  if (LIVE_VISITORS_URL && listeners.size > 0 && !document.hidden) {
    join(LIVE_VISITORS_URL);
  } else {
    leaveNow();
  }
};

export const subscribeToLiveVisitorCount = (listener: () => void) => {
  listeners.add(listener);

  if (!isWatchingPage) {
    isWatchingPage = true;
    document.addEventListener("visibilitychange", syncPresence);
    // An open WebSocket keeps a page out of the back/forward cache, which
    // does not always hide the page before storing it.
    window.addEventListener("pagehide", leaveNow);
    window.addEventListener("pageshow", syncPresence);
  }

  syncPresence();

  return () => {
    listeners.delete(listener);
    syncPresence();
  };
};

export const getLiveVisitorCount = () => count;
