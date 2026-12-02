import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * One Drizzle handle for the whole app.
 * - DATABASE_URL set → real Postgres (Neon etc.) through postgres-js.
 * - Otherwise → PGlite, an embedded Postgres stored in .data/pglite, so local
 *   development needs no database server.
 * Migrations from ./drizzle are applied once per process on first use.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const db = drizzle(postgres(url, { max: 5 }), { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS });
    return db as unknown as Db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  await mkdir(path.dirname(dataDir), { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as Db;
}

// Survive dev hot reloads: PGlite allows only one open handle per data dir.
const globalForDb = globalThis as unknown as { __astraluneDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__astraluneDb ??= connect().catch((error) => {
    globalForDb.__astraluneDb = undefined;
    throw error;
  });
  return globalForDb.__astraluneDb;
}

export { schema };
