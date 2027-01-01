"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Mail, Search, X } from "lucide-react";
import type { ReconStatus, ReconciliationRow, ReconciliationSummary } from "@/types/stockpilot";
import { buildDisputeTicket } from "@/lib/engine/disputes";
import { formatChannel, formatINR } from "@/lib/format";
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import dynamic from "next/dynamic";

const ReconChartSkel = () => <div className="h-56 w-full animate-pulse rounded-lg bg-slate-100" aria-hidden="true" />;
const ReconStatusChart = dynamic(() => import("@/components/charts/BreakdownCharts").then((m) => m.ReconStatusChart), { ssr: false, loading: ReconChartSkel });
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, ReconBadge, SectionCard } from "@/components/ui/primitives";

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
  const { t } = useLanguage();
  const [data, setData] = useState<{ available_channels: string[]; period_end?: string; summary: ReconciliationSummary; rows: ReconciliationRow[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [workspaceName, setWorkspaceName] = useState("StockPilot Merchant");
  const [tab, setTab] = useState<"ALL" | ReconStatus>("ALL");
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });
  const [search, setSearch] = useState("");
  const [ticketRow, setTicketRow] = useState<ReconciliationRow | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoadError(null);
    fetch(`/api/reconciliation${buildFilterQuery(filter)}`, { signal: ctrl.signal })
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

  useEffect(() => {
    fetch("/api/workspaces").then((r) => r.json()).then((d) => {
      if (d?.config?.name) setWorkspaceName(String(d.config.name));
    }).catch(() => undefined);
  }, []);

  const tabCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: 0 };
    if (!data) return map;
    map.ALL = data.rows.length;
    for (const r of data.rows) {
      map[r.status] = (map[r.status] ?? 0) + 1;
    }
    return map;
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.rows.filter((r) => {
      if (tab !== "ALL" && r.status !== tab) return false;
      if (q && !`${r.order_id} ${r.settlement_id ?? ""} ${r.utr_reference}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, tab, search]);

  const activeTicket = useMemo(() => (ticketRow ? buildDisputeTicket(ticketRow, workspaceName) : null), [ticketRow, workspaceName]);

  async function copyTicket() {
    if (!activeTicket) return;
    await navigator.clipboard.writeText(`Subject: ${activeTicket.subject}\n\n${activeTicket.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (loadError) return <ErrorState title={t("Could not load reconciliation ledger", "Fees & payout data load nahi ho paya")} body={`Error: ${loadError}`} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 4 • Transaction & Reconciliation"
        title={t("Fees & Bank Payout Check", "Marketplace Fees & Bank Payout")}
        description="Expected marketplace fees vs settlement-charged fees, refund deductions, TCS/TDS cash-flow lines, and 1-click seller claim tickets."
        actions={
          <a href={`/api/reports/export?type=claims${buildFilterQuery(filter) ? "&" + buildFilterQuery(filter).slice(1) : ""}`} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
            <Download className="h-3.5 w-3.5" /> Export Claim Pack CSV
          </a>
        }
      />

      <FilterBar value={filter} channels={data.available_channels ?? []} anchorDate={data.period_end || undefined} onChange={setFilter} />

      {s.total_overcharge_inr > 0 && (
        <div className="rounded-xl border border-loss-200 bg-loss-50 px-4 py-3 text-xs text-loss-900">
          <strong>{t("Recoverable Cash Alert:", "Wapas Milne Wala Paisa:")}</strong>{" "}
          {t(
            `Marketplaces overcharged ${formatINR(s.total_overcharge_inr)} across ${s.overcharged_count} order(s). Click "Claim Ticket" in the table below to copy a ready-to-send dispute message!`,
            `Marketplaces ne ${s.overcharged_count} orders pe ${formatINR(s.total_overcharge_inr)} zyada kaate hain! Neeche "Claim Ticket" button dabao aur seedha support ko message bhej do.`,
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={t("Total Overcharges", "Zyada Kati Fee")} helpKey="fee_variance" value={formatINR(s.total_overcharge_inr)} sublabel={`${s.overcharged_count} orders above tolerance`} tone="loss" />
        <KpiCard label={t("Net Fee Variance", "Fee Ka Antar")} helpKey="fee_variance" value={formatINR(s.net_fee_variance)} sublabel={`Charged ${formatINR(s.total_charged_fee, true)} vs Exp ${formatINR(s.total_expected_fee, true)}`} tone={s.net_fee_variance > 0 ? "loss" : "profit"} />
        <KpiCard label={t("Pending Payout Gap", "Atka Hua Paisa")} helpKey="pending_sla" value={formatINR(s.pending_payout_inr)} sublabel={`${s.pending_settlement_count} orders past SLA`} tone="warn" />
        <KpiCard label={t("Actual Bank Payout", "Bank Mein Aaya Paisa")} helpKey="tcs_tds" value={formatINR(s.total_actual_payout)} sublabel={`TCS/TDS ${formatINR(s.total_tcs_tds)} (cash-flow)`} tone="brand" />
      </div>

      <SectionCard title="Reconciliation Status Distribution" subtitle="Count of orders/payouts by matching outcome">
        <ReconStatusChart summary={s} />
      </SectionCard>

      <SectionCard
        title="Order-Level Reconciliation Ledger"
        subtitle={`${s.matched_count} matched • ${s.refund_mismatch_count} refund mismatch • ${s.orphan_settlement_count} orphan payout`}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="relative"><Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-slate-400" /><input id="recon-search" name="recon_search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search Order ID, Settlement ID, or UTR"
              placeholder="Order / UTR..." className="w-36 rounded-md border border-slate-200 bg-slate-50 py-1 pl-7 pr-2 text-[11px] outline-none focus:border-brand-600 focus:bg-white" /></label>
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  tab === t.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label} <span className={tab === t.key ? "text-slate-300" : "text-slate-600"}>({tabCounts[t.key] ?? 0})</span>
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
                <th className="px-2 py-2">UTR Ref</th>
                <th className="py-2 pl-2 text-right">Dispute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((r) => {
                const actionable = r.status === "OVERCHARGED" || r.status === "REFUND_MISMATCH" || r.status === "PENDING_SETTLEMENT" || r.status === "ORPHAN_SETTLEMENT";
                return (
                  <tr key={`${r.order_id}-${r.settlement_id ?? "pending"}`} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono text-[11px] font-semibold text-slate-900">{r.order_id}</div>
                      <div className="text-[10px] text-slate-500">{r.settlement_id ?? "Unsettled"} • {r.match_level}</div>
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">{formatChannel(r.channel)}</td>
                    <td className="px-2 py-2.5"><ReconBadge status={r.status} /></td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(r.expected_fee)}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(r.charged_fee)}</td>
                    <td className={`px-2 py-2.5 whitespace-nowrap text-right font-mono font-semibold ${r.fee_variance > 0 ? "text-loss-700" : r.fee_variance < 0 ? "text-brand-700" : "text-slate-500"}`}>
                      {formatINR(r.fee_variance)}
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-right font-mono">{formatINR(r.actual_payout)}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap font-mono text-[10px] text-slate-500">{r.utr_reference || "—"}</td>
                    <td className="py-2.5 pl-2 text-right">
                      {actionable ? (
                        <button
                          type="button"
                          onClick={() => { setCopied(false); setTicketRow(r); }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-brand-200 bg-brand-50 px-2 py-1 text-[10px] font-semibold text-brand-700 hover:bg-brand-100"
                        >
                          <Mail className="h-3 w-3" /> Claim Ticket
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={9} className="py-8 text-center text-xs text-slate-500">{t("No records match your filter. Try clicking All.", "Is filter mein koi record nahi hai — All button dabao.")}</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {ticketRow && activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={() => setTicketRow(null)}>
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-600">{activeTicket.ticket_type.replace(/_/g, " ")}</p>
                <h3 className="text-sm font-semibold text-slate-900">Seller Support Dispute Ticket</h3>
                <p className="mt-0.5 text-xs text-slate-500">Ready to paste into {formatChannel(ticketRow.channel)} Partner Support</p>
              </div>
              <button onClick={() => setTicketRow(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close ticket modal">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="font-semibold text-slate-500">Subject: </span>
                <span className="font-medium text-slate-900">{activeTicket.subject}</span>
              </div>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">{activeTicket.body}</pre>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  {activeTicket.claim_amount_inr > 0 ? `Recoverable claim: ${formatINR(activeTicket.claim_amount_inr)}` : "Accounting reference request"}
                </span>
                <button
                  type="button"
                  onClick={copyTicket}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy Ticket Text"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
