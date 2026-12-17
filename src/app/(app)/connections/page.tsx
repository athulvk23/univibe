import Link from "next/link";
import { Users, Inbox, Send, Ban } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { all } from "@/lib/db";
import { timeAgo, yearLabel } from "@/lib/utils";
import { respondRequest, withdrawRequest, removeConnection, unblockUser } from "@/app/actions/social";
import { ActionForm, Submit } from "@/components/action-form";
import { Card, PageHeader, Tabs, Avatar, EmptyState, LinkButton, DemoBadge } from "@/components/ui";

export const metadata = { title: "Connections" };
type P = { id: string; full_name: string; department: string; academic_year: number; avatar_path: string | null; is_demo: number; rid?: number; at: string };
const SEL = "p.user_id id, p.full_name, p.department, p.academic_year, p.avatar_path, u.is_demo";

function Row({ p, children }: { p: P; children: React.ReactNode }) {
  return (
    <Card className="flex flex-wrap items-center gap-3 p-4">
      <Link href={`/profile/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={p.full_name} userId={p.id} hasPhoto={!!p.avatar_path} size={44} />
        <div className="min-w-0">
          <p className="flex items-center gap-2 truncate font-medium">{p.full_name}{!!p.is_demo && <DemoBadge />}</p>
          <p className="truncate text-xs text-zinc-500">{p.department} · {yearLabel(p.academic_year)} · {timeAgo(p.at)}</p>
        </div>
      </Link>
      <div className="flex gap-2">{children}</div>
    </Card>
  );
}

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const u = await requireVerified();
  const tab = (await searchParams).tab ?? "friends";
  const incoming = await all<P>(`SELECT ${SEL}, r.id rid, r.created_at at FROM connection_requests r JOIN profiles p ON p.user_id = r.sender_id JOIN users u ON u.id = p.user_id WHERE r.receiver_id = ? AND r.status = 'pending' ORDER BY r.id DESC`, u.id);
  const tabs = [
    { key: "friends", label: "Connections", href: "/connections" },
    { key: "incoming", label: "Requests", href: "/connections?tab=incoming", count: incoming.length },
    { key: "sent", label: "Sent", href: "/connections?tab=sent" },
    { key: "blocked", label: "Blocked", href: "/connections?tab=blocked" },
  ];
  let body: React.ReactNode;
  if (tab === "incoming") {
    body = incoming.length ? incoming.map((p) => (
      <Row key={p.rid} p={p}>
        <ActionForm action={respondRequest}><input type="hidden" name="id" value={p.rid} /><input type="hidden" name="decision" value="decline" /><Submit variant="secondary" size="sm">Decline</Submit></ActionForm>
        <ActionForm action={respondRequest}><input type="hidden" name="id" value={p.rid} /><input type="hidden" name="decision" value="accept" /><Submit size="sm">Accept</Submit></ActionForm>
      </Row>
    )) : <EmptyState icon={<Inbox className="size-6" />} title="No pending requests" text="When someone wants to connect, you'll see it here." />;
  } else if (tab === "sent") {
    const sent = await all<P>(`SELECT ${SEL}, r.id rid, r.created_at at FROM connection_requests r JOIN profiles p ON p.user_id = r.receiver_id JOIN users u ON u.id = p.user_id WHERE r.sender_id = ? AND r.status = 'pending' ORDER BY r.id DESC`, u.id);
    body = sent.length ? sent.map((p) => (
      <Row key={p.rid} p={p}><ActionForm action={withdrawRequest}><input type="hidden" name="id" value={p.rid} /><Submit variant="secondary" size="sm">Withdraw</Submit></ActionForm></Row>
    )) : <EmptyState icon={<Send className="size-6" />} title="No sent requests" text="Requests you send from Discover appear here until they're answered." />;
  } else if (tab === "blocked") {
    const blocked = await all<P>(`SELECT ${SEL}, b.created_at at FROM blocked_users b JOIN profiles p ON p.user_id = b.blocked_id JOIN users u ON u.id = p.user_id WHERE b.blocker_id = ?`, u.id);
    body = blocked.length ? blocked.map((p) => (
      <Row key={p.id} p={p}><ActionForm action={unblockUser}><input type="hidden" name="target" value={p.id} /><Submit variant="secondary" size="sm">Unblock</Submit></ActionForm></Row>
    )) : <EmptyState icon={<Ban className="size-6" />} title="No blocked users" text="People you block can't see you, message you or send requests." />;
  } else {
    const friends = await all<P>(`SELECT ${SEL}, c.created_at at FROM connections c JOIN profiles p ON p.user_id = CASE WHEN c.user_a = ?1 THEN c.user_b ELSE c.user_a END JOIN users u ON u.id = p.user_id
      WHERE (c.user_a = ?1 OR c.user_b = ?1) AND u.status = 'active' ORDER BY c.created_at DESC`, u.id);
    body = friends.length ? friends.map((p) => (
      <Row key={p.id} p={p}>
        <LinkButton href={`/messages?to=${p.id}`} size="sm" variant="secondary">Message</LinkButton>
        <ActionForm action={removeConnection} confirm={`${p.full_name} will be removed from your connections. You can connect again later.`} confirmLabel="Remove"><input type="hidden" name="target" value={p.id} /><Submit variant="ghost" size="sm">Remove</Submit></ActionForm>
      </Row>
    )) : <EmptyState icon={<Users className="size-6" />} title="No connections yet" text="Swipe through Discover to find students who share your interests." action={<LinkButton href="/discover" size="sm">Start discovering</LinkButton>} />;
  }
  return (
    <>
      <PageHeader title="Connections" subtitle="Connections are mutual — both of you have to accept." />
      <Tabs tabs={tabs} active={tab} />
      <div className="space-y-3">{body}</div>
    </>
  );
}
