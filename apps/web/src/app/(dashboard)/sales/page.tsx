"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, DailyTrendRow, SkuProfitabilityRow } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import dynamic from "next/dynamic";

const SalesChartSkel = () => <div className="h-64 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const TrendAreaChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.TrendAreaChart), { ssr: false, loading: SalesChartSkel });
const ChannelRtoChart = dynamic(() => import("@/components/charts/BreakdownCharts").then((m) => m.ChannelRtoChart), { ssr: false, loading: SalesChartSkel });
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { SkuDetailDrawer } from "@/components/tables/SkuDetailDrawer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

interface SalesData {
  config?: { rto_alert_pct: number };
  available_channels: string[];
  period_start: string;
  period_end: string;
  summary: AnalyticsSnapshot["summary"];
  daily_trend: DailyTrendRow[];
  channel_profitability: ChannelProfitabilityRow[];
  top_skus: SkuProfitabilityRow[];
}

export default function SalesPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<SalesData | null>(null);
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });
  const [selectedSku, setSelectedSku] = useState<SkuProfitabilityRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setLoadError(null);
    fetch(`/api/analytics/sales${buildFilterQuery(filter)}`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((err) => {
        if (!ctrl.signal.aborted) setLoadError(err instanceof Error ? err.message : "Network error");
      });
    return () => ctrl.abort();
  }, [filter, retryKey]);
  if (loadError) return <ErrorState title={t("Could not load sales data", "Sales data load nahi ho paya")} body={`Error: ${loadError}`} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;

  const s = data.summary;
  const totalPrepaid = data.channel_profitability.reduce((a, c) => a + c.prepaid_orders, 0);
  const totalCod = data.channel_profitability.reduce((a, c) => a + c.cod_orders, 0);
  const extra = buildFilterQuery(filter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 1 • Sales Analytics"
        title="Orders, Revenue & Channel Mix"
        description="Kitne orders aaye, kaunse products zyada bike, aur gross se net revenue kitna bana. Click any SKU for unit economics."
        actions={
          <a href={`/api/reports/export?type=channel${extra ? "&" + extra.slice(1) : ""}`} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Download className="h-3.5 w-3.5" /> Export Channel CSV
          </a>
        }
      />
      <FilterBar value={filter} channels={data.available_channels ?? []} anchorDate={data.period_end || undefined} onChange={setFilter} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Orders" value={String(s.total_orders)} sublabel={`${totalPrepaid} Prepaid • ${totalCod} COD`} tone="brand" />
        <KpiCard label={t("Gross Sales", "Kul Order Value")} helpKey="gross_sales" value={formatINR(s.gross_sales)} sublabel={`AOV ${formatINR(s.aov)}`} />
        <KpiCard label={t("Returns & Cancels", "Return & Cancel")} helpKey="rto" value={formatINR(s.cancellations + s.refunds)} sublabel={`Discounts ${formatINR(s.discounts)}`} tone="warn" />
        <KpiCard label={t("Net Sales", "Asli Bikri")} helpKey="net_sales" value={formatINR(s.net_sales)} sublabel={`${formatPct((s.net_sales / (s.gross_sales || 1)) * 100)} realization`} tone="profit" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" title="Sales & Margin Trend" subtitle={`${data.period_start} to ${data.period_end}`}>
          <TrendAreaChart rows={data.daily_trend} />
        </SectionCard>
        <SectionCard title="RTO Rate vs Alert Threshold" subtitle={`Channels above ${data.config?.rto_alert_pct ?? 20}% highlighted in red`}>
          <ChannelRtoChart rows={data.channel_profitability} thresholdPct={data.config?.rto_alert_pct ?? 20} />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" title="Top-Selling Products (SKUs)" subtitle="Ranked by gross sales volume • Click row for CM1/CM2/CM3 & Break-Even ROAS">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2 pr-3">SKU / Product</th>
                  <th className="px-2 py-2 text-right">Orders</th>
                  <th className="px-2 py-2 text-right">Units</th>
                  <th className="px-2 py-2 text-right">Gross Sales</th>
                  <th className="px-2 py-2 text-right">Refunds</th>
                  <th className="py-2 pl-2 text-right">Net Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {data.top_skus.map((sku) => (
                  <tr key={sku.sku} onClick={() => setSelectedSku(sku)} className="cursor-pointer hover:bg-brand-50/50">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono text-[11px] font-semibold text-slate-900">{sku.sku}</div>
                      <div className="text-[11px] text-slate-500">{sku.product_name}</div>
                    </td>
                    <td className="px-2 py-2.5 text-right">{sku.total_orders}</td>
                    <td className="px-2 py-2.5 text-right">{sku.units_ordered}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.gross_sales)}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono text-loss-700">{formatINR(sku.refunds)}</td>
                    <td className="py-2.5 pl-2 whitespace-nowrap text-right font-mono font-semibold">{formatINR(sku.net_sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title={t("Channel Mix & COD Share", "Channel Hisaab & COD %")} subtitle="Payment behaviour across marketplaces">
          <div className="divide-y divide-slate-100">
            {data.channel_profitability.map((c) => {
              const share = ((c.gross_sales / (s.gross_sales || 1)) * 100);
              const codPct = (c.cod_orders / (c.total_orders || 1)) * 100;
              return (
                <div key={c.channel} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>{formatChannel(c.channel)}</span>
                    <span className="font-mono tabular-nums">{formatINR(c.gross_sales, true)}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, share)}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-slate-600">
                    <span>{share.toFixed(1)}% share · {c.total_orders} orders</span>
                    <span>COD {codPct.toFixed(0)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
      <SkuDetailDrawer sku={selectedSku} onClose={() => setSelectedSku(null)} />
    </div>
  );
}
