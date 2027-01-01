export interface LeakageActionLink {
  href: string;
  label: string;
  labelHi: string;
}

export function resolveLeakageAction(code: string): LeakageActionLink {
  if (/FEE|SETTLEMENT|REFUND_MISMATCH|ORPHAN/.test(code)) {
    return { href: "/reconciliation", label: "Raise Claim Ticket", labelHi: "Claim Ticket Banao" };
  }
  if (/COGS|UNMATCHED/.test(code)) {
    return { href: "/uploads", label: "Upload SKU Costs", labelHi: "Cost File Daalo" };
  }
  if (/SKU|MARGIN/.test(code)) {
    return { href: "/profitability", label: "Inspect SKU", labelHi: "Product Dekho" };
  }
  return { href: "/simulator", label: "Simulate Fix", labelHi: "Fix Try Karo" };
}
