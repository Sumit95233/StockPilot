from __future__ import annotations

from decimal import Decimal, ROUND_CEILING
from typing import Any
from .models import q2


def compute_reorder_plan(
    *,
    sku: str,
    on_hand_qty: int,
    avg_daily_sales: Decimal,
    lead_time_days: int = 7,
    safety_stock_days: int = 5,
    target_cover_days: int = 30,
    unit_cogs: Decimal = Decimal("0.00"),
) -> dict[str, Any]:
    """Compute reorder point, suggested PO quantity, and working capital required for SME retailers."""
    daily = max(Decimal("0"), Decimal(str(avg_daily_sales)))
    rop = int((daily * Decimal(lead_time_days + safety_stock_days)).to_integral_value(rounding=ROUND_CEILING))
    target_qty = int((daily * Decimal(target_cover_days)).to_integral_value(rounding=ROUND_CEILING))
    needs_reorder = on_hand_qty <= rop and daily > 0
    order_qty = max(0, target_qty - on_hand_qty) if needs_reorder else 0
    po_cost = q2(Decimal(order_qty) * q2(unit_cogs))

    return {
        "sku": sku,
        "on_hand_qty": on_hand_qty,
        "reorder_point_qty": rop,
        "target_stock_qty": target_qty,
        "needs_reorder": needs_reorder,
        "suggested_order_qty": order_qty,
        "estimated_po_value_inr": float(po_cost),
    }
