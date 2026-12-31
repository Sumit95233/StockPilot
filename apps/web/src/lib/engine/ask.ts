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

  if (/(gst|tcs|tds|tax|withhold)/.test(q)) {
    return {
      question: rawQuestion,
      headline: `TCS/TDS withholding totals ${formatINR(r.total_tcs_tds)} — tracked strictly as a cash-flow timing line, not a P&L expense.`,
      detail: `Keeping TCS/TDS separate from CM1/CM2/CM3 prevents falsely understating profitability while ensuring your bank payout reconciliation matches Seller Central reports.`,
      metrics: [
        { label: "TCS / TDS Held", value: formatINR(r.total_tcs_tds) },
        { label: "Actual Bank Payout", value: formatINR(r.total_actual_payout) },
        { label: "Net Fee Variance", value: formatINR(r.net_fee_variance) },
      ],
      suggested_link: { href: "/reconciliation", label: "Inspect TCS/TDS Lines" },
      grounding,
    };
  }

  if (/(fee|overcharge|mismatch|reconcil|deduct|settlement|payout|pending|bank|utr)/.test(q)) {
    return {
      question: rawQuestion,
      headline: `${r.overcharged_count} orders were overcharged (${formatINR(r.total_overcharge_inr)}); ${r.pending_settlement_count} payouts (${formatINR(r.pending_payout_inr)}) are past SLA.`,
      detail: `Expected fees totaled ${formatINR(r.total_expected_fee)} vs charged ${formatINR(r.total_charged_fee)} (net variance ${formatINR(r.net_fee_variance)}). Also flagged: ${r.refund_mismatch_count} refund mismatch and ${r.orphan_settlement_count} orphan payout rows. Use the Claim Ticket button in Reconciliation to copy ready-to-send disputes.`,
      metrics: [
        { label: "Overcharged Fees", value: formatINR(r.total_overcharge_inr) },
        { label: "Pending Payout Gap", value: formatINR(r.pending_payout_inr) },
        { label: "TCS/TDS (Cash-flow)", value: formatINR(r.total_tcs_tds) },
      ],
      suggested_link: { href: "/reconciliation", label: "Open Reconciliation Ledger" },
      grounding,
    };
  }

  if (/(compare|channel|amazon|flipkart|myntra|shopify|vs)/.test(q) && snap.channel_profitability.length > 0) {
    const ranked = [...snap.channel_profitability].sort((a, b) => (b.cm3 ?? -9e9) - (a.cm3 ?? -9e9));
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    return {
      question: rawQuestion,
      headline: `${formatChannel(best.channel)} leads on CM3 (${formatINR(best.cm3)}), while ${formatChannel(worst.channel)} trails (${formatINR(worst.cm3)}).`,
      detail: ranked
        .map((c) => `${formatChannel(c.channel)}: Net ${formatINR(c.net_sales, true)}, CM3 ${c.cm3 === null ? "missing COGS" : formatINR(c.cm3, true)}, RTO ${formatPct(c.rto_rate_pct)}`)
        .join(" • "),
      metrics: [
        { label: "Top Channel", value: formatChannel(best.channel) },
        { label: "Top CM3", value: formatINR(best.cm3) },
        { label: "Lowest Channel CM3", value: formatINR(worst.cm3) },
      ],
      suggested_link: { href: "/profitability", label: "Compare Channel Economics" },
      grounding,
    };
  }

  if (/(best|winner|top|zyada|highest profit|profitable)/.test(q)) {
    const winners = [...snap.sku_profitability]
      .filter((x) => x.cm3 !== null && x.cm3 > 0)
      .sort((a, b) => (b.cm3 ?? 0) - (a.cm3 ?? 0));
    const best = winners[0];
    return {
      question: rawQuestion,
      headline: best
        ? `${best.sku} (${best.product_name}) is your #1 profit driver at ${formatINR(best.cm3)} CM3 (${formatPct(best.cm3_pct)}).`
        : "No profitable SKUs recorded in this filtered slice yet.",
      detail: best
        ? `Generated ${formatINR(best.net_sales)} net sales across ${best.units_ordered} ordered units with ${formatINR(best.ad_spend)} ad spend. Scale inventory and budget here first.`
        : "Upload complete SKU costs and settlements to surface winning products.",
      metrics: [
        { label: "Profitable SKUs", value: String(winners.length) },
        { label: "Top SKU CM3", value: best ? formatINR(best.cm3) : "—" },
        { label: "Top SKU Net Sales", value: best ? formatINR(best.net_sales) : "—" },
      ],
      suggested_link: { href: "/profitability", label: "Open SKU Unit Economics" },
      grounding,
    };
  }

  if (/(break[- ]?even|min roas|minimum roas|pricing|price)/.test(q)) {
    const minRoas = s.cm2 > 0 ? s.net_sales / s.cm2 : null;
    const cm2Margin = s.net_sales > 0 ? (s.cm2 / s.net_sales) * 100 : 0;
    return {
      question: rawQuestion,
      headline: minRoas !== null
        ? `Blended Break-Even ROAS is ${minRoas.toFixed(2)}x (CM2 margin ${formatPct(cm2Margin)}).`
        : "CM2 is currently non-positive — paid ads cannot break even until unit costs or fees improve.",
      detail: `Every ₹100 of net sales leaves ${formatINR(cm2Margin)} after COGS and variable fees to cover marketing. Open any SKU drawer in Profitability for SKU-specific Min ROAS and Max CAC.`,
      metrics: [
        { label: "Break-Even ROAS", value: minRoas !== null ? `${minRoas.toFixed(2)}x` : "N/A" },
        { label: "Blended ROAS", value: snap.cac_metrics.roas !== null ? `${snap.cac_metrics.roas.toFixed(2)}x` : "—" },
        { label: "CM2 Cushion", value: formatINR(s.cm2) },
      ],
      suggested_link: { href: "/simulator", label: "Open Profit Simulator" },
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
      suggested_link: { href: "/uploads", label: "Upload sku_costs CSV/XLSX" },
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
