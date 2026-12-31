import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export const DEMO_WORKSPACE_ID = "00000000-0000-0000-0000-000000000001";

export function isPostgresEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

let cachedSql: NeonQueryFunction<false, false> | null = null;

export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}
