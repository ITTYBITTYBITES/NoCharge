# Coo's Joint Theater: video sync and indexing audit

Scope: `/experiences/coosjoint/theater/` and its animated-short embeds. Game trailers on other experience pages are out of scope and must stay out of the theater.

Status: sections 1–3 are the original audit. Section 4 records what was implemented after it (schema fields, video sitemap, robots reference). Section 5 keeps the remaining owner follow-ups.

## 1. Automated YouTube sync

- **Finding:** no automated sync exists in this repository. `.github/workflows/` contains only `deploy.yml` (Deploy to GitHub Pages), `production-uptime.yml` (scheduled uptime check) and GitHub's `pages-build-deployment`. No workflow, script, or cron touches YouTube. `gh workflow list` shows the same three.
- **Consequence:** the last sync run status and its logs cannot be checked from this repo. They must be inspected in the system that actually runs the sync, if one exists. Until that is identified, new uploads reach the theater only by hand.
- **Channel check:** fetching the channel uploads page (`@CoosJoint/videos`) returned a 401 error page. The page showed a different channel name, so it could not be used to compare the last two uploads. **No videos or thumbnails were added in this run.** Adding an unverified ID would break the existing rule that every entry is a verified animated short.

## 2. Video inventory (current source of truth: `src/content/coosJointTheater.ts`)

18 episodes across 4 series. All IDs are 11 characters, unique, and each has a local WebP poster in `public/images/coosjoint/theater/` (18 of 18 present).

| Series | Layout | Episodes | Video IDs |
| --- | --- | --- | --- |
| 5:00 AM — Pre-Open (`5-am-pre-open`) | multi-episode, numbered 1–5 | 5 | tQfj5i4JHP0, m-U_bMPtzFw, MsNVcdi-aRs, +2 |
| Parkside (`parkside`) | multi-episode | 5 | opRSy94_vSc, -LOUI2_Ifb8, +3 |
| Closing Time (`closing-time`) | multi-episode, numbering has gaps (1, 3, …) | 5 | xnqVCN3lkhQ, UAA_OxnJY9s, +3 |
| Closing Time — Seasonal Specials (`closing-time-seasonal-specials`) | single-block, unnumbered | 3 | Q_CjHtNsenw, VSkMBIo0HSs, +1 |

Embed format: `https://www.youtube-nocookie.com/embed/{id}?autoplay=1&rel=0`. It is generated only after a visitor clicks the poster. The `coos-theater-test` assertion confirms no `bNMkbd4iv-g` (Coos Cafe trailer) on the page.

## 3. Initial HTML, lazy loading, consent

- **Initial HTML contains no iframe, no `youtube.com` or `ytimg.com` URL.** Verified in `dist/experiences/coosjoint/theater/index.html` by `coos-theater-test`.
- **Posters:** `<img loading="lazy">` in `ClickToLoadYouTubeTrailer`, local files only. No remote thumbnail is requested.
- **Consent gating:** the component is a click-to-load button. No video request is made before the click. This is a privacy gate that delays the embed request. It is not a cookie-consent gate. Ad and analytics scripts on `/experiences/*` were not audited in this run.
- **Single vs. multi-episode:** three series show a numbered grid; the seasonal block uses unnumbered titles. Both render through the same `theater-card` component.

## 4. Indexing and metadata

| Item | State | Notes |
| --- | --- | --- |
| `VideoObject` JSON-LD | Present, 18 entries in the `@graph` | `name`, `description`, `thumbnailUrl` (local WebP), `embedUrl` (nocookie), `url` (on-page anchor), `sameAs` (`youtu.be`). `uploadDate` stays absent (unverified); `duration` appears only where the source file already verified it. |
| `CreativeWorkSeries` | 4 entries | Matches series count. |
| `FAQPage` | Present | 3 questions. |
| Sitemap `<video:video>` entries | Built | `video-sitemap.xml` is generated in `scripts/prerender.mjs` from the verified episode list: one `<url>` for the theater page and one `<video:video>` per short. `sitemap.xml` stays URL-only. |
| `robots.txt` | Allows `/`, names both `sitemap.xml` and `video-sitemap.xml` | Does not block the theater or any video route. |
| `X-Frame-Options` / `frame-ancestors` | Not in repo | Set at the edge. `SECURITY.md` documents `frame-src` including `https://www.youtube-nocookie.com` and the embed-only header exception. Nothing in the repo blocks the embed. |
| `frame-src` (CSP) | Allows `www.youtube-nocookie.com` | Documented in `SECURITY.md`; the edge config is outside this repo and was not verified live. |

## 4a. Implemented in this pass

- `src/site.ts` builds each `VideoObject` from the episode record: `thumbnailUrl` is the absolute local poster, `embedUrl` is `https://www.youtube-nocookie.com/embed/<id>` (no autoplay), `url` is the theater-page anchor that owns the video, and `sameAs` records the YouTube watch page. No upload date or runtime is invented; the single verified `PT20S` runtime is the only duration emitted.
- Watch-page eligibility is handled by pointing `url` at the page that actually plays the video rather than at `youtu.be`. The short is playable in place after a click, so no separate watch page has to be invented; `sameAs` keeps the YouTube identity discoverable.
- `scripts/prerender.mjs` writes `video-sitemap.xml` with `video:thumbnail_loc`, `video:title`, `video:description`, `video:player_loc` (nocookie embed), and `video:duration` only for a verified ISO-8601 runtime. It reuses the same `theaterSeries` list as the page, so an unverified episode cannot appear in either place.
- `public/robots.txt` lists the new sitemap next to the main one.
- `scripts/coos-theater-test.mjs` pins all of it: one `embedUrl` per episode in the initial HTML, no iframe and no player pre-armed, absolute local thumbnails, one `<url>` with 18 `<video:video>` entries, and no publication dates.

## 5. Remaining owner follow-ups

1. **Identify the sync.** Find the job that the uptime or channel process relies on, record its last successful run, and keep its log retention. If none exists, state so in the owner checklist.
2. **Source of truth.** Keep `coosJointTheater.ts` as the hand-verified list. Add an entry only after the video is public and the ID checked against the channel page; the page and the video sitemap both follow it automatically.
3. **Thumbnails.** Keep local posters. Add one unique WebP per episode, named by episode ID, and keep the existing `theater-card` format.
4. **Remaining schema fields.** `uploadDate` and further `duration` values need channel-verified data. Add them to the source record, and they flow into both the JSON-LD and the sitemap without a code change.
5. **Edge headers.** Confirm `frame-src` and `frame-ancestors` in the live Cloudflare config match `SECURITY.md`. Keep `/experiences/*` ad-free and free of main-site social links.
6. **Search Console.** Submit `video-sitemap.xml` once the deploy is live and confirm the theater page is reported as a video host page.
7. **Checks to keep green.** `scripts/coos-theater-test.mjs` (18 unique IDs, no iframe in HTML, no game trailer on the theater, exactly one nocookie `embedUrl` per episode, and the generated video sitemap).
