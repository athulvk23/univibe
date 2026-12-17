import { notFound } from "next/navigation";
import { requireVerified } from "@/lib/auth";
import { get, intId } from "@/lib/db";
import { updateQuestion } from "@/app/actions/qa";
import { QuestionForm } from "@/components/question-form";
import { Card, PageHeader } from "@/components/ui";

export default async function EditQuestion({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireVerified();
  const q = await get<{ id: number; title: string; body: string; category: string }>("SELECT id, title, body, category FROM questions WHERE id = ? AND author_id = ?", intId((await params).id), u.id);
  if (!q) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Edit question" />
      <Card className="p-6"><QuestionForm action={updateQuestion} initial={q} submitLabel="Save changes" /></Card>
    </div>
  );
}
