import { cacheLife } from "next/cache";

import { parsePostViews, PostViewsBySlug } from "@/lib/analytics/post-views";

// A saved query on PostHog (project 17583), pinned to a version so an edit
// there can't change what the site shows until this line moves.
const BLOG_POST_VIEWS_URL =
  "https://eu.posthog.com/api/projects/17583/endpoints/blog_post_views/run?version=2";

// The endpoint answers 100 rows unless asked for more; this matches the
// most posts `getPublishedPosts` reads.
const MAX_POSTS = 1000;

const fetchPostViews = async (apiKey: string) => {
  const response = await fetch(BLOG_POST_VIEWS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ limit: MAX_POSTS }),
  });

  if (!response.ok) {
    throw new Error(`PostHog answered ${response.status} for post views`);
  }

  return parsePostViews(await response.json());
};

/**
 * Views of every blog post (docs/adr/0008). Kept for a day: the endpoint
 * itself recomputes once a day. Without a key (development, previews) there
 * are none, for as long as the CMS content.
 *
 * Never throws. During a prerender, an error thrown from a cached function
 * fails the build even when the page catches it. A failure is kept, without
 * views, for an hour instead, so the page tries again soon.
 */
export const getPostViews = async (): Promise<PostViewsBySlug> => {
  "use cache";

  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  if (!apiKey) {
    cacheLife("max");
    return {};
  }

  try {
    const views = await fetchPostViews(apiKey);
    cacheLife("days");
    return views;
  } catch (error) {
    console.error(error);
    cacheLife("hours");
    return {};
  }
};
