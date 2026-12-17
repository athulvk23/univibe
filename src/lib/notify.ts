import { run } from "./db";
import { pingSoon, topicFor } from "./realtime";
export async function notify(userId: string, type: string, title: string, body = "", link: string | null = null) {
  await run("INSERT INTO notifications (user_id, type, title, body, link) VALUES (?,?,?,?,?)", userId, type, title, body, link);
  pingSoon(topicFor("user", userId));
}
