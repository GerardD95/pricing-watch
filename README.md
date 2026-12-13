# Pricing Watch

Tracks public pricing pages and free-tier limits of ~30 developer tools, stores every version in git, and publishes only **confirmed, diffed, source-linked** changes as a static site + RSS feed + newsletter-ready markdown digest.

## How it works
1. `data/tools.json` – tracked tools and their public pricing URL.
2. `scripts/fetch.mjs` – daily: checks `robots.txt` (skips disallowed URLs), fetches with an identifying User-Agent (1.5 s between requests), extracts visible lines containing prices/limits, writes `data/snapshots/<tool>.txt` and `data/state/<tool>.json`.
3. A change is recorded in `data/changes.json` only after it is seen on **two consecutive runs** (filters A/B tests/glitches). First run = baseline, no fake changes. Failures are shown as errors, never filled in.
4. `scripts/build.mjs` – builds `dist/` (home, tool pages, changes, methodology, `feed.xml`, `sitemap.xml`, `digest.md`). All displayed text is verbatim from the source.
5. `.github/workflows/scrape.yml` – daily cron: fetch → commit data → build → deploy to Cloudflare Pages (deploy step auto-skips until secrets exist).

```
npm ci && npm test && npm run fetch && npm run build   # output in dist/
```
`SITE_URL` env sets canonical/feed URLs (default `https://pricing-watch.pages.dev`).

## Deploy (Cloudflare Pages, free) — needs a user login
See [DEPLOY.md](DEPLOY.md). Docs: [AUDIENCE.md](AUDIENCE.md), [MONETIZATION.md](MONETIZATION.md) (not active), [METRICS.md](METRICS.md).

## Data quality
Automated extraction only produces raw, unverified lines (collapsed on tool pages). Plan tables and one-line free-tier summaries come from `data/curated.json`, hand-verified per tool with `evidence` strings that must still appear in the latest snapshot (otherwise the page shows “re-verify”). `scripts/check.mjs` (part of `npm test`) fails CI on malformed entries or junk plan labels. Tools without a curated entry show only the source link, raw lines and confirmed changes.

## Adding a tool
Add `{id, name, category, url}` to `data/tools.json`; confirm the URL is allowed by the site's robots.txt and ToS and that `npm run fetch -- <id>` extracts ≥5 lines. Pages that render prices client-side only (JS) are not supported.

## Known limits
Line-level extraction (no plan parsing), US-based fetch (currency/plan variance), JS-rendered pages unsupported, layout changes can produce noisy diffs – review `data/changes.json` weekly.
