"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { get, run, tx, intId } from "@/lib/db";
import { requireVerified } from "@/lib/auth";
import { pair, isConnected, isBlockedEither } from "@/lib/social";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { REPORT_REASONS } from "@/lib/constants";

async function targetOk(me: string, target: string) {
  return target !== me && !!await get("SELECT 1 FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ? AND u.status = 'active' AND p.verification_status = 'verified'", target)
    && !await isBlockedEither(me, target);
}
async function makeConnection(a: string, b: string) {
  const [x, y] = pair(a, b);
  await run("INSERT INTO connections (user_a, user_b) VALUES (?,?) ON CONFLICT DO NOTHING", x, y);
  await run("INSERT INTO conversations (user_a, user_b) VALUES (?,?) ON CONFLICT DO NOTHING", x, y);
}
const nameOf = async (id: string) => (await get<{ full_name: string }>("SELECT full_name FROM profiles WHERE user_id = ?", id))?.full_name ?? "Someone";

/** Core connect logic. If they already asked you, it becomes a mutual connection immediately. */
async function connect(me: string, target: string): Promise<ActionResult> {
  if (!await targetOk(me, target)) return fail("This student isn't available.");
  if (await isConnected(me, target)) return ok("You're already connected.", { mutual: true });
  const theirs = await get<{ id: number }>("SELECT id FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", target, me);
  if (theirs) {
    await tx(async () => {
      await run("UPDATE connection_requests SET status = 'accepted', responded_at = now() WHERE id = ?", theirs.id);
      await makeConnection(me, target);
      await notify(target, "connection_accepted", `You and ${await nameOf(me)} are now connected`, "Say hi!", `/profile/${me}`);
    });
    return ok("It's mutual — you're connected!", { mutual: true });
  }
  if (await get("SELECT 1 FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", me, target)) return ok("Request already sent.");
  if (!(await rateLimit(`connect:${me}`, 60, 3600_000))) return fail("You're sending requests too fast. Take a break!");
  await run("INSERT INTO connection_requests (sender_id, receiver_id) VALUES (?,?)", me, target);
  await notify(target, "connection_request", `${await nameOf(me)} wants to connect`, "", "/connections");
  return ok("Connection request sent.");
}

export async function swipe(targetId: string, decision: "connect" | "pass"): Promise<ActionResult> {
  const u = await requireVerified();
  if (decision === "pass") {
    if (targetId !== u.id) await run("INSERT INTO swipe_passes (user_id, target_id) VALUES (?,?) ON CONFLICT DO NOTHING", u.id, targetId);
    return ok();
  }
  const r = await connect(u.id, targetId);
  revalidatePath("/connections");
  return r;
}

export async function sendRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const r = await connect(u.id, String(fd.get("target")));
  revalidatePath("/", "layout");
  return r;
}

export async function respondRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const id = intId(fd.get("id"));
  const accept = fd.get("decision") === "accept";
  const req = await get<{ sender_id: string }>("SELECT sender_id FROM connection_requests WHERE id = ? AND receiver_id = ? AND status = 'pending'", id, u.id);
  if (!req) return fail("Request not found.");
  if (accept && await isBlockedEither(u.id, req.sender_id)) return fail("This student isn't available.");
  await tx(async () => {
    await run("UPDATE connection_requests SET status = ?, responded_at = now() WHERE id = ?", accept ? "accepted" : "declined", id);
    if (accept) {
      await makeConnection(u.id, req.sender_id);
      await notify(req.sender_id, "connection_accepted", `${u.full_name} accepted your request`, "You can message each other now.", `/profile/${u.id}`);
    }
  });
  revalidatePath("/", "layout");
  return ok(accept ? "Connected! You can now message each other." : "Request declined.");
}

export async function withdrawRequest(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  await run("UPDATE connection_requests SET status = 'withdrawn', responded_at = now() WHERE id = ? AND sender_id = ? AND status = 'pending'", intId(fd.get("id")), u.id);
  revalidatePath("/", "layout");
  return ok("Request withdrawn.");
}

export async function removeConnection(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const [x, y] = pair(u.id, String(fd.get("target")));
  await run("DELETE FROM connections WHERE user_a = ? AND user_b = ?", x, y);
  revalidatePath("/", "layout");
  return ok("Connection removed.");
}

export async function blockUser(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const t = String(fd.get("target"));
  if (t === u.id) return fail("You can't block yourself.");
  const [x, y] = pair(u.id, t);
  await tx(async () => {
    await run("INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (?,?) ON CONFLICT DO NOTHING", u.id, t);
    await run("DELETE FROM connections WHERE user_a = ? AND user_b = ?", x, y);
    await run(`UPDATE connection_requests SET status = 'withdrawn' WHERE status = 'pending' AND ((sender_id = ?1 AND receiver_id = ?2) OR (sender_id = ?2 AND receiver_id = ?1))`, u.id, t);
    await run(`UPDATE mentorship_requests SET status = 'ended' WHERE status IN ('pending','accepted') AND ((mentee_id = ?1 AND mentor_id = ?2) OR (mentee_id = ?2 AND mentor_id = ?1))`, u.id, t);
  });
  revalidatePath("/", "layout");
  if (fd.get("redirect")) redirect("/connections?tab=blocked");
  return ok("User blocked. They can no longer find or message you.");
}

export async function unblockUser(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  await run("DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?", u.id, String(fd.get("target")));
  revalidatePath("/connections");
  return ok("Unblocked.");
}

export async function report(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const type = String(fd.get("target_type"));
  const reason = String(fd.get("reason"));
  if (!["user", "message", "question", "answer"].includes(type) || !REPORT_REASONS.includes(reason)) return fail("Choose a reason.");
  if (!(await rateLimit(`report:${u.id}`, 20, 86400_000))) return fail("Report limit reached for today.");
  await run("INSERT INTO reports (reporter_id, target_type, target_id, reason, details) VALUES (?,?,?,?,?)",
    u.id, type, String(fd.get("target_id")).slice(0, 64), reason, String(fd.get("details") || "").slice(0, 1000));
  return ok("Thanks — our moderators will review this.");
}
