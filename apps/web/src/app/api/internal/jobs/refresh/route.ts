import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { refreshAnalytics } from "@/lib/store";

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return apiError("UNAUTHORIZED", "Invalid cron secret.", 401);
    }
  }
  const t0 = Date.now();
  const s = refreshAnalytics();
  return NextResponse.json({
    job_run_id: `job_${crypto.randomUUID().slice(0, 12)}`,
    job_type: "daily_refresh",
    status: "completed",
    duration_ms: Date.now() - t0,
    computed_at: s.snapshot.computed_at,
    summary: s.snapshot.summary,
  });
}
