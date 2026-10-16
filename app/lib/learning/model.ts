import type { XPSummary } from "../rankings/model";
export const topics = [
  { id: 'technology', label: 'Technology', icon: 'technology' },
  { id: 'design', label: 'Design', icon: 'design' },
  { id: 'business', label: 'Business', icon: 'business' },
  { id: 'languages', label: 'Languages', icon: 'languages' },
  { id: 'science', label: 'Science', icon: 'science' },
  { id: 'personal-growth', label: 'Personal growth', icon: 'personal-growth' },
] as const;
export const goals = [
  { id: 'skill', label: 'Build a skill', detail: 'Grow your knowledge in something new.', icon: 'chart-no-axes-column-increasing' },
  { id: 'course', label: 'Finish a course', detail: 'Stay on track with a course you’ve started.', icon: 'book-open' },
  { id: 'job', label: 'Prepare for a job', detail: 'Learn skills for your next opportunity.', icon: 'business' },
  { id: 'curiosity', label: 'Explore my curiosity', detail: 'Discover topics that interest you.', icon: 'search' },
] as const;
export const targets = [
  { minutes: 15, detail: 'A quick learning break' },
  { minutes: 30, detail: 'Time to explore and practise' },
  { minutes: 45, detail: 'Room for deeper focus' },
  { minutes: 60, detail: 'An hour to build momentum' },
] as const;
export const steps = ['interests', 'goal', 'study-time', 'first-course'] as const;
export type Step = typeof steps[number];
export type LearningCourse = { id: string; title: string; platform: string; url: string | null; total_units: number | null; field?: string | null; archived_at?: string | null };
export type LearningSession = { id: string; course_id: string; topic: string; scheduled_at: string; planned_minutes: number; completed_at: string | null; actual_minutes: number; completed_units: number; completed_date: string | null; reflection?: string };
export type LearningProfile = { display_name: string; bio?: string; timezone: string; onboarding_step: number; interests: string[]; learning_goal: string | null; daily_goal_minutes: number | null; preferred_study_days?: number[]; preferred_study_time?: string | null; notification_preferences?: Record<string, {in_app:boolean;email:boolean}> };
export type LearningData = { xp?: XPSummary; account_id?: string; account_email?: string; profile: LearningProfile; courses: LearningCourse[]; sessions: LearningSession[]; rests: { date: string; week_start: string }[] };
export const emptyLearningData: LearningData = {
  profile: { display_name: 'Learner', timezone: 'Africa/Mogadishu', onboarding_step: 0, interests: [], learning_goal: null, daily_goal_minutes: null },
  courses: [], sessions: [], rests: [],
};
export function nextLearningPath(step: number) {
  return step >= 4 ? '/dashboard' : `/onboarding/${steps[Math.max(0, step)]}`;
}
