import type { AnalyticsSnapshot } from "@/types/stockpilot";

export interface ScenarioInput {
  adSpendDeltaPct: number;       // -60 to +50
  pauseNegativeCm3Skus: boolean; // zeroes ad spend on SKUs with CM3 < 0
  rtoReductionPts: number;       // 0 to 15 percentage points reduced
  priceDeltaPct: number;         // -10 to +20
  cogsDeltaPct: number;          // -20 to +10
  recoverFeeOverchargesPct: number; // 0 to 100
}

export interface ScenarioResult {
  baseline_cm3: number;
  simulated_cm3: number;
  profit_unlocked: number;
  simulated_net_sales: number;
  simulated_ad_spend: number;
  simulated_rto_savings: number;
  simulated_fee_recovery: number;
  simulated_price_gain: number;
  simulated_cogs_savings: number;
  paused_sku_count: number;
  paused_sku_codes: string[];
  projected_margin_pct: number | null;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export function runWhatIfScenario(snap: AnalyticsSnapshot, input: ScenarioInput): ScenarioResult {
  const s = snap.summary;
  const r = snap.reconciliation_summary;

  // 1. Price lever on realized net sales
  const priceGain = r2((s.net_sales * input.priceDeltaPct) / 100);
  const simNetSales = r2(Math.max(0, s.net_sales + priceGain));

  // 2. COGS negotiation lever
  const cogsDelta = r2((s.cogs * input.cogsDeltaPct) / 100); // negative = savings
  const cogsSavings = r2(-cogsDelta);

  // 3. RTO reduction lever (proportional to baseline RTO rate)
  const rtoRatio = s.rto_rate_pct > 0 ? Math.min(1, input.rtoReductionPts / s.rto_rate_pct) : 0;
  const rtoSavings = r2(s.rto_cod_impact * rtoRatio);

  // 4. Fee overcharge recovery via Dispute Claim Pack
  const feeRecovery = r2(((r?.total_overcharge_inr ?? 0) * input.recoverFeeOverchargesPct) / 100);

  // 5. Ad spend lever + auto-pause negative-CM3 SKUs
  const negSkus = (snap.sku_profitability ?? []).filter((x) => x.cm3 !== null && x.cm3 < 0 && x.ad_spend > 0);
  const pausedSpend = input.pauseNegativeCm3Skus ? r2(negSkus.reduce((a, b) => a + b.ad_spend, 0)) : 0;
  const remainingAdBase = Math.max(0, s.ad_spend - pausedSpend);
  const simAdSpend = r2(Math.max(0, remainingAdBase * (1 + input.adSpendDeltaPct / 100)));
  const adSavings = r2(s.ad_spend - simAdSpend);

  const simCm3 = r2(s.cm3 + priceGain + cogsSavings + rtoSavings + feeRecovery + adSavings);
  const unlocked = r2(simCm3 - s.cm3);

  return {
    baseline_cm3: s.cm3,
    simulated_cm3: simCm3,
    profit_unlocked: unlocked,
    simulated_net_sales: simNetSales,
    simulated_ad_spend: simAdSpend,
    simulated_rto_savings: rtoSavings,
    simulated_fee_recovery: feeRecovery,
    simulated_price_gain: priceGain,
    simulated_cogs_savings: cogsSavings,
    paused_sku_count: input.pauseNegativeCm3Skus ? negSkus.length : 0,
    paused_sku_codes: input.pauseNegativeCm3Skus ? negSkus.map((x) => x.sku) : [],
    projected_margin_pct: simNetSales > 0 ? r2((simCm3 * 100) / simNetSales) : null,
  };
}
