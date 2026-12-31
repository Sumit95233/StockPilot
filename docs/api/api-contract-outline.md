# Planned API Contract Outline (No Code Yet)

| Group | Method & Route | Purpose | Phase |
|-------|----------------|---------|-------|
| Health | `GET /api/health` | Liveness & readiness | 1 |
| Auth | `POST /api/auth/*` | Sign-in, sign-up, session | 1 |
| Workspaces | `POST/GET/PATCH /api/workspaces/:id` | Workspace, GST basis & channels | 1 |
| Data Controls | `POST/DELETE /api/workspaces/:id/data` | Export / delete workspace data | 4 |
| Uploads | `POST /api/uploads/presign` | Signed private upload URL | 1 |
| Uploads | `POST /api/uploads/:id/process` | Trigger validation & cleaning | 2 |
| Uploads | `GET /api/uploads` & `/:id/error-report` | Upload status & error CSV link | 2 |
| Analytics | `GET /api/analytics/{overview,skus,channels,leakage}` | KPIs, CM1-CM3, exceptions | 3 |
| Reconciliation | `GET /api/reconciliation/{summary,orders}` | Fee variance & settlement gap | 3 |
| Alerts | `GET/PATCH /api/alerts` | List, acknowledge & thresholds | 4 |
| Reports | `POST/GET /api/reports/export` | Export summaries matching dashboard | 4 |
| Internal Jobs | `POST /api/internal/jobs/refresh` | Cron-authenticated daily refresh | 4 |
