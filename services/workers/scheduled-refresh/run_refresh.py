"""Scheduled daily refresh worker (invokes StockPilot data engine idempotently)."""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "services" / "data-engine"))

from stockpilot_engine.cli import main as run_cli  # noqa: E402


def build_job_log(status: str, message: str) -> dict[str, str]:
    return {"job_type": "daily_refresh", "status": status, "timestamp": datetime.now(timezone.utc).isoformat(), "message": message}


if __name__ == "__main__":
    print(json.dumps(build_job_log("ready", "Pass CLI args to run_refresh or invoke stockpilot_engine.cli directly.")))
    if len(sys.argv) > 1:
        run_cli()
