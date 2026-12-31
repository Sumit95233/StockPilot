import type { AnalyticsSnapshot } from "@/types/stockpilot";
import { formatChannel, formatINR, formatPct } from "../format";

export interface AskAnswer {
  question: string;
  headline: string;
  detail: string;
  metrics: { label: string; value: string }[];
  suggested_link: { href: string; label: string };
  grounding: string;
}

export function answerBusinessQuestion(rawQuestion: string, snap: AnalyticsSnapshot): AskAnswer {
  const q = rawQuestion.trim().toLowerCase();
  const s = snap.summary;
  const r = snap.reconciliation_summary;
  const grounding = `Grounded strictly in Analytics Snapshot (${snap.period_start} → ${snap.period_end}, Metric Spec v${snap.metric_version})`;

  if (/(rto|cod|return|refund)/.test(q)) {
    const worst = [...snap.channel_profitability].sort((a, b) => b.rto_rate_pct - a.rto_rate_pct)[0];
    return {
      question: rawQuestion,
      headline: worst
        ? `${formatChannel(worst.channel)} has the highest RTO rate at ${formatPct(worst.rto_rate_pct)} (${formatINR(worst.rto_cod_impact)} loss).`
        : "No shipped channel data available yet.",
      detail: `Across all channels, ${s.rto_orders} RTO orders cost ${formatINR(s.rto_cod_impact)} (forward/reverse shipping, non-recoverable fees, and damaged COGS). Add COD OTP/confirmation and review high-RTO pincodes.`,
      metrics: [
        { label: "Total RTO/COD Impact", value: formatINR(s.rto_cod_impact) },
        { label: "Blended RTO Rate", value: formatPct(s.rto_rate_pct) },
        { label: "Refunds & Returns", value: formatINR(s.refunds) },
      ],
      suggested_link: { href: "/leakage", label: "Open Leakage Explorer" },
      grounding,
    };
  }

  if (/(fee|overcharge|mismatch|reconcil|deduct|settlement|payout|pending|bank|utr)/.test(q)) {
    return {
      question: rawQuestion,
      headline: `${r.overcharged_count} orders were overcharged (${formatINR(r.total_overcharge_inr)}); ${r.pending_settlement_count} payouts (${formatINR(r.pending_payout_inr)}) are past SLA.`,
      detail: `Expected fees totaled ${formatINR(r.total_expected_fee)} vs charged ${formatINR(r.total_charged_fee)} (net variance ${formatINR(r.net_fee_variance)}). Also flagged: ${r.refund_mismatch_count} refund mismatch and ${r.orphan_settlement_count} orphan payout rows.`,
      metrics: [
        { label: "Overcharged Fees", value: formatINR(r.total_overcharge_inr) },
        { label: "Pending Payout Gap", value: formatINR(r.pending_payout_inr) },
        { label: "TCS/TDS (Cash-flow)", value: formatINR(r.total_tcs_tds) },
      ],
      suggested_link: { href: "/reconciliation", label: "Open Reconciliation Ledger" },
      grounding,
    };
  }

  if (/(loss|losing|bleed|negative|worst|sku|product|kaunsa)/.test(q) && !/cogs|missing/.test(q)) {
    const losers = snap.sku_profitability.filter((x) => x.cm3 !== null && x.cm3 < 0);
    const worst = losers[0];
    return {
      question: rawQuestion,
      headline: worst
        ? `${worst.sku} (${worst.product_name}) is your biggest loss-maker at ${formatINR(worst.cm3)} CM3.`
        : "Great news — zero negative-CM3 SKUs detected in this period.",
      detail: worst
        ? `${losers.length} SKU(s) are negative at CM3. Worst SKU spent ${formatINR(worst.ad_spend)} on ads and ${formatINR(worst.variable_fees)} on fees/packaging against ${formatINR(worst.net_sales)} net sales.`
        : "All mapped SKUs currently generate positive contribution after COGS, fees, and ads.",
      metrics: [
        { label: "Negative-CM3 SKUs", value: String(losers.length) },
        { label: "Worst SKU CM3", value: worst ? formatINR(worst.cm3) : "—" },
        { label: "Overall CM3", value: formatINR(s.cm3) },
      ],
      suggested_link: { href: "/profitability", label: "Inspect SKU Unit Economics" },
      grounding,
    };
  }

  if (/(cogs|unmatched|missing|cost)/.test(q)) {
    const missing = snap.sku_profitability.filter((x) => x.data_quality_flags.includes("UNMATCHED_SKU"));
    return {
      question: rawQuestion,
      headline: missing.length > 0
        ? `${missing.length} SKU(s) are missing COGS: ${missing.map((m) => m.sku).join(", ")}.`
        : "All active SKUs have matching effective-dated COGS.",
      detail: "Orders with unmatched SKUs are never silently dropped — they stay flagged until you upload unit_cogs and packaging_cost in sku_costs.",
      metrics: [
        { label: "Unmatched SKUs", value: String(missing.length) },
        { label: "COGS Known Total", value: formatINR(s.cogs) },
      ],
      suggested_link: { href: "/uploads", label: "Upload sku_costs CSV" },
      grounding,
    };
  }

  if (/(ad|ads|roas|cac|marketing|spend)/.test(q)) {
    const c = snap.cac_metrics;
    return {
      question: rawQuestion,
      headline: `Blended ad spend is ${formatINR(c.total_ad_spend)} with ${c.roas !== null ? `${c.roas.toFixed(2)}x` : "—"} ROAS and ${c.cm2_payback_ratio !== null ? `${c.cm2_payback_ratio.toFixed(2)}x` : "—"} CM2 payback.`,
      detail: `Blended CAC is ${formatINR(c.cac)} across ${c.acquired_customers} acquired customers. Target CM2 payback > 1.5x before scaling budgets.`,
      metrics: [
        { label: "Total Ad Spend", value: formatINR(c.total_ad_spend) },
        { label: "Attributed Revenue", value: formatINR(c.attributed_revenue) },
        { label: "Blended CAC", value: formatINR(c.cac) },
      ],
      suggested_link: { href: "/profitability", label: "Review Ad Allocation" },
      grounding,
    };
  }

  // Default: executive CM1/CM2/CM3 & top actions summary
  const top = snap.leakage_exceptions.slice(0, 3);
  return {
    question: rawQuestion,
    headline: `Net Sales ${formatINR(s.net_sales)} → CM1 ${formatINR(s.cm1)} (${formatPct(s.cm1_pct)}) → CM2 ${formatINR(s.cm2)} (${formatPct(s.cm2_pct)}) → CM3 ${formatINR(s.cm3)} (${formatPct(s.cm3_pct)}).`,
    detail: top.length > 0
      ? `Top priority actions: ${top.map((t, i) => `(${i + 1}) ${t.what_happened}`).join(" ")}`
      : "No open leakage exceptions detected.",
    metrics: [
      { label: "Total Orders", value: String(s.total_orders) },
      { label: "CM3 Profit", value: formatINR(s.cm3) },
      { label: "Open Exceptions", value: String(snap.leakage_exceptions.filter((e) => !e.acknowledged).length) },
    ],
    suggested_link: { href: "/overview", label: "View Executive Overview" },
    grounding,
  };
}
