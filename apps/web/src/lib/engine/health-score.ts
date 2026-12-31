import type { AnalyticsSnapshot } from "@/types/stockpilot";

export interface HealthFactor {
  label: string;
  score: number;
  max: number;
  detail: string;
  tone: "profit" | "warn" | "loss";
}

export interface BusinessHealthScore {
  score: number;
  grade: "A" | "B" | "C" | "D";
  headline: string;
  factors: HealthFactor[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeBusinessHealthScore(snap: AnalyticsSnapshot): BusinessHealthScore {
  const s = snap.summary;
  const r = snap.reconciliation_summary;

  // 1. Contribution Margin (CM3 %) — 35 pts max (20%+ CM3 = full marks)
  const cm3Pct = s.cm3_pct ?? 0;
  const cm3Pts = Math.round(clamp(((cm3Pct + 10) / 30) * 35, 0, 35));
  const cm3Tone = cm3Pct >= 10 ? "profit" : cm3Pct >= 0 ? "warn" : "loss";

  // 2. RTO Discipline — 25 pts max (<= 5% = full marks, >= 30% = 0)
  const rtoPts = Math.round(clamp(((30 - s.rto_rate_pct) / 25) * 25, 0, 25));
  const rtoTone = s.rto_rate_pct <= 12 ? "profit" : s.rto_rate_pct <= 20 ? "warn" : "loss";

  // 3. Fee Reconciliation Cleanliness — 20 pts max (overcharge % of net sales)
  const overchargeRatio = s.net_sales > 0 ? (r.total_overcharge_inr / s.net_sales) * 100 : 0;
  const feePts = Math.round(clamp(((5 - overchargeRatio) / 5) * 20, 0, 20));
  const feeTone = r.overcharged_count === 0 ? "profit" : overchargeRatio <= 1.5 ? "warn" : "loss";

  // 4. Data Completeness & SKU Hygiene — 20 pts max
  const totalSkus = Math.max(1, snap.sku_profitability.length);
  const cleanSkus = snap.sku_profitability.filter((k) => !k.data_quality_flags.includes("UNMATCHED_SKU")).length;
  const dataPts = Math.round((cleanSkus / totalSkus) * 20);
  const dataTone = cleanSkus === totalSkus ? "profit" : dataPts >= 14 ? "warn" : "loss";

  const score = cm3Pts + rtoPts + feePts + dataPts;
  const grade = score >= 80 ? "A" : score >= 65 ? "B" : score >= 45 ? "C" : "D";
  const headline =
    grade === "A"
      ? "Strong unit economics — ready to scale winning SKUs."
      : grade === "B"
        ? "Healthy base with recoverable fee & RTO upside."
        : grade === "C"
          ? "Moderate leakage — fix top bleeders before raising ad spend."
          : "Urgent profit leak — pause negative-CM3 SKUs and dispute fees.";

  return {
    score,
    grade,
    headline,
    factors: [
      { label: "CM3 Margin", score: cm3Pts, max: 35, detail: s.cm3_pct === null ? 'N/A' : `${s.cm3_pct.toFixed(1)}%`, tone: cm3Tone },
      { label: "RTO Control", score: rtoPts, max: 25, detail: `${s.rto_rate_pct.toFixed(1)}% RTO`, tone: rtoTone },
      { label: "Fee Cleanliness", score: feePts, max: 20, detail: `${r.overcharged_count} overcharged`, tone: feeTone },
      { label: "COGS Coverage", score: dataPts, max: 20, detail: `${cleanSkus}/${snap.sku_profitability.length} SKUs`, tone: dataTone },
    ],
  };
}
