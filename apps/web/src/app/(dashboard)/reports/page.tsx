"use client";

import React from "react";
import { FileDown } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/ui/primitives";

const EXPORTS = [
  { key: "executive", title: "Executive Profitability Summary", desc: "Frozen v1.0 rollups: Gross, Net Sales, CM1, CM2, CM3, RTO/COD impact, fee variance & settlement gap." },
  { key: "sku", title: "SKU Unit Economics Export", desc: "Per-SKU breakdown with direct & largest-remainder allocated ad spend — sum matches Dashboard identically." },
  { key: "channel", title: "Channel Comparison Export", desc: "Amazon, Flipkart, Myntra & Shopify comparison with prepaid/COD split, RTO %, and contribution margins." },
  { key: "claims", title: "Reconciliation Claim Pack", desc: "Filtered dispute-ready CSV containing OVERCHARGED, REFUND_MISMATCH, PENDING_SETTLEMENT & ORPHAN rows." },
];

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Single Source of Truth Exports"
        title="Reports & Downloads"
        description="Every download queries the exact same Analytics Zone snapshot displayed in your dashboards — zero mismatch between UI and Excel."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {EXPORTS.map((ex) => (
          <SectionCard key={ex.key}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{ex.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{ex.desc}</p>
              </div>
              <a
                href={`/api/reports/export?type=${ex.key}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <FileDown className="h-3.5 w-3.5" /> Download CSV
              </a>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
