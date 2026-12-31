import { NextRequest, NextResponse } from "next/server";
import {
  exportChannelProfitabilityCsv,
  exportExecutiveSummaryCsv,
  exportReconciliationClaimPackCsv,
  exportSkuProfitabilityCsv,
} from "@/lib/exports";
import { getStore } from "@/lib/store";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") ?? "executive";
  const snap = getStore().snapshot;
  let csv = "";
  let filename = "stockpilot_export.csv";

  if (type === "sku") {
    csv = exportSkuProfitabilityCsv(snap);
    filename = `stockpilot_sku_profitability_${snap.period_end}.csv`;
  } else if (type === "channel") {
    csv = exportChannelProfitabilityCsv(snap);
    filename = `stockpilot_channel_profitability_${snap.period_end}.csv`;
  } else if (type === "claims") {
    csv = exportReconciliationClaimPackCsv(snap);
    filename = `stockpilot_reconciliation_claims_${snap.period_end}.csv`;
  } else {
    csv = exportExecutiveSummaryCsv(snap);
    filename = `stockpilot_executive_summary_${snap.period_end}.csv`;
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
