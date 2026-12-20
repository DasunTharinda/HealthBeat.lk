import test from 'node:test';
import assert from 'node:assert/strict';
import {guideFor} from './testGuide.mjs';
const all=['WBC','RBC','HGB','PLT','FBS'];
for(const [lang,script] of [['en',/[a-z]/],['si',/[\u0d80-\u0dff]/],['ta',/[\u0b80-\u0bff]/]]){
 for(const type of ['FBC','FBS'])test(type+' '+lang,()=>{
   const g=guideFor(type,all,lang);
   assert.equal(g.language,lang);
   assert.deepEqual(g.items.map(x=>x.code),type==='FBC'?all.slice(0,4):['FBS']);
   for(const s of [g.title,g.note,...g.items.flatMap(x=>[x.name,x.description])]){
     assert.match(s,script);assert.doesNotMatch(s,/\d/);
   }
 });
}
test('preserve order and remove unsupported codes',()=>assert.deepEqual(
 guideFor('FBC',['PLT','FBS','PLT','constructor','WBC'],'en').items.map(i=>i.code),['PLT','WBC']));
test('no invented tests',()=>assert.deepEqual(guideFor('FBC',[],'en').items,[]));
test('unknown type',()=>assert.deepEqual(guideFor('X',all,'en').items,[]));
test('fallback language',()=>assert.equal(guideFor('FBS',all,'x').language,'en'));
