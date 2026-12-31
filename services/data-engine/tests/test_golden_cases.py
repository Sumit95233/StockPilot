from __future__ import annotations

import csv
import io
import sys
import unittest
from datetime import date
from decimal import Decimal
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ENGINE_ROOT))

from stockpilot_engine.cleaning import parse_date, parse_decimal
from stockpilot_engine.exporters import (
    export_error_report_csv,
    export_reconciliation_claim_pack_csv,
    export_sku_profitability_csv,
)
from stockpilot_engine.ingestion import read_csv_bytes, read_file_records
from stockpilot_engine.inventory import InventorySnapshotItem, analyze_inventory
from stockpilot_engine.models import (
    AdSpendRecord,
    OrderLine,
    ReturnRecord,
    SettlementRecord,
    SkuCost,
    WorkspaceConfig,
)
from stockpilot_engine.profitability import allocate_largest_remainder, run_pipeline
from stockpilot_engine.validation import validate_and_clean


CFG = WorkspaceConfig(as_of_date=date(2026, 12, 31))


class TestGoldenProfitabilityCases(unittest.TestCase):
    def test_tc01_normal_prepaid_delivered_order(self) -> None:
        skus = [SkuCost("SKU-1", "Kurta", "Apparel", Decimal("300"), Decimal("20"), Decimal("5"), "6204", date(2026, 1, 1))]
        orders = [OrderLine("ORD-1", "ORD-1-1", date(2026, 12, 1), "amazon", "SKU-1", "Kurta", 1, "prepaid", Decimal("1000"), Decimal("100"), Decimal("45"), Decimal("0"), "delivered")]
        settlements = [SettlementRecord("S-1", date(2026, 12, 9), "amazon", "ORD-1", "ORD-1-1", Decimal("900"), Decimal("120"), Decimal("25"), Decimal("10"), Decimal("20"), Decimal("60"), Decimal("0"), Decimal("9"), Decimal("235"), Decimal("656"))]
        ads = [AdSpendRecord(date(2026, 12, 2), "amazon", "amazon_ads", "SP", "SKU-1", Decimal("100"), Decimal("900"), 1, 1)]
        out = run_pipeline(orders=orders, returns=[], settlements=settlements, ad_spend=ads, sku_costs=skus, config=CFG)
        self.assertEqual(out.summary["net_sales"], 900.0)
        self.assertEqual(out.summary["cm1"], 600.0)
        # Variable fees = packaging 20 + platform/ship 235 = 255 -> CM2 = 345
        self.assertEqual(out.summary["cm2"], 345.0)
        # CM3 = 345 - 100 = 245
        self.assertEqual(out.summary["cm3"], 245.0)
        self.assertEqual(out.reconciliation_summary["matched_count"], 1)

    def test_tc02_pre_dispatch_cancellation_no_double_deduction(self) -> None:
        skus = [SkuCost("SKU-1", "Kurta", "Apparel", Decimal("300"), Decimal("20"), Decimal("5"), "6204", date(2026, 1, 1))]
        orders = [OrderLine("ORD-C", "ORD-C-1", date(2026, 12, 1), "shopify", "SKU-1", "Kurta", 1, "prepaid", Decimal("1000"), Decimal("50"), Decimal("47.5"), Decimal("0"), "cancelled")]
        returns = [ReturnRecord("R-C", "ORD-C", "ORD-C-1", date(2026, 12, 2), "shopify", "SKU-1", "cancellation_refund", 1, Decimal("950"), Decimal("0"), Decimal("0"), "sellable")]
        out = run_pipeline(orders=orders, returns=returns, settlements=[], ad_spend=[], sku_costs=skus, config=CFG)
        self.assertEqual(out.summary["net_sales"], 0.0)
        self.assertEqual(out.summary["cogs"], 0.0)
        self.assertEqual(out.summary["variable_fees"], 0.0)

    def test_tc03_customer_return_sellable_credits_cogs(self) -> None:
        skus = [SkuCost("SKU-1", "Kurta", "Apparel", Decimal("300"), Decimal("20"), Decimal("5"), "6204", date(2026, 1, 1))]
        orders = [OrderLine("ORD-R", "ORD-R-1", date(2026, 12, 1), "myntra", "SKU-1", "Kurta", 1, "prepaid", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "returned")]
        returns = [ReturnRecord("R-1", "ORD-R", "ORD-R-1", date(2026, 12, 8), "myntra", "SKU-1", "customer_return", 1, Decimal("1000"), Decimal("70"), Decimal("15"), "sellable")]
        out = run_pipeline(orders=orders, returns=returns, settlements=[], ad_spend=[], sku_costs=skus, config=CFG)
        self.assertEqual(out.summary["net_sales"], 0.0)
        self.assertEqual(out.summary["cogs"], 0.0)
        self.assertEqual(out.summary["cm2"], -105.0)  # -(packaging 20 + rev ship 70 + non_rec 15)

    def test_tc04_rto_cod_damaged_stock_impact(self) -> None:
        skus = [SkuCost("SKU-1", "Lamp", "Home", Decimal("500"), Decimal("40"), Decimal("12"), "9405", date(2026, 1, 1))]
        orders = [OrderLine("ORD-RTO", "ORD-RTO-1", date(2026, 12, 1), "flipkart", "SKU-1", "Lamp", 1, "cod", Decimal("1500"), Decimal("0"), Decimal("180"), Decimal("0"), "rto")]
        returns = [ReturnRecord("R-2", "ORD-RTO", "ORD-RTO-1", date(2026, 12, 6), "flipkart", "SKU-1", "rto", 1, Decimal("1500"), Decimal("85"), Decimal("30"), "damaged")]
        settlements = [SettlementRecord("S-2", date(2026, 12, 10), "flipkart", "ORD-RTO", "ORD-RTO-1", Decimal("1500"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("72"), Decimal("1500"), Decimal("0"), Decimal("72"), Decimal("-72"))]
        out = run_pipeline(orders=orders, returns=returns, settlements=settlements, ad_spend=[], sku_costs=skus, config=CFG)
        self.assertEqual(out.summary["cogs"], 500.0)
        # RTO impact = reverse 85 + non_rec 30 + damaged COGS 500 + forward shipping 72 = 687
        self.assertEqual(out.summary["rto_cod_impact"], 687.0)

    def test_tc05_fee_overcharge_detected(self) -> None:
        orders = [OrderLine("ORD-F", "ORD-F-1", date(2026, 12, 1), "amazon", "SKU-1", "Item", 1, "prepaid", Decimal("1000"), Decimal("0"), Decimal("50"), Decimal("0"), "delivered")]
        settlements = [SettlementRecord("S-F", date(2026, 12, 8), "amazon", "ORD-F", "ORD-F-1", Decimal("1000"), Decimal("140"), Decimal("25"), Decimal("10"), Decimal("20"), Decimal("120"), Decimal("0"), Decimal("10"), Decimal("265"), Decimal("675"))]
        out = run_pipeline(orders=orders, returns=[], settlements=settlements, ad_spend=[], sku_costs=[], config=CFG)
        self.assertEqual(out.reconciliation_summary["overcharged_count"], 1)
        self.assertEqual(out.reconciliation_summary["total_overcharge_inr"], 50.0)
        self.assertTrue(any(e["code"] == "FEE_OVERCHARGE" for e in out.leakage_exceptions))

    def test_tc06_duplicate_reupload_idempotent(self) -> None:
        raw = "\ufefforder_id,order_date,channel,sku,quantity,gross_sales,status\nO-1,01/12/2026,Amazon,sku-1,1,\"₹1,299.00\",delivered\n".encode("utf-8")
        headers, rows = read_csv_bytes(raw)
        s1, recs1 = validate_and_clean(template_type="orders", headers=headers, rows=rows, upload_id="u1", filename="orders.csv", sha256_checksum="abc")
        keys = {r.idempotency_key for r in recs1}
        s2, recs2 = validate_and_clean(template_type="orders", headers=headers, rows=rows, upload_id="u2", filename="orders.csv", sha256_checksum="abc", existing_keys=keys)
        self.assertEqual(s1.valid_rows, 1)
        self.assertEqual(s2.valid_rows, 0)
        self.assertEqual(s2.duplicate_rows, 1)
        self.assertEqual(len(recs2), 0)

    def test_tc07_unmatched_sku_and_invalid_row_error_csv(self) -> None:
        raw = (
            "order_id,order_date,channel,sku,quantity,gross_sales,status\n"
            "O-OK,2026-12-01,amazon,MISSING-SKU,1,500,delivered\n"
            "O-BAD,not-a-date,amazon,SKU-1,-2,bad,delivered\n"
        ).encode("utf-8")
        headers, rows = read_csv_bytes(raw)
        summary, recs = validate_and_clean(template_type="orders", headers=headers, rows=rows, upload_id="u3", filename="bad.csv", sha256_checksum="xyz", known_skus={"SKU-1"})
        self.assertEqual(summary.valid_rows, 1)
        self.assertEqual(summary.rejected_rows, 1)
        self.assertEqual(summary.warning_rows, 1)
        self.assertEqual(summary.status, "completed_with_errors")
        err_csv = export_error_report_csv(summary.issues)
        parsed = list(csv.DictReader(io.StringIO(err_csv)))
        self.assertTrue(any(r["error_code"] == "UNMATCHED_SKU" and r["severity"] == "WARNING" for r in parsed))
        self.assertTrue(any(r["error_code"] == "INVALID_DATE" and r["severity"] == "ERROR" for r in parsed))
        self.assertEqual(recs[0].sku, "MISSING-SKU")

    def test_tc08_and_tc09_sample_dataset_and_export_parity(self) -> None:
        sd = REPO_ROOT / "templates" / "sample-data"
        _, sh, sr = read_file_records(sd / "sample_sku_costs.csv")
        _, skus = validate_and_clean(template_type="sku_costs", headers=sh, rows=sr, upload_id="s", filename="sample_sku_costs.csv", sha256_checksum="1")
        known = {s.sku for s in skus}

        def load(t: str):
            ck, h, r = read_file_records(sd / f"sample_{t}.csv")
            return validate_and_clean(template_type=t, headers=h, rows=r, upload_id=t, filename=f"sample_{t}.csv", sha256_checksum=ck, known_skus=known if t == "orders" else None, max_date=CFG.as_of_date)[1]

        out = run_pipeline(orders=load("orders"), returns=load("returns"), settlements=load("settlements"), ad_spend=load("ad_spend"), sku_costs=skus, config=CFG)
        self.assertGreaterEqual(out.summary["negative_margin_sku_count"], 1)
        self.assertEqual(out.summary["unmatched_sku_count"], 1)
        self.assertEqual(out.reconciliation_summary["overcharged_count"], 4)
        self.assertEqual(out.reconciliation_summary["undercharged_count"], 1)
        self.assertEqual(out.reconciliation_summary["orphan_settlement_count"], 1)
        self.assertEqual(out.reconciliation_summary["refund_mismatch_count"], 1)
        self.assertEqual(out.reconciliation_summary["pending_settlement_count"], 3)

        # Verify exported CSV totals match dashboard summary identically!
        sku_csv_rows = list(csv.DictReader(io.StringIO(export_sku_profitability_csv(out))))
        csv_net_sum = round(sum(float(r["net_sales"]) for r in sku_csv_rows), 2)
        csv_ad_sum = round(sum(float(r["ad_spend"]) for r in sku_csv_rows), 2)
        self.assertAlmostEqual(csv_net_sum, out.summary["net_sales"], places=2)
        self.assertAlmostEqual(csv_ad_sum, out.summary["ad_spend"], places=2)

        claims = list(csv.DictReader(io.StringIO(export_reconciliation_claim_pack_csv(out))))
        self.assertEqual(len(claims), 4 + 1 + 1 + 3)

    def test_helpers_rounding_and_inventory(self) -> None:
        self.assertEqual(parse_decimal("₹1,25,450.50"), Decimal("125450.50"))
        self.assertEqual(parse_date("31/12/2026"), date(2026, 12, 31))
        alloc = allocate_largest_remainder(Decimal("100.00"), {"A": Decimal("1"), "B": Decimal("1"), "C": Decimal("1")})
        self.assertEqual(sum(alloc.values()), Decimal("100.00"))
        inv = analyze_inventory([
            InventorySnapshotItem("S1", "Kurta", "Jaipur HQ", 10, Decimal("2.0"), Decimal("300")),
            InventorySnapshotItem("S2", "Lamp", "Delhi Store", 200, Decimal("1.0"), Decimal("600")),
        ])
        self.assertEqual(inv["stockout_risk_count"], 1)
        self.assertEqual(inv["slow_mover_count"], 1)


if __name__ == "__main__":
    unittest.main()
