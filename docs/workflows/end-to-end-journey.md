# End-to-End Seller Journey

| 6-Step Conceptual Journey | 7-Step Operational MVP Flow |
|---------------------------|-----------------------------|
| **1. Business Data** | Create workspace & configure channels (Amazon, Flipkart, Myntra, Shopify) |
| **2. Data Collection** | Upload 5 standard CSV/XLSX files (`Orders`, `Returns`, `Settlements`, `Ad Spend`, `SKU Costs`) |
| **3. Data Cleaning** | Validate structure, columns, duplicates, dates, amounts; rejected rows → error CSV |
| **4. Data Analysis** | Map valid rows to Common Data Model; compute Net sales, CM1/CM2/CM3, RTO/COD & fee variances |
| **5. Dashboard** | Show KPIs, SKU/channel performance, reconciliation & prioritised exceptions |
| **6. Business Intelligence** | Run scheduled refresh, threshold alerts, weekly summary & (post-MVP) AI recommendations |

```mermaid
flowchart LR
    S1["1. Workspace & Channels"] --> S2["2. Upload 5 Templates"]
    S2 --> S3["3. Validate & Clean"]
    S3 -->|Rejected Rows| ER["Error Report CSV"]
    S3 -->|Valid Rows| S4["4. Map to Common Data Model"]
    S4 --> S5["5. Compute Margins & Reconciliation"]
    S5 --> S6["6. Dashboard & Leakage Views"]
    S6 --> S7["7. Scheduled Refresh, Alerts & Exports"]
```
