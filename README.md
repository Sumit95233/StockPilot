# StockPilot

[![StockPilot CI](https://github.com/Sumit95233/StockPilot/actions/workflows/repo-check.yml/badge.svg)](https://github.com/Sumit95233/StockPilot/actions/workflows/repo-check.yml)

> **The AI-powered operating intelligence platform for growing Indian businesses.**

*Build the profitability engine first. Automate repeatable work next. Scale integrations last.*

---

## Status

**Live Production SaaS — Deployed & Verified (Wave 10)**

- **Live App:** https://stockpilot-seven-ebon.vercel.app (Vercel Hobby, Mumbai `bom1`, **7/7** `/api/release-check` passing)
- **Web App (`apps/web/`):** Next.js 15 + TypeScript + Tailwind + Recharts — **15 interactive pages** (incl. What-If Profit Simulator, Ask StockPilot, Help & Glossary `/help` with EN/Hinglish Easy Mode, Product Tour, Multi-Tenant Auth `/login` with Sign In / Create Account / Demo Role Preview, and Printable CA Report) + **19 API routes** (`40/40` built routes, `28/28` Node tests passing).
- **Cloud Persistence & Auth:** Managed **Neon PostgreSQL** (`@neondatabase/serverless`, 3-zone schema + RLS, 20 tables across 5 schemas) + private **Vercel Blob** (`@vercel/blob`, `bom1`) + salted `crypto.scryptSync` password hashing with signed `HttpOnly` `Secure` session cookies.
- **Data Engine (`services/data-engine/`):** Python exact `Decimal` pipeline (ingestion, validation, cleaning, mapping, reconciliation, CM1/CM2/CM3 profitability, GST, cohorts, rate cards, pricing, RTO analyzer, reorder planner, intelligence, exporters, CLI) — **31/31 tests passing** (incl. golden TC-01–TC-09 & API/DB/CSV contract drift guard) with exact parity vs TypeScript integer-paise engine.
- **Database (`database/migrations/`):** Complete 3-zone PostgreSQL migrations (`0001_init_zones.sql`, `0002_rls_and_indexes.sql`, `0003_auth_and_state_cache.sql`) + demo seed (`001_demo_workspace.sql`) + `scripts/migrate_neon.mjs`.
- **Workers (`services/workers/`):** Daily refresh (Vercel Cron `0 2 * * *`), alert evaluator, fee audit, and weekly profitability digest scripts.

### Quick Start

```bash
# 1. Run the Next.js web app (local demo mode, or configure apps/web/.env.local for Neon + Blob)
cd apps/web
npm install
npm run dev
# Open http://localhost:3000

# 2. Run Python data engine & contract drift tests (31/31)
cd ../..
python -m unittest discover -s services/data-engine/tests -v

# 3. Smoke test live deployment
python scripts/smoke_live.py --base-url https://stockpilot-seven-ebon.vercel.app
```

---

## Mission & Vision

- **Mission:** Make intelligent, data-driven business decisions accessible to every growing Indian business.
- **Vision:** Become India's trusted business intelligence platform for SMEs, expanding across retail, D2C, wholesale, and beyond.

### Target Customers

- **Focused MVP Wedge:** Indian D2C brands and e-commerce sellers operating on **Amazon, Flipkart, Myntra, and Shopify**.
- **Broader SME Vision:**
  - Small and medium-sized retailers
  - Growing retail businesses with 1–10 outlets
  - Retail distributors and wholesalers
  - Business owners managing data in Excel, billing software, or disconnected systems

---

## Five Core Intelligence Areas

| # | Area | Key Business Questions | Horizon |
|---|------|------------------------|---------|
| 1 | **Sales Analytics** | How many orders arrived? Which products sell best? What is total and net revenue? | MVP |
| 2 | **Expense & Profit Analytics** | What are product cost (COGS), ads, shipping, and platform fees? What is real CM1/CM2/CM3 contribution? | MVP |
| 3 | **Inventory Analytics** | How much stock is available? Which SKUs are slow-moving? What is about to stock out? | Post-MVP / SME Expansion |
| 4 | **Transaction & Reconciliation** | Do customer payments, refunds, marketplace deductions, and bank settlements actually match? | MVP |
| 5 | **Business Intelligence & AI** | What is happening, why is it happening, and what action should the owner take next? | Exception Alerts (MVP) → AI Recommendations (Later) |

---

## How StockPilot Works (6-Step Working Process)

```text
Step 1: Business Data        → Amazon, Flipkart, Myntra, Shopify, Excel, payment records
Step 2: Data Collection      → Standard CSV/XLSX uploads (later: API sync)
Step 3: Data Cleaning        → Duplicates, missing values, invalid dates, unmatched SKUs
Step 4: Data Analysis        → Net sales, CM1/CM2/CM3, RTO/COD impact, reconciliation
Step 5: Dashboard            → Charts, tables, KPIs, leakage lists, downloadable exports
Step 6: Business Intelligence→ Threshold alerts, exception insights, AI recommendations
```

---

## Core Metric Definitions (Frozen v1)

| Metric | Definition |
|--------|------------|
| **Net sales** | `Gross sales − discounts − cancellations − refunds/returns` (consistent rules) |
| **CM1** | `Net sales − product/COGS cost` |
| **CM2** | `CM1 − variable fulfilment, shipping, packaging, and marketplace/payment fees` |
| **CM3** | `CM2 − advertising and other variable acquisition costs` |
| **RTO/COD impact** | `Forward/reverse logistics + non-recoverable fees + damaged/unrecoverable stock costs` |
| **Fee reconciliation** | Compare expected fees with settlement-charged fees; flag order-level variance |
| **CAC vs revenue** | Compare acquisition cost with revenue and contribution generated by acquired customers |

See [docs/metrics/metric-dictionary.md](docs/metrics/metric-dictionary.md) for edge cases and rounding rules.

---

## Repository Structure (Modular Monolith)

```text
StockPilot/
├── .github/                  # PR/Issue templates, CODEOWNERS, repo validation workflow
├── docs/                     # Complete product, architecture, metric, workflow & ops docs
│   ├── product/              # Vision, blueprint, 5 core areas, personas, scope/non-goals
│   ├── architecture/         # System overview, 3-zone pipeline, tech stack, ADRs
│   ├── metrics/              # Frozen CM1/CM2/CM3 definitions, reconciliation, leakage taxonomy
│   ├── workflows/            # 6-step & 7-step journeys, validation, automation, API sync design
│   ├── roadmap/              # Phases 1–5, 7-point release checklist, pilot plan
│   ├── deployment/           # Environments, release flow, ops runbook, Vercel guide
│   └── api/                  # Planned API route contract outline
├── schemas/                  # Canonical Common Data Model & upload JSON Schemas + ER diagram
├── templates/                # 5 standard CSV templates, channel mappings & sample specs
├── database/                 # PostgreSQL 3-zone structure (raw / cleaned / analytics) & migrations
├── apps/web/                 # Next.js + TypeScript modular monolith app 
├── services/
│   ├── data-engine/          # Python + Pandas processing pipeline 
│   └── workers/              # Cron/queue worker for refreshes, alerts & digests
├── tests/                    # Testing pyramid & golden reconciliation dataset plan
├── infra/                    # Vercel, Postgres, Object Storage & monitoring blueprints
└── scripts/                  # Future repository & operational utility scripts
```

---

## Suggested MVP Technology Architecture

| Layer | Technology | Responsibility |
|-------|------------|----------------|
| Frontend | Next.js + TypeScript | Workspace, uploads, and dashboards |
| Backend | Next.js API / server functions | Auth, APIs, and business rules |
| Database | Managed PostgreSQL | Users, workspaces, mapped data, and calculated results |
| File storage | Object storage | Raw uploads and generated reports |
| Data processing | Python + Pandas | Validation, mapping, reconciliation, and calculations |
| Charts | Recharts (or equivalent) | KPI and trend visualisation |
| Hosting | Vercel | App and API deployment |
| Background jobs | Cron / queue worker | Refreshes, alerts, and report generation |

---

## Implementation Roadmap

1. **Phase 1 — Foundation:** Freeze metric definitions & templates; set up repo, PostgreSQL, auth, and workspace.
2. **Phase 2 — Data Engine:** Build validation, cleaning, SKU/order mapping, CM1/CM2/CM3 calculations, and fee reconciliation.
3. **Phase 3 — Dashboard:** Build overview KPIs, SKU profitability, channel comparison, RTO/COD, and discrepancy views.
4. **Phase 4 — Automation:** Add scheduled daily refresh, threshold alerts, exports, logs, and retry handling.
5. **Phase 5 — Pilot:** Test with 2–3 real sellers; verify calculations and refine workflow before marketplace API integrations.

---

## Quick Navigation

- [Documentation Index](docs/README.md)
- [Product Blueprint (31 Dec 2026)](docs/product/product-blueprint.md)
- [Architecture Overview](docs/architecture/system-overview.md)
- [Frozen Metric Dictionary](docs/metrics/metric-dictionary.md)
- [5 Standard CSV Templates](templates/README.md)
- [Canonical Data Model & ER Diagram](schemas/entity-relationship.md)
- [First-Release Checklist](docs/roadmap/release-checklist.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)

---

## License

[MIT](LICENSE)
