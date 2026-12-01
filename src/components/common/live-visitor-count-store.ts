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

  A tab only queues while it shows a counter and is visible, so a browser
  whose tabs are all in the background stops counting.
*/
const LOCK_NAME = "live-visitor-count";

// The presence Worker drops a connection silent for 60s (presence.ts).
const PING_EVERY_MS = 20_000;

// Long enough to switch tabs and come back without leaving and rejoining.
const HIDDEN_GRACE_MS = 30_000;

let count: number | null = null;
const listeners = new Set<() => void>();

let channel: BroadcastChannel | undefined;
let isHoldingConnection = false;
let leave: AbortController | undefined;
let hiddenTimer: ReturnType<typeof setTimeout> | undefined;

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
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;

    const publish = (next: number | null) => {
      setCount(next);
      channel?.postMessage(next);
    };

    const connect = () => {
      socket = new WebSocket(url);

      socket.onopen = () => {
        failures = 0;
        pingTimer = setInterval(() => socket?.send("ping"), PING_EVERY_MS);
      };

      socket.onmessage = (event) => {
        if (event.data !== "pong") publish(parseLiveVisitorMessage(event.data));
      };

      socket.onclose = () => {
        clearInterval(pingTimer);

        // Leaving on purpose: the next tab in the queue publishes its count.
        if (signal.aborted) return;

        publish(null);
        retryTimer = setTimeout(connect, reconnectDelayMs(failures++));
      };
    };

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(retryTimer);
        socket?.close();
        isHoldingConnection = false;
        resolve();
      },
      { once: true },
    );

    isHoldingConnection = true;
    connect();
  });

const join = (url: string) => {
  if (leave) return;

  leave = new AbortController();
  const { signal } = leave;

  channel ??= new BroadcastChannel(LOCK_NAME);
  channel.onmessage = ({ data }) => {
    if (data === "hello") {
      if (isHoldingConnection) channel?.postMessage(count);
    } else if (!isHoldingConnection) {
      setCount(typeof data === "number" ? data : null);
    }
  };
  // The tab holding the connection answers with the count it has.
  channel.postMessage("hello");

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
  clearTimeout(hiddenTimer);
  leave?.abort();
  leave = undefined;
};

const syncPresence = () => {
  clearTimeout(hiddenTimer);

  if (!LIVE_VISITORS_URL || listeners.size === 0) leaveNow();
  else if (document.hidden) hiddenTimer = setTimeout(leaveNow, HIDDEN_GRACE_MS);
  else join(LIVE_VISITORS_URL);
};

export const subscribeToLiveVisitorCount = (listener: () => void) => {
  listeners.add(listener);

  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", syncPresence);
    // An open WebSocket keeps a page out of the back/forward cache.
    window.addEventListener("pagehide", leaveNow);
    window.addEventListener("pageshow", syncPresence);
  }

  syncPresence();

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", syncPresence);
      window.removeEventListener("pagehide", leaveNow);
      window.removeEventListener("pageshow", syncPresence);
    }

    syncPresence();
  };
};

export const getLiveVisitorCount = () => count;
