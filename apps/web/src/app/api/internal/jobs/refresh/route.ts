import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { resolveRequestRole } from "@/lib/auth/guard";
import { DEMO_WORKSPACE_ID } from "@/lib/db/neon";
import { recordMetric } from "@/lib/metrics";
import { refreshAnalyticsAsync } from "@/lib/store";

async function runRefresh(workspaceId: string) {
  const t0 = Date.now();
  const s = await refreshAnalyticsAsync(workspaceId);
  const durationMs = Date.now() - t0;
  recordMetric("cron.refresh", 1, { outcome: "completed" });
  recordMetric("cron.refresh.duration_ms", durationMs);
  return NextResponse.json({
    job_run_id: `job_${crypto.randomUUID().slice(0, 12)}`,
    job_type: "daily_refresh",
    status: "completed",
    duration_ms: Date.now() - t0,
    computed_at: s.snapshot.computed_at,
    summary: s.snapshot.summary,
  });
}

// Vercel Cron Jobs call the configured endpoint via HTTP GET with Authorization: Bearer <CRON_SECRET>.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`) {
    return apiError("UNAUTHORIZED", "Invalid cron secret.", 401);
  }
  return runRefresh(DEMO_WORKSPACE_ID);
}

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const ctx = resolveRequestRole(req);
  // Allow either Vercel Cron Bearer token OR an active owner session clicking "Recalculate"
  const auth = req.headers.get("authorization");
  const validCron = Boolean(secret && auth === `Bearer ${secret}`);
  if (secret && !validCron && ctx.role !== "owner") {
    return apiError("UNAUTHORIZED", "Invalid cron secret or insufficient role.", 401);
  }
  return runRefresh(ctx.workspaceId);
}
