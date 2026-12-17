"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Users, MessageSquare, MessageCircleQuestion, GraduationCap, BookOpen, Bell, Shield, Menu, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/connections", label: "Connections", icon: Users, badge: "requests" },
  { href: "/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
  { href: "/ask", label: "Ask a Senior", icon: MessageCircleQuestion },
  { href: "/mentors", label: "Mentorship", icon: GraduationCap },
  { href: "/guidance", label: "Guidance Hub", icon: BookOpen },
  { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
  { href: "/settings", label: "My profile", icon: UserRound },
] as const;
type Counts = { requests: number; messages: number; notifications: number };

const isActive = (p: string, href: string) => p === href || p.startsWith(href + "/");
const Dot = ({ n }: { n: number }) => (n > 0 ? <span className="ml-auto min-w-5 rounded-full bg-brand-600 px-1.5 text-center text-[11px] font-semibold leading-5 text-white">{n > 99 ? "99+" : n}</span> : null);

export function SideNav({ counts, isAdmin }: { counts: Counts; isAdmin: boolean }) {
  const p = usePathname();
  return (
    <nav className="space-y-0.5">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={isActive(p, i.href) ? "page" : undefined}
          className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
            isActive(p, i.href) ? "bg-brand-50 text-brand-700" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900")}>
          <i.icon className="size-[18px]" />{i.label}
          {"badge" in i && <Dot n={counts[i.badge]} />}
        </Link>
      ))}
      {isAdmin && (
        <Link href="/admin" className={cn("mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
          isActive(p, "/admin") ? "bg-zinc-900 text-zinc-50" : "text-zinc-600 hover:bg-zinc-100")}>
          <Shield className="size-[18px]" />Admin
        </Link>
      )}
    </nav>
  );
}

export function BottomNav({ counts }: { counts: Counts }) {
  const p = usePathname();
  const mobile = [items[0], items[1], items[3], items[4], { href: "/menu", label: "More", icon: Menu }];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-zinc-200 bg-surface/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      {mobile.map((i) => (
        <Link key={i.href} href={i.href} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition active:scale-95",
          isActive(p, i.href) ? "text-brand-700" : "text-zinc-500")}>
          <i.icon className="size-5" />{i.label === "Ask a Senior" ? "Ask" : i.label}
          {i.href === "/messages" && counts.messages > 0 && <span className="absolute right-[28%] top-1.5 size-2 rounded-full bg-brand-600" />}
          {i.href === "/menu" && counts.requests + counts.notifications > 0 && <span className="absolute right-[28%] top-1.5 size-2 rounded-full bg-brand-600" />}
        </Link>
      ))}
    </nav>
  );
}

export function MenuList({ counts, isAdmin }: { counts: Counts; isAdmin: boolean }) {
  return <SideNav counts={counts} isAdmin={isAdmin} />;
}
