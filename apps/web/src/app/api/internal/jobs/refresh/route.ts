import { NextRequest, NextResponse } from "next/server";
import { refreshAnalytics } from "@/lib/store";

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid cron secret." } }, { status: 401 });
    }
  }
  const s = refreshAnalytics();
  return NextResponse.json({
    job_type: "daily_refresh",
    status: "completed",
    computed_at: s.snapshot.computed_at,
    summary: s.snapshot.summary,
  });
}
