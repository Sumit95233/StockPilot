import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const s = getStore();
  return NextResponse.json({
    config: s.config,
    metric_version: s.snapshot.metric_version,
    period_start: s.snapshot.period_start,
    period_end: s.snapshot.period_end,
    summary: s.snapshot.summary,
    sku_profitability: s.snapshot.sku_profitability,
    channel_profitability: s.snapshot.channel_profitability,
    cac_metrics: s.snapshot.cac_metrics,
  });
}
