import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const require = createRequire(path.join(root, "apps/web/package.json"));
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");
neonConfig.webSocketConstructor = ws;

function loadEnvLocal() {
  const envPath = path.join(root, "apps/web/.env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();
const dbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("Missing DATABASE_URL_UNPOOLED / DATABASE_URL");
  process.exit(1);
}

const files = [
  "database/migrations/0001_init_zones.sql",
  "database/migrations/0002_rls_and_indexes.sql",
  "database/migrations/0003_auth_and_state_cache.sql",
  "database/seeds/001_demo_workspace.sql",
];

const pool = new Pool({ connectionString: dbUrl });
try {
  for (const rel of files) {
    const sql = fs.readFileSync(path.join(root, rel), "utf8");
    await pool.query(sql);
    console.log(`Applied OK: ${rel}`);
  }
  const schemas = await pool.query(
    "SELECT schema_name FROM information_schema.schemata WHERE schema_name IN ('core','raw','cleaned','analytics','ops') ORDER BY schema_name"
  );
  const tables = await pool.query(
    "SELECT table_schema, count(*)::int AS cnt FROM information_schema.tables WHERE table_schema IN ('core','raw','cleaned','analytics','ops') GROUP BY table_schema ORDER BY table_schema"
  );
  const skus = await pool.query("SELECT count(*)::int AS cnt FROM cleaned.skus");
  console.log("Schemas:", schemas.rows.map((r) => r.schema_name).join(", "));
  console.log("Tables per schema:", JSON.stringify(tables.rows));
  console.log("Seeded demo SKUs:", skus.rows[0].cnt);
} finally {
  await pool.end();
}
