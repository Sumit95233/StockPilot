import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  AdSpendRecord,
  AnalyticsSnapshot,
  OrderRecord,
  ReturnRecord,
  SettlementRecord,
  SkuCostRecord,
  TemplateType,
  UploadBatch,
  WorkspaceConfig,
} from "@/types/stockpilot";
import { DEMO_WORKSPACE_ID, getSql, isPostgresEnabled } from "./db/neon";
import { parseCsv, sha256Hex } from "./engine/csv";
import { mapRowsToCanonical, type UploadSourceFormat } from "./engine/mapping";
import { computeAnalytics } from "./engine/profitability";
import { validateUploadRows } from "./engine/validation";
import { exportErrorReportCsv } from "./exports";
import { storePrivateBlob } from "./storage/blob";
import { buildErrorReportKey, buildRawUploadKey } from "./storage/keys";

export interface StoreState {
  config: WorkspaceConfig;
  sku_costs: SkuCostRecord[];
  orders: OrderRecord[];
  returns: ReturnRecord[];
  settlements: SettlementRecord[];
  ad_spend: AdSpendRecord[];
  uploads: UploadBatch[];
  seen_file_checksums: string[];
  acknowledged_exception_ids: string[];
  snapshot: AnalyticsSnapshot;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "stockpilot_store.json");
const SAMPLE_DIR = path.join(process.cwd(), "public", "templates");

declare global {
  var __stockpilotStore: StoreState | undefined;
}

function defaultConfig(isDemo: boolean, workspaceId = DEMO_WORKSPACE_ID, name?: string): WorkspaceConfig {
  return {
    workspace_id: workspaceId,
    name: name ?? (isDemo ? "Kaveri Craft D2C (Demo)" : "My StockPilot Workspace"),
    currency: "INR",
    tax_basis: "gst_exclusive",
    fee_tolerance_inr: 2,
    fee_tolerance_pct: 1,
    rto_alert_pct: 20,
    refund_alert_pct: 15,
    settlement_sla_days: 14,
    active_channels: ["amazon", "flipkart", "myntra", "shopify"],
    is_demo: isDemo,
    as_of_date: "2026-12-31",
    updated_at: new Date().toISOString(),
  };
}

function recompute(state: Omit<StoreState, "snapshot">): AnalyticsSnapshot {
  return computeAnalytics({
    orders: state.orders,
    returns: state.returns,
    settlements: state.settlements,
    adSpend: state.ad_spend,
    skuCosts: state.sku_costs,
    config: state.config,
    acknowledgedIds: new Set(state.acknowledged_exception_ids),
  });
}

function persistLocal(state: StoreState): void {
  global.__stockpilotStore = state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), "utf8");
  } catch {
    // Serverless environments have read-only filesystems; keep in-memory fallback.
  }
}

export function buildEmptyState(workspaceId: string, name: string, isDemo = false): StoreState {
  const base: Omit<StoreState, "snapshot"> = {
    config: defaultConfig(isDemo, workspaceId, name),
    sku_costs: [],
    orders: [],
    returns: [],
    settlements: [],
    ad_spend: [],
    uploads: [],
    seen_file_checksums: [],
    acknowledged_exception_ids: [],
  };
  return { ...base, snapshot: recompute(base) };
}

export function buildSeededDemoState(workspaceId = DEMO_WORKSPACE_ID): StoreState {
  const config = defaultConfig(true, workspaceId);
  const base: Omit<StoreState, "snapshot"> = {
    config,
    sku_costs: [],
    orders: [],
    returns: [],
    settlements: [],
    ad_spend: [],
    uploads: [],
    seen_file_checksums: [],
    acknowledged_exception_ids: [],
  };

  const order: TemplateType[] = ["sku_costs", "orders", "returns", "settlements", "ad_spend"];
  for (const t of order) {
    const filePath = path.join(SAMPLE_DIR, `sample_${t}.csv`);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    const checksum = sha256Hex(raw);
    const { headers, rows } = parseCsv(raw);
    const knownSkus = t === "orders" ? new Set(base.sku_costs.map((s) => s.sku)) : undefined;
    const existingKeys = new Set(base[t].map((r) => r.idempotency_key));
    const { batch, records } = validateUploadRows({
      templateType: t,
      headers,
      rows,
      uploadId: `seed-${t}`,
      filename: `sample_${t}.csv`,
      checksum,
      existingKeys,
      knownSkus,
      maxDate: config.as_of_date,
    });
    (base[t] as unknown[]).push(...records);
    base.uploads.unshift(batch);
    base.seen_file_checksums.push(checksum);
  }

  return { ...base, snapshot: recompute(base) };
}

// ---------- Synchronous local fallback (for offline dev / legacy callers) ----------
export function getStore(): StoreState {
  if (global.__stockpilotStore) return global.__stockpilotStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as StoreState;
      global.__stockpilotStore = parsed;
      return parsed;
    }
  } catch {
    // Re-seed if cache file unreadable
  }
  const seeded = buildSeededDemoState(DEMO_WORKSPACE_ID);
  persistLocal(seeded);
  return seeded;
}

export function resetStore(loadDemo: boolean): StoreState {
  const next = loadDemo ? buildSeededDemoState(DEMO_WORKSPACE_ID) : buildEmptyState(DEMO_WORKSPACE_ID, "My StockPilot Workspace", false);
  persistLocal(next);
  return next;
}

export function refreshAnalytics(): StoreState {
  const state = getStore();
  state.snapshot = recompute(state);
  persistLocal(state);
  return state;
}

// ---------- Production Async Multi-Tenant Neon Postgres Layer ----------
async function persistStateToPostgres(state: StoreState): Promise<void> {
  if (!isPostgresEnabled()) {
    persistLocal(state);
    return;
  }
  const sql = getSql();
  const wsId = state.config.workspace_id;
  await sql`
    INSERT INTO core.workspaces (
      workspace_id, name, currency, tax_basis,
      fee_tolerance_inr, fee_tolerance_pct, rto_alert_pct, refund_alert_pct, settlement_sla_days, is_demo
    )
    VALUES (
      ${wsId}::uuid, ${state.config.name}, 'INR', ${state.config.tax_basis},
      ${state.config.fee_tolerance_inr}, ${state.config.fee_tolerance_pct},
      ${state.config.rto_alert_pct}, ${state.config.refund_alert_pct},
      ${state.config.settlement_sla_days}, ${state.config.is_demo}
    )
    ON CONFLICT (workspace_id) DO UPDATE SET
      name = EXCLUDED.name,
      tax_basis = EXCLUDED.tax_basis,
      fee_tolerance_inr = EXCLUDED.fee_tolerance_inr,
      fee_tolerance_pct = EXCLUDED.fee_tolerance_pct,
      rto_alert_pct = EXCLUDED.rto_alert_pct,
      refund_alert_pct = EXCLUDED.refund_alert_pct,
      settlement_sla_days = EXCLUDED.settlement_sla_days,
      is_demo = EXCLUDED.is_demo,
      updated_at = now()
  `;

  await sql`
    INSERT INTO analytics.workspace_state_cache (workspace_id, state_json, updated_at)
    VALUES (${wsId}::uuid, ${JSON.stringify(state)}::jsonb, now())
    ON CONFLICT (workspace_id) DO UPDATE SET
      state_json = EXCLUDED.state_json,
      updated_at = now()
  `;
}

async function mirrorUploadRowsToPostgres(
  workspaceId: string,
  batch: UploadBatch,
  storageKey: string,
  errorReportKey: string | null,
  records: (OrderRecord | ReturnRecord | SettlementRecord | AdSpendRecord | SkuCostRecord)[],
  snapshot: AnalyticsSnapshot,
): Promise<void> {
  if (!isPostgresEnabled()) return;
  const sql = getSql();
  const uploadUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(batch.upload_id)
    ? batch.upload_id
    : crypto.randomUUID();

  await sql`
    INSERT INTO raw.upload_batches (
      upload_id, workspace_id, template_type, original_filename, storage_key, sha256_checksum,
      status, total_rows, valid_rows, duplicate_rows, rejected_rows, warning_rows, error_report_key, processed_at
    )
    VALUES (
      ${uploadUuid}::uuid, ${workspaceId}::uuid, ${batch.template_type}, ${batch.filename}, ${storageKey}, ${batch.sha256_checksum},
      ${batch.status}, ${batch.total_rows}, ${batch.valid_rows}, ${batch.duplicate_rows}, ${batch.rejected_rows}, ${batch.warning_rows}, ${errorReportKey}, now()
    )
    ON CONFLICT DO NOTHING
  `;

  // Persist compact sample of normalized rows directly to cleaned.* tables for SQL auditing
  if (batch.template_type === "orders") {
    for (const r of records as OrderRecord[]) {
      await sql`
        INSERT INTO cleaned.orders (
          workspace_id, channel, order_id, order_item_id, order_date, sku, product_name,
          quantity, payment_mode, gross_sales, seller_discount, tax_amount, shipping_charged_to_customer,
          status, customer_id, is_new_customer, idempotency_key, source_upload_id
        ) VALUES (
          ${workspaceId}::uuid, ${r.channel}, ${r.order_id}, ${r.order_item_id}, ${r.order_date}::date, ${r.sku}, ${r.product_name},
          ${r.quantity}, ${r.payment_mode}, ${r.gross_sales}, ${r.seller_discount}, ${r.tax_amount}, ${r.shipping_charged_to_customer},
          ${r.status}, ${r.customer_id || null}, ${r.is_new_customer ?? null}, ${r.idempotency_key}, ${uploadUuid}::uuid
        ) ON CONFLICT (workspace_id, idempotency_key) DO NOTHING
      `;
    }
  } else if (batch.template_type === "sku_costs") {
    for (const r of records as SkuCostRecord[]) {
      await sql`
        INSERT INTO cleaned.skus (
          workspace_id, sku, product_name, category, unit_cogs, packaging_cost, gst_rate_pct, hsn_code, effective_from, effective_to, source_upload_id
        ) VALUES (
          ${workspaceId}::uuid, ${r.sku}, ${r.product_name}, ${r.category}, ${r.unit_cogs}, ${r.packaging_cost}, ${r.gst_rate_pct}, ${r.hsn_code || null}, ${r.effective_from}::date, ${r.effective_to || null}::date, ${uploadUuid}::uuid
        ) ON CONFLICT (workspace_id, sku, effective_from) DO NOTHING
      `;
    }
  }

  await sql`
    INSERT INTO analytics.calculation_runs (
      workspace_id, metric_version, period_start, period_end, status, summary, completed_at
    ) VALUES (
      ${workspaceId}::uuid, ${snapshot.metric_version}, ${snapshot.period_start}::date, ${snapshot.period_end}::date,
      'completed', ${JSON.stringify(snapshot.summary)}::jsonb, now()
    )
  `;
}

export async function getWorkspaceStoreAsync(workspaceId = DEMO_WORKSPACE_ID): Promise<StoreState> {
  if (!isPostgresEnabled()) {
    return getStore();
  }
  const sql = getSql();
  const rows = await sql`
    SELECT state_json FROM analytics.workspace_state_cache WHERE workspace_id = ${workspaceId}::uuid LIMIT 1
  `;
  if (rows.length > 0 && rows[0].state_json) {
    return rows[0].state_json as StoreState;
  }

  if (workspaceId === DEMO_WORKSPACE_ID) {
    const seeded = buildSeededDemoState(DEMO_WORKSPACE_ID);
    await persistStateToPostgres(seeded);
    return seeded;
  }

  // Real signed-up user workspace: read metadata from core.workspaces and initialize empty
  const wsRows = await sql`
    SELECT name, tax_basis, fee_tolerance_inr, fee_tolerance_pct, rto_alert_pct, refund_alert_pct, settlement_sla_days, is_demo
    FROM core.workspaces WHERE workspace_id = ${workspaceId}::uuid LIMIT 1
  `;
  const row = wsRows[0];
  const state = buildEmptyState(workspaceId, row ? String(row.name) : "StockPilot Workspace", row ? Boolean(row.is_demo) : false);
  if (row) {
    state.config.tax_basis = row.tax_basis as WorkspaceConfig["tax_basis"];
    state.config.fee_tolerance_inr = Number(row.fee_tolerance_inr);
    state.config.fee_tolerance_pct = Number(row.fee_tolerance_pct);
    state.config.rto_alert_pct = Number(row.rto_alert_pct);
    state.config.refund_alert_pct = Number(row.refund_alert_pct);
    state.config.settlement_sla_days = Number(row.settlement_sla_days);
  }
  await persistStateToPostgres(state);
  return state;
}

export async function processCsvUploadAsync(params: {
  workspaceId: string;
  templateType: TemplateType;
  filename: string;
  csvText: string;
  sourceFormat?: UploadSourceFormat | "auto";
  rawBinary?: Buffer;
  rawContentType?: string;
}): Promise<{ batch: UploadBatch; duplicateFile: boolean; detectedFormat: UploadSourceFormat; snapshot: AnalyticsSnapshot }> {
  const state = await getWorkspaceStoreAsync(params.workspaceId);
  const checksum = sha256Hex(params.csvText);
  const uploadId = crypto.randomUUID();
  const parsed = parseCsv(params.csvText);
  const mapped = mapRowsToCanonical({
    headers: parsed.headers,
    rows: parsed.rows,
    templateType: params.templateType,
    sourceFormat: params.sourceFormat ?? "auto",
  });
  const { headers, rows } = mapped;

  const duplicateFile = state.seen_file_checksums.includes(checksum);
  if (duplicateFile) {
    const batch: UploadBatch = {
      upload_id: uploadId,
      template_type: params.templateType,
      filename: params.filename,
      sha256_checksum: checksum,
      total_rows: rows.length,
      valid_rows: 0,
      duplicate_rows: rows.length,
      rejected_rows: 0,
      warning_rows: 0,
      status: "duplicate_file",
      created_at: new Date().toISOString(),
      issues: [
        {
          row_number: 0,
          upload_id: uploadId,
          template_type: params.templateType,
          severity: "INFO",
          error_code: "DUPLICATE_FILE_CHECKSUM",
          column_name: "file",
          raw_value: checksum.slice(0, 12),
          message: "Identical file checksum already uploaded. Skipped to prevent double-counting.",
          suggested_fix: "Upload only new or updated records.",
        },
      ],
    };
    state.uploads.unshift(batch);
    await persistStateToPostgres(state);
    return { batch, duplicateFile: true, detectedFormat: mapped.detectedFormat, snapshot: state.snapshot };
  }

  const existingKeys = new Set(state[params.templateType].map((r) => r.idempotency_key));
  const knownSkus = params.templateType === "orders" ? new Set(state.sku_costs.map((s) => s.sku)) : undefined;
  const { batch, records } = validateUploadRows({
    templateType: params.templateType,
    headers,
    rows,
    uploadId,
    filename: params.filename,
    checksum,
    existingKeys,
    knownSkus,
    maxDate: state.config.as_of_date,
  });

  // Upload raw CSV + error report CSV to private Vercel Blob when configured
  const rawKey = buildRawUploadKey(params.workspaceId, uploadId, params.filename, new Date().toISOString().slice(0, 10));
  await storePrivateBlob(rawKey, params.rawBinary ?? params.csvText, params.rawContentType);
  let errorKey: string | null = null;
  if (batch.issues.length > 0) {
    errorKey = buildErrorReportKey(params.workspaceId, uploadId);
    await storePrivateBlob(errorKey, exportErrorReportCsv(batch.issues));
  }

  if (records.length > 0) {
    (state[params.templateType] as unknown[]).push(...records);
    state.seen_file_checksums.push(checksum);
  }
  state.uploads.unshift(batch);
  state.config.updated_at = new Date().toISOString();
  state.snapshot = recompute(state);

  await persistStateToPostgres(state);
  await mirrorUploadRowsToPostgres(params.workspaceId, batch, rawKey, errorKey, records, state.snapshot).catch((err) => { console.error("mirrorUploadRowsToPostgres failed:", err instanceof Error ? err.message : String(err)); });

  return { batch, duplicateFile: false, detectedFormat: mapped.detectedFormat, snapshot: state.snapshot };
}

export async function updateConfigAsync(workspaceId: string, patch: Partial<WorkspaceConfig>): Promise<StoreState> {
  const state = await getWorkspaceStoreAsync(workspaceId);
  state.config = {
    ...state.config,
    ...patch,
    workspace_id: state.config.workspace_id,
    currency: "INR",
    updated_at: new Date().toISOString(),
  };
  state.snapshot = recompute(state);
  await persistStateToPostgres(state);
  return state;
}

export async function resetStoreAsync(workspaceId: string, loadDemo: boolean): Promise<StoreState> {
  const cur = await getWorkspaceStoreAsync(workspaceId);
  const next = loadDemo
    ? buildSeededDemoState(workspaceId)
    : buildEmptyState(workspaceId, cur.config.name, cur.config.is_demo);
  await persistStateToPostgres(next);
  return next;
}

export async function toggleExceptionAckAsync(workspaceId: string, id: string, acknowledged: boolean): Promise<StoreState> {
  const state = await getWorkspaceStoreAsync(workspaceId);
  const set = new Set(state.acknowledged_exception_ids);
  if (acknowledged) set.add(id);
  else set.delete(id);
  state.acknowledged_exception_ids = [...set];
  state.snapshot = recompute(state);
  await persistStateToPostgres(state);
  return state;
}

export async function refreshAnalyticsAsync(workspaceId = DEMO_WORKSPACE_ID): Promise<StoreState> {
  const state = await getWorkspaceStoreAsync(workspaceId);
  state.snapshot = recompute(state);
  await persistStateToPostgres(state);
  return state;
}
