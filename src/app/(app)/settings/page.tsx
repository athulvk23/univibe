import Link from "next/link";
import { openTesting } from "@/lib/open-testing";
import { ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { list } from "@/lib/utils";
import { DEPARTMENTS, DEGREES } from "@/lib/constants";
import { updateProfile, uploadAvatar, removeAvatar } from "@/app/actions/profile";
import { changePassword, deleteAccount } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { InterestPicker } from "@/components/interest-picker";
import { Avatar, Badge, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata = { title: "My profile" };
export default async function SettingsPage() {
  const u = await requireUser();
  const p = (await get<{ bio: string; interests: string; skills: string; visibility: string; show_in_discover: number }>("SELECT bio, interests, skills, visibility, show_in_discover FROM profiles WHERE user_id = ?", u.id))!;
  const vs = { verified: ["green", "Verified student"], pending: ["amber", "Verification pending"], rejected: ["red", "Verification rejected"], unverified: ["zinc", "Not verified"] }[u.verification_status] as ["green", string];
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="My profile" subtitle="Your email and age are never shown to other students." action={u.verification_status === "verified" ? <Link href={`/profile/${u.id}`} className="text-sm text-brand-700 hover:underline" prefetch={false}>View as others see it</Link> : undefined} />
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <Avatar name={u.full_name} userId={u.id} hasPhoto={!!u.avatar_path} size={72} />
        <div className="flex-1">
          <p className="font-medium">{u.full_name}</p>
          <p className="text-sm text-zinc-500">{u.email} <span className="text-xs">(private)</span></p>
          {!openTesting() && <div className="mt-1 flex items-center gap-2"><Badge tone={vs[0]}><ShieldCheck className="size-3" />{vs[1]}</Badge>{u.verification_status !== "verified" && <Link href="/verify" className="text-xs text-brand-700 underline">Verify now</Link>}</div>}
        </div>
        <div className="flex flex-col gap-2">
          <ActionForm action={uploadAvatar} className="flex items-center gap-2">
            <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required className="w-44 text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-brand-50 file:px-2.5 file:py-1.5 file:text-brand-700" />
            <Submit size="sm" variant="secondary">Upload</Submit>
          </ActionForm>
          {u.avatar_path && <ActionForm action={async () => { "use server"; return removeAvatar(); }}><button className="text-xs text-zinc-500 hover:text-red-600">Remove photo</button></ActionForm>}
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Profile details</h2>
        <ActionForm action={updateProfile} className="space-y-4">
          <Field label="Full name"><Input name="full_name" defaultValue={u.full_name} maxLength={80} required /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Department"><Select name="department" options={DEPARTMENTS} defaultValue={u.department} /></Field>
            <Field label="Degree"><Select name="degree" options={DEGREES} defaultValue={u.degree} /></Field>
          </div>
          <Field label="Academic year"><Select name="academic_year" options={{ 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year", 5: "5th year", 6: "6th year" }} defaultValue={String(u.academic_year)} /></Field>
          <Field label="Introduction"><Textarea name="bio" defaultValue={p.bio} maxLength={280} rows={3} /></Field>
          <Field label="Interests"><InterestPicker initial={list(p.interests)} /></Field>
          <Field label="Skills" hint="Comma-separated, e.g. Python, Figma, Public speaking"><Input name="skills" defaultValue={list(p.skills).join(", ")} maxLength={300} /></Field>
          <h3 className="pt-2 text-sm font-semibold">Privacy</h3>
          <Field label="Who can see my intro, interests and skills"><Select name="visibility" defaultValue={p.visibility} options={{ verified: openTesting() ? "All students" : "All verified students", connections: "Only my connections" }} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="show_in_discover" defaultChecked={!!p.show_in_discover} className="accent-brand-600" />Show me in Discover</label>
          <p className="text-xs text-zinc-500">Mentorship preferences live in <Link href="/mentors?tab=become" className="text-brand-700 underline">Mentorship Hub → Become a mentor</Link>.</p>
          <div className="flex justify-end"><Submit>Save profile</Submit></div>
        </ActionForm>
      </Card>
      <Card className="flex items-center justify-between gap-3 p-6">
        <div><h2 className="font-semibold">Appearance</h2><p className="text-sm text-zinc-500">Premium black or light. Saved on this device.</p></div>
        <ThemeToggle withLabel className="border border-zinc-200 px-4" />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Change password</h2>
        <ActionForm action={changePassword} resetOnSuccess className="grid gap-3 sm:grid-cols-2">
          <Input name="current" type="password" placeholder="Current password" required autoComplete="current-password" />
          <Input name="password" type="password" placeholder="New password" required minLength={8} autoComplete="new-password" />
          <div className="sm:col-span-2 flex justify-end"><Submit variant="secondary" size="sm">Update password</Submit></div>
        </ActionForm>
      </Card>
      <Card className="border-red-200 p-6">
        <h2 className="font-semibold text-red-700">Delete account</h2>
        <p className="mt-1 text-sm text-zinc-600">Permanently deletes your profile, messages, connections, questions and uploads. This cannot be undone.</p>
        <ActionForm action={deleteAccount} confirm="This permanently deletes your profile, messages, connections and uploads. It cannot be undone." confirmLabel="Delete forever" className="mt-3 flex gap-2">
          <Input name="password" type="password" placeholder="Confirm with your password" required className="max-w-xs" />
          <Submit variant="danger" size="sm">Delete account</Submit>
        </ActionForm>
      </Card>
    </div>
  );
}
