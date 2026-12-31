from __future__ import annotations

import csv
import io
from typing import Any

from .models import PipelineOutput, ValidationIssue


def export_error_report_csv(issues: list[ValidationIssue]) -> str:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["row_number", "upload_id", "template_type", "severity", "error_code", "column_name", "raw_value", "message", "suggested_fix"])
    for it in issues:
        w.writerow([it.row_number, it.upload_id, it.template_type, it.severity, it.error_code, it.column_name, it.raw_value, it.message, it.suggested_fix])
    return buf.getvalue()


def _write_dicts(rows: list[dict[str, Any]], columns: list[str]) -> str:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(columns)
    for row in rows:
        w.writerow([";".join(row.get(c, [])) if isinstance(row.get(c), list) else row.get(c, "") for c in columns])
    return buf.getvalue()


def export_sku_profitability_csv(output: PipelineOutput) -> str:
    cols = [
        "sku", "product_name", "total_orders", "units_ordered", "units_cancelled", "units_returned", "units_rto",
        "gross_sales", "discounts", "cancellations", "refunds", "net_sales", "cogs", "cm1", "cm1_pct",
        "variable_fees", "cm2", "cm2_pct", "ad_spend_direct", "ad_spend_allocated", "ad_spend",
        "cm3", "cm3_pct", "rto_cod_impact", "fee_variance", "data_quality_flags",
    ]
    return _write_dicts(output.sku_profitability, cols)


def export_reconciliation_claim_pack_csv(output: PipelineOutput) -> str:
    claim_rows = [r for r in output.reconciliation_rows if r["status"] in {"OVERCHARGED", "REFUND_MISMATCH", "PENDING_SETTLEMENT", "ORPHAN_SETTLEMENT"}]
    cols = [
        "channel", "order_id", "order_item_id", "settlement_id", "settlement_date", "status",
        "expected_fee", "charged_fee", "fee_variance", "refund_deduction", "expected_payout",
        "actual_payout", "tcs_tds_withholding", "utr_reference",
    ]
    return _write_dicts(claim_rows, cols)
