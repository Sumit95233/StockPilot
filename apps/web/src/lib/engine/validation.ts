import type {
  AdSpendRecord,
  ChannelType,
  OrderRecord,
  OrderStatus,
  PaymentMode,
  ReturnRecord,
  ReturnType,
  SettlementRecord,
  SkuCostRecord,
  StockCondition,
  TemplateType,
  UploadBatch,
  ValidationIssue,
} from "@/types/stockpilot";
import { makeIdempotencyKey } from "./csv";

const REQUIRED_COLUMNS: Record<TemplateType, string[]> = {
  orders: ["order_id", "order_date", "channel", "sku", "quantity", "gross_sales", "status"],
  returns: ["return_id", "order_id", "return_date", "channel", "sku", "return_type", "quantity", "refund_amount"],
  settlements: ["settlement_id", "settlement_date", "channel", "order_id", "net_payout"],
  ad_spend: ["spend_date", "channel", "ad_platform", "spend_amount"],
  sku_costs: ["sku", "unit_cogs", "effective_from"],
};

const CHANNEL_MAP: Record<string, ChannelType> = {
  amazon: "amazon", "amazon india": "amazon", amazon_in: "amazon", amz: "amazon",
  flipkart: "flipkart", fk: "flipkart", myntra: "myntra",
  shopify: "shopify", d2c: "shopify",
  excel: "excel_billing", excel_billing: "excel_billing", billing: "excel_billing",
  other: "other",
};

const STATUS_MAP: Record<string, OrderStatus> = {
  placed: "placed", new: "placed", pending: "placed",
  shipped: "shipped", in_transit: "shipped",
  delivered: "delivered", completed: "delivered",
  cancelled: "cancelled", canceled: "cancelled",
  rto: "rto", return_to_origin: "rto",
  returned: "returned", refunded: "returned",
};

const RETURN_TYPE_MAP: Record<string, ReturnType> = {
  customer_return: "customer_return", return: "customer_return", "customer return": "customer_return",
  rto: "rto", return_to_origin: "rto",
  cancellation_refund: "cancellation_refund", cancellation: "cancellation_refund", cancel: "cancellation_refund",
};

const CONDITION_MAP: Record<string, StockCondition> = {
  sellable: "sellable", restocked: "sellable", good: "sellable",
  damaged: "damaged", defective: "damaged", unrecoverable: "damaged",
  lost: "lost", missing: "lost", unknown: "unknown",
};

const PAYMENT_MAP: Record<string, PaymentMode> = {
  prepaid: "prepaid", upi: "prepaid", card: "prepaid", netbanking: "prepaid", online: "prepaid",
  cod: "cod", "cash on delivery": "cod", cash_on_delivery: "cod", unknown: "unknown",
};

const AD_PLATFORMS = new Set(["amazon_ads", "flipkart_ads", "myntra_ads", "meta_ads", "google_ads", "other"]);

function clean(v: string | undefined): string {
  return (v ?? "").replace(/\s+/g, " ").trim();
}

function parseDateIso(raw: string | undefined): string | null {
  const s = clean(raw);
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (m) {
    const [, y, mo, d] = m;
    const dt = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
    if (dt.getUTCFullYear() === Number(y) && dt.getUTCMonth() === Number(mo) - 1 && dt.getUTCDate() === Number(d)) {
      return `${y}-${mo}-${d}`;
    }
    return null;
  }
  m = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    const dt = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
    if (dt.getUTCFullYear() === Number(y) && dt.getUTCMonth() === Number(mo) - 1 && dt.getUTCDate() === Number(d)) {
      return `${y}-${mo}-${d}`;
    }
  }
  return null;
}

function parseMoney(raw: string | undefined, allowBlank = true): number | null {
  const s = clean(raw);
  if (!s) return allowBlank ? 0 : null;
  let c = s.replace(/₹|INR|Rs\.?|Rs|,|\s/gi, "");
  if (c.startsWith("(") && c.endsWith(")")) c = "-" + c.slice(1, -1);
  if (!/^-?\d+(\.\d+)?$/.test(c)) return null;
  const num = Number(c);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100) / 100;
}

function parseIntVal(raw: string | undefined, allowBlank = false): number | null {
  const s = clean(raw);
  if (!s) return allowBlank ? 0 : null;
  const c = s.replace(/,/g, "");
  if (!/^-?\d+$/.test(c)) return null;
  return parseInt(c, 10);
}

function parseBool(raw: string | undefined): boolean | null {
  const s = clean(raw).toLowerCase();
  if (["true", "1", "yes", "y"].includes(s)) return true;
  if (["false", "0", "no", "n"].includes(s)) return false;
  return null;
}

function issue(
  row_number: number,
  upload_id: string,
  template_type: TemplateType,
  severity: "ERROR" | "WARNING" | "INFO",
  error_code: string,
  column_name: string,
  raw_value: string,
  message: string,
  suggested_fix: string,
): ValidationIssue {
  return { row_number, upload_id, template_type, severity, error_code, column_name, raw_value, message, suggested_fix };
}

export function validateUploadRows(params: {
  templateType: TemplateType;
  headers: string[];
  rows: Record<string, string>[];
  uploadId: string;
  filename: string;
  checksum: string;
  existingKeys: Set<string>;
  knownSkus?: Set<string>;
  maxDate: string;
}): {
  batch: UploadBatch;
  records: (OrderRecord | ReturnRecord | SettlementRecord | AdSpendRecord | SkuCostRecord)[];
} {
  const { templateType, headers, rows, uploadId, filename, checksum, existingKeys, knownSkus, maxDate } = params;
  const seenKeys = new Set(existingKeys);
  const missing = REQUIRED_COLUMNS[templateType].filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      batch: {
        upload_id: uploadId,
        template_type: templateType,
        filename,
        sha256_checksum: checksum,
        total_rows: rows.length,
        valid_rows: 0,
        duplicate_rows: 0,
        rejected_rows: rows.length,
        warning_rows: 0,
        status: "failed",
        created_at: new Date().toISOString(),
        issues: missing.map((c) =>
          issue(0, uploadId, templateType, "ERROR", "MISSING_REQUIRED_COLUMN", c, "", `Required column '${c}' is missing.`, `Download /templates/${templateType}_template.csv and include '${c}'.`),
        ),
      },
      records: [],
    };
  }

  const issues: ValidationIssue[] = [];
  const records: (OrderRecord | ReturnRecord | SettlementRecord | AdSpendRecord | SkuCostRecord)[] = [];
  let duplicateRows = 0;
  let rejectedRows = 0;
  let warningRows = 0;

  rows.forEach((row, index) => {
    const rowNo = index + 2;
    const errs: ValidationIssue[] = [];
    const warns: ValidationIssue[] = [];
    let idem = "";
    let rec: OrderRecord | ReturnRecord | SettlementRecord | AdSpendRecord | SkuCostRecord | null = null;

    if (templateType === "orders") {
      const oid = clean(row.order_id);
      const iid = clean(row.order_item_id);
      const sku = clean(row.sku).toUpperCase();
      const odt = parseDateIso(row.order_date);
      const ch = CHANNEL_MAP[clean(row.channel).toLowerCase()];
      const qty = parseIntVal(row.quantity);
      const gross = parseMoney(row.gross_sales, false);
      const disc = parseMoney(row.seller_discount);
      const tax = parseMoney(row.tax_amount);
      const shipC = parseMoney(row.shipping_charged_to_customer);
      const st = STATUS_MAP[clean(row.status).toLowerCase()];
      const pm = PAYMENT_MAP[clean(row.payment_mode || "unknown").toLowerCase()] ?? "unknown";

      if (!oid) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "MISSING_ORDER_ID", "order_id", "", "order_id is required.", "Provide non-empty order_id."));
      if (!sku) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "MISSING_SKU", "sku", "", "sku is required.", "Provide SKU code."));
      if (!odt || odt > maxDate) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE", "order_date", clean(row.order_date), "Invalid or future order_date.", "Use YYYY-MM-DD."));
      if (!ch) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_CHANNEL", "channel", clean(row.channel), "Unsupported channel.", "Use amazon, flipkart, myntra, shopify, or excel_billing."));
      if (qty === null || qty <= 0) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_QUANTITY", "quantity", clean(row.quantity), "quantity must be >= 1.", "Enter positive integer."));
      if (gross === null || gross < 0 || disc === null || disc < 0) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "gross_sales", clean(row.gross_sales), "Amounts must be non-negative decimals.", "Enter valid INR amount."));
      if (!st) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_STATUS", "status", clean(row.status), "Unsupported status.", "Use placed, shipped, delivered, cancelled, rto, or returned."));

      if (errs.length === 0 && odt && ch && qty !== null && gross !== null && disc !== null && tax !== null && shipC !== null && st) {
        idem = makeIdempotencyKey("order", ch, oid, iid, sku);
        if (knownSkus && !knownSkus.has(sku)) {
          warns.push(issue(rowNo, uploadId, templateType, "WARNING", "UNMATCHED_SKU", "sku", sku, `SKU '${sku}' not found in sku_costs.`, "Upload sku_costs entry to complete margins."));
        }
        rec = {
          order_id: oid, order_item_id: iid || `${oid}-1`, order_date: odt, channel: ch, sku,
          product_name: clean(row.product_name), quantity: qty, payment_mode: pm,
          gross_sales: gross, seller_discount: disc, tax_amount: tax,
          shipping_charged_to_customer: shipC, status: st,
          customer_id: clean(row.customer_id) || null,
          is_new_customer: parseBool(row.is_new_customer),
          idempotency_key: idem,
        };
      }
    } else if (templateType === "returns") {
      const rid = clean(row.return_id), oid = clean(row.order_id), iid = clean(row.order_item_id);
      const sku = clean(row.sku).toUpperCase();
      const rdt = parseDateIso(row.return_date);
      const ch = CHANNEL_MAP[clean(row.channel).toLowerCase()];
      const rt = RETURN_TYPE_MAP[clean(row.return_type).toLowerCase()];
      const qty = parseIntVal(row.quantity);
      const ref = parseMoney(row.refund_amount);
      const revShip = parseMoney(row.reverse_shipping_cost);
      const nonRec = parseMoney(row.non_recoverable_fees);
      const cond = CONDITION_MAP[clean(row.stock_condition || "unknown").toLowerCase()] ?? "unknown";

      if (!rid || !oid || !sku) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "MISSING_KEY", "return_id", "", "return_id, order_id, and sku are required.", "Populate all identifiers."));
      if (!rdt || rdt > maxDate) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE", "return_date", clean(row.return_date), "Invalid return_date.", "Use YYYY-MM-DD."));
      if (!ch) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_CHANNEL", "channel", clean(row.channel), "Unsupported channel.", "Use standard channel."));
      if (!rt) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_RETURN_TYPE", "return_type", clean(row.return_type), "Unsupported return_type.", "Use customer_return, rto, or cancellation_refund."));
      if (qty === null || qty <= 0) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_QUANTITY", "quantity", clean(row.quantity), "quantity must be >= 1.", "Enter positive integer."));
      if (ref === null || ref < 0 || revShip === null || revShip < 0 || nonRec === null || nonRec < 0) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "refund_amount", clean(row.refund_amount), "Amounts must be non-negative.", "Check numeric cells."));

      if (errs.length === 0 && rdt && ch && rt && qty !== null && ref !== null && revShip !== null && nonRec !== null) {
        idem = makeIdempotencyKey("return", ch, rid, oid, sku);
        rec = {
          return_id: rid, order_id: oid, order_item_id: iid, return_date: rdt, channel: ch, sku,
          return_type: rt, quantity: qty, refund_amount: ref, reverse_shipping_cost: revShip,
          non_recoverable_fees: nonRec, stock_condition: cond, reason: clean(row.reason), idempotency_key: idem,
        };
      }
    } else if (templateType === "settlements") {
      const sid = clean(row.settlement_id), oid = clean(row.order_id), iid = clean(row.order_item_id);
      const sdt = parseDateIso(row.settlement_date);
      const ch = CHANNEL_MAP[clean(row.channel).toLowerCase()];
      const gp = parseMoney(row.gross_payment), comm = parseMoney(row.marketplace_commission), fixed = parseMoney(row.fixed_closing_fee);
      const coll = parseMoney(row.collection_payment_fee), fulf = parseMoney(row.fulfilment_fee), ship = parseMoney(row.shipping_fee);
      const rded = parseMoney(row.refund_deduction), tcs = parseMoney(row.tcs_tds_withholding);
      const expRaw = clean(row.expected_total_fee);
      const expFee = expRaw ? parseMoney(expRaw, false) : null;
      const payout = parseMoney(row.net_payout, false);

      if (!sid || !oid) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "MISSING_KEY", "settlement_id", "", "settlement_id and order_id are required.", "Populate both keys."));
      if (!sdt || sdt > maxDate) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE", "settlement_date", clean(row.settlement_date), "Invalid settlement_date.", "Use YYYY-MM-DD."));
      if (!ch) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_CHANNEL", "channel", clean(row.channel), "Unsupported channel.", "Use standard channel."));
      if ([gp, comm, fixed, coll, fulf, ship, rded, tcs, payout].some((x) => x === null)) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "net_payout", clean(row.net_payout), "Settlement amounts must be numeric.", "Fix amount cells."));
      if (expRaw && expFee === null) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "expected_total_fee", expRaw, "Invalid expected_total_fee.", "Leave blank or use decimal."));

      if (errs.length === 0 && sdt && ch && payout !== null && gp !== null && comm !== null && fixed !== null && coll !== null && fulf !== null && ship !== null && rded !== null && tcs !== null) {
        idem = makeIdempotencyKey("settlement", ch, sid, oid, iid);
        rec = {
          settlement_id: sid, settlement_date: sdt, channel: ch, order_id: oid, order_item_id: iid,
          gross_payment: gp, marketplace_commission: comm, fixed_closing_fee: fixed, collection_payment_fee: coll,
          fulfilment_fee: fulf, shipping_fee: ship, refund_deduction: rded, tcs_tds_withholding: tcs,
          expected_total_fee: expFee, net_payout: payout, utr_reference: clean(row.utr_reference), idempotency_key: idem,
        };
      }
    } else if (templateType === "ad_spend") {
      const sdt = parseDateIso(row.spend_date);
      const ch = CHANNEL_MAP[clean(row.channel).toLowerCase()];
      const plat = clean(row.ad_platform).toLowerCase() as AdSpendRecord["ad_platform"];
      const camp = clean(row.campaign_name);
      const sku = clean(row.sku).toUpperCase() || null;
      const spend = parseMoney(row.spend_amount, false);
      const arev = parseMoney(row.attributed_revenue);
      const aord = parseIntVal(row.attributed_orders, true);
      const ncRaw = clean(row.new_customers_acquired);
      const nc = ncRaw ? parseIntVal(ncRaw) : null;

      if (!sdt || sdt > maxDate) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE", "spend_date", clean(row.spend_date), "Invalid spend_date.", "Use YYYY-MM-DD."));
      if (!ch) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_CHANNEL", "channel", clean(row.channel), "Unsupported channel.", "Use standard channel."));
      if (!AD_PLATFORMS.has(plat)) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AD_PLATFORM", "ad_platform", plat, "Unsupported ad_platform.", "Use amazon_ads, flipkart_ads, myntra_ads, meta_ads, google_ads, or other."));
      if (spend === null || spend < 0 || arev === null || aord === null) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "spend_amount", clean(row.spend_amount), "Invalid ad spend values.", "Use non-negative numbers."));

      if (errs.length === 0 && sdt && ch && spend !== null && arev !== null && aord !== null) {
        idem = makeIdempotencyKey("ad", sdt, ch, plat, camp, sku ?? "__channel__");
        rec = {
          spend_date: sdt, channel: ch, ad_platform: plat, campaign_name: camp, sku,
          spend_amount: spend, attributed_revenue: arev, attributed_orders: aord,
          new_customers_acquired: nc, idempotency_key: idem,
        };
      }
    } else if (templateType === "sku_costs") {
      const sku = clean(row.sku).toUpperCase();
      const cogs = parseMoney(row.unit_cogs, false);
      const pkg = parseMoney(row.packaging_cost);
      const gst = parseMoney(row.gst_rate_pct);
      const effFrom = parseDateIso(row.effective_from);
      const effToRaw = clean(row.effective_to);
      const effTo = effToRaw ? parseDateIso(effToRaw) : null;

      if (!sku) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "MISSING_SKU", "sku", "", "sku is required.", "Provide SKU code."));
      if (cogs === null || cogs < 0 || pkg === null || pkg < 0 || gst === null) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_AMOUNT", "unit_cogs", clean(row.unit_cogs), "Costs must be non-negative.", "Enter valid INR costs."));
      if (!effFrom) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE", "effective_from", clean(row.effective_from), "Invalid effective_from.", "Use YYYY-MM-DD."));
      if (effToRaw && (!effTo || (effFrom && effTo < effFrom))) errs.push(issue(rowNo, uploadId, templateType, "ERROR", "INVALID_DATE_RANGE", "effective_to", effToRaw, "effective_to must be >= effective_from.", "Fix date range."));

      if (errs.length === 0 && cogs !== null && pkg !== null && gst !== null && effFrom) {
        idem = makeIdempotencyKey("sku", sku, effFrom);
        rec = {
          sku, product_name: clean(row.product_name), category: clean(row.category),
          unit_cogs: cogs, packaging_cost: pkg, gst_rate_pct: gst, hsn_code: clean(row.hsn_code),
          effective_from: effFrom, effective_to: effTo, idempotency_key: idem,
        };
      }
    }

    if (errs.length > 0 || !rec) {
      rejectedRows++;
      issues.push(...errs);
      return;
    }
    if (seenKeys.has(idem)) {
      duplicateRows++;
      issues.push(issue(rowNo, uploadId, templateType, "INFO", "DUPLICATE_SKIPPED", "idempotency_key", idem.slice(0, 10), "Duplicate record skipped to prevent double-counting.", "No action needed."));
      return;
    }
    seenKeys.add(idem);
    if (warns.length > 0) {
      warningRows++;
      issues.push(...warns);
    }
    records.push(rec);
  });

  let status: UploadBatch["status"] = "completed";
  if (rejectedRows > 0 && records.length === 0 && duplicateRows === 0) status = "failed";
  else if (rejectedRows > 0) status = "completed_with_errors";

  return {
    batch: {
      upload_id: uploadId,
      template_type: templateType,
      filename,
      sha256_checksum: checksum,
      total_rows: rows.length,
      valid_rows: records.length,
      duplicate_rows: duplicateRows,
      rejected_rows: rejectedRows,
      warning_rows: warningRows,
      status,
      created_at: new Date().toISOString(),
      issues,
    },
    records,
  };
}
