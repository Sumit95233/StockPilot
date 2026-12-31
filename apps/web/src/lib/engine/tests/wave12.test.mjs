import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 12: /uploads and /settings bind explicit htmlFor/id labels on all form controls", () => {
  const up = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/uploads/page.tsx"), "utf8");
  for (const id of ["upload-template-type", "upload-source-format", "upload-file-input"]) {
    assert.ok(up.includes(`id="${id}"`), `Missing id on /uploads: ${id}`);
  }
  const st = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/settings/page.tsx"), "utf8");
  for (const id of ["setting-ws-name", "setting-tax-basis", "setting-sla-days", "setting-fee-tol-inr", "setting-fee-tol-pct", "setting-rto-pct", "setting-refund-pct"]) {
    assert.ok(st.includes(`id="${id}"`) && st.includes(`htmlFor="${id}"`), `Missing htmlFor/id on /settings: ${id}`);
  }
});

test("Wave 12: dark sidebar labels use WCAG AA slate-400 on slate-950", () => {
  const shell = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/AppShell.tsx"), "utf8");
  assert.ok(!shell.includes("tracking-widest text-slate-500"));
  assert.ok(!shell.includes("leading-relaxed text-slate-500"));
});
