import { z } from "zod";
import { jsonResponse, readMutation, RequestError } from "@/lib/api";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const markReadSchema = z.union([
  z.object({ id: z.string().uuid() }).strict(),
  z.object({ all: z.literal(true) }).strict(),
]);

async function authenticatedClient() {
  if (!hasSupabaseConfig()) return { error: jsonResponse({ error: "Database is not configured." }, 503) };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { error: jsonResponse({ error: "Sign in to see your notifications." }, 401) };
  return { supabase, user };
}

export async function GET() {
  const auth = await authenticatedClient();
  if (auth.error) return auth.error;
  const [list, count] = await Promise.all([
    auth.supabase.from("notifications").select("id,kind,title,body,href,created_at,read_at")
      .eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(100),
    auth.supabase.from("notifications").select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id).is("read_at", null),
  ]);
  if (list.error || count.error) return jsonResponse({ error: "Notifications could not be loaded." }, 503);
  return jsonResponse({ notifications: list.data ?? [], unread_count: count.count ?? 0 });
}

export async function PATCH(request: Request) {
  try {
    const input = markReadSchema.safeParse(await readMutation(request, 1024));
    if (!input.success) return jsonResponse({ error: "Choose a notification to mark as read." }, 400);
    const auth = await authenticatedClient();
    if (auth.error) return auth.error;
    let query = auth.supabase.from("notifications").update({ read_at: new Date().toISOString() })
      .eq("user_id", auth.user.id).is("read_at", null);
    if ("id" in input.data) query = query.eq("id", input.data.id);
    const { error } = await query;
    if (error) return jsonResponse({ error: "Notification could not be updated." }, 503);
    return jsonResponse({ ok: true });
  } catch (error) {
    if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
    return jsonResponse({ error: "Notification could not be updated." }, 503);
  }
}
