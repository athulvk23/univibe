import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen px-4 pb-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="mx-auto mb-8 flex max-w-lg items-center justify-between"><Logo /><ThemeToggle /></div>
      <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-surface p-6 shadow-sm sm:p-8">{children}</div>
    </div>
  );
}
