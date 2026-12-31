# Five Core Intelligence Areas

## 1. Sales Analytics
- **Owner question:** *Kitne orders aaye? Kaunse products zyada bike? Total revenue kitna hua?*
- **Outputs:** Total orders, gross vs net sales, AOV, top/bottom SKUs, channel mix, trends, cancellation rate.
- **MVP status:** **In Scope (Phase 2–3)**. Inputs: `orders`, `returns`.

## 2. Expense & Profit Analytics
- **Owner question:** *Product cost, advertising, shipping aur platform fees kitni hain? Actual contribution kitna hai?*
- **Outputs:** COGS, fulfilment/shipping/packaging costs, marketplace & payment fees, ad spend, **CM1 / CM2 / CM3** by SKU/order/channel/date, negative-margin SKUs, CAC vs revenue.
- **MVP status:** **In Scope (Phase 2–3 — Primary MVP Wedge)**. Inputs: all 5 templates.

## 3. Inventory Analytics
- **Owner question:** *Kitna stock available hai? Kaunsa product slow sell ho raha hai? Kya stock khatam hone wala hai?*
- **Outputs:** Available stock by SKU/outlet, ageing & slow-moving SKUs, stockout risk alerts, inventory turnover, dead-stock capital tied up.
- **MVP status:** **Deferred (Post-MVP SME Expansion)** — only `sku_costs` master is required in MVP.

## 4. Transaction & Reconciliation
- **Owner question:** *Customer payments, refunds, marketplace deductions aur actual bank settlements match ho rahe hain ya nahi?*
- **Outputs:** Order-to-settlement matching, expected vs charged fee variance, refund mismatch checks, pending/unsettled orders, bank payout reconciliation, RTO/COD loss breakdown.
- **MVP status:** **In Scope (Phase 2–3)**. Inputs: `orders`, `returns`, `settlements`.

## 5. Business Intelligence & AI
- **Owner question:** *Data analyse karke business owner ko batana ki kya ho raha hai, kyun ho raha hai aur kya action lena chahiye.*
- **MVP (Phase 3–4):** Deterministic rule-based exception alerts, prioritised leakage list, weekly profitability summary.
- **Post-MVP:** Natural-language AI explanations and actionable recommendations grounded strictly in reconciled Analytics Zone numbers.
