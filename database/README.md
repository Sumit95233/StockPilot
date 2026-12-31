# Database Architecture (Managed PostgreSQL)

Follows **ADR 0003** — strict logical separation into three zones inside one PostgreSQL database:
1. `raw` — Immutable uploaded batch rows & checksums
2. `cleaned` — Deduplicated canonical Common Data Model entities
3. `analytics` — Versioned, rebuildable profitability, reconciliation & alert tables

All application tables enforce `workspace_id` isolation (with RLS recommended in Phase 1).
