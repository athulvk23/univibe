import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, MessageCircleQuestion, GraduationCap, ShieldCheck, Compass, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui";

const features = [
  { icon: Compass, title: "Swipe to find your people", text: "Flip through verified students who share your interests. Connect with one tap — it clicks when it's mutual." },
  { icon: MessageCircleQuestion, title: "Ask a Senior", text: "Electives, exams, internships, placements — get answers from people who've been there." },
  { icon: GraduationCap, title: "Mentorship Hub", text: "Request a mentor for academics or career goals and keep track of your progress." },
  { icon: Users, title: "Private messaging", text: "Chat one-to-one, only after both of you accept the connection." },
  { icon: ShieldCheck, title: "Students only", text: "College email or ID verification keeps UniVibe a safe, student-only space." },
  { icon: Sparkles, title: "Guidance Hub", text: "Clearly labelled official info and student advice, in one organised place." },
];

export default async function Landing() {
  if (await getCurrentUser()) redirect("/home");
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex gap-2">
          <LinkButton href="/login" variant="ghost" size="sm">Log in</LinkButton>
          <LinkButton href="/register" size="sm">Join UniVibe</LinkButton>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 text-center sm:pt-20">
          <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200">
            Now open for SRMIST · Kattankulathur
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-zinc-900 sm:text-6xl">
            Your Campus, <span className="text-brand-600">Your Community.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-600">
            Make real friends, find seniors who&apos;ve been there, and get guidance that actually helps — with verified students only.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register">Create your profile</LinkButton>
            <LinkButton href="/login" variant="secondary">I already have an account</LinkButton>
          </div>
          <p className="mt-4 text-xs text-zinc-500">UniVibe is for friendship, mentorship and academics — not dating.</p>
        </section>
        <section className="border-t border-zinc-100 bg-zinc-50/60">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-16 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-zinc-200 bg-white p-6">
                <f.icon className="size-6 text-brand-600" />
                <h3 className="mt-4 font-semibold text-zinc-900">{f.title}</h3>
                <p className="mt-1.5 text-sm text-zinc-600">{f.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-8 text-sm text-zinc-500">
        <span>© {new Date().getFullYear()} UniVibe · Independent student project, not an official SRMIST service.</span>
        <span className="flex gap-4"><Link href="/legal/privacy">Privacy</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/guidelines">Guidelines</Link></span>
      </footer>
    </div>
  );
}
