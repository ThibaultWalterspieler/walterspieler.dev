import { describe, expect, it } from "vitest";

import {
  liveVisitorLabel,
  parseLiveVisitorMessage,
  reconnectDelayMs,
} from "@/lib/live-visitors";

describe("liveVisitorLabel", () => {
  it("tells a visitor alone on the site that it is just them", () => {
    expect(liveVisitorLabel(1)).toBe("Just you");
  });

  it("never shows zero: the visitor reading it is there", () => {
    expect(liveVisitorLabel(0)).toBe("Just you");
  });

  it("counts the visitors once there are several", () => {
    expect(liveVisitorLabel(2)).toBe("2 visitors");
    expect(liveVisitorLabel(1234)).toBe("1234 visitors");
  });
});

describe("parseLiveVisitorMessage", () => {
  it("reads the count the presence Worker pushes", () => {
    expect(parseLiveVisitorMessage('{"count":4}')).toBe(4);
    expect(parseLiveVisitorMessage('{"count":0}')).toBe(0);
  });

  it("reads anything else as no count", () => {
    expect(parseLiveVisitorMessage("pong")).toBeNull();
    expect(parseLiveVisitorMessage('{"count":"4"}')).toBeNull();
    expect(parseLiveVisitorMessage('{"count":-1}')).toBeNull();
    expect(parseLiveVisitorMessage('{"count":2.5}')).toBeNull();
    expect(parseLiveVisitorMessage("null")).toBeNull();
    expect(parseLiveVisitorMessage(new ArrayBuffer(4))).toBeNull();
  });
});

describe("reconnectDelayMs", () => {
  it("retries quickly at first, then backs off", () => {
    expect(reconnectDelayMs(0)).toBe(1_000);
    expect(reconnectDelayMs(1)).toBe(2_000);
    expect(reconnectDelayMs(3)).toBe(8_000);
  });

  it("never waits more than 30 seconds", () => {
    expect(reconnectDelayMs(5)).toBe(30_000);
    expect(reconnectDelayMs(50)).toBe(30_000);
  });
});
