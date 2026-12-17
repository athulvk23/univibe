import { redirect } from "next/navigation";
import { MailCheck, IdCard, Clock, XCircle, CheckCircle2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { allowedDomains } from "@/lib/constants";
import { collegeEmailProves, realEmail, testMailboxEnabled } from "@/lib/mail";
import { openTesting, verifyForTesting } from "@/lib/open-testing";
import { submitIdVerification } from "@/app/actions/profile";
import { resendVerification } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Card, PageHeader, LinkButton } from "@/components/ui";

export const metadata = { title: "Verification" };
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  if (u.verification_status === "verified" && !sp.done) redirect("/home");
  // Accounts made before open testing was switched on get in too.
  if (openTesting() && u.verification_status !== "verified" && u.role !== "admin") { await verifyForTesting(u.id); redirect("/home"); }
  const collegeDomain = allowedDomains().includes(u.email.split("@")[1]?.toLowerCase() ?? "");
  const domainOk = collegeDomain && collegeEmailProves();
  const showTestMailbox = !realEmail() && testMailboxEnabled();
  const last = await get<{ status: string; review_note: string | null }>(
    "SELECT status, review_note FROM student_verifications WHERE user_id = ? AND method = 'id_card' ORDER BY id DESC LIMIT 1", u.id);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Verify you're a student" subtitle="Uni-Verse is for verified students only. This keeps everyone safe." />
      {sp.error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">That verification link is invalid or expired. Request a new one below.</p>}
      {u.verification_status === "verified" && (
        <Card className="mb-4 flex items-center gap-3 p-5"><CheckCircle2 className="size-6 text-emerald-600" />
          <div className="flex-1"><p className="font-medium">You&apos;re verified</p><p className="text-sm text-zinc-500">All student features are unlocked.</p></div>
          <LinkButton href="/discover" size="sm">Start discovering</LinkButton></Card>
      )}
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex gap-3"><MailCheck className="size-6 shrink-0 text-brand-600" />
            <div className="flex-1">
              <p className="font-medium">Step 1 · Confirm your email</p>
              {u.email_verified_at ? <p className="mt-1 text-sm text-emerald-700">Email confirmed.</p> : (
                <>
                  <p className="mt-1 text-sm text-zinc-500">We sent a link to your email. {showTestMailbox && <>While Uni-Verse is in testing, open your <a className="text-brand-700 underline" href="/dev/mailbox">test mailbox</a> to find it.</>}</p>
                  <form action={async () => { "use server"; await resendVerification(); }} className="mt-3"><Submit size="sm" variant="secondary">Resend email</Submit></form>
                </>
              )}
              {u.email_verified_at && !domainOk && u.verification_status !== "verified" && (
                <p className="mt-2 text-sm text-zinc-500">{collegeDomain
                  ? "For now, every student verifies with their college ID — please upload it below."
                  : <>Your email isn&apos;t a recognised college domain ({allowedDomains().map((d) => "@" + d).join(", ")}), so please verify with your college ID below.</>}</p>
              )}
            </div>
          </div>
        </Card>
        {u.verification_status !== "verified" && !domainOk && (
          <Card className="p-5">
            <div className="flex gap-3"><IdCard className="size-6 shrink-0 text-brand-600" />
              <div className="flex-1">
                <p className="font-medium">Step 2 · Verify with your college ID</p>
                {u.verification_status === "pending" ? (
                  <p className="mt-2 flex items-center gap-2 text-sm text-amber-700"><Clock className="size-4" />Under review. We&apos;ll notify you when it&apos;s done.</p>
                ) : (
                  <>
                    {u.verification_status === "rejected" && <p className="mt-2 flex items-center gap-2 text-sm text-red-700"><XCircle className="size-4" />Previous request rejected{last?.review_note ? `: ${last.review_note}` : "."} You can resubmit.</p>}
                    <p className="mt-1 text-sm text-zinc-500">Upload a photo or PDF of your SRMIST ID card. It&apos;s stored privately, seen only by admins, and never shared.</p>
                    <ActionForm action={submitIdVerification} className="mt-3 flex flex-wrap items-center gap-3">
                      <input type="file" name="document" accept="image/jpeg,image/png,image/webp,application/pdf" required className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-brand-700" />
                      <Submit size="sm">Submit for review</Submit>
                    </ActionForm>
                  </>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
