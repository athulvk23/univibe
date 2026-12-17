import { getCurrentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { isBlockedEither } from "@/lib/social";
import { readUpload } from "@/lib/uploads";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (id !== me.id && await isBlockedEither(me.id, id)) return new Response("Not found", { status: 404 });
  const row = await get<{ avatar_path: string | null }>("SELECT avatar_path FROM profiles WHERE user_id = ?", id);
  const f = row?.avatar_path ? await readUpload(row.avatar_path) : null;
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.data), { headers: { "Content-Type": f.type, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
