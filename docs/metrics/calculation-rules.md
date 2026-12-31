# Calculation Rules & Edge Cases

1. **Tax / GST Basis:** Each workspace declares GST-inclusive or GST-exclusive uploads; normalize margins to one consistent basis (recommended: ex-GST realization). Track TCS/TDS as settlement cash-flow adjustments, not CM2 expenses.
2. **Partial Returns & Cancellations:** Track `quantity_ordered`, `quantity_cancelled`, and `quantity_returned` at line-item level; prorate order-level discounts/refunds deterministically.
3. **Returned Inventory Condition:** Sellable/restocked returns reverse COGS; damaged/unrecoverable returns retain COGS and report it inside `RTO/COD impact`.
4. **Unmatched SKUs:** Never silently drop orders missing from `sku_costs`. Import with `UNMATCHED_SKU` flag and surface an incomplete-cost warning.
5. **Ad Spend Allocation:** Direct SKU-level spend maps directly; channel-day spend allocates proportionally to Net sales and is tagged `allocated` vs `direct`.
6. **Effective-Dated Costs:** `sku_costs` uses `effective_from` / `effective_to` so new purchase prices never rewrite historical profitability.
7. **Rounding & Precision:** Compute with Python `Decimal` and store in PostgreSQL `NUMERIC(14, 2)`. Reconcile allocation remainders so SKU sums equal rollup totals.
8. **Idempotency:** Re-uploading identical or overlapping date ranges must produce identical KPI totals.
