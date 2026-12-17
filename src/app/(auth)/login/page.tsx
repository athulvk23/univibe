import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { login } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, Input } from "@/components/ui";

export const metadata = { title: "Log in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getCurrentUser()) redirect("/home");
  const { reset } = await searchParams;
  return (
    <>
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-zinc-500">Log in to your Uni-Verse account.</p>
      {reset && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Password updated. Log in with your new password.</p>}
      <ActionForm action={login} className="mt-6 space-y-4">
        <Field label="College email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
        <div className="flex justify-end"><Link href="/forgot-password" className="text-sm text-brand-700 hover:underline">Forgot password?</Link></div>
        <Submit className="w-full">Log in</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-zinc-500">New here? <Link href="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link></p>
    </>
  );
}
