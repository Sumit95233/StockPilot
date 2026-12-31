import type { AnalyticsSnapshot, ValidationIssue } from "@/types/stockpilot";
import { buildCsv } from "./format";

export function exportErrorReportCsv(issues: ValidationIssue[]): string {
  return buildCsv(
    ["row_number", "upload_id", "template_type", "severity", "error_code", "column_name", "raw_value", "message", "suggested_fix"],
    issues as unknown as Record<string, unknown>[],
  );
}

export function exportSkuProfitabilityCsv(snap: AnalyticsSnapshot): string {
  return buildCsv(
    [
      "sku", "product_name", "total_orders", "units_ordered", "units_cancelled", "units_returned", "units_rto",
      "gross_sales", "discounts", "cancellations", "refunds", "net_sales", "cogs", "cm1", "cm1_pct",
      "variable_fees", "cm2", "cm2_pct", "ad_spend_direct", "ad_spend_allocated", "ad_spend",
      "cm3", "cm3_pct", "rto_cod_impact", "fee_variance", "data_quality_flags",
    ],
    snap.sku_profitability as unknown as Record<string, unknown>[],
  );
}

export function exportChannelProfitabilityCsv(snap: AnalyticsSnapshot): string {
  return buildCsv(
    [
      "channel", "total_orders", "prepaid_orders", "cod_orders", "gross_sales", "discounts",
      "cancellations", "refunds", "net_sales", "cogs", "cm1", "cm1_pct", "variable_fees",
      "cm2", "cm2_pct", "ad_spend", "cm3", "cm3_pct", "rto_cod_impact", "rto_rate_pct", "fee_variance",
    ],
    snap.channel_profitability as unknown as Record<string, unknown>[],
  );
}

export function exportReconciliationClaimPackCsv(snap: AnalyticsSnapshot): string {
  const claimRows = snap.reconciliation_rows.filter((r) =>
    ["OVERCHARGED", "REFUND_MISMATCH", "PENDING_SETTLEMENT", "ORPHAN_SETTLEMENT"].includes(r.status),
  );
  return buildCsv(
    [
      "channel", "order_id", "order_item_id", "settlement_id", "settlement_date", "status",
      "expected_fee", "charged_fee", "fee_variance", "refund_deduction", "expected_payout",
      "actual_payout", "tcs_tds_withholding", "utr_reference",
    ],
    claimRows as unknown as Record<string, unknown>[],
  );
}

export function exportExecutiveSummaryCsv(snap: AnalyticsSnapshot): string {
  const s = snap.summary;
  return buildCsv(
    ["metric", "value", "period_start", "period_end", "metric_version"],
    [
      { metric: "Total Orders", value: s.total_orders },
      { metric: "Gross Sales (INR)", value: s.gross_sales },
      { metric: "Discounts (INR)", value: s.discounts },
      { metric: "Cancellations (INR)", value: s.cancellations },
      { metric: "Refunds & Returns (INR)", value: s.refunds },
      { metric: "Net Sales (INR)", value: s.net_sales },
      { metric: "COGS (INR)", value: s.cogs },
      { metric: "CM1 (INR)", value: s.cm1 },
      { metric: "CM1 %", value: s.cm1_pct ?? "" },
      { metric: "Variable Fees & Packaging (INR)", value: s.variable_fees },
      { metric: "CM2 (INR)", value: s.cm2 },
      { metric: "CM2 %", value: s.cm2_pct ?? "" },
      { metric: "Ad Spend (INR)", value: s.ad_spend },
      { metric: "CM3 (INR)", value: s.cm3 },
      { metric: "CM3 %", value: s.cm3_pct ?? "" },
      { metric: "RTO/COD Impact (INR)", value: s.rto_cod_impact },
      { metric: "RTO Rate %", value: s.rto_rate_pct },
      { metric: "Net Fee Variance (INR)", value: s.fee_variance },
      { metric: "Pending Settlement Gap (INR)", value: s.settlement_gap_inr },
    ].map((r) => ({ ...r, period_start: snap.period_start, period_end: snap.period_end, metric_version: snap.metric_version })),
  );
}
