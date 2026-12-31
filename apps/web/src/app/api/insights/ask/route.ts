import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { resolveRequestRole } from "@/lib/auth/guard";
import { answerBusinessQuestion } from "@/lib/engine/ask";
import { getWorkspaceStoreAsync } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const question = String(body?.question ?? "").trim();
  if (!question) {
    return apiError("EMPTY_QUESTION", "Ask a question about profit, SKUs, RTO, fees, ads, or payouts.", 400);
  }
  const ctx = resolveRequestRole(req);
  const store = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json(answerBusinessQuestion(question, store.snapshot));
}
