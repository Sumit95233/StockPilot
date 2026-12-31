import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { isPostgresEnabled } from "@/lib/db/neon";
import { isBlobEnabled } from "@/lib/storage/blob";
import { getWorkspaceStoreAsync } from "@/lib/store";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const store = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({
    status: "ok",
    service: "stockpilot-web",
    storage_mode: isPostgresEnabled() ? "neon_postgres" : "demo_local",
    blob_enabled: isBlobEnabled(),
    metric_version: store.snapshot.metric_version,
    is_demo: store.config.is_demo,
    orders_loaded: store.orders.length,
    computed_at: store.snapshot.computed_at,
  });
}
