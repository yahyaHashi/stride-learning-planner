import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { jsonResponse } from "@/lib/api";

export async function GET(_request: Request, {params}: {params:Promise<{id:string}>}) {
  if (!hasSupabaseConfig()) return jsonResponse({error:"File storage is not connected yet."},503);
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonResponse({error:"File unavailable."},404);
  try {
    const client = await createClient(), {data:{user}} = await client.auth.getUser();
    if (!user) return jsonResponse({error:"Sign in to view this file."},401);
    const resource = await client.from("resources").select("content,kind").eq("id",id).eq("kind","file").maybeSingle();
    if (resource.error || !resource.data) return jsonResponse({error:"File unavailable."},404);
    const signed = await client.storage.from("circle-resources").createSignedUrl(resource.data.content,60);
    if (signed.error) return jsonResponse({error:"This file could not be opened."},404);
    return jsonResponse({url:signed.data.signedUrl});
  } catch { return jsonResponse({error:"This file could not be opened."},503); }
}
