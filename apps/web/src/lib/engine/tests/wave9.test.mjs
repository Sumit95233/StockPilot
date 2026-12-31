import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 9: Glossary contains plain-language EN + Hinglish + ₹ examples for core terms", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/lib/glossary.ts"), "utf8");
  for (const key of ["gross_sales", "net_sales", "cogs", "cm1", "cm2", "cm3", "rto", "fee_variance", "pending_sla", "tcs_tds", "roas", "cac", "days_of_cover", "rop", "health_score"]) {
    assert.ok(src.includes(`key: "${key}"`), `Missing glossary entry: ${key}`);
  }
  assert.ok(src.includes("shortHi:") && src.includes("exampleHi:"), "Glossary must provide Hinglish explanations & examples");
});

test("Wave 9: LanguageProvider wraps AppShell and supports EN / Hinglish toggle", () => {
  const layout = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/layout.tsx"), "utf8");
  assert.ok(layout.includes("LanguageProvider"));
  const shell = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/AppShell.tsx"), "utf8");
  assert.ok(shell.includes("toggleMode"));
  assert.ok(shell.includes("Mobile quick navigation"));
  assert.ok(shell.includes("Skip to main content"));
});

test("Wave 9: Help Hub (/help) page exists and links into Quick Start & Glossary", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/help/page.tsx"), "utf8");
  assert.ok(src.includes("GLOSSARY_LIST"));
  assert.ok(src.includes("4-Step Quick Start Guide"));
});

test("Wave 9: FilterBar provides 1-click date presets and KpiCard keeps HelpTip unclipped", () => {
  const fb = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/filters/FilterBar.tsx"), "utf8");
  assert.ok(fb.includes("Last 7d") && fb.includes("Last 30d"));
  const prim = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/ui/primitives.tsx"), "utf8");
  assert.ok(prim.includes("helpKey") && prim.includes("<HelpTip"));
  assert.ok(!prim.includes("overflow-hidden rounded-xl border border-slate-200 border-t-2"), "KpiCard must not clip HelpTip popovers");
});

test("Wave 9: CommandPalette indexes /help and Hinglish search keywords", () => {
  const cp = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/CommandPalette.tsx"), "utf8");
  assert.ok(cp.includes('href: "/help"'));
  assert.ok(cp.includes("munafa") && cp.includes("nuksan"));
});
