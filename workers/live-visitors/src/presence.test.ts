import { describe, expect, it } from "vitest";

import {
  addressKey,
  isAllowedOrigin,
  isConnectionLive,
  STALE_AFTER_MS,
} from "./presence";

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

  it("keeps out a request with no origin", () => {
    expect(isAllowedOrigin(null, allowed)).toBe(false);
    expect(isAllowedOrigin("null", allowed)).toBe(false);
  });
});

describe("addressKey", () => {
  it("caps an IPv4 visitor by its address", () => {
    expect(addressKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("caps every address of one IPv6 network together", () => {
    expect(addressKey("2001:db8:85a3:1::1")).toBe("2001:db8:85a3:1");
    expect(addressKey("2001:db8:85a3:1:ffff:ffff:ffff:ffff")).toBe(
      "2001:db8:85a3:1",
    );
    expect(addressKey("2001:0DB8:85A3:0001:0:0:0:2")).toBe("2001:db8:85a3:1");
  });

  it("keeps two IPv6 networks apart", () => {
    expect(addressKey("2001:db8:85a3:2::1")).not.toBe(
      addressKey("2001:db8:85a3:1::1"),
    );
  });

  it("reads a shortened address", () => {
    expect(addressKey("2001:db8::1")).toBe("2001:db8:0:0");
    expect(addressKey("::1")).toBe("0:0:0:0");
  });
});
