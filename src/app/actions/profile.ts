"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { get, run } from "@/lib/db";
import { requireUser, requireVerified } from "@/lib/auth";
import { saveUpload, removeUpload } from "@/lib/uploads";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { DEPARTMENTS, DEGREES, INTERESTS } from "@/lib/constants";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  full_name: z.string().trim().min(2).max(80),
  department: z.enum(DEPARTMENTS),
  degree: z.enum(DEGREES),
  academic_year: z.coerce.number().int().min(1).max(6),
  bio: z.string().trim().max(280),
  interests: z.array(z.enum(INTERESTS)).min(1, "Pick at least one interest").max(10),
  skills: z.string().max(300),
  visibility: z.enum(["verified", "connections"]),
  show_in_discover: z.enum(["0", "1"]),
});

export async function updateProfile(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireUser();
  const p = schema.safeParse({ ...Object.fromEntries(fd), interests: fd.getAll("interests"), show_in_discover: fd.get("show_in_discover") ? "1" : "0" });
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const skills = d.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12).map((s) => s.slice(0, 30));
  await run(`UPDATE profiles SET full_name=?, department=?, degree=?, academic_year=?, bio=?, interests=?, skills=?, visibility=?, show_in_discover=?, updated_at=now()
       WHERE user_id=?`, d.full_name, d.department, d.degree, d.academic_year, d.bio, JSON.stringify(d.interests), JSON.stringify(skills), d.visibility, Number(d.show_in_discover), u.id);
  revalidatePath("/", "layout");
  return ok("Profile saved.");
}

export async function uploadAvatar(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireUser();
  if (!(await rateLimit(`avatar:${u.id}`, 10, 3600_000))) return fail("Too many uploads. Try later.");
  const r = await saveUpload(fd.get("avatar") as File, "avatars", false);
  if (typeof r !== "string") return fail(r.error);
  await removeUpload(u.avatar_path);
  await run("UPDATE profiles SET avatar_path = ? WHERE user_id = ?", r, u.id);
  revalidatePath("/", "layout");
  return ok("Photo updated.");
}

export async function removeAvatar(): Promise<ActionResult> {
  const u = await requireUser();
  await removeUpload(u.avatar_path);
  await run("UPDATE profiles SET avatar_path = NULL WHERE user_id = ?", u.id);
  revalidatePath("/", "layout");
  return ok("Photo removed.");
}

const mentorSchema = z.object({
  headline: z.string().trim().min(5, "Add a short headline").max(100),
  areas: z.string().trim().min(2, "List at least one area").max(300),
  availability: z.string().trim().max(120),
  max_mentees: z.coerce.number().int().min(1).max(20),
  is_active: z.enum(["0", "1"]),
});
export async function saveMentorProfile(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  if (u.academic_year < 2 && u.role !== "admin") return fail("Mentors must be in 2nd year or above.");
  const p = mentorSchema.safeParse({ ...Object.fromEntries(fd), is_active: fd.get("is_active") ? "1" : "0" });
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const areas = JSON.stringify(d.areas.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8));
  await run(`INSERT INTO mentorship_profiles (user_id, headline, areas, availability, max_mentees, is_active) VALUES (?,?,?,?,?,?)
       ON CONFLICT(user_id) DO UPDATE SET headline=excluded.headline, areas=excluded.areas, availability=excluded.availability,
       max_mentees=excluded.max_mentees, is_active=excluded.is_active`, u.id, d.headline, areas, d.availability, d.max_mentees, Number(d.is_active));
  revalidatePath("/mentors");
  return ok("Mentor profile saved.");
}

export async function submitIdVerification(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireUser();
  if (u.verification_status === "verified") return ok("You're already verified.");
  if (await get("SELECT 1 FROM student_verifications WHERE user_id = ? AND status = 'pending'", u.id)) return fail("You already have a pending request.");
  if (!(await rateLimit(`idv:${u.id}`, 5, 86400_000))) return fail("Too many attempts today.");
  const r = await saveUpload(fd.get("document") as File, "ids", true);
  if (typeof r !== "string") return fail(r.error);
  await run("INSERT INTO student_verifications (user_id, method, document_path) VALUES (?, 'id_card', ?)", u.id, r);
  await run("UPDATE profiles SET verification_status = 'pending' WHERE user_id = ?", u.id);
  revalidatePath("/verify");
  return ok("Submitted! An admin will review your ID shortly.");
}
