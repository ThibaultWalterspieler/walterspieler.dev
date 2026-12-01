# Blog post pages refresh daily for their Views

Each blog post shows its Views, read from PostHog rather than the CMS: the saved query `blog_post_views`, which PostHog recomputes once a day. `getPostViews` (`src/lib/analytics/queries.ts`) caches the answer with `cacheLife("days")`, so under Cache Components every blog post page now refreshes daily, not only when a CMS save expires `CMS_CACHE_TAG`. This is the second exception to docs/adr/0001, after pages with a TweetCard block. The CMS reads keep their own entries with `cacheLife("max")` and the shared tag, so the daily refresh re-renders the page without touching the database.

The call goes to the endpoint's run URL with a personal API key (scope `endpoint:read`) held on the server, pinned to one version, as a plain `fetch` that runs unchanged on Workers.

`getPostViews` never throws. During a prerender, an error thrown from a cached function fails the build even when the page catches it (Next.js 16.4), so a PostHog outage would block every deploy. A failure is kept for an hour instead, without Views, so the page tries again soon. Without the key, as in development and previews, there are no Views and the page keeps the CMS's lifetime.

## Considered Options

- **Fetch Views in the browser.** Pages stay on CMS revalidation only, but the key can't ship to the browser, so this needs a route handler proxying PostHog, and the count appears after load.
- **Store Views in the CMS from a scheduled job.** Pages keep one cache tag, but it adds a job, a field and a write path for a display-only number.
- **Count from the site's own logs.** No third party, but the site keeps no logs; PostHog already holds every pageview since March 2024.

## Consequences

- Editing the endpoint's query in PostHog creates a new version; the site reads the pinned one until `BLOG_POST_VIEWS_URL` moves.
- A broken or missing key shows no Views and never fails a page or the build; the error goes to the server log.
- The count excludes bot-like user agents and folds `/fr`, `/fr-fr`, `/en`, letter case and `www.` into one slug. The owner's own visits stay in: PostHog can't tell them apart from a reader's.
