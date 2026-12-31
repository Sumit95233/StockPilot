from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def _load(rel: str, name: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class TestBackgroundWorkers(unittest.TestCase):
    def test_alert_evaluator_and_weekly_digest(self) -> None:
        sample_json = ROOT / "templates" / "sample-data" / "expected_metrics.json"
        alerts_mod = _load("services/workers/alerts/evaluate_alerts.py", "evaluate_alerts")
        digest_mod = _load("services/workers/reports/weekly_digest.py", "weekly_digest")
        refresh_mod = _load("services/workers/scheduled-refresh/run_refresh.py", "run_refresh")

        digest = alerts_mod.build_alert_digest(sample_json, max_items=5)
        self.assertGreater(digest["total_exceptions"], 0)
        self.assertEqual(len(digest["top_alerts"]), 5)

        text = digest_mod.render_weekly_digest(sample_json)
        self.assertIn("StockPilot Weekly Profitability Digest", text)
        self.assertIn("KC-SCARF-LIN", text)

        log = refresh_mod.build_job_log("completed", "ok")
        self.assertEqual(log["job_type"], "daily_refresh")
        self.assertEqual(log["status"], "completed")
