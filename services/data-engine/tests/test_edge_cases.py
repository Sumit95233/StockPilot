from __future__ import annotations

import sys
import unittest
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE_ROOT))

from stockpilot_engine.cleaning import parse_decimal
from stockpilot_engine.models import OrderLine, SettlementRecord, SkuCost, WorkspaceConfig
from stockpilot_engine.profitability import lookup_sku_cost, run_pipeline
from stockpilot_engine.validation import validate_and_clean


class TestEdgeCases(unittest.TestCase):
    def test_effective_dated_sku_cost_switch_mid_month(self) -> None:
        costs = [
            SkuCost("SKU-X", "Item", "Cat", Decimal("200"), Decimal("10"), Decimal("5"), "6204", date(2026, 1, 1), date(2026, 12, 14)),
            SkuCost("SKU-X", "Item", "Cat", Decimal("260"), Decimal("15"), Decimal("5"), "6204", date(2026, 12, 15), None),
        ]
        self.assertEqual(lookup_sku_cost("SKU-X", date(2026, 12, 10), costs).unit_cogs, Decimal("200"))
        self.assertEqual(lookup_sku_cost("SKU-X", date(2026, 12, 20), costs).unit_cogs, Decimal("260"))

    def test_parentheses_negative_and_indian_currency_parsing(self) -> None:
        self.assertEqual(parse_decimal("(₹1,250.50)"), Decimal("-1250.50"))
        self.assertEqual(parse_decimal("Rs. 12,34,567.89"), Decimal("1234567.89"))
        self.assertEqual(parse_decimal("INR 500"), Decimal("500.00"))
        self.assertIsNone(parse_decimal("NOT_A_NUMBER"))

    def test_future_date_and_missing_header_rejected(self) -> None:
        s1, r1 = validate_and_clean(
            template_type="orders", headers=["order_id", "sku"], rows=[{"order_id": "1", "sku": "A"}],
            upload_id="u-hdr", filename="bad.csv", sha256_checksum="1",
        )
        self.assertEqual(s1.status, "failed")
        self.assertEqual(len(r1), 0)
        self.assertTrue(any(i.error_code == "MISSING_REQUIRED_COLUMN" for i in s1.issues))

        s2, r2 = validate_and_clean(
            template_type="orders",
            headers=["order_id", "order_date", "channel", "sku", "quantity", "gross_sales", "status"],
            rows=[{"order_id": "F1", "order_date": "2027-01-10", "channel": "amazon", "sku": "A", "quantity": "1", "gross_sales": "100", "status": "delivered"}],
            upload_id="u-fut", filename="future.csv", sha256_checksum="2", max_date=date(2026, 12, 31),
        )
        self.assertEqual(s2.rejected_rows, 1)
        self.assertEqual(len(r2), 0)

    def test_multi_item_order_fee_allocation_preserves_exact_total(self) -> None:
        cfg = WorkspaceConfig(as_of_date=date(2026, 12, 31))
        skus = [
            SkuCost("A", "Item A", "C", Decimal("100"), Decimal("10"), Decimal("5"), "", date(2026, 1, 1)),
            SkuCost("B", "Item B", "C", Decimal("100"), Decimal("10"), Decimal("5"), "", date(2026, 1, 1)),
            SkuCost("C", "Item C", "C", Decimal("100"), Decimal("10"), Decimal("5"), "", date(2026, 1, 1)),
        ]
        orders = [
            OrderLine("ORD-M", "1", date(2026, 12, 1), "amazon", "A", "A", 1, "prepaid", Decimal("300"), Decimal("0"), Decimal("15"), Decimal("0"), "delivered"),
            OrderLine("ORD-M", "2", date(2026, 12, 1), "amazon", "B", "B", 1, "prepaid", Decimal("300"), Decimal("0"), Decimal("15"), Decimal("0"), "delivered"),
            OrderLine("ORD-M", "3", date(2026, 12, 1), "amazon", "C", "C", 1, "prepaid", Decimal("300"), Decimal("0"), Decimal("15"), Decimal("0"), "delivered"),
        ]
        # Order-level settlement (no order_item_id) with fee = 100.00 split across 3 equal lines
        settlements = [
            SettlementRecord("S-M", date(2026, 12, 9), "amazon", "ORD-M", "", Decimal("900"), Decimal("100"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("100"), Decimal("800")),
        ]
        out = run_pipeline(orders=orders, returns=[], settlements=settlements, ad_spend=[], sku_costs=skus, config=cfg)
        self.assertEqual(round(sum(s["platform_shipping_fees"] for s in out.sku_profitability), 2), 100.0)

    def test_bulk_500_orders_idempotency(self) -> None:
        base = date(2026, 1, 1)
        rows = [
            {
                "order_id": f"BULK-{i}", "order_date": (base + timedelta(days=i % 300)).isoformat(),
                "channel": "amazon", "sku": f"SKU-{i % 10}", "quantity": "1", "gross_sales": "999.00", "status": "delivered",
            }
            for i in range(500)
        ]
        hdr = ["order_id", "order_date", "channel", "sku", "quantity", "gross_sales", "status"]
        s1, recs1 = validate_and_clean(template_type="orders", headers=hdr, rows=rows, upload_id="b1", filename="bulk.csv", sha256_checksum="c1")
        s2, recs2 = validate_and_clean(template_type="orders", headers=hdr, rows=rows, upload_id="b2", filename="bulk.csv", sha256_checksum="c1", existing_keys={r.idempotency_key for r in recs1})
        self.assertEqual(s1.valid_rows, 500)
        self.assertEqual(s2.valid_rows, 0)
        self.assertEqual(s2.duplicate_rows, 500)
        self.assertEqual(len(recs2), 0)
