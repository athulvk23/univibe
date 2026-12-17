import { requireVerified } from "@/lib/auth";
import { createQuestion } from "@/app/actions/qa";
import { QuestionForm } from "@/components/question-form";
import { Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Ask a question" };
export default async function NewQuestion() {
  await requireVerified();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Ask a question" subtitle="Keep it respectful. Don't share personal contact details publicly." />
      <Card className="p-6"><QuestionForm action={createQuestion} submitLabel="Post question" /></Card>
    </div>
  );
}
