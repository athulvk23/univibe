import { get } from "./db";
export function navCounts(userId: string) {
  const n = (sql: string) => get<{ c: number }>(sql, userId)?.c ?? 0;
  return {
    requests: n("SELECT count(*) c FROM connection_requests WHERE receiver_id = ? AND status = 'pending'"),
    notifications: n("SELECT count(*) c FROM notifications WHERE user_id = ? AND read_at IS NULL"),
    messages: get<{ c: number }>(
      `SELECT count(*) c FROM messages m JOIN conversations c ON c.id = m.conversation_id
        WHERE (c.user_a = ?1 OR c.user_b = ?1) AND m.sender_id <> ?1 AND m.read_at IS NULL`, userId)?.c ?? 0,
  };
}
