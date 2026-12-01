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
export const isAllowedOrigin = (
  origin: string | null,
  allowed: string[],
): origin is string =>
  origin !== null &&
  allowed.some((pattern) =>
    new RegExp(
      `^${pattern.split("*").map(escapeRegExp).join("[a-z0-9-]+")}$`,
    ).test(origin),
  );

/**
 * What the per-address cap counts by. One IPv6 machine owns a whole /64
 * (2^64 addresses), so IPv6 is capped by its network half, not by address.
 */
export const addressKey = (address: string): string => {
  if (!address.includes(":")) return address;

  const [head, tail = ""] = address.toLowerCase().split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const groups = address.includes("::")
    ? [
        ...headGroups,
        ...Array<string>(8 - headGroups.length - tailGroups.length).fill("0"),
        ...tailGroups,
      ]
    : headGroups;

  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
};
