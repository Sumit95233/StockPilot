import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 8: CA printable report includes Health Score, Recon Audit, and SKU Economics", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/reports/print/page.tsx"), "utf8");
  assert.ok(src.includes("computeBusinessHealthScore"));
  assert.ok(src.includes("Reconciliation &amp; Cash-Flow Audit"));
  assert.ok(src.includes("SKU Unit Economics"));
});

test("Wave 8: Leakage Explorer exposes search, open-only toggle, and deep-link CTAs", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/leakage/page.tsx"), "utf8");
  const resolver = fs.readFileSync(path.join(repoRoot, "apps/web/src/lib/alerts-ui.ts"), "utf8");
  assert.ok(src.includes("resolveLeakageAction") && resolver.includes("Raise Claim Ticket"));
  assert.ok(src.includes("Show Open Only"));
  assert.ok(src.includes("Search SKU / reason..."));
});

test("Wave 8: Welcome showcase links all 5 areas and highlights Neon/Blob/scrypt trust pillars", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/welcome/page.tsx"), "utf8");
  for (const href of ["/sales", "/profitability", "/inventory", "/reconciliation", "/insights"]) {
    assert.ok(src.includes(href), `welcome page missing link to ${href}`);
  }
  assert.ok(src.includes("Neon PostgreSQL"));
  assert.ok(src.includes("scrypt"));
});

test("Wave 8: Sales page opens SkuDetailDrawer and exposes channel CSV export", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/sales/page.tsx"), "utf8");
  assert.ok(src.includes("SkuDetailDrawer"));
  assert.ok(src.includes("type=channel"));
});
