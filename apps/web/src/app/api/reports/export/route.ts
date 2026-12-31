import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { formatWhatsAppBrief } from "@/lib/engine/digest";
import { getFilteredSnapshotAsync, parseSliceQuery } from "@/lib/engine/filter";
import {
  exportChannelProfitabilityCsv,
  exportExecutiveSummaryCsv,
  exportReconciliationClaimPackCsv,
  exportSkuProfitabilityCsv,
} from "@/lib/exports";
import { formatINR, formatPct } from "@/lib/format";
import { recordMetric } from "@/lib/metrics";
import { getWorkspaceStoreAsync } from "@/lib/store";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") ?? "executive";
  const safeType = ["executive", "sku", "channel", "claims", "digest", "whatsapp", "backup"].includes(type) ? type : "executive";
  recordMetric("export.generated", 1, { export_type: safeType });
  const ctx = resolveRequestRole(req);
  const store = await getWorkspaceStoreAsync(ctx.workspaceId);
  const query = parseSliceQuery(req.nextUrl.searchParams);
  const { snapshot: snap } = await getFilteredSnapshotAsync(ctx.workspaceId, query);
  const suffix = query.channel ? `_${query.channel}` : "";

  if (type === "backup") {
    return new NextResponse(
      JSON.stringify(
        {
          exported_at: new Date().toISOString(),
          config: store.config,
          counts: {
            sku_costs: store.sku_costs.length,
            orders: store.orders.length,
            returns: store.returns.length,
            settlements: store.settlements.length,
            ad_spend: store.ad_spend.length,
            uploads: store.uploads.length,
          },
          snapshot: snap,
        },
        null,
        2,
      ),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="stockpilot_workspace_backup_${snap.period_end}.json"`,
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (type === "whatsapp") {
    return new NextResponse(formatWhatsAppBrief(snap, store.config.name) + "\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="stockpilot_whatsapp_brief${suffix}_${snap.period_end}.txt"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (type === "digest") {
    const s = snap.summary;
    const top = snap.leakage_exceptions.slice(0, 3);
    const lines = [
      `StockPilot Weekly Profitability Digest (${snap.period_start} to ${snap.period_end})`,
      "-".repeat(72),
      `Orders: ${s.total_orders} | Gross: ${formatINR(s.gross_sales)} | Net: ${formatINR(s.net_sales)}`,
      `CM1: ${formatINR(s.cm1)} (${formatPct(s.cm1_pct)}) | CM2: ${formatINR(s.cm2)} (${formatPct(s.cm2_pct)}) | CM3: ${formatINR(s.cm3)} (${formatPct(s.cm3_pct)})`,
      `RTO/COD Impact: ${formatINR(s.rto_cod_impact)} (${formatPct(s.rto_rate_pct)}) | Fee Variance: ${formatINR(s.fee_variance)}`,
      "",
      "Top 3 Priority Actions:",
      ...top.map((ex, i) => `  ${i + 1}. [${ex.severity.toUpperCase()}] ${ex.what_happened} -> ${ex.recommended_action}`),
    ];
    return new NextResponse(lines.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="stockpilot_weekly_digest_${snap.period_end}.txt"`,
        "Cache-Control": "no-store",
      },
    });
  }

  let csv = "";
  let filename = "stockpilot_export.csv";
  if (type === "sku") {
    csv = exportSkuProfitabilityCsv(snap);
    filename = `stockpilot_sku_profitability${suffix}_${snap.period_end}.csv`;
  } else if (type === "channel") {
    csv = exportChannelProfitabilityCsv(snap);
    filename = `stockpilot_channel_profitability${suffix}_${snap.period_end}.csv`;
  } else if (type === "claims") {
    csv = exportReconciliationClaimPackCsv(snap);
    filename = `stockpilot_reconciliation_claims${suffix}_${snap.period_end}.csv`;
  } else {
    csv = exportExecutiveSummaryCsv(snap);
    filename = `stockpilot_executive_summary${suffix}_${snap.period_end}.csv`;
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
