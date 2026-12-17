import Link from "next/link";
import { notFound } from "next/navigation";
import { ThumbsUp, Pencil, Trash2 } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all, get, intId } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { timeAgo, yearLabel, cn } from "@/lib/utils";
import { postAnswer, postComment, toggleHelpful, deleteQuestion, deleteAnswer } from "@/app/actions/qa";
import { ActionForm, Submit } from "@/components/action-form";
import { ReportButton } from "@/components/report-button";
import { Avatar, Badge, Card, Textarea, Input, DemoBadge } from "@/components/ui";

type A = { id: number; body: string; created_at: string; author_id: string; full_name: string; academic_year: number; avatar_path: string | null; helpful: number; voted: number };
type C = { id: number; answer_id: number; body: string; created_at: string; full_name: string };

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireVerified();
  const id = intId((await params).id);
  const q = await get<{ id: number; title: string; body: string; category: string; created_at: string; updated_at: string; author_id: string; full_name: string; academic_year: number; avatar_path: string | null; is_demo: number }>(
    `SELECT q.*, p.full_name, p.academic_year, p.avatar_path FROM questions q JOIN profiles p ON p.user_id = q.author_id WHERE q.id = ? AND (q.status = 'visible' OR q.author_id = ?)`, id, u.id);
  if (!q) notFound();
  const answers = await all<A>(`SELECT a.id, a.body, a.created_at, a.author_id, p.full_name, p.academic_year, p.avatar_path,
      (SELECT count(*) FROM helpful_votes h WHERE h.answer_id = a.id) helpful,
      EXISTS (SELECT 1 FROM helpful_votes h WHERE h.answer_id = a.id AND h.user_id = ?) voted
    FROM answers a JOIN profiles p ON p.user_id = a.author_id
    WHERE a.question_id = ? AND a.status = 'visible' AND a.author_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)
    ORDER BY helpful DESC, a.created_at`, u.id, id, u.id);
  const comments = await all<C>(`SELECT c.id, c.answer_id, c.body, c.created_at, p.full_name FROM comments c JOIN profiles p ON p.user_id = c.author_id
    JOIN answers a ON a.id = c.answer_id WHERE a.question_id = ? ORDER BY c.id`, id);
  const mine = q.author_id === u.id;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/ask" className="text-sm text-zinc-500 hover:text-zinc-800">← All questions</Link>
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-2"><Badge>{CATEGORIES[q.category]}</Badge>{!!q.is_demo && <DemoBadge />}</div>
        <h1 className="mt-3 text-xl font-semibold">{q.title}</h1>
        <p className="mt-3 whitespace-pre-wrap text-zinc-700">{q.body}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-zinc-500">
          <Avatar name={q.full_name} userId={q.author_id} hasPhoto={!!q.avatar_path} size={28} />
          <span>{q.full_name} · {yearLabel(q.academic_year)} · {timeAgo(q.created_at)}{q.updated_at !== q.created_at && " · edited"}</span>
          <span className="ml-auto flex items-center gap-3">
            {mine ? (
              <>
                <Link href={`/ask/${id}/edit`} className="inline-flex items-center gap-1 text-xs hover:text-zinc-900"><Pencil className="size-3.5" />Edit</Link>
                <ActionForm action={deleteQuestion} confirm="This deletes the question and all its answers." confirmLabel="Delete"><input type="hidden" name="id" value={id} />
                  <button className="inline-flex items-center gap-1 text-xs hover:text-red-600"><Trash2 className="size-3.5" />Delete</button></ActionForm>
              </>
            ) : <ReportButton type="question" id={id} />}
          </span>
        </div>
      </Card>

      <h2 className="px-1 pt-2 font-semibold">{answers.length} {answers.length === 1 ? "answer" : "answers"}</h2>
      {answers.map((a) => (
        <Card key={a.id} className="p-5">
          <div className="flex items-center gap-2 text-sm">
            <Avatar name={a.full_name} userId={a.author_id} hasPhoto={!!a.avatar_path} size={32} />
            <span className="font-medium">{a.full_name}</span><span className="text-zinc-500">· {yearLabel(a.academic_year)} · {timeAgo(a.created_at)}</span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-zinc-700">{a.body}</p>
          <div className="mt-3 flex items-center gap-4">
            <ActionForm action={toggleHelpful}><input type="hidden" name="answer_id" value={a.id} />
              <button disabled={a.author_id === u.id} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition disabled:opacity-50",
                a.voted ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
                <ThumbsUp className="size-3.5" />Helpful{a.helpful ? ` · ${a.helpful}` : ""}</button>
            </ActionForm>
            {a.author_id === u.id
              ? <ActionForm action={deleteAnswer} confirm="Your answer will be deleted." confirmLabel="Delete"><input type="hidden" name="id" value={a.id} /><button className="text-xs text-zinc-500 hover:text-red-600">Delete</button></ActionForm>
              : <ReportButton type="answer" id={a.id} />}
          </div>
          <div className="mt-3 space-y-2 border-l-2 border-zinc-100 pl-4">
            {comments.filter((c) => c.answer_id === a.id).map((c) => (
              <p key={c.id} className="text-sm text-zinc-600"><span className="font-medium text-zinc-800">{c.full_name}</span> {c.body} <span className="text-xs text-zinc-400">· {timeAgo(c.created_at)}</span></p>
            ))}
            <ActionForm action={postComment} resetOnSuccess className="flex gap-2">
              <input type="hidden" name="answer_id" value={a.id} />
              <Input name="body" placeholder="Add a comment…" maxLength={1000} required className="py-1.5" />
              <Submit size="sm" variant="secondary">Reply</Submit>
            </ActionForm>
          </div>
        </Card>
      ))}
      <Card className="p-5">
        <h3 className="font-medium">Your answer</h3>
        <ActionForm action={postAnswer} resetOnSuccess className="mt-3 space-y-3">
          <input type="hidden" name="question_id" value={id} />
          <Textarea name="body" rows={5} maxLength={4000} placeholder="Share what worked for you. Label opinions as opinions." required />
          <div className="flex justify-end"><Submit>Post answer</Submit></div>
        </ActionForm>
      </Card>
    </div>
  );
}
