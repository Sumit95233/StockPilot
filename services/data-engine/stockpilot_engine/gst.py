from __future__ import annotations

from decimal import Decimal
from .models import q2

HUNDRED = Decimal("100")


def split_gst_inclusive(gross_inclusive: Decimal, gst_rate_pct: Decimal) -> tuple[Decimal, Decimal]:
    """Split a GST-inclusive amount into (taxable_value_ex_gst, gst_amount)."""
    gross = q2(gross_inclusive)
    rate = Decimal(str(gst_rate_pct))
    if rate <= 0:
        return gross, Decimal("0.00")
    taxable = q2(gross * HUNDRED / (HUNDRED + rate))
    gst = q2(gross - taxable)
    return taxable, gst


def add_gst_exclusive(taxable_exclusive: Decimal, gst_rate_pct: Decimal) -> tuple[Decimal, Decimal]:
    """Compute (gross_inclusive, gst_amount) from an ex-GST taxable value."""
    taxable = q2(taxable_exclusive)
    rate = Decimal(str(gst_rate_pct))
    if rate <= 0:
        return taxable, Decimal("0.00")
    gst = q2(taxable * rate / HUNDRED)
    return q2(taxable + gst), gst


def normalize_to_ex_gst(amount: Decimal, gst_rate_pct: Decimal, tax_basis: str) -> Decimal:
    if tax_basis == "gst_inclusive":
        taxable, _ = split_gst_inclusive(amount, gst_rate_pct)
        return taxable
    return q2(amount)
