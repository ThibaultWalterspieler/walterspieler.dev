/** A blog post's Views, and how many distinct readers they came from. */
export type PostViews = { views: number; readers: number };

/** Every blog post's Views, keyed by slug. */
export type PostViewsBySlug = Record<string, PostViews>;

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

/**
 * Reads the `blog_post_views` endpoint's response, rows of
 * `[slug, views, readers]`. PostHog's answer is outside data: rows of an
 * unexpected shape are dropped, never trusted.
 */
export const parsePostViews = (body: unknown): PostViewsBySlug => {
  const results =
    typeof body === "object" && body !== null && "results" in body
      ? body.results
      : undefined;

  if (!Array.isArray(results)) {
    throw new Error("PostHog answered without a results array");
  }

  const bySlug: PostViewsBySlug = {};

  for (const row of results) {
    if (!Array.isArray(row)) continue;
    const [slug, views, readers] = row;
    if (typeof slug === "string" && isCount(views) && isCount(readers)) {
      bySlug[slug] = { views, readers };
    }
  }

  return bySlug;
};

const compactCount = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const exactCount = new Intl.NumberFormat("en");

const plural = (count: number, noun: string) =>
  count === 1 ? noun : `${noun}s`;

/** "1 view", "312 views", "6K views". */
export const formatViews = (views: number) =>
  `${compactCount.format(views)} ${plural(views, "view")}`;

/**
 * "5,987 views by 4,783 readers since March 2024". The `blog_post_views`
 * endpoint counts from March 2024, when PostHog was added to the site.
 */
export const formatViewsInFull = ({ views, readers }: PostViews) =>
  `${exactCount.format(views)} ${plural(views, "view")} by ${exactCount.format(readers)} ${plural(readers, "reader")} since March 2024`;
