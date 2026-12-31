import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { listPermissions, type WorkspaceRole } from "@/lib/auth/rbac";
import { getSessionSecret, resolveRequestRole, SESSION_SESSION_COOKIE_NAME } from "@/lib/auth/guard";
import { signSessionToken } from "@/lib/auth/session";
import { getStore } from "@/lib/store";

const VALID_ROLES = new Set<WorkspaceRole>(["owner", "analyst", "viewer"]);

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  return NextResponse.json({
    authenticated: ctx.authenticated,
    role: ctx.role,
    user_id: ctx.userId,
    workspace_id: getStore().config.workspace_id,
    permissions: listPermissions(ctx.role),
    is_demo_cookie_mode: !process.env.AUTH_SECRET,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const role = String(body?.role ?? "owner") as WorkspaceRole;
  const email = String(body?.email ?? "founder@kavericraft.example").trim();
  if (!VALID_ROLES.has(role)) {
    return apiError("INVALID_ROLE", "Role must be owner, analyst, or viewer.", 400);
  }
  const store = getStore();
  const token = signSessionToken(
    {
      user_id: email,
      workspace_id: store.config.workspace_id,
      role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    },
    getSessionSecret(),
  );
  const res = NextResponse.json({
    authenticated: true,
    user_id: email,
    role,
    permissions: listPermissions(role),
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.APP_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
