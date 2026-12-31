from __future__ import annotations

import hashlib
import re
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from .models import q2

_DATE_FORMATS = (
    "%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d",
    "%d %b %Y", "%d-%b-%Y", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M:%SZ",
)

CHANNEL_ALIASES = {
    "amazon": "amazon", "amazon india": "amazon", "amazon_in": "amazon", "amz": "amazon",
    "flipkart": "flipkart", "fk": "flipkart", "myntra": "myntra",
    "shopify": "shopify", "d2c": "shopify",
    "excel": "excel_billing", "excel_billing": "excel_billing", "billing": "excel_billing",
    "other": "other",
}
ORDER_STATUS_ALIASES = {
    "placed": "placed", "new": "placed", "pending": "placed",
    "shipped": "shipped", "in_transit": "shipped",
    "delivered": "delivered", "completed": "delivered",
    "cancelled": "cancelled", "canceled": "cancelled",
    "rto": "rto", "return_to_origin": "rto",
    "returned": "returned", "refunded": "returned",
}
RETURN_TYPE_ALIASES = {
    "customer_return": "customer_return", "return": "customer_return", "customer return": "customer_return",
    "rto": "rto", "return_to_origin": "rto",
    "cancellation_refund": "cancellation_refund", "cancellation": "cancellation_refund", "cancel": "cancellation_refund",
}
STOCK_CONDITION_ALIASES = {
    "sellable": "sellable", "restocked": "sellable", "good": "sellable",
    "damaged": "damaged", "defective": "damaged", "unrecoverable": "damaged",
    "lost": "lost", "missing": "lost", "unknown": "unknown",
}
PAYMENT_MODE_ALIASES = {
    "prepaid": "prepaid", "upi": "prepaid", "card": "prepaid", "netbanking": "prepaid", "online": "prepaid",
    "cod": "cod", "cash on delivery": "cod", "cash_on_delivery": "cod", "unknown": "unknown",
}


def normalize_header(header: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", header.lstrip("\ufeff").strip().lower()).strip("_")


def clean_text(value: Any) -> str:
    return "" if value is None else re.sub(r"\s+", " ", str(value)).strip()


def normalize_sku(value: Any) -> str:
    return clean_text(value).upper()


def parse_channel(value: Any) -> str | None:
    return CHANNEL_ALIASES.get(clean_text(value).lower())


def parse_date(value: Any) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    raw = clean_text(value)
    if not raw:
        return None
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(raw, fmt).date()
        except ValueError:
            continue
    return None


def parse_decimal(value: Any, *, allow_blank: bool = True) -> Decimal | None:
    raw = clean_text(value)
    if not raw:
        return Decimal("0.00") if allow_blank else None
    cleaned = raw.replace("₹", "").replace("INR", "").replace("Rs.", "").replace("Rs", "")
    cleaned = cleaned.replace(",", "").replace(" ", "")
    if cleaned.startswith("(") and cleaned.endswith(")"):
        cleaned = "-" + cleaned[1:-1]
    try:
        return q2(Decimal(cleaned))
    except (InvalidOperation, ValueError):
        return None


def parse_int(value: Any, *, allow_blank: bool = False) -> int | None:
    raw = clean_text(value)
    if not raw:
        return 0 if allow_blank else None
    try:
        dec = Decimal(raw.replace(",", ""))
        return int(dec) if dec == dec.to_integral_value() else None
    except (InvalidOperation, ValueError):
        return None


def parse_bool(value: Any) -> bool | None:
    raw = clean_text(value).lower()
    if raw in {"true", "1", "yes", "y"}:
        return True
    if raw in {"false", "0", "no", "n"}:
        return False
    return None


def make_idempotency_key(*parts: Any) -> str:
    joined = "|".join(clean_text(p).lower() for p in parts)
    return hashlib.sha256(joined.encode("utf-8")).hexdigest()[:32]
