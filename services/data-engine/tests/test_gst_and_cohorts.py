from __future__ import annotations

import sys
import unittest
from datetime import date
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from stockpilot_engine.cohorts import summarize_customer_economics
from stockpilot_engine.gst import add_gst_exclusive, normalize_to_ex_gst, split_gst_inclusive
from stockpilot_engine.models import OrderLine


class TestGstAndCohorts(unittest.TestCase):
    def test_gst_split_and_roundtrip(self) -> None:
        taxable, gst = split_gst_inclusive(Decimal("1180.00"), Decimal("18"))
        self.assertEqual(taxable, Decimal("1000.00"))
        self.assertEqual(gst, Decimal("180.00"))
        gross, gst2 = add_gst_exclusive(taxable, Decimal("18"))
        self.assertEqual(gross, Decimal("1180.00"))
        self.assertEqual(gst2, Decimal("180.00"))
        self.assertEqual(normalize_to_ex_gst(Decimal("1050.00"), Decimal("5"), "gst_inclusive"), Decimal("1000.00"))
        self.assertEqual(normalize_to_ex_gst(Decimal("1000.00"), Decimal("5"), "gst_exclusive"), Decimal("1000.00"))

    def test_customer_cohort_summary(self) -> None:
        orders = [
            OrderLine("O1", "O1-1", date(2026, 12, 1), "shopify", "S1", "K", 1, "prepaid", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "delivered", "C1", True),
            OrderLine("O2", "O2-1", date(2026, 12, 2), "shopify", "S1", "K", 1, "prepaid", Decimal("1500"), Decimal("100"), Decimal("70"), Decimal("0"), "delivered", "C2", True),
            OrderLine("O3", "O3-1", date(2026, 12, 9), "shopify", "S1", "K", 1, "prepaid", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "delivered", "C1", False),
        ]
        res = summarize_customer_economics(orders, Decimal("1000.00"))
        self.assertEqual(res["unique_customers"], 2)
        self.assertEqual(res["new_customers"], 2)
        self.assertEqual(res["repeat_orders"], 1)
        self.assertEqual(res["cac_per_new_customer"], 500.0)
        self.assertEqual(res["repeat_revenue"], 1000.0)
