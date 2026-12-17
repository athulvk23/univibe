import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { navCounts } from "@/lib/counts";
import { MenuList } from "@/components/nav";
import { logout } from "@/app/actions/auth";
import { Button, Card } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata = { title: "Menu" };
export default async function MenuPage() {
  const u = await requireUser();
  return (
    <div className="space-y-4">
      <Card className="p-2"><ThemeToggle withLabel className="w-full rounded-xl px-3 py-2.5" /></Card>
      <Card className="p-3"><MenuList counts={await navCounts(u.id)} isAdmin={u.role === "admin"} /></Card>
      <div className="flex gap-4 px-1 text-sm text-zinc-500"><Link href="/legal/privacy">Privacy</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/guidelines">Guidelines</Link></div>
      <form action={logout}><Button variant="secondary" className="w-full">Log out</Button></form>
    </div>
  );
}
