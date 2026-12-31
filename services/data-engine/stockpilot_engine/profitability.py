from __future__ import annotations

from collections import defaultdict
from datetime import date
from decimal import Decimal, ROUND_DOWN
from typing import Any

from .intelligence import build_leakage_exceptions
from .models import (
    AdSpendRecord, OrderLine, PipelineOutput, ReturnRecord,
    SettlementRecord, SkuCost, WorkspaceConfig, ZERO, q2,
)
from .reconciliation import reconcile_transactions


def lookup_sku_cost(sku: str, on_date: date, sku_costs: list[SkuCost]) -> SkuCost | None:
    candidates = [
        c for c in sku_costs
        if c.sku == sku and c.effective_from <= on_date and (c.effective_to is None or on_date <= c.effective_to)
    ]
    return max(candidates, key=lambda c: c.effective_from) if candidates else None


def allocate_largest_remainder(total: Decimal, weights: dict[str, Decimal]) -> dict[str, Decimal]:
    total_paise = int(q2(total) * 100)
    if total_paise == 0 or not weights:
        return {k: ZERO for k in weights}
    weight_sum = sum(w for w in weights.values() if w > ZERO)
    if weight_sum <= ZERO:
        keys = sorted(weights.keys())
        base, rem = divmod(total_paise, len(keys))
        return {k: Decimal(base + (1 if i < rem else 0)) / Decimal("100") for i, k in enumerate(keys)}
    exact: list[tuple[str, int, Decimal]] = []
    used = 0
    for k in sorted(weights.keys()):
        w = max(weights[k], ZERO)
        share = Decimal(total_paise) * w / weight_sum
        floored = int(share.to_integral_value(rounding=ROUND_DOWN))
        used += floored
        exact.append((k, floored, share - Decimal(floored)))
    remainder = total_paise - used
    ranked = sorted(exact, key=lambda item: (-item[2], item[0]))
    bonus_keys = {item[0] for item in ranked[:remainder]}
    return {
        k: (Decimal(floored + (1 if k in bonus_keys else 0)) / Decimal("100")).quantize(Decimal("0.01"))
        for k, floored, _ in exact
    }


def _pct(num: Decimal | None, den: Decimal) -> float | None:
    if num is None or den == ZERO:
        return None
    return float(q2(num * Decimal("100") / den))


def run_pipeline(
    *,
    orders: list[OrderLine],
    returns: list[ReturnRecord],
    settlements: list[SettlementRecord],
    ad_spend: list[AdSpendRecord],
    sku_costs: list[SkuCost],
    config: WorkspaceConfig,
) -> PipelineOutput:
    recon_summary, recon_rows = reconcile_transactions(
        orders=orders, returns=returns, settlements=settlements, config=config
    )

    returns_by_order_item: dict[tuple[str, str, str], list[ReturnRecord]] = defaultdict(list)
    returns_by_order_sku: dict[tuple[str, str, str], list[ReturnRecord]] = defaultdict(list)
    for r in returns:
        if r.order_item_id:
            returns_by_order_item[(r.channel, r.order_id, r.order_item_id)].append(r)
        returns_by_order_sku[(r.channel, r.order_id, r.sku)].append(r)

    fees_by_order_item: dict[tuple[str, str, str], Decimal] = defaultdict(lambda: ZERO)
    fees_by_order: dict[tuple[str, str], Decimal] = defaultdict(lambda: ZERO)
    variance_by_order_item: dict[tuple[str, str, str], Decimal] = defaultdict(lambda: ZERO)
    variance_by_order: dict[tuple[str, str], Decimal] = defaultdict(lambda: ZERO)
    for s in settlements:
        fee = s.total_charged_fee
        exp = q2(s.expected_total_fee) if s.expected_total_fee is not None else fee
        var = q2(fee - exp)
        if s.order_item_id:
            fees_by_order_item[(s.channel, s.order_id, s.order_item_id)] = q2(fees_by_order_item[(s.channel, s.order_id, s.order_item_id)] + fee)
            variance_by_order_item[(s.channel, s.order_id, s.order_item_id)] = q2(variance_by_order_item[(s.channel, s.order_id, s.order_item_id)] + var)
        else:
            fees_by_order[(s.channel, s.order_id)] = q2(fees_by_order[(s.channel, s.order_id)] + fee)
            variance_by_order[(s.channel, s.order_id)] = q2(variance_by_order[(s.channel, s.order_id)] + var)

    orders_by_key: dict[tuple[str, str], list[OrderLine]] = defaultdict(list)
    for o in orders:
        orders_by_key[(o.channel, o.order_id)].append(o)

    sku_acc: dict[str, dict[str, Any]] = {}
    ch_acc: dict[str, dict[str, Any]] = {}
    day_acc: dict[str, dict[str, Any]] = {}

    def bucket(store: dict[str, dict[str, Any]], key: str) -> dict[str, Any]:
        if key not in store:
            store[key] = {
                "orders_set": set(), "shipped_set": set(), "rto_orders_set": set(),
                "product_name": "", "units_ordered": 0, "units_cancelled": 0,
                "units_returned": 0, "units_rto": 0, "units_delivered": 0,
                "gross_sales": ZERO, "discounts": ZERO, "cancellations": ZERO,
                "refunds": ZERO, "net_sales": ZERO, "cogs": ZERO, "missing_cogs": False,
                "packaging_cost": ZERO, "platform_shipping_fees": ZERO,
                "reverse_nonrec_fees": ZERO, "rto_cod_impact": ZERO,
                "fee_variance": ZERO, "ad_direct": ZERO, "ad_allocated": ZERO,
                "prepaid_orders": set(), "cod_orders": set(), "flags": set(),
            }
        return store[key]

    def add_line(b: dict[str, Any], o: OrderLine, vals: dict[str, Any]) -> None:
        b["orders_set"].add((o.channel, o.order_id))
        if o.payment_mode == "prepaid":
            b["prepaid_orders"].add((o.channel, o.order_id))
        elif o.payment_mode == "cod":
            b["cod_orders"].add((o.channel, o.order_id))
        if o.status != "cancelled":
            b["shipped_set"].add((o.channel, o.order_id))
        if o.status == "rto" or vals["rto_units"] > 0:
            b["rto_orders_set"].add((o.channel, o.order_id))
        if o.product_name and not b["product_name"]:
            b["product_name"] = o.product_name
        b["units_ordered"] += o.quantity
        b["units_cancelled"] += vals["cancelled_units"]
        b["units_returned"] += vals["returned_units"]
        b["units_rto"] += vals["rto_units"]
        b["units_delivered"] += vals["delivered_units"]
        b["gross_sales"] = q2(b["gross_sales"] + vals["gross"])
        b["discounts"] = q2(b["discounts"] + vals["discount"])
        b["cancellations"] = q2(b["cancellations"] + vals["cancellation"])
        b["refunds"] = q2(b["refunds"] + vals["refund"])
        b["net_sales"] = q2(b["net_sales"] + vals["net_sales"])
        if vals["missing_cogs"]:
            b["missing_cogs"] = True
            b["flags"].add("UNMATCHED_SKU")
        else:
            b["cogs"] = q2(b["cogs"] + vals["cogs"])
        b["packaging_cost"] = q2(b["packaging_cost"] + vals["packaging"])
        b["platform_shipping_fees"] = q2(b["platform_shipping_fees"] + vals["fees"])
        b["reverse_nonrec_fees"] = q2(b["reverse_nonrec_fees"] + vals["rev_nonrec"])
        b["rto_cod_impact"] = q2(b["rto_cod_impact"] + vals["rto_impact"])
        b["fee_variance"] = q2(b["fee_variance"] + vals["fee_var"])

    used_order_fallback_fee: set[tuple[str, str]] = set()
    used_returns: set[str] = set()

    for o in orders:
        gross = q2(o.gross_sales)
        discount = q2(o.seller_discount)
        net_after_disc = max(ZERO, q2(gross - discount))
        matched_rets = list(returns_by_order_item.get((o.channel, o.order_id, o.order_item_id), []))
        if not matched_rets:
            matched_rets = [r for r in returns_by_order_sku.get((o.channel, o.order_id, o.sku), []) if r.idempotency_key not in used_returns]
        for r in matched_rets:
            used_returns.add(r.idempotency_key)

        cancelled_units = o.quantity if o.status == "cancelled" else 0
        cancellation_amt = net_after_disc if o.status == "cancelled" else ZERO
        returned_units = rto_units = damaged_units = 0
        refund_amt = rev_nonrec = ZERO

        if o.status != "cancelled":
            for r in matched_rets:
                if r.return_type == "cancellation_refund":
                    cancellation_amt = q2(cancellation_amt + r.refund_amount)
                    cancelled_units += r.quantity
                else:
                    refund_amt = q2(refund_amt + r.refund_amount)
                    rev_nonrec = q2(rev_nonrec + r.reverse_shipping_cost + r.non_recoverable_fees)
                    if r.return_type == "rto":
                        rto_units += r.quantity
                    else:
                        returned_units += r.quantity
                    if r.stock_condition in {"damaged", "lost"}:
                        damaged_units += r.quantity
            if not matched_rets and o.status in {"rto", "returned"}:
                refund_amt = net_after_disc
                if o.status == "rto":
                    rto_units = o.quantity
                else:
                    returned_units = o.quantity

        net_sales = q2(gross - discount - cancellation_amt - refund_amt)
        delivered_units = max(0, o.quantity - cancelled_units - rto_units) if o.status != "placed" else 0

        sku_cost = lookup_sku_cost(o.sku, o.order_date, sku_costs)
        missing_cogs = sku_cost is None
        if sku_cost is None:
            line_cogs = packaging = damaged_cogs = ZERO
        else:
            sellable_recovered = max(0, (returned_units + rto_units) - damaged_units)
            active_cogs_units = max(0, o.quantity - cancelled_units - sellable_recovered)
            line_cogs = q2(sku_cost.unit_cogs * active_cogs_units)
            packaging = q2(sku_cost.packaging_cost * max(0, o.quantity - cancelled_units))
            damaged_cogs = q2(sku_cost.unit_cogs * damaged_units)
            if sku_cost.product_name and not o.product_name:
                o = OrderLine(**{**o.__dict__, "product_name": sku_cost.product_name})

        order_fees = fees_by_order_item.get((o.channel, o.order_id, o.order_item_id), ZERO)
        order_var = variance_by_order_item.get((o.channel, o.order_id, o.order_item_id), ZERO)
        okey = (o.channel, o.order_id)
        if okey in fees_by_order and okey not in used_order_fallback_fee:
            siblings = orders_by_key[okey]
            weights = {s_o.order_item_id: max(ZERO, q2(s_o.gross_sales - s_o.seller_discount)) for s_o in siblings}
            fee_alloc = allocate_largest_remainder(fees_by_order[okey], weights)
            var_alloc = allocate_largest_remainder(variance_by_order[okey], weights)
            order_fees = q2(order_fees + fee_alloc.get(o.order_item_id, ZERO))
            order_var = q2(order_var + var_alloc.get(o.order_item_id, ZERO))
            if len(siblings) == 1:
                used_order_fallback_fee.add(okey)

        is_rto_fail = (o.status == "rto") or (rto_units > 0)
        rto_impact = q2(rev_nonrec + damaged_cogs + (order_fees if is_rto_fail else ZERO))

        vals = {
            "cancelled_units": cancelled_units, "returned_units": returned_units,
            "rto_units": rto_units, "delivered_units": delivered_units,
            "gross": gross, "discount": discount, "cancellation": cancellation_amt,
            "refund": refund_amt, "net_sales": net_sales, "cogs": line_cogs,
            "missing_cogs": missing_cogs, "packaging": packaging, "fees": order_fees,
            "rev_nonrec": rev_nonrec, "rto_impact": rto_impact, "fee_var": order_var,
        }
        add_line(bucket(sku_acc, o.sku), o, vals)
        add_line(bucket(ch_acc, o.channel), o, vals)
        add_line(bucket(day_acc, o.order_date.isoformat()), o, vals)

    total_ad_spend = total_attr_rev = ZERO
    total_attr_orders = total_new_cust = 0
    has_new_cust = False
    channel_unassigned_ads: dict[str, Decimal] = defaultdict(lambda: ZERO)

    for ad in ad_spend:
        total_ad_spend = q2(total_ad_spend + ad.spend_amount)
        total_attr_rev = q2(total_attr_rev + ad.attributed_revenue)
        total_attr_orders += ad.attributed_orders
        if ad.new_customers_acquired is not None:
            has_new_cust = True
            total_new_cust += ad.new_customers_acquired
        cb = bucket(ch_acc, ad.channel)
        if ad.sku:
            sb = bucket(sku_acc, ad.sku)
            sb["ad_direct"] = q2(sb["ad_direct"] + ad.spend_amount)
            cb["ad_direct"] = q2(cb["ad_direct"] + ad.spend_amount)
        else:
            cb["ad_allocated"] = q2(cb["ad_allocated"] + ad.spend_amount)
            channel_unassigned_ads[ad.channel] = q2(channel_unassigned_ads[ad.channel] + ad.spend_amount)
        db = bucket(day_acc, ad.spend_date.isoformat())
        db["ad_direct"] = q2(db["ad_direct"] + ad.spend_amount)

    for ch, pool in channel_unassigned_ads.items():
        if pool == ZERO:
            continue
        ch_sku_weights: dict[str, Decimal] = defaultdict(lambda: ZERO)
        for o in orders:
            if o.channel == ch and o.status not in {"cancelled", "rto"}:
                ch_sku_weights[o.sku] = q2(ch_sku_weights[o.sku] + max(ZERO, o.gross_sales - o.seller_discount))
        if ch_sku_weights:
            for sku_k, amt in allocate_largest_remainder(pool, dict(ch_sku_weights)).items():
                sb = bucket(sku_acc, sku_k)
                sb["ad_allocated"] = q2(sb["ad_allocated"] + amt)

    def finalize_bucket(key: str, b: dict[str, Any], label_field: str) -> dict[str, Any]:
        net = b["net_sales"]
        cogs = None if b["missing_cogs"] else b["cogs"]
        cm1 = None if cogs is None else q2(net - cogs)
        var_fees = q2(b["packaging_cost"] + b["platform_shipping_fees"] + b["reverse_nonrec_fees"])
        cm2 = None if cm1 is None else q2(cm1 - var_fees)
        ad_total = q2(b["ad_direct"] + b["ad_allocated"])
        cm3 = None if cm2 is None else q2(cm2 - ad_total)
        total_orders = len(b["orders_set"])
        shipped_orders = len(b["shipped_set"])
        rto_orders = len(b["rto_orders_set"])
        flags = set(b["flags"])
        if cm3 is not None and cm3 < ZERO:
            flags.add("NEG_MARGIN_SKU")
        return {
            label_field: key,
            "product_name": b["product_name"] or key,
            "total_orders": total_orders,
            "prepaid_orders": len(b["prepaid_orders"]),
            "cod_orders": len(b["cod_orders"]),
            "units_ordered": b["units_ordered"],
            "units_cancelled": b["units_cancelled"],
            "units_returned": b["units_returned"],
            "units_rto": b["units_rto"],
            "units_delivered": b["units_delivered"],
            "gross_sales": float(b["gross_sales"]),
            "discounts": float(b["discounts"]),
            "cancellations": float(b["cancellations"]),
            "refunds": float(b["refunds"]),
            "net_sales": float(net),
            "cogs": None if cogs is None else float(cogs),
            "cm1": None if cm1 is None else float(cm1),
            "cm1_pct": _pct(cm1, net),
            "packaging_cost": float(b["packaging_cost"]),
            "platform_shipping_fees": float(b["platform_shipping_fees"]),
            "reverse_nonrec_fees": float(b["reverse_nonrec_fees"]),
            "variable_fees": float(var_fees),
            "cm2": None if cm2 is None else float(cm2),
            "cm2_pct": _pct(cm2, net),
            "ad_spend_direct": float(b["ad_direct"]),
            "ad_spend_allocated": float(b["ad_allocated"]),
            "ad_spend": float(ad_total),
            "cm3": None if cm3 is None else float(cm3),
            "cm3_pct": _pct(cm3, net),
            "rto_cod_impact": float(b["rto_cod_impact"]),
            "rto_rate_pct": _pct(Decimal(rto_orders), Decimal(shipped_orders)) or 0.0,
            "return_rate_pct": _pct(Decimal(b["units_returned"]), Decimal(b["units_delivered"])) or 0.0,
            "fee_variance": float(b["fee_variance"]),
            "data_quality_flags": sorted(flags),
        }

    sku_rows = sorted(
        (finalize_bucket(k, v, "sku") for k, v in sku_acc.items()),
        key=lambda r: (r["cm3"] if r["cm3"] is not None else 9e18, -r["net_sales"]),
    )
    channel_rows = sorted(
        (finalize_bucket(k, v, "channel") for k, v in ch_acc.items()),
        key=lambda r: -r["net_sales"],
    )
    daily_rows = sorted(
        (finalize_bucket(k, v, "date") for k, v in day_acc.items()),
        key=lambda r: r["date"],
    )

    unique_orders = {(o.channel, o.order_id) for o in orders}
    shipped_orders = {(o.channel, o.order_id) for o in orders if o.status != "cancelled"}
    rto_orders = {(o.channel, o.order_id) for o in orders if o.status == "rto"}
    for r in returns:
        if r.return_type == "rto":
            rto_orders.add((r.channel, r.order_id))

    g_gross = q2(sum((Decimal(str(c["gross_sales"])) for c in channel_rows), ZERO))
    g_disc = q2(sum((Decimal(str(c["discounts"])) for c in channel_rows), ZERO))
    g_canc = q2(sum((Decimal(str(c["cancellations"])) for c in channel_rows), ZERO))
    g_ref = q2(sum((Decimal(str(c["refunds"])) for c in channel_rows), ZERO))
    g_net = q2(sum((Decimal(str(c["net_sales"])) for c in channel_rows), ZERO))
    known_cogs = q2(sum((v["cogs"] for v in ch_acc.values()), ZERO))
    any_missing_cogs = any(v["missing_cogs"] for v in ch_acc.values())
    g_fees = q2(sum((Decimal(str(c["variable_fees"])) for c in channel_rows), ZERO))
    g_rto = q2(sum((Decimal(str(c["rto_cod_impact"])) for c in channel_rows), ZERO))
    g_cm1 = q2(g_net - known_cogs)
    g_cm2 = q2(g_cm1 - g_fees)
    g_cm3 = q2(g_cm2 - total_ad_spend)

    denom_customers = total_new_cust if (has_new_cust and total_new_cust > 0) else (total_attr_orders or len(unique_orders))
    cac_metrics = {
        "total_ad_spend": float(total_ad_spend),
        "attributed_revenue": float(total_attr_rev),
        "attributed_orders": total_attr_orders,
        "acquired_customers": denom_customers,
        "cac": float(q2(total_ad_spend / Decimal(denom_customers))) if denom_customers > 0 else None,
        "roas": float(q2(total_attr_rev / total_ad_spend)) if total_ad_spend > ZERO else None,
        "cm2_payback_ratio": float(q2(g_cm2 / total_ad_spend)) if total_ad_spend > ZERO else None,
    }

    summary = {
        "total_orders": len(unique_orders),
        "shipped_orders": len(shipped_orders),
        "rto_orders": len(rto_orders),
        "aov": float(q2(g_gross / Decimal(len(unique_orders)))) if unique_orders else 0.0,
        "gross_sales": float(g_gross),
        "discounts": float(g_disc),
        "cancellations": float(g_canc),
        "refunds": float(g_ref),
        "net_sales": float(g_net),
        "cogs": float(known_cogs),
        "cogs_incomplete": any_missing_cogs,
        "cm1": float(g_cm1),
        "cm1_pct": _pct(g_cm1, g_net),
        "variable_fees": float(g_fees),
        "cm2": float(g_cm2),
        "cm2_pct": _pct(g_cm2, g_net),
        "ad_spend": float(total_ad_spend),
        "cm3": float(g_cm3),
        "cm3_pct": _pct(g_cm3, g_net),
        "rto_cod_impact": float(g_rto),
        "rto_rate_pct": _pct(Decimal(len(rto_orders)), Decimal(len(shipped_orders))) or 0.0,
        "fee_variance": recon_summary["net_fee_variance"],
        "settlement_gap_inr": recon_summary["pending_payout_inr"],
        "negative_margin_sku_count": sum(1 for s in sku_rows if s["cm3"] is not None and s["cm3"] < 0),
        "unmatched_sku_count": sum(1 for s in sku_rows if "UNMATCHED_SKU" in s["data_quality_flags"]),
    }

    exceptions = build_leakage_exceptions(
        sku_rows=sku_rows, channel_rows=channel_rows, recon_rows=recon_rows, config=config
    )
    all_dates = [o.order_date.isoformat() for o in orders] + [a.spend_date.isoformat() for a in ad_spend]
    return PipelineOutput(
        metric_version="1.0",
        period_start=min(all_dates) if all_dates else config.as_of_date.isoformat(),
        period_end=max(all_dates) if all_dates else config.as_of_date.isoformat(),
        summary=summary,
        daily_trend=daily_rows,
        sku_profitability=sku_rows,
        channel_profitability=channel_rows,
        reconciliation_summary=recon_summary,
        reconciliation_rows=recon_rows,
        leakage_exceptions=exceptions,
        cac_metrics=cac_metrics,
    )
