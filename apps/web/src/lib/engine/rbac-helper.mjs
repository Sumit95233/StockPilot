const ROLE_PERMISSIONS = {
  owner: new Set(["view_dashboard", "export_reports", "upload_files", "acknowledge_alerts", "edit_settings", "manage_members", "delete_workspace_data"]),
  analyst: new Set(["view_dashboard", "export_reports", "upload_files", "acknowledge_alerts"]),
  viewer: new Set(["view_dashboard", "export_reports"]),
};

export function hasPermission(role, action) {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}
