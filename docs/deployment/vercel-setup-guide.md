# Vercel Hosting Blueprint

Phase 1+ deployment guide (no `vercel.json` committed in Phase 0).

- Framework: Next.js | Root Directory: `apps/web`
- Keep Production and Preview env vars strictly isolated.
- Mark all secrets server-only (never `NEXT_PUBLIC_`).
- Enable Deployment Protection on Preview URLs.
- Trigger daily refresh securely via `CRON_SECRET`; offload heavy Pandas batch processing to the Python data engine rather than large serverless route bodies.
