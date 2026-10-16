import { z } from 'zod';
import { jsonResponse, readMutation, RequestError } from '@/lib/api';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

const disconnectSchema = z.object({ id: z.string().uuid() }).strict();

// No browser endpoint accepts verified progress, provider events or XP claims.
export async function DELETE(request: Request) {
  try {
    const input = disconnectSchema.safeParse(await readMutation(request, 1024));
    if (!input.success) return jsonResponse({ error: 'Choose the platform connection to disconnect.' }, 400);
    if (!hasSupabaseConfig()) return jsonResponse({ error: 'Database is not configured.' }, 503);
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return jsonResponse({ error: 'Sign in to manage learning platforms.' }, 401);
    const { error } = await supabase.rpc('disconnect_learning_connection', { p_connection_id: input.data.id });
    if (error) return jsonResponse({ error: 'Connection could not be disconnected. Refresh and try again.' }, 400);
    return jsonResponse({ ok: true });
  } catch (error) {
    if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
    return jsonResponse({ error: 'Connection could not be disconnected. Please try again.' }, 503);
  }
}
