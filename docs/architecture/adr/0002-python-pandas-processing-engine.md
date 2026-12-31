# ADR 0002: Use Python + Pandas for Data Processing

- **Status:** Accepted | **Date:** 2026-12-31

## Context
Marketplace exports have inconsistent dates, currency symbols, BOM headers, missing SKUs, duplicates, and rounding variances.

## Decision
Use **Python + Pandas** (with `Decimal` for monetary precision) inside `services/data-engine/` for parsing, validation, cleaning, mapping, reconciliation, and margin math.

## Consequences
Ergonomic tabular ETL and `pytest` golden-dataset testing; bridged to Next.js via authenticated job/API contract.
