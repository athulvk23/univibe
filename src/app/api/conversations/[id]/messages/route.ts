import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { all, get, run, intId } from "@/lib/db";
import { conversationPeer, canSend } from "@/lib/messaging";
import { isBlockedEither } from "@/lib/social";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";

async function auth(id: string) {
  const me = await getCurrentUser();
  if (!me || (me.verification_status !== "verified" && me.role !== "admin")) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const peer = await conversationPeer(me.id, intId(id));
  if (!peer || await isBlockedEither(me.id, peer)) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { me, peer };
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await auth(id);
  if ("error" in a) return a.error;
  const after = intId(req.nextUrl.searchParams.get("after") || 0);
  await run("UPDATE messages SET read_at = now() WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL", intId(id), a.me.id);
  const messages = await all("SELECT id, sender_id, body, created_at, read_at FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id LIMIT 200", intId(id), after);
  const lastMineRead = (await get<{ id: number }>("SELECT max(id) id FROM messages WHERE conversation_id = ? AND sender_id = ? AND read_at IS NOT NULL", intId(id), a.me.id))?.id ?? 0;
  return NextResponse.json({ messages, lastMineRead, canSend: await canSend(a.me.id, a.peer) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await auth(id);
  if ("error" in a) return a.error;
  if (!await canSend(a.me.id, a.peer)) return NextResponse.json({ error: "You can only message your connections." }, { status: 403 });
  if (!(await rateLimit(`msg:${a.me.id}`, 30, 60_000))) return NextResponse.json({ error: "Slow down a little." }, { status: 429 });
  const body = String((await req.json().catch(() => ({})))?.body ?? "").trim();
  if (!body || body.length > 2000) return NextResponse.json({ error: "Message must be 1–2000 characters." }, { status: 400 });
  const r = await run("INSERT INTO messages (conversation_id, sender_id, body) VALUES (?,?,?) RETURNING id", intId(id), a.me.id, body);
  await run("UPDATE conversations SET last_message_at = now() WHERE id = ?", intId(id));
  const link = `/messages/${id}`;
  if (!await get("SELECT 1 FROM notifications WHERE user_id = ? AND link = ? AND read_at IS NULL", a.peer, link))
    await notify(a.peer, "message", `New message from ${a.me.full_name}`, body.slice(0, 80), link);
  return NextResponse.json({ id: Number(r.rows[0].id) });
}
