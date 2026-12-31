import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    status: "ok",
    service: "stockpilot-web",
    metric_version: store.snapshot.metric_version,
    is_demo: store.config.is_demo,
    orders_loaded: store.orders.length,
    computed_at: store.snapshot.computed_at,
  });
}
