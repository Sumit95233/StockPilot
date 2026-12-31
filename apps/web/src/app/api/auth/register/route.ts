import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { getSessionSecret, SESSION_COOKIE_NAME } from "@/lib/auth/guard";
import { hashPassword } from "@/lib/auth/password";
import { listPermissions } from "@/lib/auth/rbac";
import { signSessionToken } from "@/lib/auth/session";
import { getSql, isPostgresEnabled } from "@/lib/db/neon";
import { recordMetric } from "@/lib/metrics";
import { getWorkspaceStoreAsync } from "@/lib/store";

function isSecureCookie(): boolean {
  return Boolean(process.env.VERCEL) || process.env.APP_ENV === "production";
}

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  if (!isPostgresEnabled()) {
    return apiError("DATABASE_REQUIRED", "PostgreSQL (DATABASE_URL) is required for creating real user accounts.", 503);
  }
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const fullName = String(body?.full_name ?? "").trim();
  const workspaceName = String(body?.workspace_name ?? "").trim();
  const password = String(body?.password ?? "");

  if (!email.includes("@") || !fullName || !workspaceName) {
    return apiError("INVALID_INPUT", "Full name, workspace name, and a valid email are required.", 400);
  }
  if (password.length < 8) {
    return apiError("WEAK_PASSWORD", "Password must be at least 8 characters long.", 400);
  }

  const sql = getSql();
  const existing = await sql`SELECT user_id FROM core.users WHERE LOWER(email) = ${email} LIMIT 1`;
  if (existing.length > 0) {
    recordMetric("auth.register", 1, { outcome: "duplicate_email" });
    return apiError("EMAIL_EXISTS", "An account with this email already exists. Please sign in.", 409);
  }

  const userId = crypto.randomUUID();
  const workspaceId = crypto.randomUUID();
  const passwordHash = hashPassword(password);

  try {
    await sql`
      INSERT INTO core.users (user_id, email, full_name, password_hash)
      VALUES (${userId}::uuid, ${email}, ${fullName}, ${passwordHash})
    `;
    await sql`
      INSERT INTO core.workspaces (workspace_id, name, currency, tax_basis, is_demo)
      VALUES (${workspaceId}::uuid, ${workspaceName}, 'INR', 'gst_exclusive', false)
    `;
    await sql`
      INSERT INTO core.workspace_members (workspace_id, user_id, role)
      VALUES (${workspaceId}::uuid, ${userId}::uuid, 'owner')
    `;
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      recordMetric("auth.register", 1, { outcome: "duplicate_email" });
    return apiError("EMAIL_EXISTS", "An account with this email already exists. Please sign in.", 409);
    }
    console.error("Registration failed:", err instanceof Error ? err.message : String(err));
    recordMetric("auth.register", 1, { outcome: "error" });
    return apiError("REGISTER_FAILED", "Could not create account. Please try again.", 500);
  }

  // Pre-create empty tenant state cache
  await getWorkspaceStoreAsync(workspaceId);

  const token = signSessionToken(
    {
      user_id: userId,
      email,
      workspace_id: workspaceId,
      role: "owner",
      is_demo: false,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    },
    getSessionSecret(),
  );

  recordMetric("auth.register", 1, { outcome: "success" });
  recordMetric("auth.register.duration_ms", Math.round(performance.now() - startedAt), { outcome: "success" });

  const res = NextResponse.json({
    authenticated: true,
    user_id: userId,
    email,
    workspace_id: workspaceId,
    workspace_name: workspaceName,
    role: "owner",
    is_demo: false,
    permissions: listPermissions("owner"),
  }, { status: 201 });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
