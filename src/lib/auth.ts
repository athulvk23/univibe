import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { cache } from "react";
import crypto from "node:crypto";
import { get, run } from "./db";

const COOKIE = "uv_session";
const SESSION_DAYS = 30;

export type CurrentUser = {
  id: string; email: string; role: "student" | "admin"; status: string; email_verified_at: string | null; is_demo: number;
  full_name: string; age: number; department: string; degree: string; academic_year: number; campus: string;
  verification_status: "unverified" | "pending" | "verified" | "rejected"; avatar_path: string | null;
};

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const newToken = () => crypto.randomBytes(32).toString("base64url");

export function issueToken(userId: string, kind: "verify_email" | "reset_password", hours: number) {
  const token = newToken();
  run("UPDATE auth_tokens SET used_at = datetime('now') WHERE user_id = ? AND kind = ? AND used_at IS NULL", userId, kind);
  run("INSERT INTO auth_tokens (id, user_id, kind, expires_at) VALUES (?,?,?,datetime('now', ?))", sha256(token), userId, kind, `+${hours} hours`);
  return token;
}
export function consumeToken(token: string, kind: string): string | null {
  const row = get<{ user_id: string }>(
    "SELECT user_id FROM auth_tokens WHERE id = ? AND kind = ? AND used_at IS NULL AND expires_at > datetime('now')", sha256(token), kind);
  if (!row) return null;
  run("UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?", sha256(token));
  return row.user_id;
}

export async function createSession(userId: string) {
  const token = newToken();
  run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?,?,datetime('now', ?))", sha256(token), userId, `+${SESSION_DAYS} days`);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}
export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) run("DELETE FROM sessions WHERE id = ?", sha256(t));
  jar.delete(COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const u = get<CurrentUser>(
    `SELECT u.id, u.email, u.role, u.status, u.email_verified_at, u.is_demo, p.full_name, p.age, p.department, p.degree,
            p.academic_year, p.campus, p.verification_status, p.avatar_path
       FROM sessions s JOIN users u ON u.id = s.user_id JOIN profiles p ON p.user_id = u.id
      WHERE s.id = ? AND s.expires_at > datetime('now')`, sha256(t));
  if (!u || u.status !== "active") return null;
  return u;
});

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}
/** Student features need a verified account (college email or approved ID). Admins pass. */
export async function requireVerified() {
  const u = await requireUser();
  if (u.role !== "admin" && u.verification_status !== "verified") redirect("/verify");
  return u;
}
export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") notFound();
  return u;
}
