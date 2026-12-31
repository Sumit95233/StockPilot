"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lightbulb, Sparkles } from "lucide-react";
import type { AnalyticsSnapshot, LeakageException } from "@/types/stockpilot";
import { formatINR, formatPct } from "@/lib/format";
import { LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

export default function InsightsPage() {
  const [data, setData] = useState<{ summary: AnalyticsSnapshot["summary"]; period_start: string; period_end: string; top_leakage: LeakageException[] } | null>(null);
  useEffect(() => { fetch("/api/analytics/overview").then((r) => r.json()).then(setData); }, []);
  if (!data) return <LoadingState />;

  const s = data.summary;
  const top = data.top_leakage.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 5 • Business Intelligence & AI"
        title="What Happened, Why & What Action To Take"
        description="Every insight is grounded strictly in reconciled Analytics Zone calculations — zero hallucinated numbers."
        actions={
          <Link href="/settings" className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            Tune Alert Thresholds
          </Link>
        }
      />

      <SectionCard
        title="Weekly Profitability Digest Preview"
        subtitle={`Period ${data.period_start} to ${data.period_end} • Ready for automated email dispatch`}
        action={<span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700"><Sparkles className="h-3 w-3" /> Rule-Engine v1.0</span>}
      >
        <div className="rounded-lg bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-200">
          <div className="text-slate-400">StockPilot Weekly Profitability Digest ({data.period_start} → {data.period_end})</div>
          <div className="my-2 border-b border-slate-800" />
          <div>Orders: {s.total_orders} | Gross: {formatINR(s.gross_sales)} | Net: {formatINR(s.net_sales)}</div>
          <div>CM1: {formatINR(s.cm1)} ({formatPct(s.cm1_pct)}) | CM2: {formatINR(s.cm2)} ({formatPct(s.cm2_pct)}) | CM3: <span className={s.cm3 >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatINR(s.cm3)} ({formatPct(s.cm3_pct)})</span></div>
          <div>RTO/COD Impact: {formatINR(s.rto_cod_impact)} ({formatPct(s.rto_rate_pct)}) | Fee Variance: {formatINR(s.fee_variance)}</div>
          <div className="mt-3 text-slate-400">Top 3 Actions This Week:</div>
          {top.slice(0, 3).map((t, i) => (
            <div key={t.id} className="mt-1">
              {i + 1}. [{t.severity.toUpperCase()}] {t.what_happened} → <span className="text-sky-300">{t.recommended_action}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {top.map((ex) => (
          <SectionCard key={ex.id}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-brand-600" />
                <SeverityBadge severity={ex.severity} />
              </div>
              <span className="font-mono text-xs font-semibold text-loss-700">Impact {formatINR(ex.estimated_impact)}</span>
            </div>
            <div className="space-y-2 text-xs">
              <p><span className="font-semibold text-slate-900">What:</span> <span className="text-slate-700">{ex.what_happened}</span></p>
              <p><span className="font-semibold text-slate-900">Why:</span> <span className="text-slate-600">{ex.why_it_happened}</span></p>
              <div className="rounded-lg bg-brand-50 px-3 py-2 text-brand-900">
                <strong>Recommended Action:</strong> {ex.recommended_action}
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
