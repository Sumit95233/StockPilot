"use client";

import React from "react";
import { Filter, X } from "lucide-react";
import { formatChannel } from "@/lib/format";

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

export function FilterBar({
  value,
  channels,
  onChange,
}: {
  value: FilterState;
  channels: string[];
  onChange: (next: FilterState) => void;
}) {
  const active = value.channel !== "all" || Boolean(value.from) || Boolean(value.to);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-card">
      <div className="flex items-center gap-1.5 pr-1 text-xs font-semibold text-slate-600">
        <Filter className="h-3.5 w-3.5 text-brand-600" />
        Slice:
      </div>
      <select
        aria-label="Filter by channel"
        value={value.channel}
        onChange={(e) => onChange({ ...value, channel: e.target.value })}
        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
      >
        <option value="all">All Channels</option>
        {channels.map((ch) => (
          <option key={ch} value={ch}>{formatChannel(ch)}</option>
        ))}
      </select>
      <input
        type="date"
        aria-label="From date"
        value={value.from}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-600"
      />
      <span className="text-xs text-slate-400">to</span>
      <input
        type="date"
        aria-label="To date"
        value={value.to}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-600"
      />
      {active && (
        <button
          onClick={() => onChange({ channel: "all", from: "", to: "" })}
          className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-3 w-3" /> Clear
        </button>
      )}
    </div>
  );
}
