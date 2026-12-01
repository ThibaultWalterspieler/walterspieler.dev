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

type ChannelMessage = "hello" | number | null;

let count: number | null = null;
const listeners = new Set<() => void>();

let leave: AbortController | undefined;

const setCount = (next: number | null) => {
  if (next === count) return;

  count = next;
  listeners.forEach((listener) => listener());
};

// Keeps a socket to the presence Worker open, reconnecting when it drops,
// until the returned function is called.
const keepSocketOpen = (
  url: string,
  onCount: (count: number | null) => void,
) => {
  let socket: WebSocket | undefined;
  // One wait at a time: the next ping, its pong, or the next attempt.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;

  const close = () => {
    clearTimeout(timer);

    if (!socket) return;

    const closing = socket;

    closing.onclose = null;
    closing.onmessage = null;

    // Closing a socket that is still connecting logs a console warning.
    if (closing.readyState === WebSocket.CONNECTING) {
      closing.onopen = () => closing.close();
    } else {
      closing.close();
    }
  };

  const reconnect = () => {
    close();
    onCount(null);
    timer = setTimeout(connect, reconnectDelayMs(failures++));
  };

  const ping = () => {
    socket?.send("ping");
    timer = setTimeout(reconnect, PONG_DUE_WITHIN_MS);
  };

  const pingLater = () => {
    clearTimeout(timer);
    timer = setTimeout(ping, PING_EVERY_MS);
  };

  const connect = () => {
    socket = new WebSocket(url);

    socket.onopen = () => {
      failures = 0;
      pingLater();
    };

    socket.onmessage = ({ data }) => {
      if (data === "pong") pingLater();
      else onCount(parseLiveVisitorMessage(data));
    };

    socket.onclose = reconnect;
  };

  connect();

  return close;
};

const join = (url: string) => {
  if (leave) return;

  leave = new AbortController();
  const { signal } = leave;

  // Open only while this tab is in: a hidden tab must not go on receiving
  // counts it would show, minutes old, on its return.
  const channel = new BroadcastChannel(LOCK_NAME);
  let isHoldingConnection = false;

  channel.onmessage = ({ data }: MessageEvent<ChannelMessage>) => {
    if (data !== "hello") setCount(typeof data === "number" ? data : null);
    else if (isHoldingConnection) channel.postMessage(count);
  };

  signal.addEventListener("abort", () => channel.close(), { once: true });

  // Resolves when this tab leaves: the Web Lock is held for as long.
  const holdConnection = () =>
    new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();

      isHoldingConnection = true;

      const close = keepSocketOpen(url, (next) => {
        setCount(next);
        channel.postMessage(next);
      });

      signal.addEventListener(
        "abort",
        () => {
          close();
          resolve();
        },
        { once: true },
      );
    });

  channel.postMessage("hello" satisfies ChannelMessage);

  // Without Web Locks (an insecure context) each tab connects on its own.
  if (!navigator.locks) {
    void holdConnection();

    return;
  }

  navigator.locks
    .request(LOCK_NAME, { signal }, holdConnection)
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

  // Adding a listener that is already there does nothing.
  document.addEventListener("visibilitychange", syncPresence);
  // An open WebSocket keeps a page out of the back/forward cache, which
  // does not always hide the page before storing it.
  window.addEventListener("pagehide", leaveNow);
  window.addEventListener("pageshow", syncPresence);

  syncPresence();

  return () => {
    listeners.delete(listener);
    syncPresence();
  };
};

export const getLiveVisitorCount = () => count;
