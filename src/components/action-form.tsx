"use client";
import { createContext, useContext, useRef, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "./toaster";
import { Button } from "./ui";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
  children: ReactNode; className?: string; resetOnSuccess?: boolean; onSuccess?: () => void; confirm?: string;
};
const Pending = createContext<boolean | null>(null);

/** Form wired to a server action that returns {ok, message}. Submits via onSubmit so React does not
 *  auto-reset the fields (users keep their input when validation fails), and shows the result toast
 *  straight from the action's result, so it still appears when the form is replaced after success
 *  (e.g. "Connect" turning into "Request sent"). */
export function ActionForm({ action, children, className, resetOnSuccess, onSuccess, confirm }: Props) {
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <Pending.Provider value={pending}>
      <form ref={ref} className={className} onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        start(async () => {
          const r = await action(null, fd);
          if (!r) return; // redirected
          if (r.message) toast(r.message, r.ok ? "success" : "error");
          if (r.ok) { if (resetOnSuccess) form.reset(); onSuccess?.(); }
        });
      }}>
        {children}
      </form>
    </Pending.Provider>
  );
}
export function Submit({ children, variant, size, className }: { children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; className?: string }) {
  const ctx = useContext(Pending);
  const status = useFormStatus();
  const pending = ctx ?? status.pending;
  return <Button type="submit" variant={variant} size={size} disabled={pending} className={className}>{pending ? "Please wait…" : children}</Button>;
}
