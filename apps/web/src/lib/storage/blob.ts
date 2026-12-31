import { put } from "@vercel/blob";

export function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export async function storePrivateBlob(
  pathname: string,
  content: string | Buffer,
  contentType = "text/csv; charset=utf-8",
): Promise<string | null> {
  if (!isBlobEnabled()) return null;
  try {
    const res = await put(pathname, content, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return res.pathname;
  } catch (err) {
    console.error("storePrivateBlob failed:", err instanceof Error ? err.message : String(err));
    // Non-fatal fallback so uploads succeed even if blob endpoint temporarily fails
    return null;
  }
}
