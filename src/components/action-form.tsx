"use client";
import { createContext, useContext, useRef, useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "./toaster";
import { Button } from "./ui";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
  children: ReactNode; className?: string; resetOnSuccess?: boolean; onSuccess?: () => void;
  /** Ask before running (in-app dialog — browser confirm() pop-ups are blocked in many in-app browsers). */
  confirm?: string; confirmLabel?: string;
};
const Pending = createContext<boolean | null>(null);

/** Form wired to a server action that returns {ok, message}. Submits via onSubmit so React does not
 *  auto-reset fields on errors, and toasts straight from the result so the message still shows when
 *  the form is replaced after success (e.g. "Connect" turning into "Request sent"). */
export function ActionForm({ action, children, className, resetOnSuccess, onSuccess, confirm, confirmLabel }: Props) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState<{ form: HTMLFormElement; fd: FormData } | null>(null);
  const ref = useRef<HTMLFormElement>(null);

  function run(form: HTMLFormElement, fd: FormData) {
    start(async () => {
      const r = await action(null, fd);
      if (!r) return; // redirected
      if (r.message) toast(r.message, r.ok ? "success" : "error");
      if (r.ok) { if (resetOnSuccess) form.reset(); onSuccess?.(); }
    });
  }
  return (
    <Pending.Provider value={pending}>
      <form ref={ref} className={className} onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        if (confirm) setAsking({ form, fd });
        else run(form, fd);
      }}>
        {children}
      </form>
      {asking && (
        <div role="alertdialog" aria-modal aria-labelledby="confirm-title" className="fixed inset-0 z-[90] grid place-items-end bg-black/60 p-4 backdrop-blur-sm sm:place-items-center"
          onClick={() => setAsking(null)} onKeyDown={(e) => e.key === "Escape" && setAsking(null)}>
          <div className="animate-pop w-full max-w-sm rounded-3xl border border-zinc-200 bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p id="confirm-title" className="font-semibold text-zinc-900">Are you sure?</p>
            <p className="mt-1.5 text-sm text-zinc-600">{confirm}</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" autoFocus onClick={() => setAsking(null)}>Cancel</Button>
              <Button type="button" variant="danger" onClick={() => { const a = asking; setAsking(null); run(a.form, a.fd); }}>{confirmLabel ?? "Yes, continue"}</Button>
            </div>
          </div>
        </div>
      )}
    </Pending.Provider>
  );
}
export function Submit({ children, variant, size, className }: { children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; className?: string }) {
  const ctx = useContext(Pending);
  const status = useFormStatus();
  const pending = ctx ?? status.pending;
  return <Button type="submit" variant={variant} size={size} disabled={pending} className={className}>{pending ? "Please wait…" : children}</Button>;
}
