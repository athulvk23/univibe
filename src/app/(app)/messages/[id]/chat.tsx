"use client";
import { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { ReportButton } from "@/components/report-button";
import { toast } from "@/components/toaster";
import { cn, toDate } from "@/lib/utils";
import { useLive } from "@/components/live";

type M = { id: number; sender_id: string; body: string; created_at: string };

export function Chat({ conversationId, me, liveTopic }: { conversationId: number; me: string; liveTopic: string | null }) {
  const [msgs, setMsgs] = useState<M[]>([]);
  const [lastRead, setLastRead] = useState(0);
  const [canSend, setCanSend] = useState(true);
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const lastId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  // New messages arrive instantly through a realtime ping (useLive below). Polling is only the safety net:
  // with realtime connected it runs every 10–30 s; without it, every 2.5 s after activity, slowing to 15 s.
  const lastActivity = useRef(0);
  const refresh = useRef<() => void>(() => {});
  const live = useRef(false);
  const connected = useLive(liveTopic, () => { lastActivity.current = Date.now(); refresh.current(); });
  useEffect(() => { live.current = connected; }, [connected]);
  useEffect(() => {
    let alive = true;
    lastActivity.current = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const delay = () => {
      const idle = Date.now() - lastActivity.current;
      if (live.current) return idle < 60_000 ? 10_000 : 30_000;
      return idle < 60_000 ? 2500 : idle < 180_000 ? 6000 : 15_000;
    };
    const schedule = () => { clearTimeout(timer); if (alive && document.visibilityState === "visible") timer = setTimeout(tick, delay()); };
    const tick = async () => { await poll(); schedule(); };
    const poll = async () => {
      try {
        const r = await fetch(`/api/conversations/${conversationId}/messages?after=${lastId.current}`, { cache: "no-store" });
        if (!r.ok) return;
        const d = await r.json();
        if (!alive) return;
        if (d.messages.length) { lastId.current = d.messages.at(-1).id; lastActivity.current = Date.now(); setMsgs((m) => [...m, ...d.messages.filter((x: M) => !m.some((y) => y.id === x.id))]); }
        setLastRead(d.lastMineRead); setCanSend(d.canSend); setLoaded(true);
      } catch { /* offline: retry next tick */ }
    };
    refresh.current = () => { void tick(); };
    const onVisible = () => { if (document.visibilityState === "visible") { lastActivity.current = Date.now(); void tick(); } else clearTimeout(timer); };
    document.addEventListener("visibilitychange", onVisible);
    void tick();
    return () => { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [conversationId]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    lastActivity.current = Date.now();
    setText("");
    const r = await fetch(`/api/conversations/${conversationId}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
    const d = await r.json();
    if (!r.ok) { toast(d.error ?? "Couldn't send", "error"); setText(body); return; }
    setMsgs((m) => [...m, { id: d.id, sender_id: me, body, created_at: new Date().toISOString() }]);
    lastId.current = Math.max(lastId.current, d.id);
  }

  const lastMine = [...msgs].reverse().find((m) => m.sender_id === me);
  return (
    <>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {!loaded && <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className={cn("skeleton h-10 w-48", i % 2 === 1 && "ml-auto")} />)}</div>}
        {loaded && msgs.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">No messages yet. Break the ice! 👋</p>}
        {msgs.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={cn("group flex flex-col", mine ? "items-end" : "items-start")}>
              <div className={cn("max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm", mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-zinc-100 text-zinc-900")}>{m.body}</div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
                {toDate(m.created_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                {mine && m.id === lastMine?.id && <span>{lastRead >= m.id ? "· Seen" : "· Sent"}</span>}
                {!mine && <span className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100"><ReportButton type="message" id={m.id} /></span>}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {canSend ? (
        <form onSubmit={send} className="flex items-end gap-2 border-t border-zinc-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-3">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={1} placeholder="Write a message…" aria-label="Message"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(e); } }}
            className="max-h-32 flex-1 resize-none rounded-xl border border-zinc-200 bg-surface px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          <button aria-label="Send" disabled={!text.trim()} className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-strong disabled:opacity-40"><SendHorizontal className="size-5" /></button>
        </form>
      ) : <p className="border-t border-zinc-200 p-4 text-center text-sm text-zinc-500">You&apos;re no longer connected, so new messages are turned off.</p>}
    </>
  );
}
