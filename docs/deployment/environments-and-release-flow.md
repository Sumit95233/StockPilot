# Environments & Release Flow

| Environment | Purpose | Data Policy |
|-------------|---------|-------------|
| Development | Local dev & unit tests | Synthetic data only |
| Preview (Vercel) | PR verification of uploads & metrics | Isolated staging DB & bucket |
| Production | Real seller workspaces | Prod PG & private bucket; no demo mixing |

**Release flow:** `Tests -> Vercel Preview -> Verify upload & calculations -> Migration -> Production deploy -> Monitoring`.

Rollback strategy: instant Vercel deployment rollback, expand-contract DB migrations, and `metric_version` tags for safe analytics recomputation.
