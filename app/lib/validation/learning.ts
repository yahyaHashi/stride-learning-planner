import { fields } from "../community/model";
import { z } from "zod";
import { courseSchema } from "./onboarding";
export const learningMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("plan-series"),
    ids: z.array(z.string().uuid()).min(2).max(12).refine(ids => new Set(ids).size === ids.length, "Session IDs must be unique."),
    course_id: z.string().uuid(),
    topic: z.string().trim().min(1).max(200),
    scheduled_at: z.string().datetime({ offset: true }).refine(value => Date.parse(value) > Date.now(), "Choose a future date and start time."),
    frequency: z.enum(["daily", "weekdays", "weekly"]),
    minutes: z.number().int().min(1).max(480),
  }).strict(),
  courseSchema.extend({ action: z.literal("course"), field:z.enum(fields).nullable().optional() }),
  courseSchema.extend({
    action: z.literal("edit-course"),
    field:z.enum(fields).nullable().optional(),
    course_id: z.string().uuid(),
    total_units: z.number().int().min(1).max(10000).nullable(),
  }),
  z
    .object({
      action: z.literal("archive-course"),
      course_id: z.string().uuid(),
      archived: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal("goal"),
      minutes: z.union([
        z.literal(15),
        z.literal(30),
        z.literal(45),
        z.literal(60),
      ]),
    })
    .strict(),
  z
    .object({
      action: z.literal("plan"),
      id: z.string().uuid().optional(),
      course_id: z.string().uuid(),
      topic: z.string().trim().min(1).max(200),
      scheduled_at: z
        .string()
        .datetime({ offset: true })
        .refine(
          (value) => Date.parse(value) > Date.now(),
          "Choose a future date and start time.",
        ),
      minutes: z.number().int().min(1).max(480),
    })
    .strict(),
  z
    .object({
      action: z.literal("edit-plan"),
      id: z.string().uuid(),
      course_id: z.string().uuid(),
      topic: z.string().trim().min(1).max(200),
      scheduled_at: z
        .string()
        .datetime({ offset: true })
        .refine(
          (value) => Date.parse(value) > Date.now(),
          "Choose a future date and start time.",
        ),
      minutes: z.number().int().min(1).max(480),
    })
    .strict(),
  z
    .object({ action: z.literal("cancel-plan"), id: z.string().uuid() })
    .strict(),
  z
    .object({
      action: z.literal("log"),
      id: z.string().uuid(),
      course_id: z.string().uuid(),
      topic: z.string().trim().min(1).max(200),
      minutes: z.number().int().min(1).max(480),
      units: z.number().int().min(0).max(10000),
    })
    .strict(),
  z.object({
    action: z.literal("complete-session"),
    id: z.string().uuid(),
    course_id: z.string().uuid(),
    topic: z.string().trim().min(1).max(200),
    minutes: z.number().int().min(1).max(480),
    planned_minutes: z.number().int().min(1).max(480),
    units: z.number().int().min(0).max(10000).default(0),
    reflection: z.string().trim().max(2000),
  }).strict(),
  z
    .object({
      action: z.literal("link"),
      course_id: z.string().uuid(),
      url: z
        .string()
        .url()
        .regex(/^https?:\/\//)
        .max(2000),
    })
    .strict(),
]);
