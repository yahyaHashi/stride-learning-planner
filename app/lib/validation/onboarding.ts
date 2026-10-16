import { z } from 'zod';

export const courseSchema = z.object({
  title: z.string().trim().min(1, 'Enter the course name.').max(200),
  platform: z.string().trim().min(1, 'Choose a learning platform.').max(80),
  url: z.string().trim().max(2000).nullable().refine(value => !value || /^https?:\/\//i.test(value) && URL.canParse(value), 'Enter a valid http or https course link.').transform(value => value || null),
}).strict();
export const onboardingSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal(1), interests: z.array(z.enum(['technology', 'design', 'business', 'languages', 'science', 'personal-growth'])).max(6) }).strict(),
  z.object({ step: z.literal(2), learning_goal: z.enum(['skill', 'course', 'job', 'curiosity']).nullable() }).strict(),
  z.object({ step: z.literal(3), daily_goal_minutes: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]).nullable() }).strict(),
  z.object({ step: z.literal(4), course: courseSchema.nullable() }).strict(),
]);
export const onboardingRequestSchema = z.union([onboardingSchema, z.object({ action: z.literal('skip-to-course') }).strict()]);
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export const credentialsSchema = z.object({ email: z.string().trim().email('Enter a valid email address.').max(254), password: z.string().min(8, 'Use at least 8 characters.').max(128) });
export const loginSchema = credentialsSchema.extend({ password: z.string().min(1, 'Enter your password.').max(128) });
export const emailSchema = credentialsSchema.pick({ email: true });
