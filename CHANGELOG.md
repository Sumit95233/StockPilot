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
