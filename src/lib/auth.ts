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

export async function issueToken(userId: string, kind: "verify_email" | "reset_password", hours: number) {
  const token = newToken();
  await run("UPDATE auth_tokens SET used_at = now() WHERE user_id = ? AND kind = ? AND used_at IS NULL", userId, kind);
  await run("INSERT INTO auth_tokens (id, user_id, kind, expires_at) VALUES (?,?,?, now() + ?::interval)", sha256(token), userId, kind, `${hours} hours`);
  return token;
}
/** Single use: marks the token used atomically and returns its user, or null if invalid/expired/used. */
export async function consumeToken(token: string, kind: string): Promise<string | null> {
  const r = await run(
    "UPDATE auth_tokens SET used_at = now() WHERE id = ? AND kind = ? AND used_at IS NULL AND expires_at > now() RETURNING user_id",
    sha256(token), kind);
  return (r.rows[0]?.user_id as string | undefined) ?? null;
}

export async function createSession(userId: string) {
  const token = newToken();
  await run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?,?, now() + ?::interval)", sha256(token), userId, `${SESSION_DAYS} days`);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}
export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await run("DELETE FROM sessions WHERE id = ?", sha256(t));
  jar.delete(COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const u = await get<CurrentUser>(
    `SELECT u.id, u.email, u.role, u.status, u.email_verified_at, u.is_demo, p.full_name, p.age, p.department, p.degree,
            p.academic_year, p.campus, p.verification_status, p.avatar_path
       FROM sessions s JOIN users u ON u.id = s.user_id JOIN profiles p ON p.user_id = u.id
      WHERE s.id = ? AND s.expires_at > now()`, sha256(t));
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
