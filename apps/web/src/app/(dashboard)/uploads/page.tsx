"use client";

import React, { useEffect, useState } from "react";
import { Download, RotateCcw, Sparkles, UploadCloud } from "lucide-react";
import type { TemplateType, UploadBatch } from "@/types/stockpilot";
import { LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

const TEMPLATES: { type: TemplateType; label: string; desc: string }[] = [
  { type: "orders", label: "Orders", desc: "order_id, order_date, channel, sku, quantity, gross_sales, status" },
  { type: "returns", label: "Returns & RTO", desc: "return_id, order_id, return_type, refund_amount, stock_condition" },
  { type: "settlements", label: "Settlements", desc: "fees, expected_total_fee, refund_deduction, tcs_tds, net_payout" },
  { type: "ad_spend", label: "Ad Spend", desc: "spend_date, channel, ad_platform, sku, spend_amount, attributed_revenue" },
  { type: "sku_costs", label: "SKU Costs", desc: "sku, unit_cogs, packaging_cost, gst_rate_pct, effective_from" },
];

export default function UploadsPage() {
  const [uploads, setUploads] = useState<UploadBatch[] | null>(null);
  const [templateType, setTemplateType] = useState<TemplateType>("orders");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = () => fetch("/api/uploads").then((r) => r.json()).then((d) => setUploads(d.uploads));
  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("template_type", templateType);
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        setFeedback(`Upload failed: ${d.error?.message ?? "Unknown error"}`);
      } else if (d.duplicate_file) {
        setFeedback(`Duplicate file checksum detected (${d.batch.filename}) — skipped safely to prevent double-counting.`);
      } else {
        setFeedback(`Processed ${d.batch.filename}: ${d.batch.valid_rows} imported, ${d.batch.duplicate_rows} deduped, ${d.batch.rejected_rows} rejected, ${d.batch.warning_rows} warnings.`);
      }
      setFile(null);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function triggerWorkspace(action: "load_demo" | "reset_empty") {
    setBusy(true);
    try {
      await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      setFeedback(action === "load_demo" ? "Synthetic Indian D2C demo dataset reloaded." : "Workspace cleared. Ready for fresh CSV uploads.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!uploads) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Step 2 & 3 • Data Collection & Cleaning"
        title="Upload Center & Error Reports"
        description="Upload any of the 5 standard CSV templates. Invalid rows are explained and downloadable — repeated uploads never double-count."
        actions={
          <>
            <button onClick={() => triggerWorkspace("load_demo")} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Sparkles className="h-3.5 w-3.5" /> Reload Demo Data
            </button>
            <button onClick={() => triggerWorkspace("reset_empty")} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-loss-600/30 bg-white px-3 py-1.5 text-xs font-medium text-loss-700 hover:bg-loss-50">
              <RotateCcw className="h-3.5 w-3.5" /> Clear Workspace
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <SectionCard className="lg:col-span-3" title="Upload Standard CSV File" subtitle="Max 25 MB • UTF-8 / BOM safe • SHA-256 checksum dedupe">
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Template Type</label>
              <select
                value={templateType}
                onChange={(e) => setTemplateType(e.target.value as TemplateType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.type} value={t.type}>{t.label} ({t.type}_template.csv)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">CSV File</label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-slate-800"
              />
            </div>
            {feedback && (
              <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-xs text-brand-900">{feedback}</div>
            )}
            <button
              type="submit"
              disabled={!file || busy}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />
              {busy ? "Validating & Processing..." : "Validate & Import CSV"}
            </button>
          </form>
        </SectionCard>

        <SectionCard className="lg:col-span-2" title="Download Templates & Samples" subtitle="Start clean or test with Kaveri Craft D2C data">
          <div className="space-y-2.5">
            {TEMPLATES.map((t) => (
              <div key={t.type} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">{t.label}</div>
                  <div className="truncate text-[10px] text-slate-500">{t.desc}</div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <a href={`/templates/${t.type}_template.csv`} download className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100">Blank</a>
                  <a href={`/templates/sample_${t.type}.csv`} download className="rounded bg-slate-900 px-2 py-1 text-[10px] font-medium text-white hover:bg-slate-800">Sample</a>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Upload Batch History" subtitle="Full audit log of ingested files, dedupe skips, warnings, and rejected rows">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 pr-3">File / Template</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-right">Total</th>
                <th className="px-2 py-2 text-right">Imported</th>
                <th className="px-2 py-2 text-right">Deduped</th>
                <th className="px-2 py-2 text-right">Warnings</th>
                <th className="px-2 py-2 text-right">Rejected</th>
                <th className="py-2 pl-2 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {uploads.map((u) => (
                <tr key={u.upload_id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="font-mono text-[11px] font-semibold text-slate-900">{u.filename}</div>
                    <div className="text-[10px] text-slate-500">{u.template_type} • sha256:{u.sha256_checksum.slice(0, 10)}</div>
                  </td>
                  <td className="px-2 py-2.5">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      u.status === "completed" ? "bg-profit-50 text-profit-700"
                        : u.status === "duplicate_file" ? "bg-slate-100 text-slate-600"
                        : u.status === "failed" ? "bg-loss-50 text-loss-700"
                        : "bg-warn-50 text-warn-700"
                    }`}>{u.status.replace(/_/g, " ")}</span>
                  </td>
                  <td className="px-2 py-2.5 text-right">{u.total_rows}</td>
                  <td className="px-2 py-2.5 text-right font-semibold text-profit-700">{u.valid_rows}</td>
                  <td className="px-2 py-2.5 text-right text-slate-500">{u.duplicate_rows}</td>
                  <td className="px-2 py-2.5 text-right text-warn-700">{u.warning_rows}</td>
                  <td className="px-2 py-2.5 text-right font-semibold text-loss-700">{u.rejected_rows}</td>
                  <td className="py-2.5 pl-2 text-right">
                    {u.issues.length > 0 ? (
                      <a href={`/api/uploads/${u.upload_id}/error-report`} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100">
                        <Download className="h-3 w-3" /> CSV ({u.issues.length})
                      </a>
                    ) : <span className="text-[10px] text-slate-400">Clean</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
