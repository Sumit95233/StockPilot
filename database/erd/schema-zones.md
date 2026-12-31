# PostgreSQL Table Inventory by Zone

| Zone | Planned Tables | Purpose |
|------|----------------|---------|
| `core` | `users`, `workspaces`, `workspace_members`, `channels`, `alert_rules` | Auth, multi-tenancy, channel config |
| `raw` | `upload_batches`, `raw_upload_rows`, `validation_errors` | Immutable audit trail & error reporting |
| `cleaned` | `skus`, `orders`, `order_items`, `returns`, `settlements`, `ad_spend` | Idempotent canonical data model |
| `analytics` | `calculation_runs`, `profitability_daily_sku`, `profitability_daily_channel`, `reconciliation_variances`, `leakage_exceptions` | Versioned KPIs matching dashboard & exports |
| `ops` | `alerts`, `report_exports`, `job_runs`, `sync_checkpoints` | Automation, logs & future API sync state |
