import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const s = getStore();
  const topSkus = [...s.snapshot.sku_profitability].sort((a, b) => b.gross_sales - a.gross_sales);
  return NextResponse.json({
    config: s.config,
    period_start: s.snapshot.period_start,
    period_end: s.snapshot.period_end,
    summary: s.snapshot.summary,
    daily_trend: s.snapshot.daily_trend,
    channel_profitability: s.snapshot.channel_profitability,
    top_skus: topSkus,
  });
}
