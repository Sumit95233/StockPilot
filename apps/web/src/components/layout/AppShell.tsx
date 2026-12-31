"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandPalette } from "./CommandPalette";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  FileDown,
  GitCompareArrows,
  LayoutDashboard,
  Lightbulb,
  Menu,
  RefreshCw,
  Settings,
  Sliders,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  UploadCloud,
  X,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "Core Intelligence",
    items: [
      { href: "/overview", label: "Overview", icon: LayoutDashboard },
      { href: "/sales", label: "Sales Analytics", icon: TrendingUp },
      { href: "/profitability", label: "Profit & CM1–CM3", icon: BarChart3 },
      { href: "/inventory", label: "Inventory", icon: Boxes, tag: "Preview" },
      { href: "/reconciliation", label: "Reconciliation", icon: GitCompareArrows },
      { href: "/insights", label: "BI & Alerts", icon: Lightbulb },
      { href: "/simulator", label: "Profit Simulator", icon: Sliders, tag: "New" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/leakage", label: "Leakage Explorer", icon: AlertTriangle },
      { href: "/uploads", label: "Upload Center", icon: UploadCloud },
      { href: "/reports", label: "Reports & Exports", icon: FileDown },
      { href: "/settings", label: "Workspace Settings", icon: Settings },
      { href: "/welcome", label: "Product Tour", icon: Sparkles },
      { href: "/login", label: "Sign In / Role", icon: ShieldCheck },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("Kaveri Craft D2C (Demo)");
  const [isDemo, setIsDemo] = useState(true);
  const [alertCount, setAlertCount] = useState<number>(0);
  const [activeRole, setActiveRole] = useState<string>("owner");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetch("/api/workspaces")
      .then((r) => r.json())
      .then((d) => {
        if (d.config) {
          setWorkspaceName(d.config.name);
          setIsDemo(Boolean(d.config.is_demo));
        }
      })
      .catch(() => undefined);
    fetch("/api/alerts")
      .then((r) => r.json())
      .then((d) => setAlertCount(d.unacknowledged_count ?? 0))
      .catch(() => undefined);
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => { if (d.role) setActiveRole(String(d.role)); })
      .catch(() => undefined);
  }, [pathname]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await fetch("/api/internal/jobs/refresh", { method: "POST" });
      window.location.reload();
    } finally {
      setRefreshing(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link href="/overview" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-mono text-sm font-bold text-white">
            SP
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">StockPilot</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Profitability OS
            </div>
          </div>
        </Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation">
          <X className="h-5 w-5 text-slate-400" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5">
            <div className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || (pathname === "/" && item.href === "/overview");
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? "bg-brand-600/20 text-white ring-1 ring-brand-500/40"
                          : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </span>
                      {item.tag && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-400">
                          {item.tag}
                        </span>
                      )}
                      {item.href === "/leakage" && alertCount > 0 && (
                        <span className="rounded-full bg-loss-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {alertCount}
                        </span>
                      )}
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
          <span>Metric Spec</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            v1.0 frozen
          </span>
        </div>
        <p className="mt-2 leading-relaxed text-slate-500">
          3-Zone Pipeline: Raw → Cleaned → Analytics
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="hidden w-64 shrink-0 print:hidden lg:fixed lg:inset-y-0 lg:block">{navContent}</aside>

      {open && (
        <div className="fixed inset-0 z-50 flex print:hidden lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setOpen(false)} />
          <aside className="relative w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col print:pl-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur print:hidden sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="max-w-[165px] truncate text-sm font-semibold text-slate-900 sm:max-w-none">{workspaceName}</span>
              {isDemo && (
                <span className="shrink-0 whitespace-nowrap rounded-md bg-warn-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warn-700 ring-1 ring-inset ring-warn-600/20">
                  Demo Data
                </span>
              )}
              <Link href="/login" title="Switch workspace role" className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-brand-50 hover:text-brand-700 sm:inline-flex">
                {activeRole}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <CommandPalette />
            <Link
              href="/uploads"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 sm:inline-flex"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Data
            </Link>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Recalculate</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 print:max-w-none print:p-0 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
