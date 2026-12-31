export type TemplateType = "orders" | "returns" | "settlements" | "ad_spend" | "sku_costs";
export type ChannelType = "amazon" | "flipkart" | "myntra" | "shopify" | "excel_billing" | "other";
export type OrderStatus = "placed" | "shipped" | "delivered" | "cancelled" | "rto" | "returned";
export type ReturnType = "customer_return" | "rto" | "cancellation_refund";
export type StockCondition = "sellable" | "damaged" | "lost" | "unknown";
export type PaymentMode = "prepaid" | "cod" | "unknown";
export type Severity = "critical" | "high" | "medium" | "low";

export interface WorkspaceConfig {
  workspace_id: string;
  name: string;
  currency: "INR";
  tax_basis: "gst_inclusive" | "gst_exclusive";
  fee_tolerance_inr: number;
  fee_tolerance_pct: number;
  rto_alert_pct: number;
  refund_alert_pct: number;
  settlement_sla_days: number;
  active_channels: ChannelType[];
  is_demo: boolean;
  as_of_date: string;
  updated_at: string;
}

export interface ValidationIssue {
  row_number: number;
  upload_id: string;
  template_type: TemplateType;
  severity: "ERROR" | "WARNING" | "INFO";
  error_code: string;
  column_name: string;
  raw_value: string;
  message: string;
  suggested_fix: string;
}

export interface UploadBatch {
  upload_id: string;
  template_type: TemplateType;
  filename: string;
  sha256_checksum: string;
  total_rows: number;
  valid_rows: number;
  duplicate_rows: number;
  rejected_rows: number;
  warning_rows: number;
  status: "completed" | "completed_with_errors" | "failed" | "duplicate_file";
  created_at: string;
  issues: ValidationIssue[];
}

export interface SkuCostRecord {
  sku: string;
  product_name: string;
  category: string;
  unit_cogs: number;
  packaging_cost: number;
  gst_rate_pct: number;
  hsn_code: string;
  effective_from: string;
  effective_to: string | null;
  idempotency_key: string;
}

export interface OrderRecord {
  order_id: string;
  order_item_id: string;
  order_date: string;
  channel: ChannelType;
  sku: string;
  product_name: string;
  quantity: number;
  payment_mode: PaymentMode;
  gross_sales: number;
  seller_discount: number;
  tax_amount: number;
  shipping_charged_to_customer: number;
  status: OrderStatus;
  customer_id: string | null;
  is_new_customer: boolean | null;
  idempotency_key: string;
}

export interface ReturnRecord {
  return_id: string;
  order_id: string;
  order_item_id: string;
  return_date: string;
  channel: ChannelType;
  sku: string;
  return_type: ReturnType;
  quantity: number;
  refund_amount: number;
  reverse_shipping_cost: number;
  non_recoverable_fees: number;
  stock_condition: StockCondition;
  reason: string;
  idempotency_key: string;
}

export interface SettlementRecord {
  settlement_id: string;
  settlement_date: string;
  channel: ChannelType;
  order_id: string;
  order_item_id: string;
  gross_payment: number;
  marketplace_commission: number;
  fixed_closing_fee: number;
  collection_payment_fee: number;
  fulfilment_fee: number;
  shipping_fee: number;
  refund_deduction: number;
  tcs_tds_withholding: number;
  expected_total_fee: number | null;
  net_payout: number;
  utr_reference: string;
  idempotency_key: string;
}

export interface AdSpendRecord {
  spend_date: string;
  channel: ChannelType;
  ad_platform: "amazon_ads" | "flipkart_ads" | "myntra_ads" | "meta_ads" | "google_ads" | "other";
  campaign_name: string;
  sku: string | null;
  spend_amount: number;
  attributed_revenue: number;
  attributed_orders: number;
  new_customers_acquired: number | null;
  idempotency_key: string;
}

export interface MetricBucket {
  product_name: string;
  total_orders: number;
  prepaid_orders: number;
  cod_orders: number;
  units_ordered: number;
  units_cancelled: number;
  units_returned: number;
  units_rto: number;
  units_delivered: number;
  gross_sales: number;
  discounts: number;
  cancellations: number;
  refunds: number;
  net_sales: number;
  cogs: number | null;
  cm1: number | null;
  cm1_pct: number | null;
  packaging_cost: number;
  platform_shipping_fees: number;
  reverse_nonrec_fees: number;
  variable_fees: number;
  cm2: number | null;
  cm2_pct: number | null;
  ad_spend_direct: number;
  ad_spend_allocated: number;
  ad_spend: number;
  cm3: number | null;
  cm3_pct: number | null;
  rto_cod_impact: number;
  rto_rate_pct: number;
  return_rate_pct: number;
  fee_variance: number;
  data_quality_flags: string[];
}

export interface SkuProfitabilityRow extends MetricBucket { sku: string; }
export interface ChannelProfitabilityRow extends MetricBucket { channel: string; }
export interface DailyTrendRow extends MetricBucket { date: string; }

export type ReconStatus =
  | "MATCHED"
  | "OVERCHARGED"
  | "UNDERCHARGED"
  | "PENDING_SETTLEMENT"
  | "REFUND_MISMATCH"
  | "ORPHAN_SETTLEMENT";

export interface ReconciliationRow {
  channel: string;
  order_id: string;
  order_item_id: string;
  settlement_id: string | null;
  settlement_date: string | null;
  match_level: "order_item" | "order_fallback" | "unmatched";
  status: ReconStatus;
  expected_fee: number;
  charged_fee: number;
  fee_variance: number;
  refund_deduction: number;
  expected_payout: number;
  actual_payout: number;
  tcs_tds_withholding: number;
  utr_reference: string;
}

export interface ReconciliationSummary {
  total_records: number;
  matched_count: number;
  overcharged_count: number;
  undercharged_count: number;
  pending_settlement_count: number;
  refund_mismatch_count: number;
  orphan_settlement_count: number;
  total_expected_fee: number;
  total_charged_fee: number;
  net_fee_variance: number;
  total_overcharge_inr: number;
  total_undercharge_inr: number;
  pending_payout_inr: number;
  total_actual_payout: number;
  total_tcs_tds: number;
}

export interface LeakageException {
  id: string;
  code: string;
  severity: Severity;
  entity_type: "sku" | "channel" | "order";
  entity_id: string;
  estimated_impact: number;
  priority_score: number;
  what_happened: string;
  why_it_happened: string;
  recommended_action: string;
  acknowledged: boolean;
}

export interface AnalyticsSnapshot {
  metric_version: string;
  computed_at: string;
  period_start: string;
  period_end: string;
  summary: {
    total_orders: number;
    shipped_orders: number;
    rto_orders: number;
    aov: number;
    gross_sales: number;
    discounts: number;
    cancellations: number;
    refunds: number;
    net_sales: number;
    cogs: number;
    cogs_incomplete: boolean;
    cm1: number;
    cm1_pct: number | null;
    variable_fees: number;
    cm2: number;
    cm2_pct: number | null;
    ad_spend: number;
    cm3: number;
    cm3_pct: number | null;
    rto_cod_impact: number;
    rto_rate_pct: number;
    fee_variance: number;
    settlement_gap_inr: number;
    negative_margin_sku_count: number;
    unmatched_sku_count: number;
  };
  daily_trend: DailyTrendRow[];
  sku_profitability: SkuProfitabilityRow[];
  channel_profitability: ChannelProfitabilityRow[];
  reconciliation_summary: ReconciliationSummary;
  reconciliation_rows: ReconciliationRow[];
  leakage_exceptions: LeakageException[];
  cac_metrics: {
    total_ad_spend: number;
    attributed_revenue: number;
    attributed_orders: number;
    acquired_customers: number;
    cac: number | null;
    roas: number | null;
    cm2_payback_ratio: number | null;
  };
}

export interface InventoryItem {
  sku: string;
  product_name: string;
  outlet: string;
  on_hand_qty: number;
  avg_daily_sales: number;
  days_of_cover: number;
  stock_value_inr: number;
  reorder_point_qty?: number;
  suggested_order_qty?: number;
  estimated_po_value_inr?: number;
  status: "STOCKOUT_RISK" | "SLOW_MOVING" | "HEALTHY";
}
