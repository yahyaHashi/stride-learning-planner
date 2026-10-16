"use client";
import {
  createContext,
  useContext,
  useSyncExternalStore,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { emptyLearningData, type LearningData } from "@/lib/learning/model";
import {
  parsePreview,
  previewKey,
  applyOnboarding,
} from "@/lib/learning/preview";
import type { OnboardingInput } from "@/lib/validation/onboarding";
import { dayInZone } from "@/lib/learning";
import { learningMutationSchema } from "@/lib/validation/learning";
import { postJSON } from "@/lib/http-client";
import { profileSchema } from "@/lib/validation/profile";
import { repeatedSchedule } from "@/lib/learning/planner";

type Context = {
  data: LearningData;
  preview: boolean;
  ready: boolean;
  path: (route: string) => string;
  beginPreview: () => void;
  skipOnboardingPreferences: () => Promise<string>;
  saveOnboarding: (input: OnboardingInput) => Promise<void>;
  mutate: (input: Record<string, unknown>) => Promise<void>;
  updateProfile: (input: Record<string,unknown>) => Promise<void>;
};
const LearningContext = createContext<Context | null>(null);
const subscribe = (fn: () => void) => {
  window.addEventListener("storage", fn);
  window.addEventListener("stride-preview-change", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("stride-preview-change", fn);
  };
};
const snapshot = () => {
  try {
    return window.localStorage.getItem(previewKey) ?? "";
  } catch {
    return "";
  }
};
function store(data: LearningData) {
  try {
    window.localStorage.setItem(previewKey, JSON.stringify(data));
    window.dispatchEvent(new Event("stride-preview-change"));
  } catch {
    throw new Error(
      "Browser storage is unavailable. Allow local storage to use this preview.",
    );
  }
}
const readySubscribe = () => () => {};
export function LearningProvider({
  children,
  initial = emptyLearningData,
  preview = false,
}: {
  children: ReactNode;
  initial?: LearningData;
  preview?: boolean;
}) {
  const router = useRouter();
  const raw = useSyncExternalStore(
    preview ? subscribe : readySubscribe,
    preview ? snapshot : () => "",
    () => "",
  );
  const ready = useSyncExternalStore(
    readySubscribe,
    () => true,
    () => false,
  );
  const data = preview ? parsePreview(raw) : initial;
  const path = useCallback(
    (route: string) => (preview ? `/preview${route}` : route),
    [preview],
  );
  const saveOnboarding = async (input: OnboardingInput) => {
    if (preview) {
      store(applyOnboarding(parsePreview(snapshot()), input));
      return;
    }
    await postJSON("/api/onboarding", input);
  };
  const skipOnboardingPreferences = async () => {
    if (preview) {
      const next = parsePreview(snapshot());
      next.profile.onboarding_step = Math.max(next.profile.onboarding_step, 3);
      store(next);
      return next.profile.onboarding_step >= 4 ? '/dashboard' : '/onboarding/first-course';
    }
    const response = await postJSON('/api/onboarding', { action: 'skip-to-course' });
    return response.next as string;
  };
  const mutate = async (rawInput: Record<string, unknown>) => {
    const input = learningMutationSchema.parse(rawInput);
    if (!preview) {
      await postJSON("/api/learning", input);
      router.refresh();
      return;
    }
    const next = parsePreview(snapshot());
    if (input.action === "plan-series") {
      const course = next.courses.find(c => c.id === input.course_id);
      if (!course || course.archived_at) throw new Error("Choose an active course.");
      const stamps = repeatedSchedule(input.scheduled_at, next.profile.timezone, input.frequency, input.ids.length);
      input.ids.forEach((id, index) => {
        const existing = next.sessions.find(s => s.id === id);
        if (existing && (existing.course_id !== input.course_id || existing.scheduled_at !== stamps[index] || existing.topic !== input.topic || existing.planned_minutes !== input.minutes)) throw new Error("Session does not match this schedule.");
        if (!existing) next.sessions.push({ id, course_id: input.course_id, topic: input.topic, scheduled_at: stamps[index], planned_minutes: input.minutes, completed_at: null, actual_minutes: 0, completed_units: 0, completed_date: null });
      });
      if (next.sessions.length > 1000) throw new Error("The browser preview can hold up to 1,000 sessions.");
    }
    if (input.action === "course")
      next.courses.push({
        id: crypto.randomUUID(),
        title: String(input.title),
        field:input.field??null,
        platform: String(input.platform),
        url: input.url ? String(input.url) : null,
        total_units: null,
      });
    if (input.action === "goal")
      next.profile.daily_goal_minutes = Number(input.minutes);
    if (input.action === "plan") {
      const existing = next.sessions.find((s) => s.id === input.id);
      if (existing && existing.course_id !== input.course_id)
        throw new Error("Session does not match this course.");
      if (existing) return;

      const course = next.courses.find((c) => c.id === input.course_id);
      if (!course || course.archived_at)
        throw new Error("Choose an active course.");
      next.sessions.push({
        id: input.id ?? crypto.randomUUID(),
        course_id: String(input.course_id),
        topic: String(input.topic),
        scheduled_at: String(input.scheduled_at),
        planned_minutes: Number(input.minutes),
        completed_at: null,
        actual_minutes: 0,
        completed_units: 0,
        completed_date: null,
      });
    }
    if (input.action === "edit-plan" || input.action === "cancel-plan") {
      const session = next.sessions.find((s) => s.id === input.id);
      if (!session || session.completed_at)
        throw new Error("This planned session is no longer available.");
      if (input.action === "cancel-plan")
        next.sessions = next.sessions.filter((s) => s.id !== input.id);
      else {
        if (session.course_id !== input.course_id)
          throw new Error("The session course cannot be changed.");
        Object.assign(session, {
          topic: input.topic,
          scheduled_at: input.scheduled_at,
          planned_minutes: input.minutes,
        });
      }
    }
    if (input.action === "link") {
      const course = next.courses.find((c) => c.id === input.course_id);
      if (!course) throw new Error("Course unavailable.");
      course.url = input.url;
    }
    if (input.action === "edit-course") {
      const course = next.courses.find((c) => c.id === input.course_id);
      if (!course) throw new Error("Course unavailable.");
      const units = next.sessions
        .filter((s) => s.course_id === course.id && s.completed_at)
        .reduce((sum, s) => sum + s.completed_units, 0);
      if (input.total_units !== null && input.total_units < units)
        throw new Error(
          "The course total cannot be less than the units already logged.",
        );
      Object.assign(course, {
        title: input.title,
        field:input.field??null,
        platform: input.platform,
        url: input.url,
        total_units: input.total_units,
      });
    }
    if (input.action === "archive-course") {
      const course = next.courses.find((c) => c.id === input.course_id);
      if (!course) throw new Error("Course unavailable.");
      course.archived_at = input.archived ? new Date().toISOString() : null;
    }
    if (input.action === "complete-session") {
      const course = next.courses.find(c => c.id === input.course_id);
      if (!course || course.archived_at) throw new Error("Choose an active course.");
      const existing = next.sessions.find(s => s.id === input.id);
      if (existing && existing.course_id !== input.course_id) throw new Error("Session does not match this course.");
      if (existing?.completed_at) return;
      const completedUnits = next.sessions.filter(s => s.course_id === course.id && s.completed_at).reduce((sum,s) => sum + s.completed_units,0);
      if (course.total_units !== null && completedUnits + input.units > course.total_units) throw new Error("Completed units exceed the course total.");
      const completion = { completed_at: new Date().toISOString(), actual_minutes: input.minutes, completed_units: input.units, completed_date: dayInZone(next.profile.timezone), reflection: input.reflection };
      if (existing) Object.assign(existing, completion, { topic: input.topic });
      else next.sessions.push({ id: input.id, course_id: input.course_id, topic: input.topic, scheduled_at: new Date().toISOString(), planned_minutes: input.planned_minutes, ...completion });
    }
    if (
      input.action === "log" &&
      !next.sessions.some((s) => s.id === input.id)
    ) {
      const course = next.courses.find((c) => c.id === input.course_id);
      if (!course) throw new Error("Course unavailable.");
      const units = next.sessions
        .filter((s) => s.course_id === course.id && s.completed_at)
        .reduce((sum, s) => sum + s.completed_units, 0);
      if (
        course.total_units !== null &&
        units + input.units > course.total_units
      )
        throw new Error("Completed units exceed the course total.");
      next.sessions.push({
        id: input.id,
        course_id: input.course_id,
        topic: input.topic,
        scheduled_at: new Date().toISOString(),
        planned_minutes: input.minutes,
        completed_at: new Date().toISOString(),
        actual_minutes: input.minutes,
        completed_units: input.units,
        completed_date: dayInZone(next.profile.timezone),
      });
    }
    store(next);
  };
  const updateProfile = async (rawInput: Record<string,unknown>) => {
    const input = profileSchema.parse(rawInput);
    if (preview) {
      const next = parsePreview(snapshot());
      Object.assign(next.profile, input);
      store(next);
      return;
    }
    const response = await fetch('/api/profile', {method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? 'Your profile could not be saved.');
    router.refresh();
  };
  return (
    <LearningContext.Provider
      value={{
        data,
        preview,
        ready: !preview || ready,
        path,
        saveOnboarding,
        skipOnboardingPreferences,
        mutate,
        updateProfile,
        beginPreview: () => {
          window.localStorage.removeItem("stride-study-v1:preview");
          window.localStorage.removeItem("stride-community-v1");
          window.dispatchEvent(new Event("stride-community-change"));
          window.dispatchEvent(new Event("stride-study-change"));
          store(structuredClone(emptyLearningData));
        },
      }}
    >
      {children}
      {preview && (
        <div className="preview-badge" role="status">
          Preview · saved in this browser
        </div>
      )}
    </LearningContext.Provider>
  );
}
export function useLearning() {
  const context = useContext(LearningContext);
  if (!context) throw new Error("Learning provider required");
  return context;
}
