import { getChatGPTUser } from '../../chatgpt-auth';
import { database } from '@/db';
import { dayInZone, weekStart, type Workspace, type Course, type Session, type Circle, type Post } from '@/lib/learning';
import { z } from 'zod';

export const dynamic = 'force-dynamic';
const string = z.string().trim().min(1).max(200);
const id = z.string().min(1).max(100);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d => {
  const parsed = new Date(`${d}T12:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === d;
}, 'Choose a valid date.');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const actions = z.discriminatedUnion('action', [
  z.object({ action: z.literal('course'), title: string, platform: string, url: z.string().trim().url().max(2000).refine(u => /^https?:\/\//.test(u), 'Use an http or https course link.'), total: z.number().int().min(1).max(10000), completed: z.number().int().min(0).max(10000) }),
  z.object({ action: z.literal('schedule'), courseId: id, topic: string, date, time, minutes: z.number().int().min(1).max(480), sessionId: id.optional() }),
  z.object({ action: z.literal('complete'), sessionId: id, minutes: z.number().int().min(1).max(480), units: z.number().int().min(0).max(10000), note: z.string().trim().max(2000) }),
  z.object({ action: z.literal('removeSession'), sessionId: id }),
  z.object({ action: z.literal('rest') }),
  z.object({ action: z.literal('profile'), name: z.string().trim().min(1).max(60), weeklyGoal: z.number().int().min(15).max(3000), timezone: z.string().max(100).refine(s => { try { new Intl.DateTimeFormat('en', { timeZone: s }); return true; } catch { return false; } }, 'Choose a valid timezone.') }),
  z.object({ action: z.literal('circle'), name: z.string().trim().min(3).max(80), topic: z.string().trim().min(1).max(60), description: z.string().trim().min(1).max(400) }),
  z.object({ action: z.literal('join'), circleId: id }),
  z.object({ action: z.literal('leave'), circleId: id }),
  z.object({ action: z.literal('post'), circleId: id, body: z.string().trim().min(1).max(1200), kind: z.enum(['check-in', 'goal']) }),
  z.object({ action: z.literal('removePost'), postId: id }),
]);
class InputError extends Error { constructor(message: string, public status = 400) { super(message); } }
function response(data: unknown, status = 200) { return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
async function readWorkspace(db: D1Database, userId: string, name: string): Promise<Workspace> {
  await db.prepare('INSERT OR IGNORE INTO profiles (user_id, name) VALUES (?, ?)').bind(userId, name).run();
  const results = await db.batch([
    db.prepare('SELECT name, timezone, weekly_goal AS weeklyGoal FROM profiles WHERE user_id = ?').bind(userId),
    db.prepare('SELECT id, title, platform, url, total, completed FROM courses WHERE user_id = ? ORDER BY created_at').bind(userId),
    db.prepare('SELECT id, course_id AS courseId, topic, date, time, minutes, done, actual_minutes AS actualMinutes, units, note, completed_date AS completedDate, completed_at AS completedAt FROM sessions WHERE user_id = ? ORDER BY date, time').bind(userId),
    db.prepare('SELECT date, week FROM rest_days WHERE user_id = ?').bind(userId),
    db.prepare(`SELECT c.id, c.name, c.description, c.topic, (SELECT COUNT(*) FROM members m WHERE m.circle_id = c.id) AS count,
      EXISTS(SELECT 1 FROM members m WHERE m.circle_id = c.id AND m.user_id = ?) AS joined,
      c.owner_id = ? AS owner FROM circles c ORDER BY c.created_at DESC LIMIT 100`).bind(userId, userId),
    db.prepare(`SELECT p.id, p.circle_id AS circleId, p.name, p.body, p.kind, p.created_at AS createdAt, p.user_id = ? AS own
      FROM posts p JOIN members m ON m.circle_id = p.circle_id AND m.user_id = ? ORDER BY p.created_at DESC LIMIT 300`).bind(userId, userId),
  ]);
  return { profile: results[0].results[0] as Workspace['profile'], courses: results[1].results as Course[], sessions: results[2].results as Session[], rests: results[3].results as Workspace['rests'], circles: results[4].results as Circle[], posts: results[5].results as Post[] };
}
export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return response({ error: 'Sign in to load your learning space.' }, 401);
  try { return response(await readWorkspace(database(), user.userId, user.fullName ?? 'Learner')); }
  catch (error) { console.error('Workspace load failed', error); return response({ error: 'Your learning space could not be loaded. Please try again.' }, 503); }
}
export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return response({ error: 'Sign in to save your progress.' }, 401);
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return response({ error: 'This request must come from your learning space.' }, 403);
  try {
    const length = Number(request.headers.get('content-length') ?? 0);
    if (length > 12000) throw new InputError('This entry is too long.');
    const raw = await request.text();
    if (raw.length > 12000) throw new InputError('This entry is too long.');
    const parsed = actions.safeParse(JSON.parse(raw));
    if (!parsed.success) throw new InputError(parsed.error.issues[0].message);
    const a = parsed.data, db = database(), uid = user.userId, now = new Date().toISOString();
    await db.prepare('INSERT OR IGNORE INTO profiles (user_id, name) VALUES (?, ?)').bind(uid, user.fullName ?? 'Learner').run();
    const profile = await db.prepare('SELECT name, timezone FROM profiles WHERE user_id = ?').bind(uid).first<{ name: string; timezone: string }>();
    const today = dayInZone(profile!.timezone);
    if (a.action === 'course') {
      if (a.completed > a.total) throw new InputError('Completed units cannot exceed total units.');
      await db.prepare('INSERT INTO courses (id, user_id, title, platform, url, total, completed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), uid, a.title, a.platform, a.url, a.total, a.completed, now).run();
    } else if (a.action === 'schedule') {
      const course = await db.prepare('SELECT id FROM courses WHERE id = ? AND user_id = ?').bind(a.courseId, uid).first();
      if (!course) throw new InputError('Choose one of your courses.', 404);
      if (a.sessionId) {
        const changed = await db.prepare('UPDATE sessions SET course_id = ?, topic = ?, date = ?, time = ?, minutes = ? WHERE id = ? AND user_id = ? AND done = 0').bind(a.courseId, a.topic, a.date, a.time, a.minutes, a.sessionId, uid).run();
        if (!changed.meta.changes) throw new InputError('This session is already completed or unavailable.', 409);
      } else await db.prepare('INSERT INTO sessions (id, user_id, course_id, topic, date, time, minutes) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), uid, a.courseId, a.topic, a.date, a.time, a.minutes).run();
    } else if (a.action === 'complete') {
      const s = await db.prepare('SELECT s.course_id, s.done, c.total - c.completed AS remaining FROM sessions s JOIN courses c ON c.id = s.course_id WHERE s.id = ? AND s.user_id = ?').bind(a.sessionId, uid).first<{ course_id: string; done: number; remaining: number }>();
      if (!s) throw new InputError('Session not found.', 404);
      if (s.done) throw new InputError('This session has already been logged.', 409);
      if (a.units > s.remaining) throw new InputError(`This course has ${s.remaining} units left.`);
      // Both statements run atomically. The pending-session predicate prevents double credit.
      const result = await db.batch([
        db.prepare('UPDATE courses SET completed = MIN(total, completed + ?) WHERE id = ? AND user_id = ? AND EXISTS(SELECT 1 FROM sessions WHERE id = ? AND user_id = ? AND done = 0)').bind(a.units, s.course_id, uid, a.sessionId, uid),
        db.prepare('UPDATE sessions SET done = 1, actual_minutes = ?, units = ?, note = ?, completed_date = ?, completed_at = ? WHERE id = ? AND user_id = ? AND done = 0').bind(a.minutes, a.units, a.note, today, now, a.sessionId, uid),
      ]);
      if (!result[1].meta.changes) throw new InputError('This session has already been logged.', 409);
    } else if (a.action === 'removeSession') {
      const result = await db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ? AND done = 0').bind(a.sessionId, uid).run();
      if (!result.meta.changes) throw new InputError('Only your pending sessions can be removed.', 404);
    } else if (a.action === 'rest') {
      if (await db.prepare('SELECT id FROM sessions WHERE user_id = ? AND completed_date = ? AND done = 1').bind(uid, today).first()) throw new InputError('You have already learned today. Your streak is safe.');
      const result = await db.prepare('INSERT OR IGNORE INTO rest_days (id, user_id, date, week) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), uid, today, weekStart(today)).run();
      if (!result.meta.changes) throw new InputError('You have already used your rest day this week.', 409);
    } else if (a.action === 'profile') {
      await db.prepare('UPDATE profiles SET name = ?, weekly_goal = ?, timezone = ? WHERE user_id = ?').bind(a.name, a.weeklyGoal, a.timezone, uid).run();
    } else if (a.action === 'circle') {
      const circleId = crypto.randomUUID();
      await db.batch([
        db.prepare('INSERT INTO circles (id, owner_id, name, description, topic, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(circleId, uid, a.name, a.description, a.topic, now),
        db.prepare('INSERT INTO members (circle_id, user_id, joined_at) VALUES (?, ?, ?)').bind(circleId, uid, now),
      ]);
    } else if (a.action === 'join') {
      if (!await db.prepare('SELECT id FROM circles WHERE id = ?').bind(a.circleId).first()) throw new InputError('Circle not found.', 404);
      await db.prepare('INSERT OR IGNORE INTO members (circle_id, user_id, joined_at) VALUES (?, ?, ?)').bind(a.circleId, uid, now).run();
    } else if (a.action === 'leave') {
      if (await db.prepare('SELECT id FROM circles WHERE id = ? AND owner_id = ?').bind(a.circleId, uid).first()) throw new InputError('As the host, keep your membership to support this circle.');
      await db.prepare('DELETE FROM members WHERE circle_id = ? AND user_id = ?').bind(a.circleId, uid).run();
    } else if (a.action === 'post') {
      if (!await db.prepare('SELECT circle_id FROM members WHERE circle_id = ? AND user_id = ?').bind(a.circleId, uid).first()) throw new InputError('Join this circle before posting.', 403);
      await db.prepare('INSERT INTO posts (id, circle_id, user_id, name, body, kind, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), a.circleId, uid, profile!.name, a.body, a.kind, now).run();
    } else if (a.action === 'removePost') {
      await db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').bind(a.postId, uid).run();
    }
    return response(await readWorkspace(db, uid, profile!.name));
  } catch (error) {
    if (error instanceof InputError) return response({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return response({ error: 'This entry could not be read.' }, 400);
    console.error('Workspace save failed', error);
    return response({ error: 'Your change could not be saved. Your input is still here; please try again.' }, 503);
  }
}
