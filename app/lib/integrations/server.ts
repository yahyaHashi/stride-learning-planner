import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { ConnectionSummary } from './model';

// Select only UI metadata: never send external learner IDs or connector credentials.
export async function loadLearningConnections(userId: string): Promise<ConnectionSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('learning_connections')
    .select('id,provider,status,last_synced_at').eq('user_id', userId).order('provider');
  if (error) throw new Error('Learning platforms could not be loaded. Please try again.');
  return (data ?? []) as ConnectionSummary[];
}
