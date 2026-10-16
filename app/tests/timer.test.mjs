import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elapsedTime, pauseTimer, finishTimer, timerText, parseTimer } from '../lib/learning/timer.ts';
const timer={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',courseId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',plannedMinutes:30,topic:'Practise Python',elapsedMs:0,startedAt:1000,status:'running',reflection:''};
test('elapsed time survives a suspended tab and caps at the target',()=>{assert.equal(elapsedTime(timer,301000),300000);assert.equal(elapsedTime(timer,5000000),1800000);assert.equal(elapsedTime(timer,0),0);});
test('pausing excludes break time and resuming preserves elapsed time',()=>{const paused=pauseTimer(timer,121000);assert.equal(elapsedTime(paused,901000),120000);const resumed={...paused,status:'running',startedAt:901000};assert.equal(elapsedTime(resumed,961000),180000);assert.equal(finishTimer(resumed,961000).elapsedMs,180000);});
test('timer state round trips and rejects corrupt or oversized drafts',()=>{assert.deepEqual(parseTimer(JSON.stringify(timer)),timer);for(const invalid of ['null','{"status":"running"}',JSON.stringify({...timer,plannedMinutes:0}),JSON.stringify({...timer,startedAt:null}),JSON.stringify({...timer,reflection:'x'.repeat(2001)})])assert.equal(parseTimer(invalid),null);});
test('remaining seconds round up without going below zero',()=>{assert.equal(timerText(1799999),'30:00');assert.equal(timerText(59001),'01:00');assert.equal(timerText(0),'00:00');assert.equal(timerText(-1),'00:00');});
test('completed units survive timer drafts and reject invalid counts',()=>{
 assert.equal(parseTimer(JSON.stringify({...timer,completedUnits:2})).completedUnits,2);
 for(const units of [-1,0.5,10001,'1']) assert.equal(parseTimer(JSON.stringify({...timer,completedUnits:units})),null);
});
