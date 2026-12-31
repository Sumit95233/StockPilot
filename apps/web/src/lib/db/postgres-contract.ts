import type { TemplateType } from "@/types/stockpilot";

export const PG_SCHEMAS = {
  core: ["core.users", "core.workspaces", "core.workspace_members", "core.channels"],
  raw: ["raw.upload_batches", "raw.raw_upload_rows", "raw.validation_errors"],
  cleaned: ["cleaned.skus", "cleaned.orders", "cleaned.returns", "cleaned.settlements", "cleaned.ad_spend"],
  analytics: [
    "analytics.calculation_runs",
    "analytics.profitability_sku",
    "analytics.reconciliation_variances",
    "analytics.leakage_exceptions",
  ],
  ops: ["ops.report_exports", "ops.job_runs", "ops.sync_checkpoints"],
} as const;

export const TEMPLATE_TO_CLEANED_TABLE: Record<TemplateType, string> = {
  orders: "cleaned.orders",
  returns: "cleaned.returns",
  settlements: "cleaned.settlements",
  ad_spend: "cleaned.ad_spend",
  sku_costs: "cleaned.skus",
};

export const TENANT_SCOPED_SQL = {
  setWorkspaceContext: "SELECT set_config('app.current_workspace_id', $1, true)",
  findUploadByChecksum:
    "SELECT upload_id, status FROM raw.upload_batches WHERE workspace_id = $1 AND sha256_checksum = $2 LIMIT 1",
  latestCalculationRun:
    "SELECT run_id, metric_version, period_start, period_end, summary, completed_at FROM analytics.calculation_runs WHERE workspace_id = $1 AND status = 'completed' ORDER BY completed_at DESC LIMIT 1",
} as const;
