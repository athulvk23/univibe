import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";

const DOCS: Record<string, { title: string; sections: [string, string][] }> = {
  privacy: { title: "Privacy Policy (draft)", sections: [
    ["What we collect", "Your name, college email, password (stored only as a bcrypt hash), age, department, degree, academic year, campus, interests, skills, introduction, optional profile photo and, if you choose ID verification, an image of your student ID."],
    ["How it's used", "To verify you are a student, show your profile to other verified students according to your privacy settings, deliver messages and notifications, and keep the community safe through moderation."],
    ["What's never public", "Your college email, age and ID documents are never shown to other students. ID documents are stored privately and visible only to administrators for verification; each view is audit-logged."],
    ["Messages", "Private messages are visible only to the two participants, and to moderators only when a specific message is reported. Messages are not end-to-end encrypted."],
    ["Your choices", "You can edit your profile, limit details to connections, hide from Discover, block or report users, and permanently delete your account and its data from your profile settings."],
    ["Status", "This is a draft for review. It has not been reviewed by a lawyer and does not yet claim compliance with India's DPDP Act 2023 or any other law."],
  ] },
  terms: { title: "Terms of Service (draft)", sections: [
    ["Eligibility", "Uni-Verse is for currently enrolled SRMIST students aged 17 or over. You must verify your student status to use community features."],
    ["Purpose", "Uni-Verse is a friendship, mentorship and academic community. It is not a dating service; romantic or sexual solicitation is prohibited."],
    ["Your account", "Keep your password secure and provide accurate information. One account per person."],
    ["Content", "You own what you post and are responsible for it. Student advice is personal opinion, not official SRMIST policy. Uni-Verse is an independent project and is not affiliated with or endorsed by SRMIST."],
    ["Enforcement", "We may hide content or suspend or remove accounts that break these terms or the Community Guidelines."],
    ["Status", "Draft for review before launch; not legal advice."],
  ] },
  guidelines: { title: "Community Guidelines", sections: [
    ["Be kind", "Treat everyone with respect. No harassment, bullying, hate speech or discrimination."],
    ["Keep it platonic", "Uni-Verse is for friends, mentors and study partners. No dating requests, flirting at people who haven't welcomed it, or sexual content. Members aged 17 are part of this community."],
    ["Be honest", "Use your real name and accurate academic details. Label opinions as opinions; don't present rumours as official information."],
    ["Protect privacy", "Don't share other people's personal information, screenshots of private chats, or anyone's contact details without consent."],
    ["No spam or scams", "No unsolicited promotions, paid assignment services, referral schemes or phishing."],
    ["Report problems", "Use the Report button on profiles, messages, questions and answers. Block anyone who makes you uncomfortable."],
  ] },
};

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) { return { title: DOCS[(await params).doc]?.title ?? "Legal" }; }
export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const d = DOCS[(await params).doc];
  if (!d) notFound();
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <Logo />
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">{d.title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Last updated December 2026</p>
      <div className="mt-8 space-y-6">{d.sections.map(([h, t]) => <section key={h}><h2 className="font-semibold">{h}</h2><p className="mt-1.5 leading-relaxed text-zinc-700">{t}</p></section>)}</div>
    </div>
  );
}
