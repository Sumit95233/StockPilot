import type { AnalyticsSnapshot, ChannelType, WorkspaceConfig } from "@/types/stockpilot";
import { DEMO_WORKSPACE_ID } from "../db/neon";
import { getWorkspaceStoreAsync } from "../store";
import { computeAnalytics } from "./profitability";

export interface SliceQuery {
  channel: string | null;
  from: string | null;
  to: string | null;
}

export function parseSliceQuery(searchParams: URLSearchParams): SliceQuery {
  const rawCh = searchParams.get("channel")?.trim().toLowerCase() ?? "";
  const channel = rawCh && rawCh !== "all" ? rawCh : null;
  const from = searchParams.get("from")?.trim() || null;
  const to = searchParams.get("to")?.trim() || null;
  return { channel, from, to };
}

export async function getFilteredSnapshotAsync(workspaceId: string, query: SliceQuery): Promise<{
  config: WorkspaceConfig;
  snapshot: AnalyticsSnapshot;
  available_channels: ChannelType[];
}> {
  const s = await getWorkspaceStoreAsync(workspaceId || DEMO_WORKSPACE_ID);
  const available = [...new Set(s.orders.map((o) => o.channel))].sort() as ChannelType[];
  if (!query.channel && !query.from && !query.to) {
    return { config: s.config, snapshot: s.snapshot, available_channels: available };
  }

  const inRange = (d: string) => {
    if (query.from && d < query.from) return false;
    if (query.to && d > query.to) return false;
    return true;
  };
  const inCh = (c: string) => !query.channel || c === query.channel;

  const orders = s.orders.filter((o) => inCh(o.channel) && inRange(o.order_date));
  const orderIds = new Set(orders.map((o) => `${o.channel}|${o.order_id}`));
  const returns = s.returns.filter((r) => inCh(r.channel) && (orderIds.has(`${r.channel}|${r.order_id}`) || inRange(r.return_date)));
  const settlements = s.settlements.filter((x) => inCh(x.channel) && (orderIds.has(`${x.channel}|${x.order_id}`) || inRange(x.settlement_date)));
  const adSpend = s.ad_spend.filter((a) => inCh(a.channel) && inRange(a.spend_date));

  const snapshot = computeAnalytics({
    orders,
    returns,
    settlements,
    adSpend,
    skuCosts: s.sku_costs,
    config: s.config,
    acknowledgedIds: new Set(s.acknowledged_exception_ids),
  });
  return { config: s.config, snapshot, available_channels: available };
}
