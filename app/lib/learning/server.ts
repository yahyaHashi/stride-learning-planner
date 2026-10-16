import 'server-only';
import { xpSummarySchema } from '@/lib/rankings/model';
import { notificationPreferencesSchema } from '@/lib/validation/profile';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { nextLearningPath, type LearningData } from './model';

export async function loadLearningData(requireComplete = false): Promise<LearningData> {
  if (!hasSupabaseConfig()) redirect('/log-in');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/log-in');
  const [profile, courses, sessions, rests, xp] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('courses').select('*').eq('user_id', user.id).order('created_at'),
    supabase.from('study_sessions').select('*').eq('user_id', user.id).order('scheduled_at'),
    supabase.from('rest_days').select('date,week_start').eq('user_id', user.id),
    supabase.rpc('ranking_personal_summary'),
  ]);
  if (profile.error || courses.error || sessions.error || rests.error || xp.error || !profile.data) {
    throw new Error('Your learning space could not be loaded. Please try again.');
  }
  if (requireComplete && profile.data.onboarding_step < 4) redirect(nextLearningPath(profile.data.onboarding_step));
  return { xp:xpSummarySchema.parse(xp.data), account_id: user.id, account_email:user.email, profile: { ...profile.data, notification_preferences: notificationPreferencesSchema.parse(profile.data.notification_preferences) }, courses: courses.data, sessions: sessions.data, rests: rests.data };
}
