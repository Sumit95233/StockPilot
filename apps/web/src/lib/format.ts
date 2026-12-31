const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatINRTick(value: number): string {
  const rounded = Math.round(value / 1000);
  if (rounded === 0) return "₹0k";
  return rounded < 0 ? `-₹${Math.abs(rounded)}k` : `₹${rounded}k`;
}

export function formatINR(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return compact ? inrCompactFormatter.format(value) : inrFormatter.format(value);
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)}%`;
}

export function formatChannel(channel: string): string {
  const map: Record<string, string> = {
    amazon: "Amazon",
    flipkart: "Flipkart",
    myntra: "Myntra",
    shopify: "Shopify",
    excel_billing: "Excel / Billing",
    other: "Other",
  };
  return map[channel] ?? channel;
}

export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = Array.isArray(value) ? value.join(";") : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(columns: string[], rows: Record<string, unknown>[]): string {
  const header = columns.map(csvEscape).join(",");
  const body = rows.map((row) => columns.map((c) => csvEscape(row[c])).join(","));
  return [header, ...body].join("\n") + "\n";
}
