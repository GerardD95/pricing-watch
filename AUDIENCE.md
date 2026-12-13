# Audience

## Who
Developers, indie hackers and tech leads at small teams (1–20 people) who pick or leave hosted dev tools (hosting, DB, email API, auth, analytics, monitoring, AI/coding tools). Often solo decision-makers paying with a personal/team card. Secondary: engineering managers watching spend.

## Context / triggers
- "Is X still free?", "what are Y's free-tier limits *now*?", "did Z just raise prices?"
- Got a surprise invoice, a deprecation email, or saw a HN/Reddit/X thread about a pricing change.
- Comparing 2–3 tools for a side project or startup, wants entry-tier limits side by side.
- Lands via search ("<tool> pricing", "<tool> free tier limits"), HN, RSS, a shared link.

## Tone and vocabulary
Terse, factual, no marketing. Words they use: free tier, limits, quota, seats, MAU, egress, overage, usage-based, rate limit, hobby plan, changelog, diff. Avoid: "unlock", "supercharge", "best-in-class", exclamation marks, emoji, hype, filler intros. Dates in ISO (2026-12-13). Show numbers as the vendor wrote them.

## Trust signals they look for
- Source link on every claim; verbatim quotes, not paraphrase.
- Timestamp of last check and of last change; visible failure state when scraping breaks.
- Open source repo + git history of every snapshot; methodology page (robots.txt, frequency, confirmation rule).
- Clear disclosure of affiliation (none today); no fake urgency; no signup wall; no tracking-heavy page.
- Honest limits ("may be incomplete, verify on vendor site").

## UI conventions they already know
GitHub / docs-site look: system or monospace font, dark mode following OS, dense tables, `+`/`-` diff coloring, permalink-style URLs (`/tools/<id>/`), RSS, keyboard-friendly filtering, no carousels/modals/popups, fast static pages, works without JS.

## What makes them convert (subscribe / click)
- Instant answer above the fold (current free-tier lines + "last changed").
- RSS/email for *only* tools they use (per-tool feeds).
- Relevant, labelled affiliate link next to a real data point (e.g. when a free tier shrinks, alternatives with a higher free limit) — never replacing data.
- Trust accumulated by being right: confirmed changes with diffs and sources.

## How the product applies this
Terse copy; dark mode; monospace diffs; filterable table; per-tool RSS; source + timestamp on every item; no popups; affiliate disclosure on /about/ and `rel="sponsored"` if ever added.

## Design direction
Readers are developers choosing tools. They scan like `git diff` or Hacker News: dense rows, numbers first, every claim linkable.
- **Identity:** a diff-native ticker. GitHub-dark neutral base (light variant follows the OS), diff green/red as the only strong colours, yellow reserved for "changed today" and focus. Links are underlined, not blue.
- **Type:** system sans for names and headlines, monospace with tabular numerals for prices, limits and timestamps. Section labels are small caps-style mono-ish uppercase.
- **Recognition:** each vendor's own favicon in rows (fetched once by `scripts/icons.mjs` and committed; no hot-linking, no third-party calls). Monogram fallback.
- **Scan path:** value prop, then the latest changes strip (or, when quiet, "0 confirmed changes in 30 days" plus a "recently verified by hand" list so the page is never dead), then the dense table.
- **Changes:** type tags (PRICE/LIMIT/FREE TIER), `+`/`-` bars (not colour alone), "changed today" row highlight, "new since your last visit" dot (localStorage only, nothing sent).
- **Compare:** side-by-side columns; best value highlighted with a "lowest" label, only computed from hand-verified plan data.
- **Keyboard:** `/` search, arrows or j/k move, Enter opens, Esc clears.
- **Mobile:** table rows become labelled cards. Motion: a slow live-dot pulse only, off under `prefers-reduced-motion`.
