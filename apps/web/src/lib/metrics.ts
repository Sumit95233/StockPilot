import { metric } from "@vercel/functions";

/**
 * Low-cardinality Vercel Custom Metrics wrapper.
 * Synchronous no-op locally; never pass PII (email, userId, workspaceId, raw filenames).
 */
export function recordMetric(name: string, value: number, tags?: Record<string, string>): void {
  try {
    metric(name, value, tags);
  } catch {
    // Non-fatal: metrics must never break business requests
  }
}
