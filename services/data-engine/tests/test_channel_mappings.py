from __future__ import annotations

import sys
import unittest
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parents[1]
MAPPINGS_DIR = Path(__file__).resolve().parents[3] / "templates" / "column-mappings"
sys.path.insert(0, str(ENGINE_ROOT))

from stockpilot_engine.mapping import apply_column_mapping, load_platform_mapping


class TestChannelMappings(unittest.TestCase):
    def test_all_five_platforms_have_orders_mapping(self) -> None:
        for platform in ("amazon", "flipkart", "myntra", "shopify", "excel-billing"):
            m = load_platform_mapping(MAPPINGS_DIR, platform, "orders")
            self.assertIn("order_id", m.values(), f"Missing order_id target for {platform}")
            self.assertIn("sku", m.values(), f"Missing sku target for {platform}")
            self.assertIn("gross_sales", m.values(), f"Missing gross_sales target for {platform}")

    def test_amazon_and_flipkart_header_translation(self) -> None:
        amz = load_platform_mapping(MAPPINGS_DIR, "amazon", "orders")
        raw = {"amazon-order-id": "404-1234", "sku": "KC-KURTA-IND", "item-price": "1299.00", "quantity": "1"}
        mapped = apply_column_mapping(raw, amz)
        self.assertEqual(mapped["order_id"], "404-1234")
        self.assertEqual(mapped["gross_sales"], "1299.00")

        fk = load_platform_mapping(MAPPINGS_DIR, "flipkart", "settlements")
        raw_fk = {"neft_id": "NEFT-9", "bank_settlement_value": "850.50", "order_id": "OD-9"}
        mapped_fk = apply_column_mapping(raw_fk, fk)
        self.assertEqual(mapped_fk["settlement_id"], "NEFT-9")
        self.assertEqual(mapped_fk["net_payout"], "850.50")

    def test_shopify_and_excel_billing_mapping(self) -> None:
        sp = load_platform_mapping(MAPPINGS_DIR, "shopify", "orders")
        mapped_sp = apply_column_mapping({"name": "#1042", "lineitem_sku": "KC-MUG-CER", "lineitem_price": "799"}, sp)
        self.assertEqual(mapped_sp["order_id"], "#1042")
        self.assertEqual(mapped_sp["sku"], "KC-MUG-CER")

        ex = load_platform_mapping(MAPPINGS_DIR, "excel-billing", "orders")
        mapped_ex = apply_column_mapping({"invoice_no": "INV-88", "item_code": "KC-LAMP-BRS", "gross_amount": "1899"}, ex)
        self.assertEqual(mapped_ex["order_id"], "INV-88")
        self.assertEqual(mapped_ex["gross_sales"], "1899")
