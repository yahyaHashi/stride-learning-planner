import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { requestOrigin } from "@/lib/api";
import { profileSchema } from "@/lib/validation/profile";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const respond = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

async function authenticatedClient() {
  if (!hasSupabaseConfig()) return { error: respond({ error: "Database is not configured." }, 503) };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { error: respond({ error: "Sign in to access your profile." }, 401) };
  return { supabase, user };
}

export async function GET() {
  const auth = await authenticatedClient();
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase.from("profiles").select("*").eq("id", auth.user.id).single();
  if (error) return respond({ error: "Your profile could not be loaded." }, 503);
  return respond(data);
}

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== requestOrigin(request)) {
    return respond({ error: "This request must come from your learning space." }, 403);
  }
  const auth = await authenticatedClient();
  if (auth.error) return auth.error;
  if (Number(request.headers.get("content-length")) > 4096) return respond({ error: "Request is too large." }, 413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 4096) return respond({ error: "Request is too large." }, 413);
  let json: unknown;
  try { json = JSON.parse(raw); }
  catch { return respond({ error: "Use a valid JSON body." }, 400); }
  const parsed = profileSchema.safeParse(json);
  if (!parsed.success) return respond({ error: parsed.error.issues[0].message }, 400);
  const { data, error } = await auth.supabase.from("profiles").update(parsed.data).eq("id", auth.user.id).select().single();
  if (error) return respond({ error: "Your profile could not be saved." }, 503);
  return respond(data);
}
