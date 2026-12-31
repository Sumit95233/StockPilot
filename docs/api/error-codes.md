# Canonical API & Validation Error Code Catalog

## Upload Validation Codes (`error_report.csv`)
| Code | Severity | Meaning |
|------|----------|---------|
| `MISSING_REQUIRED_COLUMN` | ERROR | Template missing mandatory header column |
| `MISSING_ORDER_ID` / `MISSING_SKU` / `MISSING_KEY` | ERROR | Identifier blank on row |
| `INVALID_DATE` / `INVALID_DATE_RANGE` | ERROR | Unparseable, future, or inverted date |
| `INVALID_CHANNEL` / `INVALID_STATUS` / `INVALID_RETURN_TYPE` | ERROR | Unsupported enum value |
| `INVALID_QUANTITY` / `INVALID_AMOUNT` | ERROR | Non-numeric or invalid negative value |
| `UNMATCHED_SKU` | WARNING | Order SKU absent from `sku_costs` |
| `DUPLICATE_SKIPPED` | INFO | Row business key already imported |
| `DUPLICATE_FILE_CHECKSUM` | INFO | Identical file SHA-256 already ingested |

## HTTP API Error Codes
| Code | HTTP Status | Meaning |
|------|-------------|---------|
| `UNAUTHORIZED` | 401 | Missing/invalid cron or session token |
| `FORBIDDEN` | 403 | Role lacks required workspace permission |
| `NOT_FOUND` | 404 | Upload batch or resource missing |
| `INVALID_TEMPLATE_TYPE` / `EMPTY_FILE` | 400 | Bad upload payload |
| `FILE_TOO_LARGE` | 413 | Exceeds 25 MB limit |
