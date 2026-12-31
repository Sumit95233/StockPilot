# Seller Channel Export Guide (CSV Prep)

Quick guide for sellers downloading files before uploading into **StockPilot Upload Center**:

| Channel | Recommended Export | Mapping Spec |
|---------|-------------------|--------------|
| **Amazon India** | Seller Central → Reports → Fulfillment / Payments → Date Range Transaction Report | `amazon.mapping.json` |
| **Flipkart** | Seller Hub → Orders / Payments → Settled Transactions & Returns Report | `flipkart.mapping.json` |
| **Myntra** | Partner Portal → Reports → Order Release, Returns & Settlement Sheets | `myntra.mapping.json` |
| **Shopify** | Admin → Orders → Export CSV + Finances → Payouts CSV | `shopify.mapping.json` |
| **Tally / Vyapar / Marg** | Export Sales Register, Credit Notes & Receipt Vouchers as CSV/XLSX | `excel-billing.mapping.json` |

> Tip: Upload **SKU Costs** first so StockPilot immediately flags any unmapped SKUs while importing Orders.
