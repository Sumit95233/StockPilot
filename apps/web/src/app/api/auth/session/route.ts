import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { getSessionSecret, resolveRequestRole, SESSION_COOKIE_NAME } from "@/lib/auth/guard";
import { verifyPassword } from "@/lib/auth/password";
import { listPermissions, type WorkspaceRole } from "@/lib/auth/rbac";
import { signSessionToken } from "@/lib/auth/session";
import { DEMO_WORKSPACE_ID, getSql, isPostgresEnabled } from "@/lib/db/neon";
import { recordMetric } from "@/lib/metrics";
import { getWorkspaceStoreAsync } from "@/lib/store";

const VALID_ROLES = new Set<WorkspaceRole>(["owner", "analyst", "viewer"]);

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const store = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({
    authenticated: ctx.authenticated,
    user_id: ctx.userId,
    email: ctx.email,
    workspace_id: ctx.workspaceId,
    workspace_name: store.config.name,
    role: ctx.role,
    is_demo: store.config.is_demo,
    permissions: listPermissions(ctx.role),
    auth_backend: isPostgresEnabled() ? "neon_postgres" : "demo_local",
  });
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  const body = await req.json().catch(() => null);
  const mode = String(body?.mode ?? (body?.password ? "credentials" : "demo_role"));

  if (mode === "credentials") {
    if (!isPostgresEnabled()) {
      return apiError("DATABASE_REQUIRED", "PostgreSQL is not configured for password login.", 503);
    }
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!email || !password) {
      return apiError("INVALID_CREDENTIALS", "Email and password are required.", 400);
    }
    const sql = getSql();
    const rows = await sql`
      SELECT u.user_id, u.email, u.password_hash, m.workspace_id, m.role, w.name AS workspace_name, w.is_demo
      FROM core.users u
      JOIN core.workspace_members m ON m.user_id = u.user_id
      JOIN core.workspaces w ON w.workspace_id = m.workspace_id
      WHERE LOWER(u.email) = ${email}
      ORDER BY m.created_at ASC
      LIMIT 1
    `;
    const user = rows[0];
    if (!user || !verifyPassword(password, String(user.password_hash ?? ""))) {
      recordMetric("auth.login", 1, { mode: "credentials", outcome: "invalid" });
      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }
    const role = user.role as WorkspaceRole;
    const token = signSessionToken(
      {
        user_id: String(user.user_id),
        email: String(user.email),
        workspace_id: String(user.workspace_id),
        role,
        is_demo: Boolean(user.is_demo),
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
      },
      getSessionSecret(),
    );
    recordMetric("auth.login", 1, { mode: "credentials", outcome: "success" });
    recordMetric("auth.login.duration_ms", Math.round(performance.now() - startedAt), { mode: "credentials" });
    const res = NextResponse.json({
      authenticated: true,
      user_id: String(user.user_id),
      email: String(user.email),
      workspace_id: String(user.workspace_id),
      workspace_name: String(user.workspace_name),
      role,
      is_demo: Boolean(user.is_demo),
      permissions: listPermissions(role),
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: Boolean(process.env.VERCEL) || process.env.APP_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  // Clearly scoped Demo Role Preview (locked strictly to DEMO_WORKSPACE_ID)
  const role = String(body?.role ?? "owner") as WorkspaceRole;
  const email = String(body?.email ?? "demo@kavericraft.example").trim();
  if (!VALID_ROLES.has(role)) {
    return apiError("INVALID_ROLE", "Role must be owner, analyst, or viewer.", 400);
  }
  const token = signSessionToken(
    {
      user_id: `demo-${role}`,
      email,
      workspace_id: DEMO_WORKSPACE_ID,
      role,
      is_demo: true,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    },
    getSessionSecret(),
  );
  recordMetric("auth.login", 1, { mode: "demo_role", outcome: "success" });
  const res = NextResponse.json({
    authenticated: true,
    user_id: `demo-${role}`,
    email,
    workspace_id: DEMO_WORKSPACE_ID,
    role,
    is_demo: true,
    permissions: listPermissions(role),
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL) || process.env.APP_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL) || process.env.APP_ENV === "production", path: "/", maxAge: 0 });
  return res;
}
