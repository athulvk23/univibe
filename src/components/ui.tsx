import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn, initials } from "@/lib/utils";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
const btn: Record<BtnVariant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-strong shadow-sm glow-brand",
  secondary: "bg-surface text-zinc-800 border border-zinc-200 hover:bg-zinc-50",
  ghost: "text-zinc-600 hover:bg-zinc-100",
  danger: "bg-surface text-red-600 border border-red-200 hover:bg-red-50",
};
export const btnClass = (v: BtnVariant = "primary", size: "sm" | "md" = "md") =>
  cn("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
    size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-5 text-sm", btn[v]);

export function Button({ variant = "primary", size = "md", className, ...p }: ComponentProps<"button"> & { variant?: BtnVariant; size?: "sm" | "md" }) {
  return <button className={cn(btnClass(variant, size), className)} {...p} />;
}
export function LinkButton({ variant = "primary", size = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: "sm" | "md" }) {
  return <Link className={cn(btnClass(variant, size), className)} {...p} />;
}
export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-zinc-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.04)]", className)} {...p} />;
}
export function Badge({ tone = "brand", className, ...p }: ComponentProps<"span"> & { tone?: "brand" | "zinc" | "green" | "amber" | "red" }) {
  const t = { brand: "bg-brand-50 text-brand-700 ring-brand-200", zinc: "bg-zinc-100 text-zinc-700 ring-zinc-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200", amber: "bg-amber-50 text-amber-800 ring-amber-200", red: "bg-red-50 text-red-700 ring-red-200" }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", t, className)} {...p} />;
}
const fieldCls = "w-full rounded-xl border border-zinc-200 bg-surface dark:bg-zinc-50 px-3.5 py-2.5 text-base sm:text-sm text-zinc-900 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 placeholder:text-zinc-400";
export function Input(p: ComponentProps<"input">) { return <input {...p} className={cn(fieldCls, p.className)} />; }
export function Textarea(p: ComponentProps<"textarea">) { return <textarea rows={4} {...p} className={cn(fieldCls, p.className)} />; }
export function Select({ options, placeholder, ...p }: ComponentProps<"select"> & { options: readonly string[] | Record<string, string>; placeholder?: string }) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
  return (
    <select {...p} className={cn(fieldCls, "appearance-none", p.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {entries.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      {children}
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}
const palette = ["bg-violet-100 text-violet-700", "bg-fuchsia-100 text-fuchsia-700", "bg-indigo-100 text-indigo-700", "bg-sky-100 text-sky-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-800", "bg-rose-100 text-rose-700"];
export function Avatar({ name, userId, hasPhoto, size = 40, className }: { name: string; userId: string; hasPhoto?: boolean; size?: number; className?: string }) {
  const color = palette[[...userId].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
  return hasPhoto ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/avatar/${userId}`} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold", color, className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</span>
  );
}
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 bg-surface px-6 py-12 text-center">
      <div className="mb-3 rounded-2xl bg-brand-50 p-3 text-brand-600">{icon}</div>
      <p className="font-medium text-zinc-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function Tabs({ tabs, active }: { tabs: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={cn("whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition",
          active === t.key ? "bg-surface text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800")}>
          {t.label}{t.count ? <span className="ml-1.5 rounded-full bg-brand-600 px-1.5 text-xs text-white">{t.count}</span> : null}
        </Link>
      ))}
    </div>
  );
}
export function DemoBadge() { return <Badge tone="amber" title="Sample profile for local development">Demo</Badge>; }
