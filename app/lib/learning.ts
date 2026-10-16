export type Course = { id: string; title: string; platform: string; url: string; total: number; completed: number };
export type Session = { id: string; courseId: string; topic: string; date: string; time: string; minutes: number; done: number; actualMinutes: number; units: number; note: string; completedDate: string | null; completedAt: string | null };
export type Circle = { id: string; name: string; description: string; topic: string; count: number; joined: number; owner: number };
export type Post = { id: string; circleId: string; name: string; body: string; kind: string; createdAt: string; own: number };
export type Workspace = { profile: { name: string; timezone: string; weeklyGoal: number }; courses: Course[]; sessions: Session[]; rests: { date: string; week: string }[]; circles: Circle[]; posts: Post[] };

export function dayInZone(zone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function shiftDay(day: string, amount: number): string {
  const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + amount); return d.toISOString().slice(0, 10);
}
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay(); return shiftDay(day, -((weekday + 6) % 7));
}
export function formatDay(day: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}
export function progress(w: Workspace, today: string) {
  const start = weekStart(today), end = shiftDay(start, 7);
  const completed = w.sessions.filter(s => s.done);
  const thisWeek = completed.filter(s => s.completedDate && s.completedDate >= start && s.completedDate < end);
  const learned = new Set(completed.map(s => s.completedDate).filter((d): d is string => !!d));
  const rests = new Set(w.rests.map(r => r.date));
  let cursor = learned.has(today) || rests.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  for (let n = 0; n < learned.size + rests.size + 1; n++) {
    if (learned.has(cursor)) streak++;
    else if (!rests.has(cursor)) break;
    cursor = shiftDay(cursor, -1);
  }
  return { minutes: thisWeek.reduce((n, s) => n + s.actualMinutes, 0), sessions: thisWeek.length, streak,
    allMinutes: completed.reduce((n, s) => n + s.actualMinutes, 0),
    xp: completed.reduce((n, s) => n + 10 + s.units * 5, 0), learned,
    finished: w.courses.filter(c => c.completed >= c.total).length };
}
export function sampleWorkspace(today: string): Workspace {
  const courses: Course[] = [
    { id: 'sample-learning', title: 'Learning How to Learn', platform: 'Coursera', url: 'https://www.coursera.org/learn/learning-how-to-learn', total: 10, completed: 4 },
    { id: 'sample-python', title: 'Python for Everybody', platform: 'Coursera', url: 'https://www.coursera.org/specializations/python', total: 20, completed: 4 },
  ];
  const base = { done: 0, actualMinutes: 0, units: 0, note: '', completedDate: null, completedAt: null };
  const planned: Session[] = [
    { ...base, id: 'sample-next', courseId: courses[0].id, topic: 'The science of learning', date: today, time: '09:00', minutes: 25 },
    { ...base, id: 'sample-second', courseId: courses[1].id, topic: 'Variables & expressions', date: today, time: '14:00', minutes: 30 },
    { ...base, id: 'sample-tomorrow', courseId: courses[1].id, topic: 'Practice with variables', date: shiftDay(today, 1), time: '09:00', minutes: 30 },
  ];
  const history: Session[] = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(today, -i - 1);
    return { ...base, id: `sample-history-${i}`, courseId: courses[i % 2].id, topic: i % 2 ? 'Learning reflection' : 'Python practice', date, time: '09:00', minutes: 25, done: 1, actualMinutes: 25, units: 1, completedDate: date, completedAt: `${date}T09:30:00Z` };
  });
  return { profile: { name: 'Yahye', timezone: 'Africa/Mogadishu', weeklyGoal: 150 }, courses, sessions: [...planned, ...history], rests: [], circles: [{ id: 'sample-circle', name: 'Python study circle', description: 'A little accountability goes a long way.', topic: 'Python', count: 3, joined: 0, owner: 0 }], posts: [] };
}
