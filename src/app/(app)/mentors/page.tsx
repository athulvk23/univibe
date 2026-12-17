import Link from "next/link";
import { GraduationCap, Users } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { list, timeAgo, yearLabel } from "@/lib/utils";
import { requestMentorship, updateMentorship } from "@/app/actions/mentor";
import { saveMentorProfile } from "@/app/actions/profile";
import { ActionForm, Submit } from "@/components/action-form";
import { Avatar, Badge, Card, EmptyState, Field, Input, PageHeader, Tabs, Textarea, DemoBadge } from "@/components/ui";

export const metadata = { title: "Mentorship Hub" };
type M = { user_id: string; headline: string; areas: string; availability: string; max_mentees: number; full_name: string; department: string; academic_year: number; avatar_path: string | null; is_demo: number; active: number };
type R = { id: number; goal: string; status: string; created_at: string; other: string; full_name: string; avatar_path: string | null; department: string };

export default async function MentorsPage({ searchParams }: { searchParams: Promise<{ tab?: string; request?: string; area?: string }> }) {
  const u = await requireVerified();
  const sp = await searchParams;
  const tab = sp.tab ?? "find";
  const pendingForMe = (await get<{ c: number }>("SELECT count(*) c FROM mentorship_requests WHERE mentor_id = ? AND status = 'pending'", u.id))!.c;
  const tabs = [
    { key: "find", label: "Find a mentor", href: "/mentors" },
    { key: "mine", label: "My mentorships", href: "/mentors?tab=mine", count: pendingForMe },
    { key: "become", label: "Become a mentor", href: "/mentors?tab=become" },
  ];
  let body: React.ReactNode;

  if (tab === "mine") {
    const q = (col: string, other: string) => all<R>(`SELECT r.id, r.goal, r.status, r.created_at, r.${other} other, p.full_name, p.avatar_path, p.department
      FROM mentorship_requests r JOIN profiles p ON p.user_id = r.${other} WHERE r.${col} = ? AND r.status IN ('pending','accepted') ORDER BY r.status, r.id DESC`, u.id);
    const [asMentee, asMentor] = await Promise.all([q("mentee_id", "mentor_id"), q("mentor_id", "mentee_id")]);
    const row = (r: R, role: "mentor" | "mentee") => (
      <Card key={r.id} className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/profile/${r.other}`} className="flex flex-1 items-center gap-3">
            <Avatar name={r.full_name} userId={r.other} hasPhoto={!!r.avatar_path} size={40} />
            <div><p className="font-medium">{r.full_name}</p><p className="text-xs text-zinc-500">{r.department} · {timeAgo(r.created_at)}</p></div>
          </Link>
          <Badge tone={r.status === "accepted" ? "green" : "amber"}>{r.status === "accepted" ? "Active" : "Pending"}</Badge>
        </div>
        <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700"><span className="font-medium">Goal:</span> {r.goal}</p>
        <div className="mt-3 flex justify-end gap-2">
          {role === "mentor" && r.status === "pending" && (<>
            <ActionForm action={updateMentorship}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="decline" /><Submit variant="secondary" size="sm">Decline</Submit></ActionForm>
            <ActionForm action={updateMentorship}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="accept" /><Submit size="sm">Accept</Submit></ActionForm>
          </>)}
          {role === "mentee" && r.status === "pending" && <ActionForm action={updateMentorship}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="withdraw" /><Submit variant="secondary" size="sm">Withdraw</Submit></ActionForm>}
          {r.status === "accepted" && <ActionForm action={updateMentorship} confirm="Both of you will be notified." confirmLabel="End mentorship"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="end" /><Submit variant="ghost" size="sm">End mentorship</Submit></ActionForm>}
        </div>
      </Card>
    );
    body = (
      <div className="space-y-6">
        <section><h2 className="mb-3 font-semibold">Mentoring me</h2>
          <div className="space-y-3">{asMentee.length ? asMentee.map((r) => row(r, "mentee")) : <p className="text-sm text-zinc-500">No mentorships yet — find a mentor to get started.</p>}</div></section>
        <section><h2 className="mb-3 font-semibold">My mentees</h2>
          <div className="space-y-3">{asMentor.length ? asMentor.map((r) => row(r, "mentor")) : <p className="text-sm text-zinc-500">No mentee requests. Set up a mentor profile to receive them.</p>}</div></section>
      </div>
    );
  } else if (tab === "become") {
    const mp = await get<{ headline: string; areas: string; availability: string; max_mentees: number; is_active: number }>("SELECT * FROM mentorship_profiles WHERE user_id = ?", u.id);
    body = u.academic_year < 2 && u.role !== "admin" ? (
      <EmptyState icon={<GraduationCap className="size-6" />} title="Mentoring opens from 2nd year" text="For now, find a senior mentor — you'll be able to pay it forward soon." />
    ) : (
      <Card className="max-w-2xl p-6">
        <ActionForm action={saveMentorProfile} className="space-y-4">
          <Field label="Headline"><Input name="headline" defaultValue={mp?.headline} maxLength={100} placeholder="4th-year CSE · Interned at a fintech · Happy to help with DSA & internships" required /></Field>
          <Field label="Areas you can help with" hint="Comma-separated, e.g. DSA, Internships, Electives, Research"><Input name="areas" defaultValue={list(mp?.areas).join(", ")} required /></Field>
          <Field label="Availability"><Input name="availability" defaultValue={mp?.availability} placeholder="Weekends, 30 min chats" maxLength={120} /></Field>
          <Field label="Maximum active mentees"><Input name="max_mentees" type="number" min={1} max={20} defaultValue={mp?.max_mentees ?? 3} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={mp ? !!mp.is_active : true} className="accent-brand-600" />Accepting new mentees</label>
          <Submit>Save mentor profile</Submit>
        </ActionForm>
      </Card>
    );
  } else {
    const mentors = await all<M>(`SELECT m.*, p.full_name, p.department, p.academic_year, p.avatar_path, u.is_demo,
        (SELECT count(*) FROM mentorship_requests r WHERE r.mentor_id = m.user_id AND r.status = 'accepted') active
      FROM mentorship_profiles m JOIN profiles p ON p.user_id = m.user_id JOIN users u ON u.id = m.user_id
      WHERE m.is_active = 1 AND u.status = 'active' AND m.user_id <> ? AND p.verification_status = 'verified'
        AND m.user_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?1 UNION SELECT blocker_id FROM blocked_users WHERE blocked_id = ?1)
      ORDER BY p.academic_year DESC`, u.id);
    const target = sp.request ? mentors.find((m) => m.user_id === sp.request) : undefined;
    body = (
      <>
        {target && (
          <Card className="mb-5 border-brand-200 p-5">
            <p className="font-medium">Request mentorship from {target.full_name}</p>
            <ActionForm action={requestMentorship} className="mt-3 space-y-3">
              <input type="hidden" name="mentor_id" value={target.user_id} />
              <Textarea name="goal" rows={3} maxLength={600} placeholder="What do you want help with? e.g. preparing for summer internships in data science" required />
              <div className="flex justify-end gap-2"><Link href="/mentors" className="px-3 py-2 text-sm text-zinc-500">Cancel</Link><Submit size="sm">Send request</Submit></div>
            </ActionForm>
          </Card>
        )}
        {mentors.length === 0 ? <EmptyState icon={<Users className="size-6" />} title="No mentors available yet" text="Check back soon, or become a mentor yourself." /> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {mentors.map((m) => (
              <Card key={m.user_id} className="flex flex-col p-5">
                <Link href={`/profile/${m.user_id}`} className="flex items-center gap-3">
                  <Avatar name={m.full_name} userId={m.user_id} hasPhoto={!!m.avatar_path} size={48} />
                  <div className="min-w-0"><p className="flex items-center gap-2 font-medium">{m.full_name}{!!m.is_demo && <DemoBadge />}</p><p className="truncate text-xs text-zinc-500">{m.department} · {yearLabel(m.academic_year)}</p></div>
                </Link>
                <p className="mt-3 text-sm text-zinc-700">{m.headline}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{list(m.areas).map((a) => <Badge key={a}>{a}</Badge>)}</div>
                <p className="mt-2 text-xs text-zinc-500">{m.availability}{m.availability && " · "}{Math.max(0, m.max_mentees - m.active)} of {m.max_mentees} spots open</p>
                <div className="mt-auto pt-4">
                  {m.active >= m.max_mentees ? <span className="text-sm text-zinc-500">Currently full</span>
                    : <Link href={`/mentors?request=${m.user_id}`} className="text-sm font-medium text-brand-700 hover:underline">Request mentorship →</Link>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </>
    );
  }
  return (<><PageHeader title="Mentorship Hub" subtitle="Get guided by seniors on academics and career goals." /><Tabs tabs={tabs} active={tab} />{body}</>);
}
