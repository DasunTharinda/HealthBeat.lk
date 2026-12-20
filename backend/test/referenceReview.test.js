// Test fixtures only. See docs/reference-review.md. Never seed the application.
import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyVerified} from '../src/services/referenceRange.js';
const examples=[
 ['WBC','10^9/L','3.70','10.50','3.70','10.50'],
 ['RBC','10^12/L','4.50','6.20','4.00','5.20'],
 ['HGB','g/dL','13.20','17.70','11.90','15.50'],
 ['PLT','10^9/L','150.00','400.00','150.00','400.00'],
 ['FBS','mg/dL','70.00','99.00','70.00','99.00']
];
for(const [i,[param_code,unit,male_min,male_max,female_min,female_max]] of examples.entries()){
 const key={param_id:i+1,report_type:param_code==='FBS'?'FBS':'FBC'};
 const p={...key,param_code,unit,male_min,male_max,female_min,female_max};
 const run=(gender,s,u=unit)=>classifyVerified({...key,verification_status:'Verified',gender,
   verified_unit:u,verified_value:s,verified_value_text:s},p);
 for(const [gender,lo,hi] of [['Male',male_min,male_max],['Female',female_min,female_max]]){
   const below=(Number(lo)-0.0001).toFixed(4),above=(Number(hi)+0.0001).toFixed(4);
   for(const [where,value,expected] of [['below',below,'Low'],['minimum',lo,'Normal'],
     ['maximum',hi,'Normal'],['above',above,'High']]){
      test('draft '+param_code+' '+gender+' '+where,()=>{
        assert.deepEqual(run(gender,value),{status_level:expected,reason:null,interval:{min:lo,max:hi,unit}});
      });
   }
 }
 test(param_code+' refuses an unsupported profile',()=>{
   assert.equal(run('Other',male_min).reason,'NO_APPLICABLE_RANGE');
 });
 test(param_code+' refuses another unit',()=>{
   assert.deepEqual(run('Male','250',param_code==='PLT'?'/µL':'unknown'),
     {reason:'UNIT_MISMATCH',status_level:null,interval:null});
 });
}
