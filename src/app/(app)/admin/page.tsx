import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { all, get, intId } from "@/lib/db";
import { timeAgo } from "@/lib/utils";
import { GUIDANCE_SECTIONS, CATEGORIES } from "@/lib/constants";
import { reviewVerification, setUserStatus, resolveReport, moderateContent, postAnnouncement, createEvent, createOfficialResource, deleteResource } from "@/app/actions/admin";
import { ActionForm, Submit } from "@/components/action-form";
import { Badge, Card, Field, Input, PageHeader, Select, Tabs, Textarea, DemoBadge } from "@/components/ui";

export const metadata = { title: "Admin" };
const n = async (sql: string) => (await get<{ c: number }>(sql))?.c ?? 0;
const Hidden = ({ name, value }: { name: string; value: string | number }) => <input type="hidden" name={name} value={value} />;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab ?? "overview";
  const pending = await n("SELECT count(*) c FROM student_verifications WHERE status = 'pending'");
  const openReports = await n("SELECT count(*) c FROM reports WHERE status = 'open'");
  const tabs = [
    { key: "overview", label: "Overview", href: "/admin" },
    { key: "verifications", label: "Verifications", href: "/admin?tab=verifications", count: pending },
    { key: "users", label: "Users", href: "/admin?tab=users" },
    { key: "reports", label: "Reports", href: "/admin?tab=reports", count: openReports },
    { key: "content", label: "Q&A moderation", href: "/admin?tab=content" },
    { key: "publish", label: "Publish", href: "/admin?tab=publish" },
    { key: "audit", label: "Audit log", href: "/admin?tab=audit" },
  ];
  let body: React.ReactNode;

  if (tab === "verifications") {
    const rows = await all<{ id: number; user_id: string; document_path: string | null; created_at: string; full_name: string; email: string; department: string; academic_year: number }>(
      `SELECT v.id, v.user_id, v.created_at, v.document_path, p.full_name, u.email, p.department, p.academic_year FROM student_verifications v JOIN profiles p ON p.user_id = v.user_id JOIN users u ON u.id = v.user_id WHERE v.status = 'pending' ORDER BY v.id`);
    body = rows.length === 0 ? <p className="text-sm text-zinc-500">No pending ID verifications. 🎉</p> : rows.map((r) => (
      <Card key={r.id} className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">{r.full_name}</p><p className="text-sm text-zinc-500">{r.email} · {r.department} · Year {r.academic_year} · submitted {timeAgo(r.created_at)}</p></div>
          {r.document_path ? <a href={`/api/admin/doc/${r.id}`} target="_blank" rel="noopener" className="text-sm font-medium text-brand-700 underline">View ID document</a> : <span className="text-sm text-zinc-500">No document (demo)</span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionForm action={reviewVerification}><Hidden name="id" value={r.id} /><Hidden name="decision" value="approve" /><Submit size="sm">Approve</Submit></ActionForm>
          <ActionForm action={reviewVerification} className="flex flex-1 gap-2"><Hidden name="id" value={r.id} /><Hidden name="decision" value="reject" />
            <Input name="note" placeholder="Reason for rejection (sent to student)" className="py-1.5" /><Submit size="sm" variant="danger">Reject</Submit></ActionForm>
        </div>
      </Card>
    ));
  } else if (tab === "users") {
    const users = await all<{ id: string; email: string; role: string; status: string; is_demo: number; created_at: string; full_name: string; verification_status: string }>(
      `SELECT u.id, u.email, u.role, u.status, u.is_demo, u.created_at, p.full_name, p.verification_status FROM users u JOIN profiles p ON p.user_id = u.id
       ${sp.q ? "WHERE p.full_name ILIKE ?1 OR u.email ILIKE ?1" : ""} ORDER BY u.created_at DESC LIMIT 200`, ...(sp.q ? [`%${sp.q}%`] : []));
    body = (
      <>
        <form className="mb-3"><Hidden name="tab" value="users" /><Input name="q" defaultValue={sp.q} placeholder="Search name or email" /></form>
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-500"><tr><th className="p-3">Student</th><th className="p-3">Verification</th><th className="p-3">Status</th><th className="p-3">Joined</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3"><p className="flex items-center gap-1.5 font-medium">{u.full_name}{!!u.is_demo && <DemoBadge />}{u.role === "admin" && <Badge tone="zinc">Admin</Badge>}</p><p className="text-xs text-zinc-500">{u.email}</p></td>
                  <td className="p-3"><Badge tone={u.verification_status === "verified" ? "green" : u.verification_status === "pending" ? "amber" : "zinc"}>{u.verification_status}</Badge></td>
                  <td className="p-3"><Badge tone={u.status === "active" ? "green" : "red"}>{u.status}</Badge></td>
                  <td className="p-3 text-zinc-500">{timeAgo(u.created_at)}</td>
                  <td className="p-3">{u.role !== "admin" && (
                    <div className="flex justify-end gap-2">
                      {u.status !== "active" && <ActionForm action={setUserStatus}><Hidden name="user_id" value={u.id} /><Hidden name="status" value="active" /><Submit size="sm" variant="secondary">Reactivate</Submit></ActionForm>}
                      {u.status === "active" && <ActionForm action={setUserStatus} confirm={`Suspend ${u.full_name}?`}><Hidden name="user_id" value={u.id} /><Hidden name="status" value="suspended" /><Submit size="sm" variant="secondary">Suspend</Submit></ActionForm>}
                      {u.status !== "removed" && <ActionForm action={setUserStatus} confirm={`Remove ${u.full_name} from Uni-Verse?`}><Hidden name="user_id" value={u.id} /><Hidden name="status" value="removed" /><Submit size="sm" variant="danger">Remove</Submit></ActionForm>}
                    </div>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </>
    );
  } else if (tab === "reports") {
    const reports = await all<{ id: number; target_type: string; target_id: string; reason: string; details: string; status: string; created_at: string; reporter: string }>(
      `SELECT r.*, p.full_name reporter FROM reports r JOIN profiles p ON p.user_id = r.reporter_id ORDER BY r.status = 'open' DESC, r.id DESC LIMIT 100`);
    const previewOf = async (t: string, id: string) => {
      if (t === "message") return (await get<{ body: string }>("SELECT body FROM messages WHERE id = ?", intId(id)))?.body;
      if (t === "question") return (await get<{ title: string }>("SELECT title FROM questions WHERE id = ?", intId(id)))?.title;
      if (t === "answer") return (await get<{ body: string }>("SELECT body FROM answers WHERE id = ?", intId(id)))?.body;
      return (await get<{ full_name: string }>("SELECT full_name FROM profiles WHERE user_id = ?", id))?.full_name;
    };
    const previews = await Promise.all(reports.map((r) => previewOf(r.target_type, r.target_id)));
    const senders = await Promise.all(reports.map((r) => r.target_type === "message"
      ? get<{ sender_id: string }>("SELECT sender_id FROM messages WHERE id = ?", intId(r.target_id)) : Promise.resolve(undefined)));
    body = reports.length === 0 ? <p className="text-sm text-zinc-500">No reports.</p> : reports.map((r, i) => (
      <Card key={r.id} className="p-5">
        <div className="flex flex-wrap items-center gap-2"><Badge tone={r.status === "open" ? "red" : "zinc"}>{r.status}</Badge><Badge tone="zinc">{r.target_type}</Badge><span className="text-sm font-medium">{r.reason}</span><span className="ml-auto text-xs text-zinc-500">by {r.reporter} · {timeAgo(r.created_at)}</span></div>
        <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700">{previews[i] ?? <i>Content deleted</i>}</p>
        {r.details && <p className="mt-2 text-sm text-zinc-600">“{r.details}”</p>}
        {r.status === "open" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {(r.target_type === "question" || r.target_type === "answer") && <ActionForm action={moderateContent}><Hidden name="type" value={r.target_type} /><Hidden name="id" value={r.target_id} /><Hidden name="status" value="hidden" /><Submit size="sm" variant="danger">Hide content</Submit></ActionForm>}
            {r.target_type === "user" && <ActionForm action={setUserStatus}><Hidden name="user_id" value={r.target_id} /><Hidden name="status" value="suspended" /><Submit size="sm" variant="danger">Suspend user</Submit></ActionForm>}
            {r.target_type === "message" && (() => { const s = senders[i]; return s ? <ActionForm action={setUserStatus}><Hidden name="user_id" value={s.sender_id} /><Hidden name="status" value="suspended" /><Submit size="sm" variant="danger">Suspend sender</Submit></ActionForm> : null; })()}
            <ActionForm action={resolveReport}><Hidden name="id" value={r.id} /><Hidden name="status" value="resolved" /><Submit size="sm">Mark resolved</Submit></ActionForm>
            <ActionForm action={resolveReport}><Hidden name="id" value={r.id} /><Hidden name="status" value="dismissed" /><Submit size="sm" variant="ghost">Dismiss</Submit></ActionForm>
          </div>
        )}
      </Card>
    ));
  } else if (tab === "content") {
    const qs = await all<{ id: number; title: string; category: string; status: string; created_at: string; full_name: string }>(
      "SELECT q.id, q.title, q.category, q.status, q.created_at, p.full_name FROM questions q JOIN profiles p ON p.user_id = q.author_id ORDER BY q.id DESC LIMIT 100");
    body = (
      <Card className="divide-y divide-zinc-100">
        {qs.map((q) => (
          <div key={q.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1"><Link href={`/ask/${q.id}`} className="font-medium hover:text-brand-700">{q.title}</Link><p className="text-xs text-zinc-500">{CATEGORIES[q.category]} · {q.full_name} · {timeAgo(q.created_at)}</p></div>
            <Badge tone={q.status === "visible" ? "green" : "red"}>{q.status}</Badge>
            <ActionForm action={moderateContent}><Hidden name="type" value="question" /><Hidden name="id" value={q.id} /><Hidden name="status" value={q.status === "visible" ? "hidden" : "visible"} />
              <Submit size="sm" variant="secondary">{q.status === "visible" ? "Hide" : "Restore"}</Submit></ActionForm>
          </div>
        ))}
      </Card>
    );
  } else if (tab === "publish") {
    const resources = await all<{ id: number; title: string; source_type: string; section: string }>("SELECT id, title, source_type, section FROM resources ORDER BY id DESC LIMIT 50");
    body = (
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5"><h2 className="mb-3 font-semibold">Platform announcement</h2>
          <ActionForm action={postAnnouncement} resetOnSuccess className="space-y-3"><Input name="title" placeholder="Title" required /><Textarea name="body" rows={3} placeholder="Message to all students" required /><Submit size="sm">Send to everyone</Submit></ActionForm></Card>
        <Card className="p-5"><h2 className="mb-3 font-semibold">Add event</h2>
          <ActionForm action={createEvent} resetOnSuccess className="space-y-3"><Input name="title" placeholder="Event title" required /><Input name="organizer" placeholder="Organiser (club/department)" required />
            <div className="grid grid-cols-2 gap-2"><Input name="location" placeholder="Location" required /><Input name="starts_at" type="datetime-local" required /></div>
            <Textarea name="description" rows={2} placeholder="Description" /><Submit size="sm">Add event</Submit></ActionForm></Card>
        <Card className="p-5"><h2 className="mb-3 font-semibold">Official guidance entry</h2>
          <ActionForm action={createOfficialResource} resetOnSuccess className="space-y-3"><Select name="section" options={GUIDANCE_SECTIONS} placeholder="Section" required /><Input name="title" placeholder="Title" required />
            <Textarea name="body" rows={3} placeholder="Summary of the official information" required /><Field label="Official source (required)" hint="Only publish information you've confirmed from an official SRMIST source."><Input name="url" type="url" placeholder="https://www.srmist.edu.in/…" required /></Field><Submit size="sm">Publish as official</Submit></ActionForm></Card>
        <Card className="p-5"><h2 className="mb-3 font-semibold">Guidance entries</h2>
          <div className="divide-y divide-zinc-100">{resources.map((r) => (
            <div key={r.id} className="flex items-center gap-2 py-2 text-sm"><Badge tone={r.source_type === "official" ? "green" : "brand"}>{r.source_type}</Badge><span className="min-w-0 flex-1 truncate">{r.title}</span>
              <ActionForm action={deleteResource} confirm="Delete this entry?"><Hidden name="id" value={r.id} /><button className="text-xs text-zinc-500 hover:text-red-600">Delete</button></ActionForm></div>))}</div></Card>
      </div>
    );
  } else if (tab === "audit") {
    const logs = await all<{ id: number; action: string; target: string; details: string; created_at: string; full_name: string | null }>(
      "SELECT l.*, p.full_name FROM admin_audit_logs l LEFT JOIN profiles p ON p.user_id = l.admin_id ORDER BY l.id DESC LIMIT 200");
    body = <Card className="divide-y divide-zinc-100 text-sm">{logs.length === 0 ? <p className="p-4 text-zinc-500">No admin actions yet.</p> : logs.map((l) => (
      <div key={l.id} className="flex flex-wrap gap-2 p-3"><span className="font-medium">{l.full_name ?? "Deleted admin"}</span><Badge tone="zinc">{l.action}</Badge><span className="text-zinc-600">{l.target}</span>{l.details && <span className="text-zinc-500">“{l.details}”</span>}<span className="ml-auto text-xs text-zinc-400">{timeAgo(l.created_at)}</span></div>))}</Card>;
  } else {
    const stats = [
      ["Students", await n("SELECT count(*) c FROM users WHERE role = 'student' AND status <> 'removed'")],
      ["Verified", await n("SELECT count(*) c FROM profiles WHERE verification_status = 'verified'")],
      ["New this week", await n("SELECT count(*) c FROM users WHERE created_at > (now() - interval '7 days')")],
      ["Connections", await n("SELECT count(*) c FROM connections")],
      ["Messages (7d)", await n("SELECT count(*) c FROM messages WHERE created_at > (now() - interval '7 days')")],
      ["Questions", await n("SELECT count(*) c FROM questions")],
      ["Active mentorships", await n("SELECT count(*) c FROM mentorship_requests WHERE status = 'accepted'")],
      ["Open reports", openReports],
    ] as const;
    body = (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, v]) => <Card key={label} className="p-4"><p className="text-xs font-medium text-zinc-500">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p></Card>)}
        {pending > 0 && <Link href="/admin?tab=verifications" className="col-span-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:col-span-4">{pending} ID verification{pending > 1 ? "s" : ""} waiting for review →</Link>}
      </div>
    );
  }
  return (<><PageHeader title="Admin dashboard" subtitle="Moderation, verification and platform management. All actions are audit-logged." /><Tabs tabs={tabs} active={tab} /><div className="space-y-3">{body}</div></>);
}
