import test from 'node:test';
import assert from 'node:assert/strict';
import {labAuditTime} from '../src/labAuditTime.mjs';

test('database operation timestamps and legacy ISO audit fields display in Taipei with seconds',()=>{
 for(const field of ['createdAt','created_at','at','time'])assert.equal(labAuditTime({[field]:'2026-11-29T18:03:04Z'}),'2026/11/30 02:03:04');
 assert.equal(labAuditTime({createdAt:'2026-11-30T02:03:04+08:00'}),'2026/11/30 02:03:04');
});
test('missing and invalid timestamps cannot be replaced by the current time',()=>{
 for(const event of [{},{at:'bad'},{time:'bad'},{createdAt:null},{created_at:'2026-11-30TbadZ'}])assert.equal(labAuditTime(event),'未提供時間');
 assert.equal(labAuditTime({at:'bad',createdAt:'2026-11-29T18:03:04Z'}),'2026/11/30 02:03:04');
});
test('absolute source time wins over a legacy display string and records are never changed',()=>{
 const event={time:'11/29/2026, 18:03:04',at:'2026-11-29T18:03:04Z'},before=structuredClone(event);
 assert.equal(labAuditTime(event),'2026/11/30 02:03:04');assert.deepEqual(event,before);
 assert.equal(labAuditTime({time:'2026/11/30 02:03:04'}),'2026/11/30 02:03:04');
});
