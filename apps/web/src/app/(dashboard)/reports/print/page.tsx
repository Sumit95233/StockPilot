"use client";

import React, { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, LeakageException, ReconciliationSummary, SkuProfitabilityRow, WorkspaceConfig } from "@/types/stockpilot";
import { computeBusinessHealthScore } from "@/lib/engine/health-score";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/ui/primitives";

export default function PrintableReportPage() {
  const [data, setData] = useState<{
    config: WorkspaceConfig;
    metric_version: string;
    computed_at: string;
    period_start: string;
    period_end: string;
    summary: AnalyticsSnapshot["summary"];
    sku_profitability: SkuProfitabilityRow[];
    channel_profitability: ChannelProfitabilityRow[];
    reconciliation_summary: ReconciliationSummary;
    top_leakage: LeakageException[];
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    fetch("/api/analytics/overview", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load audit report (${r.status})`);
        return r.json();
      })
      .then((d) => { if (!ctrl.signal.aborted) setData(d); })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not prepare printable audit report");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  if (error) return <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState label="Preparing CA / Board audit summary..." />;
  const s = data.summary;
  const r = data.reconciliation_summary;
  const health = computeBusinessHealthScore({
    metric_version: data.metric_version ?? "1.0",
    computed_at: data.computed_at ?? "",
    period_start: data.period_start,
    period_end: data.period_end,
    summary: s,
    sku_profitability: data.sku_profitability ?? [],
    channel_profitability: data.channel_profitability,
    daily_trend: [],
    reconciliation_summary: r,
    reconciliation_rows: [],
    leakage_exceptions: data.top_leakage,
    cac_metrics: { total_ad_spend: s.ad_spend, attributed_revenue: 0, attributed_orders: 0, acquired_customers: 0, cac: null, roas: null, cm2_payback_ratio: null },
  });

  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 print:border-0 print:p-0">
      <div className="mb-6 flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-700">StockPilot • CA &amp; Board Audit Pack (Spec v{data.metric_version ?? "1.0"})</div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{data.config.name}</h1>
          <p className="text-xs text-slate-500">
            Period: {data.period_start} to {data.period_end} • Tax Basis: {data.config.tax_basis} • Currency: INR
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-slate-300 px-3 py-1.5 text-center">
            <div className="text-[9px] font-semibold uppercase text-slate-500">Health Score</div>
            <div className="font-mono text-sm font-bold text-slate-900">{health.score}/100 ({health.grade})</div>
          </div>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white print:hidden hover:bg-slate-800">
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">1. Contribution Margin P&amp;L Bridge</h2>
      <table className="mb-6 w-full text-xs tabular-nums">
        <thead className="border-b border-slate-300 text-left uppercase text-slate-500">
          <tr><th className="py-1.5">Metric</th><th className="py-1.5 text-right">Amount (INR)</th><th className="py-1.5 text-right">Notes</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr><td className="py-1.5">Gross Sales</td><td className="py-1.5 text-right font-mono">{formatINR(s.gross_sales)}</td><td className="py-1.5 text-right text-slate-500">{s.total_orders} orders</td></tr>
          <tr><td className="py-1.5">Discounts + Cancels + Refunds</td><td className="py-1.5 text-right font-mono text-loss-700">−{formatINR(s.discounts + s.cancellations + s.refunds)}</td><td className="py-1.5 text-right text-slate-500">Consistent rules</td></tr>
          <tr className="font-semibold"><td className="py-1.5">Net Sales</td><td className="py-1.5 text-right font-mono">{formatINR(s.net_sales)}</td><td className="py-1.5 text-right text-slate-500">Realized</td></tr>
          <tr><td className="py-1.5">COGS (Product Cost)</td><td className="py-1.5 text-right font-mono">−{formatINR(s.cogs)}</td><td className="py-1.5 text-right text-slate-500">{s.cogs_incomplete ? "Incomplete SKUs" : "Complete"}</td></tr>
          <tr className="font-semibold"><td className="py-1.5">CM1 (Product Margin)</td><td className="py-1.5 text-right font-mono">{formatINR(s.cm1)}</td><td className="py-1.5 text-right">{formatPct(s.cm1_pct)}</td></tr>
          <tr><td className="py-1.5">Fulfilment, Shipping, Packaging &amp; Fees</td><td className="py-1.5 text-right font-mono">−{formatINR(s.variable_fees)}</td><td className="py-1.5 text-right text-slate-500">Incl. reverse fees</td></tr>
          <tr className="font-semibold"><td className="py-1.5">CM2 (After Channel Fees)</td><td className="py-1.5 text-right font-mono">{formatINR(s.cm2)}</td><td className="py-1.5 text-right">{formatPct(s.cm2_pct)}</td></tr>
          <tr><td className="py-1.5">Advertising / Acquisition Spend</td><td className="py-1.5 text-right font-mono">−{formatINR(s.ad_spend)}</td><td className="py-1.5 text-right text-slate-500">Direct + allocated</td></tr>
          <tr className="border-t-2 border-slate-900 font-bold"><td className="py-2">CM3 (Net Contribution)</td><td className="py-2 text-right font-mono">{formatINR(s.cm3)}</td><td className="py-2 text-right">{formatPct(s.cm3_pct)}</td></tr>
        </tbody>
      </table>

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">2. Channel Breakdown</h2>
      <table className="mb-6 w-full text-xs tabular-nums">
        <thead className="border-b border-slate-300 text-left uppercase text-slate-500">
          <tr><th className="py-1.5">Channel</th><th className="py-1.5 text-right">Orders</th><th className="py-1.5 text-right">Net Sales</th><th className="py-1.5 text-right">CM3</th><th className="py-1.5 text-right">RTO %</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.channel_profitability.map((c) => (
            <tr key={c.channel}>
              <td className="py-1.5">{formatChannel(c.channel)}</td>
              <td className="py-1.5 text-right">{c.total_orders}</td>
              <td className="py-1.5 text-right font-mono">{formatINR(c.net_sales)}</td>
              <td className="py-1.5 text-right font-mono">{c.cm3 === null ? "COGS missing" : formatINR(c.cm3)}</td>
              <td className="py-1.5 text-right">{formatPct(c.rto_rate_pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">3. Reconciliation &amp; Cash-Flow Audit</h2>
      <div className="mb-6 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 p-2.5"><div className="text-[10px] text-slate-500">Overcharged Fees</div><div className="font-mono font-semibold text-loss-700">{formatINR(r.total_overcharge_inr)}</div><div className="text-[10px] text-slate-600">{r.overcharged_count} orders</div></div>
        <div className="rounded-lg border border-slate-200 p-2.5"><div className="text-[10px] text-slate-500">Pending Payout Gap</div><div className="font-mono font-semibold text-warn-700">{formatINR(r.pending_payout_inr)}</div><div className="text-[10px] text-slate-600">{r.pending_settlement_count} past SLA</div></div>
        <div className="rounded-lg border border-slate-200 p-2.5"><div className="text-[10px] text-slate-500">TCS/TDS Withholding</div><div className="font-mono font-semibold text-slate-900">{formatINR(r.total_tcs_tds)}</div><div className="text-[10px] text-slate-600">Cash-flow timing</div></div>
        <div className="rounded-lg border border-slate-200 p-2.5"><div className="text-[10px] text-slate-500">Actual Bank Payout</div><div className="font-mono font-semibold text-profit-700">{formatINR(r.total_actual_payout)}</div><div className="text-[10px] text-slate-600">{r.matched_count} matched</div></div>
      </div>

      {data.sku_profitability && data.sku_profitability.length > 0 && (
        <>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">4. SKU Unit Economics (Top 10 by Impact)</h2>
          <table className="mb-6 w-full text-xs tabular-nums">
            <thead className="border-b border-slate-300 text-left uppercase text-slate-500">
              <tr><th className="py-1.5">SKU</th><th className="py-1.5 text-right">Net Sales</th><th className="py-1.5 text-right">CM1</th><th className="py-1.5 text-right">CM2</th><th className="py-1.5 text-right">CM3</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.sku_profitability.slice(0, 10).map((sku) => (
                <tr key={sku.sku}>
                  <td className="py-1 font-mono text-[11px]">{sku.sku} <span className="font-sans text-slate-500">— {sku.product_name}</span></td>
                  <td className="py-1 text-right font-mono">{formatINR(sku.net_sales)}</td>
                  <td className="py-1 text-right font-mono">{formatINR(sku.cm1)}</td>
                  <td className="py-1 text-right font-mono">{formatINR(sku.cm2)}</td>
                  <td className={`py-1 text-right font-mono font-semibold ${sku.cm3 !== null && sku.cm3 < 0 ? "text-loss-700" : ""}`}>{formatINR(sku.cm3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">5. Top Priority Leakage Actions</h2>
      <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-700">
        {data.top_leakage.slice(0, 5).map((ex) => (
          <li key={ex.id}><strong>[{ex.severity.toUpperCase()}]</strong> {ex.what_happened} — <em>{ex.recommended_action}</em></li>
        ))}
      </ol>

      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-600">
        <span>Generated by StockPilot Profitability OS (Exact integer-paise math)</span>
        <span className="font-mono">Computed: {data.computed_at ? data.computed_at.slice(0, 19).replace("T", " ") + " UTC" : "live"}</span>
      </div>
    </div>
  );
}
