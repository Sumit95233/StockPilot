from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any
from .models import OrderLine, q2


def analyze_cod_vs_prepaid_risk(orders: list[OrderLine]) -> dict[str, Any]:
    buckets: dict[tuple[str, str], dict[str, Any]] = defaultdict(
        lambda: {"total": 0, "shipped": 0, "rto": 0, "returned": 0, "cancelled": 0, "gross": Decimal("0.00")}
    )
    for o in orders:
        b = buckets[(o.channel, o.payment_mode)]
        b["total"] += 1
        b["gross"] = q2(b["gross"] + o.gross_sales)
        if o.status == "cancelled":
            b["cancelled"] += 1
        else:
            b["shipped"] += 1
        if o.status == "rto":
            b["rto"] += 1
        elif o.status == "returned":
            b["returned"] += 1

    matrix: list[dict[str, Any]] = []
    for (ch, pm), b in sorted(buckets.items()):
        rto_pct = float(q2(Decimal(b["rto"]) * Decimal("100") / Decimal(b["shipped"]))) if b["shipped"] > 0 else 0.0
        ret_pct = float(q2(Decimal(b["returned"]) * Decimal("100") / Decimal(b["shipped"]))) if b["shipped"] > 0 else 0.0
        risk = "HIGH" if rto_pct >= 20 else ("MEDIUM" if rto_pct >= 10 else "LOW")
        matrix.append({
            "channel": ch,
            "payment_mode": pm,
            "total_orders": b["total"],
            "shipped_orders": b["shipped"],
            "rto_orders": b["rto"],
            "returned_orders": b["returned"],
            "gross_sales": float(b["gross"]),
            "rto_rate_pct": rto_pct,
            "return_rate_pct": ret_pct,
            "risk_level": risk,
        })

    cod_shipped = sum(m["shipped_orders"] for m in matrix if m["payment_mode"] == "cod")
    cod_rto = sum(m["rto_orders"] for m in matrix if m["payment_mode"] == "cod")
    pre_shipped = sum(m["shipped_orders"] for m in matrix if m["payment_mode"] == "prepaid")
    pre_rto = sum(m["rto_orders"] for m in matrix if m["payment_mode"] == "prepaid")

    return {
        "cod_rto_rate_pct": float(q2(Decimal(cod_rto) * Decimal("100") / Decimal(cod_shipped))) if cod_shipped else 0.0,
        "prepaid_rto_rate_pct": float(q2(Decimal(pre_rto) * Decimal("100") / Decimal(pre_shipped))) if pre_shipped else 0.0,
        "matrix": matrix,
    }
