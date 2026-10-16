import { z } from 'zod';
import { emptyLearningData, type LearningData } from './model';
import type { OnboardingInput } from '../validation/onboarding';
export const previewKey = 'stride-preview-v1';
const schema = z.object({
  profile: z.object({ display_name: z.string().max(60), bio: z.string().max(400).optional(), timezone: z.string().refine(v => { try { new Intl.DateTimeFormat('en', { timeZone: v }); return true; } catch { return false; } }), onboarding_step: z.number().int().min(0).max(4), interests: z.array(z.string()).max(6), learning_goal: z.string().nullable(), daily_goal_minutes: z.union([z.literal(15),z.literal(30),z.literal(45),z.literal(60)]).nullable(), preferred_study_days:z.array(z.number().int().min(0).max(6)).max(7).optional(), preferred_study_time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().optional(), notification_preferences:z.record(z.object({in_app:z.boolean(),email:z.boolean()})).optional() }),
  courses: z.array(z.object({ id: z.string().uuid(), field:z.string().nullable().optional(), title: z.string().max(200), platform: z.string().max(80), url: z.string().nullable().refine(v => !v || /^https?:\/\//.test(v) && URL.canParse(v)), total_units: z.number().int().positive().nullable(), archived_at: z.string().datetime({ offset: true }).nullable().optional() })).max(100),
  sessions: z.array(z.object({ id: z.string().uuid(), course_id: z.string().uuid(), topic: z.string().min(1).max(200), scheduled_at: z.string().datetime({ offset: true }), planned_minutes: z.number().int().min(1).max(480), completed_at: z.string().datetime({ offset: true }).nullable(), actual_minutes: z.number().int().min(0).max(480), completed_units: z.number().int().min(0).max(10000), reflection: z.string().max(2000).optional(), completed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() })).max(1000),
  rests: z.array(z.object({ date: z.string(), week_start: z.string() })),
}).strict();
export function parsePreview(value: string | null): LearningData { try { const result = schema.safeParse(JSON.parse(value ?? 'null')); return result.success ? result.data : structuredClone(emptyLearningData); } catch { return structuredClone(emptyLearningData); } }
export function applyOnboarding(data: LearningData, input: OnboardingInput): LearningData {
  if (input.step > data.profile.onboarding_step + 1) throw new Error('Complete the previous step first.');
  const next = structuredClone(data);
  if (input.step === 1) next.profile.interests = [...new Set(input.interests)];
  if (input.step === 2) next.profile.learning_goal = input.learning_goal;
  if (input.step === 3) next.profile.daily_goal_minutes = input.daily_goal_minutes;
  if (input.step === 4 && input.course && data.profile.onboarding_step < 4) next.courses.push({ id: crypto.randomUUID(), ...input.course, total_units: null });
  next.profile.onboarding_step = Math.max(next.profile.onboarding_step, input.step);
  return next;
}
