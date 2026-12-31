import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRole } from "@/lib/auth/guard";
import { exportErrorReportCsv } from "@/lib/exports";
import { getWorkspaceStoreAsync } from "@/lib/store";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ctx = resolveRequestRole(req);
  const store = await getWorkspaceStoreAsync(ctx.workspaceId);
  const batch = store.uploads.find((u) => u.upload_id === id);
  if (!batch) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Upload batch not found." } }, { status: 404 });
  }
  const csv = exportErrorReportCsv(batch.issues);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="error_report_${id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
