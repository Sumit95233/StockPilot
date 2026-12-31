"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import type { InventoryItem } from "@/types/stockpilot";
import { formatINR } from "@/lib/format";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, KpiCard, LoadingState, PageHeader, SectionCard } from "@/components/ui/primitives";

interface InvData {
  module_status: string;
  total_skus: number;
  stockout_risk_count: number;
  slow_mover_count: number;
  healthy_count: number;
  capital_tied_inr: number;
  total_reorder_po_inr: number;
  items: InventoryItem[];
}

export default function InventoryPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<InvData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    fetch("/api/analytics/inventory", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load inventory (${r.status})`);
        return r.json();
      })
      .then((d) => { if (!ctrl.signal.aborted) setData(d); })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load inventory plan");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  if (error) return <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />;
  if (!data) return <LoadingState />;

  function downloadReorderPo() {
    if (!data) return;
    const rows = data.items.filter((i) => (i.suggested_order_qty ?? 0) > 0);
    const header = "sku,product_name,outlet,on_hand_qty,days_of_cover,reorder_point_qty,suggested_order_qty,unit_cogs_inr,estimated_po_inr";
    const lines = rows.map((r) => [
      r.sku,
      `"${r.product_name.replace(/"/g, '""')}"`,
      `"${r.outlet.replace(/"/g, '""')}"`,
      r.on_hand_qty,
      r.days_of_cover.toFixed(1),
      r.reorder_point_qty ?? 0,
      r.suggested_order_qty ?? 0,
      (r.suggested_order_qty && r.estimated_po_value_inr ? r.estimated_po_value_inr / r.suggested_order_qty : 0).toFixed(2),
      (r.estimated_po_value_inr ?? 0).toFixed(2),
    ].join(","));
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stockpilot_supplier_reorder_po.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Area 3 • Inventory Analytics (Post-MVP SME Preview)"
        title="Multi-Outlet Stock Health & Reorder Plan"
        description="Kitna stock available hai, kaunsa slow-moving hai, aur kaunse outlets mein kitne units turant reorder karne hain (7d lead + 5d safety stock, 30d target cover)."
        actions={
          <button onClick={downloadReorderPo} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
            <Download className="h-3.5 w-3.5" /> Export Reorder PO (CSV)
          </button>
        }
      />

      <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs text-brand-900"><strong>{t("Simple Stock Rule:", "Aasaan Stock Rule:")}</strong> {t("Under 14 days of stock left = reorder now so you never lose sales. 90+ days = slow-moving stock to clear via bundles!", "14 din se kam stock bacha = turant naya order do. 90 din se zyada = discount ya combo bana ke nikalo!")}</div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-600">
        <strong>Roadmap Note:</strong> MVP Phase 1–5 prioritizes profitability &amp; reconciliation first. Below is the live preview of our SME reorder planning engine matching <code>services/data-engine/reorder.py</code>.
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Capital Tied Up" value={formatINR(data.capital_tied_inr)} sublabel={`${data.total_skus} SKU-outlet positions`} tone="brand" />
        <KpiCard label={t("Suggested PO Cash", "Naya Order Budget")} helpKey="rop" value={formatINR(data.total_reorder_po_inr)} sublabel={`${data.stockout_risk_count} SKU(s) need reorder`} tone={data.stockout_risk_count > 0 ? "warn" : "profit"} />
        <KpiCard label={t("Slow-Moving (≥90d)", "Atka Hua Stock")} helpKey="days_of_cover" value={String(data.slow_mover_count)} sublabel="Consider bundle/clearance" tone="warn" />
        <KpiCard label="Healthy Stock" value={String(data.healthy_count)} sublabel="15–89 days of cover" tone="profit" />
      </div>

      <SectionCard title="Outlet Stock Positions & Suggested Purchase Orders" subtitle="Actionable PO quantities for 1–10 outlet Indian retail chains">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 pr-3">SKU / Product</th>
                <th className="px-2 py-2">Outlet</th>
                <th className="px-2 py-2 text-right">On Hand</th>
                <th className="px-2 py-2 text-right">Cover</th>
                <th className="px-2 py-2 text-right">ROP</th>
                <th className="px-2 py-2 text-right">Order Qty</th>
                <th className="px-2 py-2 text-right">Est. PO (₹)</th>
                <th className="py-2 pl-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {data.items.map((it) => (
                <tr key={`${it.sku}-${it.outlet}`} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="whitespace-nowrap font-mono text-[11px] font-semibold">{it.sku}</div>
                    <div className="text-[11px] text-slate-500">{it.product_name}</div>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-slate-700">{it.outlet}</td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono">{it.on_hand_qty}</td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono font-semibold">{it.days_of_cover.toFixed(1)}d</td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono text-slate-500">{it.reorder_point_qty ?? "—"}</td>
                  <td className={`whitespace-nowrap px-2 py-2.5 text-right font-mono font-semibold ${(it.suggested_order_qty ?? 0) > 0 ? "text-brand-700" : "text-slate-600"}`}>
                    {(it.suggested_order_qty ?? 0) > 0 ? `+${it.suggested_order_qty}` : "—"}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono">{(it.estimated_po_value_inr ?? 0) > 0 ? formatINR(it.estimated_po_value_inr) : "—"}</td>
                  <td className="py-2.5 pl-2">
                    <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      it.status === "STOCKOUT_RISK" ? "bg-loss-50 text-loss-700"
                        : it.status === "SLOW_MOVING" ? "bg-warn-50 text-warn-700"
                        : "bg-profit-50 text-profit-700"
                    }`}>
                      {it.status.replace("_", " ")}
                    </span>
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
