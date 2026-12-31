# System Overview — Modular Monolith

StockPilot follows a **modular monolith** architecture: one primary web application, one managed PostgreSQL database, one clear Python/Pandas processing pipeline, one private object storage bucket, and scheduled background workers.

```mermaid
flowchart LR
    U["Seller / Business Owner"] --> W["Next.js Web App & API (Vercel)"]
    W --> A["Auth & Workspace RBAC"]
    W --> S["Object Storage (Raw, Errors, Exports)"]
    W --> P["Python + Pandas Data Engine"]
    P --> DB1[("PostgreSQL: Raw Zone")]
    DB1 --> P2["Validation, Cleaning & CDM Mapping"]
    P2 --> DB2[("PostgreSQL: Cleaned Zone")]
    DB2 --> P3["Profitability & Fee Reconciliation"]
    P3 --> DB3[("PostgreSQL: Analytics Zone")]
    DB3 --> W
    CRON["Cron / Queue Worker"] --> P3
    CRON --> AL["Alerts & Weekly Email Digest"]
    AL --> U
```

## Module Boundaries

| Module | Location | Responsibility |
|--------|----------|----------------|
| Web App & API | `apps/web/` | Auth, workspaces, upload UI, dashboards, exports, API handlers |
| Data Engine | `services/data-engine/` | Parsing, validation, cleaning, mapping, reconciliation, profitability math |
| Background Workers | `services/workers/` | Daily refresh, threshold alerts, weekly digests, future API sync |
| Database | `database/` | Migrations, zone tables, constraints, idempotency keys |
| Schemas | `schemas/` | Shared JSON Schema contracts across web, engine, and templates |
| Templates | `templates/` | Standard CSV templates and channel mapping specs |
| Infrastructure | `infra/` | Hosting, DB backups, object storage policies, monitoring |
