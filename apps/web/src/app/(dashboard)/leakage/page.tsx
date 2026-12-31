"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import type { LeakageException } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "@/lib/format";
import type { RtoRiskSummary } from "@/lib/engine/rto-risk";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard, SeverityBadge } from "@/components/ui/primitives";

function resolveActionLink(code: string): { href: string; label: string } {
  if (/FEE|SETTLEMENT|REFUND_MISMATCH|ORPHAN/.test(code)) return { href: "/reconciliation", label: "Raise Claim Ticket" };
  if (/COGS|UNMATCHED/.test(code)) return { href: "/uploads", label: "Upload SKU Costs" };
  if (/SKU|MARGIN/.test(code)) return { href: "/profitability", label: "Inspect SKU" };
  return { href: "/simulator", label: "Simulate Fix" };
}

export default function LeakagePage() {
  const { t } = useLanguage();
  const [exceptions, setExceptions] = useState<LeakageException[] | null>(null);
  const [filter, setFilter] = useState<string>("ALL");
  const [openOnly, setOpenOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [rtoRisk, setRtoRisk] = useState<RtoRiskSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    Promise.all([
      fetch("/api/alerts", { signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error(`Failed to load alerts (${r.status})`);
        return r.json();
      }),
      fetch("/api/analytics/rto-risk", { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([alertsRes, riskRes]) => {
        if (ctrl.signal.aborted) return;
        setExceptions(alertsRes.alerts);
        if (riskRes) setRtoRisk(riskRes);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load leakage alerts");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  async function toggleAck(id: string, ack: boolean) {
    const res = await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, acknowledged: ack }),
    });
    const d = await res.json();
    setExceptions(d.alerts);
  }

  const visible = useMemo(() => {
    if (!exceptions) return [];
    const q = search.trim().toLowerCase();
    return exceptions.filter((e) => {
      if (filter !== "ALL" && e.code !== filter) return false;
      if (openOnly && e.acknowledged) return false;
      if (q && !`${e.code} ${e.entity_id} ${e.what_happened} ${e.recommended_action}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exceptions, filter, openOnly, search]);

  if (error) return <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!exceptions) return <LoadingState />;
  const open = exceptions.filter((e) => !e.acknowledged);
  const totalImpact = open.reduce((a, e) => a + e.estimated_impact, 0);
  const codes = ["ALL", ...Array.from(new Set(exceptions.map((e) => e.code)))];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profitability Protection"
        title={t("Loss Alerts & Fixes", "Kaha Paisa Doob Raha Hai — Loss Alerts")}
        description="Every negative-margin SKU, RTO hotspot, fee overcharge, refund mismatch, and overdue payout — ranked by INR impact × severity."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Open Exceptions" value={String(open.length)} sublabel={`${exceptions.length - open.length} acknowledged`} tone={open.length > 0 ? "loss" : "profit"} />
        <KpiCard label={t("Open Loss Impact", "Kul Nuksan Risk")} helpKey="rto" value={formatINR(totalImpact)} sublabel="Sum across unacknowledged items" tone="loss" />
        <KpiCard label="Critical Severity" value={String(open.filter((e) => e.severity === "critical").length)} tone="loss" />
        <KpiCard label="High Severity" value={String(open.filter((e) => e.severity === "high").length)} tone="warn" />
      </div>

      <div className="rounded-xl border border-warn-200 bg-warn-50/70 px-4 py-3 text-xs text-warn-900"><strong>{t("Priority Tip:", "Kise Pehle Theek Karein:")}</strong> {t("Start from CRITICAL (red) items at the top — they cost you the most ₹ right now. Click the blue button on any alert to fix it directly.", "Upar wale lal (CRITICAL) alert pehle theek karo — sabse zyada ₹ wahi doob raha hai. Seedha neele button se action lo.")}</div>

      {rtoRisk && rtoRisk.matrix.length > 0 && (
        <SectionCard
          title="COD vs Prepaid RTO Risk Matrix"
          subtitle={`COD RTO ${formatPct(rtoRisk.cod_rto_rate_pct)} vs Prepaid RTO ${formatPct(rtoRisk.prepaid_rto_rate_pct)} — pinpoint high-risk payment modes`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Channel</th>
                  <th className="px-2 py-2">Payment Mode</th>
                  <th className="px-2 py-2 text-right">Shipped</th>
                  <th className="px-2 py-2 text-right">RTO Orders</th>
                  <th className="px-2 py-2 text-right">RTO Rate</th>
                  <th className="px-2 py-2 text-right">Return Rate</th>
                  <th className="py-2 pl-2">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {rtoRisk.matrix.map((row) => (
                  <tr key={`${row.channel}-${row.payment_mode}`} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-medium text-slate-900">{formatChannel(row.channel)}</td>
                    <td className="px-2 py-2 uppercase text-slate-600">{row.payment_mode}</td>
                    <td className="px-2 py-2 text-right">{row.shipped_orders}</td>
                    <td className="px-2 py-2 text-right">{row.rto_orders}</td>
                    <td className="px-2 py-2 whitespace-nowrap text-right font-mono font-semibold">{formatPct(row.rto_rate_pct)}</td>
                    <td className="px-2 py-2 whitespace-nowrap text-right font-mono">{formatPct(row.return_rate_pct)}</td>
                    <td className="py-2 pl-2">
                      <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${row.risk_level === "HIGH" ? "bg-loss-50 text-loss-700" : row.risk_level === "MEDIUM" ? "bg-warn-50 text-warn-700" : "bg-profit-50 text-profit-700"}`}>
                        {row.risk_level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      <SectionCard
        title={`Prioritised Exception Queue (${visible.length})`}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="relative">
              <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-slate-400" />
              <input id="leakage-search" name="leakage_search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search exceptions by SKU, code, or reason" placeholder="Search SKU / reason..." className="w-40 rounded-md border border-slate-200 bg-slate-50 py-1 pl-7 pr-2 text-[11px] outline-none focus:border-brand-600 focus:bg-white" />
            </label>
            <button onClick={() => setOpenOnly(!openOnly)} className={`rounded-md border px-2.5 py-1 text-[10px] font-semibold ${openOnly ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-600"}`}>
              {openOnly ? "Open Only ✓" : "Show Open Only"}
            </button>
            {codes.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${filter === c ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {c === "ALL" ? "ALL" : c.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        }
      >
        <div className="space-y-3">
          {visible.map((ex) => {
            const action = resolveActionLink(ex.code);
            return (
              <div key={ex.id} className={`rounded-xl border p-4 transition ${ex.acknowledged ? "border-slate-200 bg-slate-50 opacity-70" : "border-slate-200 bg-white"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={ex.severity} />
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">{ex.code}</span>
                    <span className="text-xs text-slate-500">{ex.entity_type}: <strong className="font-mono text-slate-800">{ex.entity_id}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-loss-700">{formatINR(ex.estimated_impact)}</span>
                    <button
                      onClick={() => toggleAck(ex.id, !ex.acknowledged)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        ex.acknowledged ? "border-profit-600/30 bg-profit-50 text-profit-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {ex.acknowledged ? "Resolved" : "Mark Seen"}
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{ex.what_happened}</p>
                <p className="mt-1 text-xs text-slate-600"><strong>Why:</strong> {ex.why_it_happened}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-brand-700"><strong>Action:</strong> {ex.recommended_action}</p>
                  <Link href={action.href} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100">
                    {action.label} <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })}
          {visible.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">No exceptions match the current filter.</div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
