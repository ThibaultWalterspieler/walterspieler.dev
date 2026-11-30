import { describe, expect, it } from "vitest";

import { sourceDetails, validateSourceUrl } from "@/lib/sources";

describe("sourceDetails", () => {
  it.each([
    ["Oxc blog", "2026-07-22T12:00:00.000Z", "Oxc blog, 22 July 2026"],
    ["Oxc blog", null, "Oxc blog"],
    [null, "2026-07-22T12:00:00.000Z", "22 July 2026"],
    ["  ", undefined, null],
  ])("reads publisher %j and date %j as %j", (publisher, date, expected) => {
    expect(sourceDetails(publisher, date)).toBe(expected);
  });
});

describe("validateSourceUrl", () => {
  it("accepts a web address", () => {
    expect(
      validateSourceUrl(
        "https://oxc.rs/blog/2026-07-22-type-aware-linting-stable",
      ),
    ).toBe(true);
  });

  it.each([
    ["", "Add the source's web address."],
    ["oxc.rs/blog", 'Start the address with "https://" or "http://".'],
    ["javascript:alert(1)", 'Start the address with "https://" or "http://".'],
    ["https://", "This isn't a web address."],
  ])("refuses %j with an error the editor can act on", (value, error) => {
    expect(validateSourceUrl(value)).toBe(error);
  });
});
