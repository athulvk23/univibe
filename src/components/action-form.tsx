"use client";
import { createContext, useActionState, useContext, useEffect, useRef, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "./toaster";
import { Button } from "./ui";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
  children: ReactNode; className?: string; resetOnSuccess?: boolean; onSuccess?: () => void; confirm?: string;
};
const Pending = createContext<boolean | null>(null);

/** Form wired to a server action that returns {ok, message}; shows toasts. Submits via onSubmit so
 *  React does not auto-reset the fields — users keep their input when validation fails. */
export function ActionForm({ action, children, className, resetOnSuccess, onSuccess, confirm }: Props) {
  const [state, formAction] = useActionState(action, null);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.message) toast(state.message, state.ok ? "success" : "error");
    if (state.ok) { if (resetOnSuccess) ref.current?.reset(); onSuccess?.(); }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Pending.Provider value={pending}>
      <form ref={ref} className={className} onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const fd = new FormData(e.currentTarget);
        start(() => formAction(fd));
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
