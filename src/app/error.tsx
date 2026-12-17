"use client";
import { Button } from "@/components/ui";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="mt-2 text-zinc-500">Please try again. If it keeps happening, let us know.</p>
        <Button onClick={reset} className="mt-6">Try again</Button></div>
    </div>
  );
}
