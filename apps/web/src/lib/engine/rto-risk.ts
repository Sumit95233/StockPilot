import type { ChannelType, OrderRecord, PaymentMode } from "@/types/stockpilot";

export interface RtoRiskRow {
  channel: ChannelType;
  payment_mode: PaymentMode;
  total_orders: number;
  shipped_orders: number;
  rto_orders: number;
  returned_orders: number;
  gross_sales: number;
  rto_rate_pct: number;
  return_rate_pct: number;
  risk_level: "HIGH" | "MEDIUM" | "LOW";
}

export interface RtoRiskSummary {
  cod_rto_rate_pct: number;
  prepaid_rto_rate_pct: number;
  matrix: RtoRiskRow[];
}

const pct = (num: number, den: number) => (den > 0 ? Math.round((num * 10000) / den) / 100 : 0);

export function computeRtoRiskMatrix(orders: OrderRecord[]): RtoRiskSummary {
  const buckets = new Map<string, { channel: ChannelType; payment_mode: PaymentMode; total: number; shipped: number; rto: number; returned: number; gross: number }>();

  for (const o of orders) {
    const key = `${o.channel}|${o.payment_mode}`;
    let b = buckets.get(key);
    if (!b) {
      b = { channel: o.channel, payment_mode: o.payment_mode, total: 0, shipped: 0, rto: 0, returned: 0, gross: 0 };
      buckets.set(key, b);
    }
    b.total += 1;
    b.gross = Math.round((b.gross + o.gross_sales) * 100) / 100;
    if (o.status !== "cancelled") b.shipped += 1;
    if (o.status === "rto") b.rto += 1;
    else if (o.status === "returned") b.returned += 1;
  }

  const matrix: RtoRiskRow[] = [...buckets.values()]
    .sort((a, b) => a.channel.localeCompare(b.channel) || a.payment_mode.localeCompare(b.payment_mode))
    .map((b) => {
      const rtoRate = pct(b.rto, b.shipped);
      return {
        channel: b.channel,
        payment_mode: b.payment_mode,
        total_orders: b.total,
        shipped_orders: b.shipped,
        rto_orders: b.rto,
        returned_orders: b.returned,
        gross_sales: b.gross,
        rto_rate_pct: rtoRate,
        return_rate_pct: pct(b.returned, b.shipped),
        risk_level: rtoRate >= 20 ? "HIGH" : rtoRate >= 10 ? "MEDIUM" : "LOW",
      };
    });

  const codShip = matrix.filter((r) => r.payment_mode === "cod").reduce((a, b) => a + b.shipped_orders, 0);
  const codRto = matrix.filter((r) => r.payment_mode === "cod").reduce((a, b) => a + b.rto_orders, 0);
  const preShip = matrix.filter((r) => r.payment_mode === "prepaid").reduce((a, b) => a + b.shipped_orders, 0);
  const preRto = matrix.filter((r) => r.payment_mode === "prepaid").reduce((a, b) => a + b.rto_orders, 0);

  return {
    cod_rto_rate_pct: pct(codRto, codShip),
    prepaid_rto_rate_pct: pct(preRto, preShip),
    matrix,
  };
}
