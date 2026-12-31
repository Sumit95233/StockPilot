import { readSheet } from "read-excel-file/node";

export function formatExcelCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "";
  return String(val).replace(/\r?\n/g, " ").trim();
}

export function escapeCsvCell(text: string): string {
  if (text.includes(",") || text.includes('"') || text.includes("\n") || text.includes("\r")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function rowsToCsv(rows: unknown[][]): string {
  const nonEmpty = rows.filter((row) => row.some((c) => formatExcelCell(c) !== ""));
  return nonEmpty.map((row) => row.map((c) => escapeCsvCell(formatExcelCell(c))).join(",")).join("\n");
}

export async function xlsxBufferToCsv(buffer: Buffer | ArrayBuffer): Promise<{ csvText: string; rowCount: number }> {
  const data = buffer instanceof ArrayBuffer ? Buffer.from(buffer) : buffer;
  const rows = await readSheet(data);
  const nonEmpty = rows.filter((row) => row.some((c) => formatExcelCell(c) !== ""));
  return {
    csvText: rowsToCsv(nonEmpty),
    rowCount: Math.max(0, nonEmpty.length - 1),
  };
}
