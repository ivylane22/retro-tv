# Running Retro Bollywood TV

## How the site is built
- Static site built with Eleventy 3 from `src/`. GitHub Actions builds and deploys to GitHub Pages on every push to `main`.
- `npm install` then `npm start` to preview locally at http://localhost:8080/retro-tv/.
- The TV logic is `src/assets/tv.js`. Content rules (Hindi/Indian only) live at the top of that file in `isAllowed()`.

## Configuration (no code changes needed)
| File | What it controls |
|---|---|
| `src/_data/site.json` | Site name, URL (canonical links, sitemap), contact email, jurisdiction, policy date |
| `src/_data/monetization.json` | Ads on/off, AdSense client and slot IDs, rights gates |
| `src/_data/analytics.json` | GA4 measurement ID and which event groups are sent |
| `src/_data/consent.json` | Cookie banner text; bump `version` to re-ask everyone |
| `src/_data/channels.json` | Channel notes (pages build only when `verified` and `published` are true) |
| `src/_data/blocklist.json` | Takedown list: channel names or stream URLs to remove from the TV |

## Publishing content
1. Copy a file from `content-templates/` into `src/articles/` (file name becomes the URL).
2. Write it, list sources, keep `draft: true` while working.
3. Delete the `draft` line to publish. It then appears in the article list, the sitemap and the home page.

Rules that keep the site AdSense-safe and useful:
- Original writing only. No pasted or lightly reworded text from other sites, no AI bulk pages.
- No page per stream or per channel just because it is in the playlist. A channel note needs real, sourced history.
- Don't embed or screenshot copyrighted video, posters or logos.
- If a piece tells readers to watch something on the TV, set `streamLinked: true` (ads switch off for that page).

## Analytics events (GA4)
Sent only after the visitor accepts analytics: `page_view` (automatic), `channel_select`, `band_change`, `guide_open`, `tune_in_click`, `tv_power_on/off`, `playback_start`, `playback_error`, `search` (term trimmed to 40 chars), `favorite_add/remove`, `watch_progress` (every 60 s of visible playback), `fullscreen_enter`, `ad_slot_view` (filled ad at least half visible, only with ads consent).
Register `channel_name`, `band`, `slot` and `reason` as custom dimensions in GA4 to report on them.

## Turning on ads: checklist
1. **Custom domain.** AdSense won't approve a `github.io` subfolder. Buy a domain, add it under Settings, Pages, Custom domain, then set `site.url` to it (for example `https://retrobollywood.tv`). The build switches paths automatically. This also makes `robots.txt` effective (crawlers only read it at the domain root).
2. **Content first.** Publish a solid base of original articles before applying; one article is not enough.
3. **Apply** at adsense.google.com, add the site, and paste your `ca-pub-...` ID into `adsenseClient`.
4. **Create ad units** in AdSense for each slot and paste the slot IDs into `monetization.json`.
5. **ads.txt.** Create `src/ads.txt` with the line AdSense gives you and add `"src/ads.txt": "ads.txt"` to passthrough copy (needs the custom domain to sit at the root).
6. **EEA/UK/Swiss visitors.** Google requires a Google-certified consent platform for ads served there. The simplest route is AdSense's own Privacy & messaging (it replaces this banner for those regions) or a certified CMP. The built-in banner already sends Consent Mode v2 signals.
7. Set `enabled: true`. Ads appear only on original editorial pages. Leave `allowOnTvPage` and `allowOnStreamLinkedPages` false unless you hold the stream rights in writing.
