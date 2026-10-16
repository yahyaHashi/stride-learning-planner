import test from 'node:test';
import assert from 'node:assert/strict';
import { dayInZone, shiftDay, weekStart, progress, sampleWorkspace } from '../lib/learning.ts';

const today = '2026-10-05';
const empty = () => ({ profile: { name: 'Learner', timezone: 'Africa/Mogadishu', weeklyGoal: 150 }, courses: [], sessions: [], rests: [], circles: [], posts: [] });
const done = (date, minutes = 25) => ({ id: `s-${date}`, courseId: 'c', topic: 'Practice', date, time: '09:00', minutes, done: 1, actualMinutes: minutes, units: 1, note: '', completedDate: date, completedAt: `${date}T09:30:00Z` });

test('Mogadishu learning day rolls over at 21:00 UTC', () => {
  assert.equal(dayInZone('Africa/Mogadishu', new Date('2026-10-04T20:59:59Z')), '2026-10-04');
  assert.equal(dayInZone('Africa/Mogadishu', new Date('2026-10-04T21:00:00Z')), today);
});
test('week boundaries are Monday through Sunday, including month changes', () => {
  assert.equal(weekStart('2026-10-04'), '2026-09-28');
  assert.equal(weekStart(today), today);
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
});
test('empty accounts have zero actual progress', () => {
  const p = progress(empty(), today);
  assert.equal(p.streak, 0); assert.equal(p.minutes, 0); assert.equal(p.xp, 0);
});
test('multiple sessions on one day earn one streak day', () => {
  const w = empty(); w.sessions = [done(today), done(today, 30), done('2026-10-04')];
  const p = progress(w, today);
  assert.equal(p.streak, 2); assert.equal(p.minutes, 55); assert.equal(p.sessions, 2);
});
test('one recorded rest preserves a streak without adding a learning day or minutes', () => {
  const w = empty(); w.sessions = [done('2026-10-03'), done('2026-10-02')];
  w.rests = [{ date: '2026-10-04', week: '2026-09-28' }];
  const p = progress(w, today);
  assert.equal(p.streak, 2); assert.equal(p.allMinutes, 50); assert.equal(p.minutes, 0);
});
test('an unrecorded missed day breaks the streak', () => {
  const w = empty(); w.sessions = [done('2026-10-03'), done('2026-10-02')];
  assert.equal(progress(w, today).streak, 0);
});
test('sample progress is based on its actual completed sessions', () => {
  const p = progress(sampleWorkspace(today), today);
  assert.equal(p.streak, 7); assert.equal(p.allMinutes, 175); assert.equal(p.minutes, 0);
});
