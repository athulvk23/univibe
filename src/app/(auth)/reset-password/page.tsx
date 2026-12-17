import { resetPassword } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, Input } from "@/components/ui";

export const metadata = { title: "Choose a new password" };
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <>
      <h1 className="text-xl font-semibold">Choose a new password</h1>
      <ActionForm action={resetPassword} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field label="New password" hint="At least 8 characters with a letter and a number."><Input name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
        <Submit className="w-full">Update password</Submit>
      </ActionForm>
    </>
  );
}
