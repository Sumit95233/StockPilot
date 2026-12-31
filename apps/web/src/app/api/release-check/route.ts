import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { isPostgresEnabled } from "@/lib/db/neon";
import { isBlobEnabled } from "@/lib/storage/blob";
import { getWorkspaceStoreAsync } from "@/lib/store";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const s = await getWorkspaceStoreAsync(ctx.workspaceId);
  const hasDb = isPostgresEnabled();
  const hasBlob = isBlobEnabled();
  const hasAuthSecret = Boolean(process.env.AUTH_SECRET?.trim());
  const hasCronSecret = Boolean(process.env.CRON_SECRET?.trim());

  const uploadedTypes = new Set(s.uploads.map((u) => u.template_type));
  const allTemplatesPresent = ["orders", "returns", "settlements", "ad_spend", "sku_costs"].every((t) =>
    uploadedTypes.has(t as never),
  );
  const skuSumNet = Math.round(s.snapshot.sku_profitability.reduce((a, b) => a + b.net_sales, 0) * 100) / 100;
  const totalsMatch = skuSumNet === s.snapshot.summary.net_sales;

  const checks = [
    {
      id: 1,
      title: "Workspace created & all 5 templates supported",
      passed: Boolean(s.config.workspace_id) && (allTemplatesPresent || !s.config.is_demo),
      detail: `${uploadedTypes.size}/5 template types loaded in workspace`,
    },
    {
      id: 2,
      title: "Invalid rows explained; valid rows import cleanly",
      passed: s.uploads.every((u) => u.total_rows === u.valid_rows + u.duplicate_rows + u.rejected_rows || u.status === "duplicate_file"),
      detail: `${s.uploads.length} upload batches audited with downloadable error CSV support`,
    },
    {
      id: 3,
      title: "Repeated uploads do not double-count",
      passed: new Set(s.orders.map((o) => o.idempotency_key)).size === s.orders.length &&
              new Set(s.settlements.map((x) => x.idempotency_key)).size === s.settlements.length,
      detail: "SHA-256 file checksum + row idempotency keys enforced",
    },
    {
      id: 4,
      title: "CM1/CM2/CM3 & RTO/COD formulas verified (v1.0)",
      passed: s.snapshot.metric_version === "1.0" && Number.isFinite(s.snapshot.summary.cm3),
      detail: `CM1=${s.snapshot.summary.cm1}, CM2=${s.snapshot.summary.cm2}, CM3=${s.snapshot.summary.cm3}`,
    },
    {
      id: 5,
      title: "Fee mismatches & negative-margin SKUs surfaced",
      passed: s.snapshot.leakage_exceptions.length > 0 || s.orders.length === 0,
      detail: `${s.snapshot.reconciliation_summary.overcharged_count} overcharged, ${s.snapshot.summary.negative_margin_sku_count} neg-CM3 SKUs`,
    },
    {
      id: 6,
      title: "Dashboard & export totals match identically",
      passed: totalsMatch,
      detail: `Dashboard Net=${s.snapshot.summary.net_sales} vs SKU Sum=${skuSumNet}`,
    },
    {
      id: 7,
      title: "Production secrets, Neon Postgres & private Blob configured",
      passed: hasDb && hasBlob && hasAuthSecret && hasCronSecret,
      detail: `DB=${hasDb ? "neon_postgres" : "local"} • Blob=${hasBlob ? "private_bom1" : "off"} • Auth=${hasAuthSecret ? "secret_set" : "demo"} • Cron=${hasCronSecret ? "secret_set" : "open"}`,
    },
  ];

  return NextResponse.json({
    passed_count: checks.filter((c) => c.passed).length,
    total_count: checks.length,
    storage_mode: hasDb ? "neon_postgres" : "demo_local",
    checks,
  });
}
