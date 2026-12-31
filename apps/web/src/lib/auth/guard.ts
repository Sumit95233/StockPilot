import type { NextRequest } from "next/server";
import { apiError } from "@/lib/api-error";
import { hasPermission, type WorkspaceAction, type WorkspaceRole } from "./rbac";
import { verifySessionToken } from "./session";

export const SESSION_COOKIE_NAME = "sp_session";

export function getSessionSecret(): string {
  return process.env.AUTH_SECRET || "stockpilot-local-demo-secret-change-in-prod";
}

export function resolveRequestRole(req: NextRequest): { role: WorkspaceRole; authenticated: boolean; userId: string } {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value ?? "";
  if (token) {
    const verified = verifySessionToken(token, getSessionSecret());
    if (verified) {
      return { role: verified.role, authenticated: true, userId: verified.user_id };
    }
  }
  return { role: "owner", authenticated: false, userId: "demo-owner" };
}

export function requireWorkspaceAction(req: NextRequest, action: WorkspaceAction) {
  const ctx = resolveRequestRole(req);
  if (!hasPermission(ctx.role, action)) {
    return {
      ok: false as const,
      response: apiError(
        "FORBIDDEN",
        `Role '${ctx.role}' is not permitted to perform '${action}'. Switch role on /login.`,
        403,
      ),
    };
  }
  return { ok: true as const, ...ctx };
}
