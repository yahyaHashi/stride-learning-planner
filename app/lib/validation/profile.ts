import { z } from "zod";

export const notificationPreferencesSchema = z.record(z.enum(['planned','group','replies','invitations','weekly']), z.object({in_app:z.boolean(),email:z.boolean()}).strict());

export const profileSchema = z.object({
  display_name: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(400).optional(),
  interests: z.array(z.enum(['Arts and Humanities','Business','Computer Science','Data Science','Health','Information Technology','Language Learning','Math and Logic','Personal Development','Physical Science and Engineering','Social Sciences'])).max(6).optional(),
  learning_goal: z.enum(['skill','course','job','curiosity']).nullable().optional(),
  daily_goal_minutes: z.union([z.literal(15),z.literal(30),z.literal(45),z.literal(60)]).nullable().optional(),
  preferred_study_days: z.array(z.number().int().min(0).max(6)).max(7).refine(days => new Set(days).size === days.length, 'Choose each day only once.').optional(),
  preferred_study_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  notification_preferences: notificationPreferencesSchema.optional(),
  timezone: z.string().max(100).refine((zone) => {
    try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; }
    catch { return false; }
  }, "Choose a valid timezone.").optional(),
  weekly_goal_minutes: z.number().int().min(15).max(3000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Supply a profile field to update.");
