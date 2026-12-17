import Link from "next/link";
import { forgotPassword } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, Input } from "@/components/ui";

export const metadata = { title: "Forgot password" };
export default function ForgotPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Reset your password</h1>
      <p className="mt-1 text-sm text-zinc-500">We&apos;ll email you a link that works for one hour.</p>
      <ActionForm action={forgotPassword} className="mt-6 space-y-4" resetOnSuccess>
        <Field label="College email"><Input name="email" type="email" required /></Field>
        <Submit className="w-full">Send reset link</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm"><Link href="/login" className="text-brand-700 hover:underline">Back to log in</Link></p>
    </>
  );
}
