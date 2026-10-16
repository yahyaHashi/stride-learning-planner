import { z } from "zod";
import { fields } from "../community/model";
const webURL = z
  .string()
  .trim()
  .max(2000)
  .nullable()
  .refine(
    (v) => !v || (/^https?:\/\//i.test(v) && URL.canParse(v)),
    "Use an http or https program link.",
  )
  .transform((v) => v || null);
export const communityFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Use at least 3 characters for the study group name.")
      .max(80),
    topic: z.enum(fields),
    program_type: z.enum(["course", "certificate"]),
    program_name: z
      .string()
      .trim()
      .min(2, "Enter the course or certificate name.")
      .max(200),
    program_url: webURL,
    description: z.string().trim().max(400),
  })
  .strict();
const resourceFields = {
  id: z.string().uuid(), circle_id: z.string().uuid(), title: z.string().trim().min(1, "Enter a resource title.").max(200),
  kind: z.enum(["link", "note", "file"]), content: z.string().trim().min(1).max(4000), description: z.string().trim().max(400),
  file_name: z.string().min(1).max(255).nullable(), file_type: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"]).nullable(),
  file_size: z.number().int().min(1).max(20 * 1024 * 1024).nullable(),
};
function resourceValid(value: {kind: string; content: string; circle_id: string; id: string; file_name: string | null; file_type: string | null; file_size: number | null}) {
  if (value.kind === "file") return value.content.startsWith(`${value.circle_id}/`) && value.content.split("/")[2] === value.id && !!value.file_name && !!value.file_type && !!value.file_size;
  if (value.file_name || value.file_type || value.file_size) return false;
  return value.kind === "note" || (value.content.length <= 2000 && /^https?:\/\//i.test(value.content) && URL.canParse(value.content));
}
const groupFields = {
 id:z.string().uuid(),circle_id:z.string().uuid(),title:z.string().trim().min(3).max(160),focus:z.string().trim().min(1).max(2000),
 scheduled_at:z.string().datetime({offset:true}),planned_minutes:z.number().int().min(5).max(240),
 timezone:z.string().min(1).max(100).refine(v=>{try{new Intl.DateTimeFormat('en',{timeZone:v});return true;}catch{return false;}},'Choose a valid timezone.'),meeting_url:webURL,resource_id:z.string().uuid().nullable(),
};
const calendarDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Choose a valid date.');
export const communityMutationSchema = z.discriminatedUnion("action", [
 z.object({action:z.literal("helpful"),circle_id:z.string().uuid(),post_id:z.string().uuid().nullable(),resource_id:z.string().uuid().nullable(),helpful:z.boolean()}).strict(),
 communityFormSchema.omit({program_name:true}).extend({action:z.literal('manage'),id:z.string().uuid(),program_name:z.string().trim().max(200)}).strict(),
 z.object({...groupFields,action:z.literal('group-session')}).strict(),
 z.object({...groupFields,action:z.literal('edit-group-session')}).strict(),
 z.object({action:z.literal('group-attendance'),circle_id:z.string().uuid(),session_id:z.string().uuid(),attending:z.boolean()}).strict(),
 z.object({action:z.literal('milestone'),id:z.string().uuid(),circle_id:z.string().uuid(),title:z.string().trim().min(3).max(160),description:z.string().trim().max(2000),target_date:calendarDate.nullable(),resource_id:z.string().uuid().nullable()}).strict(),
  z.object({...resourceFields, action:z.literal("resource")}).strict(),
  z.object({...resourceFields, action:z.literal("edit-resource")}).strict(),
  z.object({action:z.literal("resource-bookmark"),circle_id:z.string().uuid(),resource_id:z.string().uuid(),saved:z.boolean()}).strict(),
  communityFormSchema.extend({
    action: z.literal("create"),
    visibility: z.enum(["public", "private"]).default("private"),
    id: z.string().uuid(),
  }),
  z
    .object({
      action: z.literal("update"),
      id: z.string().uuid(),
      name: z.string().trim().min(3).max(80),
      description: z.string().trim().max(400),
      visibility: z.enum(["public", "private"]),
    })
    .strict(),
  z.object({ action: z.literal("join"), id: z.string().uuid() }).strict(),
  z
    .object({
      action: z.literal("post"),
      id: z.string().uuid(),
      circle_id: z.string().uuid(),
      body: z.string().trim().min(1).max(4000),
      title: z.string().trim().min(3, "Use at least 3 characters for the title.").max(160),
      kind: z.enum(["question", "discussion"]),
    })
    .strict(),
  z.object({ action: z.literal("reply"), id: z.string().uuid(), circle_id: z.string().uuid(), parent_id: z.string().uuid(), body: z.string().trim().min(1).max(4000) }).strict(),
  z.object({ action: z.literal("edit-post"), id: z.string().uuid(), circle_id: z.string().uuid(), title: z.string().trim().min(3).max(160), body: z.string().trim().min(1).max(4000), kind: z.enum(["question", "discussion"]) }).strict(),
  z.object({ action: z.literal("bookmark"), circle_id: z.string().uuid(), post_id: z.string().uuid(), saved: z.boolean() }).strict(),
  z.object({ action: z.literal("invite"), id: z.string().uuid() }).strict(),
  z
    .object({ action: z.literal("accept-invite"), token: z.string().uuid() })
    .strict(),
]).refine(value => !(value.action === "resource" || value.action === "edit-resource") || resourceValid(value), "Check the resource URL or file details.");
const circleSchema = z.object({
  id: z.string().uuid(),
  owner_id: z.string().uuid(),
  name: z.string().min(3).max(80),
  topic: z.string().min(1).max(60),
  description: z.string().max(400),
  visibility: z.enum(["public", "private"]),
  program_type: z.enum(["course", "certificate"]),
  program_name: z.string().max(200),
  program_url: z
    .string()
    .nullable()
    .refine((v) => !v || (/^https?:\/\//i.test(v) && URL.canParse(v))),
  example: z.boolean().optional(),
});
export const groupSessionDataSchema = z.object({id:z.string().uuid(),circle_id:z.string().uuid(),user_id:z.string().uuid(),title:z.string().min(3).max(160),focus:z.string().max(2000),scheduled_at:z.string().datetime({offset:true}),planned_minutes:z.number().int().min(5).max(240),timezone:z.string().max(100),meeting_url:webURL,resource_id:z.string().uuid().nullable(),created_at:z.string().datetime({offset:true})});
export const milestoneDataSchema = z.object({id:z.string().uuid(),circle_id:z.string().uuid(),user_id:z.string().uuid(),title:z.string().min(3).max(160),description:z.string().max(2000),target_date:calendarDate.nullable(),resource_id:z.string().uuid().nullable(),created_at:z.string().datetime({offset:true})});
export const communityDataSchema = z.object({
 helpful:z.array(z.object({post_id:z.string().uuid().nullable(),resource_id:z.string().uuid().nullable(),count:z.number().int().nonnegative(),marked:z.boolean()})).default([]),
  group_sessions:z.array(groupSessionDataSchema).max(2000).default([]),
  group_attendees:z.array(z.object({session_id:z.string().uuid(),user_id:z.string().uuid()})).max(5000).default([]),
  milestones:z.array(milestoneDataSchema).max(2000).default([]),
  resource_bookmarks: z.array(z.object({resource_id:z.string().uuid(),user_id:z.string().uuid()})).max(2000).default([]),
  bookmarks: z.array(z.object({post_id:z.string().uuid(), user_id:z.string().uuid()})).max(2000).default([]),
  circles: z.array(circleSchema).max(200),
  members: z
    .array(
      z.object({ circle_id: z.string().uuid(), user_id: z.string().uuid(),joined_at:z.string().datetime({offset:true}).optional(),display_name:z.string().max(100).optional() }),
    )
    .max(2000),
  posts: z
    .array(
      z.object({
        id: z.string().uuid(),
        circle_id: z.string().uuid(),
        user_id: z.string().uuid(),
        body: z.string().max(4000),
        title: z.string().max(160).default(""),
        kind: z.string(),
        created_at: z.string().datetime({ offset: true }),
        parent_id: z.string().uuid().nullable(),
      }),
    )
    .max(2000),
  resources: z
    .array(
      z.object({
        id: z.string().uuid(),
        circle_id: z.string().uuid(),
        title: z.string().max(200),
        kind: z.string(),
        content: z.string().max(20000),
        user_id: z.string().uuid().optional(), description: z.string().max(400).optional(), created_at: z.string().datetime({offset:true}).optional(),
        file_name: z.string().max(255).nullable().optional(), file_type: z.string().max(100).nullable().optional(), file_size: z.number().int().min(1).max(20 * 1024 * 1024).nullable().optional(),
      }),
    )
    .max(2000),
});
