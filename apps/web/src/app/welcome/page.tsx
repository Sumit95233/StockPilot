"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { AnalyticsSnapshot } from "@/types/stockpilot";
import { formatINR, formatPct } from "@/lib/format";

const AREAS = [
  { num: "01", title: "Sales Analytics", desc: "Orders, AOV, top SKUs, channel mix & prepaid vs COD trends." },
  { num: "02", title: "Expense & Profit (CM1–CM3)", desc: "Exact unit economics across COGS, shipping, fees, and ads." },
  { num: "03", title: "Inventory Analytics", desc: "Multi-outlet stock cover, slow-movers & stockout risk (SME roadmap)." },
  { num: "04", title: "Transaction & Reconciliation", desc: "Expected vs charged marketplace fees, refunds & overdue payouts." },
  { num: "05", title: "Business Intelligence & AI", desc: "Zero-hallucination Ask StockPilot Q&A + prioritised leakage actions." },
];

const STEPS = [
  "Business Data (Amazon, Flipkart, Myntra, Shopify, Excel)",
  "Data Collection (5 standard CSV templates + auto-mapping)",
  "Data Cleaning (SHA-256 dedupe + Error Report CSV)",
  "Data Analysis (CM1/CM2/CM3, RTO/COD, Fee Reconciliation)",
  "Dashboard & Exports (single source of truth totals)",
  "BI, Alerts & Profit Simulator (take action immediately)",
];

export default function WelcomePage() {
  const [snap, setSnap] = useState<AnalyticsSnapshot["summary"] | null>(null);
  useEffect(() => { fetch("/api/analytics/overview").then((r) => r.json()).then((d) => setSnap(d.summary)); }, []);

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl bg-slate-950 px-8 py-12 text-white">
        <span className="inline-block rounded-full bg-brand-600/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300 ring-1 ring-sky-400/30">
          Operating Intelligence for Growing Indian Businesses
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
          Know exactly where your business earns money — and where it silently leaks it.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          StockPilot unifies Amazon, Flipkart, Myntra, Shopify, and Excel exports into one audited profitability ledger: Net Sales, CM1, CM2, CM3, RTO/COD impact, fee disputes, and grounded AI action recommendations.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/overview" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700">
            Open Live Dashboard <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/simulator" className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800">
            Try What-If Profit Simulator
          </Link>
          <Link href="/uploads" className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-900">
            Upload Your CSVs
          </Link>
        </div>

        {snap && (
          <div className="mt-8 grid grid-cols-2 gap-3 border-t border-slate-800 pt-6 sm:grid-cols-4">
            <div><div className="text-[11px] text-slate-400">Demo Orders Loaded</div><div className="mt-0.5 font-mono text-lg font-semibold">{snap.total_orders}</div></div>
            <div><div className="text-[11px] text-slate-400">Net Realized Sales</div><div className="mt-0.5 font-mono text-lg font-semibold">{formatINR(snap.net_sales, true)}</div></div>
            <div><div className="text-[11px] text-slate-400">CM2 Margin</div><div className="mt-0.5 font-mono text-lg font-semibold text-emerald-400">{formatPct(snap.cm2_pct)}</div></div>
            <div><div className="text-[11px] text-slate-400">Leakage Detected</div><div className="mt-0.5 font-mono text-lg font-semibold text-rose-400">{formatINR(snap.rto_cod_impact, true)}</div></div>
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">Five Core Intelligence Areas</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {AREAS.map((a) => (
            <div key={a.num} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="font-mono text-xs font-semibold text-brand-600">{a.num}</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{a.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">6-Step Working Process</h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step} className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-profit-600" />
              <span><strong>Step {i + 1}:</strong> {step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
