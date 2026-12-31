import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 10: Upload Center column cheat-sheet matches canonical templates/csv headers verbatim", () => {
  const uploadsSrc = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/uploads/page.tsx"), "utf8");
  for (const name of ["orders", "returns", "settlements", "ad_spend", "sku_costs"]) {
    const header = fs.readFileSync(path.join(repoRoot, `templates/csv/${name}_template.csv`), "utf8").split(/\r?\n/)[0].trim();
    assert.ok(uploadsSrc.includes(`${name}: "${header}"`), `Cheat-sheet header drift for ${name}`);
  }
});

test("Wave 10: QuickTourModal exists and is wired into /overview and /help", () => {
  const tour = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/onboarding/QuickTourModal.tsx"), "utf8");
  assert.ok(tour.includes('role="dialog"') && tour.includes("Let's Start!"));
  const ov = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/overview/page.tsx"), "utf8");
  const help = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/help/page.tsx"), "utf8");
  assert.ok(ov.includes("QuickTourModal") && ov.includes("Simple View"));
  assert.ok(help.includes("QuickTourModal") && help.includes("Take 30s Tour"));
});

test("Wave 10: Profitability page exposes friendly Profit / Loss / Add Cost pill tabs", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/profitability/page.tsx"), "utf8");
  assert.ok(src.includes('k: "profit"') && src.includes('k: "loss"') && src.includes('k: "missing"'));
});

test("Wave 10: SkuDetailDrawer displays traffic-light profit/loss/missing verdict", () => {
  const src = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/tables/SkuDetailDrawer.tsx"), "utf8");
  assert.ok(src.includes("Missing Product Cost"));
  assert.ok(src.includes("Losing Money — Pause Ads or Raise Price"));
  assert.ok(src.includes("Profitable — Healthy Winner"));
});

test("Wave 10: Floating Help button & FilterBar active chip exist", () => {
  const shell = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/AppShell.tsx"), "utf8");
  assert.ok(shell.includes('aria-label="Open Help & Glossary"'));
  const fb = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/filters/FilterBar.tsx"), "utf8");
  assert.ok(fb.includes("Showing:"));
});
