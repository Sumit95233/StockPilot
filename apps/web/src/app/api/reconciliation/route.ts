import { NextRequest, NextResponse } from "next/server";
import { getFilteredSnapshot, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const { config, snapshot, available_channels } = getFilteredSnapshot(parseSliceQuery(req.nextUrl.searchParams));
  return NextResponse.json({
    config,
    available_channels,
    computed_at: snapshot.computed_at,
    summary: snapshot.reconciliation_summary,
    rows: snapshot.reconciliation_rows,
  });
}
