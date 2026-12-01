import { cacheLife } from "next/cache";

import {
  LIVE_VISITOR_WINDOW_MINUTES,
  parsePostHogCount,
  postHogQueryConfig,
} from "@/lib/live-visitors";

const CACHE_SECONDS = 60;

const QUERY = `SELECT count(DISTINCT distinct_id) FROM events WHERE event = '$pageview' AND timestamp > now() - INTERVAL ${LIVE_VISITOR_WINDOW_MINUTES} MINUTE`;

// Cached in the server too, not only at the CDN: a query string added to the
// URL skips the CDN, and every call would otherwise spend PostHog's rate
// limit (240 queries a minute). A failure is cached like a count, so a
// PostHog outage costs one call a minute.
const readLiveVisitorCount = async (): Promise<number | null> => {
  "use cache";
  cacheLife({
    stale: CACHE_SECONDS,
    revalidate: CACHE_SECONDS,
    expire: CACHE_SECONDS * 2,
  });

  const config = postHogQueryConfig(process.env);

  if (!config) return null;

  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: { kind: "HogQLQuery", query: QUERY },
        name: "live_visitors",
        // PostHog's own cache would add its age to ours.
        refresh: "force_blocking",
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(`Live visitor count: PostHog answered ${response.status}`);

      return null;
    }

    return parsePostHogCount(await response.json());
  } catch (error) {
    console.error("Live visitor count: PostHog could not be reached", error);

    return null;
  }
};

export const GET = async () =>
  Response.json(
    { count: await readLiveVisitorCount() },
    {
      headers: {
        // For the CDN only. No stale-while-revalidate: a browser honours it
        // too, shows a count a minute old and asks again behind it.
        "Cache-Control": `public, max-age=0, s-maxage=${CACHE_SECONDS}`,
      },
    },
  );
