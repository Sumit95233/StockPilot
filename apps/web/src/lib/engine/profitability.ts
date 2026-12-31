import type {
  AdSpendRecord,
  AnalyticsSnapshot,
  ChannelProfitabilityRow,
  DailyTrendRow,
  LeakageException,
  MetricBucket,
  OrderRecord,
  ReconStatus,
  ReconciliationRow,
  ReconciliationSummary,
  ReturnRecord,
  SettlementRecord,
  Severity,
  SkuCostRecord,
  SkuProfitabilityRow,
  WorkspaceConfig,
} from "@/types/stockpilot";

// Integer-paise arithmetic helpers eliminate IEEE-754 floating-point drift
const p = (inr: number | null | undefined): number => Math.round((inr ?? 0) * 100);
const r2 = (paise: number): number => Math.round(paise) / 100;
const pct = (numP: number | null, denP: number): number | null =>
  numP === null || denP === 0 ? null : Math.round((numP * 10000) / denP) / 100;

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function lookupSkuCost(sku: string, onDate: string, list: SkuCostRecord[]): SkuCostRecord | null {
  let best: SkuCostRecord | null = null;
  for (const c of list) {
    if (c.sku !== sku) continue;
    if (c.effective_from > onDate) continue;
    if (c.effective_to && onDate > c.effective_to) continue;
    if (!best || c.effective_from > best.effective_from) best = c;
  }
  return best;
}

function allocateLargestRemainder(totalP: number, weights: Record<string, number>): Record<string, number> {
  const keys = Object.keys(weights).sort();
  const out: Record<string, number> = {};
  if (totalP === 0 || keys.length === 0) {
    for (const k of keys) out[k] = 0;
    return out;
  }
  const weightSum = keys.reduce((acc, k) => acc + Math.max(0, weights[k]), 0);
  if (weightSum <= 0) {
    const base = Math.floor(totalP / keys.length);
    const rem = totalP - base * keys.length;
    keys.forEach((k, i) => { out[k] = base + (i < rem ? 1 : 0); });
    return out;
  }
  let used = 0;
  const parts = keys.map((k) => {
    const exact = (totalP * Math.max(0, weights[k])) / weightSum;
    const floored = Math.floor(exact);
    used += floored;
    return { k, floored, frac: exact - floored };
  });
  const rem = totalP - used;
  const bonus = new Set(
    [...parts].sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.k.localeCompare(b.k))).slice(0, rem).map((x) => x.k),
  );
  for (const pt of parts) out[pt.k] = pt.floored + (bonus.has(pt.k) ? 1 : 0);
  return out;
}

function chargedFeeP(s: SettlementRecord): number {
  return (
    p(s.marketplace_commission) +
    p(s.fixed_closing_fee) +
    p(s.collection_payment_fee) +
    p(s.fulfilment_fee) +
    p(s.shipping_fee)
  );
}

function daysBetween(startIso: string, endIso: string): number {
  const ms = Date.parse(endIso + "T00:00:00Z") - Date.parse(startIso + "T00:00:00Z");
  return Math.floor(ms / 86400000);
}

interface Acc {
  ordersSet: Set<string>;
  shippedSet: Set<string>;
  rtoOrdersSet: Set<string>;
  prepaidSet: Set<string>;
  codSet: Set<string>;
  productName: string;
  unitsOrdered: number;
  unitsCancelled: number;
  unitsReturned: number;
  unitsRto: number;
  unitsDelivered: number;
  grossP: number;
  discP: number;
  cancP: number;
  refP: number;
  netP: number;
  cogsP: number;
  missingCogs: boolean;
  pkgP: number;
  feesP: number;
  revNonRecP: number;
  rtoImpactP: number;
  feeVarP: number;
  adDirectP: number;
  adAllocP: number;
  flags: Set<string>;
}

function getBucket(map: Map<string, Acc>, key: string): Acc {
  let b = map.get(key);
  if (!b) {
    b = {
      ordersSet: new Set(), shippedSet: new Set(), rtoOrdersSet: new Set(),
      prepaidSet: new Set(), codSet: new Set(), productName: "",
      unitsOrdered: 0, unitsCancelled: 0, unitsReturned: 0, unitsRto: 0, unitsDelivered: 0,
      grossP: 0, discP: 0, cancP: 0, refP: 0, netP: 0, cogsP: 0, missingCogs: false,
      pkgP: 0, feesP: 0, revNonRecP: 0, rtoImpactP: 0, feeVarP: 0,
      adDirectP: 0, adAllocP: 0, flags: new Set(),
    };
    map.set(key, b);
  }
  return b;
}

export function computeAnalytics(params: {
  orders: OrderRecord[];
  returns: ReturnRecord[];
  settlements: SettlementRecord[];
  adSpend: AdSpendRecord[];
  skuCosts: SkuCostRecord[];
  config: WorkspaceConfig;
  acknowledgedIds?: Set<string>;
}): AnalyticsSnapshot {
  const { orders, returns, settlements, adSpend, skuCosts, config, acknowledgedIds = new Set() } = params;

  // --- Reconciliation ---
  const orderByItem = new Map<string, OrderRecord>();
  const ordersById = new Map<string, OrderRecord[]>();
  for (const o of orders) {
    orderByItem.set(`${o.channel}|${o.order_id}|${o.order_item_id}`, o);
    const idKey = `${o.channel}|${o.order_id}`;
    const list = ordersById.get(idKey) ?? [];
    list.push(o);
    ordersById.set(idKey, list);
  }
  const returnsByOrder = new Map<string, ReturnRecord[]>();
  const returnsByItem = new Map<string, ReturnRecord[]>();
  const returnsBySku = new Map<string, ReturnRecord[]>();
  for (const r of returns) {
    const oKey = `${r.channel}|${r.order_id}`;
    returnsByOrder.set(oKey, [...(returnsByOrder.get(oKey) ?? []), r]);
    if (r.order_item_id) {
      const iKey = `${r.channel}|${r.order_id}|${r.order_item_id}`;
      returnsByItem.set(iKey, [...(returnsByItem.get(iKey) ?? []), r]);
    }
    const sKey = `${r.channel}|${r.order_id}|${r.sku}`;
    returnsBySku.set(sKey, [...(returnsBySku.get(sKey) ?? []), r]);
  }

  const settledOrders = new Set<string>();
  const reconRows: ReconciliationRow[] = [];
  const counts: Record<ReconStatus, number> = {
    MATCHED: 0, OVERCHARGED: 0, UNDERCHARGED: 0,
    PENDING_SETTLEMENT: 0, REFUND_MISMATCH: 0, ORPHAN_SETTLEMENT: 0,
  };
  let expFeeSumP = 0, chgFeeSumP = 0, overP = 0, underP = 0, payoutSumP = 0, tcsSumP = 0, pendingP = 0;

  for (const s of settlements) {
    let matched = orderByItem.get(`${s.channel}|${s.order_id}|${s.order_item_id}`) ?? null;
    let matchLevel: ReconciliationRow["match_level"] = "order_item";
    if (!matched) {
      const fb = ordersById.get(`${s.channel}|${s.order_id}`);
      if (fb && fb.length > 0) {
        matched = fb[0];
        matchLevel = "order_fallback";
      } else {
        matchLevel = "unmatched";
      }
    }
    const chgP = chargedFeeP(s);
    const expP = s.expected_total_fee !== null ? p(s.expected_total_fee) : chgP;
    const varP = chgP - expP;
    const tolP = Math.max(p(config.fee_tolerance_inr), Math.round((expP * config.fee_tolerance_pct) / 100));
    const expPayoutP = p(s.gross_payment) - expP - p(s.refund_deduction) - p(s.tcs_tds_withholding);
    const hasRet = (returnsByOrder.get(`${s.channel}|${s.order_id}`)?.length ?? 0) > 0 ||
      (matched !== null && ["cancelled", "rto", "returned"].includes(matched.status));

    let status: ReconStatus = "MATCHED";
    if (matchLevel === "unmatched") status = "ORPHAN_SETTLEMENT";
    else if (p(s.refund_deduction) > 0 && !hasRet) status = "REFUND_MISMATCH";
    else if (varP > tolP) { status = "OVERCHARGED"; overP += varP; }
    else if (varP < -tolP) { status = "UNDERCHARGED"; underP += Math.abs(varP); }

    if (matched) settledOrders.add(`${s.channel}|${s.order_id}`);
    counts[status]++;
    expFeeSumP += expP;
    chgFeeSumP += chgP;
    payoutSumP += p(s.net_payout);
    tcsSumP += p(s.tcs_tds_withholding);

    reconRows.push({
      channel: s.channel, order_id: s.order_id,
      order_item_id: s.order_item_id || matched?.order_item_id || "",
      settlement_id: s.settlement_id, settlement_date: s.settlement_date,
      match_level: matchLevel, status,
      expected_fee: r2(expP), charged_fee: r2(chgP), fee_variance: r2(varP),
      refund_deduction: r2(p(s.refund_deduction)),
      expected_payout: r2(expPayoutP), actual_payout: r2(p(s.net_payout)),
      tcs_tds_withholding: r2(p(s.tcs_tds_withholding)), utr_reference: s.utr_reference,
    });
  }

  const seenPending = new Set<string>();
  for (const o of orders) {
    const oKey = `${o.channel}|${o.order_id}`;
    if (settledOrders.has(oKey) || seenPending.has(oKey) || o.status === "cancelled") continue;
    const age = daysBetween(o.order_date, config.as_of_date);
    if (age >= config.settlement_sla_days && ["delivered", "rto", "returned"].includes(o.status)) {
      seenPending.add(oKey);
      const estP = p(o.gross_sales) - p(o.seller_discount);
      pendingP += estP;
      counts.PENDING_SETTLEMENT++;
      reconRows.push({
        channel: o.channel, order_id: o.order_id, order_item_id: o.order_item_id,
        settlement_id: null, settlement_date: null, match_level: "unmatched",
        status: "PENDING_SETTLEMENT", expected_fee: 0, charged_fee: 0, fee_variance: 0,
        refund_deduction: 0, expected_payout: r2(estP), actual_payout: 0,
        tcs_tds_withholding: 0, utr_reference: "",
      });
    }
  }

  const reconSummary: ReconciliationSummary = {
    total_records: reconRows.length,
    matched_count: counts.MATCHED,
    overcharged_count: counts.OVERCHARGED,
    undercharged_count: counts.UNDERCHARGED,
    pending_settlement_count: counts.PENDING_SETTLEMENT,
    refund_mismatch_count: counts.REFUND_MISMATCH,
    orphan_settlement_count: counts.ORPHAN_SETTLEMENT,
    total_expected_fee: r2(expFeeSumP),
    total_charged_fee: r2(chgFeeSumP),
    net_fee_variance: r2(chgFeeSumP - expFeeSumP),
    total_overcharge_inr: r2(overP),
    total_undercharge_inr: r2(underP),
    pending_payout_inr: r2(pendingP),
    total_actual_payout: r2(payoutSumP),
    total_tcs_tds: r2(tcsSumP),
  };

  // --- Profitability Aggregation ---
  const feesByItem = new Map<string, number>();
  const feesByOrder = new Map<string, number>();
  const varByItem = new Map<string, number>();
  const varByOrder = new Map<string, number>();
  for (const s of settlements) {
    const chgP = chargedFeeP(s);
    const expP = s.expected_total_fee !== null ? p(s.expected_total_fee) : chgP;
    const vP = chgP - expP;
    if (s.order_item_id) {
      const k = `${s.channel}|${s.order_id}|${s.order_item_id}`;
      feesByItem.set(k, (feesByItem.get(k) ?? 0) + chgP);
      varByItem.set(k, (varByItem.get(k) ?? 0) + vP);
    } else {
      const k = `${s.channel}|${s.order_id}`;
      feesByOrder.set(k, (feesByOrder.get(k) ?? 0) + chgP);
      varByOrder.set(k, (varByOrder.get(k) ?? 0) + vP);
    }
  }

  const skuMap = new Map<string, Acc>();
  const chMap = new Map<string, Acc>();
  const dayMap = new Map<string, Acc>();
  const usedFallback = new Set<string>();
  const usedRet = new Set<string>();

  for (const o of orders) {
    const grossP = p(o.gross_sales);
    const discP = p(o.seller_discount);
    const netAfterDiscP = Math.max(0, grossP - discP);
    let mRets = [...(returnsByItem.get(`${o.channel}|${o.order_id}|${o.order_item_id}`) ?? [])];
    if (mRets.length === 0) {
      mRets = (returnsBySku.get(`${o.channel}|${o.order_id}|${o.sku}`) ?? []).filter((r) => !usedRet.has(r.idempotency_key));
    }
    mRets.forEach((r) => usedRet.add(r.idempotency_key));

    let cancelledUnits = o.status === "cancelled" ? o.quantity : 0;
    let cancP = o.status === "cancelled" ? netAfterDiscP : 0;
    let retUnits = 0, rtoUnits = 0, dmgUnits = 0, refP = 0, revNonRecP = 0;

    if (o.status !== "cancelled") {
      for (const r of mRets) {
        if (r.return_type === "cancellation_refund") {
          cancP += p(r.refund_amount);
          cancelledUnits += r.quantity;
        } else {
          refP += p(r.refund_amount);
          revNonRecP += p(r.reverse_shipping_cost) + p(r.non_recoverable_fees);
          if (r.return_type === "rto") rtoUnits += r.quantity;
          else retUnits += r.quantity;
          if (r.stock_condition === "damaged" || r.stock_condition === "lost") dmgUnits += r.quantity;
        }
      }
      if (mRets.length === 0 && (o.status === "rto" || o.status === "returned")) {
        refP = netAfterDiscP;
        if (o.status === "rto") rtoUnits = o.quantity;
        else retUnits = o.quantity;
      }
    }

    const netP = grossP - discP - cancP - refP;
    const deliveredUnits = o.status !== "placed" ? Math.max(0, o.quantity - cancelledUnits - rtoUnits) : 0;
    const sc = lookupSkuCost(o.sku, o.order_date, skuCosts);
    const missingCogs = sc === null;
    let lineCogsP = 0, pkgP = 0, dmgCogsP = 0;
    let productName = o.product_name;
    if (sc) {
      const recovered = Math.max(0, retUnits + rtoUnits - dmgUnits);
      const activeUnits = Math.max(0, o.quantity - cancelledUnits - recovered);
      lineCogsP = p(sc.unit_cogs) * activeUnits;
      pkgP = p(sc.packaging_cost) * Math.max(0, o.quantity - cancelledUnits);
      dmgCogsP = p(sc.unit_cogs) * dmgUnits;
      if (!productName && sc.product_name) productName = sc.product_name;
    }

    let orderFeesP = feesByItem.get(`${o.channel}|${o.order_id}|${o.order_item_id}`) ?? 0;
    let orderVarP = varByItem.get(`${o.channel}|${o.order_id}|${o.order_item_id}`) ?? 0;
    const oKey = `${o.channel}|${o.order_id}`;
    if (feesByOrder.has(oKey) && !usedFallback.has(oKey)) {
      const sibs = ordersById.get(oKey) ?? [];
      const w: Record<string, number> = {};
      sibs.forEach((s) => { w[s.order_item_id] = Math.max(0, p(s.gross_sales) - p(s.seller_discount)); });
      orderFeesP += allocateLargestRemainder(feesByOrder.get(oKey)!, w)[o.order_item_id] ?? 0;
      orderVarP += allocateLargestRemainder(varByOrder.get(oKey)!, w)[o.order_item_id] ?? 0;
      if (sibs.length === 1) usedFallback.add(oKey);
    }

    const rtoImpactP = revNonRecP + dmgCogsP + (o.status === "rto" || rtoUnits > 0 ? orderFeesP : 0);

    for (const b of [getBucket(skuMap, o.sku), getBucket(chMap, o.channel), getBucket(dayMap, o.order_date)]) {
      b.ordersSet.add(oKey);
      if (o.payment_mode === "prepaid") b.prepaidSet.add(oKey);
      else if (o.payment_mode === "cod") b.codSet.add(oKey);
      if (o.status !== "cancelled") b.shippedSet.add(oKey);
      if (o.status === "rto" || rtoUnits > 0) b.rtoOrdersSet.add(oKey);
      if (productName && !b.productName) b.productName = productName;
      b.unitsOrdered += o.quantity;
      b.unitsCancelled += cancelledUnits;
      b.unitsReturned += retUnits;
      b.unitsRto += rtoUnits;
      b.unitsDelivered += deliveredUnits;
      b.grossP += grossP; b.discP += discP; b.cancP += cancP; b.refP += refP; b.netP += netP;
      if (missingCogs) { b.missingCogs = true; b.flags.add("UNMATCHED_SKU"); }
      else b.cogsP += lineCogsP;
      b.pkgP += pkgP; b.feesP += orderFeesP; b.revNonRecP += revNonRecP;
      b.rtoImpactP += rtoImpactP; b.feeVarP += orderVarP;
    }
  }

  let totalAdP = 0, totalAttrRevP = 0, totalAttrOrders = 0, totalNewCust = 0, hasNewCust = false;
  const chAdPool = new Map<string, number>();
  for (const ad of adSpend) {
    const sp = p(ad.spend_amount);
    totalAdP += sp;
    totalAttrRevP += p(ad.attributed_revenue);
    totalAttrOrders += ad.attributed_orders;
    if (ad.new_customers_acquired !== null) { hasNewCust = true; totalNewCust += ad.new_customers_acquired; }
    const cb = getBucket(chMap, ad.channel);
    if (ad.sku) {
      getBucket(skuMap, ad.sku).adDirectP += sp;
      cb.adDirectP += sp;
    } else {
      cb.adAllocP += sp;
      chAdPool.set(ad.channel, (chAdPool.get(ad.channel) ?? 0) + sp);
    }
    getBucket(dayMap, ad.spend_date).adDirectP += sp;
  }

  for (const [ch, poolP] of chAdPool.entries()) {
    if (poolP === 0) continue;
    const weights: Record<string, number> = {};
    for (const o of orders) {
      if (o.channel === ch && o.status !== "cancelled" && o.status !== "rto") {
        weights[o.sku] = (weights[o.sku] ?? 0) + Math.max(0, p(o.gross_sales) - p(o.seller_discount));
      }
    }
    const alloc = allocateLargestRemainder(poolP, weights);
    for (const [sku, amt] of Object.entries(alloc)) {
      getBucket(skuMap, sku).adAllocP += amt;
    }
  }

  const finalize = (key: string, b: Acc): MetricBucket => {
    const cogsP = b.missingCogs ? null : b.cogsP;
    const cm1P = cogsP === null ? null : b.netP - cogsP;
    const varFeesP = b.pkgP + b.feesP + b.revNonRecP;
    const cm2P = cm1P === null ? null : cm1P - varFeesP;
    const adP = b.adDirectP + b.adAllocP;
    const cm3P = cm2P === null ? null : cm2P - adP;
    const flags = new Set(b.flags);
    if (cm3P !== null && cm3P < 0) flags.add("NEG_MARGIN_SKU");
    return {
      product_name: b.productName || key,
      total_orders: b.ordersSet.size,
      prepaid_orders: b.prepaidSet.size,
      cod_orders: b.codSet.size,
      units_ordered: b.unitsOrdered,
      units_cancelled: b.unitsCancelled,
      units_returned: b.unitsReturned,
      units_rto: b.unitsRto,
      units_delivered: b.unitsDelivered,
      gross_sales: r2(b.grossP),
      discounts: r2(b.discP),
      cancellations: r2(b.cancP),
      refunds: r2(b.refP),
      net_sales: r2(b.netP),
      cogs: cogsP === null ? null : r2(cogsP),
      cm1: cm1P === null ? null : r2(cm1P),
      cm1_pct: pct(cm1P, b.netP),
      packaging_cost: r2(b.pkgP),
      platform_shipping_fees: r2(b.feesP),
      reverse_nonrec_fees: r2(b.revNonRecP),
      variable_fees: r2(varFeesP),
      cm2: cm2P === null ? null : r2(cm2P),
      cm2_pct: pct(cm2P, b.netP),
      ad_spend_direct: r2(b.adDirectP),
      ad_spend_allocated: r2(b.adAllocP),
      ad_spend: r2(adP),
      cm3: cm3P === null ? null : r2(cm3P),
      cm3_pct: pct(cm3P, b.netP),
      rto_cod_impact: r2(b.rtoImpactP),
      rto_rate_pct: pct(b.rtoOrdersSet.size * 100, b.shippedSet.size * 100) ?? 0,
      return_rate_pct: pct(b.unitsReturned * 100, b.unitsDelivered * 100) ?? 0,
      fee_variance: r2(b.feeVarP),
      data_quality_flags: [...flags].sort(),
    };
  };

  const skuRows: SkuProfitabilityRow[] = [...skuMap.entries()]
    .map(([sku, b]) => ({ sku, ...finalize(sku, b) }))
    .sort((a, b) => ((a.cm3 ?? 9e15) - (b.cm3 ?? 9e15)) || (b.net_sales - a.net_sales));

  const channelRows: ChannelProfitabilityRow[] = [...chMap.entries()]
    .map(([channel, b]) => ({ channel, ...finalize(channel, b) }))
    .sort((a, b) => b.net_sales - a.net_sales);

  const dailyRows: DailyTrendRow[] = [...dayMap.entries()]
    .map(([date, b]) => ({ date, ...finalize(date, b) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const uniqueOrders = new Set(orders.map((o) => `${o.channel}|${o.order_id}`));
  const shippedOrders = new Set(orders.filter((o) => o.status !== "cancelled").map((o) => `${o.channel}|${o.order_id}`));
  const rtoOrders = new Set(orders.filter((o) => o.status === "rto").map((o) => `${o.channel}|${o.order_id}`));
  returns.filter((r) => r.return_type === "rto").forEach((r) => rtoOrders.add(`${r.channel}|${r.order_id}`));

  const gGrossP = channelRows.reduce((a, c) => a + p(c.gross_sales), 0);
  const gDiscP = channelRows.reduce((a, c) => a + p(c.discounts), 0);
  const gCancP = channelRows.reduce((a, c) => a + p(c.cancellations), 0);
  const gRefP = channelRows.reduce((a, c) => a + p(c.refunds), 0);
  const gNetP = channelRows.reduce((a, c) => a + p(c.net_sales), 0);
  const knownCogsP = [...chMap.values()].reduce((a, b) => a + b.cogsP, 0);
  const anyMissingCogs = [...chMap.values()].some((b) => b.missingCogs);
  const gFeesP = channelRows.reduce((a, c) => a + p(c.variable_fees), 0);
  const gRtoP = channelRows.reduce((a, c) => a + p(c.rto_cod_impact), 0);
  const gCm1P = gNetP - knownCogsP;
  const gCm2P = gCm1P - gFeesP;
  const gCm3P = gCm2P - totalAdP;

  // --- Leakage Exceptions ---
  const exceptions: LeakageException[] = [];
  const addEx = (code: string, severity: Severity, entity_type: LeakageException["entity_type"], entity_id: string, impact: number, what: string, why: string, action: string) => {
    const id = `${code}:${entity_id}`;
    const imp = Math.round(Math.max(0, impact) * 100) / 100;
    exceptions.push({
      id, code, severity, entity_type, entity_id,
      estimated_impact: imp,
      priority_score: Math.round(imp * SEVERITY_WEIGHT[severity] * 100) / 100,
      what_happened: what, why_it_happened: why, recommended_action: action,
      acknowledged: acknowledgedIds.has(id),
    });
  };

  for (const s of skuRows) {
    if (s.data_quality_flags.includes("UNMATCHED_SKU")) {
      addEx("UNMATCHED_SKU", "high", "sku", s.sku, s.net_sales * 0.15,
        `SKU ${s.sku} is missing COGS in sku_costs.`,
        "Orders imported without a matching effective-dated unit cost row.",
        "Upload unit_cogs and packaging_cost in sku_costs to unlock true CM1/CM2/CM3.");
    }
    if (s.cm3 !== null && s.cm3 < 0) {
      const loss = Math.abs(s.cm3);
      addEx("NEG_MARGIN_SKU", loss >= 5000 ? "critical" : "high", "sku", s.sku, loss,
        `${s.sku} (${s.product_name}) lost ₹${loss.toLocaleString("en-IN", { minimumFractionDigits: 2 })} at CM3.`,
        `Net sales ₹${s.net_sales.toLocaleString("en-IN", { minimumFractionDigits: 2 })} did not cover COGS, fees (₹${s.variable_fees.toLocaleString("en-IN", { minimumFractionDigits: 2 })}), and ads (₹${s.ad_spend.toLocaleString("en-IN", { minimumFractionDigits: 2 })}).`,
        "Cap or pause ads immediately, audit returns/RTO, raise price, or lower COGS/packaging.");
    } else if (s.ad_spend > 0 && s.cm2 !== null && s.ad_spend > s.cm2) {
      const bleed = s.ad_spend - s.cm2;
      addEx("AD_BLEED", "medium", "sku", s.sku, bleed,
        `Ad spend on ${s.sku} exceeded CM2 contribution by ₹${bleed.toFixed(2)}.`,
        "Acquisition cost outpaced product + fulfilment margin.",
        "Reallocate ad budget to SKUs with positive CM2 payback (> 1.5x).");
    }
  }
  for (const c of channelRows) {
    if (c.rto_rate_pct > config.rto_alert_pct) {
      addEx("RTO_SPIKE", "high", "channel", c.channel, c.rto_cod_impact,
        `${c.channel[0].toUpperCase() + c.channel.slice(1)} RTO rate hit ${c.rto_rate_pct.toFixed(1)}% (threshold ${config.rto_alert_pct.toFixed(1)}%).`,
        `RTO/COD failures cost ₹${c.rto_cod_impact.toFixed(2)} in logistics, fees, and damaged stock.`,
        "Add COD OTP/confirmation checks and block high-RTO pincodes on this channel.");
    }
    if (c.return_rate_pct > config.refund_alert_pct) {
      addEx("REFUND_SPIKE", "medium", "channel", c.channel, c.refunds * 0.25,
        `${c.channel[0].toUpperCase() + c.channel.slice(1)} customer return rate hit ${c.return_rate_pct.toFixed(1)}%.`,
        `Refunds totaled ₹${c.refunds.toFixed(2)} across ${c.units_returned} returned units.`,
        "Audit sizing guide, packaging durability, and top return reasons.");
    }
  }
  for (const r of reconRows) {
    if (r.status === "OVERCHARGED") {
      addEx("FEE_OVERCHARGE", "high", "order", r.order_id, r.fee_variance,
        `Order ${r.order_id} (${r.channel}) was overcharged by ₹${r.fee_variance.toFixed(2)}.`,
        `Charged fee ₹${r.charged_fee.toFixed(2)} vs expected ₹${r.expected_fee.toFixed(2)}.`,
        "Export the Reconciliation Claim Pack CSV and raise a fee dispute ticket.");
    } else if (r.status === "REFUND_MISMATCH") {
      addEx("REFUND_MISMATCH", "critical", "order", r.order_id, r.refund_deduction,
        `Refund deduction of ₹${r.refund_deduction.toFixed(2)} on ${r.order_id} has no return record.`,
        "Settlement deducted a refund without a matching row in returns or cancelled status.",
        "Verify marketplace return claim or upload the missing returns file.");
    } else if (r.status === "PENDING_SETTLEMENT") {
      addEx("SETTLEMENT_GAP", "medium", "order", r.order_id, r.expected_payout,
        `Order ${r.order_id} (${r.channel}) is unsettled past ${config.settlement_sla_days}-day SLA.`,
        "Delivered/RTO order has no corresponding settlement payout row.",
        "Check marketplace payout cycle or raise an overdue settlement ticket.");
    }
  }
  exceptions.sort((a, b) => (b.priority_score - a.priority_score) || a.id.localeCompare(b.id));

  const denomCust = hasNewCust && totalNewCust > 0 ? totalNewCust : (totalAttrOrders || uniqueOrders.size);
  const allDates = [...orders.map((o) => o.order_date), ...adSpend.map((a) => a.spend_date)].sort();

  return {
    metric_version: "1.0",
    computed_at: new Date().toISOString(),
    period_start: allDates[0] ?? config.as_of_date,
    period_end: allDates[allDates.length - 1] ?? config.as_of_date,
    summary: {
      total_orders: uniqueOrders.size,
      shipped_orders: shippedOrders.size,
      rto_orders: rtoOrders.size,
      aov: uniqueOrders.size > 0 ? r2(Math.round(gGrossP / uniqueOrders.size)) : 0,
      gross_sales: r2(gGrossP),
      discounts: r2(gDiscP),
      cancellations: r2(gCancP),
      refunds: r2(gRefP),
      net_sales: r2(gNetP),
      cogs: r2(knownCogsP),
      cogs_incomplete: anyMissingCogs,
      cm1: r2(gCm1P),
      cm1_pct: pct(gCm1P, gNetP),
      variable_fees: r2(gFeesP),
      cm2: r2(gCm2P),
      cm2_pct: pct(gCm2P, gNetP),
      ad_spend: r2(totalAdP),
      cm3: r2(gCm3P),
      cm3_pct: pct(gCm3P, gNetP),
      rto_cod_impact: r2(gRtoP),
      rto_rate_pct: pct(rtoOrders.size * 100, shippedOrders.size * 100) ?? 0,
      fee_variance: reconSummary.net_fee_variance,
      settlement_gap_inr: reconSummary.pending_payout_inr,
      negative_margin_sku_count: skuRows.filter((s) => s.cm3 !== null && s.cm3 < 0).length,
      unmatched_sku_count: skuRows.filter((s) => s.data_quality_flags.includes("UNMATCHED_SKU")).length,
    },
    daily_trend: dailyRows,
    sku_profitability: skuRows,
    channel_profitability: channelRows,
    reconciliation_summary: reconSummary,
    reconciliation_rows: reconRows,
    leakage_exceptions: exceptions,
    cac_metrics: {
      total_ad_spend: r2(totalAdP),
      attributed_revenue: r2(totalAttrRevP),
      attributed_orders: totalAttrOrders,
      acquired_customers: denomCust,
      cac: denomCust > 0 ? r2(Math.round(totalAdP / denomCust)) : null,
      roas: totalAdP > 0 ? Math.round((totalAttrRevP * 100) / totalAdP) / 100 : null,
      cm2_payback_ratio: totalAdP > 0 ? Math.round((gCm2P * 100) / totalAdP) / 100 : null,
    },
  };
}
