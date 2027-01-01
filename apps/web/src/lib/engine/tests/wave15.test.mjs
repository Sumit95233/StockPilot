import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 15: AppShell distills sidebar, listens for DATA_CHANGED_EVENT, and avoids per-route meta waterfalls", () => {
  const shell = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/AppShell.tsx"), "utf8");
  assert.ok(shell.includes("DATA_CHANGED_EVENT"), "AppShell must listen for DATA_CHANGED_EVENT");
  assert.ok(shell.includes("}, []);"), "AppShell metadata effect must run once on mount, not per pathname");
  assert.ok(!shell.includes("fixed bottom-5 right-5"), "Redundant floating Help pill should be removed");
  assert.ok(shell.includes('aria-label="Open Help & Glossary"'), "Sidebar footer Help link keeps accessible label");
});

test("Wave 15: Primitives use skeleton LoadingState and clean KpiCard without top stripes", () => {
  const prim = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/ui/primitives.tsx"), "utf8");
  assert.ok(prim.includes('role="status"') && prim.includes("animate-pulse"), "LoadingState must use accessible skeleton shimmer");
  assert.ok(!prim.includes("border-t-2"), "KpiCard should not use one-sided colored top stripe");
  const css = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/globals.css"), "utf8");
  assert.ok(css.includes("::selection") && css.includes("caret-color"), "globals.css themes selection and caret");
});

test("Wave 15: Overview Simple View hides dense KPI/chart grids and reuses resolveLeakageAction", () => {
  const ov = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/overview/page.tsx"), "utf8");
  assert.ok(ov.includes("resolveLeakageAction"));
  assert.ok(ov.includes("Show Full Analytics (8 KPIs & 3 Charts)"));
  assert.ok(ov.includes("emitDataChanged()"));
  const leak = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/leakage/page.tsx"), "utf8");
  assert.ok(leak.includes("resolveLeakageAction") && leak.includes("emitDataChanged()"));
});

test("Wave 15: Profitability single-pass counts, Reconciliation tab counts, and live event emitters wired", () => {
  const prof = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/profitability/page.tsx"), "utf8");
  assert.ok(prof.includes("const counts = useMemo") && !prof.includes('data.sku_profitability.filter((x) =>'));
  const recon = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/reconciliation/page.tsx"), "utf8");
  assert.ok(recon.includes("tabCounts[t.key]"));
  const up = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/uploads/page.tsx"), "utf8");
  const st = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/settings/page.tsx"), "utf8");
  assert.ok(up.includes("emitDataChanged()") && st.includes("emitDataChanged()"));
});
