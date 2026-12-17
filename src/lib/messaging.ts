import { get } from "./db";
import { isBlockedEither, isConnected } from "./social";

/** Returns the other participant if `me` is a member of the conversation, else null. */
export async function conversationPeer(me: string, convId: number): Promise<string | null> {
  const c = await get<{ user_a: string; user_b: string }>("SELECT user_a, user_b FROM conversations WHERE id = ?", convId);
  if (!c || (c.user_a !== me && c.user_b !== me)) return null;
  return c.user_a === me ? c.user_b : c.user_a;
}
/** Sending requires membership + an accepted connection + no block in either direction. */
export async function canSend(me: string, peer: string) {
  const [connected, blocked, active] = await Promise.all([
    isConnected(me, peer), isBlockedEither(me, peer), get("SELECT 1 FROM users WHERE id = ? AND status = 'active'", peer)]);
  return connected && !blocked && !!active;
}
