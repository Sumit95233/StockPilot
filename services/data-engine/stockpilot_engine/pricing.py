from __future__ import annotations

from decimal import Decimal
from typing import Any
from .models import ZERO, q2


def compute_breakeven_metrics(
    *,
    selling_price: Decimal,
    unit_cogs: Decimal,
    packaging_cost: Decimal,
    commission_pct: Decimal,
    fixed_shipping_fee: Decimal,
    payment_fee_pct: Decimal = Decimal("1.0"),
) -> dict[str, Any]:
    """Compute break-even selling price, per-unit CM2, max affordable CAC, and minimum ROAS."""
    price = q2(selling_price)
    cogs = q2(unit_cogs)
    pkg = q2(packaging_cost)
    ship = q2(fixed_shipping_fee)
    pct_take = (Decimal(str(commission_pct)) + Decimal(str(payment_fee_pct))) / Decimal("100")

    keep_ratio = Decimal("1") - pct_take
    fixed_unit_cost = q2(cogs + pkg + ship)

    if keep_ratio <= ZERO:
        return {
            "selling_price": float(price),
            "variable_pct_fees": float(q2(price * pct_take)),
            "cm2_per_unit": None,
            "break_even_price": None,
            "max_cac_per_unit": None,
            "min_roas": None,
        }

    breakeven_price = q2(fixed_unit_cost / keep_ratio)
    pct_fees = q2(price * pct_take)
    cm2_unit = q2(price - pct_fees - fixed_unit_cost)
    min_roas = float(q2(price / cm2_unit)) if cm2_unit > ZERO else None

    return {
        "selling_price": float(price),
        "variable_pct_fees": float(pct_fees),
        "cm2_per_unit": float(cm2_unit),
        "break_even_price": float(breakeven_price),
        "max_cac_per_unit": float(max(ZERO, cm2_unit)),
        "min_roas": min_roas,
    }
