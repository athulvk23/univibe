import Link from "next/link";
import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { navCounts } from "@/lib/counts";
import { Logo } from "@/components/logo";
import { SideNav, BottomNav } from "@/components/nav";
import { Avatar } from "@/components/ui";
import { logout } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { LiveRefresh } from "@/components/live";
import { topicFor } from "@/lib/realtime";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const counts = await navCounts(u.id);
  return (
    <div className="min-h-screen">
      <LiveRefresh topic={topicFor("user", u.id)} />
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-zinc-200 bg-surface px-4 py-5 lg:flex">
        <div className="flex items-center justify-between px-2"><Logo href="/home" /><ThemeToggle /></div>
        <div className="mt-6 flex-1 overflow-y-auto"><SideNav counts={counts} isAdmin={u.role === "admin"} /></div>
        <div className="flex items-center gap-3 rounded-xl border border-zinc-200 p-2.5">
          <Avatar name={u.full_name} userId={u.id} hasPhoto={!!u.avatar_path} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{u.full_name}</p>
            <p className="truncate text-xs text-zinc-500">{u.role === "admin" ? "Administrator" : u.department}</p>
          </div>
          <form action={logout}><button className="text-xs font-medium text-zinc-500 hover:text-zinc-900">Log out</button></form>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-surface/80 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl lg:hidden">
        <Logo href="/home" />
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/notifications" className="relative rounded-full p-2 text-zinc-600 hover:bg-zinc-100" aria-label="Notifications">
            <Bell className="size-5" />
            {counts.notifications > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brand-600" />}
          </Link>
          <Link href="/settings" aria-label="My profile"><Avatar name={u.full_name} userId={u.id} hasPhoto={!!u.avatar_path} size={32} /></Link>
        </div>
      </header>
      <main className="px-4 pb-28 pt-6 lg:ml-64 lg:px-10 lg:pb-12 lg:pt-10">
        <div className="animate-rise mx-auto max-w-5xl">{children}</div>
      </main>
      <BottomNav counts={counts} />
    </div>
  );
}
