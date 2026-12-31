# Operations Runbook

- **Backups:** Daily managed PostgreSQL backups + PITR + object storage versioning; periodically test restores in staging.
- **Logging & monitoring:** Structured JSON logs (`request_id`, `workspace_id`, `upload_id`, `job_id`), never logging PII/secrets; error tracking separated per env.
- **Data export & deletion:** Owner-initiated workspace export and hard purge of DB rows + storage prefixes within retention SLA.
- **Calculation incident:** Pause alerts -> reproduce with synthetic golden fixture -> fix & add regression test -> recompute Analytics Zone -> verify dashboard vs export totals.
