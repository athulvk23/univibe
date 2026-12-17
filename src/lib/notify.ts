import { run } from "./db";
export function notify(userId: string, type: string, title: string, body = "", link: string | null = null) {
  run("INSERT INTO notifications (user_id, type, title, body, link) VALUES (?,?,?,?,?)", userId, type, title, body, link);
}
