# Testing Strategy Pyramid

Maps directly to the 7-point First-Release Checklist:
- `unit/` — Pure rules, validators, rounding, and decimal helpers
- `integration/` — Upload -> Raw -> Cleaned -> Analytics DB round-trips & idempotency
- `e2e/` — Workspace signup, upload 5 templates, error CSV download, dashboard == export checks
- `golden-datasets/` — Immutable hand-calculated fixtures proving CM1/CM2/CM3 & RTO/COD accuracy
