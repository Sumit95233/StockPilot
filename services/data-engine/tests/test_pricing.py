from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from stockpilot_engine.pricing import compute_breakeven_metrics


class TestPricingMetrics(unittest.TestCase):
    def test_profitable_sku_breakeven_and_min_roas(self) -> None:
        # Price=1000, COGS=300, Pkg=20, Ship=80 -> fixed=400; comm=14%+1%=15% -> keep=0.85
        # CM2/unit = 1000 - 150 - 400 = 450; break-even = 400/0.85 = 470.59; min ROAS = 1000/450 = 2.22
        m = compute_breakeven_metrics(
            selling_price=Decimal("1000"), unit_cogs=Decimal("300"),
            packaging_cost=Decimal("20"), commission_pct=Decimal("14"),
            fixed_shipping_fee=Decimal("80"), payment_fee_pct=Decimal("1"),
        )
        self.assertEqual(m["cm2_per_unit"], 450.0)
        self.assertEqual(m["break_even_price"], 470.59)
        self.assertEqual(m["max_cac_per_unit"], 450.0)
        self.assertEqual(m["min_roas"], 2.22)

    def test_underpriced_sku_has_no_finite_roas(self) -> None:
        m = compute_breakeven_metrics(
            selling_price=Decimal("300"), unit_cogs=Decimal("250"),
            packaging_cost=Decimal("20"), commission_pct=Decimal("18"),
            fixed_shipping_fee=Decimal("80"),
        )
        self.assertLess(m["cm2_per_unit"], 0)
        self.assertEqual(m["max_cac_per_unit"], 0.0)
        self.assertIsNone(m["min_roas"])
