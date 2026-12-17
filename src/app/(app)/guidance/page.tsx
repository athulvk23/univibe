import Link from "next/link";
import { BookOpen, BadgeCheck, Users, ExternalLink } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all } from "@/lib/db";
import { GUIDANCE_SECTIONS } from "@/lib/constants";
import { timeAgo, cn } from "@/lib/utils";
import { shareTip } from "@/app/actions/misc";
import { ActionForm, Submit } from "@/components/action-form";
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea, DemoBadge } from "@/components/ui";

export const metadata = { title: "Guidance Hub" };
type R = { id: number; section: string; title: string; body: string; url: string | null; source_type: string; created_at: string; full_name: string | null; is_demo: number };

export default async function GuidancePage({ searchParams }: { searchParams: Promise<{ s?: string; share?: string }> }) {
  await requireVerified();
  const sp = await searchParams;
  const section = sp.s && sp.s in GUIDANCE_SECTIONS ? sp.s : undefined;
  const items = await all<R>(`SELECT r.*, p.full_name FROM resources r LEFT JOIN profiles p ON p.user_id = r.author_id
    ${section ? "WHERE r.section = ?" : ""} ORDER BY r.source_type = 'official' DESC, r.created_at DESC LIMIT 100`, ...(section ? [section] : []));
  return (
    <>
      <PageHeader title="Guidance Hub" subtitle="Official information and student advice — always clearly labelled." action={<Link href="/guidance?share=1" className="text-sm font-medium text-brand-700 hover:underline">+ Share a tip</Link>} />
      <div className="mb-4 flex flex-wrap gap-3 rounded-2xl border border-zinc-200 bg-surface p-4 text-sm text-zinc-600">
        <span className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-emerald-600" /><b className="font-medium text-zinc-800">Official</b> — sourced from published SRMIST material, with a link.</span>
        <span className="flex items-center gap-1.5"><Users className="size-4 text-brand-600" /><b className="font-medium text-zinc-800">Student advice</b> — personal experience, not official policy. Always confirm with your department.</span>
      </div>
      {sp.share && (
        <Card className="mb-5 p-5">
          <p className="font-medium">Share a tip with juniors</p>
          <ActionForm action={shareTip} resetOnSuccess className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Section"><Select name="section" options={GUIDANCE_SECTIONS} placeholder="Choose" required /></Field>
            <Field label="Title"><Input name="title" maxLength={120} required /></Field>
            <div className="sm:col-span-2"><Field label="Your tip"><Textarea name="body" rows={4} maxLength={3000} required /></Field></div>
            <Field label="Link (optional)"><Input name="url" type="url" placeholder="https://" /></Field>
            <div className="flex items-end justify-end"><Submit size="sm">Publish as student advice</Submit></div>
          </ActionForm>
        </Card>
      )}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        <Link href="/guidance" className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm", !section ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 bg-surface text-zinc-600")}>All</Link>
        {Object.entries(GUIDANCE_SECTIONS).map(([k, v]) => (
          <Link key={k} href={`/guidance?s=${k}`} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm", section === k ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 bg-surface text-zinc-600")}>{v}</Link>
        ))}
      </div>
      {items.length === 0 ? <EmptyState icon={<BookOpen className="size-6" />} title="Nothing here yet" text="Share what you've learned to help juniors in this area." /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((r) => (
            <Card key={r.id} className="flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                {r.source_type === "official" ? <Badge tone="green"><BadgeCheck className="size-3" />Official</Badge> : <Badge><Users className="size-3" />Student advice</Badge>}
                <Badge tone="zinc">{GUIDANCE_SECTIONS[r.section]}</Badge>{!!r.is_demo && <DemoBadge />}
              </div>
              <h3 className="mt-3 font-semibold">{r.title}</h3>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-zinc-600">{r.body}</p>
              <div className="mt-auto flex items-center justify-between pt-4 text-xs text-zinc-500">
                <span>{r.full_name ? `By ${r.full_name}` : "Uni-Verse team"} · {timeAgo(r.created_at)}</span>
                {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">Source<ExternalLink className="size-3" /></a>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
