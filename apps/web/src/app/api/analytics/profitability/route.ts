import { NextRequest, NextResponse } from "next/server";
import { getFilteredSnapshot, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const { config, snapshot, available_channels } = getFilteredSnapshot(parseSliceQuery(req.nextUrl.searchParams));
  return NextResponse.json({
    config,
    available_channels,
    metric_version: snapshot.metric_version,
    period_start: snapshot.period_start,
    period_end: snapshot.period_end,
    summary: snapshot.summary,
    sku_profitability: snapshot.sku_profitability,
    channel_profitability: snapshot.channel_profitability,
    cac_metrics: snapshot.cac_metrics,
  });
}
