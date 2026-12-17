"use client";
import { useState } from "react";
import { Flag } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { Select, Textarea } from "./ui";
import { report } from "@/app/actions/social";
import { REPORT_REASONS } from "@/lib/constants";

export function ReportButton({ type, id, label = "Report" }: { type: "user" | "message" | "question" | "answer"; id: string | number; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600">
        <Flag className="size-3.5" />{label}
      </button>
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="animate-pop w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Report {type}</h2>
            <p className="mt-1 text-sm text-zinc-500">Reports are confidential and reviewed by moderators.</p>
            <ActionForm action={report} onSuccess={() => setOpen(false)} className="mt-4 space-y-3">
              <input type="hidden" name="target_type" value={type} />
              <input type="hidden" name="target_id" value={String(id)} />
              <Select name="reason" options={REPORT_REASONS} placeholder="Choose a reason" required />
              <Textarea name="details" rows={3} maxLength={1000} placeholder="Anything else we should know? (optional)" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="px-3 text-sm text-zinc-600">Cancel</button>
                <Submit variant="danger" size="sm">Submit report</Submit>
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </>
  );
}
