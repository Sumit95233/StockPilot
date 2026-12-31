"use client";

import React, { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import type { AnalyticsSnapshot, ChannelProfitabilityRow, LeakageException, WorkspaceConfig } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import { LoadingState } from "@/components/ui/primitives";

export default function PrintableReportPage() {
  const [data, setData] = useState<{
    config: WorkspaceConfig;
    period_start: string;
    period_end: string;
    summary: AnalyticsSnapshot["summary"];
    channel_profitability: ChannelProfitabilityRow[];
    top_leakage: LeakageException[];
  } | null>(null);

  useEffect(() => { fetch("/api/analytics/overview").then((r) => r.json()).then(setData); }, []);
  if (!data) return <LoadingState label="Preparing printable summary..." />;
  const s = data.summary;

  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 print:border-0 print:p-0">
      <div className="mb-6 flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-700">StockPilot • Profitability Report v1.0</div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{data.config.name}</h1>
          <p className="text-xs text-slate-500">Period: {data.period_start} to {data.period_end} • Tax Basis: {data.config.tax_basis}</p>
        </div>
        <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white print:hidden hover:bg-slate-800">
          <Printer className="h-3.5 w-3.5" /> Print / Save PDF
        </button>
      </div>

      <table className="mb-6 w-full text-xs tabular-nums">
        <thead className="border-b border-slate-300 text-left uppercase text-slate-500">
          <tr><th className="py-2">Metric</th><th className="py-2 text-right">Amount (INR)</th><th className="py-2 text-right">Notes</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr><td className="py-1.5">Gross Sales</td><td className="py-1.5 text-right font-mono">{formatINR(s.gross_sales)}</td><td className="py-1.5 text-right text-slate-500">{s.total_orders} orders</td></tr>
          <tr><td className="py-1.5">Discounts + Cancels + Refunds</td><td className="py-1.5 text-right font-mono text-loss-700">−{formatINR(s.discounts + s.cancellations + s.refunds)}</td><td className="py-1.5 text-right text-slate-500">Consistent rules</td></tr>
          <tr className="font-semibold"><td className="py-2">Net Sales</td><td className="py-2 text-right font-mono">{formatINR(s.net_sales)}</td><td className="py-2 text-right text-slate-500">Realized</td></tr>
          <tr><td className="py-1.5">COGS (Product Cost)</td><td className="py-1.5 text-right font-mono">−{formatINR(s.cogs)}</td><td className="py-1.5 text-right text-slate-500">{s.cogs_incomplete ? "Incomplete SKUs" : "Complete"}</td></tr>
          <tr className="font-semibold"><td className="py-2">CM1 (Product Margin)</td><td className="py-2 text-right font-mono">{formatINR(s.cm1)}</td><td className="py-2 text-right">{formatPct(s.cm1_pct)}</td></tr>
          <tr><td className="py-1.5">Fulfilment, Shipping, Packaging &amp; Fees</td><td className="py-1.5 text-right font-mono">−{formatINR(s.variable_fees)}</td><td className="py-1.5 text-right text-slate-500">Incl. reverse fees</td></tr>
          <tr className="font-semibold"><td className="py-2">CM2 (After Channel Fees)</td><td className="py-2 text-right font-mono">{formatINR(s.cm2)}</td><td className="py-2 text-right">{formatPct(s.cm2_pct)}</td></tr>
          <tr><td className="py-1.5">Advertising / Acquisition Spend</td><td className="py-1.5 text-right font-mono">−{formatINR(s.ad_spend)}</td><td className="py-1.5 text-right text-slate-500">Direct + allocated</td></tr>
          <tr className="border-t-2 border-slate-900 font-bold"><td className="py-2">CM3 (Net Contribution)</td><td className="py-2 text-right font-mono">{formatINR(s.cm3)}</td><td className="py-2 text-right">{formatPct(s.cm3_pct)}</td></tr>
        </tbody>
      </table>

      <h2 className="mb-2 text-sm font-semibold text-slate-900">Channel Breakdown</h2>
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

      <h2 className="mb-2 text-sm font-semibold text-slate-900">Top Priority Leakage Actions</h2>
      <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-700">
        {data.top_leakage.slice(0, 5).map((ex) => (
          <li key={ex.id}><strong>[{ex.severity.toUpperCase()}]</strong> {ex.what_happened} — <em>{ex.recommended_action}</em></li>
        ))}
      </ol>
    </div>
  );
}
