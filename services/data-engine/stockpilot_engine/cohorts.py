from __future__ import annotations

from decimal import Decimal
from typing import Any
from .models import OrderLine, ZERO, q2


def summarize_customer_economics(orders: list[OrderLine], total_ad_spend: Decimal) -> dict[str, Any]:
    new_orders = 0
    repeat_orders = 0
    new_rev = ZERO
    repeat_rev = ZERO
    unique_customers: set[str] = set()
    new_customers: set[str] = set()

    for o in orders:
        if o.status == "cancelled":
            continue
        net_val = max(ZERO, q2(o.gross_sales - o.seller_discount))
        if o.customer_id:
            unique_customers.add(o.customer_id)
        if o.is_new_customer is True:
            new_orders += 1
            new_rev = q2(new_rev + net_val)
            if o.customer_id:
                new_customers.add(o.customer_id)
        elif o.is_new_customer is False:
            repeat_orders += 1
            repeat_rev = q2(repeat_rev + net_val)

    total_orders = new_orders + repeat_orders
    repeat_share = float(q2(Decimal(repeat_orders) * Decimal("100") / Decimal(total_orders))) if total_orders > 0 else 0.0
    cac_new = float(q2(total_ad_spend / Decimal(len(new_customers)))) if new_customers else None

    return {
        "unique_customers": len(unique_customers),
        "new_customers": len(new_customers),
        "new_orders": new_orders,
        "repeat_orders": repeat_orders,
        "new_revenue": float(new_rev),
        "repeat_revenue": float(repeat_rev),
        "repeat_order_share_pct": repeat_share,
        "cac_per_new_customer": cac_new,
    }
