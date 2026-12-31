from __future__ import annotations

import sys
import unittest
from datetime import date
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from stockpilot_engine.models import OrderLine
from stockpilot_engine.rto_analyzer import analyze_cod_vs_prepaid_risk


class TestRtoAnalyzer(unittest.TestCase):
    def test_cod_vs_prepaid_hotspot_classification(self) -> None:
        orders = [
            OrderLine("1", "1-1", date(2026, 12, 1), "myntra", "S", "P", 1, "cod", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "rto"),
            OrderLine("2", "2-1", date(2026, 12, 2), "myntra", "S", "P", 1, "cod", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "delivered"),
            OrderLine("3", "3-1", date(2026, 12, 3), "myntra", "S", "P", 1, "prepaid", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "delivered"),
        ]
        res = analyze_cod_vs_prepaid_risk(orders)
        self.assertEqual(res["cod_rto_rate_pct"], 50.0)
        self.assertEqual(res["prepaid_rto_rate_pct"], 0.0)
        cod_row = [r for r in res["matrix"] if r["payment_mode"] == "cod"][0]
        self.assertEqual(cod_row["risk_level"], "HIGH")
