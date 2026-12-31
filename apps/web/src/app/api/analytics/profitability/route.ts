import { NextRequest, NextResponse } from "next/server";
import { getFilteredSnapshot, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const { config, snapshot, available_channels } = getFilteredSnapshot(parseSliceQuery(req.nextUrl.searchParams));
  return NextResponse.json({
    config,
    available_channels,
    metric_version: snapshot.metric_version,
    computed_at: snapshot.computed_at,
    period_start: snapshot.period_start,
    period_end: snapshot.period_end,
    summary: snapshot.summary,
    sku_profitability: snapshot.sku_profitability,
    channel_profitability: snapshot.channel_profitability,
    reconciliation_summary: snapshot.reconciliation_summary,
    cac_metrics: snapshot.cac_metrics,
  });
}
