"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

const ITEMS = [
  { label: "Overview — Executive Profitability", href: "/overview", group: "Navigate" },
  { label: "Sales Analytics — Orders & Revenue", href: "/sales", group: "Navigate" },
  { label: "Profit & CM1–CM3 — SKU Unit Economics", href: "/profitability", group: "Navigate" },
  { label: "Inventory — Multi-Outlet Stock Preview", href: "/inventory", group: "Navigate" },
  { label: "Reconciliation — Fee & Settlement Ledger", href: "/reconciliation", group: "Navigate" },
  { label: "BI & Alerts — Ask StockPilot Q&A", href: "/insights", group: "Navigate" },
  { label: "Profit Simulator — What-If Scenario Lab", href: "/simulator", group: "Tools" },
  { label: "Product Tour — Platform Overview", href: "/welcome", group: "Navigate" },
  { label: "Sign In — Preview RBAC Role", href: "/login", group: "Access" },
  { label: "Leakage Explorer — Priority Exceptions", href: "/leakage", group: "Navigate" },
  { label: "Upload Center — CSV Import & Error Reports", href: "/uploads", group: "Navigate" },
  { label: "Reports & Exports — CSV, Digest & Backup", href: "/reports", group: "Navigate" },
  { label: "Printable CA / Board Summary", href: "/reports/print", group: "Export" },
  { label: "Workspace Settings & Release Readiness", href: "/settings", group: "Navigate" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ITEMS.filter((i) => i.label.toLowerCase().includes(q)) : ITEMS;
  }, [query]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 transition hover:bg-slate-100 lg:inline-flex"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Quick jump...</span>
        <kbd className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-slate-200">Ctrl K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-24" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to page or report..."
                className="flex-1 text-sm outline-none"
              />
              <button onClick={() => setOpen(false)} aria-label="Close quick jump">
                <X className="h-4 w-4 text-slate-400 hover:text-slate-700" />
              </button>
            </div>
            <ul className="max-h-72 overflow-y-auto py-1">
              {filtered.map((item) => (
                <li key={item.href}>
                  <button
                    onClick={() => { setOpen(false); setQuery(""); router.push(item.href); }}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-brand-50"
                  >
                    <span className="font-medium text-slate-900">{item.label}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{item.group}</span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 && (
                <li className="px-4 py-6 text-center text-xs text-slate-400">No matching destinations</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
