from __future__ import annotations

import csv
import io
import sys
import unittest
from datetime import date
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ENGINE_ROOT))

from stockpilot_engine.exporters import export_reconciliation_claim_pack_csv, export_sku_profitability_csv
from stockpilot_engine.ingestion import read_file_records
from stockpilot_engine.mapping import apply_column_mapping, load_platform_mapping
from stockpilot_engine.models import WorkspaceConfig
from stockpilot_engine.profitability import run_pipeline
from stockpilot_engine.validation import validate_and_clean


class TestEndToEndPipeline(unittest.TestCase):
    def test_sample_files_through_exports_and_rate_mapping(self) -> None:
        sd = REPO_ROOT / "templates" / "sample-data"
        maps_dir = REPO_ROOT / "templates" / "column-mappings"

        # Verify raw Amazon header row translates cleanly into validate_and_clean
        amz_map = load_platform_mapping(maps_dir, "amazon", "orders")
        translated = apply_column_mapping(
            {"amazon-order-id": "404-111", "purchase-date": "2026-12-10", "sku": "KC-KURTA-IND", "quantity": "1", "item-price": "1299", "order-status": "delivered"},
            amz_map,
        )
        translated["channel"] = "amazon"
        s_amz, r_amz = validate_and_clean(
            template_type="orders", headers=list(translated.keys()), rows=[translated],
            upload_id="e2e-amz", filename="amz.csv", sha256_checksum="amz", max_date=date(2026, 12, 31),
        )
        self.assertEqual(s_amz.valid_rows, 1)
        self.assertEqual(r_amz[0].order_id, "404-111")

        # Full 5-file dataset -> exports parity
        def load(t: str, known=None):
            ck, h, r = read_file_records(sd / f"sample_{t}.csv")
            return validate_and_clean(template_type=t, headers=h, rows=r, upload_id=t, filename=t, sha256_checksum=ck, known_skus=known, max_date=date(2026, 12, 31))[1]

        skus = load("sku_costs")
        out = run_pipeline(
            orders=load("orders", {s.sku for s in skus}),
            returns=load("returns"), settlements=load("settlements"),
            ad_spend=load("ad_spend"), sku_costs=skus, config=WorkspaceConfig(as_of_date=date(2026, 12, 31)),
        )
        sku_csv = list(csv.DictReader(io.StringIO(export_sku_profitability_csv(out))))
        claims_csv = list(csv.DictReader(io.StringIO(export_reconciliation_claim_pack_csv(out))))
        self.assertEqual(round(sum(float(x["net_sales"]) for x in sku_csv), 2), out.summary["net_sales"])
        self.assertGreater(len(claims_csv), 0)
