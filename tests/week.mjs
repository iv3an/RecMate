import test from 'node:test';
import assert from 'node:assert/strict';
import {week,key,repeats,calendarFile} from '../lib/week.ts';
test('weekly goal survives the new year and counts distinct days only',()=>{
 const w=week(new Date(2027,0,1),['2026-12-27','2026-12-30','2026-12-30','2027-01-02'],{'2026-12-21':1},2);
 assert.equal(w.completed,1);assert.equal(w.streak,1);assert.equal(w.monday,'2026-12-28');
 assert.equal(key(w.dates[6]),'2027-01-03')
});
test('four weekly sessions retain local time',()=>assert.deepEqual(repeats(new Date(2027,2,7,15),true).map(d=>new Date(d).getHours()),[15,15,15,15]));
test('calendar export includes reminder and prevents extra fields',()=>{
 const data=calendarFile('a',new Date().toISOString(),'Legs\nATTENDEE:x');assert.ok(data.includes('TRIGGER:-PT30M'));assert.ok(!data.includes('\nATTENDEE'))
})
