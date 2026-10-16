import type { LearningSession } from "./model";

export type RepeatFrequency = "daily" | "weekdays" | "weekly";

export function repeatedSchedule(start: string, zone: string, frequency: RepeatFrequency, count: number) {
  if (!Number.isInteger(count) || count < 2 || count > 12) throw new Error("Choose 2 to 12 sessions.");
  const fields = zonedFields(start, zone);
  const stamps: string[] = [];
  let date = fields.date;
  while (stamps.length < count) {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (frequency !== "weekdays" || (weekday !== 0 && weekday !== 6)) {
      try { stamps.push(zonedTimestamp(date, fields.time, zone)); }
      catch { throw new Error(`The start time is unavailable on ${date} in ${zone}. Choose another time.`); }
    }
    const next = new Date(`${date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + (frequency === "weekly" ? 7 : 1));
    date = next.toISOString().slice(0, 10);
  }
  return stamps;
}
export function zonedFields(value: string, zone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}
export function zonedTimestamp(date: string, time: string, zone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time))
    throw new Error("Choose a valid date and start time.");
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(wall))
    throw new Error("Choose a valid date and start time.");
  let stamp = wall;
  for (let i = 0; i < 3; i++) {
    const f = zonedFields(new Date(stamp).toISOString(), zone);
    stamp += wall - Date.parse(`${f.date}T${f.time}:00Z`);
  }
  const result = new Date(stamp).toISOString(),
    fields = zonedFields(result, zone);
  if (fields.date !== date || fields.time !== time)
    throw new Error(
      "That time is unavailable in your timezone. Choose another time.",
    );
  return result;
}
export function sessionDate(
  session: Pick<LearningSession, "scheduled_at">,
  zone: string,
) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(session.scheduled_at));
}
export function sessionTime(
  session: Pick<LearningSession, "scheduled_at" | "planned_minutes">,
  zone: string,
) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${format.format(new Date(session.scheduled_at))}–${format.format(new Date(Date.parse(session.scheduled_at) + session.planned_minutes * 60000))}`;
}


export function sessionStatus(session: Pick<LearningSession, 'scheduled_at' | 'planned_minutes' | 'completed_at'>, now = Date.now()): 'scheduled' | 'due' | 'expired' | 'completed' {
  if (session.completed_at) return 'completed';
  const start = Date.parse(session.scheduled_at);
  if (now >= start + session.planned_minutes * 60000) return 'expired';
  return now >= start ? 'due' : 'scheduled';
}
