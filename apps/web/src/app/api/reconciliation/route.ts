import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { getFilteredSnapshotAsync, parseSliceQuery } from "@/lib/engine/filter";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const { config, snapshot, available_channels } = await getFilteredSnapshotAsync(ctx.workspaceId, parseSliceQuery(req.nextUrl.searchParams));
  return NextResponse.json({
    config,
    available_channels,
    computed_at: snapshot.computed_at,
    period_start: snapshot.period_start,
    period_end: snapshot.period_end,
    summary: snapshot.reconciliation_summary,
    rows: snapshot.reconciliation_rows,
  });
}
