"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChannelProfitabilityRow, DailyTrendRow } from "@/types/stockpilot";
import { formatChannel, formatINR, formatINRTick } from "@/lib/format";

const axisStyle = { fontSize: 11, fill: "#64748B" };

const toNum = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0));

export function WaterfallChart({
  gross,
  discounts,
  cancellations,
  refunds,
  cogs,
  variableFees,
  adSpend,
  cm3,
}: {
  gross: number;
  discounts: number;
  cancellations: number;
  refunds: number;
  cogs: number;
  variableFees: number;
  adSpend: number;
  cm3: number;
}) {
  const data = [
    { stage: "Gross Sales", value: gross, color: "#1D4ED8" },
    { stage: "Disc.", value: -discounts, color: "#D97706" },
    { stage: "Cancels", value: -cancellations, color: "#D97706" },
    { stage: "Refunds", value: -refunds, color: "#DC2626" },
    { stage: "COGS", value: -cogs, color: "#64748B" },
    { stage: "Fees & Pkg", value: -variableFees, color: "#475569" },
    { stage: "Ad Spend", value: -adSpend, color: "#7C3AED" },
    { stage: "CM3 Profit", value: cm3, color: cm3 >= 0 ? "#059669" : "#DC2626" },
  ];

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 6, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="stage" tick={axisStyle} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={formatINRTick} axisLine={false} tickLine={false} />
          <ReferenceLine y={0} stroke="#94A3B8" />
          <Tooltip
            formatter={(value) => [formatINR(toNum(value)), "Impact"]}
            contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.stage} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendAreaChart({ rows }: { rows: DailyTrendRow[] }) {
  const data = rows.map((r) => ({
    date: r.date.slice(5),
    "Net Sales": r.net_sales,
    CM2: r.cm2 ?? 0,
    CM3: r.cm3 ?? 0,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 6, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="date" tick={axisStyle} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={formatINRTick} axisLine={false} tickLine={false} />
          <ReferenceLine y={0} stroke="#94A3B8" />
          <Tooltip
            formatter={(value, name) => [formatINR(toNum(value)), String(name ?? "")]}
            contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area isAnimationActive={false} type="monotone" dataKey="Net Sales" stroke="#1D4ED8" fill="#DBEAFE" fillOpacity={0.55} strokeWidth={2} />
          <Area isAnimationActive={false} type="monotone" dataKey="CM2" stroke="#059669" fill="#D1FAE5" fillOpacity={0.35} strokeWidth={2} />
          <Area isAnimationActive={false} type="monotone" dataKey="CM3" stroke="#7C3AED" fill="#EDE9FE" fillOpacity={0.25} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChannelComparisonChart({ rows }: { rows: ChannelProfitabilityRow[] }) {
  const data = rows.map((c) => ({
    channel: formatChannel(c.channel),
    "Net Sales": c.net_sales,
    CM1: c.cm1 ?? 0,
    CM2: c.cm2 ?? 0,
    CM3: c.cm3 ?? 0,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 6, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="channel" tick={axisStyle} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
          <YAxis tick={axisStyle} tickFormatter={formatINRTick} axisLine={false} tickLine={false} />
          <ReferenceLine y={0} stroke="#94A3B8" />
          <Tooltip
            formatter={(value, name) => [formatINR(toNum(value)), String(name ?? "")]}
            contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Net Sales" fill="#1D4ED8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="CM1" fill="#0EA5E9" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="CM2" fill="#059669" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="CM3" fill="#7C3AED" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
