import Link from "next/link";
import { Search, GraduationCap } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { openTesting } from "@/lib/open-testing";
import { get } from "@/lib/db";
import { list, yearLabel } from "@/lib/utils";
import { findStudents } from "@/lib/students";
import { DEPARTMENTS, DEGREES, INTERESTS } from "@/lib/constants";
import { Card, PageHeader, Tabs, Avatar, Badge, Input, Select, Button, EmptyState, DemoBadge } from "@/components/ui";
import { SwipeDeck } from "./swipe-deck";
import { ConnectButton } from "@/components/connect-button";

export const metadata = { title: "Discover" };
type SP = { view?: string; q?: string; department?: string; degree?: string; year?: string; interest?: string; skill?: string; mentor?: string };

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireVerified();
  const sp = await searchParams;
  const view = sp.view === "browse" ? "browse" : "swipe";
  const myInterests = list((await get<{ interests: string }>("SELECT interests FROM profiles WHERE user_id = ?", u.id))?.interests);
  const made = (await get<{ c: number }>("SELECT count(*) c FROM connections WHERE (user_a = ?1 OR user_b = ?1) AND created_at > (now() - interval '7 days')", u.id))?.c ?? 0;
  const tabs = [{ key: "swipe", label: "Quick connect", href: "/discover" }, { key: "browse", label: "Search & filter", href: "/discover?view=browse" }];

  if (view === "swipe") {
    const deck = await findStudents(u.id, myInterests, { deck: true, limit: 40 });
    return (
      <>
        <PageHeader title="Discover students" subtitle="Swipe right to connect, left to skip. Mutual = connected." />
        <Tabs tabs={tabs} active="swipe" />
        <SwipeDeck students={deck} weekly={made} />
      </>
    );
  }

  const students = await findStudents(u.id, myInterests, { q: sp.q, department: sp.department, degree: sp.degree, year: sp.year, interest: sp.interest, skill: sp.skill, mentor: sp.mentor === "1" });
  const statusRows = new Map<string, string>();
  for (const s of students) {
    const st = (await get<{ s: string }>(`SELECT CASE
        WHEN EXISTS (SELECT 1 FROM connections WHERE (user_a = ?1 AND user_b = ?2) OR (user_a = ?2 AND user_b = ?1)) THEN 'connected'
        WHEN EXISTS (SELECT 1 FROM connection_requests WHERE sender_id = ?1 AND receiver_id = ?2 AND status = 'pending') THEN 'sent'
        WHEN EXISTS (SELECT 1 FROM connection_requests WHERE sender_id = ?2 AND receiver_id = ?1 AND status = 'pending') THEN 'received'
        ELSE 'none' END s`, u.id, s.id))!.s;
    statusRows.set(s.id, st);
  }
  return (
    <>
      <PageHeader title="Discover students" subtitle={`${students.length} ${openTesting() ? "" : "verified "}students match your filters`} />
      <Tabs tabs={tabs} active="browse" />
      <Card className="mb-6 p-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="view" value="browse" />
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <Input name="q" defaultValue={sp.q} placeholder="Search by name or intro" className="pl-9" />
          </div>
          <Select name="department" defaultValue={sp.department} options={DEPARTMENTS} placeholder="Any department" />
          <Select name="degree" defaultValue={sp.degree} options={DEGREES} placeholder="Any degree" />
          <Select name="year" defaultValue={sp.year} options={{ 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year", 5: "5th year" }} placeholder="Any year" />
          <Select name="interest" defaultValue={sp.interest} options={INTERESTS} placeholder="Any interest" />
          <Input name="skill" defaultValue={sp.skill} placeholder="Skill (e.g. Python)" />
          <label className="flex items-center gap-2 text-sm text-zinc-700"><input type="checkbox" name="mentor" value="1" defaultChecked={sp.mentor === "1"} className="accent-brand-600" />Open to mentoring</label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
            <Link href="/discover?view=browse" className="px-3 py-2 text-sm text-zinc-500 hover:text-zinc-800">Clear</Link>
            <Button type="submit" size="sm">Apply filters</Button>
          </div>
        </form>
      </Card>
      {students.length === 0 ? (
        <EmptyState icon={<Search className="size-6" />} title="No students found" text="Try removing a filter or searching a different interest." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => (
            <Card key={s.id} className="flex flex-col p-5">
              <Link href={`/profile/${s.id}`} className="flex items-center gap-3">
                <Avatar name={s.full_name} userId={s.id} hasPhoto={s.has_photo} size={48} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-900 hover:text-brand-700">{s.full_name}</p>
                  <p className="truncate text-xs text-zinc-500">{s.department} · {yearLabel(s.academic_year)}</p>
                </div>
              </Link>
              <div className="mt-2 flex flex-wrap gap-1">
                {s.is_mentor && <Badge><GraduationCap className="size-3" />Mentor</Badge>}
                {!!s.is_demo && <DemoBadge />}
              </div>
              {s.bio && <p className="mt-3 line-clamp-2 text-sm text-zinc-600">{s.bio}</p>}
              {s.shared.length > 0 && <p className="mt-3 text-xs text-brand-700">{s.shared.length} shared: {s.shared.slice(0, 3).join(", ")}</p>}
              <div className="mt-auto pt-4"><ConnectButton target={s.id} status={statusRows.get(s.id) as "none"} /></div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
