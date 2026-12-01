# Feature map

One section per feature area. Each answers the same four questions: what exists, how a user reaches it, how to drive it, what usually lies. For a broad regression sweep, walk the file top to bottom.

## Layout and menus

**What exists**

- The main menu, left: the site owner's name and role (from the **Me** global), then one card per **menu item** of the **Main menu** global, each with the icon of its type (home, blog, experiences, contact, 99Stud; the lab and other types have no icon).
- The "Other" button at the bottom: a dropdown with "Thibault Walterspieler - <year>", "Legal Notice" and "Open source".
- Beside "Other", the **live visitor count**: a dot and "Just you" or "N visitors", the browsers with the site open in a visible tab right now. Each browser holds one WebSocket to the presence Worker (`workers/live-visitors/`), which pushes the count when it changes; tabs of one browser share the connection. Only rendered when `NEXT_PUBLIC_LIVE_VISITORS_URL` is set at build time. When the Worker can't be reached, its box stays, empty, in the row of "Other".
- On blog and experience routes, the **inner menu**: a second column listing the section's posts.
- From `lg` up, both menus are pinned to the viewport (`position: fixed`): they stay put while the page scrolls, including the overscroll bounce at the top and bottom on macOS and iOS.
- Below `lg`, both menus collapse: one button (top right, `aria-label` "Open menu" / "Close menu") opens and closes the main menu as an overlay; a back arrow (top left) reopens the inner menu. Picking a post slides the inner menu away.
- Following a link of the site (`PageLink`) animates the page content only (React `<ViewTransition>`, `PageTransition`): the old page vanishes and the new one fades in. The menus stay put. Content streaming in on first load, browser back and forward don't animate. Opening a post keeps the current one on screen until the next has loaded: there is no loading screen per post. Every animation follows **Smooth** in `GLOSSARY.md`; the reasons are in `docs/adr/0003-animations-are-css-only.md`.

**How to get to it**: any public page.

**Driving it**

- Click each menu card; the card of the current section turns active (`/blog/<slug>` keeps "Blog" active).
- Open "Other", follow both links.
- Resize to the mobile preset, open and close the overlay menu.
- Live visitor count: run the Worker (`pnpm worker:dev --port 8799 --var "ALLOWED_ORIGINS:http://localhost:2499"`), set `NEXT_PUBLIC_LIVE_VISITORS_URL=ws://localhost:8799`, restart: "Just you". Open the site in a second tab: still "Just you". Connect from outside the browser (a WebSocket client sending `Origin: http://localhost:2499`): "2 visitors" at once in both tabs; close it: back to "Just you" about ten seconds later. Stop the Worker: the slot empties; start it: the count returns without a reload. Unset the variable and restart: no slot, no WebSocket.
- Edit the Main menu global in the admin (reorder, add an external item), reload: the cards follow; an external item opens in a new tab.

**Gotchas**

- The active card is rendered on the server: the page HTML already marks it, so it shows from the first paint.
- A menu item whose page is not loaded is dropped silently.
- On a fresh load the inner menu and the article stream in after the main menu (about 400ms later on Vercel). Wait for them before a screenshot, or the inner menu looks empty.
- Scripts can't trigger the overscroll bounce. To check the menus stay put, read the computed `position` (`fixed`) of the main menu's `.scrollable-area` and of the inner menu's wrapper (the parent of its `.scrollable-area`), plus each menu's `getBoundingClientRect().top` (`0`) at both scroll ends. A seeded post fits a 900px viewport, so shrink the viewport height to make it scroll.
- On mobile, the main menu's overlay is always in the DOM, `invisible` while closed: read its `data-open`, not whether it exists. Its links are in the DOM twice (column and overlay).
- The live visitor count tells an arrival at once but waits about ten seconds before telling a departure, and a hidden tab leaves immediately. A count that "lags" after closing a tab is that wait, not a bug.
- The live visitor count is in the DOM twice, like the links (column and overlay), and in every tab, but one browser holds one WebSocket: `navigator.locks.query()` shows one `live-visitor-count` lock held, the other tabs pending.
- When the browser pane is hidden, the page gets no frames: transitions freeze at their start values and view transitions are skipped. Finish them with `document.getAnimations().forEach(a => a.finish())` (skip infinite ones) before reading end states, or show the pane. To watch animations frame by frame, or emulate reduced motion (`Emulation.setEmulatedMedia`), drive a headless Chrome over the DevTools protocol instead: it renders frames while hidden.
- A route transition that ends within a frame or two was skipped by the browser: an element it captured stopped rendering mid-transition (for example a class switching it to `display: none`).

## Home page

**What exists**: the owner's name as the heading with their role below, then the blocks of the page with slug `home` (seeded: paragraphs and social link buttons). A `ProfilePage` JSON-LD script in the page.

**How to get to it**: `/`, or the "Home" menu card.

**Driving it**: edit the `home` page or the Me global in the admin, reload `/`. Read the `script[type="application/ld+json"]` content.

**Gotchas**: if no page has the slug `home`, the page throws instead of showing a 404.

## Blog

**What exists**

- `/blog`: the inner menu lists every blog post (title, month of creation); the main area says "Select a blog post" on desktop.
- `/blog/<slug>`: breadcrumb (Home / Blog / title), title, creation date (followed by "· Updated <date>" when the post has an Update editor's note), description, main image (preloaded, with a blurred placeholder), then the post's blocks. A `NewsArticle` JSON-LD script whose `dateModified` is the Updated date, or the creation date when there is none.
- An unknown slug shows "This blog post does not exist." with "Return to blog".

**How to get to it**: the "Blog" menu card, then a post in the inner menu.

**Driving it**

- Open a post from the inner menu; check the card turns selected as soon as it is clicked (before the post arrives), and the breadcrumb links back.
- Open `/blog/does-not-exist`.
- Create a draft post in the admin and look for it on `/blog`, logged out.

**Gotchas**

- **Drafts leak today**: a never-published draft appears in the inner menu, at its URL and in `/api/blogPosts`, logged out. Only `sitemap.xml` filters on `_status: published`.
- A missing post renders the 404 view with HTTP 404 and `noindex` in a production build. `next dev` can still answer 200, because it streams the section's loading state first: check the page text there, not the status code.

## Experiences

**What exists**

- `/experiences`: the inner menu lists experience posts with their experience's start and end months; "Select an experience" on desktop.
- `/experiences/<slug>`: same article layout as a blog post.
- **Experience cards**, wherever an Experience block sits on a page: title, dates, duration, company website, technologies, and a "Read more on <title>" button. The whole card links to the experience post.
- An unknown slug shows "This experience does not exist."

**How to get to it**: the "Experiences" menu card.

**Driving it**: open a post from the inner menu; click an experience card on a page that has one; open `/experiences/does-not-exist`.

**Gotchas**

- An experience post whose experience is not loaded is left out of the inner menu.
- The card's duration reads "N years and " with a trailing "and" when the months are zero, and a double space before the months otherwise (`formatDateDiff`).
- A technology shows its logo only when its name is in the map in `src/components/experiences/prepare-technologies.ts`; any other name gets a generic code icon, and blank names are skipped. Logos and names turn mint and bright on card hover. The seed has no blank or unknown technology: add one to an experience to see both.
- `/works` and `/works/<slug>` redirect here.

## Fixed pages: 99Stud, Open source, Legal notice

**What exists**: three routes that each render one CMS page by slug: `/99stud` (slug `99stud`, with an `Organization` JSON-LD script), `/open-source` (slug `open-source`), `/legal/notice` (slug `notice`).

**How to get to it**: the "99Stud" menu card; "Open source" and "Legal Notice" in the "Other" menu.

**Driving it**: open each; edit the page in the admin and reload.

**Gotchas**

- The seed creates `home`, `blog`, `experiences` and `99stud` only: locally, `/open-source` and `/legal/notice` show the 404 view until you create those pages.
- Renaming one of these slugs in the admin breaks its route.

## Content blocks

**What exists**: the blocks an editor can add to a page or post, rendered by `Content`:

- **Paragraph**: rich text (bold, italic, underline, strikethrough, code, sub/superscript, headings h1 to h4, bullet lists, checklists, links (in a new tab when the editor ticks it), inline images with a blurred placeholder, loaded lazily, tables (Payload's experimental table feature): a first row of header cells becomes the `<thead>`, header cells are `<th>` with a column or row scope, and wide tables scroll sideways).
- **Button**: a link to a page, or to an external URL in a new tab.
- **MySocials**: one button per picked social link, with an icon for LinkedIn, Stack Overflow, Instagram and Malt.
- **Experience**: experience cards (see Experiences).
- **ScriptCopyBtn**: a command with one tab per package manager and a copy button, in the same frame as a Code block. Shiki highlights the commands on the server.
- **Code**: a code block (adapted from shadcn/ui's Code Block): optional title header, optional line numbers, a copy button (in the header, or floating top-right on hover without a title), highlighted on the server in Ayu Dark. A language outside `CODE_LANGUAGES` or empty code: plain text, or nothing for empty code.
- **TweetCard**: an embedded tweet.
- **Chart** (blog posts only): a titled line or bar chart (shadcn/ui chart on Recharts) with "Source: …" under it and a "Show the data" table. The chart mounts, and draws in over 800ms, the first time a third of it is on screen; Recharts' code is only fetched on posts with a chart. Hovering shows each series' value; two or more series get a legend. The admin refuses data that doesn't parse (`parseChartData`), naming the row and column.
- **Editor's note** (blog posts only): an aside labelled "Update · <date>" (accent border) or "Correction · <date>" (red border) above its rich text. The newest Update sets the post's Updated date; corrections don't.
- **Sources** (blog posts only): a section headed "Sources" (renamable) listing links, each opening in a new tab, followed by "· <publisher>, <date>" when either is set. The admin refuses a URL that doesn't start with http:// or https:// (`validateSourceUrl`), naming the field.

**How to get to it**: any page or post that uses the block. `/ui/script-copy-btn` and `/ui/tweet-card` render the last two with fixed data.

**Driving it**: add the block to a page in the admin, reload the public page, screenshot it. For ScriptCopyBtn and Code, switch tabs and click copy: the button's label turns to "Copied" for 2 seconds.

**Gotchas**

- Images are served from the R2 bucket's domain (`https://media.walterspieler.dev/<filename>`, docs/adr/0006). Each `srcset` entry from 640px up is one of the widths stored at upload (640, 1080, 1600, WebP; docs/adr/0005), straight from R2; the smaller entries Next adds point at the 640px file. An image missing any width (uploaded before them, not yet backfilled) goes through `/_next/image` instead. GIFs load straight from R2 as uploaded. Only a post's main image gets a `<link rel="preload">`.
- **Image and Quote blocks render nothing**: the admin offers them, but `Content` has no case for them.
- ScriptCopyBtn ignores its "Code language" and "Show multiple package options" fields.
- A rich-text link to an internal document renders "Internal link coming soon".
- A chart below the fold stays an empty box until scrolled to: scroll it a third into view before reading its SVG, and wait a second for the draw-in.
- TweetCard fetches the tweet from X when the page renders and caches it for a day; offline, for a deleted tweet or an invalid id, it shows a "not found" card and never fails the build. A failed fetch is kept for an hour, so the page tries again within the hour.

## SEO metadata, sitemap, robots

**What exists**

- Each page's `<head>` comes from its **meta** (SEO tab in the admin): title, description, share image. Empty fields fall back to the owner's name, "Portfolio of Thibault Walterspieler" and `/images/og/main_en-gb.png`.
- `/sitemap.xml`: the fixed pages plus every published post, on `https://walterspieler.dev`.
- `/robots.txt`.

**How to get to it**: the `<head>` of any page; the two files.

**Driving it**

- Read `document.title` and the `meta[name=description]`, `meta[property^="og:"]`, `meta[name^="twitter:"]` tags.
- Edit a page's meta in the admin, reload, read the tags again. Clear a field and confirm the fallback.

**Gotchas**

- `og:url` is `/` on every page.
- Sitemap URLs are hard-coded to production, whatever `NEXT_PUBLIC_BASE_URL` says.

## Revalidation

**What exists**: every public page reads the CMS through `src/lib/payload/queries.ts`, cached under one tag (`CMS_CACHE_TAG`) until a save expires it. Saving or deleting any page, post, experience, social link or media, or saving Me or the Main menu, expires the tag in-process (`src/payload/hooks/revalidate-cms.ts`), so the next request re-renders. A draft saved over a draft (autosave) expires nothing. Visitors see published posts only.

**How to get to it**: save a document in the admin and watch the server log ("Revalidation: expired the CMS cache").

**Driving it**

- Needs a production build (see SKILL.md, step 5): `next dev` renders every request, so a stale page can't be seen.
- Load a post page twice (`x-nextjs-cache: HIT`), publish an edit through the admin or `PATCH /api/blogPosts/<id>`, reload: the edit shows, and the inner menu on `/blog` too.
- Save a draft of that post (`?draft=true`): the public page keeps the published text.

**Gotchas**

- `pnpm seed` passes `context.disableRevalidate`: outside Next.js there is no cache to expire.
- `cacheLife("max")` also refreshes a page in the background after 30 days. Blog post pages refresh daily instead, to pick up their Views (hourly while PostHog fails; docs/adr/0008), and so does any page with a TweetCard block, to pick up the tweet; nothing else does. Without `POSTHOG_PERSONAL_API_KEY`, blog post pages keep the 30 days.
- A failed revalidation is logged and never blocks the save.

## Redirects

**What exists**: permanent redirects for old URLs. `/works` → `/experiences`, `/99Stud` → `/99stud`. A fixed list of `/fr/…` and `/en/…` paths (home, blog, experiences, works, 99Stud, open-source, legal notice) → the same without the prefix; any other `/fr/…` or `/en/…` path is not redirected.

**How to get to it**: request the old URL.

**Driving it**: `curl -sI localhost:2499/fr/blog` shows a 308 to `/blog`.

**Gotchas**: redirects live in `next.config.ts`, except `/99Stud` → `/99stud`, which lives in `src/proxy.ts`: `next.config.ts` matches paths case-insensitively, so that rule would also catch `/99stud` and loop.

## Admin (Payload)

**What exists**: the Payload admin at `/admin`, unbranded. Collections: Users, Pages, Blog Posts, Experience Posts, Experiences, Socials, Media. Globals: Me, Main Menu. Blog and experience posts have drafts with autosave and an SEO tab.

**How to get to it**: `/admin` (logged out shows the login screen).

**Driving it**: log in with the seeded user; create, publish and unpublish a post; check the public side after each step.

**Gotchas**

- Media uploads go to the R2 bucket `walterspieler-media` and need `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. Local development writes to the production bucket; the file is renamed `walterspieler_<uuid>`, and each image is also stored at 640, 1080 and 1600px as WebP (`sizes.w640` etc., files named `<name>-w640.webp`; an image narrower than a width keeps its own width there).
- A media document's URL is `https://media.walterspieler.dev/<filename>`, built from its filename when read; Payload's `/api/media/file/<filename>` answers 404 (docs/adr/0004).
- On a local database from before R2, the first `pnpm dev` stops on Payload's schema push asking to delete the `_key` and `prefix` columns: answer `y` in the dev server's terminal.
- The seed creates no media, and without the R2 keys nothing can be uploaded. To see images locally, insert a `media` row (plus its `media_locales` alt) whose `filename` is an existing production file's, copied from the public `/api/media` on production, then attach it to a post. Fill its `sizes_w640_filename`, `sizes_w1080_filename` and `sizes_w1600_filename` too, or the image goes through the optimizer.
- Never delete such a row, or replace its file, in the local admin: Payload then deletes the production file it names from R2. Remove it with SQL.
- The REST API is public for blog posts, experience posts, experiences and media; pages, socials and users answer 403 when logged out.

## Analytics

**What exists**: PostHog page views, Vercel Speed Insights, and Umami in production.

Each blog post's header also shows its Views ("6K views", with an eye icon; hovering or focusing it opens a tooltip with the exact views and readers, "5,987 views by 4,783 readers since March 2024"), read from version 2 of the PostHog endpoint `blog_post_views` (`src/lib/analytics/queries.ts`) and cached for a day.

**Driving it**: nothing to drive locally for capture. In development PostHog sends no events and Speed Insights only logs to the console. To see Views, set `POSTHOG_PERSONAL_API_KEY` (scope `endpoint:read`) and open a post whose slug has views on production, such as `biome-js-prettier-eslint-killer`; the seed's posts have none.

**Gotchas**: without the key, or when PostHog fails, the header shows no count and the build still succeeds. A failure goes to the server log and is kept for an hour, so the page retries within the hour; `POSTHOG_PERSONAL_API_KEY=wrong pnpm build` lists blog posts at `1h`. Editing the endpoint's query in PostHog creates a new version: the site keeps reading the pinned one until `BLOG_POST_VIEWS_URL` moves.
