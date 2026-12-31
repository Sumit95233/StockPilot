"""Benchmark StockPilot Python data engine throughput on 5,000 synthetic Indian D2C orders."""
from __future__ import annotations

import sys
import time
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "services" / "data-engine"))

from stockpilot_engine.models import AdSpendRecord, OrderLine, SettlementRecord, SkuCost, WorkspaceConfig  # noqa: E402
from stockpilot_engine.profitability import run_pipeline  # noqa: E402


def main(count: int = 5000) -> None:
    base = date(2026, 1, 1)
    channels = ("amazon", "flipkart", "myntra", "shopify")
    skus = [SkuCost(f"SKU-{i}", f"Product {i}", "Apparel", Decimal("300"), Decimal("20"), Decimal("5"), "6204", base) for i in range(25)]
    orders, settlements = [], []
    for i in range(count):
        ch = channels[i % 4]
        dt = base + timedelta(days=i % 330)
        oid = f"BM-{i}"
        sku = f"SKU-{i % 25}"
        orders.append(OrderLine(oid, f"{oid}-1", dt, ch, sku, sku, 1, "cod" if i % 3 == 0 else "prepaid", Decimal("999.00"), Decimal("0.00"), Decimal("49.95"), Decimal("0.00"), "delivered"))
        settlements.append(SettlementRecord(f"S-{i}", dt + timedelta(days=7), ch, oid, f"{oid}-1", Decimal("999.00"), Decimal("140.00"), Decimal("25.00"), Decimal("10.00"), Decimal("22.00"), Decimal("68.00"), Decimal("0.00"), Decimal("9.99"), Decimal("265.00"), Decimal("724.01")))
    ads = [AdSpendRecord(base + timedelta(days=i * 10), channels[i % 4], "amazon_ads", "Scale", f"SKU-{i % 25}", Decimal("1500"), Decimal("8000"), 8, 6) for i in range(30)]

    t0 = time.perf_counter()
    out = run_pipeline(orders=orders, returns=[], settlements=settlements, ad_spend=ads, sku_costs=skus, config=WorkspaceConfig(as_of_date=date(2026, 12, 31)))
    elapsed = time.perf_counter() - t0

    sku_net_sum = round(sum(s["net_sales"] for s in out.sku_profitability), 2)
    assert sku_net_sum == out.summary["net_sales"], f"Drift: {sku_net_sum} vs {out.summary['net_sales']}"
    print(f"Benchmark OK | {count} orders processed in {elapsed:.3f}s | Net=₹{out.summary['net_sales']:,.2f} | CM3=₹{out.summary['cm3']:,.2f} | Zero drift!")


if __name__ == "__main__":
    main()
