import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { pair, isConnected, isBlockedEither } from "@/lib/social";
import { timeAgo } from "@/lib/utils";
import { Avatar, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";

export const metadata = { title: "Messages" };
type C = { id: number; peer: string; full_name: string; avatar_path: string | null; last_body: string | null; last_at: string | null; unread: number };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const u = await requireVerified();
  const { to } = await searchParams;
  if (to) {
    if (!await isConnected(u.id, to) || await isBlockedEither(u.id, to)) redirect("/connections");
    const [a, b] = pair(u.id, to);
    await run("INSERT INTO conversations (user_a, user_b) VALUES (?,?) ON CONFLICT DO NOTHING", a, b);
    redirect(`/messages/${(await get<{ id: number }>("SELECT id FROM conversations WHERE user_a = ? AND user_b = ?", a, b))!.id}`);
  }
  const convs = await all<C>(`
    SELECT c.id, p.user_id peer, p.full_name, p.avatar_path,
      (SELECT body FROM messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) last_body,
      coalesce(c.last_message_at, c.created_at) last_at,
      (SELECT count(*) FROM messages WHERE conversation_id = c.id AND sender_id <> ?1 AND read_at IS NULL) unread
    FROM conversations c JOIN profiles p ON p.user_id = CASE WHEN c.user_a = ?1 THEN c.user_b ELSE c.user_a END
    WHERE (c.user_a = ?1 OR c.user_b = ?1)
      AND p.user_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?1 UNION SELECT blocker_id FROM blocked_users WHERE blocked_id = ?1)
    ORDER BY last_at DESC`, u.id);
  return (
    <>
      <PageHeader title="Messages" subtitle="Private one-to-one chats with your connections." />
      {convs.length === 0 ? (
        <EmptyState icon={<MessageSquare className="size-6" />} title="No conversations yet" text="Once a connection is accepted, you can start chatting here." action={<LinkButton href="/connections" size="sm">View connections</LinkButton>} />
      ) : (
        <Card className="divide-y divide-zinc-100">
          {convs.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-zinc-50">
              <Avatar name={c.full_name} userId={c.peer} hasPhoto={!!c.avatar_path} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={c.unread ? "font-semibold" : "font-medium"}>{c.full_name}</p>
                  {c.last_at && <span className="shrink-0 text-xs text-zinc-400">{timeAgo(c.last_at)}</span>}
                </div>
                <p className={`truncate text-sm ${c.unread ? "text-zinc-900" : "text-zinc-500"}`}>{c.last_body ?? "Say hi 👋"}</p>
              </div>
              {c.unread > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">{c.unread}</span>}
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
