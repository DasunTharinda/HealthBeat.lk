import test from 'node:test';
import assert from 'node:assert/strict';
import {badgeText,statusRows,examples} from './badgeModel.mjs';
import {analysisText} from './analysis.mjs';
import {classifyVerified} from '../../../backend/src/services/referenceRange.js';
for(const lang of ['en','si','ta'])test(lang+' labels for all API reasons',()=>{
 const words=badgeText(lang);
 for(const reason of Object.keys(analysisText(lang)).filter(x=>x===x.toUpperCase())){
   assert.ok(words[reason]);
   assert.deepEqual(statusRows([[reason,['FBS']]]),[{reason,code:'FBS'}]);
 }
 for(const item of examples)assert.ok(words[item.level]&&words[item.desc]);
});
for(const {level,value} of examples)test('example agrees with classifier '+level,()=>{
 const p={param_id:1,report_type:'FBS',param_code:'FBS',unit:'mg/dL',male_min:'10',male_max:'20'};
 const r={...p,gender:'Male',verification_status:'Verified',verified_unit:p.unit,
  verified_value:String(value),verified_value_text:String(value)};
 assert.equal(classifyVerified(r,p).status_level,level);
 assert.throws(()=>statusRows([[level,['FBS']]]));
});
test('platelet unit warning stays separate',()=>{
 const rows=statusRows([['MISSING_RANGE',['WBC','RBC','HGB']],['UNIT_MISMATCH',['PLT']]]);
 assert.equal(rows.length,4);
 assert.deepEqual(rows[3],{code:'PLT',reason:'UNIT_MISMATCH'});
});
test('unknown reason fails closed',()=>assert.throws(()=>statusRows([['OTHER_REASON',['FBS']]])));
