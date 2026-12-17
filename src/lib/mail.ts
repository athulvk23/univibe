import { headers } from "next/headers";
import nodemailer, { type Transporter } from "nodemailer";
import { run } from "./db";

/** Real email is sent when SMTP_* is configured (e.g. a Gmail app password — see docs/LAUNCH.md).
 *  Otherwise mail goes to the in-app test mailbox (dev_mailbox), which only exists when ENABLE_TEST_MAILBOX=1. */
export const realEmail = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
/** A college address proves student status only if the verification link really travelled through that inbox. */
export const collegeEmailProves = () => realEmail() || process.env.NODE_ENV !== "production";
export const testMailboxEnabled = () => process.env.ENABLE_TEST_MAILBOX === "1" || process.env.NODE_ENV !== "production";

let transport: Transporter | null = null;
export async function sendMail(to: string, subject: string, body: string) {
  if (realEmail()) {
    transport ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 465), secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transport.sendMail({ from: process.env.SMTP_FROM || `Uni-Verse <${process.env.SMTP_USER}>`, to, subject, text: body });
    return;
  }
  await run("INSERT INTO dev_mailbox (to_email, subject, body) VALUES (?,?,?)", to, subject, body);
}
/** Base URL for emailed links: APP_URL if set, otherwise the host the visitor is using. */
export async function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("192.") ? "http" : "https");
  return `${proto}://${host}`;
}
