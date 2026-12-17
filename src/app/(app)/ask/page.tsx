import Link from "next/link";
import { Search, MessageCircleQuestion, MessageSquare } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import { Badge, Card, EmptyState, Input, LinkButton, PageHeader, DemoBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

export const metadata = { title: "Ask a Senior" };
type Q = { id: number; title: string; body: string; category: string; created_at: string; full_name: string; academic_year: number; answers: number; is_demo: number };

export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; mine?: string }> }) {
  const u = await requireVerified();
  const sp = await searchParams;
  const where = ["q.status = 'visible'", `q.author_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)`];
  const params: (string | number)[] = [u.id];
  if (sp.q) { where.push("(q.title ILIKE ? OR q.body ILIKE ?)"); params.push(`%${sp.q}%`, `%${sp.q}%`); }
  if (sp.cat && sp.cat in CATEGORIES) { where.push("q.category = ?"); params.push(sp.cat); }
  if (sp.mine) { where.push("q.author_id = ?"); params.push(u.id); }
  const qs = await all<Q>(`SELECT q.id, q.title, q.body, q.category, q.created_at, q.is_demo, p.full_name, p.academic_year,
      (SELECT count(*) FROM answers a WHERE a.question_id = q.id AND a.status = 'visible') answers
    FROM questions q JOIN profiles p ON p.user_id = q.author_id WHERE ${where.join(" AND ")} ORDER BY q.created_at DESC LIMIT 100`, ...params);
  const chip = (key: string | undefined, label: string) => (
    <Link key={label} href={key ? `/ask?cat=${key}` : "/ask"} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm",
      (sp.cat ?? "") === (key ?? "") && !sp.mine ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300")}>{label}</Link>
  );
  return (
    <>
      <PageHeader title="Ask a Senior" subtitle="Real questions, answered by students who've been there." action={<LinkButton href="/ask/new">Ask a question</LinkButton>} />
      <form className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
        <Input name="q" defaultValue={sp.q} placeholder="Search questions…" className="pl-9" />
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
      </form>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {chip(undefined, "All")}
        {Object.entries(CATEGORIES).map(([k, v]) => chip(k, v))}
        <Link href="/ask?mine=1" className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm", sp.mine ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 bg-surface text-zinc-600")}>My questions</Link>
      </div>
      {qs.length === 0 ? (
        <EmptyState icon={<MessageCircleQuestion className="size-6" />} title="No questions here yet" text="Be the first to ask — seniors are happy to help." action={<LinkButton href="/ask/new" size="sm">Ask a question</LinkButton>} />
      ) : (
        <div className="space-y-3">
          {qs.map((q) => (
            <Link key={q.id} href={`/ask/${q.id}`} className="block">
              <Card className="p-5 transition hover:border-brand-200 hover:shadow-md">
                <div className="flex flex-wrap items-center gap-2"><Badge>{CATEGORIES[q.category]}</Badge>{!!q.is_demo && <DemoBadge />}</div>
                <h3 className="mt-2 font-semibold text-zinc-900">{q.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{q.body}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                  <span>{q.full_name} · {timeAgo(q.created_at)}</span>
                  <span className="ml-auto inline-flex items-center gap-1"><MessageSquare className="size-3.5" />{q.answers} {q.answers === 1 ? "answer" : "answers"}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
