import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { getFilteredSnapshotAsync, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const { config, snapshot, available_channels } = await getFilteredSnapshotAsync(ctx.workspaceId, parseSliceQuery(req.nextUrl.searchParams));
  return NextResponse.json({
    config,
    available_channels,
    metric_version: snapshot.metric_version,
    computed_at: snapshot.computed_at,
    period_start: snapshot.period_start,
    period_end: snapshot.period_end,
    summary: snapshot.summary,
    sku_profitability: snapshot.sku_profitability,
    daily_trend: snapshot.daily_trend,
    channel_profitability: snapshot.channel_profitability,
    top_leakage: snapshot.leakage_exceptions.slice(0, 6),
    cac_metrics: snapshot.cac_metrics,
    reconciliation_summary: snapshot.reconciliation_summary,
  });
}
