import { NextRequest, NextResponse } from "next/server";
import type { TemplateType } from "@/types/stockpilot";
import { requireWorkspaceAction, resolveRequestRole } from "@/lib/auth/guard";
import type { UploadSourceFormat } from "@/lib/engine/mapping";
import { getWorkspaceStoreAsync, processCsvUploadAsync } from "@/lib/store";

const VALID_TYPES = new Set<TemplateType>(["orders", "returns", "settlements", "ad_spend", "sku_costs"]);

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const s = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({ uploads: s.uploads, is_demo: s.config.is_demo });
}

export async function POST(req: NextRequest) {
  const guard = requireWorkspaceAction(req, "upload_files");
  if (!guard.ok) return guard.response;
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let templateType = "";
    let filename = "upload.csv";
    let csvText = "";
    let sourceFormat: UploadSourceFormat | "auto" = "auto";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      templateType = String(form.get("template_type") ?? "");
      sourceFormat = String(form.get("source_format") ?? "auto") as UploadSourceFormat | "auto";
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: { code: "MISSING_FILE", message: "Attach a CSV file." } }, { status: 400 });
      }
      if (file.size > 25 * 1024 * 1024) {
        return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "Max upload size is 25 MB." } }, { status: 413 });
      }
      filename = file.name;
      if (/\.xlsx?$/i.test(filename)) {
        return NextResponse.json(
          { error: { code: "XLSX_NOT_SUPPORTED_IN_WEB", message: "Export this sheet as CSV UTF-8 before uploading in the web UI, or process .xlsx directly via services/data-engine CLI (pandas + openpyxl)." } },
          { status: 400 },
        );
      }
      csvText = await file.text();
    } else {
      const body = await req.json();
      templateType = String(body.template_type ?? "");
      sourceFormat = String(body.source_format ?? "auto") as UploadSourceFormat | "auto";
      filename = String(body.filename ?? "upload.csv");
      csvText = String(body.csv_text ?? "");
    }

    if (!VALID_TYPES.has(templateType as TemplateType)) {
      return NextResponse.json(
        { error: { code: "INVALID_TEMPLATE_TYPE", message: "Use orders, returns, settlements, ad_spend, or sku_costs." } },
        { status: 400 },
      );
    }
    if (!csvText.trim()) {
      return NextResponse.json({ error: { code: "EMPTY_FILE", message: "Uploaded CSV file is empty." } }, { status: 400 });
    }

    const result = await processCsvUploadAsync({
      workspaceId: guard.workspaceId,
      templateType: templateType as TemplateType,
      filename,
      csvText,
      sourceFormat,
    });
    return NextResponse.json({
      batch: result.batch,
      duplicate_file: result.duplicateFile,
      detected_format: result.detectedFormat,
      summary: result.snapshot.summary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "UPLOAD_ERROR", message: err instanceof Error ? err.message : "Failed to process upload." } },
      { status: 500 },
    );
  }
}
