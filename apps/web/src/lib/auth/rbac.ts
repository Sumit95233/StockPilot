export type WorkspaceRole = "owner" | "analyst" | "viewer";

export type WorkspaceAction =
  | "view_dashboard"
  | "export_reports"
  | "upload_files"
  | "acknowledge_alerts"
  | "edit_settings"
  | "manage_members"
  | "delete_workspace_data";

const ROLE_PERMISSIONS: Record<WorkspaceRole, Set<WorkspaceAction>> = {
  owner: new Set([
    "view_dashboard", "export_reports", "upload_files", "acknowledge_alerts",
    "edit_settings", "manage_members", "delete_workspace_data",
  ]),
  analyst: new Set([
    "view_dashboard", "export_reports", "upload_files", "acknowledge_alerts",
  ]),
  viewer: new Set(["view_dashboard", "export_reports"]),
};

export function hasPermission(role: WorkspaceRole, action: WorkspaceAction): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

export function listPermissions(role: WorkspaceRole): WorkspaceAction[] {
  return [...(ROLE_PERMISSIONS[role] ?? [])];
}
