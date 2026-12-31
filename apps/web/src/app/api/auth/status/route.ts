import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { listPermissions } from "@/lib/auth/rbac";
import { isPostgresEnabled } from "@/lib/db/neon";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  return NextResponse.json({
    auth_mode: isPostgresEnabled() ? "neon_postgres_scrypt" : "demo_workspace_owner",
    authenticated: ctx.authenticated,
    workspace_id: ctx.workspaceId,
    role: ctx.role,
    is_demo: ctx.isDemo,
    permissions: listPermissions(ctx.role),
  });
}
