/**
 * The live visitor count (GLOSSARY.md): distinct visitors who opened a page in
 * the last few minutes, read from PostHog by `/api/live-visitors`.
 */
export const LIVE_VISITOR_WINDOW_MINUTES = 5;

const toCount = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The count in the body PostHog's query API answers: `{ results: [[3]] }`. */
export const parsePostHogCount = (body: unknown): number | null => {
  if (!isRecord(body) || !Array.isArray(body.results)) return null;

  const [firstRow] = body.results;

  return Array.isArray(firstRow) ? toCount(firstRow[0]) : null;
};

/** The count in the body `/api/live-visitors` answers: `{ count: 3 }`. */
export const parseLiveVisitorCount = (body: unknown): number | null =>
  isRecord(body) ? toCount(body.count) : null;

// Never "0 visitors": PostHog may not have counted the visitor reading this
// yet (it lags by minutes, and blockers stop it), but they are there.
export const liveVisitorLabel = (count: number): string =>
  count <= 1 ? "Just you" : `${count} visitors`;

const POSTHOG_DEFAULT_ORIGIN = "https://us.posthog.com";

/**
 * Where PostHog answers queries, from where the site sends its events
 * (`NEXT_PUBLIC_POSTHOG_HOST`): the ingestion hosts (`eu.i.posthog.com`)
 * refuse the query API, which lives one label up (`eu.posthog.com`).
 * Null when the host is not a URL we can query, such as a relative proxy path.
 */
export const postHogApiOrigin = (
  ingestionHost: string | undefined,
): string | null => {
  if (!ingestionHost) return POSTHOG_DEFAULT_ORIGIN;
  if (!URL.canParse(ingestionHost)) return null;

  return new URL(ingestionHost).origin.replace(
    /\.i\.posthog\.com$/,
    ".posthog.com",
  );
};

export type PostHogQueryConfig = { url: string; key: string };

/**
 * What the count needs from the environment, or null when any of it is
 * missing: the site then shows no count and asks for none.
 */
export const postHogQueryConfig = (
  env: Record<string, string | undefined>,
): PostHogQueryConfig | null => {
  const key = env.POSTHOG_PERSONAL_API_KEY;
  const projectId = env.POSTHOG_PROJECT_ID;
  const origin = postHogApiOrigin(env.NEXT_PUBLIC_POSTHOG_HOST);

  if (!key || !projectId || !origin) return null;

  return {
    key,
    url: `${origin}/api/projects/${encodeURIComponent(projectId)}/query/`,
  };
};
