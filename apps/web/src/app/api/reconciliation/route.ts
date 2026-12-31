import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const s = getStore();
  return NextResponse.json({
    config: s.config,
    computed_at: s.snapshot.computed_at,
    summary: s.snapshot.reconciliation_summary,
    rows: s.snapshot.reconciliation_rows,
  });
}
