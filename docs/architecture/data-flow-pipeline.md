# Data Flow Pipeline — Three-Zone Separation

StockPilot strictly separates **raw uploads**, **cleaned records**, and **calculated results** for auditability, deterministic replay, and zero silent data loss.

```mermaid
flowchart TD
    F["Uploaded File (CSV / XLSX)"] --> RAW_OBJ["Object Storage: /raw/{workspace_id}/{upload_id}/"]
    RAW_OBJ --> PARSE["1. Ingestion & SHA-256 Checksum"]
    PARSE --> RAW_DB["Zone 1: RAW (Immutable Upload Rows)"]
    RAW_DB --> VAL["2. Structural & Row Validation"]
    VAL -->|Rejected Rows| ERR["Error Report CSV"]
    VAL -->|Valid Rows| CLEAN["3. Cleaning & Deduplication"]
    CLEAN --> MAP["4. Channel to Common Data Model"]
    MAP --> CLEAN_DB["Zone 2: CLEANED (Canonical Entities)"]
    CLEAN_DB --> CALC["5. Profitability & Reconciliation Engine"]
    CALC --> ANALYTICS_DB["Zone 3: ANALYTICS (Versioned Results)"]
    ANALYTICS_DB --> DASH["Dashboard KPIs, Leakage, Alerts & Exports"]
```

| Zone | Mutability | Purpose |
|------|-----------|---------|
| **Raw Zone** | Append-only | Exact record of seller uploads; supports full replay |
| **Cleaned Zone** | Upsert via idempotency key | Standardized channel-agnostic business entities |
| **Analytics Zone** | Rebuildable / versioned | Pre-computed CM1/CM2/CM3, variances, exceptions |

## Idempotency Invariant
- SHA-256 file checksum detects identical file re-uploads.
- Deterministic natural keys (`workspace_id + channel + order_id + line_item_id + sku`) prevent double-counting across overlapping date windows.
- `metric_version` + `run_id` ensure dashboards and exports read identical snapshots.
