import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAction, resolveRequestRole } from "@/lib/auth/guard";
import { getWorkspaceStoreAsync, toggleExceptionAckAsync } from "@/lib/store";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const s = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({
    config: s.config,
    alerts: s.snapshot.leakage_exceptions,
    unacknowledged_count: s.snapshot.leakage_exceptions.filter((e) => !e.acknowledged).length,
  });
}

export async function PATCH(req: NextRequest) {
  const guard = requireWorkspaceAction(req, "acknowledge_alerts");
  if (!guard.ok) return guard.response;
  const body = await req.json();
  if (!body?.id) {
    return NextResponse.json({ error: { code: "MISSING_ID", message: "Alert id is required." } }, { status: 400 });
  }
  const s = await toggleExceptionAckAsync(guard.workspaceId, String(body.id), Boolean(body.acknowledged));
  return NextResponse.json({
    alerts: s.snapshot.leakage_exceptions,
    unacknowledged_count: s.snapshot.leakage_exceptions.filter((e) => !e.acknowledged).length,
  });
}
