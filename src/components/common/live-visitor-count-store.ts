import { parseLiveVisitorCount } from "@/lib/live-visitors";

// The endpoint caches its answer for a minute, so asking sooner changes nothing.
const POLL_MS = 60_000;

/*
  One poller for every mounted counter: the main menu's content is mounted
  twice (the desktop column and the mobile overlay, side-menu.tsx), and each
  would otherwise ask on its own. It runs while a counter is mounted and the
  tab is visible.
*/
let count: number | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let isRefreshing = false;
const listeners = new Set<() => void>();

const refresh = async () => {
  // React's development double mount subscribes twice in a row.
  if (isRefreshing) return;

  isRefreshing = true;

  let next: number | null = null;

  try {
    const response = await fetch("/api/live-visitors");

    if (response.ok) next = parseLiveVisitorCount(await response.json());
  } catch {
    // Offline, or the answer was not JSON: no count to show.
  }

  isRefreshing = false;

  if (next === count) return;

  count = next;
  listeners.forEach((listener) => listener());
};

const stopPolling = () => {
  clearInterval(timer);
  timer = undefined;
};

const syncPolling = () => {
  stopPolling();

  if (document.hidden) return;

  void refresh();
  timer = setInterval(refresh, POLL_MS);
};

export const subscribeToLiveVisitorCount = (listener: () => void) => {
  listeners.add(listener);

  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", syncPolling);
    syncPolling();
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", syncPolling);
      stopPolling();
    }
  };
};

export const getLiveVisitorCount = () => count;
