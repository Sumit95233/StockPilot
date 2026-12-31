import type { NextRequest } from "next/server";
import { apiError } from "@/lib/api-error";
import { DEMO_WORKSPACE_ID } from "@/lib/db/neon";
import { hasPermission, type WorkspaceAction, type WorkspaceRole } from "./rbac";
import { verifySessionToken } from "./session";

export const SESSION_COOKIE_NAME = "sp_session";

export function getSessionSecret(): string {
  return process.env.AUTH_SECRET || "stockpilot-local-demo-secret-change-in-prod";
}

export interface RequestContext {
  workspaceId: string;
  userId: string;
  email: string;
  role: WorkspaceRole;
  authenticated: boolean;
  isDemo: boolean;
}

export function resolveRequestRole(req: NextRequest): RequestContext {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value ?? "";
  if (token) {
    const verified = verifySessionToken(token, getSessionSecret());
    if (verified) {
      return {
        workspaceId: verified.workspace_id,
        userId: verified.user_id,
        email: verified.email ?? verified.user_id,
        role: verified.role,
        authenticated: true,
        isDemo: verified.is_demo ?? verified.workspace_id === DEMO_WORKSPACE_ID,
      };
    }
  }
  return {
    workspaceId: DEMO_WORKSPACE_ID,
    userId: "demo-owner",
    email: "demo@kavericraft.example",
    role: "owner",
    authenticated: false,
    isDemo: true,
  };
}

export function requireWorkspaceAction(req: NextRequest, action: WorkspaceAction) {
  const ctx = resolveRequestRole(req);
  if (!hasPermission(ctx.role, action)) {
    return {
      ok: false as const,
      response: apiError(
        "FORBIDDEN",
        `Role '${ctx.role}' is not permitted to perform '${action}'. Switch role or sign in on /login.`,
        403,
      ),
    };
  }
  return { ok: true as const, ...ctx };
}
