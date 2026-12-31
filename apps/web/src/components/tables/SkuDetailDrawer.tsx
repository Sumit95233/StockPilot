"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { SkuProfitabilityRow } from "@/types/stockpilot";
import { formatINR, formatPct } from "@/lib/format";

export function SkuDetailDrawer({
  sku,
  onClose,
}: {
  sku: SkuProfitabilityRow | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!sku) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sku, onClose]);

  if (!sku) return null;

  const lines = [
    { label: "Gross Sales", val: sku.gross_sales, cls: "text-slate-900 font-semibold" },
    { label: "− Seller Discounts", val: -sku.discounts, cls: "text-slate-600" },
    { label: "− Cancellations", val: -sku.cancellations, cls: "text-slate-600" },
    { label: "− Refunds & Returns", val: -sku.refunds, cls: "text-loss-700" },
    { label: "= Net Realized Sales", val: sku.net_sales, cls: "text-brand-700 font-semibold border-t border-slate-200 pt-2" },
    { label: "− COGS (Product Cost)", val: sku.cogs === null ? null : -sku.cogs, cls: "text-slate-600" },
    { label: `= CM1 (${formatPct(sku.cm1_pct)})`, val: sku.cm1, cls: "text-slate-900 font-semibold border-t border-slate-200 pt-2" },
    { label: "− Packaging Cost", val: -sku.packaging_cost, cls: "text-slate-600" },
    { label: "− Platform & Forward Shipping Fees", val: -sku.platform_shipping_fees, cls: "text-slate-600" },
    { label: "− Reverse Shipping & Non-Rec Fees", val: -sku.reverse_nonrec_fees, cls: "text-slate-600" },
    { label: `= CM2 (${formatPct(sku.cm2_pct)})`, val: sku.cm2, cls: "text-slate-900 font-semibold border-t border-slate-200 pt-2" },
    { label: "− Direct SKU Ad Spend", val: -sku.ad_spend_direct, cls: "text-slate-600" },
    { label: "− Allocated Channel Ad Spend", val: -sku.ad_spend_allocated, cls: "text-slate-600" },
    {
      label: `= CM3 Net Contribution (${formatPct(sku.cm3_pct)})`,
      val: sku.cm3,
      cls: `font-semibold border-t-2 border-slate-900 pt-2 text-sm ${sku.cm3 === null ? "text-warn-700" : sku.cm3 < 0 ? "text-loss-700" : "text-profit-700"}`,
    },
  ];

  const recommendation = sku.data_quality_flags.includes("UNMATCHED_SKU")
    ? "Upload unit_cogs and packaging_cost in sku_costs before making pricing or ad scaling decisions."
    : sku.cm3 !== null && sku.cm3 < 0
      ? "Cap or pause paid ads immediately, investigate RTO/returns, or raise selling price to restore positive CM3."
      : "Healthy positive CM3 contribution — monitor RTO rate and scale profitable channels gradually.";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="font-mono text-xs font-semibold text-brand-600">{sku.sku}</p>
            <h3 className="text-base font-semibold text-slate-900">{sku.product_name}</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {sku.total_orders} orders • {sku.units_ordered} ordered • {sku.units_returned} returned • {sku.units_rto} RTO
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close SKU drawer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 p-5">
          <div>
            <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Unit Economics Bridge (v1.0 Frozen)
            </h4>
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs tabular-nums">
              {lines.map((l) => (
                <div key={l.label} className={`flex items-center justify-between gap-2 ${l.cls}`}>
                  <span>{l.label}</span>
                  <span className="font-mono">{l.val === null ? "COGS missing" : formatINR(l.val)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-500">RTO/COD Impact</div>
              <div className="mt-1 font-mono text-sm font-semibold text-loss-700">{formatINR(sku.rto_cod_impact)}</div>
              <div className="text-[10px] text-slate-400">RTO rate {formatPct(sku.rto_rate_pct)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-500">Fee Variance</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900">{formatINR(sku.fee_variance)}</div>
              <div className="text-[10px] text-slate-400">Charged − Expected</div>
            </div>
          </div>

          {(() => {
            const activeUnits = Math.max(0, sku.units_ordered - sku.units_cancelled - sku.units_rto - sku.units_returned);
            const avgSell = activeUnits > 0 ? sku.net_sales / activeUnits : 0;
            const unitCostAll = activeUnits > 0 && sku.cogs !== null ? (sku.cogs + sku.variable_fees) / activeUnits : null;
            const maxCac = sku.cm2 !== null && activeUnits > 0 ? Math.max(0, sku.cm2 / activeUnits) : null;
            const minRoas = sku.cm2 !== null && sku.cm2 > 0 ? sku.net_sales / sku.cm2 : null;
            return (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-[11px]">
                <div>
                  <div className="text-slate-500">Break-Even</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">{unitCostAll !== null ? formatINR(unitCostAll) : "—"}</div>
                  <div className="text-[9px] text-slate-400">Avg {formatINR(avgSell)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Max CAC / Unit</div>
                  <div className="mt-0.5 font-mono font-semibold text-brand-700">{maxCac !== null ? formatINR(maxCac) : "—"}</div>
                  <div className="text-[9px] text-slate-400">CM2 ceiling</div>
                </div>
                <div>
                  <div className="text-slate-500">Min ROAS</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">{minRoas !== null ? `${minRoas.toFixed(2)}x` : "N/A"}</div>
                  <div className="text-[9px] text-slate-400">To stay CM3 ≥ 0</div>
                </div>
              </div>
            );
          })()}

          <div className="rounded-xl border border-brand-100 bg-brand-50 p-3.5 text-xs text-brand-900">
            <div className="font-semibold">Recommended Owner Action</div>
            <p className="mt-1 leading-relaxed">{recommendation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
