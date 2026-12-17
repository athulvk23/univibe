import { getCurrentUser } from "@/lib/auth";
import { get, run, intId } from "@/lib/db";
import { readUpload } from "@/lib/uploads";

/** Private ID documents: admins only, never cached, logged. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") return new Response("Not found", { status: 404 });
  const { id } = await params;
  const row = await get<{ document_path: string | null; user_id: string }>("SELECT document_path, user_id FROM student_verifications WHERE id = ?", intId(id));
  const f = row?.document_path ? await readUpload(row.document_path) : null;
  if (!f) return new Response("Not found", { status: 404 });
  await run("INSERT INTO admin_audit_logs (admin_id, action, target) VALUES (?, 'view_id_document', ?)", me.id, `verification:${id}`);
  return new Response(new Uint8Array(f.data), { headers: { "Content-Type": f.type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" } });
}
