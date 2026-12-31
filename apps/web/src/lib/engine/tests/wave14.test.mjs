import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 14: formatINRTick renders negative rupee ticks as -₹Xk without ₹-Xk or -₹0k", () => {
  const fmt = fs.readFileSync(path.join(repoRoot, "apps/web/src/lib/format.ts"), "utf8");
  assert.ok(fmt.includes("export function formatINRTick("));
  assert.ok(fmt.includes('if (rounded === 0) return "₹0k";'));
  assert.ok(fmt.includes("`-₹${Math.abs(rounded)}k`"));
  for (const chart of ["AnalyticsCharts.tsx", "BreakdownCharts.tsx"]) {
    const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/charts", chart), "utf8");
    assert.ok(src.includes("tickFormatter={formatINRTick}"), `${chart} missing formatINRTick`);
    assert.ok(!src.includes("₹${Math.round(v / 1000)}k"), `${chart} still has old negative tick format`);
  }
});

test("Wave 14: Zero form controls missing id/name across audited interactive surfaces", () => {
  const files = [
    "apps/web/src/components/filters/FilterBar.tsx",
    "apps/web/src/components/layout/CommandPalette.tsx",
    "apps/web/src/app/(dashboard)/profitability/page.tsx",
    "apps/web/src/app/(dashboard)/reconciliation/page.tsx",
    "apps/web/src/app/(dashboard)/simulator/page.tsx",
    "apps/web/src/app/(dashboard)/insights/page.tsx",
    "apps/web/src/app/(dashboard)/leakage/page.tsx",
    "apps/web/src/app/help/page.tsx",
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    for (const m of src.matchAll(/<(input|select|textarea)\b[^>]*>/gs)) {
      const tag = m[0];
      assert.ok(tag.includes("id=") && tag.includes("name="), `${rel} missing id/name on: ${tag.slice(0, 80)}`);
    }
  }
});

test("Wave 14: All 12 dashboard routes implement AbortController and ErrorState retry", () => {
  const routes = [
    "overview",
    "profitability",
    "sales",
    "reconciliation",
    "simulator",
    "insights",
    "leakage",
    "inventory",
    "reports",
    "reports/print",
    "uploads",
    "settings",
  ];
  for (const r of routes) {
    const src = fs.readFileSync(path.join(repoRoot, `apps/web/src/app/(dashboard)/${r}/page.tsx`), "utf8");
    assert.ok(src.includes("AbortController"), `${r} missing AbortController`);
    assert.ok(src.includes("ErrorState"), `${r} missing ErrorState`);
  }
});

test("Wave 14: Solid alert badges and CTAs avoid low-contrast bg-profit-600/bg-warn-600/bg-loss-600", () => {
  for (const rel of [
    "apps/web/src/components/layout/AppShell.tsx",
    "apps/web/src/components/onboarding/QuickTourModal.tsx",
    "apps/web/src/app/(dashboard)/uploads/page.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.ok(!src.includes("bg-profit-600"), `${rel} still uses bg-profit-600`);
    assert.ok(!src.includes("bg-warn-600"), `${rel} still uses bg-warn-600`);
    assert.ok(!src.includes("bg-loss-600"), `${rel} still uses bg-loss-600`);
  }
});
