# Multi-Tenancy, Authentication & Access Control

`workspace_id` is the strict tenant isolation boundary across database rows, cache keys, API responses, background jobs, and object storage prefixes.

| Role | Permissions |
|------|-------------|
| **Owner** | Full control, settings, members, data export/deletion, uploads, dashboards |
| **Analyst / Ops** | Upload templates, view error reports, explore reconciliation/dashboards, export |
| **Viewer** | Read-only access to dashboards, KPIs, and published reports |

- Every API route verifies authenticated user + `workspace_id` membership before data access.
- PostgreSQL Row-Level Security (RLS) recommended in Phase 1 as defense-in-depth.
- Demo/seed workspaces carry `is_demo = true` and stay strictly separated from production customer workspaces.
