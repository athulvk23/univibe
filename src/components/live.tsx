"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
function realtime() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return client;
}

/** Calls onPing whenever the server pings `topic`. Returns true while connected. */
export function useLive(topic: string | null, onPing: () => void) {
  const cb = useRef(onPing);
  useEffect(() => { cb.current = onPing; });
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const rt = realtime();
    if (!topic || !rt) return;
    const ch = rt.channel(topic).on("broadcast", { event: "ping" }, () => cb.current())
      .subscribe((status) => setConnected(status === "SUBSCRIBED"));
    return () => { setConnected(false); void rt.removeChannel(ch); };
  }, [topic]);
  return connected;
}

/** Refreshes badges, lists and notifications the moment something arrives for this user. */
export function LiveRefresh({ topic }: { topic: string | null }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useLive(topic, () => { clearTimeout(timer.current); timer.current = setTimeout(() => router.refresh(), 250); });
  return null;
}
