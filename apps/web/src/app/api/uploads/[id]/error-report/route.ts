import { NextRequest, NextResponse } from "next/server";
import { exportErrorReportCsv } from "@/lib/exports";
import { getStore } from "@/lib/store";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const batch = getStore().uploads.find((u) => u.upload_id === id);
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
