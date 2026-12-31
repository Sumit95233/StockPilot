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
import { parseCsv, sha256Hex } from "./engine/csv";
import { mapRowsToCanonical, type UploadSourceFormat } from "./engine/mapping";
import { computeAnalytics } from "./engine/profitability";
import { validateUploadRows } from "./engine/validation";

interface StoreState {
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

function defaultConfig(isDemo: boolean): WorkspaceConfig {
  return {
    workspace_id: "ws-kaveri-craft-001",
    name: isDemo ? "Kaveri Craft D2C (Demo)" : "My StockPilot Workspace",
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

function persist(state: StoreState): void {
  global.__stockpilotStore = state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), "utf8");
  } catch {
    // Serverless environments may have read-only filesystems; keep in-memory state.
  }
}

export function buildSeededDemoState(): StoreState {
  const config = defaultConfig(true);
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

  const state: StoreState = { ...base, snapshot: recompute(base) };
  persist(state);
  return state;
}

export function getStore(): StoreState {
  if (global.__stockpilotStore) return global.__stockpilotStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as StoreState;
      global.__stockpilotStore = parsed;
      return parsed;
    }
  } catch {
    // Re-seed if cache file is unreadable
  }
  return buildSeededDemoState();
}

export function resetStore(loadDemo: boolean): StoreState {
  if (loadDemo) return buildSeededDemoState();
  const base: Omit<StoreState, "snapshot"> = {
    config: defaultConfig(false),
    sku_costs: [],
    orders: [],
    returns: [],
    settlements: [],
    ad_spend: [],
    uploads: [],
    seen_file_checksums: [],
    acknowledged_exception_ids: [],
  };
  const state: StoreState = { ...base, snapshot: recompute(base) };
  persist(state);
  return state;
}

export function processCsvUpload(params: {
  templateType: TemplateType;
  filename: string;
  csvText: string;
  sourceFormat?: UploadSourceFormat | "auto";
}): { batch: UploadBatch; duplicateFile: boolean; detectedFormat: UploadSourceFormat; snapshot: AnalyticsSnapshot } {
  const state = getStore();
  const checksum = sha256Hex(params.csvText);
  const uploadId = `upl-${crypto.randomUUID().slice(0, 8)}`;
  const parsed = parseCsv(params.csvText);
  const mapped = mapRowsToCanonical({ headers: parsed.headers, rows: parsed.rows, templateType: params.templateType, sourceFormat: params.sourceFormat ?? "auto" });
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
    persist(state);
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

  if (records.length > 0) {
    (state[params.templateType] as unknown[]).push(...records);
    state.seen_file_checksums.push(checksum);
  }
  state.uploads.unshift(batch);
  state.config.updated_at = new Date().toISOString();
  state.snapshot = recompute(state);
  persist(state);
  return { batch, duplicateFile: false, detectedFormat: mapped.detectedFormat, snapshot: state.snapshot };
}

export function updateConfig(patch: Partial<WorkspaceConfig>): StoreState {
  const state = getStore();
  state.config = {
    ...state.config,
    ...patch,
    workspace_id: state.config.workspace_id,
    currency: "INR",
    updated_at: new Date().toISOString(),
  };
  state.snapshot = recompute(state);
  persist(state);
  return state;
}

export function toggleExceptionAck(id: string, acknowledged: boolean): StoreState {
  const state = getStore();
  const set = new Set(state.acknowledged_exception_ids);
  if (acknowledged) set.add(id);
  else set.delete(id);
  state.acknowledged_exception_ids = [...set];
  state.snapshot = recompute(state);
  persist(state);
  return state;
}

export function refreshAnalytics(): StoreState {
  const state = getStore();
  state.snapshot = recompute(state);
  persist(state);
  return state;
}
