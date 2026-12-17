import { get } from "./db";
export const pair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);
export function isConnected(a: string, b: string) {
  const [x, y] = pair(a, b);
  return !!get("SELECT 1 FROM connections WHERE user_a = ? AND user_b = ?", x, y);
}
export function isBlockedEither(a: string, b: string) {
  return !!get("SELECT 1 FROM blocked_users WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)", a, b, b, a);
}
/** SQL fragment excluding users blocked in either direction relative to viewer `?` (pass viewer id twice). */
export const NOT_BLOCKED = `u.id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)
  AND u.id NOT IN (SELECT blocker_id FROM blocked_users WHERE blocked_id = ?)`;
