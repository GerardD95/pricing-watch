# Distribution plan: Pricing Watch

Audience: developers and engineering leads choosing/using dev tools who want to know when pricing or free tiers change. Site: https://gerardd95.github.io/pricing-watch/ (RSS: /feed.xml, digest: /digest.md)
Principle: only share real, confirmed changes; every claim links to the vendor source; disclose authorship; no spam.

## Done without any login
- IndexNow ping on every daily deploy; sitemap (tool, compare, changes pages), canonical, JSON-LD, RSS autodiscovery link.
- Cookie-free visit counter, flows to the dashboard.
- Fixed double-prefixed font preload path.
- GitHub topics and homepage on the repo.

## Ranked channels
| # | Channel | Needs | Notes |
|---|---|---|---|
| 1 | Google Search Console + Bing Webmaster | user login | Tool/compare pages target "<tool> free tier limits" long-tail queries |
| 2 | Event-driven posts: when `data/changes.json` records a confirmed change for a well-known tool, post it (draft B) | account on target venue | The strongest hook: news, not promotion. Currently 0 confirmed changes; wait for the first real one |
| 3 | RSS directories / readers (Feedly, Inoreader, NewsBlur "add feed") | user account | Submit https://gerardd95.github.io/pricing-watch/feed.xml once |
| 4 | Show HN | HN account | draft A; best timed with a real change to show |
| 5 | dev.to / Hashnode: "Free-tier changes this month" (generated from digest.md) | account (GitHub OAuth) | Monthly, evergreen, links to tool pages |
| 6 | Reddit r/webdev, r/devops, r/SideProject (read rules first) | account | draft C |
| 7 | Answers on "is X's free tier still available?" questions (Stack Overflow, Reddit, vendor community forums) | account | Link the specific tool page, disclose |
| 8 | Awesome lists | personal GitHub | No fitting maintained list found (free-for-dev lists services, not trackers). Revisit if one appears |

## Measurement
Counter keys `pricing-watch-*`; RSS subscribers are invisible without a login service, so rely on visits and referrers.
