import React from "react";
import type { ReconStatus, Severity } from "@/types/stockpilot";
import { HelpTip } from "./HelpTip";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700">{eyebrow}</p>
        )}
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">{actions}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-200/90 bg-white shadow-card ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div>
            {title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-600">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  tone = "default",
  badge,
  helpKey,
  helpTop,
}: {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "profit" | "loss" | "warn" | "brand";
  badge?: string;
  helpKey?: string;
  helpTop?: boolean;
}) {
  const toneText = {
    default: "text-slate-900",
    profit: "text-profit-700",
    loss: "text-loss-700",
    warn: "text-warn-700",
    brand: "text-brand-700",
  }[tone];

  const toneDot = {
    default: "bg-slate-300",
    profit: "bg-emerald-700",
    loss: "bg-red-700",
    warn: "bg-amber-700",
    brand: "bg-brand-600",
  }[tone];

  return (
    <div className="relative rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-card transition-colors duration-150 hover:border-slate-300 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-600">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${toneDot}`} aria-hidden="true" />
          <span className="truncate">{label}</span>
          {helpKey && <HelpTip termKey={helpKey} preferTop={helpTop} />}
        </span>
        {badge && (
          <span className="hidden shrink-0 whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 xl:inline-flex">
            {badge}
          </span>
        )}
      </div>
      <div className={`mt-2 whitespace-nowrap font-mono text-lg font-semibold tracking-tight tabular-nums sm:text-xl ${toneText}`}>
        {value}
      </div>
      {sublabel && <p className="mt-1 text-xs leading-snug text-slate-600">{sublabel}</p>}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    critical: "bg-loss-50 text-loss-700 ring-loss-600/20",
    high: "bg-orange-50 text-orange-700 ring-orange-600/20",
    medium: "bg-warn-50 text-warn-700 ring-warn-600/20",
    low: "bg-slate-100 text-slate-700 ring-slate-500/20",
  };
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${styles[severity]}`}>
      {severity}
    </span>
  );
}

export function ReconBadge({ status }: { status: ReconStatus }) {
  const map: Record<ReconStatus, { label: string; cls: string }> = {
    MATCHED: { label: "Matched", cls: "bg-profit-50 text-profit-700 ring-profit-600/20" },
    OVERCHARGED: { label: "Overcharged", cls: "bg-loss-50 text-loss-700 ring-loss-600/20" },
    UNDERCHARGED: { label: "Undercharged", cls: "bg-brand-50 text-brand-700 ring-brand-600/20" },
    PENDING_SETTLEMENT: { label: "Pending SLA", cls: "bg-warn-50 text-warn-700 ring-warn-600/20" },
    REFUND_MISMATCH: { label: "Refund Mismatch", cls: "bg-loss-50 text-loss-700 ring-loss-600/25" },
    ORPHAN_SETTLEMENT: { label: "Orphan Payout", cls: "bg-purple-50 text-purple-700 ring-purple-600/20" },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function LoadingState({ label = "Loading analytics snapshot..." }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-5">
      <div className="space-y-2 border-b border-slate-200 pb-4">
        <div className="h-3 w-36 animate-pulse rounded bg-slate-200/80" />
        <div className="h-7 w-64 animate-pulse rounded-md bg-slate-200/80" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200/70" />
            <div className="h-6 w-28 animate-pulse rounded bg-slate-200/90" />
            <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-600">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Could not load data",
  body = "Please check your internet connection and try again.",
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center rounded-xl border border-loss-200 bg-loss-50/70 px-6 py-12 text-center">
      <h3 className="text-sm font-semibold text-loss-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-loss-800">{body}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          Retry
        </button>
      )}
    </div>
  );
}
