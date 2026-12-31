import crypto from "crypto";
import type { WorkspaceRole } from "./rbac";

export interface SessionPayload {
  user_id: string;
  email?: string;
  workspace_id: string;
  role: WorkspaceRole;
  is_demo?: boolean;
  exp: number;
}

export function signSessionToken(payload: SessionPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string, secret: string, nowEpochSec = Math.floor(Date.now() / 1000)): SessionPayload | null {
  if (!secret || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof parsed.exp !== "number" || parsed.exp < nowEpochSec) return null;
    if (!parsed.user_id || !parsed.workspace_id || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}
