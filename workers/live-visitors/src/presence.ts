// Browsers ping every 20s (the app's live-visitor-count-store.ts). Three
// missed pings mean the connection is gone, whatever the socket still says:
// a laptop lid closed or a phone out of signal sends no Close frame.
export const STALE_AFTER_MS = 60_000;

export type Connection = {
  connectedAt: number;
  lastPingAt: number | null;
};

export const isConnectionLive = (connection: Connection, now: number) =>
  now - (connection.lastPingAt ?? connection.connectedAt) <= STALE_AFTER_MS;

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** `allowed` holds exact origins; a `*` stands for one run of hostname characters. */
export const isAllowedOrigin = (origin: string | null, allowed: string[]) =>
  origin !== null &&
  allowed.some((pattern) =>
    new RegExp(
      `^${pattern.split("*").map(escapeRegExp).join("[a-z0-9-]+")}$`,
    ).test(origin),
  );
