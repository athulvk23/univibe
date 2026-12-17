import { ActionForm, Submit } from "./action-form";
import { Field, Input, Select, Textarea } from "./ui";
import { CATEGORIES } from "@/lib/constants";
import type { ActionResult } from "@/lib/action-result";

export function QuestionForm({ action, initial, submitLabel }: { action: (p: ActionResult | null, f: FormData) => Promise<ActionResult>; initial?: { id: number; title: string; body: string; category: string }; submitLabel: string }) {
  return (
    <ActionForm action={action} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Category"><Select name="category" options={CATEGORIES} defaultValue={initial?.category} placeholder="Choose a category" required /></Field>
      <Field label="Question" hint="Be specific — e.g. “Which elective is better for ML in 5th sem: X or Y?”"><Input name="title" defaultValue={initial?.title} maxLength={150} required /></Field>
      <Field label="Details"><Textarea name="body" defaultValue={initial?.body} rows={7} maxLength={4000} required /></Field>
      <div className="flex justify-end"><Submit>{submitLabel}</Submit></div>
    </ActionForm>
  );
}
