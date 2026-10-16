import test from 'node:test';
import assert from 'node:assert/strict';
import { zonedTimestamp, zonedFields, sessionTime, repeatedSchedule, sessionStatus } from '../lib/learning/planner.ts';
test('planner wall times use the learner zone rather than browser timezone',()=>{
 assert.equal(zonedTimestamp('2026-10-07','19:00','Africa/Mogadishu'),'2026-10-07T16:00:00.000Z');
 assert.deepEqual(zonedFields('2026-10-07T16:00:00Z','Africa/Mogadishu'),{date:'2026-10-07',time:'19:00'});
 assert.equal(zonedTimestamp('2026-01-07','19:00','America/New_York'),'2026-01-08T00:00:00.000Z');
 assert.equal(zonedTimestamp('2026-07-07','19:00','America/New_York'),'2026-07-07T23:00:00.000Z');
});
test('nonexistent daylight-saving times and invalid dates are rejected',()=>{
 assert.throws(()=>zonedTimestamp('2026-03-08','02:30','America/New_York'),/unavailable/);
 assert.throws(()=>zonedTimestamp('2026-02-30','19:00','Africa/Mogadishu'),/unavailable/);
 assert.throws(()=>zonedTimestamp('2026-10-07','25:00','Africa/Mogadishu'),/valid/);
});
test('end time rolls over midnight in the learner timezone',()=>{
 assert.equal(sessionTime({scheduled_at:'2026-10-07T20:45:00Z',planned_minutes:30},'Africa/Mogadishu'),'11:45 PM–12:15 AM');
});
test('repeats preserve local time across daylight saving and skip weekends', () => {
 assert.deepEqual(repeatedSchedule('2026-03-07T14:00:00Z','America/New_York','daily',3), ['2026-03-07T14:00:00.000Z','2026-03-08T13:00:00.000Z','2026-03-09T13:00:00.000Z']);
 assert.deepEqual(repeatedSchedule('2026-10-09T16:00:00Z','Africa/Mogadishu','weekdays',3), ['2026-10-09T16:00:00.000Z','2026-10-12T16:00:00.000Z','2026-10-13T16:00:00.000Z']);
 assert.deepEqual(repeatedSchedule('2026-10-10T16:00:00Z','Africa/Mogadishu','weekdays',2), ['2026-10-12T16:00:00.000Z','2026-10-13T16:00:00.000Z']);
 assert.deepEqual(repeatedSchedule('2026-10-07T16:00:00Z','Africa/Mogadishu','weekly',2), ['2026-10-07T16:00:00.000Z','2026-10-14T16:00:00.000Z']);
 assert.throws(() => repeatedSchedule('2026-03-07T07:30:00Z','America/New_York','daily',2), /unavailable/);
 assert.throws(() => repeatedSchedule('2026-10-07T16:00:00Z','Africa/Mogadishu','daily',13), /2 to 12/);
});

test('unlogged plans expire at their end, completion takes priority and inputs stay unchanged', () => {
 const plan={scheduled_at:'2026-10-13T17:00:00Z',planned_minutes:60,completed_at:null};
 assert.equal(sessionStatus(plan,Date.parse('2026-10-13T16:59:59Z')),'scheduled');
 assert.equal(sessionStatus(plan,Date.parse('2026-10-13T17:00:00Z')),'due');
 assert.equal(sessionStatus(plan,Date.parse('2026-10-13T17:59:59Z')),'due');
 assert.equal(sessionStatus(plan,Date.parse('2026-10-13T18:00:00Z')),'expired');
 assert.equal(sessionStatus({...plan,completed_at:'2026-10-13T17:30:00Z'},Date.parse('2026-10-14T00:00:00Z')),'completed');
 assert.equal(plan.completed_at,null);
});
