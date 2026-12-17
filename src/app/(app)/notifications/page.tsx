import Link from "next/link";
import { Bell, UserPlus, MessageSquare, MessageCircleQuestion, GraduationCap, Megaphone, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { timeAgo, cn } from "@/lib/utils";
import { markAllRead } from "@/app/actions/misc";
import { ActionForm, Submit } from "@/components/action-form";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Notifications" };
const icons: Record<string, typeof Bell> = { connection_request: UserPlus, connection_accepted: UserPlus, message: MessageSquare, question_reply: MessageCircleQuestion, announcement: Megaphone, verification: ShieldCheck };
type N = { id: number; type: string; title: string; body: string; link: string | null; read_at: string | null; created_at: string };

export default async function NotificationsPage() {
  const u = await requireUser();
  const items = await all<N>("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100", u.id);
  const unread = items.some((n) => !n.read_at);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Notifications" action={unread ? <ActionForm action={async () => { "use server"; return markAllRead(); }}><Submit variant="secondary" size="sm">Mark all as read</Submit></ActionForm> : undefined} />
      {items.length === 0 ? <EmptyState icon={<Bell className="size-6" />} title="Nothing yet" text="Requests, replies and messages will show up here." /> : (
        <Card className="divide-y divide-zinc-100">
          {items.map((n) => {
            const Icon = icons[n.type] ?? (n.type.startsWith("mentorship") ? GraduationCap : Bell);
            const inner = (
              <div className={cn("flex gap-3 p-4 transition hover:bg-zinc-50", !n.read_at && "bg-brand-50/40")}>
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700"><Icon className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", !n.read_at ? "font-semibold" : "font-medium")}>{n.title}</p>
                  {n.body && <p className="truncate text-sm text-zinc-500">{n.body}</p>}
                  <p className="mt-0.5 text-xs text-zinc-400">{timeAgo(n.created_at)}</p>
                </div>
                {!n.read_at && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" />}
              </div>
            );
            return n.link ? <Link key={n.id} href={n.link}>{inner}</Link> : <div key={n.id}>{inner}</div>;
          })}
        </Card>
      )}
    </div>
  );
}
