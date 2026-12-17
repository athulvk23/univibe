"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { get, run, intId } from "@/lib/db";
import { requireVerified } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { CATEGORIES } from "@/lib/constants";

const qSchema = z.object({
  title: z.string().trim().min(10, "Title should be at least 10 characters").max(150),
  body: z.string().trim().min(10, "Add a bit more detail").max(4000),
  category: z.string().refine((c) => c in CATEGORIES, "Choose a category"),
});

export async function createQuestion(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const p = qSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  if (!(await rateLimit(`q:${u.id}`, 10, 3600_000))) return fail("You're posting too fast.");
  const r = await run("INSERT INTO questions (author_id, category, title, body) VALUES (?,?,?,?) RETURNING id", u.id, p.data.category, p.data.title, p.data.body);
  redirect(`/ask/${r.rows[0].id}`);
}

export async function updateQuestion(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const id = intId(fd.get("id"));
  const p = qSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const r = await run("UPDATE questions SET title=?, body=?, category=?, updated_at=now() WHERE id=? AND author_id=?", p.data.title, p.data.body, p.data.category, id, u.id);
  if (!r.changes) return fail("You can only edit your own questions.");
  redirect(`/ask/${id}`);
}

export async function deleteQuestion(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const r = await run("DELETE FROM questions WHERE id = ? AND author_id = ?", intId(fd.get("id")), u.id);
  if (!r.changes) return fail("You can only delete your own questions.");
  redirect("/ask");
}

export async function postAnswer(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const qid = intId(fd.get("question_id"));
  const body = String(fd.get("body") || "").trim();
  if (body.length < 5 || body.length > 4000) return fail("Answers must be 5–4000 characters.");
  if (!(await rateLimit(`a:${u.id}`, 30, 3600_000))) return fail("You're posting too fast.");
  const q = await get<{ author_id: string; title: string }>("SELECT author_id, title FROM questions WHERE id = ? AND status = 'visible'", qid);
  if (!q) return fail("Question not found.");
  await run("INSERT INTO answers (question_id, author_id, body) VALUES (?,?,?)", qid, u.id, body);
  if (q.author_id !== u.id) await notify(q.author_id, "question_reply", `${u.full_name} answered your question`, q.title, `/ask/${qid}`);
  revalidatePath(`/ask/${qid}`);
  return ok("Answer posted.");
}

export async function deleteAnswer(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const r = await run("DELETE FROM answers WHERE id = ? AND author_id = ?", intId(fd.get("id")), u.id);
  revalidatePath("/ask", "layout");
  return r.changes ? ok("Answer deleted.") : fail("Not allowed.");
}

export async function postComment(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const aid = intId(fd.get("answer_id"));
  const body = String(fd.get("body") || "").trim();
  if (body.length < 2 || body.length > 1000) return fail("Comments must be 2–1000 characters.");
  if (!(await rateLimit(`c:${u.id}`, 60, 3600_000))) return fail("You're posting too fast.");
  const a = await get<{ author_id: string; question_id: number }>("SELECT author_id, question_id FROM answers WHERE id = ? AND status = 'visible'", aid);
  if (!a) return fail("Answer not found.");
  await run("INSERT INTO comments (answer_id, author_id, body) VALUES (?,?,?)", aid, u.id, body);
  if (a.author_id !== u.id) await notify(a.author_id, "question_reply", `${u.full_name} commented on your answer`, body.slice(0, 80), `/ask/${a.question_id}`);
  revalidatePath(`/ask/${a.question_id}`);
  return ok("Comment added.");
}

export async function toggleHelpful(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const u = await requireVerified();
  const aid = intId(fd.get("answer_id"));
  const a = await get<{ author_id: string; question_id: number }>("SELECT author_id, question_id FROM answers WHERE id = ?", aid);
  if (!a) return fail("Answer not found.");
  if (a.author_id === u.id) return fail("You can't mark your own answer helpful.");
  const had = await get("SELECT 1 FROM helpful_votes WHERE answer_id = ? AND user_id = ?", aid, u.id);
  if (had) await run("DELETE FROM helpful_votes WHERE answer_id = ? AND user_id = ?", aid, u.id);
  else await run("INSERT INTO helpful_votes (answer_id, user_id) VALUES (?,?)", aid, u.id);
  revalidatePath(`/ask/${a.question_id}`);
  return ok();
}
