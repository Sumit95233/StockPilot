import type { ChannelType, TemplateType } from "@/types/stockpilot";
import { normalizeHeader } from "./csv";

export type UploadSourceFormat = "canonical" | "amazon" | "flipkart" | "myntra" | "shopify" | "excel_billing";

const HEADER_MAPS: Partial<Record<UploadSourceFormat, Partial<Record<TemplateType, Record<string, string>>>>> = {
  amazon: {
    orders: {
      "amazon_order_id": "order_id",
      "order_item_id": "order_item_id",
      "purchase_date": "order_date",
      "sku": "sku",
      "product_name": "product_name",
      "quantity": "quantity",
      "item_price": "gross_sales",
      "item_promotion_discount": "seller_discount",
      "item_tax": "tax_amount",
      "shipping_price": "shipping_charged_to_customer",
      "order_status": "status",
      "payment_method": "payment_mode",
    },
    settlements: {
      "settlement_id": "settlement_id",
      "posted_date": "settlement_date",
      "order_id": "order_id",
      "order_item_code": "order_item_id",
      "principal": "gross_payment",
      "commission": "marketplace_commission",
      "fixed_closing_fee": "fixed_closing_fee",
      "payment_fee": "collection_payment_fee",
      "fba_fee": "fulfilment_fee",
      "shipping_chargeback": "shipping_fee",
      "refund": "refund_deduction",
      "tcs": "tcs_tds_withholding",
      "total_amount": "net_payout",
      "utr": "utr_reference",
    },
  },
  flipkart: {
    orders: {
      "order_id": "order_id",
      "order_item_id": "order_item_id",
      "order_date": "order_date",
      "sku": "sku",
      "product_title": "product_name",
      "quantity": "quantity",
      "sale_amount": "gross_sales",
      "discount": "seller_discount",
      "tax_amount": "tax_amount",
      "order_state": "status",
      "payment_type": "payment_mode",
    },
    settlements: {
      "neft_id": "settlement_id",
      "settlement_date": "settlement_date",
      "order_id": "order_id",
      "order_item_id": "order_item_id",
      "order_value": "gross_payment",
      "commission_fee": "marketplace_commission",
      "fixed_fee": "fixed_closing_fee",
      "collection_fee": "collection_payment_fee",
      "pick_and_pack_fee": "fulfilment_fee",
      "shipping_fee": "shipping_fee",
      "refund": "refund_deduction",
      "tcs": "tcs_tds_withholding",
      "bank_settlement_value": "net_payout",
      "utr_number": "utr_reference",
    },
  },
  myntra: {
    orders: {
      "order_release_id": "order_id",
      "order_line_id": "order_item_id",
      "created_on": "order_date",
      "seller_sku_code": "sku",
      "style_name": "product_name",
      "item_qty": "quantity",
      "mrp_total": "gross_sales",
      "seller_disc": "seller_discount",
      "gst_amount": "tax_amount",
      "order_status": "status",
      "payment_method": "payment_mode",
    },
  },
  shopify: {
    orders: {
      "name": "order_id",
      "created_at": "order_date",
      "lineitem_sku": "sku",
      "lineitem_name": "product_name",
      "lineitem_quantity": "quantity",
      "lineitem_price": "gross_sales",
      "discount_amount": "seller_discount",
      "taxes": "tax_amount",
      "shipping": "shipping_charged_to_customer",
      "fulfillment_status": "status",
      "payment_method": "payment_mode",
      "email": "customer_id",
    },
  },
  excel_billing: {
    orders: {
      "invoice_no": "order_id",
      "voucher_no": "order_id",
      "bill_date": "order_date",
      "item_code": "sku",
      "item_name": "product_name",
      "qty": "quantity",
      "gross_amount": "gross_sales",
      "disc_amt": "seller_discount",
      "gst": "tax_amount",
      "payment_mode": "payment_mode",
      "bill_status": "status",
    },
  },
};

export function detectSourceFormat(headers: string[]): UploadSourceFormat {
  const set = new Set(headers.map(normalizeHeader));
  if (set.has("amazon_order_id") || set.has("item_promotion_discount")) return "amazon";
  if (set.has("neft_id") || set.has("sale_amount") || set.has("order_state")) return "flipkart";
  if (set.has("order_release_id") || set.has("seller_sku_code")) return "myntra";
  if (set.has("lineitem_sku") || set.has("lineitem_price")) return "shopify";
  if (set.has("invoice_no") || set.has("bill_date") || set.has("item_code")) return "excel_billing";
  return "canonical";
}

export function mapRowsToCanonical(params: {
  headers: string[];
  rows: Record<string, string>[];
  templateType: TemplateType;
  sourceFormat?: UploadSourceFormat | "auto";
}): {
  detectedFormat: UploadSourceFormat;
  headers: string[];
  rows: Record<string, string>[];
} {
  const detected =
    !params.sourceFormat || params.sourceFormat === "auto"
      ? detectSourceFormat(params.headers)
      : params.sourceFormat;

  const map = HEADER_MAPS[detected]?.[params.templateType];
  if (!map || detected === "canonical") {
    return { detectedFormat: detected, headers: params.headers, rows: params.rows };
  }

  const outHeaders = new Set<string>(params.headers);
  Object.values(map).forEach((v) => outHeaders.add(v));
  const defaultChannel: ChannelType | null = detected === "other" as never ? null : (detected as ChannelType);
  if (defaultChannel && ["orders", "returns", "settlements", "ad_spend"].includes(params.templateType)) {
    outHeaders.add("channel");
  }

  const mappedRows = params.rows.map((row) => {
    const out: Record<string, string> = { ...row };
    for (const [rawKey, canonicalKey] of Object.entries(map)) {
      if (rawKey in row && !out[canonicalKey]) out[canonicalKey] = row[rawKey];
    }
    if (defaultChannel && !out.channel && ["orders", "returns", "settlements", "ad_spend"].includes(params.templateType)) {
      out.channel = defaultChannel;
    }
    return out;
  });

  return { detectedFormat: detected, headers: [...outHeaders], rows: mappedRows };
}
