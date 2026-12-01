import { siNestjs, siNextdotjs } from "simple-icons";
import { describe, expect, it } from "vitest";

import { prepareTechnologies } from "@/components/experiences/prepare-technologies";

const technologies = (...names: (string | null)[]) =>
  names.map((technology, index) => ({ id: String(index), technology }));

describe("prepareTechnologies", () => {
  it("gives a known technology its logo", () => {
    const [nextjs] = prepareTechnologies(technologies("Next.js"));

    expect(nextjs).toEqual({ name: "Next.js", iconPath: siNextdotjs.path });
  });

  it("matches a logo whatever the case or punctuation the owner typed", () => {
    const icons = prepareTechnologies(
      technologies("Nest.js", "NestJS", "nestjs"),
    ).map((technology) => technology.iconPath);

    expect(icons).toEqual([siNestjs.path, siNestjs.path, siNestjs.path]);
  });

  it("keeps a technology without a known logo, with no icon", () => {
    expect(prepareTechnologies(technologies("Cobol"))).toEqual([
      { name: "Cobol", iconPath: undefined },
    ]);
  });

  it("skips blank technologies", () => {
    const names = prepareTechnologies(
      technologies("Python", "", "   ", null),
    ).map((technology) => technology.name);

    expect(names).toEqual(["Python"]);
  });

  it("shows nothing when the experience lists no technologies", () => {
    expect(prepareTechnologies(null)).toEqual([]);
  });
});
