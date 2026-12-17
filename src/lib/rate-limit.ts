import { get, run } from "./db";
/** Sliding-window limiter stored in Postgres, so it holds across every server instance. */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const n = (await get<{ c: number }>("SELECT count(*) c FROM rate_events WHERE key = ? AND at > now() - ?::interval", key, `${windowMs} milliseconds`))?.c ?? 0;
  if (n >= limit) return false;
  await run("INSERT INTO rate_events (key) VALUES (?)", key);
  if (Math.random() < 0.02) await run("DELETE FROM rate_events WHERE at < now() - interval '2 days'");
  return true;
}
