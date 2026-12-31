# Pilot Seller Onboarding Playbook (Phase 5 — Sellers #1 to #3)

1. **Workspace Provisioning:** Create an isolated `workspace_id` (`is_demo = false`). Never reuse the demo workspace.
2. **Baseline Settings:** Confirm business GST basis (`gst_exclusive` recommended), settlement SLA (default `14` days), fee tolerance (`₹2 / 1%`), RTO threshold (`20%`).
3. **Upload Order (Critical):**
   - Step A: `sku_costs` (effective-dated landed COGS + packaging)
   - Step B: `orders` (last 30–60 days)
   - Step C: `returns` (customer returns + RTO + condition)
   - Step D: `settlements` (NEFT/UTR payout reports)
   - Step E: `ad_spend` (channel or SKU-level ads)
4. **Error Review:** Download `error_report.csv` for any rejected/warning rows; resolve `UNMATCHED_SKU` before reviewing margins.
5. **Spreadsheet Reconciliation Sign-Off:** Compare StockPilot `Net Sales`, `CM1`, `CM2`, `CM3`, and `Actual Bank Payout` against the seller's hand-verified sheet.
6. **Weekly Rhythm:** Send `Weekly Profitability Digest`, review top 3 leakage items, export `Reconciliation Claim Pack` for fee disputes, and run `What-If Profit Simulator` before changing ad budgets.
