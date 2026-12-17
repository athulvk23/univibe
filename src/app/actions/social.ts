"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { get, run, tx } from "@/lib/db";
import { requireVerified } from "@/lib/auth";
import { pair, isConnected, isBlockedEither } from "@/lib/social";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { REPORT_REASONS } from "@/lib/constants";

function targetOk(me: string, target: string) {
  return target !== me && !!get("SELECT 1 FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ? AND u.status = 'active' AND p.verification_status = 'verified'", target)
    && !isBlockedEither(me, target);
}
function makeConnection(a: string, b: string) {
  const [x, y] = pair(a, b);
  run("INSERT OR IGNORE INTO connections (user_a, user_b) VALUES (?,?)", x, y);
  run("INSERT OR IGNORE INTO conversations (user_a, user_b) VALUES (?,?)", x, y);
}
const nameOf = (id: string) => get<{ full_name: string }>("SELECT full_name FROM profiles WHERE user_id = ?", id)?.full_name ?? "Someone";

/** Core connect logic. If they already asked you, it becomes a mutual connection immediately. */
function connect(me: string, target: string): ActionResult {
  if (!targetOk(me, target)) return fail("This student isn't available.");
  if (isConnected(me, target)) return ok("You're already connected.", { mutual: true });
  const theirs = get<{ id: number }>("SELECT id FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", target, me);
  if (theirs) {
    tx(() => {
      run("UPDATE connection_requests SET status = 'accepted', responded_at = datetime('now') WHERE id = ?", theirs.id);
      makeConnection(me, target);
      notify(target, "connection_accepted", `You and ${nameOf(me)} are now connected`, "Say hi!", `/profile/${me}`);
    });
    return ok("It's mutual — you're connected!", { mutual: true });
  }
  if (get("SELECT 1 FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", me, target)) return ok("Request already sent.");
  if (!rateLimit(`connect:${me}`, 60, 3600_000)) return fail("You're sending requests too fast. Take a break!");
  run("INSERT INTO connection_requests (sender_id, receiver_id) VALUES (?,?)", me, target);
  notify(target, "connection_request", `${nameOf(me)} wants to connect`, "", "/connections");
  return ok("Connection request sent.");
}

export async function swipe(targetId: string, decision: "connect" | "pass"): Promise<ActionResult> {
  const u = await requireVerified();
  if (decision === "pass") {
    if (targetId !== u.id) run("INSERT OR IGNORE INTO swipe_passes (user_id, target_id) VALUES (?,?)", u.id, targetId);
    return ok();
  }
  const r = connect(u.id, targetId);
  revalidatePath("/connections");
  return r;
}

export async function sendRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const r = connect(u.id, String(fd.get("target")));
  revalidatePath("/", "layout");
  return r;
}

export async function respondRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const id = Number(fd.get("id"));
  const accept = fd.get("decision") === "accept";
  const req = get<{ sender_id: string }>("SELECT sender_id FROM connection_requests WHERE id = ? AND receiver_id = ? AND status = 'pending'", id, u.id);
  if (!req) return fail("Request not found.");
  if (accept && isBlockedEither(u.id, req.sender_id)) return fail("This student isn't available.");
  tx(() => {
    run("UPDATE connection_requests SET status = ?, responded_at = datetime('now') WHERE id = ?", accept ? "accepted" : "declined", id);
    if (accept) {
      makeConnection(u.id, req.sender_id);
      notify(req.sender_id, "connection_accepted", `${u.full_name} accepted your request`, "You can message each other now.", `/profile/${u.id}`);
    }
  });
  revalidatePath("/", "layout");
  return ok(accept ? "Connected! You can now message each other." : "Request declined.");
}

export async function withdrawRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  run("UPDATE connection_requests SET status = 'withdrawn', responded_at = datetime('now') WHERE id = ? AND sender_id = ? AND status = 'pending'", Number(fd.get("id")), u.id);
  revalidatePath("/", "layout");
  return ok("Request withdrawn.");
}

export async function removeConnection(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const [x, y] = pair(u.id, String(fd.get("target")));
  run("DELETE FROM connections WHERE user_a = ? AND user_b = ?", x, y);
  revalidatePath("/", "layout");
  return ok("Connection removed.");
}

export async function blockUser(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const t = String(fd.get("target"));
  if (t === u.id) return fail("You can't block yourself.");
  const [x, y] = pair(u.id, t);
  tx(() => {
    run("INSERT OR IGNORE INTO blocked_users (blocker_id, blocked_id) VALUES (?,?)", u.id, t);
    run("DELETE FROM connections WHERE user_a = ? AND user_b = ?", x, y);
    run(`UPDATE connection_requests SET status = 'withdrawn' WHERE status = 'pending' AND ((sender_id = ?1 AND receiver_id = ?2) OR (sender_id = ?2 AND receiver_id = ?1))`, u.id, t);
    run(`UPDATE mentorship_requests SET status = 'ended' WHERE status IN ('pending','accepted') AND ((mentee_id = ?1 AND mentor_id = ?2) OR (mentee_id = ?2 AND mentor_id = ?1))`, u.id, t);
  });
  revalidatePath("/", "layout");
  if (fd.get("redirect")) redirect("/connections?tab=blocked");
  return ok("User blocked. They can no longer find or message you.");
}

export async function unblockUser(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  run("DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?", u.id, String(fd.get("target")));
  revalidatePath("/connections");
  return ok("Unblocked.");
}

export async function report(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const type = String(fd.get("target_type"));
  const reason = String(fd.get("reason"));
  if (!["user", "message", "question", "answer"].includes(type) || !REPORT_REASONS.includes(reason)) return fail("Choose a reason.");
  if (!rateLimit(`report:${u.id}`, 20, 86400_000)) return fail("Report limit reached for today.");
  run("INSERT INTO reports (reporter_id, target_type, target_id, reason, details) VALUES (?,?,?,?,?)",
    u.id, type, String(fd.get("target_id")).slice(0, 64), reason, String(fd.get("details") || "").slice(0, 1000));
  return ok("Thanks — our moderators will review this.");
}
