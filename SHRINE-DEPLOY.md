# Shrine API deployment

The shrine page now calls `https://shrine-api.annynn1990.workers.dev` instead of the Vercel API.

## Cloudflare resources

- Worker: `shrine-api`
- D1 database: `wme-shrine`
- D1 binding: `DB`
- Tables: `shrine_state`, `shrine_sessions`, `auth_attempts`
- Initial data: imported from `data/shrine-lamps.json` (80 slots, 2 occupied)

## Required secrets

Set these two **Worker Secrets** in Cloudflare Dashboard → Workers & Pages → `shrine-api` → Settings → Variables and Secrets:

- `SHRINE_CODE_1`
- `SHRINE_CODE_2`

Choose two new, different, strong codes. Do not reuse the old four-digit codes that were embedded in the previous public HTML. These values must be added as **Secret**, not plain-text variables. The Worker intentionally rejects authentication until both secrets are configured.

## Deploy from GitHub

The Worker source and Wrangler config are committed as `worker.js` and `wrangler.jsonc`. Connect the repository `annynn1990/WONGMING-AI` to Cloudflare Workers Builds (or deploy with Wrangler after authenticating). Keep the D1 binding configured as shown in `wrangler.jsonc`.

## Frontend

The static page remains `shrine.html` in the GitHub repository. GitHub Pages can serve the page; it does not run the API. The Worker handles reading/writing data and two-step admin authentication. Admin sessions expire after 30 minutes; step-one challenges expire after 3 minutes; repeated failed attempts are rate-limited.

## Data note

The current D1 copy was seeded from the repository JSON. Future edits are stored in D1. Export D1 periodically if you need an additional off-platform backup.
