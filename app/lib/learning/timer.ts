export type StudyTimer = {
  id: string;
  courseId: string;
  plannedMinutes: number;
  topic: string;
  elapsedMs: number;
  startedAt: number | null;
  status: "running" | "paused" | "summary";
  reflection: string;
  completedUnits?: number;
};

export function elapsedTime(timer: StudyTimer, now: number): number {
  return Math.min(timer.plannedMinutes * 60000, timer.elapsedMs +
    (timer.status === "running" && timer.startedAt !== null ? Math.max(0, now - timer.startedAt) : 0));
}

export function pauseTimer(timer: StudyTimer, now: number): StudyTimer {
  return { ...timer, elapsedMs: elapsedTime(timer, now), startedAt: null, status: "paused" };
}

export function finishTimer(timer: StudyTimer, now: number): StudyTimer {
  return { ...pauseTimer(timer, now), status: "summary" };
}

export function timerText(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function parseTimer(raw: string): StudyTimer | null {
  try {
    const value = JSON.parse(raw);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!value || !uuid.test(value.id) || !uuid.test(value.courseId) ||
      !Number.isInteger(value.plannedMinutes) || value.plannedMinutes < 1 || value.plannedMinutes > 480 ||
      typeof value.topic !== "string" || value.topic.length > 200 ||
      typeof value.reflection !== "string" || value.reflection.length > 2000 ||
      (value.completedUnits !== undefined && (!Number.isInteger(value.completedUnits) || value.completedUnits < 0 || value.completedUnits > 10000)) ||
      !Number.isFinite(value.elapsedMs) || value.elapsedMs < 0 || value.elapsedMs > value.plannedMinutes * 60000 ||
      !["running", "paused", "summary"].includes(value.status) ||
      (value.status === "running" ? !Number.isFinite(value.startedAt) || value.startedAt < 0 : value.startedAt !== null)) return null;
    return value;
  } catch { return null; }
}
