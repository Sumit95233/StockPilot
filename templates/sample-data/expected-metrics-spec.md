# Hand-Verified Expected Metrics Test Matrix (Plan)

Planned golden cases verified manually before implementing `services/data-engine/profitability/`:

| Case ID | Scenario | Must Verify |
|---------|----------|-------------|
| `TC-01` | Normal prepaid delivered order | Exact Net sales, CM1, CM2, CM3 |
| `TC-02` | Pre-dispatch cancellation | Zero double-subtraction; zero COGS consumed |
| `TC-03` | Customer return (sellable stock) | Net sales reversed; COGS credited; reverse shipping hits CM2 |
| `TC-04` | RTO / COD (damaged stock) | Full forward/reverse shipping + non-recoverable fee + damaged COGS in RTO/COD impact |
| `TC-05` | Fee overcharge > tolerance | `OVERCHARGED` status & exact rupee variance |
| `TC-06` | Duplicate file re-upload | Zero change in row counts or KPI totals |
| `TC-07` | SKU missing from `sku_costs` | Row kept with `UNMATCHED_SKU` warning; never silently dropped |
| `TC-08` | Negative-CM3 SKU | Flagged under `NEG_MARGIN_SKU` leakage list |
| `TC-09` | Dashboard vs export rollup | Identical totals across both views |
