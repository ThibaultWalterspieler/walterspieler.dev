/** Where browsers reach the presence Worker (workers/live-visitors), or null when the site shows no count. */
export const LIVE_VISITORS_URL =
  process.env.NEXT_PUBLIC_LIVE_VISITORS_URL || null;

/** The count in a message the presence Worker pushes: `{"count":3}`. */
export const parseLiveVisitorMessage = (message: unknown): number | null => {
  if (typeof message !== "string") return null;

  try {
    const { count } = JSON.parse(message) as { count?: unknown };

    return typeof count === "number" && Number.isInteger(count) && count >= 0
      ? count
      : null;
  } catch {
    return null;
  }
};

// Never "0 visitors": the visitor reading it is there.
export const liveVisitorLabel = (count: number): string =>
  count <= 1 ? "Just you" : `${count} visitors`;

/** How long to wait before reconnecting, after `failures` failed attempts in a row. */
export const reconnectDelayMs = (failures: number): number =>
  Math.min(1000 * 2 ** failures, 30_000);
