import crypto from "crypto";
import { NextResponse } from "next/server";

export function apiError(code: string, message: string, status: number) {
  const requestId = `req_${crypto.randomUUID().slice(0, 12)}`;
  return NextResponse.json(
    { error: { code, message, request_id: requestId } },
    { status, headers: { "X-Request-Id": requestId } },
  );
}
