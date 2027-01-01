"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleDashed, Download, Save, ShieldCheck } from "lucide-react";
import type { WorkspaceConfig } from "@/types/stockpilot";
import { emitDataChanged } from "@/lib/events";
import { ErrorState, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

export default function SettingsPage() {
  const [cfg, setCfg] = useState<WorkspaceConfig | null>(null);
  const [saved, setSaved] = useState(false);
  const [session, setSession] = useState<{ email?: string; role?: string; authenticated?: boolean; auth_backend?: string } | null>(null);
  const [release, setRelease] = useState<{ passed_count: number; total_count: number; storage_mode: string; checks: { id: number; title: string; passed: boolean; detail: string }[] } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    Promise.all([
      fetch("/api/workspaces", { signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error(`Failed to load workspace settings (${r.status})`);
        return r.json();
      }),
      fetch("/api/release-check", { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/auth/session", { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([ws, rel, sess]) => {
        if (ctrl.signal.aborted) return;
        setCfg(ws.config);
        if (rel) setRelease(rel);
        if (sess) setSession(sess);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load workspace settings");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!cfg) return;
    setSaved(false);
    const res = await fetch("/api/workspaces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const d = await res.json();
    setCfg(d.config);
    emitDataChanged();
    setSaved(true);
  }

  if (error) return <ErrorState body={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!cfg) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace & Thresholds"
        title="Workspace Settings"
        description="Configure GST consistency basis, reconciliation tolerance, and alert thresholds. Changes recalculate Analytics immediately."
      />

      <SectionCard title="Calculation & Alert Thresholds" subtitle={`Workspace ID: ${cfg.workspace_id}`}>
        <form onSubmit={save} className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="setting-ws-name" className="mb-1 block text-xs font-medium text-slate-700">Workspace Name</label>
            <input id="setting-ws-name" value={cfg.name} onChange={(e) => setCfg({ ...cfg, name: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="setting-tax-basis" className="mb-1 block text-xs font-medium text-slate-700">GST Tax Basis</label>
            <select id="setting-tax-basis" value={cfg.tax_basis} onChange={(e) => setCfg({ ...cfg, tax_basis: e.target.value as WorkspaceConfig["tax_basis"] })} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="gst_exclusive">GST-Exclusive (Recommended)</option>
              <option value="gst_inclusive">GST-Inclusive</option>
            </select>
          </div>
          <div>
            <label htmlFor="setting-sla-days" className="mb-1 block text-xs font-medium text-slate-700">Settlement SLA (Days)</label>
            <input id="setting-sla-days" type="number" min={1} value={cfg.settlement_sla_days} onChange={(e) => setCfg({ ...cfg, settlement_sla_days: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><p className="mt-1 text-[10px] text-slate-600">Default 14 days — payout delayed past this gets flagged as Pending SLA.</p>
          </div>
          <div>
            <label htmlFor="setting-fee-tol-inr" className="mb-1 block text-xs font-medium text-slate-700">Fee Variance Tolerance (₹)</label>
            <input id="setting-fee-tol-inr" type="number" step="0.5" min={0} value={cfg.fee_tolerance_inr} onChange={(e) => setCfg({ ...cfg, fee_tolerance_inr: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><p className="mt-1 text-[10px] text-slate-600">Small ₹2 rounding difference is ignored automatically.</p>
          </div>
          <div>
            <label htmlFor="setting-fee-tol-pct" className="mb-1 block text-xs font-medium text-slate-700">Fee Variance Tolerance (%)</label>
            <input id="setting-fee-tol-pct" type="number" step="0.1" min={0} value={cfg.fee_tolerance_pct} onChange={(e) => setCfg({ ...cfg, fee_tolerance_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="setting-rto-pct" className="mb-1 block text-xs font-medium text-slate-700">RTO Spike Alert (%)</label>
            <input id="setting-rto-pct" type="number" step="1" min={0} value={cfg.rto_alert_pct} onChange={(e) => setCfg({ ...cfg, rto_alert_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><p className="mt-1 text-[10px] text-slate-600">Alert fires whenever a channel crosses this RTO % (20% recommended).</p>
          </div>
          <div>
            <label htmlFor="setting-refund-pct" className="mb-1 block text-xs font-medium text-slate-700">Refund Spike Alert (%)</label>
            <input id="setting-refund-pct" type="number" step="1" min={0} value={cfg.refund_alert_pct} onChange={(e) => setCfg({ ...cfg, refund_alert_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><p className="mt-1 text-[10px] text-slate-600">Alert fires when customer return refunds exceed this % (15% recommended).</p>
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
              <Save className="h-3.5 w-3.5" /> Save &amp; Recalculate
            </button>
            {saved && <span className="text-xs font-medium text-profit-700">Saved &amp; Analytics recomputed!</span>}
          </div>
        </form>
      </SectionCard>

      {release && (
        <SectionCard
          title={`First-Release Readiness (${release.passed_count}/${release.total_count} passing)`}
          subtitle={`Runtime storage mode: ${release.storage_mode} • Live blueprint verification gate`}
        >
          <div className="divide-y divide-slate-100">
            {release.checks.map((ck) => (
              <div key={ck.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  {ck.passed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-profit-600" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-warn-600" />}
                  <div>
                    <div className="font-semibold text-slate-900">{ck.id}. {ck.title}</div>
                    <div className="text-[11px] text-slate-500">{ck.detail}</div>
                  </div>
                </div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${ck.passed ? "bg-profit-50 text-profit-700" : "bg-warn-50 text-warn-700"}`}>
                  {ck.passed ? "Pass" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard title="Workspace Access &amp; DPDP Data Portability" subtitle="Manage signed session credentials and export complete workspace backups">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-1 text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              <span className="font-semibold text-slate-900">{session?.email ?? "demo@kavericraft.example"}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-600">{session?.role ?? "owner"}</span>
            </div>
            <div className="text-[11px] text-slate-500">
              Auth backend: {session?.auth_backend === "neon_postgres" ? "Neon PostgreSQL (salted scrypt)" : "Local demo mode"} • Cookie: {session?.authenticated ? "Signed HttpOnly Secure" : "Public demo default"}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/api/reports/export?type=backup" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-3.5 w-3.5" /> DPDP JSON Backup
            </a>
            <Link href="/login" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
              Switch Account / Sign Out
            </Link>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
