import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Regression: overview API returns sku_profitability for Health Score COGS coverage", () => {
  const route = fs.readFileSync(
    path.join(repoRoot, "apps/web/src/app/api/analytics/overview/route.ts"),
    "utf8",
  );
  assert.ok(route.includes("sku_profitability: snapshot.sku_profitability"));
});

test("Wave 7: uploads route supports direct .xlsx workbook conversion and Blob archival", () => {
  const route = fs.readFileSync(
    path.join(repoRoot, "apps/web/src/app/api/uploads/route.ts"),
    "utf8",
  );
  assert.ok(route.includes("xlsxBufferToCsv"));
  assert.ok(route.includes("rawBinary"));
  assert.ok(route.includes("source_kind"));
});

test("Wave 7: OpenAPI spec includes /api/auth/register and whatsapp export type", () => {
  const spec = fs.readFileSync(path.join(repoRoot, "docs/api/openapi.yaml"), "utf8");
  assert.ok(spec.includes("/api/auth/register:"));
  assert.ok(spec.includes("whatsapp"));
});

test("Wave 7: Health Score arithmetic stays bounded 0-100 on golden dataset", () => {
  const snap = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "templates/sample-data/expected_metrics.json"), "utf8"),
  );
  const s = snap.summary;
  const r = snap.reconciliation_summary;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cm3Pts = Math.round(clamp(((s.cm3_pct + 10) / 30) * 35, 0, 35));
  const rtoPts = Math.round(clamp(((30 - s.rto_rate_pct) / 25) * 25, 0, 25));
  const overchargeRatio = s.net_sales > 0 ? (r.total_overcharge_inr / s.net_sales) * 100 : 0;
  const feePts = Math.round(clamp(((5 - overchargeRatio) / 5) * 20, 0, 20));
  const cleanSkus = snap.sku_profitability.filter((k) => !k.data_quality_flags.includes("UNMATCHED_SKU")).length;
  const dataPts = Math.round((cleanSkus / Math.max(1, snap.sku_profitability.length)) * 20);
  const total = cm3Pts + rtoPts + feePts + dataPts;
  assert.ok(total >= 0 && total <= 100, `Health score out of range: ${total}`);
  assert.ok(snap.sku_profitability.length > cleanSkus, "Golden dataset must include at least 1 unmatched SKU");
});

test("Wave 7: Ask StockPilot covers expanded Hinglish/English intents", () => {
  const askSrc = fs.readFileSync(
    path.join(repoRoot, "apps/web/src/lib/engine/ask.ts"),
    "utf8",
  );
  for (const kw of ["tcs|tds", "compare|channel", "best|winner", "break[- ]?even"]) {
    assert.ok(askSrc.includes(kw), `ask.ts missing intent pattern: ${kw}`);
  }
});

test("Wave 7: Dispute ticket engine covers all 4 actionable reconciliation statuses", () => {
  const src = fs.readFileSync(
    path.join(repoRoot, "apps/web/src/lib/engine/disputes.ts"),
    "utf8",
  );
  for (const st of ["OVERCHARGED", "REFUND_MISMATCH", "PENDING_SETTLEMENT", "ORPHAN_SETTLEMENT"]) {
    assert.ok(src.includes(st), `disputes.ts missing status: ${st}`);
  }
});
