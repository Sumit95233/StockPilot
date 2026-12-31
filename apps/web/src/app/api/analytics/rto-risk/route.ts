import { NextRequest, NextResponse } from "next/server";
import { parseSliceQuery } from "@/lib/engine/filter";
import { computeRtoRiskMatrix } from "@/lib/engine/rto-risk";
import { getStore } from "@/lib/store";

export async function GET(req: NextRequest) {
  const s = getStore();
  const q = parseSliceQuery(req.nextUrl.searchParams);
  const filteredOrders = s.orders.filter((o) => {
    if (q.channel && o.channel !== q.channel) return false;
    if (q.from && o.order_date < q.from) return false;
    if (q.to && o.order_date > q.to) return false;
    return true;
  });
  return NextResponse.json({
    config: s.config,
    ...computeRtoRiskMatrix(filteredOrders),
  });
}
