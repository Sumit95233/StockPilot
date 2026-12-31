from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from stockpilot_engine.reorder import compute_reorder_plan


class TestReorderPlan(unittest.TestCase):
    def test_stockout_sku_triggers_po_suggestion(self) -> None:
        plan = compute_reorder_plan(
            sku="KC-LAMP-BRS", on_hand_qty=12, avg_daily_sales=Decimal("1.5"),
            lead_time_days=7, safety_stock_days=5, target_cover_days=30, unit_cogs=Decimal("620"),
        )
        # ROP = ceil(1.5 * 12) = 18; target = 45 -> order = 33 units * 620 = 20460
        self.assertTrue(plan["needs_reorder"])
        self.assertEqual(plan["reorder_point_qty"], 18)
        self.assertEqual(plan["suggested_order_qty"], 33)
        self.assertEqual(plan["estimated_po_value_inr"], 20460.0)

    def test_well_stocked_sku_no_reorder(self) -> None:
        plan = compute_reorder_plan(sku="KC-TOTE-JUT", on_hand_qty=240, avg_daily_sales=Decimal("1.6"), unit_cogs=Decimal("190"))
        self.assertFalse(plan["needs_reorder"])
        self.assertEqual(plan["suggested_order_qty"], 0)
