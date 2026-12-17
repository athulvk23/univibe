// Postgres helper for scripts (seed, unseed, tests). Reads DATABASE_URL (run with: node --env-file=.env.local ...).
import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";

if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set. Run with: node --env-file=.env.local <script>"); process.exit(1); }
export const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 2, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : "require", onnotice: () => {} });
const store = new AsyncLocalStorage();
const conn = () => store.getStore() ?? sql;
const toPg = (s) => { let max = 0; return s.replace(/\?(\d+)?/g, (_, n) => (n ? ((max = Math.max(max, +n)), `$${n}`) : `$${++max}`)); };
export const all = (s, ...p) => conn().unsafe(toPg(s), p).catch((e) => { e.message += `\n  SQL: ${toPg(s).slice(0, 160)}\n  params: ${p.length}`; throw e; });
export const get = async (s, ...p) => (await all(s, ...p))[0];
export const run = async (s, ...p) => { const r = await all(s, ...p); return { changes: r.count, rows: r }; };
export const tx = (fn) => sql.begin((t) => store.run(t, fn));
export const end = () => sql.end({ timeout: 5 });
