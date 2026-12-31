import { NextResponse } from "next/server";
import { computeRtoRiskMatrix } from "@/lib/engine/rto-risk";
import { getStore } from "@/lib/store";

export async function GET() {
  const s = getStore();
  return NextResponse.json({
    config: s.config,
    ...computeRtoRiskMatrix(s.orders),
  });
}
