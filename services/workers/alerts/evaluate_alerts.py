"""Evaluates Analytics Zone leakage exceptions and produces alert dispatch payloads."""
from __future__ import annotations

import json
import sys
from pathlib import Path


def build_alert_digest(analytics_json: Path, max_items: int = 10) -> dict:
    data = json.loads(analytics_json.read_text(encoding="utf-8"))
    exceptions = data.get("leakage_exceptions", [])
    return {
        "total_exceptions": len(exceptions),
        "critical_count": sum(1 for e in exceptions if e["severity"] == "critical"),
        "high_count": sum(1 for e in exceptions if e["severity"] == "high"),
        "top_alerts": exceptions[:max_items],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python evaluate_alerts.py <analytics_output.json>")
    print(json.dumps(build_alert_digest(Path(sys.argv[1])), indent=2))
