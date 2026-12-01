import { describe, expect, it } from "vitest";

import {
  liveVisitorLabel,
  parseLiveVisitorCount,
  parsePostHogCount,
  postHogApiOrigin,
  postHogQueryConfig,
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

describe("parsePostHogCount", () => {
  it("reads the count from a query result", () => {
    expect(parsePostHogCount({ columns: ["count"], results: [[3]] })).toBe(3);
  });

  it("reads zero as a count, not as a failure", () => {
    expect(parsePostHogCount({ results: [[0]] })).toBe(0);
  });

  it("refuses anything that is not a whole, positive count", () => {
    expect(parsePostHogCount({ results: [] })).toBeNull();
    expect(parsePostHogCount({ results: [["3"]] })).toBeNull();
    expect(parsePostHogCount({ results: [[-1]] })).toBeNull();
    expect(parsePostHogCount({ results: [[2.5]] })).toBeNull();
    expect(parsePostHogCount({ detail: "Rate limited" })).toBeNull();
    expect(parsePostHogCount(null)).toBeNull();
    expect(parsePostHogCount("3")).toBeNull();
  });
});

describe("parseLiveVisitorCount", () => {
  it("reads the count our endpoint answers", () => {
    expect(parseLiveVisitorCount({ count: 4 })).toBe(4);
  });

  it("reads an unavailable count as none", () => {
    expect(parseLiveVisitorCount({ count: null })).toBeNull();
    expect(parseLiveVisitorCount({})).toBeNull();
    expect(parseLiveVisitorCount("<html>")).toBeNull();
    expect(parseLiveVisitorCount({ count: "4" })).toBeNull();
  });
});

describe("postHogApiOrigin", () => {
  it("queries the region the site sends its events to", () => {
    expect(postHogApiOrigin("https://eu.i.posthog.com")).toBe(
      "https://eu.posthog.com",
    );
    expect(postHogApiOrigin("https://us.i.posthog.com")).toBe(
      "https://us.posthog.com",
    );
  });

  it("defaults to the US cloud, as posthog-js does", () => {
    expect(postHogApiOrigin(undefined)).toBe("https://us.posthog.com");
    expect(postHogApiOrigin("")).toBe("https://us.posthog.com");
  });

  it("keeps a host that already serves the API, without its path", () => {
    expect(postHogApiOrigin("https://eu.posthog.com/")).toBe(
      "https://eu.posthog.com",
    );
    expect(postHogApiOrigin("https://posthog.example.com/ingest")).toBe(
      "https://posthog.example.com",
    );
  });

  it("has no answer for a host it cannot query, such as a relative proxy path", () => {
    expect(postHogApiOrigin("/ingest")).toBeNull();
  });
});

describe("postHogQueryConfig", () => {
  const env = {
    NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
    POSTHOG_PERSONAL_API_KEY: "phx_test",
    POSTHOG_PROJECT_ID: "12345",
  };

  it("points at the project's query endpoint, with the key to call it", () => {
    expect(postHogQueryConfig(env)).toEqual({
      key: "phx_test",
      url: "https://eu.posthog.com/api/projects/12345/query/",
    });
  });

  it("is absent until the key, the project and a host we can query are all set", () => {
    expect(
      postHogQueryConfig({ ...env, POSTHOG_PERSONAL_API_KEY: undefined }),
    ).toBeNull();
    expect(postHogQueryConfig({ ...env, POSTHOG_PROJECT_ID: "" })).toBeNull();
    expect(
      postHogQueryConfig({ ...env, NEXT_PUBLIC_POSTHOG_HOST: "/ingest" }),
    ).toBeNull();
    expect(postHogQueryConfig({})).toBeNull();
  });
});
