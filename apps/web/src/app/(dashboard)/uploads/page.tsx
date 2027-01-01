"use client";

import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Download, FileSpreadsheet, RotateCcw, Sparkles, UploadCloud, X } from "lucide-react";
import type { TemplateType, UploadBatch } from "@/types/stockpilot";
import { emitDataChanged } from "@/lib/events";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

const TEMPLATE_HEADERS: Record<TemplateType, string> = {
  orders: "order_id,order_item_id,order_date,channel,sku,product_name,quantity,payment_mode,gross_sales,seller_discount,tax_amount,shipping_charged_to_customer,status,customer_id,is_new_customer",
  returns: "return_id,order_id,order_item_id,return_date,channel,sku,return_type,quantity,refund_amount,reverse_shipping_cost,non_recoverable_fees,stock_condition,reason",
  settlements: "settlement_id,settlement_date,channel,order_id,order_item_id,gross_payment,marketplace_commission,fixed_closing_fee,collection_payment_fee,fulfilment_fee,shipping_fee,refund_deduction,tcs_tds_withholding,expected_total_fee,net_payout,utr_reference",
  ad_spend: "spend_date,channel,ad_platform,campaign_name,sku,spend_amount,attributed_revenue,attributed_orders,new_customers_acquired",
  sku_costs: "sku,product_name,category,unit_cogs,packaging_cost,gst_rate_pct,hsn_code,effective_from,effective_to",
};

const TEMPLATES: { type: TemplateType; label: string; desc: string }[] = [
  { type: "orders", label: "Orders", desc: "order_id, order_date, channel, sku, quantity, gross_sales, status" },
  { type: "returns", label: "Returns & RTO", desc: "return_id, order_id, return_type, refund_amount, stock_condition" },
  { type: "settlements", label: "Settlements", desc: "fees, expected_total_fee, refund_deduction, tcs_tds, net_payout" },
  { type: "ad_spend", label: "Ad Spend", desc: "spend_date, channel, ad_platform, sku, spend_amount, attributed_revenue" },
  { type: "sku_costs", label: "SKU Costs", desc: "sku, unit_cogs, packaging_cost, gst_rate_pct, effective_from" },
];

export default function UploadsPage() {
  const { t } = useLanguage();
  const [uploads, setUploads] = useState<UploadBatch[] | null>(null);
  const [templateType, setTemplateType] = useState<TemplateType>("orders");
  const [sourceFormat, setSourceFormat] = useState("auto");
  const [file, setFile] = useState<File | null>(null);
  const [previewLines, setPreviewLines] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "warn" | "err"; text: string } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedHdr, setCopiedHdr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  async function copyHeaders() {
    await navigator.clipboard.writeText(TEMPLATE_HEADERS[templateType]);
    setCopiedHdr(true);
    setTimeout(() => setCopiedHdr(false), 1600);
  }

  const load = async (signal?: AbortSignal) => {
    const r = await fetch("/api/uploads", { signal });
    if (!r.ok) throw new Error(`Failed to load upload history (${r.status})`);
    const d = await r.json();
    if (!signal?.aborted) {
      setUploads(d.uploads);
      setError(null);
    }
  };
  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    load(ctrl.signal).catch((err) => {
      if (err?.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Could not load upload batches");
    });
    return () => ctrl.abort();
  }, [retryKey]);

  async function selectFile(f: File | null) {
    setFile(f);
    if (!f) { setPreviewLines([]); return; }
    if (/\.xlsx$/i.test(f.name)) {
      setPreviewLines([`Excel workbook selected (${(f.size / 1024).toFixed(1)} KB) — Sheet 1 will be parsed server-side and original .xlsx archived in private Blob.`]);
      return;
    }
    const txt = await f.slice(0, 4096).text();
    setPreviewLines(txt.split(/\r?\n/).filter(Boolean).slice(0, 4));
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("template_type", templateType);
      fd.append("source_format", sourceFormat);
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: `Upload failed: ${d.error?.message ?? "Unknown error"}` });
      } else if (d.duplicate_file) {
        setFeedback({ tone: "warn", text: `Duplicate file checksum detected (${d.batch.filename}) — skipped safely to prevent double-counting.` });
      } else {
        setFeedback({ tone: "ok", text: `Processed ${d.batch.filename} (${String(d.source_kind ?? "csv").toUpperCase()} • format: ${d.detected_format}): ${d.batch.valid_rows} imported, ${d.batch.duplicate_rows} deduped, ${d.batch.rejected_rows} rejected, ${d.batch.warning_rows} warnings.` });
      }
      emitDataChanged();
      setFile(null);
      setPreviewLines([]);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function triggerWorkspace(action: "load_demo" | "reset_empty") {
    setBusy(true);
    try {
      await fetch("/api/workspaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      emitDataChanged();
      setFeedback({ tone: "ok", text: action === "load_demo" ? "Synthetic Indian D2C demo dataset reloaded." : "Workspace cleared. Ready for fresh CSV uploads." });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorState body={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!uploads) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Step 2 & 3 • Data Collection & Cleaning"
        title="Upload Center & Error Reports"
        description="Upload CSV or Excel (.xlsx) directly. Auto-detects Amazon, Flipkart, Myntra, Shopify, Tally/Vyapar headers with zero silent data loss."
        actions={
          <>
            <button onClick={() => triggerWorkspace("load_demo")} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Sparkles className="h-3.5 w-3.5" /> Reload Demo Data
            </button>
            {confirmClear ? (
              <div className="inline-flex items-center gap-1.5">
                <button onClick={() => { setConfirmClear(false); void triggerWorkspace("reset_empty"); }} disabled={busy} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800">
                  Confirm Clear
                </button>
                <button onClick={() => setConfirmClear(false)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  Cancel
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmClear(true)} disabled={busy} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-loss-600/30 bg-white px-3 py-1.5 text-xs font-medium text-loss-700 hover:bg-loss-50">
                <RotateCcw className="h-3.5 w-3.5" /> Clear Workspace
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-700 shadow-card">
        <span className="inline-flex items-center gap-1.5 font-medium"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 font-mono text-[10px] font-bold text-white">1</span>{t("Pick file type", "File type chuno")}</span>
        <span className="text-slate-400" aria-hidden="true">→</span>
        <span className="inline-flex items-center gap-1.5 font-medium"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 font-mono text-[10px] font-bold text-white">2</span>{t("Drop .xlsx or CSV", "Excel ya CSV daalo")}</span>
        <span className="text-slate-400" aria-hidden="true">→</span>
        <span className="inline-flex items-center gap-1.5 font-medium"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700 font-mono text-[10px] font-bold text-white">3</span>{t("Auto-dedupe & clean import", "Duplicate-safe import")}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <SectionCard className="lg:col-span-3" title="Upload Standard or Marketplace CSV / Excel (.xlsx)" subtitle="Drag & drop • Max 25 MB • Direct .xlsx + UTF-8/BOM CSV • SHA-256 dedupe">
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="upload-template-type" className="mb-1.5 block text-xs font-medium text-slate-700">Template Type</label>
                <select id="upload-template-type" name="template_type" value={templateType} onChange={(e) => setTemplateType(e.target.value as TemplateType)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600">
                  {TEMPLATES.map((t) => <option key={t.type} value={t.type}>{t.label} ({t.type}_template.csv)</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="upload-source-format" className="mb-1.5 block text-xs font-medium text-slate-700">Source Format Mapping</label>
                <select id="upload-source-format" name="source_format" value={sourceFormat} onChange={(e) => setSourceFormat(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600">
                  <option value="auto">Auto-detect headers (Recommended)</option>
                  <option value="canonical">StockPilot Canonical Template</option>
                  <option value="amazon">Amazon India Seller Central</option>
                  <option value="flipkart">Flipkart Seller Hub</option>
                  <option value="myntra">Myntra Partner Portal</option>
                  <option value="shopify">Shopify Admin Export</option>
                  <option value="excel_billing">SME Excel / Tally / Vyapar</option>
                </select>
              </div>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void selectFile(e.dataTransfer.files?.[0] ?? null); }}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition ${dragging ? "border-brand-600 bg-brand-50" : "border-slate-300 bg-slate-50"}`}
            >
              <UploadCloud className={`mx-auto h-6 w-6 ${dragging ? "text-brand-600" : "text-slate-500"}`} />
              {file ? (
                <div className="mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs text-slate-900 shadow-sm">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span className="truncate font-semibold">{file.name}</span>
                  <span className="shrink-0 font-mono text-[10px] text-slate-600">{(file.size / 1024).toFixed(1)} KB</span>
                  <button type="button" onClick={() => { void selectFile(null); }} aria-label="Remove selected file" className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-600">{t("Drag & drop your CSV or Excel (.xlsx) file here, or browse below", "Apni CSV ya Excel (.xlsx) file yahan drag-drop karo, ya neeche se chuno")}</p>
              )}
              <input
                id="upload-file-input"
                name="upload_file"
                aria-label="Choose CSV or Excel (.xlsx) file to upload"
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => { void selectFile(e.target.files?.[0] ?? null); }}
                className="mx-auto mt-3 block max-w-xs text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-slate-800"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">
                  {t(`Expected columns for "${templateType}"`, `"${templateType}" ke sample columns`)} ({TEMPLATE_HEADERS[templateType].split(",").length})
                </span>
                <button type="button" onClick={copyHeaders} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100">
                  {copiedHdr ? <Check className="h-3 w-3 text-profit-600" /> : <Copy className="h-3 w-3" />}
                  {copiedHdr ? t("Copied!", "Copy Ho Gaya!") : t("Copy Headers", "Headers Copy")}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {TEMPLATE_HEADERS[templateType].split(",").map((col) => (
                  <span key={col} className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200">{col}</span>
                ))}
              </div>
            </div>

            {previewLines.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[10px] leading-relaxed text-slate-300">
                <div className="mb-1 text-slate-500">Preview (first {previewLines.length} lines):</div>
                {previewLines.map((line, i) => <div key={i} className="whitespace-nowrap">{line}</div>)}
              </div>
            )}

            {feedback && (
              <div role="status" className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                feedback.tone === "err" ? "border-loss-200 bg-loss-50 text-loss-900"
                  : feedback.tone === "warn" ? "border-warn-200 bg-warn-50 text-warn-900"
                  : "border-profit-200 bg-profit-50 text-profit-900"
              }`}>
                {feedback.tone === "ok" && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />}
                <span>{feedback.text}</span>
              </div>
            )}
            <button type="submit" disabled={!file || busy} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
              <UploadCloud className="h-4 w-4" />
              {busy ? "Validating & Processing..." : "Validate & Import File"}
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

      <SectionCard title="Upload Batch History" subtitle="Click any batch with issues to inspect rows inline or download Error Report CSV">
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
                <React.Fragment key={u.upload_id}>
                  <tr className="hover:bg-slate-50">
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
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setExpandedId(expandedId === u.upload_id ? null : u.upload_id)} className="rounded border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100">
                            {expandedId === u.upload_id ? "Hide" : `View (${u.issues.length})`}
                          </button>
                          <a href={`/api/uploads/${u.upload_id}/error-report`} className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[10px] font-medium text-white hover:bg-slate-800">
                            <Download className="h-3 w-3" /> CSV
                          </a>
                        </div>
                      ) : <span className="text-[10px] text-slate-600">Clean</span>}
                    </td>
                  </tr>
                  {expandedId === u.upload_id && (
                    <tr className="bg-slate-50">
                      <td colSpan={8} className="p-3">
                        <div className="max-h-56 space-y-1.5 overflow-y-auto text-[11px]">
                          {u.issues.map((it, idx) => (
                            <div key={idx} className="flex flex-wrap items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5">
                              <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${it.severity === "ERROR" ? "bg-loss-50 text-loss-700" : it.severity === "WARNING" ? "bg-warn-50 text-warn-700" : "bg-slate-100 text-slate-600"}`}>{it.severity}</span>
                              <span className="font-mono text-slate-500">Row {it.row_number}</span>
                              <span className="font-mono font-semibold text-slate-800">{it.error_code}</span>
                              <span className="text-slate-700">{it.message}</span>
                              <span className="text-brand-700">{it.suggested_fix}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
