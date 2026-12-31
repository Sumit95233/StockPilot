"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { ReconStatus, ReconciliationRow, ReconciliationSummary } from "@/types/stockpilot";
import { formatChannel, formatINR } from "@/lib/format";
import { KpiCard, LoadingState, PageHeader, ReconBadge, SectionCard } from "@/components/ui/primitives";

const TABS: { key: "ALL" | ReconStatus; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "OVERCHARGED", label: "Overcharged" },
  { key: "REFUND_MISMATCH", label: "Refund Mismatch" },
  { key: "PENDING_SETTLEMENT", label: "Pending SLA" },
  { key: "ORPHAN_SETTLEMENT", label: "Orphan Payout" },
  { key: "UNDERCHARGED", label: "Undercharged" },
  { key: "MATCHED", label: "Matched" },
];

export default function ReconciliationPage() {
  const [data, setData] = useState<{ summary: ReconciliationSummary; rows: ReconciliationRow[] } | null>(null);
  const [tab, setTab] = useState<"ALL" | ReconStatus>("ALL");

  useEffect(() => { fetch("/api/reconciliation").then((r) => r.json()).then(setData); }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    return tab === "ALL" ? data.rows : data.rows.filter((r) => r.status === tab);
  }, [data, tab]);

  if (!data) return <LoadingState />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 4 • Transaction & Reconciliation"
        title="Fee & Bank Settlement Reconciliation"
        description="Expected marketplace fees vs settlement-charged fees, refund deductions, TCS/TDS cash-flow lines, and overdue payouts."
        actions={
          <a href="/api/reports/export?type=claims" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
            <Download className="h-3.5 w-3.5" /> Export Claim Pack CSV
          </a>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Overcharges" value={formatINR(s.total_overcharge_inr)} sublabel={`${s.overcharged_count} orders above tolerance`} tone="loss" />
        <KpiCard label="Net Fee Variance" value={formatINR(s.net_fee_variance)} sublabel={`Charged ${formatINR(s.total_charged_fee, true)} vs Exp ${formatINR(s.total_expected_fee, true)}`} tone={s.net_fee_variance > 0 ? "loss" : "profit"} />
        <KpiCard label="Pending Payout Gap" value={formatINR(s.pending_payout_inr)} sublabel={`${s.pending_settlement_count} orders past SLA`} tone="warn" />
        <KpiCard label="Actual Bank Payout" value={formatINR(s.total_actual_payout)} sublabel={`TCS/TDS ${formatINR(s.total_tcs_tds)} (cash-flow)`} tone="brand" />
      </div>

      <SectionCard
        title="Order-Level Reconciliation Ledger"
        subtitle={`${s.matched_count} matched • ${s.refund_mismatch_count} refund mismatch • ${s.orphan_settlement_count} orphan payout`}
        action={
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  tab === t.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 pr-3">Order / Settlement</th>
                <th className="px-2 py-2">Channel</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-right">Exp. Fee</th>
                <th className="px-2 py-2 text-right">Charged</th>
                <th className="px-2 py-2 text-right">Variance</th>
                <th className="px-2 py-2 text-right">Actual Payout</th>
                <th className="py-2 pl-2">UTR Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((r) => (
                <tr key={`${r.order_id}-${r.settlement_id ?? "pending"}`} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="font-mono text-[11px] font-semibold text-slate-900">{r.order_id}</div>
                    <div className="text-[10px] text-slate-500">{r.settlement_id ?? "Unsettled"} • {r.match_level}</div>
                  </td>
                  <td className="px-2 py-2.5">{formatChannel(r.channel)}</td>
                  <td className="px-2 py-2.5"><ReconBadge status={r.status} /></td>
                  <td className="px-2 py-2.5 text-right font-mono">{formatINR(r.expected_fee)}</td>
                  <td className="px-2 py-2.5 text-right font-mono">{formatINR(r.charged_fee)}</td>
                  <td className={`px-2 py-2.5 text-right font-mono font-semibold ${r.fee_variance > 0 ? "text-loss-700" : r.fee_variance < 0 ? "text-brand-700" : "text-slate-500"}`}>
                    {formatINR(r.fee_variance)}
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono">{formatINR(r.actual_payout)}</td>
                  <td className="py-2.5 pl-2 font-mono text-[10px] text-slate-500">{r.utr_reference || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
