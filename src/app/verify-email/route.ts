import { NextResponse, type NextRequest } from "next/server";
import { consumeToken } from "@/lib/auth";
import { get, run, tx } from "@/lib/db";
import { allowedDomains } from "@/lib/constants";
import { notify } from "@/lib/notify";
import { appUrl, collegeEmailProves } from "@/lib/mail";

export async function GET(req: NextRequest) {
  const base = await appUrl(); // keeps visitors on the host they came from
  const userId = await consumeToken(req.nextUrl.searchParams.get("token") || "", "verify_email");
  if (!userId) return NextResponse.redirect(new URL("/verify?error=link", base));
  const u = (await get<{ email: string }>("SELECT email FROM users WHERE id = ?", userId))!;
  const domain = u.email.split("@")[1]?.toLowerCase();
  // In production without real email delivery, students verify with their ID instead.
  const domainProves = !!domain && allowedDomains().includes(domain) && collegeEmailProves();
  await tx(async () => {
    await run("UPDATE users SET email_verified_at = now() WHERE id = ?", userId);
    if (domainProves) {
      await run("UPDATE profiles SET verification_status = 'verified' WHERE user_id = ?", userId);
      await run("INSERT INTO student_verifications (user_id, method, status, reviewed_at) VALUES (?, 'email', 'approved', now())", userId);
      await notify(userId, "verification", "You're verified!", "Your college email confirmed you as a student. Welcome to Uni-Verse.", "/home");
    }
  });
  return NextResponse.redirect(new URL("/verify?done=1", base));
}
