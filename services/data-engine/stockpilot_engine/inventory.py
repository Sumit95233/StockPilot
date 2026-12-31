from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Any

from .models import q2


@dataclass(frozen=True)
class InventorySnapshotItem:
    sku: str
    product_name: str
    outlet: str
    on_hand_qty: int
    avg_daily_sales: Decimal
    unit_cogs: Decimal
    reorder_point_days: int = 14
    slow_mover_days_threshold: int = 90


def analyze_inventory(items: list[InventorySnapshotItem]) -> dict[str, Any]:
    rows: list[dict[str, Any]] = []
    stockout_risk = slow_movers = healthy = 0
    capital_tied = Decimal("0.00")

    for it in items:
        stock_value = q2(it.unit_cogs * Decimal(it.on_hand_qty))
        capital_tied = q2(capital_tied + stock_value)
        days_of_cover = (999.0 if it.on_hand_qty > 0 else 0.0) if it.avg_daily_sales <= 0 else float(q2(Decimal(it.on_hand_qty) / it.avg_daily_sales))
        if it.on_hand_qty == 0 or days_of_cover <= it.reorder_point_days:
            status = "STOCKOUT_RISK"
            stockout_risk += 1
        elif days_of_cover >= it.slow_mover_days_threshold:
            status = "SLOW_MOVING"
            slow_movers += 1
        else:
            status = "HEALTHY"
            healthy += 1
        rows.append({
            "sku": it.sku, "product_name": it.product_name, "outlet": it.outlet,
            "on_hand_qty": it.on_hand_qty, "avg_daily_sales": float(it.avg_daily_sales),
            "days_of_cover": days_of_cover, "stock_value_inr": float(stock_value), "status": status,
        })

    return {
        "module_status": "post_mvp_sme_preview", "total_skus": len(rows),
        "stockout_risk_count": stockout_risk, "slow_mover_count": slow_movers,
        "healthy_count": healthy, "capital_tied_inr": float(capital_tied), "items": rows,
    }
