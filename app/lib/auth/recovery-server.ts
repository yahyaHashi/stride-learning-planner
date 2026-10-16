import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import { hasRecentRecovery } from './recovery';

export async function recoveryUser(client: SupabaseClient<Database>) {
  // Verify identity at Auth as well as checking verified token claims.
  const [identity, verified] = await Promise.all([client.auth.getUser(), client.auth.getClaims()]);
  const user = identity.data.user;
  return !identity.error && !verified.error && user && hasRecentRecovery(verified.data?.claims, user.id) ? user : null;
}
