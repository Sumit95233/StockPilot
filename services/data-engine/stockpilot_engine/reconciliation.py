from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any

from .models import OrderLine, ReturnRecord, SettlementRecord, WorkspaceConfig, ZERO, q2


def reconcile_transactions(
    *,
    orders: list[OrderLine],
    returns: list[ReturnRecord],
    settlements: list[SettlementRecord],
    config: WorkspaceConfig,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    order_by_item: dict[tuple[str, str, str], OrderLine] = {}
    orders_by_id: dict[tuple[str, str], list[OrderLine]] = defaultdict(list)
    for o in orders:
        order_by_item[(o.channel, o.order_id, o.order_item_id)] = o
        orders_by_id[(o.channel, o.order_id)].append(o)

    returns_by_order: dict[tuple[str, str], list[ReturnRecord]] = defaultdict(list)
    for r in returns:
        returns_by_order[(r.channel, r.order_id)].append(r)

    settled_order_keys: set[tuple[str, str]] = set()
    rows: list[dict[str, Any]] = []
    status_counts: dict[str, int] = defaultdict(int)
    total_expected_fee = ZERO
    total_charged_fee = ZERO
    total_overcharge = ZERO
    total_undercharge = ZERO
    total_actual_payout = ZERO
    total_tcs_tds = ZERO
    pending_value = ZERO

    for s in settlements:
        matched_order = order_by_item.get((s.channel, s.order_id, s.order_item_id))
        match_level = "order_item"
        if matched_order is None:
            fallback = orders_by_id.get((s.channel, s.order_id))
            if fallback:
                matched_order = fallback[0]
                match_level = "order_fallback"
            else:
                match_level = "unmatched"

        charged_fee = s.total_charged_fee
        expected_fee = q2(s.expected_total_fee) if s.expected_total_fee is not None else charged_fee
        fee_variance = q2(charged_fee - expected_fee)
        tolerance = max(config.fee_tolerance_inr, q2(expected_fee * config.fee_tolerance_pct / Decimal("100")))
        expected_payout = q2(s.gross_payment - expected_fee - s.refund_deduction - s.tcs_tds_withholding)

        has_return = bool(returns_by_order.get((s.channel, s.order_id))) or (
            matched_order is not None and matched_order.status in {"cancelled", "rto", "returned"}
        )

        if match_level == "unmatched":
            status = "ORPHAN_SETTLEMENT"
        elif s.refund_deduction > ZERO and not has_return:
            status = "REFUND_MISMATCH"
        elif fee_variance > tolerance:
            status = "OVERCHARGED"
            total_overcharge = q2(total_overcharge + fee_variance)
        elif fee_variance < -tolerance:
            status = "UNDERCHARGED"
            total_undercharge = q2(total_undercharge + abs(fee_variance))
        else:
            status = "MATCHED"

        if matched_order is not None:
            settled_order_keys.add((s.channel, s.order_id))

        status_counts[status] += 1
        total_expected_fee = q2(total_expected_fee + expected_fee)
        total_charged_fee = q2(total_charged_fee + charged_fee)
        total_actual_payout = q2(total_actual_payout + s.net_payout)
        total_tcs_tds = q2(total_tcs_tds + s.tcs_tds_withholding)

        rows.append({
            "channel": s.channel,
            "order_id": s.order_id,
            "order_item_id": s.order_item_id or (matched_order.order_item_id if matched_order else ""),
            "settlement_id": s.settlement_id,
            "settlement_date": s.settlement_date.isoformat(),
            "match_level": match_level,
            "status": status,
            "expected_fee": float(expected_fee),
            "charged_fee": float(charged_fee),
            "fee_variance": float(fee_variance),
            "refund_deduction": float(s.refund_deduction),
            "expected_payout": float(expected_payout),
            "actual_payout": float(s.net_payout),
            "tcs_tds_withholding": float(s.tcs_tds_withholding),
            "utr_reference": s.utr_reference,
        })

    # Detect pending settlements past SLA
    seen_pending: set[tuple[str, str]] = set()
    for o in orders:
        key = (o.channel, o.order_id)
        if key in settled_order_keys or key in seen_pending or o.status == "cancelled":
            continue
        age_days = (config.as_of_date - o.order_date).days
        if age_days >= config.settlement_sla_days and o.status in {"delivered", "rto", "returned"}:
            seen_pending.add(key)
            est_val = q2(o.gross_sales - o.seller_discount)
            pending_value = q2(pending_value + est_val)
            status_counts["PENDING_SETTLEMENT"] += 1
            rows.append({
                "channel": o.channel,
                "order_id": o.order_id,
                "order_item_id": o.order_item_id,
                "settlement_id": None,
                "settlement_date": None,
                "match_level": "unmatched",
                "status": "PENDING_SETTLEMENT",
                "expected_fee": 0.0,
                "charged_fee": 0.0,
                "fee_variance": 0.0,
                "refund_deduction": 0.0,
                "expected_payout": float(est_val),
                "actual_payout": 0.0,
                "tcs_tds_withholding": 0.0,
                "utr_reference": "",
            })

    summary = {
        "total_records": len(rows),
        "matched_count": status_counts["MATCHED"],
        "overcharged_count": status_counts["OVERCHARGED"],
        "undercharged_count": status_counts["UNDERCHARGED"],
        "pending_settlement_count": status_counts["PENDING_SETTLEMENT"],
        "refund_mismatch_count": status_counts["REFUND_MISMATCH"],
        "orphan_settlement_count": status_counts["ORPHAN_SETTLEMENT"],
        "total_expected_fee": float(total_expected_fee),
        "total_charged_fee": float(total_charged_fee),
        "net_fee_variance": float(q2(total_charged_fee - total_expected_fee)),
        "total_overcharge_inr": float(total_overcharge),
        "total_undercharge_inr": float(total_undercharge),
        "pending_payout_inr": float(pending_value),
        "total_actual_payout": float(total_actual_payout),
        "total_tcs_tds": float(total_tcs_tds),
    }
    return summary, rows
