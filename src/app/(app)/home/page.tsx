import Link from "next/link";
import { Compass, MessageCircleQuestion, GraduationCap, BookOpen, CalendarDays, Megaphone, MapPin, ArrowRight } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { list, timeAgo, toDate, yearLabel } from "@/lib/utils";
import { findStudents } from "@/lib/students";
import { CATEGORIES } from "@/lib/constants";
import { Avatar, Badge, Card, LinkButton, DemoBadge } from "@/components/ui";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const u = await requireVerified();
  const myInterests = list((await get<{ interests: string }>("SELECT interests FROM profiles WHERE user_id = ?", u.id))?.interests);
  const recs = await findStudents(u.id, myInterests, { deck: true, limit: 4 });
  const questions = await all<{ id: number; title: string; category: string; created_at: string; answers: number }>(
    `SELECT q.id, q.title, q.category, q.created_at, (SELECT count(*) FROM answers a WHERE a.question_id = q.id) answers FROM questions q WHERE q.status = 'visible' ORDER BY q.created_at DESC LIMIT 4`);
  const events = await all<{ id: number; title: string; location: string; starts_at: string; organizer: string; is_demo: number }>(
    "SELECT * FROM events WHERE starts_at >= now() ORDER BY starts_at LIMIT 4");
  const mentors = await all<{ user_id: string; headline: string; full_name: string; avatar_path: string | null }>(
    `SELECT m.user_id, m.headline, p.full_name, p.avatar_path FROM mentorship_profiles m JOIN profiles p ON p.user_id = m.user_id JOIN users u ON u.id = m.user_id
     WHERE m.is_active = 1 AND m.user_id <> ? AND u.status = 'active' ORDER BY random() LIMIT 3`, u.id);
  const announcement = await get<{ title: string; body: string; created_at: string }>("SELECT title, body, created_at FROM announcements ORDER BY id DESC LIMIT 1");
  const activity = await all<{ title: string; link: string | null; created_at: string }>("SELECT title, link, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 4", u.id);
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const quick = [
    { href: "/discover", label: "Discover", icon: Compass }, { href: "/ask", label: "Ask a Senior", icon: MessageCircleQuestion },
    { href: "/mentors", label: "Mentors", icon: GraduationCap }, { href: "/guidance", label: "Guidance", icon: BookOpen },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{greet}, {u.full_name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-sm text-zinc-500">Here&apos;s what&apos;s happening on campus.</p>
      </div>
      {announcement && (
        <Card className="flex gap-3 border-brand-200 bg-brand-50/50 p-4">
          <Megaphone className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <div><p className="font-medium">{announcement.title}</p><p className="text-sm text-zinc-600">{announcement.body}</p></div>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {quick.map((q) => (
          <Link key={q.href} href={q.href} className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-surface p-4 text-sm font-medium transition hover:border-brand-200 hover:shadow-sm">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><q.icon className="size-[18px]" /></span>{q.label}
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Recommended for you</h2><Link href="/discover" className="text-sm text-brand-700 hover:underline">Open deck</Link></div>
            {recs.length === 0 ? <p className="text-sm text-zinc-500">You&apos;ve seen everyone for now. Check back soon!</p> : (
              <div className="grid gap-3 sm:grid-cols-2">
                {recs.map((s) => (
                  <Link key={s.id} href={`/profile/${s.id}`} className="flex items-center gap-3 rounded-xl border border-zinc-100 p-3 transition hover:bg-zinc-50">
                    <Avatar name={s.full_name} userId={s.id} hasPhoto={s.has_photo} size={44} />
                    <div className="min-w-0"><p className="flex items-center gap-1.5 truncate text-sm font-medium">{s.full_name}{!!s.is_demo && <DemoBadge />}</p>
                      <p className="truncate text-xs text-zinc-500">{s.department} · {yearLabel(s.academic_year)}</p>
                      {s.shared.length > 0 && <p className="truncate text-xs text-brand-700">{s.shared.slice(0, 2).join(", ")} in common</p>}</div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Recent questions</h2><Link href="/ask" className="text-sm text-brand-700 hover:underline">See all</Link></div>
            <div className="divide-y divide-zinc-100">
              {questions.map((q) => (
                <Link key={q.id} href={`/ask/${q.id}`} className="flex items-center gap-3 py-3 text-sm hover:text-brand-700">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{q.title}</p><p className="text-xs text-zinc-500">{CATEGORIES[q.category]} · {q.answers} answers · {timeAgo(q.created_at)}</p></div>
                  <ArrowRight className="size-4 text-zinc-300" />
                </Link>
              ))}
              {questions.length === 0 && <p className="py-3 text-sm text-zinc-500">No questions yet.</p>}
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Upcoming events</h2>
            <div className="space-y-3">
              {events.map((e) => {
                const d = toDate(e.starts_at);
                return (
                  <div key={e.id} className="flex gap-3">
                    <div className="grid w-12 shrink-0 place-items-center rounded-xl bg-brand-50 py-1.5 text-center text-brand-700">
                      <span className="text-[10px] font-semibold uppercase">{d.toLocaleString("en-IN", { month: "short" })}</span><span className="text-lg font-semibold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 text-sm"><p className="font-medium">{e.title} {!!e.is_demo && <DemoBadge />}</p>
                      <p className="flex items-center gap-1 text-xs text-zinc-500"><MapPin className="size-3" />{e.location} · {d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</p></div>
                  </div>
                );
              })}
              {events.length === 0 && <p className="flex items-center gap-2 text-sm text-zinc-500"><CalendarDays className="size-4" />No upcoming events.</p>}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Suggested mentors</h2>
            <div className="space-y-3">
              {mentors.map((m) => (
                <Link key={m.user_id} href={`/profile/${m.user_id}`} className="flex items-center gap-3">
                  <Avatar name={m.full_name} userId={m.user_id} hasPhoto={!!m.avatar_path} size={36} />
                  <div className="min-w-0"><p className="text-sm font-medium">{m.full_name}</p><p className="truncate text-xs text-zinc-500">{m.headline}</p></div>
                </Link>
              ))}
            </div>
            <LinkButton href="/mentors" variant="secondary" size="sm" className="mt-4 w-full">Browse mentors</LinkButton>
          </Card>
          {activity.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-semibold">Your activity</h2>
              <ul className="space-y-2 text-sm">{activity.map((a, i) => <li key={i} className="flex justify-between gap-2"><Link href={a.link ?? "/notifications"} className="truncate hover:text-brand-700">{a.title}</Link><Badge tone="zinc">{timeAgo(a.created_at)}</Badge></li>)}</ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
