import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directory,compatibility,trainingToday} from '../lib/discovery.ts';
const now=new Date('2026-12-28T12:00:00');
const me={gym:'a',days:[1,3,5],start_hour:18,level:'Intermediate',goal:'Strength',today:now.toISOString()};
test('empty gyms are searchable, punctuation and case ignored',()=>{
 assert(directory([], 'TAMPA crunch').length>=4);
 assert.deepEqual(directory(['Example Club, Miami','Example Club Miami'],'miami club'),['Example Club Miami']);
});
test('same gym and shared hours rank above level alone',()=>{
 const peer={...me,days:[1],goal:'Endurance',level:'Beginner',start_hour:19};
 assert(compatibility(me,peer,now).score>compatibility(me,{...me,gym:'b',start_hour:8},now).score);
 assert(!compatibility(me,{...peer,start_hour:9},now).reasons.some(x=>x.includes('shared')));
});
test('training today expires on the next local date',()=>{
 assert(trainingToday(me,now));
 assert(!trainingToday(me,new Date('2026-12-29T00:00:00')));
 assert(!trainingToday({...me,today:null},now));
});
