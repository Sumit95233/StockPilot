# Technology Stack

| Layer | MVP Technology | Responsibility |
|-------|---------------|----------------|
| **Frontend** | Next.js + TypeScript | Workspace UI, upload flows, dashboards |
| **Backend** | Next.js API / server functions | Auth, APIs, workspace & business rules |
| **Database** | Managed PostgreSQL | Users, workspaces, raw/cleaned/analytics tables |
| **File Storage** | Object storage (S3-compatible / Vercel Blob) | Raw uploads, error reports, generated exports |
| **Data Processing** | Python + Pandas | Parsing, validation, mapping, reconciliation, calculations |
| **Charts** | Recharts (or equivalent) | KPI cards, trend lines, margin waterfalls |
| **Hosting** | Vercel | App & API deployment, preview environments |
| **Background Jobs** | Cron / queue worker | Daily recalculation, threshold alerts, weekly digests |

## Deferred Infrastructure (Avoid in MVP)
- Kubernetes / microservices mesh
- Separate data warehouse (Snowflake / BigQuery)
- Streaming event buses (Kafka)
- Heavy LLM orchestration prior to trusted base metrics

## Precision Rule
Use `NUMERIC(14, 2)` in PostgreSQL and Python `Decimal` for monetary math — never IEEE-754 floats for reconciliation variance checks.
