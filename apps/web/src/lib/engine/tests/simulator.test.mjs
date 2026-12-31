import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("What-If profit recovery scenario strictly improves negative CM3", () => {
  const snap = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "templates/sample-data/expected_metrics.json"), "utf8"),
  );
  const s = snap.summary;
  const pausedSpend = snap.sku_profitability
    .filter((x) => x.cm3 !== null && x.cm3 < 0 && x.ad_spend > 0)
    .reduce((a, b) => a + b.ad_spend, 0);
  const feeRecovery = snap.reconciliation_summary.total_overcharge_inr;
  const simulated = Math.round((s.cm3 + pausedSpend + feeRecovery) * 100) / 100;
  assert.ok(simulated > s.cm3, `Expected ${simulated} > ${s.cm3}`);
  assert.ok(simulated > 0, `Pausing bleeding SKUs + fee recovery should flip CM3 positive, got ${simulated}`);
});
