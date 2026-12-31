# Business Leakage Taxonomy

| Code | Category | Default Trigger | Actionable Recommendation |
|------|----------|-----------------|---------------------------|
| `NEG_MARGIN_SKU` | Negative-Margin SKU | `CM3 < 0` over rolling 7/30 days | Cap ads, reprice, or lower COGS/packaging |
| `FEE_OVERCHARGE` | Fee Mismatch | Charged − expected `> ₹2` or `> 1%` | Export claim pack and dispute fee |
| `RTO_SPIKE` | RTO / COD Loss | RTO rate `> 20%` | Tighten COD/pincode rules, confirm orders |
| `REFUND_SPIKE` | Return / Refund Spike | Return rate above threshold/baseline | Audit quality, sizing, packaging, listing |
| `AD_BLEED` | Ad Spend vs Revenue | High spend with poor ROAS / negative CM3 | Shift budget to high-CM2 SKUs |
| `SETTLEMENT_GAP` | Delayed Payout | Unsettled beyond SLA (e.g., 14 days) | Follow up on payout batch |
| `UNMATCHED_SKU` | Missing COGS | SKU absent from `sku_costs` | Upload missing SKU cost row |
| `REFUND_MISMATCH` | Unlinked Refund | Refund deducted without return record | Verify claim or upload returns |

Priority rank = **Estimated INR Impact (₹) × Severity Weight × Recency**.
