import type { ReconciliationRow } from "@/types/stockpilot";
import { formatChannel, formatINR } from "../format";

export interface DisputeTicket {
  subject: string;
  body: string;
  claim_amount_inr: number;
  is_actionable: boolean;
  ticket_type: "FEE_OVERCHARGE" | "REFUND_DISCREPANCY" | "OVERDUE_SETTLEMENT" | "ORPHAN_PAYOUT" | "NONE";
}

export function buildDisputeTicket(row: ReconciliationRow, workspaceName = "StockPilot Merchant"): DisputeTicket {
  const ch = formatChannel(row.channel);
  const ord = row.order_id;
  const settle = row.settlement_id ?? "N/A (Pending)";
  const utr = row.utr_reference || "Not received";

  if (row.status === "OVERCHARGED") {
    const claim = Math.max(0, Math.round(row.fee_variance * 100) / 100);
    return {
      is_actionable: true,
      ticket_type: "FEE_OVERCHARGE",
      claim_amount_inr: claim,
      subject: `[Fee Overcharge Claim] Order ${ord} | ${ch} | Claim ${formatINR(claim)}`,
      body: [
        `Dear ${ch} Seller Support Team,`,
        ``,
        `We are raising a fee reconciliation dispute for Order ID ${ord} (Settlement ID: ${settle}).`,
        ``,
        `• Expected Total Fee: ${formatINR(row.expected_fee)}`,
        `• Actual Charged Fee: ${formatINR(row.charged_fee)}`,
        `• Overcharged Variance (Claim Amount): ${formatINR(claim)}`,
        `• Net Payout Received: ${formatINR(row.actual_payout)} (UTR: ${utr})`,
        ``,
        `Please audit the commission / weight / closing fee slab applied on this order and credit the excess deduction of ${formatINR(claim)} to our next settlement cycle.`,
        ``,
        `Regards,`,
        `${workspaceName}`,
      ].join("\n"),
    };
  }

  if (row.status === "REFUND_MISMATCH") {
    const claim = Math.max(0, Math.round(Math.abs(row.expected_payout - row.actual_payout) * 100) / 100);
    return {
      is_actionable: true,
      ticket_type: "REFUND_DISCREPANCY",
      claim_amount_inr: claim,
      subject: `[Refund Deduction Dispute] Order ${ord} | ${ch} | Variance ${formatINR(claim)}`,
      body: [
        `Dear ${ch} Seller Support Team,`,
        ``,
        `Our automated payout reconciliation detected a refund/payout mismatch on Order ID ${ord} (Settlement ID: ${settle}).`,
        ``,
        `• Expected Net Payout: ${formatINR(row.expected_payout)}`,
        `• Actual Net Payout: ${formatINR(row.actual_payout)} (UTR: ${utr})`,
        `• Variance Under Review: ${formatINR(claim)}`,
        ``,
        `Please share the line-item refund reversal breakdown and reimburse any excess deduction.`,
        ``,
        `Regards,`,
        `${workspaceName}`,
      ].join("\n"),
    };
  }

  if (row.status === "PENDING_SETTLEMENT") {
    const claim = Math.max(0, Math.round(row.expected_payout * 100) / 100);
    return {
      is_actionable: true,
      ticket_type: "OVERDUE_SETTLEMENT",
      claim_amount_inr: claim,
      subject: `[Overdue Payout Escalation] Order ${ord} | ${ch} | Pending ${formatINR(claim)}`,
      body: [
        `Dear ${ch} Seller Support Team,`,
        ``,
        `Payment for Order ID ${ord} has crossed our configured settlement SLA without a matching UTR payout.`,
        ``,
        `• Estimated Receivable Payout: ${formatINR(claim)}`,
        `• Settlement ID: ${settle}`,
        ``,
        `Please confirm the expected disbursement date and share the bank UTR reference once released.`,
        ``,
        `Regards,`,
        `${workspaceName}`,
      ].join("\n"),
    };
  }

  if (row.status === "ORPHAN_SETTLEMENT") {
    return {
      is_actionable: true,
      ticket_type: "ORPHAN_PAYOUT",
      claim_amount_inr: 0,
      subject: `[Unmatched Settlement Reference] ${settle} | ${ch} | UTR ${utr}`,
      body: [
        `Dear ${ch} Seller Support Team,`,
        ``,
        `We received settlement ${settle} (UTR: ${utr}, Amount: ${formatINR(row.actual_payout)}) referencing Order ID ${ord}, which is missing from our Orders export.`,
        ``,
        `Please share the corresponding order invoice details so we can reconcile GST and accounting ledgers.`,
        ``,
        `Regards,`,
        `${workspaceName}`,
      ].join("\n"),
    };
  }

  return {
    is_actionable: false,
    ticket_type: "NONE",
    claim_amount_inr: 0,
    subject: `Order ${ord} — Reconciled`,
    body: `Order ${ord} on ${ch} is within tolerance (${row.status}). No dispute required.`,
  };
}
