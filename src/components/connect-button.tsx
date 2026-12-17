import Link from "next/link";
import { UserPlus, Check, Clock, MessageSquare } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { sendRequest } from "@/app/actions/social";
import { btnClass } from "./ui";

export function ConnectButton({ target, status }: { target: string; status: "none" | "sent" | "received" | "connected" }) {
  if (status === "connected") return <Link href={`/messages?to=${target}`} className={btnClass("secondary", "sm") + " w-full"}><MessageSquare className="size-4" />Message</Link>;
  if (status === "sent") return <span className={btnClass("secondary", "sm") + " w-full pointer-events-none text-zinc-500"}><Clock className="size-4" />Request sent</span>;
  return (
    <ActionForm action={sendRequest}>
      <input type="hidden" name="target" value={target} />
      <Submit size="sm" className="w-full">{status === "received" ? <><Check className="size-4" />Accept request</> : <><UserPlus className="size-4" />Connect</>}</Submit>
    </ActionForm>
  );
}
