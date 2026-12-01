import { describe, expect, it } from "vitest";

import { isAllowedOrigin, isConnectionLive, STALE_AFTER_MS } from "./presence";

const NOW = 1_000_000;

describe("isConnectionLive", () => {
  it("counts a browser that has just connected, before its first ping", () => {
    expect(
      isConnectionLive({ connectedAt: NOW - 1_000, lastPingAt: null }, NOW),
    ).toBe(true);
  });

  it("counts a browser that pinged recently, however long ago it connected", () => {
    expect(
      isConnectionLive(
        { connectedAt: NOW - 3_600_000, lastPingAt: NOW - 20_000 },
        NOW,
      ),
    ).toBe(true);
  });

  it("stops counting a browser that went silent", () => {
    expect(
      isConnectionLive(
        { connectedAt: NOW - 3_600_000, lastPingAt: NOW - STALE_AFTER_MS - 1 },
        NOW,
      ),
    ).toBe(false);
    expect(
      isConnectionLive(
        { connectedAt: NOW - STALE_AFTER_MS - 1, lastPingAt: null },
        NOW,
      ),
    ).toBe(false);
  });
});

describe("isAllowedOrigin", () => {
  const allowed = [
    "https://walterspieler.dev",
    "https://*-walterspieler-dev.vercel.app",
  ];

  it("lets the site in", () => {
    expect(isAllowedOrigin("https://walterspieler.dev", allowed)).toBe(true);
  });

  it("lets a preview deployment in through a wildcard", () => {
    expect(
      isAllowedOrigin(
        "https://site-git-feat-x-walterspieler-dev.vercel.app",
        allowed,
      ),
    ).toBe(true);
  });

  it("keeps other sites out", () => {
    expect(isAllowedOrigin("https://example.com", allowed)).toBe(false);
    expect(
      isAllowedOrigin("https://walterspieler.dev.example.com", allowed),
    ).toBe(false);
    expect(isAllowedOrigin("http://walterspieler.dev", allowed)).toBe(false);
    expect(
      isAllowedOrigin(
        "https://evil-walterspieler-dev.vercel.app.example.com",
        allowed,
      ),
    ).toBe(false);
  });

  it("keeps out a request with no origin, such as a script's", () => {
    expect(isAllowedOrigin(null, allowed)).toBe(false);
    expect(isAllowedOrigin("null", allowed)).toBe(false);
  });
});
