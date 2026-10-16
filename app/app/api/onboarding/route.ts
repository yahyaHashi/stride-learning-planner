import { createClient } from '@/lib/supabase/server';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { onboardingRequestSchema } from '@/lib/validation/onboarding';
import { nextLearningPath } from '@/lib/learning/model';
import { jsonResponse, readMutation, RequestError } from '@/lib/api';

export async function POST(request: Request) {
  try {
    const body = onboardingRequestSchema.safeParse(await readMutation(request));
    if (!body.success) return jsonResponse({ error: body.error.issues[0].message }, 400);
    if (!hasSupabaseConfig()) return jsonResponse({ error: 'Your learning space is not available yet.' }, 503);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return jsonResponse({ error: 'Sign in to continue.' }, 401);
    if ('action' in body.data) {
      const { data: checkpoint, error } = await supabase.rpc('skip_onboarding_preferences');
      if (error || checkpoint === null) return jsonResponse({ error: 'Setup could not be skipped. Please try again.' }, 503);
      return jsonResponse({ next: nextLearningPath(checkpoint) });
    }
    const { step, ...payload } = body.data;
    const { error } = await supabase.rpc('save_onboarding', { target_step: step, payload });
    if (error) return jsonResponse({ error: 'Your choices could not be saved. Please try again.' }, 400);
    return jsonResponse({ next: nextLearningPath(step) });
  } catch (error) {
    return jsonResponse({ error: error instanceof RequestError ? error.message : 'Your choices could not be saved. Please try again.' }, error instanceof RequestError ? error.status : 503);
  }
}
