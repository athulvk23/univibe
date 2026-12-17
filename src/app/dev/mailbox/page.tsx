import { notFound, redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { testMailboxEnabled } from "@/lib/mail";
import { Logo } from "@/components/logo";

export const metadata = { title: "Dev mailbox" };
export const dynamic = "force-dynamic";
/** Test mailbox: shows emails the app would have sent, until real email (SMTP) is set up. Off in production unless
 *  ENABLE_TEST_MAILBOX=1. Students see only their own mail; admins see all. */
export default async function Mailbox() {
  if (!testMailboxEnabled()) notFound();
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const mails = me.role === "admin"
    ? await all<{ id: number; to_email: string; subject: string; body: string; created_at: string }>("SELECT * FROM dev_mailbox ORDER BY id DESC LIMIT 50")
    : await all<{ id: number; to_email: string; subject: string; body: string; created_at: string }>("SELECT * FROM dev_mailbox WHERE lower(to_email) = lower(?) ORDER BY id DESC LIMIT 20", me.email);
  const linkify = (s: string) => s.split(/(https?:\/\/\S+)/).map((p, i) => (p.startsWith("http") ? <a key={i} href={p} className="text-brand-700 underline break-all">{p}</a> : p));
  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <Logo />
      <h1 className="mt-6 text-2xl font-semibold">Test mailbox</h1>
      <p className="mt-1 text-sm text-zinc-500">Uni-Verse is in testing, so emails appear here instead of your real inbox.</p>
      <div className="mt-6 space-y-3">
        {mails.length === 0 && <p className="text-sm text-zinc-500">No emails yet.</p>}
        {mails.map((m) => (
          <div key={m.id} className="rounded-2xl border border-zinc-200 bg-surface p-4">
            <p className="text-xs text-zinc-500">To {m.to_email} · {m.created_at} UTC</p>
            <p className="mt-1 font-medium">{m.subject}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700">{linkify(m.body)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
