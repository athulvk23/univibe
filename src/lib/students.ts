import { all } from "./db";
import { list } from "./utils";
import { NOT_BLOCKED } from "./social";

export type Student = {
  id: string; is_demo: number; full_name: string; department: string; degree: string; academic_year: number; bio: string;
  interests: string[]; skills: string[]; has_photo: boolean; is_mentor: boolean; private: boolean; shared: string[];
};
type Row = Omit<Student, "interests" | "skills" | "has_photo" | "is_mentor" | "private" | "shared"> & {
  interests: string; skills: string; avatar_path: string | null; is_mentor: number | null; visibility: string;
};

export async function findStudents(meId: string, myInterests: string[], opts: { deck?: boolean; q?: string; department?: string; degree?: string; year?: string; interest?: string; skill?: string; mentor?: boolean; limit?: number } = {}): Promise<Student[]> {
  const where = [`u.id <> ?`, `u.status = 'active'`, `u.role = 'student'`, `p.verification_status = 'verified'`, `p.show_in_discover = 1`, NOT_BLOCKED];
  const params: (string | number)[] = [meId, meId, meId];
  if (opts.deck) {
    where.push(`u.id NOT IN (SELECT target_id FROM swipe_passes WHERE user_id = ?)`,
      `u.id NOT IN (SELECT receiver_id FROM connection_requests WHERE sender_id = ? AND status IN ('pending','declined'))`,
      `u.id NOT IN (SELECT user_b FROM connections WHERE user_a = ? UNION SELECT user_a FROM connections WHERE user_b = ?)`);
    params.push(meId, meId, meId, meId);
  }
  if (opts.q) { where.push(`(p.full_name ILIKE ? OR (p.visibility = 'verified' AND p.bio ILIKE ?))`); params.push(`%${opts.q}%`, `%${opts.q}%`); }
  if (opts.department) { where.push(`p.department = ?`); params.push(opts.department); }
  if (opts.degree) { where.push(`p.degree = ?`); params.push(opts.degree); }
  if (opts.year) { where.push(`p.academic_year = ?`); params.push(Number(opts.year)); }
  if (opts.interest) { where.push(`EXISTS (SELECT 1 FROM jsonb_array_elements_text(p.interests::jsonb) v(value) WHERE v.value = ?)`); params.push(opts.interest); }
  if (opts.skill) { where.push(`p.visibility = 'verified' AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(p.skills::jsonb) v(value) WHERE lower(v.value) LIKE ?)`); params.push(`%${opts.skill.toLowerCase()}%`); }
  if (opts.mentor) where.push(`m.user_id IS NOT NULL`);
  const rows = await all<Row>(
    `SELECT u.id, u.is_demo, p.full_name, p.department, p.degree, p.academic_year, p.bio, p.interests, p.skills, p.avatar_path, p.visibility,
            m.user_id IS NOT NULL AS is_mentor
       FROM users u JOIN profiles p ON p.user_id = u.id
       LEFT JOIN mentorship_profiles m ON m.user_id = u.id AND m.is_active = 1
      WHERE ${where.join(" AND ")} LIMIT 200`, ...params);
  const mine = new Set(myInterests);
  return rows
    .map((r) => {
      const priv = r.visibility === "connections";
      const interests = list(r.interests);
      return {
        id: r.id, is_demo: r.is_demo, full_name: r.full_name, department: r.department, degree: r.degree, academic_year: r.academic_year,
        bio: priv ? "" : r.bio, interests, skills: priv ? [] : list(r.skills), has_photo: !!r.avatar_path, is_mentor: !!r.is_mentor,
        private: priv, shared: interests.filter((i) => mine.has(i)),
      };
    })
    .sort((a, b) => b.shared.length - a.shared.length || a.full_name.localeCompare(b.full_name))
    .slice(0, opts.limit ?? 60);
}
