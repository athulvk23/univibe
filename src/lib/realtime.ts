import crypto from "node:crypto";
import { after } from "next/server";

/** Instant updates via Supabase Realtime Broadcast. The server sends a content-free "ping" to a topic; the phone
 *  then fetches through the app's normal, permission-checked routes. Topic names are HMACs of a server-only secret,
 *  so they can't be guessed, and even a leaked topic reveals only that *something* happened. */
const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = () => process.env.REALTIME_SECRET;
export const realtimeEnabled = () => !!(url() && key() && secret());

export function topicFor(kind: "conv" | "user", id: string | number): string | null {
  const s = secret();
  if (!s) return null;
  return "uv-" + crypto.createHmac("sha256", s).update(`${kind}:${id}`).digest("base64url").slice(0, 32);
}

/** Starts the ping now without making the caller wait; after() keeps it alive once the response is sent. */
export function pingSoon(...topics: (string | null)[]) {
  const p = ping(...topics);
  after(() => p);
}

/** Best effort: never fails the caller, and gives up after 2 s (polling still catches up). */
export async function ping(...topics: (string | null)[]) {
  const list = topics.filter((t): t is string => !!t);
  if (!realtimeEnabled() || !list.length) return;
  try {
    await fetch(`${url()}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: key()!, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: list.map((topic) => ({ topic, event: "ping", payload: {} })) }),
      signal: AbortSignal.timeout(2000),
    });
  } catch { /* realtime is an accelerator; polling is the safety net */ }
}
