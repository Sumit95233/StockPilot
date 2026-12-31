# MVP Scope & Explicit Non-Goals

## In Scope for MVP (Phases 1–5)
- Modular monolith (`Next.js + TypeScript` + `Managed PostgreSQL` + `Object Storage` + `Python/Pandas` engine).
- Workspace creation, authentication, and channel configuration.
- Five standard CSV/XLSX templates: `orders`, `returns`, `settlements`, `ad_spend`, `sku_costs`.
- Row-level validation + downloadable error report CSV (zero silent data loss).
- Idempotent imports (repeated uploads never double-count).
- Common Data Model mapping for Amazon, Flipkart, Myntra, and Shopify.
- Profitability engine: `Net sales`, `CM1`, `CM2`, `CM3`, `RTO/COD impact`, `Fee reconciliation`, `CAC vs revenue`.
- Dashboards: overview, SKU profitability, channel comparison, RTO/COD & fee discrepancies.
- Automation: daily refresh, threshold exception alerts, weekly digest, in-app exports.
- Pilot verification with 2–3 real sellers.

## Out of Scope Initially (Non-Goals)
- **Not an ERP replacement** (no ledger, payroll, GST filing, HR, or procurement).
- **Not a full inventory suite** (no bins, barcodes, PO/GRN, or multi-outlet stock transfers in MVP).
- **No complex ML forecasting** until clean historical data accumulates.
- **No broad integration marketplace** in MVP (direct APIs follow CSV/XLSX proof).
- **No microservices** or distributed message meshes during MVP.
- **No autonomous write-backs** (auto price changes / auto ad pausing) in MVP.
