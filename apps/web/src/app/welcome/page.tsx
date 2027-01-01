"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Database, FileSpreadsheet, Lock, ShieldCheck, Sparkles } from "lucide-react";
import type { AnalyticsSnapshot, ReconciliationSummary } from "@/types/stockpilot";
import { computeBusinessHealthScore } from "@/lib/engine/health-score";
import { formatINR, formatPct } from "@/lib/format";

const AREAS = [
  { num: "01", href: "/sales", title: "Sales Analytics", desc: "Orders, AOV, top SKUs, channel mix & prepaid vs COD trends." },
  { num: "02", href: "/profitability", title: "Expense & Profit (CM1–CM3)", desc: "Exact unit economics across COGS, shipping, fees, ads & Min ROAS." },
  { num: "03", href: "/inventory", title: "Inventory & Reorder PO", desc: "Multi-outlet stock cover, slow-movers & 1-click supplier PO CSV." },
  { num: "04", href: "/reconciliation", title: "Fee & Payout Reconciliation", desc: "Expected vs charged fees, overdue payouts & 1-click claim tickets." },
  { num: "05", href: "/insights", title: "BI, Q&A & WhatsApp Brief", desc: "Zero-hallucination Ask StockPilot + founder WhatsApp summary." },
];

const STEPS = [
  "Business Data (Amazon, Flipkart, Myntra, Shopify, Tally/Excel)",
  "Data Collection (Direct .xlsx & CSV uploads + auto header mapping)",
  "Data Cleaning (SHA-256 dedupe + Error Report CSV — zero silent drop)",
  "Data Analysis (CM1/CM2/CM3, RTO/COD, Fee Variance & Health Score)",
  "Dashboards & CA Exports (single source of truth totals)",
  "BI, Claim Tickets & Profit Simulator (recover cash immediately)",
];

const TRUST_PILLARS = [
  { icon: Database, title: "Neon PostgreSQL 3-Zone", desc: "Raw / Cleaned / Analytics schemas with Row-Level Security." },
  { icon: Lock, title: "Private Blob + scrypt Auth", desc: "Original uploads in private Mumbai Blob; salted scrypt sessions." },
  { icon: FileSpreadsheet, title: "Exact Integer-Paise Math", desc: "Zero floating-point drift; Dashboard == CSV Export parity." },
  { icon: ShieldCheck, title: "DPDP Ready Portability", desc: "Full JSON workspace backup, audit logs & RBAC enforcement." },
];

export default function WelcomePage() {
  const [data, setData] = useState<{
    metric_version: string;
    period_start: string;
    period_end: string;
    summary: AnalyticsSnapshot["summary"];
    sku_profitability: AnalyticsSnapshot["sku_profitability"];
    reconciliation_summary: ReconciliationSummary;
  } | null>(null);

  useEffect(() => {
    fetch("/api/analytics/overview").then((r) => r.json()).then(setData).catch(() => undefined);
  }, []);

  const health = data && data.summary.total_orders > 0
    ? computeBusinessHealthScore({
        metric_version: data.metric_version,
        computed_at: "",
        period_start: data.period_start,
        period_end: data.period_end,
        summary: data.summary,
        sku_profitability: data.sku_profitability ?? [],
        channel_profitability: [],
        daily_trend: [],
        reconciliation_summary: data.reconciliation_summary,
        reconciliation_rows: [],
        leakage_exceptions: [],
        cac_metrics: { total_ad_spend: 0, attributed_revenue: 0, attributed_orders: 0, acquired_customers: 0, cac: null, roas: null, cm2_payback_ratio: null },
      })
    : null;

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl bg-slate-950 px-6 py-10 text-white sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300 ring-1 ring-sky-400/30">
          <Sparkles className="h-3 w-3" /> Operating Intelligence for Growing Indian Businesses
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
          Know exactly where your business earns money — and recover every rupee it silently leaks.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          StockPilot unifies Amazon, Flipkart, Myntra, Shopify, and Excel (.xlsx / CSV) files into one audited profitability engine: Net Sales, CM1/CM2/CM3, RTO/COD impact, fee disputes, Business Health Score, and grounded AI action plans.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/overview" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700">
            Open Live Dashboard <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-slate-100">
            Create Free Workspace
          </Link>
          <Link href="/simulator" className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800">
            Try What-If Profit Simulator
          </Link>
        </div>

        {data && (
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-800 pt-6 sm:grid-cols-4">
            <div><div className="text-[11px] text-slate-400">Net Realized Sales</div><div className="mt-0.5 font-mono text-lg font-semibold">{formatINR(data.summary.net_sales, true)}</div></div>
            <div><div className="text-[11px] text-slate-400">CM2 Margin</div><div className="mt-0.5 font-mono text-lg font-semibold text-emerald-400">{formatPct(data.summary.cm2_pct)}</div></div>
            <div><div className="text-[11px] text-slate-400">Recoverable Overcharges</div><div className="mt-0.5 font-mono text-lg font-semibold text-amber-300">{formatINR(data.reconciliation_summary.total_overcharge_inr)}</div></div>
            <div><div className="text-[11px] text-slate-400">Health Score</div><div className="mt-0.5 font-mono text-lg font-semibold text-sky-300">{health ? `${health.score}/100 (${health.grade})` : "Ready"}</div></div>
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Five Core Intelligence Areas</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {AREAS.map((a) => (
            <Link key={a.num} href={a.href} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-card transition duration-150 hover:border-brand-500">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-brand-600">{a.num}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-900">{a.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">6-Step Working Process</h2>
          <div className="space-y-2">
            {STEPS.map((step, i) => (
              <div key={step} className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-2.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-profit-600" />
                <span><strong>Step {i + 1}:</strong> {step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Production-Grade Security &amp; Trust</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TRUST_PILLARS.map((tp) => {
              const Icon = tp.icon;
              return (
                <div key={tp.title} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <Icon className="h-4 w-4 text-brand-600" />
                  <div className="mt-2 text-xs font-semibold text-slate-900">{tp.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{tp.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
