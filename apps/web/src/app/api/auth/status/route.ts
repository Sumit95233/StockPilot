import { NextResponse } from "next/server";
import { getRuntimeEnv } from "@/config/env";
import { listPermissions, type WorkspaceRole } from "@/lib/auth/rbac";
import { getStore } from "@/lib/store";

export async function GET() {
  const env = getRuntimeEnv();
  const store = getStore();
  const role: WorkspaceRole = "owner";
  return NextResponse.json({
    auth_mode: env.storageMode === "postgres" ? "configured_required" : "demo_workspace_owner",
    workspace_id: store.config.workspace_id,
    role,
    permissions: listPermissions(role),
  });
}
