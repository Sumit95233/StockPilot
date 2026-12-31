"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, Save } from "lucide-react";
import type { WorkspaceConfig } from "@/types/stockpilot";
import { LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

export default function SettingsPage() {
  const [cfg, setCfg] = useState<WorkspaceConfig | null>(null);
  const [saved, setSaved] = useState(false);
  const [release, setRelease] = useState<{ passed_count: number; total_count: number; storage_mode: string; checks: { id: number; title: string; passed: boolean; detail: string }[] } | null>(null);

  useEffect(() => {
    fetch("/api/workspaces").then((r) => r.json()).then((d) => setCfg(d.config));
    fetch("/api/release-check").then((r) => r.json()).then(setRelease);
  }, []);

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
    setSaved(true);
  }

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
            <label className="mb-1 block text-xs font-medium text-slate-700">Workspace Name</label>
            <input value={cfg.name} onChange={(e) => setCfg({ ...cfg, name: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">GST Tax Basis</label>
            <select value={cfg.tax_basis} onChange={(e) => setCfg({ ...cfg, tax_basis: e.target.value as WorkspaceConfig["tax_basis"] })} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="gst_exclusive">GST-Exclusive (Recommended)</option>
              <option value="gst_inclusive">GST-Inclusive</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Settlement SLA (Days)</label>
            <input type="number" min={1} value={cfg.settlement_sla_days} onChange={(e) => setCfg({ ...cfg, settlement_sla_days: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Fee Variance Tolerance (₹)</label>
            <input type="number" step="0.5" min={0} value={cfg.fee_tolerance_inr} onChange={(e) => setCfg({ ...cfg, fee_tolerance_inr: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Fee Variance Tolerance (%)</label>
            <input type="number" step="0.1" min={0} value={cfg.fee_tolerance_pct} onChange={(e) => setCfg({ ...cfg, fee_tolerance_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">RTO Spike Alert (%)</label>
            <input type="number" step="1" min={0} value={cfg.rto_alert_pct} onChange={(e) => setCfg({ ...cfg, rto_alert_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Refund Spike Alert (%)</label>
            <input type="number" step="1" min={0} value={cfg.refund_alert_pct} onChange={(e) => setCfg({ ...cfg, refund_alert_pct: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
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
    </div>
  );
}
