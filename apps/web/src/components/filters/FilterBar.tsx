"use client";

import React from "react";
import { Filter, X } from "lucide-react";
import { formatChannel } from "@/lib/format";
import { useLanguage } from "@/components/providers/LanguageProvider";

export interface FilterState {
  channel: string;
  from: string;
  to: string;
}

export function buildFilterQuery(f: FilterState): string {
  const params = new URLSearchParams();
  if (f.channel && f.channel !== "all") params.set("channel", f.channel);
  if (f.from) params.set("from", f.from);
  if (f.to) params.set("to", f.to);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function FilterBar({
  value,
  channels,
  onChange,
  anchorDate = "2026-12-28",
}: {
  value: FilterState;
  channels: string[];
  onChange: (next: FilterState) => void;
  anchorDate?: string;
}) {
  const { t } = useLanguage();
  const baseId = React.useId();
  const active = value.channel !== "all" || Boolean(value.from) || Boolean(value.to);

  const presets = [
    { label: t("All Dates", "Sab Din"), days: null },
    { label: t("Last 7d", "7 Din"), days: 6 },
    { label: t("Last 14d", "14 Din"), days: 13 },
    { label: t("Last 30d", "30 Din"), days: 29 },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 shadow-card">
      <div className="flex items-center gap-1.5 pr-0.5 text-xs font-medium text-slate-600">
        <Filter className="h-3.5 w-3.5 text-brand-600" />
        <span className="hidden sm:inline">{t("Filter:", "Dekhein:")}</span>
      </div>
      <select
        id={`${baseId}-channel`}
        name="channel"
        aria-label="Filter by channel"
        value={value.channel}
        onChange={(e) => onChange({ ...value, channel: e.target.value })}
        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
      >
        <option value="all">{t("All Channels", "Saare Channels")}</option>
        {channels.map((ch) => (
          <option key={ch} value={ch}>{formatChannel(ch)}</option>
        ))}
      </select>
      <div className="flex flex-wrap items-center gap-1">
        {presets.map((p) => {
          const targetFrom = p.days === null ? "" : shiftDate(anchorDate, p.days);
          const targetTo = p.days === null ? "" : anchorDate;
          const isSelected = value.from === targetFrom && value.to === targetTo;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange({ ...value, from: targetFrom, to: targetTo })}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                isSelected ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 xl:ml-auto">
        <input
          id={`${baseId}-from`}
          name="from_date"
          type="date"
          aria-label="From date"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
          className="w-[126px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-brand-600"
        />
        <span className="text-[11px] text-slate-600">–</span>
        <input
          id={`${baseId}-to`}
          name="to_date"
          type="date"
          aria-label="To date"
          value={value.to}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
          className="w-[126px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-brand-600"
        />
      </div>
      {active && (
        <div className="flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-1.5 sm:w-auto sm:border-0 sm:pt-0">
          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
            {t("Showing:", "Abhi dikh raha:")} {value.channel === "all" ? t("All", "Sab") : formatChannel(value.channel)}{value.from ? ` • ${value.from}` : ""}{value.to ? ` → ${value.to}` : ""}
          </span>
          <button
            type="button"
            onClick={() => onChange({ channel: "all", from: "", to: "" })}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-3 w-3" /> {t("Reset", "Hatao")}
          </button>
        </div>
      )}
    </div>
  );
}
