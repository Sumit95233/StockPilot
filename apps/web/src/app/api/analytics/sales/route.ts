import { NextRequest, NextResponse } from "next/server";
import { getFilteredSnapshot, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const { config, snapshot, available_channels } = getFilteredSnapshot(parseSliceQuery(req.nextUrl.searchParams));
  const topSkus = [...snapshot.sku_profitability].sort((a, b) => b.gross_sales - a.gross_sales);
  return NextResponse.json({
    config,
    available_channels,
    period_start: snapshot.period_start,
    period_end: snapshot.period_end,
    summary: snapshot.summary,
    daily_trend: snapshot.daily_trend,
    channel_profitability: snapshot.channel_profitability,
    top_skus: topSkus,
  });
}
