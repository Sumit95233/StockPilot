"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

const ITEMS = [
  { label: "Home Summary — Profit Overview", href: "/overview", group: "View", kw: "home dashboard summary munafa cm1 cm2 cm3 health score" },
  { label: "Sales & Orders — Revenue & Mix", href: "/sales", group: "View", kw: "orders bikri gross net cod prepaid" },
  { label: "True Profit (CM1–CM3) — Per Product", href: "/profitability", group: "View", kw: "munafa margin sku cost cogs ad spend roas cac" },
  { label: "Stock & Reorder — Multi-Outlet", href: "/inventory", group: "View", kw: "inventory stockout reorder po supplier" },
  { label: "Fees & Payouts — Claim Tickets", href: "/reconciliation", group: "View", kw: "overcharge fees settlement utr bank payout claim dispute" },
  { label: "BI & Ask AI — Hinglish Q&A + WhatsApp", href: "/insights", group: "View", kw: "ai ask sawal jawab whatsapp brief digest" },
  { label: "What-If Simulator — Profit Scenario Lab", href: "/simulator", group: "Tools", kw: "simulate turnaround pricing ads rto" },
  { label: "Loss Alerts — Leakage Explorer", href: "/leakage", group: "Action", kw: "loss nuksan alerts rto cod" },
  { label: "Upload Files — Excel (.xlsx) & CSV", href: "/uploads", group: "Action", kw: "upload excel xlsx csv import template" },
  { label: "Reports & PDF — Exports & Backup", href: "/reports", group: "Export", kw: "export csv whatsapp backup dpdp" },
  { label: "Printable CA / Board PDF Pack", href: "/reports/print", group: "Export", kw: "pdf print ca board audit" },
  { label: "Help & Glossary — Easy Guide", href: "/help", group: "Help", kw: "help guide faq glossary hindi hinglish matlab" },
  { label: "Product Tour — Platform Overview", href: "/welcome", group: "Help", kw: "tour welcome intro demo" },
  { label: "Settings — Thresholds & Backup", href: "/settings", group: "Setup", kw: "settings gst sla tolerance backup" },
  { label: "Account / Role — Sign In & Sign Up", href: "/login", group: "Access", kw: "login signup password account role viewer" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((v) => !v); }
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ITEMS.filter((i) => `${i.label} ${i.kw}`.toLowerCase().includes(q)) : ITEMS;
  }, [query]);

  return (
    <>
      <button onClick={() => setOpen(true)} className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 transition hover:bg-slate-100 lg:inline-flex">
        <Search className="h-3.5 w-3.5" />
        <span>Search...</span>
        <kbd className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-24" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input id="command-palette-search" name="command_search" aria-label="Jump to page or search StockPilot" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type munafa, upload, fees, pdf, help..." className="flex-1 text-sm outline-none" />
              <button onClick={() => setOpen(false)} aria-label="Close quick jump"><X className="h-4 w-4 text-slate-400 hover:text-slate-700" /></button>
            </div>
            <ul className="max-h-72 overflow-y-auto py-1">
              {filtered.map((item) => (
                <li key={item.href}>
                  <button onClick={() => { setOpen(false); setQuery(""); router.push(item.href); }} className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-brand-50">
                    <span className="font-medium text-slate-900">{item.label}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{item.group}</span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 && <li className="px-4 py-6 text-center text-xs text-slate-400">No matching page found — try &quot;help&quot; or &quot;upload&quot;</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
