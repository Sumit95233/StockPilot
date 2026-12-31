from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from .models import q2


@dataclass(frozen=True)
class RateCard:
    channel: str
    commission_pct: Decimal
    closing_fee_tiers: tuple[tuple[Decimal, Decimal], ...]  # (max_price, fee)
    fulfilment_fee: Decimal
    base_shipping_fee: Decimal
    prepaid_collection_pct: Decimal
    cod_collection_pct: Decimal


DEFAULT_RATE_CARDS: dict[str, RateCard] = {
    "amazon": RateCard("amazon", Decimal("14.0"), ((Decimal("500"), Decimal("15")), (Decimal("1000"), Decimal("28")), (Decimal("999999"), Decimal("45"))), Decimal("22"), Decimal("68"), Decimal("1.0"), Decimal("1.5")),
    "flipkart": RateCard("flipkart", Decimal("15.0"), ((Decimal("500"), Decimal("12")), (Decimal("1000"), Decimal("25")), (Decimal("999999"), Decimal("40"))), Decimal("22"), Decimal("72"), Decimal("1.0"), Decimal("1.5")),
    "myntra": RateCard("myntra", Decimal("18.0"), ((Decimal("999999"), Decimal("30")),), Decimal("22"), Decimal("82"), Decimal("1.0"), Decimal("1.5")),
    "shopify": RateCard("shopify", Decimal("2.5"), ((Decimal("999999"), Decimal("0")),), Decimal("0"), Decimal("58"), Decimal("1.0"), Decimal("1.5")),
}


def estimate_expected_fee(channel: str, order_value: Decimal, payment_mode: str = "prepaid") -> Decimal:
    """Estimate expected marketplace + payment + shipping fee from Indian D2C rate cards."""
    card = DEFAULT_RATE_CARDS.get(channel)
    if card is None:
        return Decimal("0.00")
    val = q2(order_value)
    commission = q2(val * card.commission_pct / Decimal("100"))
    closing = next((fee for cap, fee in card.closing_fee_tiers if val <= cap), Decimal("0.00"))
    coll_pct = card.cod_collection_pct if payment_mode == "cod" else card.prepaid_collection_pct
    collection = q2(val * coll_pct / Decimal("100"))
    return q2(commission + closing + collection + card.fulfilment_fee + card.base_shipping_fee)
