"""Builds a plain-text / JSON weekly profitability digest from Analytics Zone output."""
from __future__ import annotations

import json
import sys
from pathlib import Path


def render_weekly_digest(analytics_json: Path) -> str:
    data = json.loads(analytics_json.read_text(encoding="utf-8"))
    s = data["summary"]
    top = data.get("leakage_exceptions", [])[:3]
    lines = [
        f"StockPilot Weekly Profitability Digest ({data['period_start']} to {data['period_end']})",
        "-" * 72,
        f"Orders: {s['total_orders']} | Gross: ₹{s['gross_sales']:,.2f} | Net: ₹{s['net_sales']:,.2f}",
        f"CM1: ₹{s['cm1']:,.2f} ({s['cm1_pct']}%) | CM2: ₹{s['cm2']:,.2f} ({s['cm2_pct']}%) | CM3: ₹{s['cm3']:,.2f} ({s['cm3_pct']}%)",
        f"RTO/COD Impact: ₹{s['rto_cod_impact']:,.2f} ({s['rto_rate_pct']}%) | Fee Variance: ₹{s['fee_variance']:,.2f}",
        "",
        "Top 3 Priority Actions:",
    ]
    for i, ex in enumerate(top, 1):
        lines.append(f"  {i}. [{ex['severity'].upper()}] {ex['what_happened']} -> {ex['recommended_action']}")
    return "\n".join(lines)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python weekly_digest.py <analytics_output.json>")
    print(render_weekly_digest(Path(sys.argv[1])))
