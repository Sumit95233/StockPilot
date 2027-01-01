"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, CheckCircle2, Circle, Download, Eye, PlayCircle, Sparkles, X } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, DailyTrendRow, LeakageException, ReconciliationSummary, TemplateType, UploadBatch } from "@/types/stockpilot";
import { resolveLeakageAction } from "@/lib/alerts-ui";
import { emitDataChanged } from "@/lib/events";
import { computeBusinessHealthScore } from "@/lib/engine/health-score";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { QuickTourModal } from "@/components/onboarding/QuickTourModal";
import { HelpTip } from "@/components/ui/HelpTip";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

const ChartFallback = () => <div className="h-72 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const WaterfallChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.WaterfallChart), { ssr: false, loading: ChartFallback });
const TrendAreaChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.TrendAreaChart), { ssr: false, loading: ChartFallback });
const ChannelComparisonChart = dynamic(() => import("@/components/charts/AnalyticsCharts").then((m) => m.ChannelComparisonChart), { ssr: false, loading: ChartFallback });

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
    try {
      if (window.localStorage.getItem("sp_hide_quick_guide") === "1") setHideGuide(true);
      if (window.localStorage.getItem("sp_simple_view") === "1") setSimpleView(true);
    } catch { /* ignore */ }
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
      if (res.ok) {
        emitDataChanged();
        setRetryKey((k) => k + 1);
      }
    } finally {
      setLoadingDemo(false);
    }
  }

  if (loadError) return <ErrorState title={t("Could not load summary", "Summary load nahi ho payi")} body={t(`Server returned: ${loadError}. Check your connection and retry.`, `Connection problem (${loadError}). Dobara try karein.`)} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState label="Loading profit summary..." />;
  const s = data.summary;

  if (s.total_orders === 0) {
    const done = new Set(uploads.filter((u) => u.valid_rows > 0).map((u) => u.template_type));
    const pct = Math.round((done.size / SETUP_STEPS.length) * 100);
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Workspace Onboarding"
          title="Set Up Your Profitability Engine"
          description="Upload CSV or Excel (.xlsx) files for the 5 datasets to unlock CM1/CM2/CM3, RTO impact, and fee reconciliation."
          actions={
            <>
              <button onClick={loadDemoPack} disabled={loadingDemo} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <Sparkles className="h-3.5 w-3.5" /> {loadingDemo ? "Loading Demo..." : "Try Sample Data"}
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
                    {completed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-profit-700" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{step.title}</div>
                      <div className="text-[11px] text-slate-600">{step.hint}</div>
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

  const exportSuffix = buildFilterQuery(filter);
  const leakageList = simpleView ? data.top_leakage.slice(0, 3) : data.top_leakage;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${data.period_start} → ${data.period_end} • Spec v${data.metric_version}`}
        title={t("Profit Summary", "Asli Munafa Summary")}
        description={t("Real pocket profit after product cost, fees, RTO returns, and ads.", "Product cost, fees, RTO aur ads kaat ke asli bachat dekho.")}
        actions={
          <>
            <button type="button" onClick={toggleSimpleView} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
              <Eye className="h-3.5 w-3.5" /> {simpleView ? t("Full View", "Pura View") : t("Simple View", "Aasaan View")}
            </button>
            <a href={`/api/reports/export?type=executive${exportSuffix ? "&" + exportSuffix.slice(1) : ""}`} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
            <Link href="/leakage" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800">
              {t("Fix Losses", "Nuksan Roko")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <FilterBar value={filter} channels={data.available_channels ?? []} anchorDate={data.period_end || undefined} onChange={setFilter} />

      <div className={`rounded-2xl border p-5 shadow-card ${s.cm3 >= 0 ? "border-profit-200 bg-profit-50/40" : "border-loss-200 bg-loss-50/40"}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.cm3 >= 0 ? "bg-emerald-700 text-white" : "bg-red-700 text-white"}`}>
              {s.cm3 >= 0 ? t("Profitable Period", "Munafa Ho Raha Hai") : t("Loss After Ads", "Ads Ke Baad Ghata")}
            </span>
            <h2 className="text-balance text-base font-bold text-slate-900 sm:text-lg">
              {s.cm3 >= 0
                ? t(`You sold ${formatINR(s.net_sales, true)} and kept ${formatINR(s.cm3)} true profit (${formatPct(s.cm3_pct)}).`, `${formatINR(s.net_sales, true)} ki bikri pe ${formatINR(s.cm3)} asli munafa (${formatPct(s.cm3_pct)}) bacha!`)
                : t(`You sold ${formatINR(s.net_sales, true)}, ending ${formatINR(Math.abs(s.cm3))} in loss after fees & ads.`, `${formatINR(s.net_sales, true)} ki bikri hui, par fees & ads ke baad ${formatINR(Math.abs(s.cm3))} ka ghata laga.`)}
            </h2>
            <p className="text-xs text-slate-700">
              {t("Start with the top red alert below, then copy fee claim tickets on Fees & Payouts.", "Pehle neeche wale lal alert ko roko, phir Fees & Payout page se claim ticket copy karo.")}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center lg:w-[44%]">
            <div className="rounded-xl bg-white px-2.5 py-2.5 ring-1 ring-slate-200/80">
              <dt className="text-[10px] font-medium text-slate-600">{t("1. You Sold", "1. Bikri Hui")}</dt>
              <dd className="mt-0.5 whitespace-nowrap font-mono text-sm font-bold tabular-nums text-slate-900">{formatINR(s.net_sales, true)}</dd>
            </div>
            <div className="rounded-xl bg-white px-2.5 py-2.5 ring-1 ring-slate-200/80">
              <dt className="text-[10px] font-medium text-slate-600">{t("2. Costs & Ads", "2. Kharcha")}</dt>
              <dd className="mt-0.5 whitespace-nowrap font-mono text-sm font-bold tabular-nums text-slate-700">{formatINR(s.cogs + s.variable_fees + s.ad_spend, true)}</dd>
            </div>
            <div className="rounded-xl bg-white px-2.5 py-2.5 ring-1 ring-slate-200/80">
              <dt className="text-[10px] font-medium text-slate-600">{t("3. You Kept", "3. Bachat")}</dt>
              <dd className={`mt-0.5 whitespace-nowrap font-mono text-sm font-bold tabular-nums ${s.cm3 >= 0 ? "text-profit-700" : "text-loss-700"}`}>{formatINR(s.cm3, true)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {!hideGuide && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200/80 bg-brand-50/60 px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-brand-950">
            <span className="font-semibold">{t("New here?", "Pehli baar aaye ho?")}</span>
            <button type="button" onClick={() => setTourOpen(true)} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
              <PlayCircle className="h-3.5 w-3.5" /> {t("30s Tour", "30s Tour")}
            </button>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <Link href="/uploads" className="font-medium text-slate-700 hover:text-brand-700 hover:underline">{t("Upload Excel / CSV", "Excel Daalo")}</Link>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <Link href="/help" className="font-medium text-slate-700 hover:text-brand-700 hover:underline">{t("Easy Glossary", "Aasaan Guide")}</Link>
          </div>
          <button type="button" onClick={dismissGuide} aria-label="Hide quick guide" className="rounded p-1 text-slate-600 hover:bg-brand-100 hover:text-slate-900">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {health && (
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-card">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3.5">
              <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl font-mono ${gradeCls}`}>
                <span className="text-lg font-bold leading-none">{health.score}</span>
                <span className="text-[9px] font-semibold uppercase">Grade {health.grade}</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">{t("Business Health Score", "Business Health Score")}<HelpTip termKey="health_score" /></div>
                <p className="text-xs text-slate-600">{health.headline}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4 xl:w-[56%]">
              {health.factors.map((f) => {
                const barCls = f.tone === "profit" ? "bg-emerald-700" : f.tone === "warn" ? "bg-amber-700" : "bg-red-700";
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

      {!simpleView && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label={t("Total Orders", "Total Orders")} helpKey="gross_sales" value={String(s.total_orders)} sublabel={`AOV ${formatINR(s.aov)} · ${s.shipped_orders} shipped`} tone="brand" />
            <KpiCard label={t("Net Sales", "Asli Bikri")} helpKey="net_sales" value={formatINR(s.net_sales)} sublabel={`Gross ${formatINR(s.gross_sales, true)} · −${formatINR(s.discounts + s.cancellations + s.refunds, true)}`} tone="default" />
            <KpiCard label={t("CM1 · After Cost", "CM1 · Cost Katke")} helpKey="cm1" value={formatINR(s.cm1)} sublabel={`${formatPct(s.cm1_pct)} margin${s.cogs_incomplete ? " · Missing COGS" : ""}`} tone="profit" />
            <KpiCard label={t("CM2 · After Fees", "CM2 · Fees Katke")} helpKey="cm2" value={formatINR(s.cm2)} sublabel={`${formatPct(s.cm2_pct)} · Fees ${formatINR(s.variable_fees, true)}`} tone={s.cm2 >= 0 ? "profit" : "loss"} />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label={t("CM3 · Real Profit", "CM3 · Asli Munafa")} helpKey="cm3" helpTop value={formatINR(s.cm3)} sublabel={`${formatPct(s.cm3_pct)} · Ads ${formatINR(s.ad_spend, true)}`} tone={s.cm3 >= 0 ? "profit" : "loss"} />
            <KpiCard label={t("RTO / COD Loss", "RTO / COD Nuksan")} helpKey="rto" helpTop value={formatINR(s.rto_cod_impact)} sublabel={`${s.rto_orders} RTO (${formatPct(s.rto_rate_pct)})`} tone={s.rto_rate_pct > 20 ? "loss" : "warn"} />
            <KpiCard label={t("Fee Overcharge", "Zyada Kati Fee")} helpKey="fee_variance" helpTop value={formatINR(s.fee_variance)} sublabel={`${data.reconciliation_summary.overcharged_count} over · ${data.reconciliation_summary.undercharged_count} under`} tone={s.fee_variance > 0 ? "loss" : "profit"} />
            <KpiCard label={t("Pending Payout", "Atka Hua Paisa")} helpKey="pending_sla" helpTop value={formatINR(s.settlement_gap_inr)} sublabel={`${data.reconciliation_summary.pending_settlement_count} past SLA · ${s.negative_margin_sku_count} neg SKUs`} tone={s.settlement_gap_inr > 0 ? "warn" : "default"} />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <SectionCard title="Profitability Waterfall (Gross → CM3)" subtitle="Exact rupee bridge from gross orders to post-ad profit">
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
              <p className="mt-2 text-[11px] text-slate-600">{t("Read left to right: starts with Gross Sales, subtracts costs, final bar = pocket profit.", "Baayein se bikri shuru, har kharcha katke aakhiri bar asli bachat hai.")}</p>
            </SectionCard>
            <SectionCard title="Daily Net Sales vs CM2 vs CM3" subtitle="Spot days where ad spend or returns turned profit negative">
              <TrendAreaChart rows={data.daily_trend} />
              <p className="mt-2 text-[11px] text-slate-600">{t("Blue line = sales; purple below ₹0 = ads or returns caused a loss that day.", "Neeli line = bikri; purple 0 ke neeche matlab us din ghata hua.")}</p>
            </SectionCard>
          </div>
        </>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <SectionCard className={simpleView ? "xl:col-span-2" : "xl:col-span-3"} title={t("Channel Snapshot", "Channel Hisaab")} subtitle="Amazon, Flipkart, Myntra & Shopify">
          {!simpleView && <ChannelComparisonChart rows={data.channel_profitability} />}
          <div className={`${simpleView ? "" : "mt-4 border-t border-slate-100 pt-2"} divide-y divide-slate-100`}>
            {data.channel_profitability.map((c) => (
              <div key={c.channel} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{formatChannel(c.channel)}</div>
                  <div className="text-[11px] text-slate-600">{c.total_orders} orders · RTO {formatPct(c.rto_rate_pct)}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={`font-mono font-semibold ${c.cm3 === null ? "text-warn-700" : c.cm3 < 0 ? "text-loss-700" : "text-profit-700"}`}>
                    {c.cm3 === null ? t("Missing COGS", "Cost missing") : formatINR(c.cm3, true)}
                  </div>
                  <div className="text-[10px] text-slate-600">Net {formatINR(c.net_sales, true)}</div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          className={simpleView ? "xl:col-span-3" : "xl:col-span-2"}
          title={simpleView ? t("Top 3 Priority Fixes", "Pehle Ye 3 Cheezein Theek Karo") : t("Top Priority Leakage", "Top Priority Leakage")}
          subtitle={t("Ranked by ₹ impact × urgency", "Sabse bade ₹ nuksan se shuru")}
          action={<Link href="/leakage" className="text-xs font-medium text-brand-700 hover:underline">{t("View all", "Sab dekho")}</Link>}
        >
          <div className="divide-y divide-slate-100">
            {leakageList.map((ex) => {
              const act = resolveLeakageAction(ex.code);
              return (
                <div key={ex.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <SeverityBadge severity={ex.severity} />
                    <span className="font-mono text-xs font-semibold tabular-nums text-loss-700">{formatINR(ex.estimated_impact)}</span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-900">{ex.what_happened}</p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-600">{ex.recommended_action}</p>
                    <Link href={act.href} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-brand-700 hover:underline">
                      {t(act.label, act.labelHi)} <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {simpleView && (
        <div className="flex justify-center pt-1">
          <button type="button" onClick={toggleSimpleView} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-card transition hover:border-brand-300 hover:text-brand-700">
            <Eye className="h-3.5 w-3.5" /> {t("Show Full Analytics (8 KPIs & 3 Charts)", "Pura Analytics Dekho (8 KPIs & 3 Charts)")}
          </button>
        </div>
      )}

      <QuickTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
