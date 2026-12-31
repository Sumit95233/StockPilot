import { NextRequest, NextResponse } from "next/server";
import type { TemplateType } from "@/types/stockpilot";
import { requireWorkspaceAction, resolveRequestRole } from "@/lib/auth/guard";
import { xlsxBufferToCsv } from "@/lib/engine/excel";
import type { UploadSourceFormat } from "@/lib/engine/mapping";
import { recordMetric } from "@/lib/metrics";
import { getWorkspaceStoreAsync, processCsvUploadAsync } from "@/lib/store";

const VALID_TYPES = new Set<TemplateType>(["orders", "returns", "settlements", "ad_spend", "sku_costs"]);
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(req: NextRequest) {
  const ctx = resolveRequestRole(req);
  const s = await getWorkspaceStoreAsync(ctx.workspaceId);
  return NextResponse.json({ uploads: s.uploads, is_demo: s.config.is_demo });
}

export async function POST(req: NextRequest) {
  const guard = requireWorkspaceAction(req, "upload_files");
  if (!guard.ok) return guard.response;
  const startedAt = performance.now();
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let templateType = "";
    let filename = "upload.csv";
    let csvText = "";
    let sourceFormat: UploadSourceFormat | "auto" = "auto";
    let sourceKind: "csv" | "xlsx" = "csv";
    let rawBinary: Buffer | undefined;
    let rawContentType: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      templateType = String(form.get("template_type") ?? "");
      sourceFormat = String(form.get("source_format") ?? "auto") as UploadSourceFormat | "auto";
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: { code: "MISSING_FILE", message: "Attach a CSV or Excel (.xlsx) file." } }, { status: 400 });
      }
      if (file.size > 25 * 1024 * 1024) {
        return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "Max upload size is 25 MB." } }, { status: 413 });
      }
      filename = file.name;
      if (/\.xls$/i.test(filename)) {
        return NextResponse.json(
          { error: { code: "LEGACY_XLS_UNSUPPORTED", message: "Legacy .xls format is not supported. Re-save as .xlsx or CSV UTF-8 and upload again." } },
          { status: 400 },
        );
      }
      if (/\.xlsx$/i.test(filename)) {
        sourceKind = "xlsx";
        const buf = Buffer.from(await file.arrayBuffer());
        rawBinary = buf;
        rawContentType = XLSX_MIME;
        const converted = await xlsxBufferToCsv(buf);
        csvText = converted.csvText;
      } else {
        csvText = await file.text();
      }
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
      return NextResponse.json({ error: { code: "EMPTY_FILE", message: "Uploaded file contains no data rows." } }, { status: 400 });
    }

    const result = await processCsvUploadAsync({
      workspaceId: guard.workspaceId,
      templateType: templateType as TemplateType,
      filename,
      csvText,
      sourceFormat,
      rawBinary,
      rawContentType,
    });
    const outcome = result.duplicateFile ? "duplicate" : result.batch.status;
    recordMetric("upload.processed", 1, { template_type: templateType, source_kind: sourceKind, outcome });
    recordMetric("upload.rows_total", result.batch.total_rows, { template_type: templateType, source_kind: sourceKind });
    recordMetric("upload.duration_ms", Math.round(performance.now() - startedAt), { source_kind: sourceKind });
    return NextResponse.json({
      batch: result.batch,
      duplicate_file: result.duplicateFile,
      detected_format: result.detectedFormat,
      source_kind: sourceKind,
      summary: result.snapshot.summary,
    });
  } catch (err) {
    recordMetric("upload.processed", 1, { outcome: "error" });
    return NextResponse.json(
      { error: { code: "UPLOAD_ERROR", message: err instanceof Error ? err.message : "Failed to process upload." } },
      { status: 500 },
    );
  }
}
