"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

type T = { id: number; text: string; kind: "success" | "error" };
let push: ((t: T) => void) | null = null;
export function toast(text: string, kind: "success" | "error" = "success") { push?.({ id: Date.now() + Math.random(), text, kind }); }

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    push = (t) => { setItems((s) => [...s, t]); setTimeout(() => setItems((s) => s.filter((x) => x.id !== t.id)), 3500); };
    return () => { push = null; };
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[100] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div key={t.id} className="animate-pop pointer-events-auto flex items-center gap-2 rounded-xl border border-zinc-200 bg-surface px-4 py-3 text-sm shadow-lg">
          {t.kind === "success" ? <CheckCircle2 className="size-4 text-emerald-600" /> : <AlertCircle className="size-4 text-red-600" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}
