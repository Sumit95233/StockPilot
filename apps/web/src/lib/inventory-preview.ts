import type { InventoryItem } from "@/types/stockpilot";

export function getInventoryPreview(): {
  module_status: string;
  total_skus: number;
  stockout_risk_count: number;
  slow_mover_count: number;
  healthy_count: number;
  capital_tied_inr: number;
  total_reorder_po_inr: number;
  items: InventoryItem[];
} {
  const raw = [
    { sku: "KC-KURTA-IND", product_name: "Indigo Cotton Kurta", outlet: "Jaipur Flagship", on_hand_qty: 28, avg_daily_sales: 3.2, unit_cogs: 360 },
    { sku: "KC-KURTA-IND", product_name: "Indigo Cotton Kurta", outlet: "Delhi Warehouse", on_hand_qty: 145, avg_daily_sales: 4.5, unit_cogs: 360 },
    { sku: "KC-DUP-SLK", product_name: "Banarasi Silk Dupatta", outlet: "Mumbai Store", on_hand_qty: 96, avg_daily_sales: 0.7, unit_cogs: 480 },
    { sku: "KC-LAMP-BRS", product_name: "Hammered Brass Table Lamp", outlet: "Bengaluru Hub", on_hand_qty: 12, avg_daily_sales: 1.4, unit_cogs: 620 },
    { sku: "KC-TOTE-JUT", product_name: "Block-Print Jute Tote", outlet: "Jaipur Flagship", on_hand_qty: 240, avg_daily_sales: 1.6, unit_cogs: 190 },
    { sku: "KC-MUG-CER", product_name: "Jaipur Ceramic Mug Set", outlet: "Delhi Warehouse", on_hand_qty: 64, avg_daily_sales: 2.2, unit_cogs: 240 },
    { sku: "KC-SCARF-LIN", product_name: "Handloom Linen Scarf", outlet: "Mumbai Store", on_hand_qty: 310, avg_daily_sales: 2.4, unit_cogs: 310 },
    { sku: "KC-CANDLE-SOY", product_name: "Sandalwood Soy Candle", outlet: "Bengaluru Hub", on_hand_qty: 18, avg_daily_sales: 2.1, unit_cogs: 150 },
  ];

  const leadTimeDays = 7;
  const safetyStockDays = 5;
  const targetCoverDays = 30;
  let stockout = 0, slow = 0, healthy = 0, capital = 0, totalPoInr = 0;

  const items: InventoryItem[] = raw.map((r) => {
    const cover = r.avg_daily_sales > 0 ? Math.round((r.on_hand_qty / r.avg_daily_sales) * 10) / 10 : 999;
    const value = Math.round(r.on_hand_qty * r.unit_cogs * 100) / 100;
    const ropQty = Math.ceil(r.avg_daily_sales * (leadTimeDays + safetyStockDays));
    const targetQty = Math.ceil(r.avg_daily_sales * targetCoverDays);
    const needsReorder = r.on_hand_qty <= ropQty && r.avg_daily_sales > 0;
    const orderQty = needsReorder ? Math.max(0, targetQty - r.on_hand_qty) : 0;
    const poVal = Math.round(orderQty * r.unit_cogs * 100) / 100;
    capital += value;
    totalPoInr += poVal;

    let status: InventoryItem["status"] = "HEALTHY";
    if (cover <= 14) { status = "STOCKOUT_RISK"; stockout++; }
    else if (cover >= 90) { status = "SLOW_MOVING"; slow++; }
    else { healthy++; }
    return {
      ...r,
      days_of_cover: cover,
      stock_value_inr: value,
      reorder_point_qty: ropQty,
      suggested_order_qty: orderQty,
      estimated_po_value_inr: poVal,
      status,
    };
  });

  return {
    module_status: "post_mvp_sme_preview",
    total_skus: items.length,
    stockout_risk_count: stockout,
    slow_mover_count: slow,
    healthy_count: healthy,
    capital_tied_inr: Math.round(capital * 100) / 100,
    total_reorder_po_inr: Math.round(totalPoInr * 100) / 100,
    items,
  };
}
