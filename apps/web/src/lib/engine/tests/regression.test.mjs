import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Regression: profitability API route returns reconciliation_summary for Simulator", () => {
  const route = fs.readFileSync(
    path.join(repoRoot, "apps/web/src/app/api/analytics/profitability/route.ts"),
    "utf8",
  );
  assert.ok(route.includes("reconciliation_summary"), "profitability API must return reconciliation_summary");
});

test("OpenAPI spec enumerates core StockPilot routes", () => {
  const spec = fs.readFileSync(path.join(repoRoot, "docs/api/openapi.yaml"), "utf8");
  for (const endpoint of ["/api/analytics/overview", "/api/analytics/rto-risk", "/api/insights/ask", "/api/release-check", "/api/auth/session"]) {
    assert.ok(spec.includes(endpoint), `OpenAPI spec missing ${endpoint}`);
  }
});

test("Docker Compose mounts both SQL migrations and demo seed", () => {
  const compose = fs.readFileSync(path.join(repoRoot, "docker-compose.yml"), "utf8");
  assert.ok(compose.includes("0001_init_zones.sql"));
  assert.ok(compose.includes("0002_rls_and_indexes.sql"));
  assert.ok(compose.includes("001_demo_workspace.sql"));
});
