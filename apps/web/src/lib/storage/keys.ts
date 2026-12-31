import path from "path";

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName.replace(/\\/g, "/")).replace(/\0/g, "");
  const safe = base.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^[._]+/, "");
  return safe.slice(0, 120) || "upload.csv";
}

export function buildRawUploadKey(workspaceId: string, uploadId: string, filename: string, dateIso: string): string {
  const [year = "2026", month = "01"] = dateIso.split("-");
  return `raw/${workspaceId}/${year}/${month}/${uploadId}/${sanitizeFilename(filename)}`;
}

export function buildErrorReportKey(workspaceId: string, uploadId: string): string {
  return `errors/${workspaceId}/${uploadId}/rejected_rows.csv`;
}

export function buildExportKey(workspaceId: string, exportId: string, reportType: string, ext: "csv" | "xlsx" | "json"): string {
  const safeType = reportType.replace(/[^a-z0-9_-]/gi, "_");
  return `exports/${workspaceId}/${exportId}/${safeType}.${ext}`;
}
