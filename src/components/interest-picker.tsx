"use client";
import { useState } from "react";
import { INTERESTS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function InterestPicker({ initial = [], name = "interests", options = INTERESTS as readonly string[], max = 10 }: { initial?: string[]; name?: string; options?: readonly string[]; max?: number }) {
  const [sel, setSel] = useState<string[]>(initial);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((i) => {
        const on = sel.includes(i);
        return (
          <label key={i} className={cn("cursor-pointer select-none rounded-full border px-3 py-1.5 text-sm transition",
            on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-zinc-200 text-zinc-600 hover:border-zinc-300")}>
            <input type="checkbox" name={name} value={i} checked={on} className="sr-only"
              onChange={() => setSel((s) => (on ? s.filter((x) => x !== i) : s.length >= max ? s : [...s, i]))} />
            {i}
          </label>
        );
      })}
    </div>
  );
}
