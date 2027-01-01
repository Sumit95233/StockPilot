# Changelog

All notable changes to StockPilot will be documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed (Wave 16 — Recharts v3 Migration, Upload Dropzone Polish & Live Auth Sync)
- Upgraded **`recharts` `2.15.4` → `3.11.3`** (superseding Dependabot PR `#10` cleanly) with Recharts v3–compatible typed `Tooltip` formatters via safe `toNum()` coercion across `AnalyticsCharts.tsx` and `BreakdownCharts.tsx`.
- Polished **`/uploads`**: compact 1-line 3-step guide strip (brings dropzone above the fold), removable selected-file chip with size indicator, typed `ok`/`warn`/`err` status banners, and `name` attributes on all controls.
- Polished **`/login`** and **`/welcome`**: wired `emitDataChanged()` on Sign In / Sign Up / Demo Role switch / Sign Out so `AppShell` header and alert badge sync instantly, added `name` attributes to auth fields, and raised contrast/hover restraint on `/welcome`.
- Added 3 Wave 16 regression tests (`apps/web/src/lib/engine/tests/wave16.test.mjs`, **47/47** web tests passing).

### Changed (Wave 15 — Effortless Distillation, True Simple View, Skeleton UX & Live Event Sync)
- **Distilled Sidebar & Chrome (`AppShell.tsx`):** Slimmed navigation from 14 overflowing items to **11 zero-clip items** (every link visible on 720px laptops), placed `Help` and `Account` neatly in the sidebar footer (removing the redundant floating bottom-right button), and moved the Product Overview Tour link into `/help`.
- **Eliminated Per-Route Fetch Waterfalls (`events.ts`, `AppShell.tsx`):** Metadata fetches (`/api/workspaces`, `/api/alerts`, `/api/auth/session`) now run **once on mount** instead of re-fetching on every route click, staying fresh via the `stockpilot:data-changed` event bus triggered on uploads, demo reloads, alert acks, refreshes, and settings saves.
- **True Progressive `Simple View` (`/overview`):** `Simple View` now shows only the 4 essentials — **3-Second Business Story**, **Health Score**, **Channel Snapshot**, and **Top 3 Priority Fixes** with direct `Fix →` links — hiding the 8 KPIs and 3 charts until toggled. Also tightened `PageHeader` actions into 1 row, fixed `CM1` KPI label truncation and `(−₹...)` wrapping, replaced `window.location.reload()` demo reload with instant SPA refresh, and used WCAG AA `bg-emerald-700`/`bg-amber-700`/`bg-red-700` Health bars.
- **Visual Craft & Restraint (`primitives.tsx`, `globals.css`, `FilterBar.tsx`):** Replaced `KpiCard` one-sided `border-t-2` stripes with crisp hairline borders + subtle semantic dots, replaced centered `LoadingState` spinner with **layout-matched shimmering skeletons**, aligned `FilterBar` cleanly on one desktop line, and themed `::selection`, `caret-color`, and `text-underline-offset`.
- **Single-Pass Counts & Flatter Surfaces:** Combined 3 redundant SKU `.filter()` calls into one `useMemo` on `/profitability` with a crisp 3-chip formula legend, flattened nested `Channel Mix` cards on `/sales` into `divide-y` rows, added live count badges to every status tab on `/reconciliation`, and extracted shared `resolveLeakageAction()` (`alerts-ui.ts`) for `/overview` and `/leakage`.
- Added 4 Wave 15 regression tests (`apps/web/src/lib/engine/tests/wave15.test.mjs`, **44/44** web tests passing).

### Fixed (Wave 14 — Zero-Issue Form Hygiene, Negative INR Chart Ticks & Full-App Resilience)
- Added **`formatINRTick()`** in `apps/web/src/lib/format.ts` and wired it across `AnalyticsCharts.tsx` and `BreakdownCharts.tsx` so negative rupee chart ticks render cleanly as `-₹6k` / `-₹9k` instead of `₹-6k` (and never `-₹0k`).
- Added stable **`id` and `name` attributes** on all 15 previously unnamed form controls (`FilterBar` with `React.useId()`, `CommandPalette`, `/profitability`, `/reconciliation`, `/simulator` checkbox + 5 sliders, `/insights`, `/leakage`, and `/help`), eliminating browser DevTools form-field issues.
- Extended **`AbortController` + `ErrorState` retry** across the remaining 7 dashboard routes (`/insights`, `/leakage`, `/inventory`, `/reports`, `/reports/print`, `/uploads`, `/settings`) — **12/12** dashboard routes now cancel stale requests and recover cleanly from failures.
- Raised the remaining solid badge/CTA backgrounds to WCAG AA (`bg-emerald-700`, `bg-amber-800`, `bg-red-700`) in `AppShell.tsx`, `QuickTourModal.tsx`, and `uploads/page.tsx`.
- Added 4 Wave 14 regression tests (`apps/web/src/lib/engine/tests/wave14.test.mjs`, **40/40** web tests passing).

### Added (Wave 13 — Full-App Speed, Dynamic Date Anchors, Error Resilience & Visual Polish)
- Lazy-loaded Recharts via `next/dynamic` (`ssr: false` + skeleton fallbacks) across **`/profitability`**, **`/sales`**, **`/reconciliation`**, and **`/simulator`** (extracted `SimulatorBridgeChart` in `BreakdownCharts.tsx`), completing the lazy-chart optimization started on `/overview`.
- Added **`ErrorState`** with 1-click **Retry** (`primitives.tsx`) and **`AbortController`** request cancellation on `/overview`, `/profitability`, `/sales`, `/reconciliation`, and `/simulator` so rapid filter switches never race and dropped mobile connections recover cleanly.
- Fixed **`FilterBar` preset bug** for custom tenant date ranges by exposing `period_start`/`period_end` in `/api/reconciliation` and wiring dynamic `anchorDate={data.period_end}` on `/overview`, `/profitability`, `/sales`, `/reconciliation`, and `/reports`.
- Added **inline CM3% mini margin bars** in the `/profitability` SKU table for instant visual scanning of winners vs bleeders.
- Raised active pill and WhatsApp CTA contrast to WCAG AA (`bg-emerald-700`, `bg-red-700`, `bg-amber-800`) and added explicit `aria-label` attributes on all 5 `/simulator` sliders and search inputs in `/profitability`, `/reconciliation`, `/insights`, and `/leakage`.
- Added 3 new Wave 13 regression tests (`apps/web/src/lib/engine/tests/wave13.test.mjs`, **36/36** web tests passing).

### Fixed (Wave 12 — Full-Site Audit: 75/75 Live Checks, Blob Hygiene & 100/100 Multi-Page A11y)
- Cleaned 1 orphaned private Vercel Blob error report (`errors/93d7e8c3-.../rejected_rows.csv`) discovered by the 75-point production hygiene audit (`0` orphaned blobs, `0` orphaned test users).
- Raised dark sidebar labels (`AppShell.tsx`) from `slate-500` (4.23:1) to WCAG AA `slate-400` (8.0:1) on `slate-950`.
- Bound explicit `htmlFor` / `id` / `aria-label` attributes on every form control in `/uploads` (`upload-template-type`, `upload-source-format`, `upload-file-input`) and `/settings` (7 fields), eliminating Lighthouse `label` / `select-name` / `agent-accessibility-tree` errors.
- Raised remaining light-surface `text-slate-400`/`500` helper labels to WCAG AA `text-slate-600` across `/welcome`, `/uploads`, `/profitability`, `/reconciliation`, `/reports/print`, `/inventory`, `/settings`, and `SkuDetailDrawer`.
- Added 2 regression tests in `apps/web/src/lib/engine/tests/wave12.test.mjs` (**33/33** web tests passing).

### Added (Wave 11 — Skills-Driven Upgrade: Vercel Custom Metrics, PWA, Dynamic OG & Lighthouse 100s)
- Added **`@vercel/functions@4.0.10`** low-cardinality Custom Metrics wrapper (`apps/web/src/lib/metrics.ts`) and instrumented 6 core Vercel Functions (`auth.register`, `auth.login`, `upload.processed`, `upload.rows_total`, `insights.ask`, `export.generated`, `cron.refresh` + `*.duration_ms` — zero PII tags).
- Added installable **PWA Web App Manifest** (`apps/web/src/app/manifest.ts`) and dynamic **1200×630 OpenGraph preview image** (`apps/web/src/app/opengraph-image.tsx`) for crisp WhatsApp/LinkedIn/X shares.
- Upgraded **SEO & Viewport metadata** (`layout.tsx`: `metadataBase`, `title.template`, `openGraph`, `twitter`, `viewportFit: "cover"`, `themeColor`; `robots.ts` sitemap URL; `sitemap.ts` live production URL default).
- Fixed **all real Chrome DevTools Lighthouse audits** (WCAG AA `color-contrast` on 9 nodes, `label-content-name-mismatch` on `EN / Hi` toggle, `prefers-reduced-motion`, touch momentum scrolling, and notched mobile `safe-area-inset-bottom`).
- Applied Vercel **`react-best-practices`**: `AbortController` + `Promise.all` parallel fetches in `AppShell`, and `next/dynamic` lazy-loading with skeletons for Recharts charts on `/overview`.
- Added 3 new Wave 11 tests (`apps/web/src/lib/engine/tests/wave11.test.mjs`, **31/31** web tests + **31/31** Python tests passing).

### Added (Wave 10 — Effortless 3-Second Clarity & Interactive Onboarding)
- Added **3-Second Business Story Card** at the top of **`/overview`** (`1. You Sold → 2. Costs & Ads → 3. You Kept` + 1-sentence human verdict in English & Hinglish).
- Added **`Simple View` / `Full View` toggle** (`localStorage` persisted) and plain-language chart reading captions on `/overview`.
- Added interactive **4-step `QuickTourModal`** walkthrough (`apps/web/src/components/onboarding/QuickTourModal.tsx`) wired into `/overview` and `/help` (`30s Tour`).
- Upgraded **`SkuDetailDrawer`** with a traffic-light verdict banner (`Profitable` / `Losing Money` / `Missing Product Cost`) and Hinglish step-by-step rupee breakdown.
- Replaced the single flagged toggle on **`/profitability`** with live **`All` / `Profit` / `Loss` / `Add Cost`** pill tabs with counts.
- Added exact canonical **Column Cheat-Sheet** with **1-click `Copy Headers`** button on **`/uploads`** (verified verbatim against `templates/csv/*.csv` by contract test).
- Added live active filter summary chip (`Showing: ...`) in **`FilterBar`** and a subtle floating **`Help`** pill on desktop screens (`AppShell`).
- Added 5 new Wave 10 tests (`apps/web/src/lib/engine/tests/wave10.test.mjs`, **28/28** web tests passing).

### Added (Wave 9 — Beginner-Friendly UX, Hinglish Easy Mode, Help Hub & Mobile Bottom Nav)
- Added **`LanguageProvider`** (`apps/web/src/components/providers/LanguageProvider.tsx`) with persistent **`EN / Hinglish Easy Mode`** toggle in the top bar.
- Added plain-language **`GLOSSARY`** (`apps/web/src/lib/glossary.ts`) covering 19 business/finance terms in both English and Hinglish with concrete `₹` examples.
- Added accessible click-to-explain **`HelpTip`** (`apps/web/src/components/ui/HelpTip.tsx`) popovers wired directly into `KpiCard` (`primitives.tsx`) across `/overview`, `/sales`, `/profitability`, `/reconciliation`, `/inventory`, `/leakage`, and `/simulator`.
- Added searchable **`/help` Guide & Glossary** page with 4-step Quick Start, category filters, FAQ, and quick action shortcuts.
- Upgraded **`AppShell`** with plain-language nav labels, **mobile thumb-friendly bottom navigation bar** (5 core tabs), `Skip to main content` accessibility link, and recalculate feedback toast.
- Added 1-click date presets (`All Dates`, `Last 7d`, `Last 14d`, `Last 30d`) to **`FilterBar`** and Hinglish search keywords (`munafa`, `nuksan`, `help`, `upload`, `fees`) to **`CommandPalette`**.
- Added dismissible 3-step beginner guide on `/overview`, visual 3-step upload cards on `/uploads`, simple CM1→CM2→CM3 banner on `/profitability`, recoverable cash banner on `/reconciliation`, live outcome sentence on `/simulator`, stock reorder rule on `/inventory`, priority tip on `/leakage`, audience tags on `/reports`, helper hints on `/settings`, and friendly intro banner on `/login`.
- Added 5 new Wave 9 contract tests (`apps/web/src/lib/engine/tests/wave9.test.mjs`, **23/23** web tests passing) and included `/help` in `scripts/smoke_live.py` (15 routes).

### Added (Wave 8 — Flagship Showcase, CA Audit Pack & Ops Command Center)
- Revamped **`/welcome`** product showcase with live Health Score, recoverable overcharges KPI, clickable deep-links for all 5 Core Intelligence Areas, 6-step process, and production Security/DPDP trust strip (`Neon PostgreSQL 3-Zone`, `Private Blob + scrypt Auth`, `Exact Integer-Paise Math`, `DPDP Portability`).
- Upgraded **`/reports/print`** into a full **CA & Board Audit Pack** with Health Score badge, Contribution Margin P&L bridge, Channel Breakdown, Reconciliation & Cash-Flow Audit (`Overcharged`, `Pending SLA`, `TCS/TDS`, `Bank Payout`), Top-10 SKU Unit Economics, Leakage Actions, and timestamped footer.
- Enhanced **`/leakage`** with search input, `Show Open Only` toggle, and direct action deep-links (`Raise Claim Ticket`, `Upload SKU Costs`, `Inspect SKU`, `Simulate Fix`).
- Upgraded **`/simulator`** with a 4th preset (`Ad Efficiency`) and **1-Click Copy Plan for WhatsApp** turnaround brief.
- Upgraded **`/sales`** with clickable `SkuDetailDrawer` unit-economics drilldown and filtered Channel CSV export.
- Added **Workspace Access & DPDP Data Portability** card on **`/settings`** displaying active signed session, auth backend, backup export, and account switch link.
- Added 4 new contract tests in `apps/web/src/lib/engine/tests/wave8.test.mjs` (**18/18** web tests passing).

### Added (Wave 7 — Excel .xlsx Uploads, Cash-Recovery Disputes, Health Score & WhatsApp Ops)
- **Direct Excel (`.xlsx`) uploads** in web UI via lightweight `read-excel-file/node` (`apps/web/src/lib/engine/excel.ts`) — safely replaces heavy/vulnerable `exceljs`, converts Sheet 1 to canonical RFC-4180 CSV, and archives the **original `.xlsx` binary** in private Vercel Blob (`blob.ts` updated for `string | Buffer`).
- **1-Click Marketplace Dispute / Claim Ticket Generator** (`disputes.ts`) embedded directly in `/reconciliation` for `OVERCHARGED`, `REFUND_MISMATCH`, `PENDING_SETTLEMENT`, and `ORPHAN_SETTLEMENT` rows with exact `order_id`, `settlement_id`, `utr_reference`, and ₹ claim copy-to-clipboard modal.
- **Business Profitability Health Score (0–100, Grade A–D)** (`health-score.ts`) on `/overview` with transparent 4-factor breakdown (`CM3 Margin`, `RTO Control`, `Fee Cleanliness`, `COGS Coverage` powered by `sku_profitability` in `/api/analytics/overview`).
- **5-Step Guided Onboarding Checklist** on empty workspaces (`/overview`) with progress bar, blank/sample template downloads, and 1-click sample demo loader.
- **Multi-turn `Ask StockPilot` Q&A** on `/insights` with 4 new Hinglish/English intents (`best/winner SKU`, `channel comparison`, `break-even ROAS`, `GST/TCS/TDS cash-flow`), conversation history thread, and **1-Click Copy WhatsApp Brief** (`digest.ts`, plus `/api/reports/export?type=whatsapp`).
- **Supplier Reorder PO CSV Export** on `/inventory` and live channel/date **`FilterBar`** on `/reports`.
- **2-step inline Clear Workspace confirmation** on `/uploads` to prevent accidental live data wipes.
- Added 6 new unit/contract tests in `apps/web/src/lib/engine/tests/wave7.test.mjs` (**14/14** web tests, **31/31** Python tests).

### Added (Wave 6 — Live Production Cloud Launch: Neon Postgres, Private Blob & Multi-Tenant Auth)
- Provisioned and migrated live **Neon PostgreSQL** (`0001_init_zones.sql`, `0002_rls_and_indexes.sql`, `0003_auth_and_state_cache.sql`, `001_demo_workspace.sql` via `scripts/migrate_neon.mjs`; 20 tables across 5 schemas).
- Provisioned private **Vercel Blob** store (`bom1` Mumbai) for raw CSV uploads and validation error reports (`apps/web/src/lib/storage/blob.ts`).
- Wired dual-mode multi-tenant persistence (`apps/web/src/lib/store.ts`, `apps/web/src/lib/engine/filter.ts`) keeping `analytics.workspace_state_cache` JSONB alongside normalized SQL rows (`raw.upload_batches`, `cleaned.orders`, `cleaned.skus`, `analytics.calculation_runs`).
- Implemented real user **Sign Up** (`POST /api/auth/register`) and **Sign In** (`POST /api/auth/session` `mode: "credentials"`) with salted `crypto.scryptSync` + `timingSafeEqual` verification, isolated tenant workspaces, `HttpOnly`/`Secure` signed cookies, and scoped Demo Role Preview locked to `DEMO_WORKSPACE_ID`.
- Upgraded `/login` UI with **Sign In**, **Create Account**, and **Demo Role Preview** tabs, live backend badge, permissions list, and **Sign Out** button.
- Added `GET` handler on `/api/internal/jobs/refresh` for Vercel Cron (`0 2 * * *`), `outputFileTracingIncludes` for `./public/templates/**/*` in `next.config.ts`, and `/api/auth/register` in `docs/api/openapi.yaml`.
- Deployed live to **https://stockpilot-seven-ebon.vercel.app** (`bom1` region): **7/7** `/api/release-check`, `smoke_live.py` green across 14 routes + parity + Ask AI + Viewer `403`, real multi-tenant signup/upload/Blob/SQL/login E2E verified & cleaned up, and Playwright verified with 0 console errors/warnings.
- Fixed tablet-width KPI badge clipping (`xl:inline-flex` in `primitives.tsx`) and single-line header button wrapping (`AppShell.tsx`, `CommandPalette.tsx`).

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

### Added (Wave 3 — Platform Depth & Owner UX)
- Python exact `Decimal` GST extraction helpers (`gst.py`), new-vs-repeat customer cohort economics (`cohorts.py`), and `MarketplaceConnector` ABC contract for future API sync (`connector_interface.py`) + unit tests.
- Web auth & platform foundations: RBAC matrix (`rbac.ts`), timing-safe HMAC session helpers (`session.ts`), private storage key sanitizers (`keys.ts`), standardized `apiError` envelope (`api-error.ts`), and `/api/auth/status`.
- Deterministic zero-hallucination **Ask StockPilot** business Q&A engine (`/api/insights/ask`) answering Hinglish/English owner questions directly from Analytics Zone data.
- Interactive `Ctrl+K` `CommandPalette`, sortable SKU Profitability columns, `ChannelRtoChart`, `ReconStatusChart`, printable CA/Board PDF view (`/reports/print`), weekly digest `.txt` export, and DPDP JSON workspace backup export.
- New docs: Hinglish Owner FAQ, Seller Channel Export Guide, Error Code Catalog, and India DPDP Act readiness checklist.

### Added (Wave 4 — Flagship Demo & Pilot Polish)
- Interactive **What-If Profit Simulator** (`/simulator`) with live sliders, 3 one-click strategy presets, auto-pause negative-CM3 SKUs toggle, and live Baseline vs Simulated CM3 impact bridge.
- Indian marketplace fee **Rate-Card Estimator** (`rate_cards.py`) for Amazon, Flipkart, Myntra & Shopify + unit tests (22/22 Python tests passing).
- Signed `HttpOnly` HMAC cookie session API (`/api/auth/session`) and interactive **Sign-In / RBAC Role Switcher** (`/login`).
- Executive **Product Showcase Tour** (`/welcome`) presenting the 5 Core Areas, 6-Step Process, and live workspace metrics.
- Zero-dependency Node unit test suite (`npm test`) wired into `StockPilot CI`.

### Added (Wave 5 — Enterprise Readiness & Unit Economics Depth)
- Fixed missing `reconciliation_summary` in `/api/analytics/profitability` causing a client crash on `/simulator` (caught by Playwright browser check) + added regression test.
- `docker-compose.yml` for one-command local PostgreSQL 16 (3-zone schemas + RLS + demo seed) & root `Makefile`.
- Python `pricing.py` (break-even price, max CAC, min ROAS) + `rto_analyzer.py` (COD vs Prepaid risk matrix) + `fee_audit.py` worker + tests (**25/25 Python tests**).
- Live `/api/analytics/rto-risk` endpoint + **COD vs Prepaid RTO Risk Matrix** table on `/leakage`.
- Live **Break-Even Price, Max CAC/Unit & Min ROAS** card inside `SkuDetailDrawer`.
- Branded `error.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts`, `docs/api/openapi.yaml`, `pilot-onboarding-playbook.md`, and `local-postgres-guide.md`.

### Added (Wave 6 — Hardening, RBAC Enforcement, Contract Drift Guard & Scale Benchmark)
- Enforced real HTTP `403 FORBIDDEN` RBAC via `requireWorkspaceAction` on mutating endpoints (`POST /api/uploads`, `PATCH/POST /api/workspaces`, `PATCH /api/alerts`) + live active role pill in `AppShell`.
- Fixed PDF print layout in `AppShell` (`print:hidden` sidebar/header, `print:pl-0`) so `/reports/print` renders clean board-ready PDFs.
- Propagated `?channel=...&from=...&to=...` filter slicing to `/api/reports/export`, `/api/analytics/leakage`, `/api/analytics/rto-risk`, and UI export buttons (maintaining `Dashboard == Export` even on filtered views).
- Added `SkuCm3DivergingChart` (winners vs bleeders) on `/profitability`, dynamic `rto_alert_pct` threshold on Sales chart, and `Escape` close support on `SkuDetailDrawer`.
- Added Python `reorder.py` (SME safety-stock & PO planner), `test_contract_drift.py` (SQL ↔ TS ↔ OpenAPI ↔ CSV drift guard), `benchmark_scale.py` (5,000-order benchmark), clear `.xlsx` web upload guidance, and `.github/dependabot.yml`.

### Added (Wave 7 — Actionable Reorder Planning, E2E Smoke CLI & Executive One-Pager)
- Enriched **Inventory Analytics Preview** (`/inventory`) with safety-stock ROP, suggested PO quantity, and estimated PO working capital (`₹`) matching `reorder.py`.
- Added `scripts/smoke_live.py` one-command E2E verifier for local and Vercel preview URLs.
- Added `test_e2e_pipeline.py` (31/31 Python tests passing), structured `job_run_id` / `duration_ms` on daily refresh cron, `whitespace-nowrap` polish across monetary tables, CI status badge on `README.md`, and `docs/product/executive-one-pager.md`.
