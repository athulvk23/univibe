import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { register } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { InterestPicker } from "@/components/interest-picker";
import { DEPARTMENTS, DEGREES, allowedDomains } from "@/lib/constants";
import { collegeEmailProves } from "@/lib/mail";
import { openTesting } from "@/lib/open-testing";

export const metadata = { title: "Create account" };
export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/home");
  const domains = allowedDomains().map((d) => "@" + d).join(", ");
  return (
    <>
      <h1 className="text-xl font-semibold">Join Uni-Verse</h1>
      <p className="mt-1 text-sm text-zinc-500">{openTesting()
        ? "Uni-Verse is in open testing: any email works and you're in straight away."
        : collegeEmailProves()
          ? <>Students with a {domains} email are verified instantly. Others can verify with a college ID.</>
          : "After signing up, verify you're a student by uploading your college ID."}</p>
      <ActionForm action={register} className="mt-6 space-y-4">
        <Field label="Full name"><Input name="full_name" required maxLength={80} autoComplete="name" /></Field>
        <Field label={openTesting() ? "Email" : "College email"} hint="Never shown on your profile."><Input name="email" type="email" required autoComplete="email" /></Field>
        <Field label="Password" hint="At least 8 characters with a letter and a number."><Input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Age" hint="Minimum 17. Never shown publicly."><Input name="age" type="number" min={17} max={99} required /></Field>
          <Field label="Academic year"><Select name="academic_year" options={{ 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year", 5: "5th year", 6: "6th year" }} /></Field>
        </div>
        <Field label="Department"><Select name="department" options={DEPARTMENTS} placeholder="Select department" required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Degree"><Select name="degree" options={DEGREES} placeholder="Select" required /></Field>
          <Field label="Campus"><Select name="campus" options={["Kattankulathur"]} /></Field>
        </div>
        <Field label="Interests"><InterestPicker /></Field>
        <Field label="Short introduction" hint="Max 280 characters."><Textarea name="bio" maxLength={280} rows={3} placeholder="CSE sophomore, into hackathons and filter coffee…" /></Field>
        <label className="flex items-start gap-2 text-sm text-zinc-600">
          <input type="checkbox" name="agree" className="mt-0.5 accent-brand-600" required />
          <span>I agree to the <Link href="/legal/terms" className="text-brand-700 underline">Terms</Link>, <Link href="/legal/privacy" className="text-brand-700 underline">Privacy Policy</Link> and <Link href="/legal/guidelines" className="text-brand-700 underline">Community Guidelines</Link>.</span>
        </label>
        <Submit className="w-full">Create account</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-zinc-500">Already a member? <Link href="/login" className="font-medium text-brand-700 hover:underline">Log in</Link></p>
    </>
  );
}
