"use server";
import { revalidatePath } from "next/cache";
import { get, run, intId } from "@/lib/db";
import { requireVerified } from "@/lib/auth";
import { isBlockedEither } from "@/lib/social";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export async function requestMentorship(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const mentor = String(fd.get("mentor_id"));
  const goal = String(fd.get("goal") || "").trim();
  if (goal.length < 10 || goal.length > 600) return fail("Describe your goal in 10–600 characters.");
  if (mentor === u.id) return fail("You can't mentor yourself.");
  const m = await get<{ max_mentees: number }>("SELECT max_mentees FROM mentorship_profiles m JOIN users u ON u.id = m.user_id WHERE m.user_id = ? AND m.is_active = 1 AND u.status = 'active'", mentor);
  if (!m || await isBlockedEither(u.id, mentor)) return fail("This mentor isn't available.");
  const active = (await get<{ c: number }>("SELECT count(*) c FROM mentorship_requests WHERE mentor_id = ? AND status = 'accepted'", mentor))!.c;
  if (active >= m.max_mentees) return fail("This mentor is at full capacity right now.");
  if (await get("SELECT 1 FROM mentorship_requests WHERE mentee_id = ? AND mentor_id = ? AND status IN ('pending','accepted')", u.id, mentor)) return fail("You already have an open request with this mentor.");
  if (!(await rateLimit(`mreq:${u.id}`, 10, 86400_000))) return fail("Request limit reached for today.");
  await run("INSERT INTO mentorship_requests (mentee_id, mentor_id, goal) VALUES (?,?,?)", u.id, mentor, goal);
  await notify(mentor, "mentorship_request", `${u.full_name} requested mentorship`, goal.slice(0, 80), "/mentors?tab=mine");
  revalidatePath("/mentors");
  return ok("Mentorship request sent!");
}

export async function updateMentorship(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const id = intId(fd.get("id"));
  const op = String(fd.get("op"));
  const r = await get<{ mentee_id: string; mentor_id: string; status: string }>("SELECT mentee_id, mentor_id, status FROM mentorship_requests WHERE id = ?", id);
  if (!r) return fail("Not found.");
  const isMentor = r.mentor_id === u.id, isMentee = r.mentee_id === u.id;
  let next: string | null = null;
  if ((op === "accept" || op === "decline") && isMentor && r.status === "pending") next = op === "accept" ? "accepted" : "declined";
  else if (op === "withdraw" && isMentee && r.status === "pending") next = "withdrawn";
  else if (op === "end" && (isMentor || isMentee) && r.status === "accepted") next = "ended";
  if (!next) return fail("That action isn't allowed.");
  await run("UPDATE mentorship_requests SET status = ?, responded_at = now() WHERE id = ?", next, id);
  if (next === "accepted") await notify(r.mentee_id, "mentorship_accepted", `${u.full_name} accepted your mentorship request`, "Connect with them to start chatting.", `/profile/${u.id}`);
  if (next === "declined") await notify(r.mentee_id, "mentorship_declined", `${u.full_name} can't take on mentees right now`, "", "/mentors");
  if (next === "ended") await notify(isMentor ? r.mentee_id : r.mentor_id, "mentorship_ended", `${u.full_name} ended the mentorship`, "", "/mentors?tab=mine");
  revalidatePath("/mentors");
  return ok({ accepted: "Mentorship accepted.", declined: "Request declined.", withdrawn: "Request withdrawn.", ended: "Mentorship ended." }[next]);
}
