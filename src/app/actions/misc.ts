"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/db";
import { requireUser, requireVerified } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { GUIDANCE_SECTIONS } from "@/lib/constants";
import { rateLimit } from "@/lib/rate-limit";

export async function markAllRead(): Promise<ActionResult> {
  const u = await requireUser();
  await run("UPDATE notifications SET read_at = now() WHERE user_id = ? AND read_at IS NULL", u.id);
  revalidatePath("/", "layout");
  return ok("All caught up.");
}

export async function shareTip(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const section = String(fd.get("section"));
  const title = String(fd.get("title") || "").trim();
  const body = String(fd.get("body") || "").trim();
  const url = String(fd.get("url") || "").trim();
  if (!(section in GUIDANCE_SECTIONS)) return fail("Choose a section.");
  if (title.length < 5 || title.length > 120 || body.length < 20 || body.length > 3000) return fail("Add a title (5–120) and tip (20–3000 characters).");
  if (url && !/^https:\/\/[^\s]+$/i.test(url)) return fail("Links must start with https://");
  if (!(await rateLimit(`tip:${u.id}`, 5, 86400_000))) return fail("Tip limit reached for today.");
  // Student contributions are always labelled "student"; only admins create "official" entries.
  await run("INSERT INTO resources (section, title, body, url, source_type, author_id) VALUES (?,?,?,?, 'student', ?)", section, title, body, url || null, u.id);
  revalidatePath("/guidance");
  return ok("Thanks for sharing!");
}
