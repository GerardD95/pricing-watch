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
Readers are developers who scan, not read. They live in terminals, `git diff`, changelogs and status pages, and trust sources they can cite.
- **Identity:** "financial-times-meets-terminal". Warm paper (`#f6f3ea`) with a single vermilion accent, not the default GitHub blue/grey. A serif (Charter/Georgia) is used for headlines and one-line verdicts. Monospace carries every number, price and diff. Pairing is deliberate: the serif says "reporting", the monospace says "verbatim data".
- **Layout:** double-rule masthead with a dateline (`date · 30/30 sources ok`) as a trust signal. Newest changes first as bordered cards; the diff uses red/green bars plus `+`/`-` so colour is never the only signal. Dense table with sticky uppercase headers and tabular numerals.
- **Mobile:** the table collapses into labelled cards.
- **Motion:** only a slow pulse on the live dot and a press-down on buttons; both respect `prefers-reduced-motion`.
- **Empty state:** "Quiet so far" explains the two-observation rule instead of showing a blank.
- **Dark mode:** warm charcoal, same accent.
