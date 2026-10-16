import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { JoinInvite } from "@/components/community/join-invite";
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  if (!hasSupabaseConfig()) return <JoinInvite token={token} invite={null} />;
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect(`/log-in?next=${encodeURIComponent(`/invite/${token}`)}`);
  const { data, error } = await client.rpc("read_circle_invite", {
    invite_token: token,
  });
  if (error) throw new Error("Invitation could not be loaded.");
  return <JoinInvite token={token} invite={data?.[0] ?? null} />;
}
