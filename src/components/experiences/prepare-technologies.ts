import {
  type SimpleIcon,
  siJavascript,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siPrisma,
  siPython,
  siReact,
  siTypescript,
  siVuedotjs,
} from "simple-icons";

import { Experience } from "@payload-types";

export type PreparedTechnology = {
  name: string;
  /** SVG path on a 24×24 viewBox; absent when no logo is known for the name. */
  iconPath?: string;
};

// Keyed by the normalised name, so "Next.js", "NextJS" and "nextjs" all match.
// Short forms the owner may type ("Vue", "TS") point at the same logo.
const TECHNOLOGY_ICONS: Record<string, SimpleIcon> = {
  javascript: siJavascript,
  js: siJavascript,
  nest: siNestjs,
  nestjs: siNestjs,
  next: siNextdotjs,
  nextjs: siNextdotjs,
  node: siNodedotjs,
  nodejs: siNodedotjs,
  prisma: siPrisma,
  python: siPython,
  react: siReact,
  reactjs: siReact,
  ts: siTypescript,
  typescript: siTypescript,
  vue: siVuedotjs,
  vuejs: siVuedotjs,
};

const normalise = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]/g, "");

export const prepareTechnologies = (
  usedTechnologies: Experience["usedTechnologies"],
): PreparedTechnology[] =>
  (usedTechnologies ?? []).flatMap(({ technology }) => {
    const name = technology?.trim();

    if (!name) {
      return [];
    }

    return [{ name, iconPath: TECHNOLOGY_ICONS[normalise(name)]?.path }];
  });
