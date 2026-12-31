## Summary

<!-- Describe what this PR changes and why. -->

## Related Phase / Area

- [ ] Phase 0 — Blueprint / Docs / Schemas
- [ ] Phase 1 — Foundation (Workspace, Auth, DB)
- [ ] Phase 2 — Data Engine (Validation, Cleaning, Metrics, Reconciliation)
- [ ] Phase 3 — Dashboard (Overview, SKU, Channel, Leakage)
- [ ] Phase 4 — Automation (Cron, Alerts, Exports)
- [ ] Phase 5 — Pilot / API Sync

## Verification Checklist

- [ ] No secrets, `.env` values, or real customer/seller files committed
- [ ] Changes align with frozen definitions in `docs/metrics/metric-dictionary.md`
- [ ] If calculation logic changed: golden test cases updated & dashboard/export totals match
- [ ] If upload pipeline changed: repeated uploads remain idempotent (no double-counting)
- [ ] `repo-check` workflow passes
