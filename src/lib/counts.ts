import { get } from "./db";
export async function navCounts(userId: string) {
  const n = async (sql: string) => (await get<{ c: number }>(sql, userId))?.c ?? 0;
  const [requests, notifications, messages] = await Promise.all([
    n("SELECT count(*) c FROM connection_requests WHERE receiver_id = ? AND status = 'pending'"),
    n("SELECT count(*) c FROM notifications WHERE user_id = ? AND read_at IS NULL"),
    n(`SELECT count(*) c FROM messages m JOIN conversations c ON c.id = m.conversation_id
        WHERE (c.user_a = ?1 OR c.user_b = ?1) AND m.sender_id <> ?1 AND m.read_at IS NULL`),
  ]);
  return { requests, notifications, messages };
}
