import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { all, get, run, intId } from "@/lib/db";
import { conversationPeer, canSend } from "@/lib/messaging";
import { isBlockedEither } from "@/lib/social";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { pingSoon, topicFor } from "@/lib/realtime";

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
  const conv = intId(id);
  // Independent reads run in parallel to keep delivery fast.
  const [messages, lastMine, sendable, seen] = await Promise.all([
    all("SELECT id, sender_id, body, created_at, read_at FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id LIMIT 200", conv, after),
    get<{ id: number }>("SELECT max(id) id FROM messages WHERE conversation_id = ? AND sender_id = ? AND read_at IS NOT NULL", conv, a.me.id),
    canSend(a.me.id, a.peer),
    run("UPDATE messages SET read_at = now() WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL", conv, a.me.id),
  ]);
  if (seen.changes) pingSoon(topicFor("conv", conv), topicFor("user", a.peer)); // sender sees "Seen" at once
  return NextResponse.json({ messages, lastMineRead: lastMine?.id ?? 0, canSend: sendable }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await auth(id);
  if ("error" in a) return a.error;
  const body = String((await req.json().catch(() => ({})))?.body ?? "").trim();
  if (!body || body.length > 2000) return NextResponse.json({ error: "Message must be 1–2000 characters." }, { status: 400 });
  const conv = intId(id);
  const [sendable, allowed] = await Promise.all([canSend(a.me.id, a.peer), rateLimit(`msg:${a.me.id}`, 30, 60_000)]);
  if (!sendable) return NextResponse.json({ error: "You can only message your connections." }, { status: 403 });
  if (!allowed) return NextResponse.json({ error: "Slow down a little." }, { status: 429 });
  const r = await run("INSERT INTO messages (conversation_id, sender_id, body) VALUES (?,?,?) RETURNING id", conv, a.me.id, body);
  pingSoon(topicFor("conv", conv)); // the other phone's open chat fetches it right away
  const link = `/messages/${id}`;
  const [, unreadNote] = await Promise.all([
    run("UPDATE conversations SET last_message_at = now() WHERE id = ?", conv),
    get("SELECT 1 FROM notifications WHERE user_id = ? AND link = ? AND read_at IS NULL", a.peer, link),
  ]);
  if (!unreadNote) await notify(a.peer, "message", `New message from ${a.me.full_name}`, body.slice(0, 80), link); // pings their badges/lists
  else pingSoon(topicFor("user", a.peer));
  return NextResponse.json({ id: Number(r.rows[0].id) });
}
