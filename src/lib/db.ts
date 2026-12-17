import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";

/** Postgres (Supabase) access. Queries are written with `?` / `?N` placeholders and converted to `$N`.
 *  Results are normalised so pages see plain values: int8 (counts, ids) -> number, timestamps -> ISO string. */
type Sql = postgres.Sql;
type Param = string | number | boolean | null | Buffer | Uint8Array;
type Row = Record<string, unknown>;

const g = globalThis as unknown as { __uvsql?: Sql };
function client(): Sql {
  if (!g.__uvsql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set (see docs/LOCAL_SETUP.md)");
    // Supabase's transaction pooler (port 6543) stalls this driver when transactions and parallel queries mix
    // (verified: queries hang until timeout). The session pooler (port 5432) is reliable.
    if (/pooler\.supabase\.com:6543/.test(url)) throw new Error("DATABASE_URL must use the Supabase session pooler (port 5432), not 6543");
    g.__uvsql = postgres(url, {
      prepare: false,
      max: Number(process.env.DB_POOL_MAX || 3), // small: each serverless instance holds its own pool
      idle_timeout: 10, // hand idle connections back quickly so instances don't hoard pooler slots
      connect_timeout: 15,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
      onnotice: () => {},
    });
  }
  return g.__uvsql;
}

const txStore = new AsyncLocalStorage<postgres.TransactionSql>();
const conn = () => (txStore.getStore() ?? client()) as Sql;

/** `?` -> next $n (SQLite semantics: one more than the largest index so far), `?N` -> $N. */
export function toPg(sql: string) {
  let max = 0;
  return sql.replace(/\?(\d+)?/g, (_, n?: string) => {
    if (n) { max = Math.max(max, Number(n)); return `$${n}`; }
    return `$${++max}`;
  });
}

const INT8 = 20, TIMESTAMP = 1114, TIMESTAMPTZ = 1184;
function normalise(result: postgres.RowList<Row[]>): Row[] {
  const cols = (result.columns ?? []).filter((c) => c.type === INT8 || c.type === TIMESTAMP || c.type === TIMESTAMPTZ);
  if (!cols.length) return result as unknown as Row[];
  for (const row of result) {
    for (const c of cols) {
      const v = row[c.name];
      if (v == null) continue;
      if (c.type === INT8) row[c.name] = Number(v);
      else row[c.name] = v instanceof Date ? v.toISOString() : String(v);
    }
  }
  return result as unknown as Row[];
}

async function query(sql: string, params: Param[]) {
  return conn().unsafe(toPg(sql), params as postgres.ParameterOrJSON<never>[]) as unknown as Promise<postgres.RowList<Row[]>>;
}

export async function all<T>(sql: string, ...params: Param[]): Promise<T[]> {
  return normalise(await query(sql, params)) as T[];
}
export async function get<T>(sql: string, ...params: Param[]): Promise<T | undefined> {
  return (await all<T>(sql, ...params))[0];
}
/** For writes. `changes` = rows affected; `rows` = RETURNING rows. */
export async function run(sql: string, ...params: Param[]) {
  const r = await query(sql, params);
  return { changes: r.count ?? 0, rows: normalise(r) };
}
/** Runs fn in one transaction; nested calls join the outer one. */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (txStore.getStore()) return fn();
  return client().begin((t) => txStore.run(t, fn)) as Promise<T>;
}
/** Safe integer id from user input; -1 (matches nothing) when invalid, instead of a database type error. */
export function intId(v: unknown): number {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : -1;
}
