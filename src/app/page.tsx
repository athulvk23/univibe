import Link from "next/link";
import Image from "next/image";
import logo from "../../public/brand/logo.png";
import { redirect } from "next/navigation";
import { Users, MessageCircleQuestion, GraduationCap, ShieldCheck, Compass, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { openTesting } from "@/lib/open-testing";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

const features = (open: boolean) => [
  { icon: Compass, title: "Swipe to find your people", text: `Flip through ${open ? "" : "verified "}students who share your interests. Connect with one tap — it clicks when it's mutual.` },
  { icon: MessageCircleQuestion, title: "Ask a Senior", text: "Electives, exams, internships, placements — get answers from people who've been there." },
  { icon: GraduationCap, title: "Mentorship Hub", text: "Request a mentor for academics or career goals and keep track of your progress." },
  { icon: Users, title: "Private messaging", text: "Chat one-to-one, only after both of you accept the connection." },
  open
    ? { icon: ShieldCheck, title: "Safe and respectful", text: "Block, report and admin moderation keep Uni-Verse friendly. Friendship first, never dating." }
    : { icon: ShieldCheck, title: "Students only", text: "College email or ID verification keeps Uni-Verse a safe, student-only space." },
  { icon: Sparkles, title: "Guidance Hub", text: "Clearly labelled official info and student advice, in one organised place." },
];

export default async function Landing() {
  if (await getCurrentUser()) redirect("/home");
  const open = openTesting();
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 pb-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <Logo />
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <LinkButton href="/login" variant="ghost" size="sm">Log in</LinkButton>
          <LinkButton href="/register" size="sm">Join<span className="hidden sm:inline"> Uni-Verse</span></LinkButton>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 text-center sm:pt-20">
          <Image src={logo} alt="Uni-Verse logo" priority className="mx-auto mb-6 h-24 w-auto drop-shadow-[0_8px_32px_rgba(139,92,246,0.45)] sm:h-28" />
          <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200">
            Now open for SRMIST · Kattankulathur
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-zinc-900 sm:text-6xl">
            Your Campus, <span className="bg-gradient-to-r from-brand-500 via-brand-400 to-brand-700 bg-clip-text text-transparent">Your Community.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-600">
            Make real friends, find seniors who&apos;ve been there, and get guidance that actually helps — {open ? "with fellow SRMIST students." : "with verified students only."}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register">Create your profile</LinkButton>
            <LinkButton href="/login" variant="secondary">I already have an account</LinkButton>
          </div>
          <div className="mx-auto mt-8 flex max-w-md flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-zinc-500">
            <span>{open ? "✓ For SRMIST students" : "✓ Verified students only"}</span><span>✓ Friendship first, never dating</span><span>✓ Free</span>
          </div>
        </section>
        <section className="border-t border-zinc-100">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-16 sm:grid-cols-2 lg:grid-cols-3">
            {features(open).map((f) => (
              <div key={f.title} className="rounded-2xl border border-zinc-200 bg-surface p-6 transition hover:-translate-y-0.5 hover:border-brand-200">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><f.icon className="size-5" /></span>
                <h3 className="mt-4 font-semibold text-zinc-900">{f.title}</h3>
                <p className="mt-1.5 text-sm text-zinc-600">{f.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-8 text-sm text-zinc-500">
        <span>© {new Date().getFullYear()} Uni-Verse · Independent student project, not an official SRMIST service.</span>
        <span className="flex gap-4"><Link href="/legal/privacy">Privacy</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/guidelines">Guidelines</Link></span>
      </footer>
    </div>
  );
}
