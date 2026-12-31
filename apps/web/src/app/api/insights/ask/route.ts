import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { answerBusinessQuestion } from "@/lib/engine/ask";
import { getStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const question = String(body?.question ?? "").trim();
  if (!question) {
    return apiError("EMPTY_QUESTION", "Ask a question about profit, SKUs, RTO, fees, ads, or payouts.", 400);
  }
  const snap = getStore().snapshot;
  return NextResponse.json(answerBusinessQuestion(question, snap));
}
