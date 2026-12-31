export type StorageMode = "demo_local" | "postgres";

export interface RuntimeEnv {
  appEnv: "development" | "preview" | "production";
  storageMode: StorageMode;
  hasDatabaseUrl: boolean;
  hasObjectStorage: boolean;
  hasCronSecret: boolean;
  maxUploadMb: number;
  enableMarketplaceApiSync: boolean;
  enableAiRecommendations: boolean;
}

export function getRuntimeEnv(): RuntimeEnv {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const hasObjectStorage = Boolean(process.env.STORAGE_BUCKET?.trim() && process.env.STORAGE_ACCESS_KEY_ID?.trim());
  const rawEnv = process.env.APP_ENV ?? process.env.NODE_ENV ?? "development";
  const appEnv = rawEnv === "production" ? "production" : rawEnv === "preview" ? "preview" : "development";
  const maxMb = Number(process.env.MAX_UPLOAD_FILE_SIZE_MB ?? "25");

  return {
    appEnv,
    storageMode: hasDatabaseUrl ? "postgres" : "demo_local",
    hasDatabaseUrl,
    hasObjectStorage,
    hasCronSecret: Boolean(process.env.CRON_SECRET?.trim()),
    maxUploadMb: Number.isFinite(maxMb) && maxMb > 0 ? maxMb : 25,
    enableMarketplaceApiSync: process.env.ENABLE_MARKETPLACE_API_SYNC === "true",
    enableAiRecommendations: process.env.ENABLE_AI_RECOMMENDATIONS === "true",
  };
}
