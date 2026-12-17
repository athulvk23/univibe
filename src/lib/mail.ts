import { run } from "./db";
/** Development mail transport: stores mail in dev_mailbox (viewable at /dev/mailbox in development).
 *  Replace with a real provider (Resend, SES, SMTP) before production. */
export function sendMail(to: string, subject: string, body: string) {
  run("INSERT INTO dev_mailbox (to_email, subject, body) VALUES (?,?,?)", to, subject, body);
}
export function appUrl() {
  return process.env.APP_URL || "http://localhost:3000";
}
