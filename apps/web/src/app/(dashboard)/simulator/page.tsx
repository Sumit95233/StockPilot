"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, RotateCcw, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";

const SimChartSkel = () => <div className="h-72 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const SimulatorBridgeChart = dynamic(() => import("@/components/charts/BreakdownCharts").then((m) => m.SimulatorBridgeChart), { ssr: false, loading: SimChartSkel });
import type { AnalyticsSnapshot } from "@/types/stockpilot";
import { runWhatIfScenario, type ScenarioInput } from "@/lib/engine/simulator";
import { formatINR, formatPct } from "@/lib/format";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

const DEFAULT_SCENARIO: ScenarioInput = {
  adSpendDeltaPct: 0,
  pauseNegativeCm3Skus: false,
  rtoReductionPts: 0,
  priceDeltaPct: 0,
  cogsDeltaPct: 0,
  recoverFeeOverchargesPct: 0,
};

const PRESETS: { label: string; desc: string; value: ScenarioInput }[] = [
  {
    label: "Stop Bleeding",
    desc: "Pause neg-CM3 ads + recover 100% overcharges",
    value: { adSpendDeltaPct: 0, pauseNegativeCm3Skus: true, rtoReductionPts: 0, priceDeltaPct: 0, cogsDeltaPct: 0, recoverFeeOverchargesPct: 100 },
  },
  {
    label: "RTO Fix",
    desc: "Cut RTO by 5 pts via COD OTP confirmation",
    value: { adSpendDeltaPct: 0, pauseNegativeCm3Skus: true, rtoReductionPts: 5, priceDeltaPct: 0, cogsDeltaPct: 0, recoverFeeOverchargesPct: 100 },
  },
  {
    label: "Full Turnaround",
    desc: "Pause bleeds + 5pt RTO cut + 5% price + 5% COGS",
    value: { adSpendDeltaPct: -10, pauseNegativeCm3Skus: true, rtoReductionPts: 5, priceDeltaPct: 5, cogsDeltaPct: -5, recoverFeeOverchargesPct: 100 },
  },
  {
    label: "Ad Efficiency",
    desc: "Cut remaining ad spend 20% + pause bleeders",
    value: { adSpendDeltaPct: -20, pauseNegativeCm3Skus: true, rtoReductionPts: 0, priceDeltaPct: 0, cogsDeltaPct: 0, recoverFeeOverchargesPct: 0 },
  },
];

export default function SimulatorPage() {
  const { t } = useLanguage();
  const [snap, setSnap] = useState<AnalyticsSnapshot | null>(null);
  const [input, setInput] = useState<ScenarioInput>(PRESETS[0].value);
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoadError(null);
    fetch("/api/analytics/profitability", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setSnap(d as AnalyticsSnapshot))
      .catch((err) => {
        if (!ctrl.signal.aborted) setLoadError(err instanceof Error ? err.message : "Network error");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  const result = useMemo(() => (snap ? runWhatIfScenario(snap, input) : null), [snap, input]);

  async function copyTurnaroundPlan() {
    if (!result) return;
    const msg = [
      "*StockPilot What-If Turnaround Plan*",
      `Baseline CM3: ${formatINR(result.baseline_cm3)} → Simulated CM3: *${formatINR(result.simulated_cm3)}* (${formatPct(result.projected_margin_pct)})`,
      `Profit Unlocked: *+${formatINR(result.profit_unlocked)}*`,
      "",
      "*Levers Selected:*",
      `• Pause Negative-CM3 Ads: ${input.pauseNegativeCm3Skus ? `Yes (${result.paused_sku_count} SKUs)` : "No"}`,
      `• Remaining Ad Spend Δ: ${input.adSpendDeltaPct}%`,
      `• RTO Reduction: −${input.rtoReductionPts} pts`,
      `• Price Change: ${input.priceDeltaPct > 0 ? "+" : ""}${input.priceDeltaPct}%`,
      `• COGS Change: ${input.cogsDeltaPct > 0 ? "+" : ""}${input.cogsDeltaPct}%`,
      `• Fee Overcharge Recovery: ${input.recoverFeeOverchargesPct}%`,
    ].join("\n");
    await navigator.clipboard.writeText(msg);
    setCopiedPlan(true);
    setTimeout(() => setCopiedPlan(false), 1800);
  }

  if (loadError) return <ErrorState title={t("Could not load simulator data", "Simulator load nahi ho paya")} body={`Error: ${loadError}`} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!snap || !result) return <LoadingState label="Loading live workspace economics..." />;

  const chartData = [
    { name: "Baseline CM3", value: result.baseline_cm3, color: result.baseline_cm3 >= 0 ? "#059669" : "#DC2626" },
    { name: "Price Lift", value: result.simulated_price_gain, color: "#1D4ED8" },
    { name: "COGS Saved", value: result.simulated_cogs_savings, color: "#0EA5E9" },
    { name: "RTO Saved", value: result.simulated_rto_savings, color: "#D97706" },
    { name: "Fees Back", value: result.simulated_fee_recovery, color: "#7C3AED" },
    { name: "Simulated CM3", value: result.simulated_cm3, color: result.simulated_cm3 >= 0 ? "#059669" : "#DC2626" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interactive Scenario Lab"
        title={t("What-If Profit Simulator", "Agar Aisa Karein To Kitna Munafa?")}
        description="Stress-test ad cuts, RTO fixes, pricing adjustments, COGS negotiations, and marketplace fee claims directly on your live CM3 numbers."
        actions={
          <>
            <button
              onClick={copyTurnaroundPlan}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              {copiedPlan ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPlan ? "Copied Plan!" : "Copy Plan for WhatsApp"}
            </button>
            <button
              onClick={() => setInput(DEFAULT_SCENARIO)}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Baseline
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => setInput(p.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left transition hover:border-brand-600 hover:bg-brand-50"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <Sparkles className="h-3.5 w-3.5 text-brand-600" /> {p.label}
            </div>
            <div className="text-[11px] text-slate-600">{p.desc}</div>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-xs text-brand-950">
        <strong>{t("Live Outcome:", "Seedha Natija:")}</strong>{" "}
        {result.profit_unlocked >= 0
          ? t(
              `With these changes, your CM3 profit moves from ${formatINR(result.baseline_cm3)} to ${formatINR(result.simulated_cm3)} — unlocking +${formatINR(result.profit_unlocked)} extra profit!`,
              `In badlaavon se aapka asli munafa ${formatINR(result.baseline_cm3)} se badhkar ${formatINR(result.simulated_cm3)} ho sakta hai — yaani +${formatINR(result.profit_unlocked)} extra bachenge!`,
            )
          : t(
              `These settings lower CM3 from ${formatINR(result.baseline_cm3)} to ${formatINR(result.simulated_cm3)} (${formatINR(result.profit_unlocked)}). Try pausing loss-making ads first.`,
              `In settings se munafa ${formatINR(result.baseline_cm3)} se ghatkar ${formatINR(result.simulated_cm3)} reh jayega. Pehle loss wale ads band karke dekho.`,
            )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t("Current CM3", "Abhi Ka Munafa")} helpKey="cm3" value={formatINR(result.baseline_cm3)} sublabel={formatPct(snap.summary.cm3_pct)} tone={result.baseline_cm3 >= 0 ? "profit" : "loss"} />
        <KpiCard label={t("New Simulated CM3", "Naya Munafa")} helpKey="cm3" value={formatINR(result.simulated_cm3)} sublabel={`Projected ${formatPct(result.projected_margin_pct)} margin`} tone={result.simulated_cm3 >= 0 ? "profit" : "loss"} badge="Live" />
        <KpiCard label="Profit Unlocked" value={`${result.profit_unlocked >= 0 ? "+" : ""}${formatINR(result.profit_unlocked)}`} sublabel="vs current period baseline" tone={result.profit_unlocked >= 0 ? "brand" : "loss"} />
        <KpiCard label="Simulated Ad Spend" value={formatINR(result.simulated_ad_spend)} sublabel={`${result.paused_sku_count} bleeding SKU(s) paused`} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <SectionCard className="xl:col-span-2" title="Business Levers" subtitle="Move any slider to recompute CM3 instantly">
          <div className="space-y-4 text-xs">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div>
                <div className="font-semibold text-slate-900">Auto-Pause Negative-CM3 Ads</div>
                <div className="text-[10px] text-slate-600">Zero ad spend on SKUs losing money at CM3</div>
              </div>
              <input
                id="sim-pause-negative"
                name="pause_negative_cm3_skus"
                type="checkbox"
                checked={input.pauseNegativeCm3Skus}
                onChange={(e) => setInput({ ...input, pauseNegativeCm3Skus: e.target.checked })}
                className="h-4 w-4 accent-brand-600"
              />
            </label>

            <div>
              <div className="mb-1 flex justify-between font-medium"><span>Remaining Ad Spend Change</span><span className="font-mono">{input.adSpendDeltaPct > 0 ? "+" : ""}{input.adSpendDeltaPct}%</span></div>
              <input id="sim-ad-spend-delta" name="ad_spend_delta_pct" type="range" aria-label="Remaining ad spend change percent" min={-50} max={50} step={5} value={input.adSpendDeltaPct} onChange={(e) => setInput({ ...input, adSpendDeltaPct: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium"><span>RTO Rate Reduction</span><span className="font-mono">−{input.rtoReductionPts} pts</span></div>
              <input id="sim-rto-reduction" name="rto_reduction_pts" type="range" aria-label="RTO rate reduction points" min={0} max={15} step={1} value={input.rtoReductionPts} onChange={(e) => setInput({ ...input, rtoReductionPts: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium"><span>Selling Price Adjustment</span><span className="font-mono">{input.priceDeltaPct > 0 ? "+" : ""}{input.priceDeltaPct}%</span></div>
              <input id="sim-price-delta" name="price_delta_pct" type="range" aria-label="Selling price adjustment percent" min={-10} max={20} step={1} value={input.priceDeltaPct} onChange={(e) => setInput({ ...input, priceDeltaPct: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium"><span>COGS Negotiation</span><span className="font-mono">{input.cogsDeltaPct > 0 ? "+" : ""}{input.cogsDeltaPct}%</span></div>
              <input id="sim-cogs-delta" name="cogs_delta_pct" type="range" aria-label="COGS negotiation percent" min={-20} max={10} step={1} value={input.cogsDeltaPct} onChange={(e) => setInput({ ...input, cogsDeltaPct: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium"><span>Recover Fee Overcharges</span><span className="font-mono">{input.recoverFeeOverchargesPct}%</span></div>
              <input id="sim-fee-recovery" name="recover_fee_overcharges_pct" type="range" aria-label="Recover fee overcharges percent" min={0} max={100} step={10} value={input.recoverFeeOverchargesPct} onChange={(e) => setInput({ ...input, recoverFeeOverchargesPct: Number(e.target.value) })} className="w-full accent-brand-600" />
            </div>
          </div>
        </SectionCard>

        <SectionCard className="xl:col-span-3" title="Baseline vs Simulated CM3 Impact Bridge" subtitle="Every lever computed strictly from real Analytics Zone baseline">
          <SimulatorBridgeChart data={chartData} />
          {result.paused_sku_codes.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px]">
              <span className="font-semibold text-slate-600">Paused bleeding SKUs:</span>
              {result.paused_sku_codes.map((code) => (
                <span key={code} className="rounded-md bg-loss-50 px-2 py-0.5 font-mono font-semibold text-loss-700">{code}</span>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
