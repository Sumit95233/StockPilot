"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileDown, Printer } from "lucide-react";
import { FilterBar, buildFilterQuery, type FilterState } from "@/components/filters/FilterBar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ErrorState, PageHeader, SectionCard } from "@/components/ui/primitives";

const EXPORTS = [
  { key: "executive", tag: "Owner / Summary", title: "Executive Profitability Summary (CSV)", desc: "Frozen v1.0 rollups: Gross, Net Sales, CM1, CM2, CM3, RTO/COD impact, fee variance & settlement gap." },
  { key: "sku", tag: "Product Audit", title: "SKU Unit Economics Export (CSV)", desc: "Per-SKU breakdown with direct & largest-remainder allocated ad spend — sum matches Dashboard identically." },
  { key: "channel", tag: "Channel Mix", title: "Channel Comparison Export (CSV)", desc: "Amazon, Flipkart, Myntra & Shopify comparison with prepaid/COD split, RTO %, and contribution margins." },
  { key: "claims", tag: "Claim Money Back", title: "Reconciliation Claim Pack (CSV)", desc: "Filtered dispute-ready CSV containing OVERCHARGED, REFUND_MISMATCH, PENDING_SETTLEMENT & ORPHAN rows." },
  { key: "whatsapp", tag: "For WhatsApp", title: "WhatsApp Owner Brief (TXT)", desc: "Compact WhatsApp-formatted summary with bold KPIs & top leaks ready to share with co-founders or ops." },
  { key: "digest", tag: "For Email", title: "Weekly Profitability Digest (TXT)", desc: "Plain-text summary email payload with top 3 priority actions ready for owner review." },
  { key: "backup", tag: "For CA / Backup", title: "Full Workspace JSON Backup (DPDP)", desc: "Complete workspace configuration, record counts & computed Analytics snapshot for owner portability." },
];

export default function ReportsPage() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<FilterState>({ channel: "all", from: "", to: "" });
  const [channels, setChannels] = useState<string[]>([]);
  const [periodEnd, setPeriodEnd] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    fetch("/api/analytics/overview", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load report filters (${r.status})`);
        return r.json();
      })
      .then((d) => {
        if (ctrl.signal.aborted) return;
        if (Array.isArray(d?.available_channels)) setChannels(d.available_channels);
        if (typeof d?.period_end === "string" && d.period_end) setPeriodEnd(d.period_end);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load channel filter metadata");
      });
    return () => ctrl.abort();
  }, [retryKey]);

  const extra = buildFilterQuery(filter);
  const suffix = extra ? `&${extra.slice(1)}` : "";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Single Source of Truth Exports"
        title={t("Reports & Downloads", "Reports, Excel & PDF Download")}
        description="Every download queries the exact same Analytics Zone snapshot displayed in your dashboards — slice by channel or date before downloading."
        actions={
          <Link href="/reports/print" className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
            <Printer className="h-3.5 w-3.5" /> Printable CA / Board View
          </Link>
        }
      />

      {error && <ErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />}

      <FilterBar value={filter} channels={channels} anchorDate={periodEnd} onChange={setFilter} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {EXPORTS.map((ex) => (
          <SectionCard key={ex.key}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-slate-900">{ex.title}</h3><span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">{ex.tag}</span></div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{ex.desc}</p>
              </div>
              <a
                href={`/api/reports/export?type=${ex.key}${ex.key === "backup" ? "" : suffix}`}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <FileDown className="h-3.5 w-3.5" /> Download
              </a>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
