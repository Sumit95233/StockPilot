# Standard Seller Upload Templates (v1.0)

Five canonical CSV templates that prove the full upload-to-profitability workflow before adding marketplace API integrations:

| Template | File | Purpose |
|----------|------|---------|
| **Orders** | `csv/orders_template.csv` | Placed, shipped, delivered, cancelled, and RTO order lines |
| **Returns** | `csv/returns_template.csv` | Customer returns, RTOs, refunds, reverse shipping & stock condition |
| **Settlements** | `csv/settlements_template.csv` | Marketplace payouts, commissions, shipping, refunds, TCS/TDS & UTR |
| **Ad Spend** | `csv/ad_spend_template.csv` | Channel/campaign/SKU-level ad costs & attributed revenue |
| **SKU Costs** | `csv/sku_costs_template.csv` | Effective-dated unit COGS, packaging cost & GST rate |

> **Rule:** Never commit real seller files here. Keep only empty header-only templates in `templates/csv/`.
