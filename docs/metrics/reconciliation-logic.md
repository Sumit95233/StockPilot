# Transaction & Fee Reconciliation Logic

## Matching Hierarchy
1. **Primary:** `workspace_id + channel + order_id + order_item_id`
2. **Fallback (flagged):** `workspace_id + channel + order_id`
3. **Unmatched payout line:** Flagged as `ORPHAN_SETTLEMENT` (never dropped).

## Components Reconciled
- Gross customer payment, seller vs marketplace-funded discounts
- Marketplace commission, fixed/closing/collection fees, payment gateway fees
- Forward & reverse shipping charges
- Refund/clawback deductions
- TCS/TDS withholdings (cash-flow adjustment)
- Expected net payout vs Actual bank payout received

## Variance Statuses
| Status | Rule (Default Tolerance `₹2.00` or `1%`) | Action |
|--------|------------------------------------------|--------|
| `MATCHED` | `abs(variance) <= tolerance` | Healthy |
| `OVERCHARGED` | `charged - expected > tolerance` | Flag for marketplace fee claim |
| `UNDERCHARGED` | `expected - charged > tolerance` | Verify rate card / rebate |
| `PENDING_SETTLEMENT` | Delivered beyond SLA with no payout row | Track ageing receivable |
| `REFUND_MISMATCH` | Refund deducted without return/cancel event | Investigate immediately |
| `ORPHAN_SETTLEMENT` | Settlement row without matching order | Upload missing orders sheet |
