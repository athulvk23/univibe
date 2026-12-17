"use server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { all, get, run, tx } from "@/lib/db";
import { removeUpload } from "@/lib/uploads";
import { createSession, destroySession, issueToken, consumeToken, requireUser } from "@/lib/auth";
import { sendMail, appUrl } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { openTesting, verifyForTesting } from "@/lib/open-testing";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { DEPARTMENTS, DEGREES, INTERESTS } from "@/lib/constants";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);
const password = z.string().min(8, "Password must be at least 8 characters").max(128)
  .regex(/[A-Za-z]/, "Password needs a letter").regex(/\d/, "Password needs a number");

const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  password,
  age: z.coerce.number().int().min(17, "You must be at least 17 to join Uni-Verse").max(99),
  department: z.enum(DEPARTMENTS, { message: "Choose a department" }),
  degree: z.enum(DEGREES, { message: "Choose a degree" }),
  academic_year: z.coerce.number().int().min(1).max(6),
  campus: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(280).default(""),
  interests: z.array(z.enum(INTERESTS)).min(1, "Pick at least one interest").max(10),
  agree: z.literal("on", { message: "Please accept the terms and community guidelines" }),
});

async function sendVerification(userId: string, email: string) {
  const t = await issueToken(userId, "verify_email", 48);
  await sendMail(email, "Verify your Uni-Verse email", `Confirm your email: ${await appUrl()}/verify-email?token=${t}\nThis link expires in 48 hours.`);
}

export async function register(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({ ...Object.fromEntries(fd), interests: fd.getAll("interests") });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const d = parsed.data;
  if (!(await rateLimit(`register:${d.email}`, 5, 3600_000))) return fail("Too many attempts. Try again later.");
  if (await get("SELECT 1 FROM users WHERE lower(email) = ?", d.email)) return fail("An account with this email already exists.");
  const id = crypto.randomUUID();
  const hash = await bcrypt.hash(d.password, 12);
  await tx(async () => {
    await run("INSERT INTO users (id, email, password_hash) VALUES (?,?,?)", id, d.email, hash);
    await run(`INSERT INTO profiles (user_id, full_name, age, department, degree, academic_year, campus, bio, interests)
         VALUES (?,?,?,?,?,?,?,?,?)`, id, d.full_name, d.age, d.department, d.degree, d.academic_year, d.campus, d.bio, JSON.stringify(d.interests));
  });
  if (openTesting()) {
    await verifyForTesting(id);
    await createSession(id);
    redirect("/home");
  }
  await sendVerification(id, d.email);
  await createSession(id);
  redirect("/verify");
}

export async function login(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const pw = String(fd.get("password") || "");
  if (!(await rateLimit(`login:${email}`, 8, 15 * 60_000))) return fail("Too many login attempts. Wait 15 minutes.");
  const u = await get<{ id: string; password_hash: string; status: string }>("SELECT id, password_hash, status FROM users WHERE lower(email) = ?", email);
  // Compare against a dummy hash when the user is missing to keep timing similar.
  const valid = await bcrypt.compare(pw, u?.password_hash ?? DUMMY_HASH);
  if (!u || !valid) return fail("Incorrect email or password.");
  if (u.status !== "active") return fail("This account is suspended. Contact support.");
  await createSession(u.id);
  redirect("/home");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function resendVerification(): Promise<ActionResult> {
  const u = await requireUser();
  if (u.email_verified_at) return ok("Your email is already verified.");
  if (!(await rateLimit(`resend:${u.id}`, 3, 3600_000))) return fail("Please wait before requesting another email.");
  await sendVerification(u.id, u.email);
  return ok("Verification email sent.");
}

export async function forgotPassword(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!(await rateLimit(`forgot:${email}`, 3, 3600_000))) return fail("Too many requests. Try again later.");
  const u = await get<{ id: string }>("SELECT id FROM users WHERE lower(email) = ? AND status = 'active'", email);
  if (u) {
    const t = await issueToken(u.id, "reset_password", 1);
    await sendMail(email, "Reset your Uni-Verse password", `Reset your password: ${await appUrl()}/reset-password?token=${t}\nThis link expires in 1 hour. Ignore this email if you didn't ask for it.`);
  }
  return ok("If that email has an account, a reset link is on its way.");
}

export async function resetPassword(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const p = password.safeParse(fd.get("password"));
  if (!p.success) return fail(p.error.issues[0].message);
  const userId = await consumeToken(String(fd.get("token") || ""), "reset_password");
  if (!userId) return fail("This reset link is invalid or has expired.");
  await run("UPDATE users SET password_hash = ? WHERE id = ?", await bcrypt.hash(p.data, 12), userId);
  await run("DELETE FROM sessions WHERE user_id = ?", userId);
  redirect("/login?reset=1");
}

export async function changePassword(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireUser();
  const row = (await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", u.id))!;
  if (!(await bcrypt.compare(String(fd.get("current") || ""), row.password_hash))) return fail("Current password is incorrect.");
  const p = password.safeParse(fd.get("password"));
  if (!p.success) return fail(p.error.issues[0].message);
  await run("UPDATE users SET password_hash = ? WHERE id = ?", await bcrypt.hash(p.data, 12), u.id);
  return ok("Password updated.");
}

export async function deleteAccount(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireUser();
  const row = (await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", u.id))!;
  if (!(await bcrypt.compare(String(fd.get("password") || ""), row.password_hash))) return fail("Password is incorrect.");
  const docs = await all<{ document_path: string | null }>("SELECT document_path FROM student_verifications WHERE user_id = ?", u.id);
  await destroySession();
  await run("DELETE FROM users WHERE id = ?", u.id);
  await removeUpload(u.avatar_path);
  for (const d of docs) await removeUpload(d.document_path); // user row cascades to profile, messages, connections, etc.
  redirect("/?deleted=1");
}
