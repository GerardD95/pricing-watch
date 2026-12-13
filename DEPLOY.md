# Deploy to Cloudflare Pages (free tier)

GitHub Pages is used as a temporary host until monetization starts (its terms discourage commercial use); migrate to Cloudflare Pages before any monetization.

Option A (recommended, 5 min, needs the user's Cloudflare login):
1. Create a free Cloudflare account at dash.cloudflare.com.
2. Create an API token (My Profile → API Tokens → *Edit Cloudflare Workers* template, or custom with `Account › Cloudflare Pages › Edit`). Note the Account ID (dashboard sidebar).
3. In the GitHub repo: Settings → Secrets and variables → Actions → add secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. First run only: `npx wrangler pages project create pricing-watch --production-branch main` (or create the project in the dashboard via “Direct Upload”, name `pricing-watch`).
5. Actions → “Scrape & deploy” → Run workflow. Site goes live at `https://pricing-watch.pages.dev` (the exact subdomain is shown in the dashboard; set repo variable `SITE_URL` to it).

Option B: Cloudflare dashboard → Pages → Connect to Git → pick this repo, build command `npm ci && npm run build`, output dir `dist`. (Daily data commits then trigger rebuilds; mind the 500 builds/month free limit.)

A custom domain (costs money) is NOT purchased; wait for approval.
