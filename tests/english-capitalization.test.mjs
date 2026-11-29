import test from 'node:test';
import assert from 'node:assert/strict';
import {englishTitleCase,businessNounCase} from '../src/englishCapitalization.mjs';
import {uiEnglishCase} from '../src/uiCapitalization.mjs';
test('English noun labels use title case with internal connecting words',()=>{
 for(const [source,expected] of [['Test scheduling','Test Scheduling'],['Accounts and permissions','Accounts and Permissions'],['high-temperature test','High-Temperature Test'],['temperature and humidity chamber','Temperature and Humidity Chamber'],['AI report generation','AI Report Generation'],['in progress','In Progress']])assert.equal(englishTitleCase(source),expected);
});
test('technical units retain their exact case even beside capitalized names',()=>{
 for(const unit of ['mA','kPa','mm/min','Hz','%RH','°C','m/s²','g/m³'])assert.equal(englishTitleCase(unit),unit);
 assert.equal(englishTitleCase('voltage test 100 mV / 5 mA'),'Voltage Test 100 mV / 5 mA');
});
test('identifiers, mixed-case brands, filenames and URLs are not recased',()=>{
 for(const source of ['EQ-demo','REQ-a9b7','#RT-2','report_v1.xlsx','signed acceptance report.xlsx','https://example.invalid/lab','user@example.invalid','eMMC','iPhone','OpenAI'])assert.equal(englishTitleCase(source),source);
 assert.equal(englishTitleCase('acme test fixture',{protectedTerms:['acme']}),'acme Test Fixture');
});
test('Chinese originals, notes, specifications and approved names keep their original content',()=>{
 for(const field of ['notes','specification','maintenancePlan','manufacturer','customer_name'])assert.equal(businessNounCase('approved lower-case text',field),'approved lower-case text');
 assert.equal(businessNounCase('test chamber','name',{language:'zh-TW'}),'test chamber');assert.equal(businessNounCase('未知設備 abc','name'),'未知設備 abc');
});
test('authored labels are formatted while explanatory sentences stay sentence case',()=>{
 assert.equal(uiEnglishCase('Test scheduling',{language:'en',label:true}),'Test Scheduling');
 assert.equal(uiEnglishCase('The original data and signed reports are retained.',{language:'en',label:true}),'The original data and signed reports are retained.');
 assert.equal(uiEnglishCase('test chamber',{language:'zh-TW',label:true}),'test chamber');
});
