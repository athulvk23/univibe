import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireVerified } from "@/lib/auth";
import { get, intId } from "@/lib/db";
import { conversationPeer } from "@/lib/messaging";
import { isBlockedEither } from "@/lib/social";
import { Avatar } from "@/components/ui";
import { Chat } from "./chat";
import { topicFor } from "@/lib/realtime";

export const metadata = { title: "Chat" };
export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireVerified();
  const id = intId((await params).id);
  const peer = await conversationPeer(u.id, id);
  if (!peer || await isBlockedEither(u.id, peer)) notFound();
  const p = (await get<{ full_name: string; avatar_path: string | null; department: string }>("SELECT full_name, avatar_path, department FROM profiles WHERE user_id = ?", peer))!;
  return (
    <div className="-mx-4 -mt-6 flex h-[calc(100dvh-8.5rem)] flex-col bg-surface lg:mx-0 lg:mt-0 lg:h-[calc(100dvh-5rem)] lg:rounded-2xl lg:border lg:border-zinc-200">
      <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3">
        <Link href="/messages" aria-label="Back" className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100"><ArrowLeft className="size-5" /></Link>
        <Link href={`/profile/${peer}`} className="flex items-center gap-3">
          <Avatar name={p.full_name} userId={peer} hasPhoto={!!p.avatar_path} size={36} />
          <div><p className="font-medium leading-tight">{p.full_name}</p><p className="text-xs text-zinc-500">{p.department}</p></div>
        </Link>
      </div>
      <Chat conversationId={id} me={u.id} liveTopic={topicFor("conv", id)} />
    </div>
  );
}
