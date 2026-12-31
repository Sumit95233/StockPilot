import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { hasPermission } from "../rbac-helper.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../../../..");

test("RBAC matrix enforces viewer vs analyst vs owner", () => {
  assert.equal(hasPermission("owner", "delete_workspace_data"), true);
  assert.equal(hasPermission("analyst", "upload_files"), true);
  assert.equal(hasPermission("analyst", "delete_workspace_data"), false);
  assert.equal(hasPermission("viewer", "upload_files"), false);
  assert.equal(hasPermission("viewer", "view_dashboard"), true);
});

test("Golden expected_metrics.json integrity & CM waterfall arithmetic", () => {
  const data = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "templates/sample-data/expected_metrics.json"), "utf8"),
  );
  const s = data.summary;
  assert.equal(s.total_orders, 56);
  assert.equal(Math.round((s.gross_sales - s.discounts - s.cancellations - s.refunds) * 100), Math.round(s.net_sales * 100));
  assert.equal(Math.round((s.net_sales - s.cogs) * 100), Math.round(s.cm1 * 100));
  assert.equal(Math.round((s.cm1 - s.variable_fees) * 100), Math.round(s.cm2 * 100));
  assert.equal(Math.round((s.cm2 - s.ad_spend) * 100), Math.round(s.cm3 * 100));
});

test("Public templates mirror canonical templates/csv headers", () => {
  for (const name of ["orders", "returns", "settlements", "ad_spend", "sku_costs"]) {
    const a = fs.readFileSync(path.join(repoRoot, `templates/csv/${name}_template.csv`), "utf8").trim();
    const b = fs.readFileSync(path.join(repoRoot, `apps/web/public/templates/${name}_template.csv`), "utf8").trim();
    assert.equal(a, b, `Header mismatch for ${name}_template.csv`);
  }
});

test("All channel mapping specs are valid JSON with required orders keys", () => {
  for (const plat of ["amazon", "flipkart", "myntra", "shopify", "excel-billing"]) {
    const spec = JSON.parse(
      fs.readFileSync(path.join(repoRoot, `templates/column-mappings/${plat}.mapping.json`), "utf8"),
    );
    const targets = Object.values(spec.templates.orders);
    assert.ok(targets.includes("order_id"), `${plat} missing order_id`);
    assert.ok(targets.includes("sku"), `${plat} missing sku`);
    assert.ok(targets.includes("gross_sales"), `${plat} missing gross_sales`);
  }
});
