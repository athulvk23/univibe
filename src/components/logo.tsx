import Link from "next/link";
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
      <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-strong text-white shadow-sm glow-brand">
        <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 5v7a6 6 0 0 0 12 0V5" /></svg>
      </span>
      UniVibe
    </Link>
  );
}
