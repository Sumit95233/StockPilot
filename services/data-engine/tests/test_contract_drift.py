from __future__ import annotations

import csv
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


class TestContractDrift(unittest.TestCase):
    def test_postgres_contract_tables_exist_in_migration(self) -> None:
        sql = (ROOT / "database/migrations/0001_init_zones.sql").read_text(encoding="utf-8")
        ts_contract = (ROOT / "apps/web/src/lib/db/postgres-contract.ts").read_text(encoding="utf-8")
        tables = set(re.findall(r'"((?:core|raw|cleaned|analytics|ops)\.[a-z_]+)"', ts_contract))
        self.assertGreaterEqual(len(tables), 15)
        for tbl in sorted(tables):
            self.assertIn(f"CREATE TABLE IF NOT EXISTS {tbl}", sql, f"Missing table in SQL migration: {tbl}")

    def test_all_api_routes_documented_in_openapi(self) -> None:
        openapi = (ROOT / "docs/api/openapi.yaml").read_text(encoding="utf-8")
        api_root = ROOT / "apps/web/src/app/api"
        route_files = sorted(api_root.rglob("route.ts"))
        self.assertGreaterEqual(len(route_files), 15)
        for rf in route_files:
            rel = rf.parent.relative_to(api_root).as_posix()
            # Convert Next.js [id] segment to OpenAPI {id}
            api_path = "/api/" + re.sub(r"\[([^\]]+)\]", r"{\1}", rel)
            self.assertIn(f"{api_path}:", openapi, f"Undocumented API route in OpenAPI spec: {api_path}")

    def test_csv_templates_match_public_copies(self) -> None:
        for csv_path in sorted((ROOT / "templates/csv").glob("*.csv")):
            pub_path = ROOT / "apps/web/public/templates" / csv_path.name
            self.assertTrue(pub_path.is_file(), f"Missing public copy: {pub_path}")
            with csv_path.open(encoding="utf-8") as f1, pub_path.open(encoding="utf-8") as f2:
                self.assertEqual(next(csv.reader(f1)), next(csv.reader(f2)), f"Header drift: {csv_path.name}")
