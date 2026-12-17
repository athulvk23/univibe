import { LinkButton } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div><p className="text-sm font-semibold text-brand-600">404</p><h1 className="mt-2 text-2xl font-semibold">This page isn&apos;t here</h1>
        <p className="mt-2 text-zinc-500">It may have been removed, or you may not have access.</p>
        <LinkButton href="/" className="mt-6">Go home</LinkButton></div>
    </div>
  );
}
