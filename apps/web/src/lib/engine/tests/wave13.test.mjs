import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 13: All 5 Recharts dashboard pages lazy-load charts with dynamic() and AbortController", () => {
  for (const page of ["overview", "profitability", "sales", "reconciliation", "simulator"]) {
    const src = fs.readFileSync(path.join(repoRoot, `apps/web/src/app/(dashboard)/${page}/page.tsx`), "utf8");
    assert.ok(src.includes('import dynamic from "next/dynamic"'), `${page} missing next/dynamic`);
    assert.ok(src.includes("AbortController"), `${page} missing AbortController`);
    assert.ok(src.includes("ErrorState"), `${page} missing ErrorState retry fallback`);
  }
});

test("Wave 13: Reconciliation API returns period_end and FilterBar receives dynamic anchorDate", () => {
  const api = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/api/reconciliation/route.ts"), "utf8");
  assert.ok(api.includes("period_end: snapshot.period_end"));
  for (const page of ["overview", "profitability", "sales", "reconciliation", "reports"]) {
    const src = fs.readFileSync(path.join(repoRoot, `apps/web/src/app/(dashboard)/${page}/page.tsx`), "utf8");
    assert.ok(src.includes("anchorDate="), `${page} FilterBar missing dynamic anchorDate`);
  }
});

test("Wave 13: WhatsApp CTAs and Profitability pills meet WCAG AA contrast", () => {
  const prof = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/profitability/page.tsx"), "utf8");
  assert.ok(prof.includes("bg-emerald-700") && prof.includes("bg-red-700") && prof.includes("bg-amber-800"));
  const sim = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/simulator/page.tsx"), "utf8");
  assert.ok(sim.includes("bg-emerald-700") && sim.includes('aria-label="Remaining ad spend change percent"'));
  const ins = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/insights/page.tsx"), "utf8");
  assert.ok(ins.includes("bg-emerald-700") && ins.includes('aria-label="Ask StockPilot a business question"'));
});
