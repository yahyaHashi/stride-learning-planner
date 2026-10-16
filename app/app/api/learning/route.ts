import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { jsonResponse, readMutation, RequestError } from "@/lib/api";
import { learningMutationSchema } from "@/lib/validation/learning";
import { repeatedSchedule } from "@/lib/learning/planner";
export async function POST(request: Request) {
  try {
    const result = learningMutationSchema.safeParse(
      await readMutation(request),
    );
    if (!result.success)
      return jsonResponse({ error: result.error.issues[0].message }, 400);
    if (!hasSupabaseConfig())
      return jsonResponse({ error: "Accounts are not available yet." }, 503);
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return jsonResponse({ error: "Sign in to continue." }, 401);
    const input = result.data;
    if (input.action === "plan-series") {
      const { data: course } = await client.from("courses").select("id").eq("id", input.course_id).eq("user_id", user.id).is("archived_at", null).maybeSingle();
      if (!course) throw new RequestError("Choose an active course.");
      const { data: profile } = await client.from("profiles").select("timezone").eq("id", user.id).single();
      if (!profile) throw new RequestError("Your time zone could not be loaded.");
      let stamps: string[];
      try { stamps = repeatedSchedule(input.scheduled_at, profile.timezone, input.frequency, input.ids.length); }
      catch (error) { throw new RequestError(error instanceof Error ? error.message : "Choose a valid repeat schedule."); }
      const { data: existing, error: readError } = await client.from("study_sessions").select("id,course_id,scheduled_at,topic,planned_minutes").eq("user_id", user.id).in("id", input.ids);
      if (readError) throw new RequestError("Your schedule could not be checked.");
      const rows = input.ids.map((id, index) => ({ id, user_id: user.id, course_id: input.course_id, topic: input.topic, scheduled_at: stamps[index], planned_minutes: input.minutes }));
      for (const saved of existing ?? []) {
        const row = rows.find(row => row.id === saved.id)!;
        if (saved.course_id !== row.course_id || Date.parse(saved.scheduled_at) !== Date.parse(row.scheduled_at) || saved.topic !== row.topic || saved.planned_minutes !== row.planned_minutes) throw new RequestError("Session does not match this schedule.");
      }
      const missing = rows.filter(row => !existing?.some(saved => saved.id === row.id));
      if (missing.length) {
        const { error } = await client.from("study_sessions").insert(missing);
        if (error) throw new RequestError("Your repeated sessions could not be scheduled. Try again.");
      }
    } else if (input.action === "edit-plan" || input.action === "cancel-plan") {
      if (input.action === "cancel-plan") {
        const { data, error } = await client
          .from("study_sessions")
          .delete()
          .eq("id", input.id)
          .eq("user_id", user.id)
          .is("completed_at", null)
          .select("id")
          .maybeSingle();
        if (error || !data)
          throw new RequestError(
            "This planned session could not be cancelled.",
          );
      } else {
        const { data, error } = await client
          .from("study_sessions")
          .update({
            topic: input.topic,
            scheduled_at: input.scheduled_at,
            planned_minutes: input.minutes,
          })
          .eq("id", input.id)
          .eq("course_id", input.course_id)
          .eq("user_id", user.id)
          .is("completed_at", null)
          .select("id")
          .maybeSingle();
        if (error || !data)
          throw new RequestError("This planned session could not be updated.");
      }
    } else if (input.action === "course") {
      const { error } = await client
        .from("courses")
        .insert({
          user_id: user.id,
          title: input.title,
          field:input.field??null,
          platform: input.platform,
          url: input.url,
        });
      if (error) throw new RequestError("Your course could not be saved.");
    } else if (
      input.action === "edit-course" ||
      input.action === "archive-course"
    ) {
      const updates =
        input.action === "edit-course"
          ? {
              title: input.title,
          field:input.field??null,
              platform: input.platform,
              url: input.url,
              total_units: input.total_units,
            }
          : { archived_at: input.archived ? new Date().toISOString() : null };
      const { data, error } = await client
        .from("courses")
        .update(updates)
        .eq("id", input.course_id)
        .eq("user_id", user.id)
        .select("id")
        .single();
      if (error || !data)
        throw new RequestError(
          "Your course could not be updated. Check the fields and total units.",
        );
    } else if (input.action === "goal") {
      const { error } = await client
        .from("profiles")
        .update({ daily_goal_minutes: input.minutes })
        .eq("id", user.id);
      if (error) throw new RequestError("Your target could not be saved.");
    } else if (input.action === "link") {
      const { data, error } = await client
        .from("courses")
        .update({ url: input.url })
        .eq("id", input.course_id)
        .eq("user_id", user.id)
        .select("id")
        .single();
      if (error || !data)
        throw new RequestError("Your course link could not be saved.");
    } else {
      if (input.action === "log" || input.action === "complete-session") {
        if (input.action === "complete-session") {
          const { data: course } = await client.from("courses").select("id").eq("id", input.course_id).eq("user_id", user.id).is("archived_at", null).maybeSingle();
          if (!course) throw new RequestError("Choose an active course.");
        }

        const { data: existing } = await client
          .from("study_sessions")
          .select("id,course_id")
          .eq("id", input.id)
          .eq("user_id", user.id)
          .maybeSingle();
        if (existing && existing.course_id !== input.course_id)
          throw new RequestError("Session does not match this course.");
        if (!existing) {
          const { error } = await client
            .from("study_sessions")
            .insert({
              id: input.id,
              user_id: user.id,
              course_id: input.course_id,
              topic: input.topic,
              scheduled_at: new Date().toISOString(),
              planned_minutes: input.action === "complete-session" ? input.planned_minutes : input.minutes,
            });
          if (error && error.code !== "23505")
            throw new RequestError("Your learning record could not be saved.");
        }
        if (input.action === "complete-session") {
          const { error } = await client.from("study_sessions").update({ topic: input.topic }).eq("id", input.id).eq("course_id", input.course_id).eq("user_id", user.id).is("completed_at", null);
          if (error) throw new RequestError("Your session intention could not be saved.");
        }
        const { error } = await client.rpc("complete_session", {
          target: input.id,
          minutes: input.minutes,
          units: input.units,
          note: input.action === "complete-session" ? input.reflection : "",
        });
        if (error)
          throw new RequestError(
            "Your learning could not be logged. Check the minutes and completed units.",
          );
      } else {
        const { data: course } = await client
          .from("courses")
          .select("id")
          .eq("id", input.course_id)
          .eq("user_id", user.id)
          .is("archived_at", null)
          .maybeSingle();
        if (!course) throw new RequestError("Choose an active course.");
        if (input.id) {
          const { data: existing } = await client
            .from("study_sessions")
            .select("id,course_id")
            .eq("id", input.id)
            .eq("user_id", user.id)
            .maybeSingle();
          if (existing) {
            if (existing.course_id !== input.course_id)
              throw new RequestError("Session does not match this course.");
            return jsonResponse({ saved: true });
          }
        }
        const { error } = await client
          .from("study_sessions")
          .insert({
            ...(input.id ? { id: input.id } : {}),
            user_id: user.id,
            course_id: input.course_id,
            topic: input.topic,
            scheduled_at: input.scheduled_at,
            planned_minutes: input.minutes,
          });
        if (error) throw new RequestError("Your session could not be planned.");
      }
    }
    return jsonResponse({ saved: true });
  } catch (error) {
    return jsonResponse(
      {
        error:
          error instanceof RequestError
            ? error.message
            : "This could not be saved. Try again.",
      },
      error instanceof RequestError ? error.status : 503,
    );
  }
}
