# Frozen Metric Dictionary (v1.0)

> **Status:** Frozen for MVP Blueprint — formula changes require a version bump and updated golden test cases.

All monetary values compute in **INR (₹)** using exact decimal arithmetic.

## 1. Net Sales
`Net sales = Gross sales − discounts − cancellations − refunds/returns`
- Consistent rules: never subtract a pre-dispatch cancellation twice if it also appears in refunds.

## 2. CM1 (Contribution Margin 1 — Product Margin)
`CM1 = Net sales − product/COGS cost`
- `CM1 % = (CM1 / Net sales) × 100` (`null` if `Net sales == 0`).
- Sellable returned stock credits COGS back; damaged/unrecoverable returns keep COGS charged.

## 3. CM2 (Contribution Margin 2 — Fulfilment & Channel Margin)
`CM2 = CM1 − variable fulfilment, shipping, packaging, and marketplace/payment fees`
- Covers forward/reverse shipping, pick/pack/fulfilment, packaging, commission, fixed/closing/collection fees, payment gateway fees, and COD handling charges.

## 4. CM3 (Contribution Margin 3 — Marketing-Adjusted Contribution)
`CM3 = CM2 − advertising and other variable acquisition costs`
- Covers marketplace sponsored ads and D2C acquisition spend (Meta/Google).
- Any active SKU with `CM3 < 0` is flagged as a **Negative-Margin SKU**.

## 5. RTO / COD Impact
`RTO/COD impact = Forward/reverse logistics + non-recoverable fees + damaged/unrecoverable stock costs`
- `RTO Rate % = (RTO orders / Total shipped orders) × 100`.

## 6. Fee Reconciliation
`Fee variance = Settlement-charged fee − Expected fee`
- Positive variance (`charged > expected`) = overcharge / leakage candidate for claim.
- Negative variance (`charged < expected`) = undercharge or unmapped rebate.

## 7. CAC vs Revenue
`CAC = Total variable acquisition spend / Acquired customers (or new orders)`
- Evaluated alongside both **Revenue** (`ROAS = Attributed revenue / Ad spend`) and **CM2 contribution payback** (`CM2 / Ad spend`).

## Supporting KPIs
| KPI | Formula |
|-----|---------|
| Total Orders | Unique non-duplicate `order_id` count |
| AOV | `Gross sales / Total placed orders` |
| Return Rate % | `(Customer return units / Delivered units) × 100` |
| Settlement Gap | `Expected net payout − Actual bank settlement received` |
