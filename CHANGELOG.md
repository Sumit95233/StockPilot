# Changelog

All notable changes to StockPilot will be documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added (Phase 0 — Blueprint & Repository Architecture)
- Repository hygiene files (`.gitignore`, `.gitattributes`, `.editorconfig`, `LICENSE`).
- Project overview, governance docs, and environment variable template.
- Complete product documentation synthesizing Indian SME vision and D2C profitability MVP blueprint (31 December 2026).
- Modular monolith architecture documentation, 3-zone PostgreSQL data separation, and ADRs 0001–0004.
- Frozen v1 metric definitions (`Net sales`, `CM1`, `CM2`, `CM3`, `RTO/COD impact`, `Fee reconciliation`, `CAC vs revenue`).
- End-to-end 6-step & 7-step seller journey docs, validation error spec, automation plan, and future API sync design.
- 5-phase implementation roadmap, 7-point first-release checklist, and pilot plan.
- Deployment, environment, Vercel setup, and operations runbook docs.
- Canonical Common Data Model JSON Schemas, upload template JSON Schemas, and ER diagram.
- Five standard CSV upload templates (`orders`, `returns`, `settlements`, `ad_spend`, `sku_costs`) and channel mapping specs.
- Complete directory scaffolding (documentation-only, no application code yet) for `apps/web`, `services/data-engine`, `services/workers`, `database`, `tests`, `infra`, and `scripts`.
- Lightweight GitHub Actions check validating JSON schemas, CSV templates, and repo hygiene.

### Added (Wave 1–2 — Working MVP Modular Monolith)
- PostgreSQL 3-zone migrations (`0001_init_zones.sql`, `0002_rls_and_indexes.sql`) + synthetic demo seed (`001_demo_workspace.sql`).
- Python exact `Decimal` data engine (`services/data-engine/`) with 9/9 golden tests + channel mapping, edge-case, 500-row idempotency & worker tests.
- Background workers: `run_refresh.py`, `evaluate_alerts.py`, `weekly_digest.py`.
- Synthetic Indian D2C dataset (`Kaveri Craft D2C`, 56 orders across Amazon/Flipkart/Myntra/Shopify) with verified 100% Python == TypeScript parity.
- Next.js 15 + TypeScript + Tailwind + Recharts web app with 10 interactive pages, 14 API routes, drag-and-drop CSV upload, auto-channel mapping, inline error inspector, live channel/date `FilterBar`, `SkuDetailDrawer`, Order/UTR search, security headers, `vercel.json`, and live 7-point First-Release Readiness panel.
