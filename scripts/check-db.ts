import "dotenv/config";
import { Client } from "pg";

async function tryConnect(
  connectionString: string,
  sslOption: boolean | { rejectUnauthorized: boolean },
  label: string
) {
  const client = new Client({
    connectionString,
    ssl: sslOption,
    connectionTimeoutMillis: 10000,
  });

  try {
    await client.connect();
    const versionRes = await client.query<{ version: string }>(
      "SELECT version()"
    );
    const sslRes = await client.query<{
      ssl: boolean;
      version: string | null;
      cipher: string | null;
    }>(
      "SELECT ssl, version, cipher FROM pg_stat_ssl WHERE pid = pg_backend_pid()"
    );
    const tablesRes = await client.query<{
      table_schema: string;
      table_name: string;
    }>(`
      SELECT table_schema, table_name
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY table_schema, table_name
    `);

    console.log(`[OK] Connected via ${label}`);
    console.log(`     PostgreSQL: ${versionRes.rows[0]?.version ?? "unknown"}`);
    const sslInfo = sslRes.rows[0];
    console.log(
      `     SSL active: ${sslInfo?.ssl ?? false}${sslInfo?.version ? ` (${sslInfo.version} / ${sslInfo.cipher})` : ""}`
    );
    if (tablesRes.rows.length === 0) {
      console.log("     Existing user tables: (none)");
    } else {
      console.log("     Existing user tables:");
      for (const row of tablesRes.rows) {
        console.log(`       - ${row.table_schema}.${row.table_name}`);
      }
    }
    return { ok: true as const, sslActive: Boolean(sslInfo?.ssl) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.log(`[FAIL] ${label}: ${message}`);
    return { ok: false as const, error: message };
  } finally {
    await client.end().catch(() => {});
  }
}

async function main() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    console.error("ERROR: DATABASE_URL is not set in environment or .env");
    process.exit(1);
  }

  // Strip query params to test explicit SSL modes safely without printing credentials
  const parsed = new URL(rawUrl);
  const hostInfo = `${parsed.hostname}:${parsed.port || "5432"}/${parsed.pathname.replace(/^\//, "")}`;
  console.log(`Testing PostgreSQL connectivity to ${hostInfo} ...`);

  const baseUrl = `${parsed.protocol}//${parsed.username}:${parsed.password}@${parsed.host}${parsed.pathname}`;

  // 1. Test strict verified TLS
  const strict = await tryConnect(
    baseUrl,
    { rejectUnauthorized: true },
    "SSL (rejectUnauthorized: true / verify-full)"
  );
  if (strict.ok) {
    console.log("Recommendation: Use ?sslmode=require in DATABASE_URL.");
    return;
  }

  // 2. Test encrypted TLS without CA verification (common on hosted/self-signed certs)
  const relaxed = await tryConnect(
    baseUrl,
    { rejectUnauthorized: false },
    "SSL (rejectUnauthorized: false / sslmode=require)"
  );
  if (relaxed.ok) {
    console.log(
      "Recommendation: Use ?sslmode=require in DATABASE_URL (Prisma accepts server-provided SSL certs with sslmode=require)."
    );
    return;
  }

  // 3. Test non-SSL fallback only to diagnose server SSL policy
  const plain = await tryConnect(baseUrl, false, "No SSL (plain TCP)");
  if (plain.ok) {
    console.log(
      "Note: Server accepted non-SSL connection; SSL appears disabled on this endpoint."
    );
    return;
  }

  console.error("ERROR: Could not connect to PostgreSQL with any SSL mode.");
  process.exit(1);
}

main();
