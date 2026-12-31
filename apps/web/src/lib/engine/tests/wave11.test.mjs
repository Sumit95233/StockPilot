import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("Wave 11: @vercel/functions metric wrapper exists and core routes emit low-cardinality metrics", () => {
  const helper = fs.readFileSync(path.join(repoRoot, "apps/web/src/lib/metrics.ts"), "utf8");
  assert.ok(helper.includes("@vercel/functions") && helper.includes("recordMetric"));
  for (const rel of ["auth/register", "auth/session", "uploads", "insights/ask", "reports/export", "internal/jobs/refresh"]) {
    const src = fs.readFileSync(path.join(repoRoot, `apps/web/src/app/api/${rel}/route.ts`), "utf8");
    assert.ok(src.includes("recordMetric("), `API route missing metric instrumentation: ${rel}`);
  }
});

test("Wave 11: PWA manifest, dynamic OpenGraph card, and robots sitemap exist", () => {
  assert.ok(fs.existsSync(path.join(repoRoot, "apps/web/src/app/manifest.ts")));
  assert.ok(fs.existsSync(path.join(repoRoot, "apps/web/src/app/opengraph-image.tsx")));
  const robots = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/robots.ts"), "utf8");
  assert.ok(robots.includes("sitemap:") && robots.includes("/sitemap.xml"));
});

test("Wave 11: prefers-reduced-motion, safe-area inset, and dynamic Recharts lazy-loading enabled", () => {
  const css = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/globals.css"), "utf8");
  assert.ok(css.includes("prefers-reduced-motion"));
  const shell = fs.readFileSync(path.join(repoRoot, "apps/web/src/components/layout/AppShell.tsx"), "utf8");
  assert.ok(shell.includes("safe-area-inset-bottom") && shell.includes("AbortController"));
  const ov = fs.readFileSync(path.join(repoRoot, "apps/web/src/app/(dashboard)/overview/page.tsx"), "utf8");
  assert.ok(ov.includes('import dynamic from "next/dynamic"') && ov.includes("ssr: false"));
});
