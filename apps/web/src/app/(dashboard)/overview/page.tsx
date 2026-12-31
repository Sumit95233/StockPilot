"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Download, Eye, HelpCircle, PlayCircle, Sparkles, X } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, DailyTrendRow, LeakageException, ReconciliationSummary, TemplateType, UploadBatch } from "@/types/stockpilot";
import { computeBusinessHealthScore } from "@/lib/engine/health-score";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import dynamic from "next/dynamic";

const ChartFallback = () => <div className="h-72 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const WaterfallChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.WaterfallChart), { ssr: false, loading: ChartFallback });
const TrendAreaChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.TrendAreaChart), { ssr: false, loading: ChartFallback });
const ChannelComparisonChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.ChannelComparisonChart), { ssr: false, loading: ChartFallback });
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { QuickTourModal } from "@/components/onboarding/QuickTourModal";
import { HelpTip } from "@/components/ui/HelpTip";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

interface OverviewData {
  available_channels: string[];
  period_start: string;
  period_end: string;
  metric_version: string;
  summary: AnalyticsSnapshot["summary"];
  sku_profitability: AnalyticsSnapshot["sku_profitability"];
  daily_trend: DailyTrendRow[];
  channel_profitability: ChannelProfitabilityRow[];
  top_leakage: LeakageException[];
  cac_metrics: AnalyticsSnapshot["cac_metrics"];
  reconciliation_summary: ReconciliationSummary;
}

const SETUP_STEPS: { type: TemplateType; title: string; hint: string }[] = [
  { type: "sku_costs", title: "1. SKU Costs & Packaging", hint: "COGS, GST %, HSN, effective dates" },
  { type: "orders", title: "2. Orders Export", hint: "Amazon, Flipkart, Myntra, Shopify or Excel" },
  { type: "returns", title: "3. Returns & RTO", hint: "Refunds, reverse shipping, stock condition" },
  { type: "settlements", title: "4. Payout Settlements", hint: "Fees charged, TCS/TDS, bank UTR refs" },
  { type: "ad_spend", title: "5. Ad Spend", hint: "Marketplace & Meta/Google campaign spend" },
];

export default function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [uploads, setUploads] = useState<UploadBatch[]>([]);
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });
  const { t } = useLanguage();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [hideGuide, setHideGuide] = useState(false);
  const [simpleView, setSimpleView] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    try { if (window.localStorage.getItem("sp_hide_quick_guide") === "1") setHideGuide(true);
      if (window.localStorage.getItem("sp_simple_view") === "1") setSimpleView(true); } catch { /* ignore */ }
  }, []);

  function toggleSimpleView() {
    const next = !simpleView;
    setSimpleView(next);
    try { window.localStorage.setItem("sp_simple_view", next ? "1" : "0"); } catch { /* ignore */ }
  }

  function dismissGuide() {
    setHideGuide(true);
    try { window.localStorage.setItem("sp_hide_quick_guide", "1"); } catch { /* ignore */ }
  }

  useEffect(() => {
    const ctrl = new AbortController();
    const { signal } = ctrl;
    setLoadError(null);
    void Promise.all([
      fetch(`/api/analytics/overview${buildFilterQuery(filter)}`, { signal }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch("/api/uploads", { signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([ovData, upData]) => {
        if (signal.aborted) return;
        setData(ovData);
        if (upData) setUploads(upData.uploads ?? []);
      })
      .catch((err) => {
        if (signal.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Network error");
      });
    return () => ctrl.abort();
  }, [filter, retryKey]);

  const health = useMemo(() => {
    if (!data || data.summary.total_orders === 0) return null;
    return computeBusinessHealthScore({
      metric_version: data.metric_version,
      computed_at: "",
      period_start: data.period_start,
      period_end: data.period_end,
      summary: data.summary,
      sku_profitability: data.sku_profitability ?? [],
      channel_profitability: data.channel_profitability,
      daily_trend: data.daily_trend,
      reconciliation_summary: data.reconciliation_summary,
      reconciliation_rows: [],
      leakage_exceptions: data.top_leakage,
      cac_metrics: data.cac_metrics,
    });
  }, [data]);

  async function loadDemoPack() {
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "load_demo" }),
      });
      if (res.ok) window.location.reload();
    } finally {
      setLoadingDemo(false);
    }
  }

  if (loadError) return <ErrorState title={t("Could not load summary", "Summary load nahi ho payi")} body={t(`Server returned: ${loadError}. Check your connection and retry.`, `Connection problem (${loadError}). Dobara try karein.`)} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;
  const s = data.summary;

  if (s.total_orders === 0) {
    const done = new Set(uploads.filter((u) => u.valid_rows > 0).map((u) => u.template_type));
    const pct = Math.round((done.size / SETUP_STEPS.length) * 100);
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Workspace Onboarding"
          title="Set Up Your Profitability Engine"
          description="Upload CSV or Excel (.xlsx) files for the 5 canonical datasets to unlock exact CM1/CM2/CM3, RTO impact, and fee reconciliation."
          actions={
            <>
              <button onClick={loadDemoPack} disabled={loadingDemo} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <Sparkles className="h-3.5 w-3.5" /> {loadingDemo ? "Loading Demo..." : "Try with Sample Data"}
              </button>
              <Link href="/uploads" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
                Open Upload Center <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          }
        />

        <SectionCard
          title={`5-Step Setup Checklist (${done.size}/${SETUP_STEPS.length} loaded)`}
          subtitle="Upload in any order — StockPilot recomputes Analytics automatically after every file"
        >
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="divide-y divide-slate-100">
            {SETUP_STEPS.map((step) => {
              const completed = done.has(step.type);
              return (
                <div key={step.type} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-2.5">
                    {completed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-profit-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{step.title}</div>
                      <div className="text-[11px] text-slate-500">{step.hint}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a href={`/templates/${step.type}_template.csv`} download className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50">Blank CSV</a>
                    <a href={`/templates/sample_${step.type}.csv`} download className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200">Sample</a>
                    <Link href="/uploads" className="rounded bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100">Upload</Link>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    );
  }

  const gradeCls = health?.grade === "A"
    ? "bg-emerald-700 text-white"
    : health?.grade === "B"
      ? "bg-brand-700 text-white"
      : health?.grade === "C"
        ? "bg-amber-800 text-white"
        : "bg-red-700 text-white";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Period ${data.period_start} → ${data.period_end} • Metric Spec v${data.metric_version}`}
        title={t("Home Profit Summary", "Asli Munafa Summary")}
        description={t("See sales, expenses, ads profit, and money stuck with marketplaces — tap any (?) icon for simple ₹ examples.", "Bikri, kharcha, ads ke baad asli munafa aur kaha paisa fas raha hai — kisi bhi (?) pe click karke simple ₹ example dekho.")}
        actions={
          <>
            <button type="button" onClick={() => setTourOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
              <PlayCircle className="h-3.5 w-3.5" /> {t("30s Tour", "30s Tour")}
            </button>
            <button type="button" onClick={toggleSimpleView} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Eye className="h-3.5 w-3.5" /> {simpleView ? t("Full View", "Pura View") : t("Simple View", "Aasaan View")}
            </button>
            <a href={`/api/reports/export?type=executive${buildFilterQuery(filter) ? "&" + buildFilterQuery(filter).slice(1) : ""}`} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> Export Summary CSV
            </a>
            <Link href="/leakage" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
              Inspect Leakage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <FilterBar value={filter} channels={data.available_channels ?? []} anchorDate={data.period_end || undefined} onChange={setFilter} />

      <div className={`rounded-2xl border p-5 shadow-card ${s.cm3 >= 0 ? "border-profit-200 bg-profit-50/40" : "border-loss-200 bg-loss-50/40"}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.cm3 >= 0 ? "bg-emerald-700 text-white" : "bg-red-700 text-white"}`}>
              {s.cm3 >= 0 ? t("Profitable Period", "Munafa Ho Raha Hai") : t("Needs Attention — Loss After Ads", "Dhyan Do — Ads Ke Baad Ghata")}
            </span>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              {s.cm3 >= 0
                ? t(`You sold ${formatINR(s.net_sales, true)} and kept ${formatINR(s.cm3)} true profit (${formatPct(s.cm3_pct)}).`, `${formatINR(s.net_sales, true)} ki bikri pe ${formatINR(s.cm3)} asli munafa (${formatPct(s.cm3_pct)}) bacha!`)
                : t(`You sold ${formatINR(s.net_sales, true)}, but ended ${formatINR(Math.abs(s.cm3))} in loss after fees & ads.`, `${formatINR(s.net_sales, true)} ki bikri hui, par fees & ads ke baad ${formatINR(Math.abs(s.cm3))} ka ghata laga.`)}
            </h2>
            <p className="text-xs text-slate-600">
              {t("Check Loss Alerts first to stop bleeding SKUs and copy fee claim tickets.", "Pehle Nuksan Alerts dekho aur zyada kati fee wapas maango.")}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center lg:w-[44%]">
            <div className="rounded-xl border border-slate-200 bg-white px-2 py-2.5">
              <div className="text-[10px] font-medium text-slate-500">{t("1. You Sold", "1. Bikri Hui")}</div>
              <div className="mt-0.5 whitespace-nowrap font-mono text-sm font-bold text-slate-900">{formatINR(s.net_sales, true)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-2 py-2.5">
              <div className="text-[10px] font-medium text-slate-500">{t("2. Costs & Ads", "2. Kul Kharcha")}</div>
              <div className="mt-0.5 whitespace-nowrap font-mono text-sm font-bold text-slate-700">{formatINR(s.cogs + s.variable_fees + s.ad_spend, true)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-2 py-2.5">
              <div className="text-[10px] font-medium text-slate-500">{t("3. You Kept", "3. Bachat")}</div>
              <div className={`mt-0.5 whitespace-nowrap font-mono text-sm font-bold ${s.cm3 >= 0 ? "text-profit-700" : "text-loss-700"}`}>{formatINR(s.cm3, true)}</div>
            </div>
          </div>
        </div>
      </div>

      {!hideGuide && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-brand-900">
              <HelpCircle className="h-4 w-4 shrink-0 text-brand-600" />
              <span>{t("First time here? 3 simple things to check:", "Pehli baar aaye ho? Bas ye 3 cheez dekho:")}</span>
            </div>
            <button type="button" onClick={dismissGuide} aria-label="Hide quick guide" className="rounded p-1 text-brand-700/70 hover:bg-brand-100 hover:text-brand-900">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <Link href="/uploads" className="rounded-lg bg-white px-3 py-1.5 font-medium text-slate-800 ring-1 ring-slate-200 hover:ring-brand-400">{t("1. Upload Excel / CSV", "1. Apni Excel / CSV Daalo")}</Link>
            <Link href="/leakage" className="rounded-lg bg-white px-3 py-1.5 font-medium text-slate-800 ring-1 ring-slate-200 hover:ring-brand-400">{t("2. Stop Loss Alerts", "2. Nuksan Wali Cheez Roko")}</Link>
            <Link href="/reconciliation" className="rounded-lg bg-white px-3 py-1.5 font-medium text-slate-800 ring-1 ring-slate-200 hover:ring-brand-400">{t("3. Copy Fee Claim Ticket", "3. Overcharged Fee Wapas Lao")}</Link>
            <Link href="/help" className="rounded-lg bg-brand-600 px-3 py-1.5 font-semibold text-white hover:bg-brand-700">{t("Open Easy Guide", "Aasaan Guide Kholo")}</Link>
          </div>
        </div>
      )}

      {health && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3.5">
              <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl font-mono ${gradeCls}`}>
                <span className="text-lg font-bold leading-none">{health.score}</span>
                <span className="text-[9px] font-semibold uppercase">Grade {health.grade}</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">{t("Business Health Score", "Business Health Scorecard")}<HelpTip termKey="health_score" /></div>
                <p className="text-xs text-slate-500">{health.headline}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4 xl:w-[56%]">
              {health.factors.map((f) => {
                const barCls = f.tone === "profit" ? "bg-profit-600" : f.tone === "warn" ? "bg-warn-600" : "bg-loss-600";
                const pct = Math.round((f.score / f.max) * 100);
                return (
                  <div key={f.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="truncate font-medium text-slate-600">{f.label}</span>
                      <span className="shrink-0 whitespace-nowrap font-mono font-semibold text-slate-900">{f.score}/{f.max}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${barCls}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="truncate text-[10px] text-slate-600">{f.detail}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t("Total Orders", "Total Orders")} helpKey="gross_sales" value={String(s.total_orders)} sublabel={`AOV ${formatINR(s.aov)} • ${s.shipped_orders} shipped`} tone="brand" badge="Area 1" />
        <KpiCard label={t("Net Sales", "Asli Bikri")} helpKey="net_sales" value={formatINR(s.net_sales)} sublabel={`Gross ${formatINR(s.gross_sales, true)} (−${formatINR(s.discounts + s.cancellations + s.refunds, true)})`} tone="default" />
        <KpiCard label={t("CM1 (Product Margin)", "CM1 (Cost Katke)")} helpKey="cm1" value={formatINR(s.cm1)} sublabel={`${formatPct(s.cm1_pct)} of Net Sales${s.cogs_incomplete ? " • Missing COGS!" : ""}`} tone="profit" badge="COGS" />
        <KpiCard label={t("CM2 (After Fees)", "CM2 (Fees Katke)")} helpKey="cm2" value={formatINR(s.cm2)} sublabel={`${formatPct(s.cm2_pct)} • Fees ${formatINR(s.variable_fees, true)}`} tone={s.cm2 >= 0 ? "profit" : "loss"} badge="Channel" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t("CM3 (True Profit)", "CM3 (Asli Munafa)")} helpKey="cm3" helpTop value={formatINR(s.cm3)} sublabel={`${formatPct(s.cm3_pct)} • Ads ${formatINR(s.ad_spend, true)}`} tone={s.cm3 >= 0 ? "profit" : "loss"} />
        <KpiCard label={t("RTO / COD Loss", "RTO / COD Nuksan")} helpKey="rto" helpTop value={formatINR(s.rto_cod_impact)} sublabel={`${s.rto_orders} RTO orders (${formatPct(s.rto_rate_pct)})`} tone={s.rto_rate_pct > 20 ? "loss" : "warn"} badge="Leakage" />
        <KpiCard label={t("Net Fee Variance", "Zyada Kati Fee")} helpKey="fee_variance" helpTop value={formatINR(s.fee_variance)} sublabel={`${data.reconciliation_summary.overcharged_count} overcharged • ${data.reconciliation_summary.undercharged_count} under`} tone={s.fee_variance > 0 ? "loss" : "profit"} badge="Area 4" />
        <KpiCard label={t("Pending Payout Gap", "Atka Hua Paisa")} helpKey="pending_sla" helpTop value={formatINR(s.settlement_gap_inr)} sublabel={`${data.reconciliation_summary.pending_settlement_count} orders past SLA • ${s.negative_margin_sku_count} neg-CM3 SKUs`} tone={s.settlement_gap_inr > 0 ? "warn" : "default"} />
      </div>

      {!simpleView && (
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
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">{t("How to read: Starts with Gross Sales on left, subtracts costs step by step, final bar = your pocket profit.", "Kaise padhein: Baayein se bikri shuru hoti hai, har kharcha katke aakhiri bar asli bachat hai.")}</p>
        </SectionCard>
        <SectionCard title="Daily Net Sales vs CM2 vs CM3" subtitle="Spot days where ad spend or returns dragged contribution negative">
          <TrendAreaChart rows={data.daily_trend} />
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">{t("How to read: Blue line = sales; purple dipping below ₹0 = ads/returns ate profit that day.", "Kaise padhein: Neeli line = bikri; purple line 0 se neeche matlab us din ghata hua.")}</p>
        </SectionCard>
      </div>
      )}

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
      <QuickTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
