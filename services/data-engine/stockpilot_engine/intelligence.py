from __future__ import annotations

from typing import Any

from .models import WorkspaceConfig

SEVERITY_WEIGHT = {"critical": 4.0, "high": 3.0, "medium": 2.0, "low": 1.0}


def build_leakage_exceptions(
    *,
    sku_rows: list[dict[str, Any]],
    channel_rows: list[dict[str, Any]],
    recon_rows: list[dict[str, Any]],
    config: WorkspaceConfig,
) -> list[dict[str, Any]]:
    exceptions: list[dict[str, Any]] = []

    def add(code: str, sev: str, etype: str, eid: str, impact: float, what: str, why: str, action: str) -> None:
        imp = round(max(0.0, impact), 2)
        exceptions.append({
            "id": f"{code}:{eid}", "code": code, "severity": sev,
            "entity_type": etype, "entity_id": eid,
            "estimated_impact": imp, "priority_score": round(imp * SEVERITY_WEIGHT[sev], 2),
            "what_happened": what, "why_it_happened": why,
            "recommended_action": action, "acknowledged": False,
        })

    for s in sku_rows:
        if "UNMATCHED_SKU" in s["data_quality_flags"]:
            add("UNMATCHED_SKU", "high", "sku", s["sku"], s["net_sales"] * 0.15,
                f"SKU {s['sku']} is missing COGS in sku_costs.",
                "Orders were imported without a matching effective-dated unit cost row.",
                "Upload unit_cogs and packaging_cost in sku_costs to unlock true CM1/CM2/CM3.")
        if s["cm3"] is not None and s["cm3"] < 0:
            loss = abs(s["cm3"])
            add("NEG_MARGIN_SKU", "critical" if loss >= 5000 else "high", "sku", s["sku"], loss,
                f"{s['sku']} ({s['product_name']}) lost ₹{loss:,.2f} at CM3.",
                f"Net sales ₹{s['net_sales']:,.2f} did not cover COGS, fees (₹{s['variable_fees']:,.2f}), and ads (₹{s['ad_spend']:,.2f}).",
                "Cap or pause ads immediately, audit returns/RTO, raise price, or lower COGS/packaging.")
        elif s["ad_spend"] > 0 and s["cm2"] is not None and s["ad_spend"] > s["cm2"]:
            bleed = s["ad_spend"] - s["cm2"]
            add("AD_BLEED", "medium", "sku", s["sku"], bleed,
                f"Ad spend on {s['sku']} exceeded CM2 contribution by ₹{bleed:,.2f}.",
                "Acquisition cost outpaced product + fulfilment margin.",
                "Reallocate ad budget to SKUs with positive CM2 payback (> 1.5x).")

    for c in channel_rows:
        if c["rto_rate_pct"] > float(config.rto_alert_pct):
            add("RTO_SPIKE", "high", "channel", c["channel"], c["rto_cod_impact"],
                f"{c['channel'].title()} RTO rate hit {c['rto_rate_pct']:.1f}% (threshold {float(config.rto_alert_pct):.1f}%).",
                f"RTO/COD failures cost ₹{c['rto_cod_impact']:,.2f} in logistics, fees, and damaged stock.",
                "Add COD OTP/confirmation checks and block high-RTO pincodes on this channel.")
        if c["return_rate_pct"] > float(config.refund_alert_pct):
            add("REFUND_SPIKE", "medium", "channel", c["channel"], c["refunds"] * 0.25,
                f"{c['channel'].title()} customer return rate hit {c['return_rate_pct']:.1f}%.",
                f"Refunds totaled ₹{c['refunds']:,.2f} across {c['units_returned']} returned units.",
                "Audit sizing guide, packaging durability, and top return reasons.")

    for r in recon_rows:
        st = r["status"]
        if st == "OVERCHARGED":
            add("FEE_OVERCHARGE", "high", "order", r["order_id"], r["fee_variance"],
                f"Order {r['order_id']} ({r['channel']}) was overcharged by ₹{r['fee_variance']:,.2f}.",
                f"Charged fee ₹{r['charged_fee']:,.2f} vs expected ₹{r['expected_fee']:,.2f}.",
                "Export the Reconciliation Claim Pack CSV and raise a fee dispute ticket.")
        elif st == "REFUND_MISMATCH":
            add("REFUND_MISMATCH", "critical", "order", r["order_id"], r["refund_deduction"],
                f"Refund deduction of ₹{r['refund_deduction']:,.2f} on {r['order_id']} has no return record.",
                "Settlement deducted a refund without a matching row in returns or cancelled status.",
                "Verify marketplace return claim or upload the missing returns file.")
        elif st == "PENDING_SETTLEMENT":
            add("SETTLEMENT_GAP", "medium", "order", r["order_id"], r["expected_payout"],
                f"Order {r['order_id']} ({r['channel']}) is unsettled past {config.settlement_sla_days}-day SLA.",
                "Delivered/RTO order has no corresponding settlement payout row.",
                "Check marketplace payout cycle or raise an overdue settlement ticket.")

    return sorted(exceptions, key=lambda x: (-x["priority_score"], x["id"]))
