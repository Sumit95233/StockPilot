"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, DailyTrendRow, LeakageException, ReconciliationSummary } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import { ChannelComparisonChart, TrendAreaChart, WaterfallChart } from "@/components/charts/AnalyticsCharts";
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { EmptyState, KpiCard, LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

interface OverviewData {
  available_channels: string[];
  period_start: string;
  period_end: string;
  metric_version: string;
  summary: AnalyticsSnapshot["summary"];
  daily_trend: DailyTrendRow[];
  channel_profitability: ChannelProfitabilityRow[];
  top_leakage: LeakageException[];
  cac_metrics: AnalyticsSnapshot["cac_metrics"];
  reconciliation_summary: ReconciliationSummary;
}

export default function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });

  useEffect(() => {
    fetch(`/api/analytics/overview${buildFilterQuery(filter)}`).then((r) => r.json()).then(setData);
  }, [filter]);

  if (!data) return <LoadingState />;
  const s = data.summary;

  if (s.total_orders === 0) {
    return (
      <>
        <PageHeader eyebrow="Executive Snapshot" title="Profitability Overview" description="Upload your 5 standard CSV templates to compute Net sales, CM1/CM2/CM3, RTO/COD impact, and fee reconciliation." />
        <EmptyState
          title="No business data uploaded yet"
          body="Head to the Upload Center to upload Orders, Returns, Settlements, Ad Spend, and SKU Costs — or reload the synthetic Indian D2C demo dataset."
          action={<Link href="/uploads" className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700">Open Upload Center</Link>}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Period ${data.period_start} → ${data.period_end} • Metric Spec v${data.metric_version}`}
        title="Profitability Overview"
        description="Unified contribution margin waterfall, channel economics, settlement gaps, and highest-impact leakage priorities."
        actions={
          <>
            <a href={`/api/reports/export?type=executive${buildFilterQuery(filter) ? "&" + buildFilterQuery(filter).slice(1) : ""}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> Export Summary CSV
            </a>
            <Link href="/leakage" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
              Inspect Leakage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <FilterBar value={filter} channels={data.available_channels ?? []} onChange={setFilter} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Orders" value={String(s.total_orders)} sublabel={`AOV ${formatINR(s.aov)} • ${s.shipped_orders} shipped`} tone="brand" badge="Area 1" />
        <KpiCard label="Net Sales" value={formatINR(s.net_sales)} sublabel={`Gross ${formatINR(s.gross_sales, true)} (−${formatINR(s.discounts + s.cancellations + s.refunds, true)})`} tone="default" />
        <KpiCard label="CM1 (Product Margin)" value={formatINR(s.cm1)} sublabel={`${formatPct(s.cm1_pct)} of Net Sales${s.cogs_incomplete ? " • Missing COGS!" : ""}`} tone="profit" badge="COGS" />
        <KpiCard label="CM2 (After Fees)" value={formatINR(s.cm2)} sublabel={`${formatPct(s.cm2_pct)} • Fees ${formatINR(s.variable_fees, true)}`} tone={s.cm2 >= 0 ? "profit" : "loss"} badge="Channel" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="CM3 (Net Contribution)" value={formatINR(s.cm3)} sublabel={`${formatPct(s.cm3_pct)} • Ads ${formatINR(s.ad_spend, true)}`} tone={s.cm3 >= 0 ? "profit" : "loss"} badge="True Profit" />
        <KpiCard label="RTO / COD Impact" value={formatINR(s.rto_cod_impact)} sublabel={`${s.rto_orders} RTO orders (${formatPct(s.rto_rate_pct)})`} tone={s.rto_rate_pct > 20 ? "loss" : "warn"} badge="Leakage" />
        <KpiCard label="Net Fee Variance" value={formatINR(s.fee_variance)} sublabel={`${data.reconciliation_summary.overcharged_count} overcharged • ${data.reconciliation_summary.undercharged_count} under`} tone={s.fee_variance > 0 ? "loss" : "profit"} badge="Area 4" />
        <KpiCard label="Pending Payout Gap" value={formatINR(s.settlement_gap_inr)} sublabel={`${data.reconciliation_summary.pending_settlement_count} orders past SLA • ${s.negative_margin_sku_count} neg-CM3 SKUs`} tone={s.settlement_gap_inr > 0 ? "warn" : "default"} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard title="Profitability Waterfall (Gross → CM3)" subtitle="Exact frozen v1.0 rupee bridge from gross orders to marketing-adjusted profit">
          <WaterfallChart
            gross={s.gross_sales}
            discounts={s.discounts}
            cancellations={s.cancellations}
            refunds={s.refunds}
            cogs={s.cogs}
            variableFees={s.variable_fees}
            adSpend={s.ad_spend}
            cm3={s.cm3}
          />
        </SectionCard>
        <SectionCard title="Daily Net Sales vs CM2 vs CM3" subtitle="Spot days where ad spend or returns dragged contribution negative">
          <TrendAreaChart rows={data.daily_trend} />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <SectionCard className="xl:col-span-3" title="Channel Contribution Comparison" subtitle="Amazon, Flipkart, Myntra & Shopify side-by-side">
          <ChannelComparisonChart rows={data.channel_profitability} />
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-4">
            {data.channel_profitability.map((c) => (
              <div key={c.channel} className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-[11px] font-semibold text-slate-600">{formatChannel(c.channel)}</div>
                <div className={`mt-0.5 font-mono text-xs font-semibold ${c.cm3 === null ? "text-warn-700" : c.cm3 < 0 ? "text-loss-700" : "text-profit-700"}`}>{c.cm3 === null ? "COGS missing" : formatINR(c.cm3, true)}</div>
                <div className="text-[10px] text-slate-500">RTO {formatPct(c.rto_rate_pct)} • {c.total_orders} ord</div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          className="xl:col-span-2"
          title="Top Priority Leakage"
          subtitle="Ranked by ₹ Impact × Severity"
          action={<Link href="/leakage" className="text-xs font-medium text-brand-600 hover:underline">View all</Link>}
        >
          <div className="divide-y divide-slate-100">
            {data.top_leakage.map((ex) => (
              <div key={ex.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={ex.severity} />
                  <span className="font-mono text-xs font-semibold text-loss-700">{formatINR(ex.estimated_impact)}</span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-900">{ex.what_happened}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{ex.recommended_action}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
