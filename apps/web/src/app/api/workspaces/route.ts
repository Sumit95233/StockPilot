import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAction, resolveRequestRole } from "@/lib/auth/guard";
import { getWorkspaceStoreAsync, resetStoreAsync, updateConfigAsync } from "@/lib/store";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const s = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({
    config: s.config,
    counts: {
      sku_costs: s.sku_costs.length,
      orders: s.orders.length,
      returns: s.returns.length,
      settlements: s.settlements.length,
      ad_spend: s.ad_spend.length,
      uploads: s.uploads.length,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const guard = requireWorkspaceAction(req, "edit_settings");
  if (!guard.ok) return guard.response;
  const body = await req.json();
  const s = await updateConfigAsync(guard.workspaceId, {
    ...(body.name !== undefined ? { name: String(body.name).trim() || "StockPilot Workspace" } : {}),
    ...(body.tax_basis === "gst_inclusive" || body.tax_basis === "gst_exclusive" ? { tax_basis: body.tax_basis } : {}),
    ...(typeof body.fee_tolerance_inr === "number" && body.fee_tolerance_inr >= 0 ? { fee_tolerance_inr: body.fee_tolerance_inr } : {}),
    ...(typeof body.fee_tolerance_pct === "number" && body.fee_tolerance_pct >= 0 ? { fee_tolerance_pct: body.fee_tolerance_pct } : {}),
    ...(typeof body.rto_alert_pct === "number" && body.rto_alert_pct >= 0 ? { rto_alert_pct: body.rto_alert_pct } : {}),
    ...(typeof body.refund_alert_pct === "number" && body.refund_alert_pct >= 0 ? { refund_alert_pct: body.refund_alert_pct } : {}),
    ...(typeof body.settlement_sla_days === "number" && body.settlement_sla_days >= 1 ? { settlement_sla_days: Math.floor(body.settlement_sla_days) } : {}),
  });
  return NextResponse.json({ config: s.config, summary: s.snapshot.summary });
}

export async function POST(req: NextRequest) {
  const guard = requireWorkspaceAction(req, "delete_workspace_data");
  if (!guard.ok) return guard.response;
  const body = await req.json();
  const action = body?.action;
  if (action === "load_demo") {
    const s = await resetStoreAsync(guard.workspaceId, true);
    return NextResponse.json({ status: "demo_loaded", config: s.config, summary: s.snapshot.summary });
  }
  if (action === "reset_empty") {
    const s = await resetStoreAsync(guard.workspaceId, false);
    return NextResponse.json({ status: "workspace_cleared", config: s.config, summary: s.snapshot.summary });
  }
  return NextResponse.json({ error: { code: "INVALID_ACTION", message: "Expected action: load_demo | reset_empty" } }, { status: 400 });
}
