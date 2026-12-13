# Metrics

Targets are goals, not forecasts. Measurements start after deployment; all values below begin empty.

| Metric | Source | Where to read | Target (month 3 / 6) |
|---|---|---|---|
| Tools tracked / healthy | `data/state/*.json` `status` | site home table | 30 / 40, ≥90% ok |
| Confirmed changes / month | `data/changes.json` | /changes/ | track (no target) |
| Visitors, top pages | Cloudflare Web Analytics (free, enable in dashboard) | CF dashboard | 500 / 2,000 monthly |
| Search impressions/clicks, indexed pages | Google Search Console (add after deploy) | GSC | 5k / 20k impressions |
| RSS/newsletter subscribers | newsletter provider (not set up) | — | 50 / 300 |
| Affiliate clicks / revenue | not active | — | $0 until approved |
| Maintenance time | self-report | — | ≤1–2 h/week |

Kill/pivot rule: if after 6 months indexed pages <20 or traffic <200/mo, stop adding tools and reassess.
Data-health check: weekly glance at the home table's Status column; any `error` or `blocked-by-robots` needs a fix or removal.
