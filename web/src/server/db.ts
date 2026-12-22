import { Pool, type PoolClient } from "pg";
import { createHash } from "node:crypto";
const scope = globalThis as typeof globalThis & { cafePool?: Pool };
export function db() {
  if (!process.env.DATABASE_URL)
    throw Error("Configure DATABASE_URL or use npm run dev");
  return (scope.cafePool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    // Vercel functions are short-lived. Keep one client per warm instance and
    // use Supabase's transaction pooler in production.
    max: Number(process.env.PG_POOL_MAX || 1),
    connectionTimeoutMillis: 6000,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
  }));
}
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export type Client = PoolClient;
export async function transaction<T>(work: (client: Client) => Promise<T>) {
  const c = await db().connect();
  try {
    await c.query("begin");
    const value = await work(c);
    await c.query("commit");
    return value;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
