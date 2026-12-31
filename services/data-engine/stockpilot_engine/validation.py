from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any

from .cleaning import (
    ORDER_STATUS_ALIASES, PAYMENT_MODE_ALIASES, RETURN_TYPE_ALIASES, STOCK_CONDITION_ALIASES,
    clean_text, make_idempotency_key, normalize_sku, parse_bool, parse_channel,
    parse_date, parse_decimal, parse_int,
)
from .models import (
    AdSpendRecord, OrderLine, ReturnRecord, SettlementRecord, SkuCost,
    UploadSummary, ValidationIssue,
)

REQUIRED_COLUMNS: dict[str, tuple[str, ...]] = {
    "orders": ("order_id", "order_date", "channel", "sku", "quantity", "gross_sales", "status"),
    "returns": ("return_id", "order_id", "return_date", "channel", "sku", "return_type", "quantity", "refund_amount"),
    "settlements": ("settlement_id", "settlement_date", "channel", "order_id", "net_payout"),
    "ad_spend": ("spend_date", "channel", "ad_platform", "spend_amount"),
    "sku_costs": ("sku", "unit_cogs", "effective_from"),
}
AD_PLATFORMS = {"amazon_ads", "flipkart_ads", "myntra_ads", "meta_ads", "google_ads", "other"}


def _issue(row_no: int, uid: str, ttype: str, sev: str, code: str, col: str, val: Any, msg: str, fix: str) -> ValidationIssue:
    return ValidationIssue(row_no, uid, ttype, sev, code, col, clean_text(val), msg, fix)


def validate_and_clean(
    *,
    template_type: str,
    headers: list[str],
    rows: list[dict[str, str]],
    upload_id: str,
    filename: str,
    sha256_checksum: str,
    existing_keys: set[str] | None = None,
    known_skus: set[str] | None = None,
    max_date: date | None = None,
) -> tuple[UploadSummary, list[Any]]:
    seen_keys = set(existing_keys or set())
    missing = [c for c in REQUIRED_COLUMNS[template_type] if c not in headers]
    if missing:
        hdr_issues = [
            _issue(0, upload_id, template_type, "ERROR", "MISSING_REQUIRED_COLUMN", c, "",
                   f"Required column '{c}' is missing.", f"Include '{c}' from templates/csv/{template_type}_template.csv.")
            for c in missing
        ]
        return UploadSummary(upload_id, template_type, filename, sha256_checksum, len(rows), 0, 0, len(rows), 0, "failed", hdr_issues), []

    issues: list[ValidationIssue] = []
    valid_records: list[Any] = []
    duplicate_rows = rejected_rows = warning_rows = 0
    today = max_date or date(2026, 12, 31)

    for idx, row in enumerate(rows, start=2):
        errs: list[ValidationIssue] = []
        warns: list[ValidationIssue] = []
        record: Any = None
        idem = ""

        if template_type == "orders":
            oid, iid = clean_text(row.get("order_id")), clean_text(row.get("order_item_id"))
            sku = normalize_sku(row.get("sku"))
            odt = parse_date(row.get("order_date"))
            ch = parse_channel(row.get("channel"))
            qty = parse_int(row.get("quantity"))
            gross = parse_decimal(row.get("gross_sales"), allow_blank=False)
            disc = parse_decimal(row.get("seller_discount"))
            tax = parse_decimal(row.get("tax_amount"))
            ship_c = parse_decimal(row.get("shipping_charged_to_customer"))
            st = ORDER_STATUS_ALIASES.get(clean_text(row.get("status")).lower())
            pm = PAYMENT_MODE_ALIASES.get(clean_text(row.get("payment_mode") or "unknown").lower(), "unknown")

            if not oid:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "MISSING_ORDER_ID", "order_id", "", "order_id is required.", "Provide non-empty order_id."))
            if not sku:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "MISSING_SKU", "sku", "", "sku is required.", "Provide valid SKU code."))
            if odt is None or odt > today:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE", "order_date", row.get("order_date"), "Invalid or future order_date.", "Use YYYY-MM-DD."))
            if ch is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_CHANNEL", "channel", row.get("channel"), "Unsupported channel.", "Use amazon, flipkart, myntra, shopify, or excel_billing."))
            if qty is None or qty <= 0:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_QUANTITY", "quantity", row.get("quantity"), "quantity must be >= 1.", "Enter a positive integer."))
            if gross is None or gross < Decimal("0") or disc is None or disc < Decimal("0"):
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "gross_sales", row.get("gross_sales"), "gross_sales and seller_discount must be non-negative numbers.", "Enter valid INR amount."))
            if st is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_STATUS", "status", row.get("status"), "Unsupported order status.", "Use placed, shipped, delivered, cancelled, rto, or returned."))

            if not errs:
                assert odt and ch and qty and gross is not None and disc is not None and tax is not None and ship_c is not None and st
                idem = make_idempotency_key("order", ch, oid, iid, sku)
                if known_skus is not None and sku not in known_skus:
                    warns.append(_issue(idx, upload_id, template_type, "WARNING", "UNMATCHED_SKU", "sku", sku, f"SKU '{sku}' missing in sku_costs.", "Upload sku_costs row to complete margins."))
                record = OrderLine(oid, iid or f"{oid}-1", odt, ch, sku, clean_text(row.get("product_name")), qty, pm, gross, disc, tax, ship_c, st, clean_text(row.get("customer_id")) or None, parse_bool(row.get("is_new_customer")), idem)

        elif template_type == "returns":
            rid, oid, iid = clean_text(row.get("return_id")), clean_text(row.get("order_id")), clean_text(row.get("order_item_id"))
            rdt = parse_date(row.get("return_date"))
            ch = parse_channel(row.get("channel"))
            sku = normalize_sku(row.get("sku"))
            rtype = RETURN_TYPE_ALIASES.get(clean_text(row.get("return_type")).lower())
            qty = parse_int(row.get("quantity"))
            refund = parse_decimal(row.get("refund_amount"))
            rev_ship = parse_decimal(row.get("reverse_shipping_cost"))
            non_rec = parse_decimal(row.get("non_recoverable_fees"))
            cond = STOCK_CONDITION_ALIASES.get(clean_text(row.get("stock_condition") or "unknown").lower(), "unknown")

            if not rid or not oid or not sku:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "MISSING_KEY", "return_id", "", "return_id, order_id, and sku are required.", "Populate all identifiers."))
            if rdt is None or rdt > today:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE", "return_date", row.get("return_date"), "Invalid return_date.", "Use YYYY-MM-DD."))
            if ch is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_CHANNEL", "channel", row.get("channel"), "Unsupported channel.", "Use standard channel."))
            if rtype is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_RETURN_TYPE", "return_type", row.get("return_type"), "Unsupported return_type.", "Use customer_return, rto, or cancellation_refund."))
            if qty is None or qty <= 0:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_QUANTITY", "quantity", row.get("quantity"), "quantity must be >= 1.", "Enter positive integer."))
            if refund is None or refund < 0 or rev_ship is None or rev_ship < 0 or non_rec is None or non_rec < 0:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "refund_amount", row.get("refund_amount"), "Return amounts must be non-negative.", "Check numeric columns."))

            if not errs:
                assert rdt and ch and rtype and qty and refund is not None and rev_ship is not None and non_rec is not None
                idem = make_idempotency_key("return", ch, rid, oid, sku)
                record = ReturnRecord(rid, oid, iid, rdt, ch, sku, rtype, qty, refund, rev_ship, non_rec, cond, clean_text(row.get("reason")), idem)

        elif template_type == "settlements":
            sid, oid, iid = clean_text(row.get("settlement_id")), clean_text(row.get("order_id")), clean_text(row.get("order_item_id"))
            sdt = parse_date(row.get("settlement_date"))
            ch = parse_channel(row.get("channel"))
            gp = parse_decimal(row.get("gross_payment"))
            comm = parse_decimal(row.get("marketplace_commission"))
            fixed = parse_decimal(row.get("fixed_closing_fee"))
            coll = parse_decimal(row.get("collection_payment_fee"))
            fulf = parse_decimal(row.get("fulfilment_fee"))
            ship = parse_decimal(row.get("shipping_fee"))
            rded = parse_decimal(row.get("refund_deduction"))
            tcs = parse_decimal(row.get("tcs_tds_withholding"))
            exp_raw = clean_text(row.get("expected_total_fee"))
            exp_fee = parse_decimal(exp_raw, allow_blank=False) if exp_raw else None
            payout = parse_decimal(row.get("net_payout"), allow_blank=False)

            if not sid or not oid:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "MISSING_KEY", "settlement_id", "", "settlement_id and order_id are required.", "Populate both keys."))
            if sdt is None or sdt > today:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE", "settlement_date", row.get("settlement_date"), "Invalid settlement_date.", "Use YYYY-MM-DD."))
            if ch is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_CHANNEL", "channel", row.get("channel"), "Unsupported channel.", "Use standard channel."))
            if payout is None or None in (gp, comm, fixed, coll, fulf, ship, rded, tcs):
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "net_payout", row.get("net_payout"), "Settlement amounts must be numeric.", "Fix amount cells."))
            if exp_raw and exp_fee is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "expected_total_fee", exp_raw, "Invalid expected_total_fee.", "Leave blank or use decimal."))

            if not errs:
                assert sdt and ch and payout is not None and gp is not None and comm is not None and fixed is not None and coll is not None and fulf is not None and ship is not None and rded is not None and tcs is not None
                idem = make_idempotency_key("settlement", ch, sid, oid, iid)
                record = SettlementRecord(sid, sdt, ch, oid, iid, gp, comm, fixed, coll, fulf, ship, rded, tcs, exp_fee, payout, clean_text(row.get("utr_reference")), idem)

        elif template_type == "ad_spend":
            sdt = parse_date(row.get("spend_date"))
            ch = parse_channel(row.get("channel"))
            plat = clean_text(row.get("ad_platform")).lower()
            camp = clean_text(row.get("campaign_name"))
            sku = normalize_sku(row.get("sku")) or None
            spend = parse_decimal(row.get("spend_amount"), allow_blank=False)
            arev = parse_decimal(row.get("attributed_revenue"))
            aord = parse_int(row.get("attributed_orders"), allow_blank=True)
            nc_raw = clean_text(row.get("new_customers_acquired"))
            nc = parse_int(nc_raw) if nc_raw else None

            if sdt is None or sdt > today:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE", "spend_date", row.get("spend_date"), "Invalid spend_date.", "Use YYYY-MM-DD."))
            if ch is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_CHANNEL", "channel", row.get("channel"), "Unsupported channel.", "Use standard channel."))
            if plat not in AD_PLATFORMS:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AD_PLATFORM", "ad_platform", plat, "Unsupported ad_platform.", "Use amazon_ads, flipkart_ads, myntra_ads, meta_ads, google_ads, or other."))
            if spend is None or spend < 0:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "spend_amount", row.get("spend_amount"), "spend_amount must be non-negative.", "Enter valid spend."))

            if not errs:
                assert sdt and ch and spend is not None and arev is not None and aord is not None
                idem = make_idempotency_key("ad", sdt.isoformat(), ch, plat, camp, sku or "__channel__")
                record = AdSpendRecord(sdt, ch, plat, camp, sku, spend, arev, aord, nc, idem)

        elif template_type == "sku_costs":
            sku = normalize_sku(row.get("sku"))
            cogs = parse_decimal(row.get("unit_cogs"), allow_blank=False)
            pkg = parse_decimal(row.get("packaging_cost"))
            gst = parse_decimal(row.get("gst_rate_pct"))
            eff_from = parse_date(row.get("effective_from"))
            eff_to_raw = clean_text(row.get("effective_to"))
            eff_to = parse_date(eff_to_raw) if eff_to_raw else None

            if not sku:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "MISSING_SKU", "sku", "", "sku is required.", "Provide SKU."))
            if cogs is None or cogs < 0 or pkg is None or pkg < 0:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_AMOUNT", "unit_cogs", row.get("unit_cogs"), "Costs must be non-negative.", "Enter valid INR cost."))
            if eff_from is None:
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE", "effective_from", row.get("effective_from"), "Invalid effective_from.", "Use YYYY-MM-DD."))
            if eff_to_raw and (eff_to is None or (eff_from and eff_to < eff_from)):
                errs.append(_issue(idx, upload_id, template_type, "ERROR", "INVALID_DATE_RANGE", "effective_to", eff_to_raw, "effective_to must be >= effective_from.", "Fix date range."))

            if not errs:
                assert cogs is not None and pkg is not None and gst is not None and eff_from is not None
                idem = make_idempotency_key("sku", sku, eff_from.isoformat())
                record = SkuCost(sku, clean_text(row.get("product_name")), clean_text(row.get("category")), cogs, pkg, gst, clean_text(row.get("hsn_code")), eff_from, eff_to)

        if errs:
            rejected_rows += 1
            issues.extend(errs)
            continue
        if idem in seen_keys:
            duplicate_rows += 1
            issues.append(_issue(idx, upload_id, template_type, "INFO", "DUPLICATE_SKIPPED", "idempotency_key", idem[:10], "Duplicate record skipped (idempotent import).", "No action needed."))
            continue
        seen_keys.add(idem)
        if warns:
            warning_rows += 1
            issues.extend(warns)
        valid_records.append(record)

    status = "completed"
    if rejected_rows > 0 and not valid_records and not duplicate_rows:
        status = "failed"
    elif rejected_rows > 0:
        status = "completed_with_errors"

    return UploadSummary(upload_id, template_type, filename, sha256_checksum, len(rows), len(valid_records), duplicate_rows, rejected_rows, warning_rows, status, issues), valid_records
