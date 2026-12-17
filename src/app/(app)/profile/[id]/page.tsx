import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { GraduationCap, Lock, Ban } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { get } from "@/lib/db";
import { list, yearLabel } from "@/lib/utils";
import { isBlockedEither, isConnected } from "@/lib/social";
import { blockUser, removeConnection } from "@/app/actions/social";
import { ActionForm } from "@/components/action-form";
import { ConnectButton } from "@/components/connect-button";
import { ReportButton } from "@/components/report-button";
import { Avatar, Badge, Card, DemoBadge } from "@/components/ui";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireVerified();
  const { id } = await params;
  if (id === me.id) redirect("/settings");
  if (await isBlockedEither(me.id, id)) notFound();
  const p = await get<{ full_name: string; department: string; degree: string; academic_year: number; campus: string; bio: string; interests: string; skills: string; avatar_path: string | null; visibility: string; is_demo: number }>(
    `SELECT p.*, u.is_demo FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ? AND u.status = 'active' AND u.role = 'student' AND p.verification_status = 'verified'`, id);
  if (!p) notFound();
  const connected = await isConnected(me.id, id);
  const canSeeDetails = connected || p.visibility === "verified" || me.role === "admin";
  const mentor = await get<{ headline: string; areas: string; availability: string }>("SELECT headline, areas, availability FROM mentorship_profiles WHERE user_id = ? AND is_active = 1", id);
  const status = connected ? "connected"
    : await get("SELECT 1 FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", me.id, id) ? "sent"
    : await get("SELECT 1 FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", id, me.id) ? "received" : "none";
  const mine = new Set(list((await get<{ interests: string }>("SELECT interests FROM profiles WHERE user_id = ?", me.id))?.interests));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-brand-200 via-brand-100 to-brand-50" />
        <div className="px-6 pb-6">
          <Avatar name={p.full_name} userId={id} hasPhoto={!!p.avatar_path} size={96} className="-mt-12 ring-4 ring-surface" />
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-semibold">{p.full_name}{!!p.is_demo && <DemoBadge />}</h1>
              <p className="text-sm text-zinc-500">{p.degree} · {p.department} · {yearLabel(p.academic_year)}</p>
              <p className="text-sm text-zinc-500">SRMIST · {p.campus}</p>
            </div>
            <div className="w-44"><ConnectButton target={id} status={status} /></div>
          </div>
          {canSeeDetails ? (
            <>
              {p.bio && <p className="mt-4 text-zinc-700">{p.bio}</p>}
              <h2 className="mt-5 text-sm font-semibold text-zinc-900">Interests</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">{list(p.interests).map((i) => <Badge key={i} tone={mine.has(i) ? "brand" : "zinc"}>{i}</Badge>)}</div>
              {list(p.skills).length > 0 && (<><h2 className="mt-4 text-sm font-semibold text-zinc-900">Skills</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">{list(p.skills).map((i) => <Badge key={i} tone="zinc">{i}</Badge>)}</div></>)}
            </>
          ) : <p className="mt-4 flex items-center gap-2 text-sm text-zinc-500"><Lock className="size-4" />{p.full_name.split(" ")[0]} shares profile details with connections only.</p>}
        </div>
      </Card>
      {mentor && (
        <Card className="p-5">
          <p className="flex items-center gap-2 font-medium"><GraduationCap className="size-5 text-brand-600" />Open to mentoring</p>
          <p className="mt-1 text-sm text-zinc-700">{mentor.headline}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{list(mentor.areas).map((a) => <Badge key={a}>{a}</Badge>)}</div>
          {mentor.availability && <p className="mt-2 text-xs text-zinc-500">Availability: {mentor.availability}</p>}
          <Link href={`/mentors?request=${id}`} className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">Request mentorship →</Link>
        </Card>
      )}
      <div className="flex flex-wrap items-center gap-4 px-1">
        {connected && <ActionForm action={removeConnection} confirm="This person will be removed from your connections." confirmLabel="Remove"><input type="hidden" name="target" value={id} /><button className="text-xs text-zinc-500 hover:text-zinc-800">Remove connection</button></ActionForm>}
        <ActionForm action={blockUser} confirm={`${p.full_name} won't be able to find you, see your profile or message you.`} confirmLabel="Block">
          <input type="hidden" name="target" value={id} /><input type="hidden" name="redirect" value="1" />
          <button className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600"><Ban className="size-3.5" />Block</button>
        </ActionForm>
        <ReportButton type="user" id={id} />
      </div>
    </div>
  );
}
