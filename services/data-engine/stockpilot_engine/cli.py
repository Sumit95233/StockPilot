from __future__ import annotations

import argparse
import json
from dataclasses import asdict
from datetime import date
from pathlib import Path

from .exporters import export_reconciliation_claim_pack_csv, export_sku_profitability_csv
from .ingestion import read_file_records
from .models import WorkspaceConfig
from .profitability import run_pipeline
from .validation import validate_and_clean


def main() -> None:
    parser = argparse.ArgumentParser(description="StockPilot v1.0 Data Processing Engine")
    for flag in ("--orders", "--returns", "--settlements", "--ad-spend", "--sku-costs", "--out"):
        parser.add_argument(flag, type=Path, required=True)
    parser.add_argument("--as-of", type=str, default="2026-12-31")
    args = parser.parse_args()

    cfg = WorkspaceConfig(as_of_date=date.fromisoformat(args.as_of))
    args.out.mkdir(parents=True, exist_ok=True)

    ck, h, r = read_file_records(args.sku_costs)
    _, sku_recs = validate_and_clean(template_type="sku_costs", headers=h, rows=r, upload_id="cli-sku", filename=args.sku_costs.name, sha256_checksum=ck, max_date=cfg.as_of_date)
    known = {s.sku for s in sku_recs}

    def load(t: str, p: Path, uid: str):
        c, hdr, rows = read_file_records(p)
        return validate_and_clean(template_type=t, headers=hdr, rows=rows, upload_id=uid, filename=p.name, sha256_checksum=c, known_skus=known if t == "orders" else None, max_date=cfg.as_of_date)[1]

    output = run_pipeline(
        orders=load("orders", args.orders, "cli-ord"),
        returns=load("returns", args.returns, "cli-ret"),
        settlements=load("settlements", args.settlements, "cli-set"),
        ad_spend=load("ad_spend", args.ad_spend, "cli-ad"),
        sku_costs=sku_recs, config=cfg,
    )
    (args.out / "analytics_output.json").write_text(json.dumps(asdict(output), indent=2), encoding="utf-8")
    (args.out / "sku_profitability.csv").write_text(export_sku_profitability_csv(output), encoding="utf-8")
    (args.out / "reconciliation_claims.csv").write_text(export_reconciliation_claim_pack_csv(output), encoding="utf-8")
    print(f"OK | Orders={output.summary['total_orders']} Net={output.summary['net_sales']:.2f} CM3={output.summary['cm3']:.2f}")


if __name__ == "__main__":
    main()
