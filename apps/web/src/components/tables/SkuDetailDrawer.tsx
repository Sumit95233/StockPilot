"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, X } from "lucide-react";
import type { SkuProfitabilityRow } from "@/types/stockpilot";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatINR, formatPct } from "@/lib/format";

export function SkuDetailDrawer({
  sku,
  onClose,
}: {
  sku: SkuProfitabilityRow | null;
  onClose: () => void;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!sku) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sku, onClose]);

  if (!sku) return null;

  const missingCogs = sku.data_quality_flags.includes("UNMATCHED_SKU");
  const isLoss = !missingCogs && sku.cm3 !== null && sku.cm3 < 0;

  const verdict = missingCogs
    ? {
        bg: "bg-warn-50 border-warn-200 text-warn-900",
        icon: HelpCircle,
        title: t("Missing Product Cost", "Product Cost Missing Hai"),
        body: t("Upload unit_cogs in SKU Costs so we can calculate real profit.", "SKU Costs file mein iski kharid price daalo taaki asli munafa dikh sake."),
      }
    : isLoss
      ? {
          bg: "bg-loss-50 border-loss-200 text-loss-900",
          icon: AlertTriangle,
          title: t("Losing Money — Pause Ads or Raise Price", "Ghata Ho Raha Hai — Ads Roko Ya Price Badhao"),
          body: t("After product cost, fees, and ads, this item lost money this period.", "Samaan cost, fees aur ads kaat ke is product pe nuksan hua hai."),
        }
      : {
          bg: "bg-profit-50 border-profit-200 text-profit-900",
          icon: CheckCircle2,
          title: t("Profitable — Healthy Winner", "Munafa De Raha Hai — Sahi Chal Raha"),
          body: t("This product earns positive CM3 after all costs and ads.", "Saare kharche aur ads kaat ke bhi ye product paisa bacha raha hai."),
        };
  const VIcon = verdict.icon;

  const lines = [
    { label: t("Gross Sales", "Kul Order Value"), val: sku.gross_sales, cls: "text-slate-900 font-semibold" },
    { label: t("− Seller Discounts", "− Discount Diya"), val: -sku.discounts, cls: "text-slate-600" },
    { label: t("− Cancellations", "− Cancel Orders"), val: -sku.cancellations, cls: "text-slate-600" },
    { label: t("− Refunds & Returns", "− Returns / Refunds"), val: -sku.refunds, cls: "text-loss-700" },
    { label: t("= Net Realized Sales", "= Asli Bikri"), val: sku.net_sales, cls: "text-brand-700 font-semibold border-t border-slate-200 pt-2" },
    { label: t("− COGS (Product Cost)", "− Samaan Kharid Cost"), val: sku.cogs === null ? null : -sku.cogs, cls: "text-slate-600" },
    { label: `= CM1 (${formatPct(sku.cm1_pct)})`, val: sku.cm1, cls: "text-slate-900 font-semibold border-t border-slate-200 pt-2" },
    { label: t("− Packaging Cost", "− Packing Kharcha"), val: -sku.packaging_cost, cls: "text-slate-600" },
    { label: t("− Platform & Shipping Fees", "− Marketplace & Shipping"), val: -sku.platform_shipping_fees, cls: "text-slate-600" },
    { label: t("− Reverse / Return Fees", "− Return Shipping Fee"), val: -sku.reverse_nonrec_fees, cls: "text-slate-600" },
    { label: `= CM2 (${formatPct(sku.cm2_pct)})`, val: sku.cm2, cls: "text-slate-900 font-semibold border-t border-slate-200 pt-2" },
    { label: t("− Direct SKU Ad Spend", "− Is Product Ke Ads"), val: -sku.ad_spend_direct, cls: "text-slate-600" },
    { label: t("− Shared Channel Ad Spend", "− Channel Ads Hissa"), val: -sku.ad_spend_allocated, cls: "text-slate-600" },
    {
      label: t(`= CM3 Net Profit (${formatPct(sku.cm3_pct)})`, `= CM3 Asli Munafa (${formatPct(sku.cm3_pct)})`),
      val: sku.cm3,
      cls: `font-semibold border-t-2 border-slate-900 pt-2 text-sm ${sku.cm3 === null ? "text-warn-700" : sku.cm3 < 0 ? "text-loss-700" : "text-profit-700"}`,
    },
  ];

  const activeUnits = Math.max(0, sku.units_ordered - sku.units_cancelled - sku.units_rto - sku.units_returned);
  const avgSell = activeUnits > 0 ? sku.net_sales / activeUnits : 0;
  const unitCostAll = activeUnits > 0 && sku.cogs !== null ? (sku.cogs + sku.variable_fees) / activeUnits : null;
  const maxCac = sku.cm2 !== null && activeUnits > 0 ? Math.max(0, sku.cm2 / activeUnits) : null;
  const minRoas = sku.cm2 !== null && sku.cm2 > 0 ? sku.net_sales / sku.cm2 : null;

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
          <div className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${verdict.bg}`}>
            <VIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">{verdict.title}</div>
              <p className="mt-0.5 leading-relaxed opacity-90">{verdict.body}</p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t("Step-by-Step Rupee Breakdown", "Ek-Ek Rupaye Ka Hisaab")}
            </h4>
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs tabular-nums">
              {lines.map((l) => (
                <div key={l.label} className={`flex items-center justify-between gap-2 ${l.cls}`}>
                  <span>{l.label}</span>
                  <span className="font-mono">{l.val === null ? t("COGS missing", "Cost nahi daali") : formatINR(l.val)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-500">{t("RTO/COD Loss", "RTO/COD Nuksan")}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-loss-700">{formatINR(sku.rto_cod_impact)}</div>
              <div className="text-[10px] text-slate-400">RTO {formatPct(sku.rto_rate_pct)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-500">{t("Fee Difference", "Fee Ka Antar")}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900">{formatINR(sku.fee_variance)}</div>
              <div className="text-[10px] text-slate-400">{t("Charged − Expected", "Zyada kati fee")}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-[11px]">
            <div>
              <div className="text-slate-500">{t("Break-Even", "Min Price")}</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">{unitCostAll !== null ? formatINR(unitCostAll) : "—"}</div>
              <div className="text-[9px] text-slate-400">Avg {formatINR(avgSell)}</div>
            </div>
            <div>
              <div className="text-slate-500">{t("Max Ad / Unit", "Max Ads / Pc")}</div>
              <div className="mt-0.5 font-mono font-semibold text-brand-700">{maxCac !== null ? formatINR(maxCac) : "—"}</div>
              <div className="text-[9px] text-slate-400">CM2 limit</div>
            </div>
            <div>
              <div className="text-slate-500">{t("Min ROAS", "Min ROAS")}</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">{minRoas !== null ? `${minRoas.toFixed(2)}x` : "N/A"}</div>
              <div className="text-[9px] text-slate-400">CM3 ≥ 0</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
