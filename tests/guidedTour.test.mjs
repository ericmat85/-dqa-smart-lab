import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryStorage,tourDatabaseName} from '../src/guidedTourStorage.mjs';
import {guidedStepDone,GUIDED_STEPS} from '../src/guidedTourSteps.mjs';
test('private storage supports native-style access without touching other stores',()=>{
 let changes=0;const first=memoryStorage({case:'original'},()=>changes++),second=memoryStorage();first.setItem('case','updated');first.extra=12;assert.equal(first.getItem('case'),'updated');assert.equal(first.extra,'12');assert.equal(first.length,2);assert.equal(first.key(0),'case');assert.deepEqual({...first},{case:'updated',extra:'12'});assert.equal(second.getItem('case'),null);first.removeItem('case');assert.equal(first.getItem('case'),null);first.clear();assert.equal(first.length,0);assert.equal(changes,4);
 assert.equal(tourDatabaseName('dqa_lab_demo_reports'),null);assert.equal(tourDatabaseName('dqa-guided-tour-a123-45'),'dqa-tour-reports-a123-45');
});
test('visitor cannot advance checkpoints before real request, schedule and report actions complete',()=>{
 assert.equal(GUIDED_STEPS.length,11);assert.deepEqual([...new Set(GUIDED_STEPS.map(s=>s.stage))],[1,2,3,4,5,6,7,8,9]);for(let i=0;i<11;i++)assert.equal(guidedStepDone(i,{}),false);
 const states=[{request:{status:'已核准'}},{request:{lmsReview:{approval:1}}},{request:{lmsReview:{approval:2}}},{schedule:{reservationId:'saved'}},{lab:{status:'試驗中',acceptedAt:'2026-11-04T00:00:00Z'}},{lab:{status:'已完成'},equipmentVisited:true},{report:{stage:'level2'}},{report:{stage:'level3'}},{report:{stage:'view'}},{report:{stage:'archived'}},{report:{stage:'archived'},pdfVisited:true}];states.forEach((state,i)=>assert.equal(guidedStepDone(i,state),true));assert.equal(guidedStepDone(10,{report:{stage:'archived'}}),false);assert.equal(guidedStepDone(7,{report:{stage:'level2'}}),false);assert.equal(guidedStepDone(6,{report:{stage:'level3'}}),true);assert.equal(guidedStepDone(4,{lab:{status:'已完成',acceptedAt:'2026-11-04T00:00:00Z'}}),true);
});

import {TOUR_CHAPTERS,tourChapterIndex,tourProgress,tourCommand} from '../src/tourJourney.mjs';
test('the four chapters retain every guarded checkpoint in workflow order',()=>{
 assert.deepEqual(TOUR_CHAPTERS.flatMap(c=>c.steps),GUIDED_STEPS.map((_,i)=>i));
 assert.equal(tourChapterIndex(2),0);assert.equal(tourChapterIndex(3),1);assert.equal(tourChapterIndex(6),2);assert.equal(tourChapterIndex(10),3);
 assert.deepEqual(tourProgress(0,false),{total:11,finished:0,chapter:0});assert.equal(tourProgress(10,false).finished,10);assert.equal(tourProgress(10,true).finished,11);assert.equal(guidedStepDone(10,{report:{stage:'archived'}}),false);
});
test('assistant copy hints expose only the supported practice commands',()=>{
 assert.equal(tourCommand('在助理輸入 /demo fill in manager，再送出。'),'/demo fill in manager');assert.equal(tourCommand('Use /create a demo report now.'),'/create a demo report');assert.equal(tourCommand('/demo accelerator'),'/demo accelerator');assert.equal(tourCommand('/delete all requests'),'');assert.equal(tourCommand('下一步為核准委託單'),'');
});

import {assistantCommand} from '../src/assistantCommands.mjs';
test('every command in the practice checklist is accepted by the actual assistant router',()=>{
 const commands=GUIDED_STEPS.flatMap(step=>step.instructions.flatMap(text=>[...text.matchAll(/\/[a-z][a-z ]+/ig)].map(match=>match[0].trim())));
 assert.equal(commands.length,4);for(const command of commands)assert.ok(assistantCommand(command),command);
});
