# Data Validation & Error Reporting Specification

## Validation Stages
1. **File-level:** Extension (`.csv`/`.xlsx`), size limit (`<= 25 MB`), non-empty, UTF-8/BOM-safe, SHA-256 checksum dedupe.
2. **Schema-level:** Required headers present, case/trim normalization, unknown columns warned safely.
3. **Row-level:** Non-null keys, parseable dates, valid decimal amounts (handling `₹` and Indian commas), positive quantities, valid enums, cross-file SKU matching.
4. **Duplicate checks:** Intra-file duplicates and previously imported natural business keys.

## Severity Levels
- **ERROR (blocking row):** Rejected from Cleaned Zone; exported in downloadable error CSV.
- **WARNING (non-blocking):** Imported with flag (e.g., `UNMATCHED_SKU`, `ORPHAN_SETTLEMENT`).
- **INFO (deduped):** Previously imported row skipped cleanly without double-counting.

## Error Report CSV Format
```text
row_number,upload_id,template_type,severity,error_code,column_name,raw_value,message,suggested_fix
```
