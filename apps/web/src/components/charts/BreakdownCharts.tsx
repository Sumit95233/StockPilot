"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChannelProfitabilityRow, ReconciliationSummary } from "@/types/stockpilot";
import { formatChannel } from "@/lib/format";

const axisStyle = { fontSize: 11, fill: "#64748B" };

export function ChannelRtoChart({
  rows,
  thresholdPct = 20,
}: {
  rows: ChannelProfitabilityRow[];
  thresholdPct?: number;
}) {
  const data = rows.map((c) => ({
    channel: formatChannel(c.channel),
    rto: c.rto_rate_pct,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="channel" tick={axisStyle} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
          <ReferenceLine y={thresholdPct} stroke="#DC2626" strokeDasharray="4 4" label={{ value: `Alert ${thresholdPct}%`, position: "insideTopRight", fill: "#DC2626", fontSize: 10 }} />
          <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, "RTO Rate"]} contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
          <Bar dataKey="rto" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.channel} fill={d.rto > thresholdPct ? "#DC2626" : "#059669"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReconStatusChart({ summary }: { summary: ReconciliationSummary }) {
  const data = [
    { name: "Matched", count: summary.matched_count, color: "#059669" },
    { name: "Overcharged", count: summary.overcharged_count, color: "#DC2626" },
    { name: "Pending SLA", count: summary.pending_settlement_count, color: "#D97706" },
    { name: "Refund Mis.", count: summary.refund_mismatch_count, color: "#B91C1C" },
    { name: "Orphan", count: summary.orphan_settlement_count, color: "#7C3AED" },
    { name: "Undercharged", count: summary.undercharged_count, color: "#1D4ED8" },
  ];

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={axisStyle} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
          <YAxis tick={axisStyle} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: number) => [v, "Records"]} contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
