import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const s = getStore();
  return NextResponse.json({
    config: s.config,
    metric_version: s.snapshot.metric_version,
    computed_at: s.snapshot.computed_at,
    period_start: s.snapshot.period_start,
    period_end: s.snapshot.period_end,
    summary: s.snapshot.summary,
    daily_trend: s.snapshot.daily_trend,
    channel_profitability: s.snapshot.channel_profitability,
    top_leakage: s.snapshot.leakage_exceptions.slice(0, 6),
    cac_metrics: s.snapshot.cac_metrics,
    reconciliation_summary: s.snapshot.reconciliation_summary,
  });
}
