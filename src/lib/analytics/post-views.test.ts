import { describe, expect, it } from "vitest";

import {
  formatViews,
  formatViewsInFull,
  parsePostViews,
} from "@/lib/analytics/post-views";

describe("parsePostViews", () => {
  it("keys each post's views and readers by its slug", () => {
    const body = {
      columns: ["slug", "views", "readers"],
      results: [
        ["biome-js-prettier-eslint-killer", 5987, 4783],
        ["another-post", 12, 9],
      ],
    };

    expect(parsePostViews(body)).toEqual({
      "biome-js-prettier-eslint-killer": { views: 5987, readers: 4783 },
      "another-post": { views: 12, readers: 9 },
    });
  });

  it("drops rows it does not recognise", () => {
    const body = {
      results: [
        ["kept", 3, 2],
        [null, 4, 1],
        ["no-readers", 5],
        ["zero", 0, 0],
        ["fraction", 1.5, 1],
        "not-a-row",
      ],
    };

    expect(parsePostViews(body)).toEqual({ kept: { views: 3, readers: 2 } });
  });

  it("refuses an answer with no results", () => {
    expect(() => parsePostViews({ detail: "Invalid API key" })).toThrow();
    expect(() => parsePostViews(null)).toThrow();
  });
});

describe("formatViews", () => {
  it("writes small counts in full", () => {
    expect(formatViews(1)).toBe("1 view");
    expect(formatViews(312)).toBe("312 views");
  });

  it("shortens counts in the thousands", () => {
    expect(formatViews(5987)).toBe("6K views");
    expect(formatViews(1250)).toBe("1.3K views");
  });
});

describe("formatViewsInFull", () => {
  it("gives the exact views, the readers and when counting started", () => {
    expect(formatViewsInFull({ views: 5987, readers: 4783 })).toBe(
      "5,987 views by 4,783 readers since March 2024",
    );
    expect(formatViewsInFull({ views: 1, readers: 1 })).toBe(
      "1 view by 1 reader since March 2024",
    );
  });
});
