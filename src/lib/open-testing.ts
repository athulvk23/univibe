import { get, run, tx } from "./db";

/** Temporary tester mode (env OPEN_TESTING=1): every account is verified as soon as it exists, with no
 *  email or ID check. Anyone with the link can join, so turn it off before the real launch. */
export const openTesting = () => process.env.OPEN_TESTING === "1";

export async function verifyForTesting(userId: string) {
  await tx(async () => {
    await run("UPDATE users SET email_verified_at = coalesce(email_verified_at, now()) WHERE id = ?", userId);
    await run("UPDATE profiles SET verification_status = 'verified' WHERE user_id = ?", userId);
    if (!(await get("SELECT 1 FROM student_verifications WHERE user_id = ? AND status = 'approved'", userId)))
      await run("INSERT INTO student_verifications (user_id, method, status, review_note, reviewed_at) VALUES (?, 'email', 'approved', 'Open testing', now())", userId);
  });
}
