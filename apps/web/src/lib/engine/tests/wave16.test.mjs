import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 16: Recharts upgraded to v3 with safe tooltip value coercion", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "apps/web/package.json"), "utf8"));
  assert.ok(pkg.dependencies.recharts.startsWith("^3."), `Expected Recharts v3, got ${pkg.dependencies.recharts}`);
  for (const rel of [
    "apps/web/src/components/charts/AnalyticsCharts.tsx",
    "apps/web/src/components/charts/BreakdownCharts.tsx",
  ]) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    assert.ok(src.includes("toNum("), `${rel} missing safe tooltip number coercion`);
  }
});

test("Wave 16: /uploads exposes removable file chip and typed feedback tones", () => {
  const up = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/uploads/page.tsx"), "utf8");
  assert.ok(up.includes('aria-label="Remove selected file"'));
  assert.ok(up.includes('tone: "err"') && up.includes('tone: "warn"') && up.includes('tone: "ok"'));
});

test("Wave 16: /login emits live workspace sync event on auth transitions", () => {
  const login = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/login/page.tsx"), "utf8");
  assert.ok(login.includes("emitDataChanged()"));
  assert.ok(login.includes('name="email"') && login.includes('name="signup_email"'));
});
