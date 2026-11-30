import test from 'node:test';
import assert from 'node:assert/strict';
import {RESOURCE_ICON_PRESETS,resourceIconImageValid,resourceIconFields} from '../src/resourceIcons.mjs';
import {equipmentPayload,materialPayload} from '../src/resourceCommands.mjs';
const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAl0lEQVR4nO3QMREAIBDAsB9RinZcgIwMdMje66x97s9GB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoD1Gu1IsuMA+PgAAAABJRU5ErkJggg==";
test('resource metadata keeps the legacy payload unless icons are explicitly edited',()=>{
 assert.deepEqual(resourceIconFields({},'equipment'),{});assert.deepEqual(resourceIconFields({iconPreset:'temperature',iconImage:''},'equipment'),{iconPreset:'temperature',iconImage:''});
 for(const kind of ['equipment','material'])assert.equal(RESOURCE_ICON_PRESETS[kind].length,8);
});
test('only normalized PNG thumbnails and valid per-kind presets can be saved',()=>{
 assert(resourceIconImageValid(image));assert.deepEqual(resourceIconFields({iconPreset:'upload',iconImage:image},'material'),{iconPreset:'upload',iconImage:image});
 for(const value of ['',image+'a'.repeat(24000),'data:image/svg+xml;base64,PHN2Zz4=','data:image/png;base64,YmFk'])assert.equal(resourceIconImageValid(value),false);
 for(const [kind,preset] of [['material','temperature'],['equipment','chip'],['equipment','not-a-preset']])assert.throws(()=>resourceIconFields({iconPreset:preset,iconImage:''},kind));
 assert.throws(()=>resourceIconFields({iconPreset:'weather',iconImage:image},'equipment'));
});
test('resource commands send icon metadata without changing resource and stock fields',()=>{
 const equipment=equipmentPayload({id:'EQ-1',name:'Synthetic',spaceUnits:6,dailyHours:24,iconPreset:'temperature',iconImage:''});assert.equal(equipment.space_units,6);assert.equal(equipment.display_details.iconPreset,'temperature');
 const material=materialPayload({id:'MAT-1',name:'Synthetic',quantity:6,available:4,minStock:1,iconPreset:'chip',iconImage:''});assert.equal(material.total_quantity,6);assert.equal(material.available_quantity,4);assert.equal(material.display_details.iconPreset,'chip');
});
