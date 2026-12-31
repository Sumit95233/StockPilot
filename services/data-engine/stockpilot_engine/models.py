from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from typing import Any

ZERO = Decimal("0.00")
TWO_PLACES = Decimal("0.01")


def q2(value: Decimal | int | str | None) -> Decimal:
    if value is None or value == "":
        return ZERO
    return Decimal(str(value)).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class WorkspaceConfig:
    workspace_id: str = "demo-workspace"
    name: str = "Kaveri Craft D2C"
    tax_basis: str = "gst_exclusive"
    fee_tolerance_inr: Decimal = Decimal("2.00")
    fee_tolerance_pct: Decimal = Decimal("1.00")
    rto_alert_pct: Decimal = Decimal("20.00")
    refund_alert_pct: Decimal = Decimal("15.00")
    settlement_sla_days: int = 14
    as_of_date: date = field(default_factory=lambda: date(2026, 12, 31))


@dataclass(frozen=True)
class ValidationIssue:
    row_number: int
    upload_id: str
    template_type: str
    severity: str
    error_code: str
    column_name: str
    raw_value: str
    message: str
    suggested_fix: str


@dataclass(frozen=True)
class UploadSummary:
    upload_id: str
    template_type: str
    filename: str
    sha256_checksum: str
    total_rows: int
    valid_rows: int
    duplicate_rows: int
    rejected_rows: int
    warning_rows: int
    status: str
    issues: list[ValidationIssue] = field(default_factory=list)


@dataclass(frozen=True)
class SkuCost:
    sku: str
    product_name: str
    category: str
    unit_cogs: Decimal
    packaging_cost: Decimal
    gst_rate_pct: Decimal
    hsn_code: str
    effective_from: date
    effective_to: date | None = None


@dataclass(frozen=True)
class OrderLine:
    order_id: str
    order_item_id: str
    order_date: date
    channel: str
    sku: str
    product_name: str
    quantity: int
    payment_mode: str
    gross_sales: Decimal
    seller_discount: Decimal
    tax_amount: Decimal
    shipping_charged_to_customer: Decimal
    status: str
    customer_id: str | None = None
    is_new_customer: bool | None = None
    idempotency_key: str = ""


@dataclass(frozen=True)
class ReturnRecord:
    return_id: str
    order_id: str
    order_item_id: str
    return_date: date
    channel: str
    sku: str
    return_type: str
    quantity: int
    refund_amount: Decimal
    reverse_shipping_cost: Decimal
    non_recoverable_fees: Decimal
    stock_condition: str
    reason: str = ""
    idempotency_key: str = ""


@dataclass(frozen=True)
class SettlementRecord:
    settlement_id: str
    settlement_date: date
    channel: str
    order_id: str
    order_item_id: str
    gross_payment: Decimal
    marketplace_commission: Decimal
    fixed_closing_fee: Decimal
    collection_payment_fee: Decimal
    fulfilment_fee: Decimal
    shipping_fee: Decimal
    refund_deduction: Decimal
    tcs_tds_withholding: Decimal
    expected_total_fee: Decimal | None
    net_payout: Decimal
    utr_reference: str = ""
    idempotency_key: str = ""

    @property
    def total_charged_fee(self) -> Decimal:
        return q2(
            self.marketplace_commission
            + self.fixed_closing_fee
            + self.collection_payment_fee
            + self.fulfilment_fee
            + self.shipping_fee
        )


@dataclass(frozen=True)
class AdSpendRecord:
    spend_date: date
    channel: str
    ad_platform: str
    campaign_name: str
    sku: str | None
    spend_amount: Decimal
    attributed_revenue: Decimal
    attributed_orders: int
    new_customers_acquired: int | None = None
    idempotency_key: str = ""


@dataclass
class PipelineOutput:
    metric_version: str
    period_start: str
    period_end: str
    summary: dict[str, Any]
    daily_trend: list[dict[str, Any]]
    sku_profitability: list[dict[str, Any]]
    channel_profitability: list[dict[str, Any]]
    reconciliation_summary: dict[str, Any]
    reconciliation_rows: list[dict[str, Any]]
    leakage_exceptions: list[dict[str, Any]]
    cac_metrics: dict[str, Any]
