import type { LearningCourse, LearningSession } from './model';
export function courseProgress(course: LearningCourse, sessions: LearningSession[]) {
  const completed = sessions.filter(session => session.course_id === course.id && session.completed_at);
  const minutes = completed.reduce((sum, session) => sum + session.actual_minutes, 0);
  const units = completed.reduce((sum, session) => sum + session.completed_units, 0);
  const percentage = course.total_units ? Math.min(100, Math.round(units / course.total_units * 100)) : null;
  const status = course.total_units && units >= course.total_units ? 'Completed' : completed.length ? 'In progress' : 'Not started';
  return { completed, minutes, units, percentage, status };
}
