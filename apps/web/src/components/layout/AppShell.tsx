"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandPalette } from "./CommandPalette";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  AlertTriangle, BarChart3, Boxes, FileDown, GitCompareArrows, HelpCircle,
  Languages, LayoutDashboard, Lightbulb, Menu, RefreshCw, Settings, Sliders,
  Sparkles, ShieldCheck, TrendingUp, UploadCloud, X,
} from "lucide-react";

const NAV_GROUPS = [
  {
    labelEn: "Main Views", labelHi: "Mukhya Views",
    items: [
      { href: "/overview", labelEn: "Home Summary", labelHi: "Home Summary", icon: LayoutDashboard },
      { href: "/sales", labelEn: "Sales & Orders", labelHi: "Sales & Orders", icon: TrendingUp },
      { href: "/profitability", labelEn: "True Profit (CM1–3)", labelHi: "Asli Munafa", icon: BarChart3 },
      { href: "/inventory", labelEn: "Stock & Reorder", labelHi: "Stock & Reorder", icon: Boxes, tag: "Preview" },
      { href: "/reconciliation", labelEn: "Fees & Payouts", labelHi: "Fees & Payout", icon: GitCompareArrows },
      { href: "/insights", labelEn: "BI & Ask AI", labelHi: "AI Sawal-Jawab", icon: Lightbulb },
      { href: "/simulator", labelEn: "What-If Simulator", labelHi: "What-If Lab", icon: Sliders, tag: "New" },
    ],
  },
  {
    labelEn: "Actions & Help", labelHi: "Kaam & Madad",
    items: [
      { href: "/leakage", labelEn: "Loss Alerts", labelHi: "Nuksan Alerts", icon: AlertTriangle },
      { href: "/uploads", labelEn: "Upload Files", labelHi: "File Upload", icon: UploadCloud },
      { href: "/reports", labelEn: "Reports & PDF", labelHi: "Reports & PDF", icon: FileDown },
      { href: "/settings", labelEn: "Settings", labelHi: "Settings", icon: Settings },
      { href: "/help", labelEn: "Help & Glossary", labelHi: "Help & Guide", icon: HelpCircle, tag: "Easy" },
      { href: "/welcome", labelEn: "Product Tour", labelHi: "Product Tour", icon: Sparkles },
      { href: "/login", labelEn: "Account / Role", labelHi: "Login / Role", icon: ShieldCheck },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/overview", labelEn: "Home", labelHi: "Home", icon: LayoutDashboard },
  { href: "/profitability", labelEn: "Profit", labelHi: "Munafa", icon: BarChart3 },
  { href: "/uploads", labelEn: "Upload", labelHi: "Upload", icon: UploadCloud },
  { href: "/reconciliation", labelEn: "Fees", labelHi: "Fees", icon: GitCompareArrows },
  { href: "/leakage", labelEn: "Alerts", labelHi: "Alerts", icon: AlertTriangle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isHinglish, toggleMode, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("Kaveri Craft D2C (Demo)");
  const [isDemo, setIsDemo] = useState(true);
  const [alertCount, setAlertCount] = useState<number>(0);
  const [activeRole, setActiveRole] = useState<string>("owner");
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const { signal } = ctrl;
    void Promise.all([
      fetch("/api/workspaces", { signal }).then((r) => r.json()).catch(() => null),
      fetch("/api/alerts", { signal }).then((r) => r.json()).catch(() => null),
      fetch("/api/auth/session", { signal }).then((r) => r.json()).catch(() => null),
    ]).then(([ws, al, se]) => {
      if (signal.aborted) return;
      if (ws?.config) { setWorkspaceName(ws.config.name); setIsDemo(Boolean(ws.config.is_demo)); }
      if (al) setAlertCount(al.unacknowledged_count ?? 0);
      if (se?.role) setActiveRole(String(se.role));
    });
    return () => ctrl.abort();
  }, [pathname]);

  async function handleRefresh() {
    setRefreshing(true); setNotice(null);
    try {
      const res = await fetch("/api/internal/jobs/refresh", { method: "POST" });
      if (res.ok) {
        setNotice(t("Numbers recalculated!", "Saare numbers refresh ho gaye!"));
        setTimeout(() => window.location.reload(), 450);
      } else setNotice(t("Could not refresh right now.", "Abhi refresh nahi ho paya."));
    } finally { setRefreshing(false); }
  }

  const navContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link href="/overview" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-mono text-sm font-bold text-white">SP</div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">StockPilot</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{t("Easy Profit OS", "Aasaan Munafa OS")}</div>
          </div>
        </Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="h-5 w-5 text-slate-400" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.labelEn} className="mb-5">
            <div className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{t(group.labelEn, group.labelHi)}</div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || (pathname === "/" && item.href === "/overview");
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link href={item.href} onClick={() => setOpen(false)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${active ? "bg-brand-600/20 text-white ring-1 ring-brand-500/40" : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"}`}>
                      <span className="flex items-center gap-2.5"><Icon className="h-4 w-4 shrink-0" />{t(item.labelEn, item.labelHi)}</span>
                      {item.tag && item.href !== "/leakage" && <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${item.tag === "Easy" ? "bg-brand-600/30 text-sky-300" : "bg-slate-800 text-slate-400"}`}>{item.tag}</span>}
                      {item.href === "/leakage" && alertCount > 0 && <span className="rounded-full bg-loss-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">{alertCount}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-800 px-4 py-3.5 text-[11px] text-slate-500">
        <div className="flex items-center justify-between">
          <span>{t("Need help?", "Samajh nahi aaya?")}</span>
          <Link href="/help" onClick={() => setOpen(false)} className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-sky-300 hover:bg-slate-700">{t("Open Guide", "Guide Kholo")}</Link>
        </div>
        <p className="mt-2 leading-relaxed text-slate-500">{t("Spec v1.0 • Exact ₹ paise math", "Spec v1.0 • Ekdam sahi ₹ hisaab")}</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-brand-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white">Skip to main content</a>
      <aside className="hidden w-64 shrink-0 print:hidden lg:fixed lg:inset-y-0 lg:block">{navContent}</aside>
      {open && (
        <div className="fixed inset-0 z-50 flex print:hidden lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setOpen(false)} />
          <aside className="relative w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}
      <div className="flex flex-1 flex-col print:pl-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur print:hidden sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button onClick={() => setOpen(true)} className="shrink-0 rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="max-w-[140px] truncate text-sm font-semibold text-slate-900 sm:max-w-[220px] xl:max-w-none">{workspaceName}</span>
              {isDemo && <span className="hidden shrink-0 whitespace-nowrap rounded-md bg-warn-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warn-700 ring-1 ring-inset ring-warn-600/20 sm:inline-flex">Demo Data</span>}
              <Link href="/login" title="Switch workspace role" className="hidden shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-brand-50 hover:text-brand-700 xl:inline-flex">{activeRole}</Link>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={toggleMode} title={isHinglish ? "Switch language to English" : "Switch to easy Hinglish explanations"} aria-label={isHinglish ? "Hinglish — switch to English" : "EN / Hi — switch to Hinglish Easy Mode"} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${isHinglish ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              <Languages className="h-3.5 w-3.5" />
              <span>{isHinglish ? "Hinglish" : "EN / Hi"}</span>
            </button>
            <CommandPalette />
            <Link href="/uploads" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 sm:inline-flex">
              <UploadCloud className="h-3.5 w-3.5" />{t("Upload Data", "File Upload")}
            </Link>
            <button onClick={handleRefresh} disabled={refreshing} title={t("Recalculate all numbers", "Saare numbers dobara calculate karo")} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden xl:inline">{t("Recalculate", "Refresh")}</span>
            </button>
          </div>
        </header>
        {notice && <div className="mx-4 mt-3 rounded-lg border border-profit-200 bg-profit-50 px-4 py-2 text-xs font-medium text-profit-800 print:hidden sm:mx-6">{notice}</div>}
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 print:max-w-none print:p-0 sm:px-6 lg:pb-8">{children}</main>
        <Link
          href="/help"
          aria-label="Open Help & Glossary"
          title={t("Need help? Open Easy Guide & Glossary", "Samajh nahi aaya? Guide & Glossary kholo")}
          className="fixed bottom-5 right-5 z-30 hidden items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-600 print:hidden lg:inline-flex"
        >
          <HelpCircle className="h-4 w-4" />
          <span>{t("Help", "Madad")}</span>
        </Link>
        <nav aria-label="Mobile quick navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur print:hidden lg:hidden">
          {MOBILE_TABS.map((tab) => {
            const active = pathname === tab.href || (pathname === "/" && tab.href === "/overview");
            const Icon = tab.icon;
            return (
              <Link key={tab.href} href={tab.href} className={`relative flex flex-col items-center justify-center rounded-lg py-1 text-[10px] font-medium ${active ? "text-brand-700" : "text-slate-500"}`}>
                <Icon className="h-4 w-4" />
                <span className="mt-0.5">{t(tab.labelEn, tab.labelHi)}</span>
                {tab.href === "/leakage" && alertCount > 0 && <span className="absolute right-3 top-0.5 h-2 w-2 rounded-full bg-loss-600" />}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
