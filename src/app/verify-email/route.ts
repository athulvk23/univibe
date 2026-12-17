import { NextResponse, type NextRequest } from "next/server";
import { consumeToken } from "@/lib/auth";
import { get, run, tx } from "@/lib/db";
import { allowedDomains } from "@/lib/constants";
import { notify } from "@/lib/notify";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const userId = consumeToken(token, "verify_email");
  if (!userId) return NextResponse.redirect(new URL("/verify?error=link", req.url));
  const u = get<{ email: string }>("SELECT email FROM users WHERE id = ?", userId)!;
  const domain = u.email.split("@")[1]?.toLowerCase();
  tx(() => {
    run("UPDATE users SET email_verified_at = datetime('now') WHERE id = ?", userId);
    if (domain && allowedDomains().includes(domain)) {
      run("UPDATE profiles SET verification_status = 'verified' WHERE user_id = ?", userId);
      run("INSERT INTO student_verifications (user_id, method, status, reviewed_at) VALUES (?, 'email', 'approved', datetime('now'))", userId);
      notify(userId, "verification", "You're verified!", "Your college email confirmed you as a student. Welcome to UniVibe.", "/home");
    }
  });
  return NextResponse.redirect(new URL("/verify?done=1", req.url));
}
