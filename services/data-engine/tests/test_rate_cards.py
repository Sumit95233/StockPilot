from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from stockpilot_engine.rate_cards import estimate_expected_fee


class TestRateCards(unittest.TestCase):
    def test_amazon_expected_fee_tiers(self) -> None:
        # 1000 INR prepaid: 140 comm + 28 closing + 10 coll + 22 fulf + 68 ship = 268.00
        self.assertEqual(estimate_expected_fee("amazon", Decimal("1000"), "prepaid"), Decimal("268.00"))
        # COD adds 0.5% collection = +5.00
        self.assertEqual(estimate_expected_fee("amazon", Decimal("1000"), "cod"), Decimal("273.00"))

    def test_shopify_lower_take_rate_and_unknown_channel(self) -> None:
        # 1000 INR prepaid: 25 comm + 0 closing + 10 coll + 0 fulf + 58 ship = 93.00
        self.assertEqual(estimate_expected_fee("shopify", Decimal("1000"), "prepaid"), Decimal("93.00"))
        self.assertEqual(estimate_expected_fee("custom_pos", Decimal("1000")), Decimal("0.00"))
