"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { X, UserPlus, GraduationCap, Sparkles, PartyPopper, Lock } from "lucide-react";
import type { Student } from "@/lib/students";
import { swipe } from "@/app/actions/social";
import { toast } from "@/components/toaster";
import { Avatar, Badge, DemoBadge, LinkButton, btnClass } from "@/components/ui";
import { cn, yearLabel } from "@/lib/utils";

const WEEKLY_GOAL = 5;
const THRESHOLD = 110;

export function SwipeDeck({ students, weekly }: { students: Student[]; weekly: number }) {
  const [queue, setQueue] = useState(students);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState<null | "left" | "right">(null);
  const [match, setMatch] = useState<Student | null>(null);
  const [made, setMade] = useState(weekly);
  const [, start] = useTransition();
  const startPt = useRef({ x: 0, y: 0 });
  const top = queue[0];

  const decide = useCallback((dir: "left" | "right") => {
    if (!top || leaving) return;
    setLeaving(dir);
    navigator.vibrate?.(dir === "right" ? 12 : 6);
    const s = top;
    start(async () => {
      const r = await swipe(s.id, dir === "right" ? "connect" : "pass");
      if (!r.ok) toast(r.message ?? "Something went wrong", "error");
      else if (dir === "right") {
        if ((r.data as { mutual?: boolean } | undefined)?.mutual) { setMatch(s); setMade((m) => m + 1); navigator.vibrate?.([20, 60, 30]); }
        else toast(`Request sent to ${s.full_name.split(" ")[0]}`);
      }
    });
    setTimeout(() => { setQueue((q) => q.slice(1)); setLeaving(null); setDrag({ x: 0, y: 0, active: false }); }, 260);
  }, [top, leaving]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (match || (e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowLeft") decide("left");
      if (e.key === "ArrowRight") decide("right");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, match]);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startPt.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0, active: true });
  };
  const onMove = (e: React.PointerEvent) => drag.active && setDrag({ x: e.clientX - startPt.current.x, y: (e.clientY - startPt.current.y) * 0.3, active: true });
  const onUp = () => {
    if (!drag.active) return;
    if (drag.x > THRESHOLD) decide("right");
    else if (drag.x < -THRESHOLD) decide("left");
    else setDrag({ x: 0, y: 0, active: false });
  };

  const x = leaving === "right" ? 600 : leaving === "left" ? -600 : drag.x;
  const intent = x > 40 ? "right" : x < -40 ? "left" : null;
  const goalPct = Math.min(100, (made / WEEKLY_GOAL) * 100);

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-3 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-surface/80 p-2.5 backdrop-blur">
        <div className="relative size-11 shrink-0">
          <svg viewBox="0 0 36 36" className="size-11 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" className="stroke-brand-100" strokeWidth="4" />
            <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${goalPct * 0.942} 100`} className="stroke-brand-600 transition-all duration-500" /></svg>
          <Sparkles className="absolute inset-0 m-auto size-4 text-brand-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{made >= WEEKLY_GOAL ? "Weekly goal smashed!" : `${made}/${WEEKLY_GOAL} new connections this week`}</p>
          <p className="text-xs text-zinc-500">{queue.length} students left in your deck<span className="hidden sm:inline"> · ← → keys work too</span></p>
        </div>
      </div>

      <div className="relative h-[min(400px,50dvh)] min-h-[360px] select-none sm:h-[520px]">
        {queue.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-surface p-8 text-center">
            <PartyPopper className="size-10 text-brand-600" />
            <p className="mt-3 font-semibold">You&apos;re all caught up</p>
            <p className="mt-1 text-sm text-zinc-500">New students join every day. Meanwhile, search with filters or check your requests.</p>
            <div className="mt-5 flex gap-2"><LinkButton href="/discover?view=browse" size="sm">Search students</LinkButton><LinkButton href="/connections" variant="secondary" size="sm">Requests</LinkButton></div>
          </div>
        )}
        {queue.slice(0, 3).reverse().map((s, i, arr) => {
          const depth = arr.length - 1 - i; // 0 = top
          const isTop = depth === 0;
          const style = isTop
            ? { transform: `translate(${x}px, ${drag.y}px) rotate(${x / 18}deg)`, transition: drag.active ? "none" : "transform .26s ease-out" }
            : { transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`, transition: "transform .26s ease-out" };
          return (
            <article key={s.id} style={style} aria-hidden={!isTop}
              onPointerDown={isTop ? onDown : undefined} onPointerMove={isTop ? onMove : undefined} onPointerUp={isTop ? onUp : undefined} onPointerCancel={isTop ? onUp : undefined}
              className={cn("absolute inset-0 flex touch-none flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-surface shadow-lg dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.05)]", isTop && "cursor-grab active:cursor-grabbing")}>
              <div className="relative flex h-32 shrink-0 items-center justify-center bg-gradient-to-br from-brand-100 via-brand-50 to-surface sm:h-56">
                <span className="relative">
                  <span aria-hidden className="absolute -inset-3 rounded-full bg-brand-400/30 blur-xl" />
                  <Avatar name={s.full_name} userId={s.id} hasPhoto={s.has_photo} size={96} className="relative ring-4 ring-surface shadow-md" />
                </span>
                {isTop && intent && (
                  <span className={cn("absolute top-5 rounded-xl border-2 px-3 py-1 text-sm font-bold tracking-wider",
                    intent === "right" ? "left-5 -rotate-12 border-brand-600 text-brand-700 bg-surface/80" : "right-5 rotate-12 border-zinc-500 text-zinc-600 bg-surface/80")}>
                    {intent === "right" ? "CONNECT" : "SKIP"}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5 pb-10">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-semibold">{s.full_name}</h2>
                    <p className="text-sm text-zinc-500">{s.degree} · {s.department}</p>
                    <p className="text-sm text-zinc-500">{yearLabel(s.academic_year)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">{s.is_mentor && <Badge><GraduationCap className="size-3" />Mentor</Badge>}{!!s.is_demo && <DemoBadge />}</div>
                </div>
                {s.private ? <p className="mt-3 flex items-center gap-1.5 text-sm text-zinc-500"><Lock className="size-3.5" />Shares details with connections only</p>
                  : s.bio && <p className="mt-3 line-clamp-3 text-sm text-zinc-700">{s.bio}</p>}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                  {s.interests.slice(0, 6).map((t) => (
                    <span key={t} className={cn("rounded-full px-2.5 py-1 text-xs", s.shared.includes(t) ? "bg-brand-600 text-white" : "bg-zinc-100 text-zinc-600")}>{t}</span>
                  ))}
                </div>
                {s.shared.length > 0 && <p className="mt-2 text-xs font-medium text-brand-700">{s.shared.length} interest{s.shared.length > 1 ? "s" : ""} in common</p>}
                {isTop && <Link href={`/profile/${s.id}`} className="mt-2 text-xs text-zinc-500 underline-offset-2 hover:underline">View full profile</Link>}
              </div>
            </article>
          );
        })}
      </div>

      {top && (
        <div className="relative z-10 -mt-8 flex items-center justify-center gap-6">
          <button onClick={() => decide("left")} aria-label={`Skip ${top.full_name}`} className="grid size-16 place-items-center rounded-full border border-zinc-200 bg-surface text-zinc-500 shadow-lg transition hover:scale-105 hover:text-zinc-800 active:scale-90">
            <X className="size-7" />
          </button>
          <button onClick={() => decide("right")} aria-label={`Connect with ${top.full_name}`} className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-strong text-white shadow-lg shadow-brand-600/40 glow-brand transition hover:scale-105 active:scale-90">
            <UserPlus className="size-8" />
          </button>
        </div>
      )}

      {match && (
        <div role="dialog" aria-modal aria-label="It's a connection" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setMatch(null)}>
          <div className="animate-pop relative w-full max-w-sm overflow-hidden rounded-3xl border border-zinc-200 bg-surface p-8 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-brand-200/60 to-transparent" />
            {[-70, -35, 0, 35, 70, -50, 50].map((dx, i) => (
              <span key={i} aria-hidden className="animate-float-up absolute left-1/2 top-28 text-brand-500" style={{ ["--dx" as string]: `${dx}px`, animationDelay: `${i * 90}ms` }}>✦</span>
            ))}
            <div className="relative mx-auto grid size-28 place-items-center">
              <span aria-hidden className="animate-ring absolute inset-0 rounded-full border-2 border-brand-500" />
              <span aria-hidden className="animate-ring absolute inset-0 rounded-full border-2 border-brand-400 [animation-delay:.5s]" />
              <Avatar name={match.full_name} userId={match.id} hasPhoto={match.has_photo} size={88} className="relative ring-4 ring-surface" />
            </div>
            <p className="relative mt-5 bg-gradient-to-r from-brand-500 to-brand-700 bg-clip-text text-2xl font-semibold text-transparent">It&apos;s a connection!</p>
            <p className="relative mt-2 text-sm text-zinc-600">You and {match.full_name.split(" ")[0]} both want to connect{match.shared.length ? ` — you share ${match.shared.slice(0, 2).join(" & ")}` : ""}.</p>
            <div className="relative mt-6 flex flex-col gap-2">
              <Link href={`/messages?to=${match.id}`} className={btnClass("primary")}>Say hi 👋</Link>
              <button onClick={() => setMatch(null)} className={btnClass("ghost")}>Keep discovering</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
