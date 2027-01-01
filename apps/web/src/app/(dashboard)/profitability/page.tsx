"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, SkuProfitabilityRow } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import dynamic from "next/dynamic";

const ChartSkel = () => <div className="h-64 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const ChannelComparisonChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.ChannelComparisonChart), { ssr: false, loading: ChartSkel });
const SkuCm3DivergingChart = dynamic(() => import("@/components/charts/BreakdownCharts").then((m) => m.SkuCm3DivergingChart), { ssr: false, loading: ChartSkel });
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { SkuDetailDrawer } from "@/components/tables/SkuDetailDrawer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

interface ProfData {
  available_channels: string[];
  period_start?: string;
  period_end?: string;
  summary: AnalyticsSnapshot["summary"];
  sku_profitability: SkuProfitabilityRow[];
  channel_profitability: ChannelProfitabilityRow[];
  cac_metrics: AnalyticsSnapshot["cac_metrics"];
}

export default function ProfitabilityPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<ProfData | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "profit" | "loss" | "missing">("all");
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });
  const [selectedSku, setSelectedSku] = useState<SkuProfitabilityRow | null>(null);
  const [sortBy, setSortBy] = useState<"net_sales" | "cm1" | "cm2" | "cm3">("cm3");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoadError(null);
    fetch(`/api/analytics/profitability${buildFilterQuery(filter)}`, { signal: ctrl.signal })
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

  const toggleSort = (col: "net_sales" | "cm1" | "cm2" | "cm3") => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir(col === "cm3" ? "asc" : "desc"); }
  };

  const counts = useMemo(() => {
    const c = { all: 0, profit: 0, loss: 0, missing: 0 };
    if (!data) return c;
    c.all = data.sku_profitability.length;
    for (const x of data.sku_profitability) {
      if (x.data_quality_flags.includes("UNMATCHED_SKU")) c.missing += 1;
      else if (x.cm3 !== null && x.cm3 >= 0) c.profit += 1;
      else if (x.cm3 !== null && x.cm3 < 0) c.loss += 1;
    }
    return c;
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const list = data.sku_profitability.filter((s) => {
      if (query && !`${s.sku} ${s.product_name}`.toLowerCase().includes(query.toLowerCase())) return false;
      if (statusFilter === "profit" && (s.data_quality_flags.includes("UNMATCHED_SKU") || s.cm3 === null || s.cm3 < 0)) return false;
      if (statusFilter === "loss" && (s.data_quality_flags.includes("UNMATCHED_SKU") || s.cm3 === null || s.cm3 >= 0)) return false;
      if (statusFilter === "missing" && !s.data_quality_flags.includes("UNMATCHED_SKU")) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const av = a[sortBy] ?? 9e12;
      const bv = b[sortBy] ?? 9e12;
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [data, query, statusFilter, sortBy, sortDir]);

  if (loadError) return <ErrorState title={t("Could not load profitability data", "Profit data load nahi ho paya")} body={`Error: ${loadError}`} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;
  const s = data.summary;
  const cac = data.cac_metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 2 • Expense & Profit Analytics"
        title={t("True Profit per Product (CM1–CM3)", "Har Product Ka Asli Munafa (CM1–CM3)")}
        description="Product cost, shipping, packaging, platform fees, and ad spend — exact contribution margin per SKU and channel."
        actions={
          <a href={`/api/reports/export?type=sku${buildFilterQuery(filter) ? "&" + buildFilterQuery(filter).slice(1) : ""}`} className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Download className="h-3.5 w-3.5" /> Export SKU CSV
          </a>
        }
      />

      <FilterBar value={filter} channels={data.available_channels ?? []} anchorDate={data.period_end || undefined} onChange={setFilter} />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-700 shadow-card">
        <span className="font-semibold text-slate-900">{t("Formula:", "Aasaan Formula:")}</span>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800">{t("CM1 = − Product Cost", "CM1 = − Samaan Cost")}</span>
        <span className="text-slate-400" aria-hidden="true">→</span>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800">{t("CM2 = − Fees & Shipping", "CM2 = − Fee & Delivery")}</span>
        <span className="text-slate-400" aria-hidden="true">→</span>
        <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-800">{t("CM3 = − Ads (Real Profit)", "CM3 = − Ads (Asli Munafa)")}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Ad Spend" value={formatINR(cac.total_ad_spend)} sublabel={`Attributed Rev ${formatINR(cac.attributed_revenue, true)}`} tone="brand" />
        <KpiCard label={t("ROAS (Ad Return)", "ROAS (Ads Return)")} helpKey="roas" value={cac.roas !== null ? `${cac.roas.toFixed(2)}x` : "—"} sublabel={`CM2 Payback ${cac.cm2_payback_ratio !== null ? `${cac.cm2_payback_ratio.toFixed(2)}x` : "—"}`} tone={cac.cm2_payback_ratio !== null && cac.cm2_payback_ratio >= 1 ? "profit" : "loss"} />
        <KpiCard label={t("CAC (Customer Cost)", "1 Customer Kharcha")} helpKey="cac" value={formatINR(cac.cac)} sublabel={`${cac.acquired_customers} acquired customers`} />
        <KpiCard label={t("Loss-Making SKUs", "Ghate Wale Products")} helpKey="cm3" value={String(s.negative_margin_sku_count)} sublabel={`${s.unmatched_sku_count} unmatched SKU missing COGS`} tone={s.negative_margin_sku_count > 0 ? "loss" : "profit"} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard title="Channel Profitability Breakdown" subtitle="Compare margin erosion across marketplaces">
          <ChannelComparisonChart rows={data.channel_profitability} />
        </SectionCard>
        <SectionCard title="SKU Winners vs Bleeders (CM3)" subtitle="Mapped SKUs ranked from largest CM3 loss to highest profit">
          <SkuCm3DivergingChart rows={data.sku_profitability} />
        </SectionCard>
      </div>

      <SectionCard
        title="SKU Unit Economics Table"
        subtitle={t("Click any row to open exact Break-Even price & Min ROAS • Totals match Overview identically", "Kisi bhi row pe click karke minimum selling price aur pura breakdown dekho")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                id="profitability-sku-search"
                name="sku_search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search SKU or product name"
                placeholder="Search SKU..."
                className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-600 focus:bg-white"
              />
            </label>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { k: "all", label: t("All", "Sab"), count: counts.all, cls: "bg-slate-900 text-white" },
                  { k: "profit", label: t("Profit", "Munafa"), count: counts.profit, cls: "bg-emerald-700 text-white" },
                  { k: "loss", label: t("Loss", "Ghata"), count: counts.loss, cls: "bg-red-700 text-white" },
                  { k: "missing", label: t("Add Cost", "Cost Daalo"), count: counts.missing, cls: "bg-amber-800 text-white" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.k}
                  type="button"
                  onClick={() => setStatusFilter(tab.k)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    statusFilter === tab.k ? tab.cls : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 pr-3">SKU</th>
                <th className="px-2 py-2 text-right"><button onClick={() => toggleSort("net_sales")} className="hover:text-brand-700">Net Sales {sortBy === "net_sales" ? (sortDir === "asc" ? "↑" : "↓") : ""}</button></th>
                <th className="px-2 py-2 text-right">COGS</th>
                <th className="px-2 py-2 text-right"><button onClick={() => toggleSort("cm1")} className="hover:text-brand-700">CM1 {sortBy === "cm1" ? (sortDir === "asc" ? "↑" : "↓") : ""}</button></th>
                <th className="px-2 py-2 text-right">Fees/Pkg</th>
                <th className="px-2 py-2 text-right"><button onClick={() => toggleSort("cm2")} className="hover:text-brand-700">CM2 {sortBy === "cm2" ? (sortDir === "asc" ? "↑" : "↓") : ""}</button></th>
                <th className="px-2 py-2 text-right">Ad Spend</th>
                <th className="px-2 py-2 text-right"><button onClick={() => toggleSort("cm3")} className="hover:text-brand-700">CM3 {sortBy === "cm3" ? (sortDir === "asc" ? "↑" : "↓") : ""}</button></th>
                <th className="py-2 pl-2">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((sku) => (
                <tr key={sku.sku} onClick={() => setSelectedSku(sku)} className="cursor-pointer hover:bg-brand-50/50">
                  <td className="py-2.5 pr-3">
                    <div className="whitespace-nowrap font-mono text-[11px] font-semibold text-slate-900">{sku.sku}</div>
                    <div className="text-[11px] text-slate-500">{sku.product_name}</div>
                  </td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.net_sales)}</td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{sku.cogs === null ? <span className="text-warn-700">Missing</span> : formatINR(sku.cogs)}</td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.cm1)}<div className="text-[10px] text-slate-600">{formatPct(sku.cm1_pct)}</div></td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.variable_fees)}</td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.cm2)}<div className="text-[10px] text-slate-600">{formatPct(sku.cm2_pct)}</div></td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(sku.ad_spend)}<div className="text-[10px] text-slate-600">Dir {formatINR(sku.ad_spend_direct, true)}</div></td>
                  <td className={`px-2 py-2.5 whitespace-nowrap text-right font-mono font-semibold ${sku.cm3 === null ? "text-slate-600" : sku.cm3 < 0 ? "text-loss-700" : "text-profit-700"}`}>
                    {formatINR(sku.cm3)}
                    <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10px] font-normal">
                      {sku.cm3_pct !== null && (
                        <span className="inline-block h-1.5 w-10 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                          <span className={`block h-full rounded-full ${sku.cm3_pct < 0 ? "bg-red-600" : "bg-emerald-600"}`} style={{ width: `${Math.min(100, Math.abs(sku.cm3_pct) * 2)}%` }} />
                        </span>
                      )}
                      <span>{formatPct(sku.cm3_pct)}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pl-2">
                    <div className="flex flex-wrap gap-1">
                      {sku.data_quality_flags.map((f) => (
                        <span key={f} className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold ${f === "NEG_MARGIN_SKU" ? "bg-loss-50 text-loss-700" : "bg-warn-50 text-warn-700"}`}>
                          {f === "NEG_MARGIN_SKU" ? "Neg CM3" : "No COGS"}
                        </span>
                      ))}
                      {sku.data_quality_flags.length === 0 && <span className="text-[10px] text-profit-700">Healthy</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>Channels included: {data.channel_profitability.map((c) => formatChannel(c.channel)).join(", ")}</span>
          <span className="font-mono">Sum(SKU Net Sales) = {formatINR(data.sku_profitability.reduce((a, b) => a + b.net_sales, 0))}</span>
        </div>
      </SectionCard>
      <SkuDetailDrawer sku={selectedSku} onClose={() => setSelectedSku(null)} />
    </div>
  );
}
