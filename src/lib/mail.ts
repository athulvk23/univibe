import { headers } from "next/headers";
import { run } from "./db";
/** Development mail transport: stores mail in dev_mailbox (viewable at /dev/mailbox in development).
 *  Replace with a real provider (Resend, SES, SMTP) before production. */
export function sendMail(to: string, subject: string, body: string) {
  run("INSERT INTO dev_mailbox (to_email, subject, body) VALUES (?,?,?)", to, subject, body);
}
/** Base URL for emailed links: APP_URL if set, otherwise the host the visitor is using (tunnel, Wi-Fi IP, localhost). */
export async function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("192.") ? "http" : "https");
  return `${proto}://${host}`;
}
