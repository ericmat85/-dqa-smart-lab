import test from 'node:test';import assert from 'node:assert/strict';
import {trialResourceMode,resourceFreeTrial,trialResourceLabel} from '../src/trialResourcePolicy.mjs';
import {isManualTrialProfile,inferredTrialType} from '../src/trialTypes.mjs';
import {prepareSharedDraftForm,scheduleDraftCommand} from '../src/sharedScheduleDrafts.mjs';
import {batchDateDefaults,buildBatchCommand} from '../src/batchScheduling.mjs';
import {equipmentMatches} from '../src/scheduleEquipment.mjs';
import {capabilityCompatibility} from '../src/equipmentCapabilities.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const operator={id:id(2),revision:1},editing={businessDatabase:true,requestDatabaseId:id(1),requestRevision:1,draftRevision:0,title:'跌落試驗',quantity:3};
test('manual drop and external EMC keep distinct resource policies',()=>{
 assert.equal(trialResourceMode(editing),'NONE');assert.equal(trialResourceLabel(editing),'人工操作，不需要設備');assert.equal(trialResourceMode({title:'EMC 電磁相容'}),'OUTSOURCED');assert.equal(resourceFreeTrial({title:'高溫試驗'}),false);
});
test('manual and outsourced native draft commands never carry stale device selections',()=>{
 const form={ownerId:operator.id,equipmentCount:3,equipmentId:'EQ-001',equipmentIds:['EQ-002'],sampleSpaceUnits:'',time:'2026-12-01',end:'2026-12-01'};
 for(const row of [editing,{...editing,title:'EMC 電磁相容',outsourced:true}]){const c=scheduleDraftCommand(row,form,{equipment:[],executors:[operator]});assert.deepEqual(c.data.equipment_ids,[]);assert.deepEqual(c.data.equipment_revisions,{});assert.equal(c.data.sample_space_units,1);assert.equal(c.data.executor_id,operator.id);}
 assert.throws(()=>scheduleDraftCommand({...editing,title:'高溫試驗'},form,{equipment:[],executors:[operator]}));
});
test('batch drop does not require a machine count or quota',()=>{const c=buildBatchCommand(id(9),[{...editing,id:'drop',requestId:'REQ',preapprovalWorkflow:true}],{}, batchDateDefaults());assert.equal(c.selection[0].equipment_count,0);assert.equal(c.selection[0].sample_space_units,1);});
test('renamed bound machine is accepted only inside its complete condition range',()=>{
 const tid=id(3),mid=id(4),conditions=[{kind:'TEMPERATURE',unit:'°C',lower:98,upper:102}],sources=[{trial_id:tid,equipment_ids:[mid],conditions}];
 const m={id:'EQ-001',databaseId:mid,name:'複合式環境試驗機 A',capabilities:[{kind:'TEMPERATURE',unit:'°C',lower:-40,upper:150}]};
 assert.equal(equipmentMatches('高溫試驗',m,tid,sources),true);
 assert.equal(equipmentMatches('高溫試驗',{...m,capabilities:[{kind:'TEMPERATURE',unit:'°C',lower:0,upper:95}]},tid,sources),false);
 assert.equal(equipmentMatches('高溫試驗',{...m,databaseId:id(8)},tid,sources),false);
 assert.equal(capabilityCompatibility({...m,capabilities:[{kind:'TEMPERATURE',unit:'°C',lower:0,upper:100}]},conditions).compatible,false);
});
const {explicitHours}=await import('../src/trialSourceFacts.mjs');
test('an explicit total duration keeps detailed dwell and cycle times without changing legacy ambiguity checks',()=>{
 assert.equal(explicitHours({specification:'試驗總工時：48 小時。\n高溫停留30分鐘；低溫停留30分鐘；總共45循環。'}),48);
 assert.equal(explicitHours({specification:'項目名稱：\nTotal test duration: 20 hours\n1200 cycles, dwell 30 seconds.'}),20);
 assert.throws(()=>explicitHours({specification:'試驗總工時：48 小時。\n試驗總工時：24 小時。'}));
 assert.throws(()=>explicitHours({specification:'試驗時間48小時；停留30分鐘'}));
});

test('general performance uses signed hours and clears equipment for manual and batch scheduling',()=>{
 const row={...editing,id:'general',requestId:'REQ',preapprovalWorkflow:true,title:'一般性能試驗',equipmentMode:'NONE',specification:'試驗總工時：72 小時'};
 assert.equal(isManualTrialProfile('GENERAL_PERFORMANCE'),true);
 assert.equal(isManualTrialProfile('UNVERIFIED'),false);
 assert.equal(inferredTrialType('GENERAL_PERFORMANCE'),'OPERATION');
 const form=prepareSharedDraftForm({editing:row,form:{equipmentId:'EQ-001',time:'2027-01-04',end:'2027-01-06',ownerId:operator.id},equipment:[]});
 assert.equal(form.durationHours,72);
 assert.deepEqual(scheduleDraftCommand(row,form,{equipment:[],executors:[operator]}).data.equipment_ids,[]);
 assert.equal(buildBatchCommand(id(9),[row],{},batchDateDefaults()).selection[0].equipment_count,0);
});
