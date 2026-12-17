"use server";
import { revalidatePath } from "next/cache";
import { all, get, run, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { GUIDANCE_SECTIONS } from "@/lib/constants";

function audit(admin: string, action: string, target: string, details = "") {
  run("INSERT INTO admin_audit_logs (admin_id, action, target, details) VALUES (?,?,?,?)", admin, action, target, details);
}
const done = (msg: string) => { revalidatePath("/admin", "layout"); return ok(msg); };

export async function reviewVerification(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const id = Number(fd.get("id"));
  const approve = fd.get("decision") === "approve";
  const note = String(fd.get("note") || "").trim().slice(0, 300);
  const v = get<{ user_id: string }>("SELECT user_id FROM student_verifications WHERE id = ? AND status = 'pending'", id);
  if (!v) return fail("Request not found or already reviewed.");
  if (!approve && !note) return fail("Add a short reason when rejecting.");
  tx(() => {
    run("UPDATE student_verifications SET status = ?, reviewer_id = ?, review_note = ?, reviewed_at = datetime('now') WHERE id = ?", approve ? "approved" : "rejected", a.id, note || null, id);
    run("UPDATE profiles SET verification_status = ? WHERE user_id = ?", approve ? "verified" : "rejected", v.user_id);
    notify(v.user_id, "verification", approve ? "You're verified!" : "Verification needs another look", approve ? "Your student ID was approved. Welcome to UniVibe." : note, approve ? "/home" : "/verify");
    audit(a.id, approve ? "approve_verification" : "reject_verification", `user:${v.user_id}`, note);
  });
  return done(approve ? "Approved." : "Rejected.");
}

export async function setUserStatus(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const id = String(fd.get("user_id"));
  const status = String(fd.get("status"));
  if (!["active", "suspended", "removed"].includes(status)) return fail("Invalid status.");
  if (id === a.id) return fail("You can't change your own status.");
  if (get("SELECT 1 FROM users WHERE id = ? AND role = 'admin'", id)) return fail("Admins can't be suspended here.");
  tx(() => {
    run("UPDATE users SET status = ? WHERE id = ?", status, id);
    if (status !== "active") run("DELETE FROM sessions WHERE user_id = ?", id);
    if (status === "removed") run("UPDATE profiles SET show_in_discover = 0 WHERE user_id = ?", id);
    audit(a.id, `user_${status}`, `user:${id}`);
  });
  return done(`User ${status === "active" ? "reactivated" : status}.`);
}

export async function resolveReport(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const id = Number(fd.get("id"));
  const status = fd.get("status") === "dismissed" ? "dismissed" : "resolved";
  run("UPDATE reports SET status = ?, resolved_by = ? WHERE id = ?", status, a.id, id);
  audit(a.id, `report_${status}`, `report:${id}`);
  return done(`Report ${status}.`);
}

export async function moderateContent(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const type = fd.get("type") === "answer" ? "answers" : "questions";
  const id = Number(fd.get("id"));
  const status = fd.get("status") === "hidden" ? "hidden" : "visible";
  run(`UPDATE ${type} SET status = ? WHERE id = ?`, status, id);
  audit(a.id, `${status === "hidden" ? "hide" : "restore"}_${type.slice(0, -1)}`, `${type}:${id}`);
  return done(status === "hidden" ? "Hidden from students." : "Restored.");
}

export async function postAnnouncement(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const title = String(fd.get("title") || "").trim(), body = String(fd.get("body") || "").trim();
  if (title.length < 3 || body.length < 5) return fail("Add a title and message.");
  tx(() => {
    run("INSERT INTO announcements (title, body, created_by) VALUES (?,?,?)", title, body, a.id);
    for (const u of all<{ id: string }>("SELECT id FROM users WHERE status = 'active' AND id <> ?", a.id)) notify(u.id, "announcement", title, body.slice(0, 120), "/home");
    audit(a.id, "announcement", title);
  });
  return done("Announcement sent to all students.");
}

export async function createEvent(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const f = Object.fromEntries(fd) as Record<string, string>;
  if (!f.title || !f.location || !f.starts_at || !f.organizer) return fail("Fill in all event fields.");
  run("INSERT INTO events (title, description, location, starts_at, organizer) VALUES (?,?,?,?,?)",
    f.title.slice(0, 120), (f.description || "").slice(0, 1000), f.location.slice(0, 120), new Date(f.starts_at).toISOString().replace("T", " ").slice(0, 19), f.organizer.slice(0, 80));
  audit(a.id, "create_event", f.title);
  return done("Event added.");
}

export async function createOfficialResource(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  const f = Object.fromEntries(fd) as Record<string, string>;
  if (!(f.section in GUIDANCE_SECTIONS) || !f.title || !f.body) return fail("Fill in section, title and content.");
  if (!/^https:\/\/\S+$/.test(f.url || "")) return fail("Official entries must cite an https:// source link.");
  run("INSERT INTO resources (section, title, body, url, source_type, author_id) VALUES (?,?,?,?, 'official', NULL)", f.section, f.title.slice(0, 120), f.body.slice(0, 3000), f.url);
  audit(a.id, "create_official_resource", f.title);
  return done("Official resource published.");
}

export async function deleteResource(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const a = await requireAdmin();
  run("DELETE FROM resources WHERE id = ?", Number(fd.get("id")));
  audit(a.id, "delete_resource", `resource:${fd.get("id")}`);
  return done("Resource deleted.");
}
