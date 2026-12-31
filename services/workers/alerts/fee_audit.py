"""Audits settlement records against Indian marketplace default rate cards."""
from __future__ import annotations

import sys
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "services" / "data-engine"))

from stockpilot_engine.models import SettlementRecord, q2  # noqa: E402
from stockpilot_engine.rate_cards import estimate_expected_fee  # noqa: E402


def audit_settlement_against_rate_card(
    settlements: list[SettlementRecord],
    *,
    tolerance_inr: Decimal = Decimal("2.00"),
) -> list[dict]:
    flags: list[dict] = []
    for s in settlements:
        if s.gross_payment <= 0:
            continue
        estimated = estimate_expected_fee(s.channel, s.gross_payment, "prepaid")
        actual = s.total_charged_fee
        diff = q2(actual - estimated)
        if diff > tolerance_inr:
            flags.append({
                "order_id": s.order_id,
                "channel": s.channel,
                "estimated_rate_card_fee": float(estimated),
                "charged_fee": float(actual),
                "variance_inr": float(diff),
            })
    return sorted(flags, key=lambda x: -x["variance_inr"])
