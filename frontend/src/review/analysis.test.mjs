import test from 'node:test';
import assert from 'node:assert/strict';
import {groupReasons,loadAnalysis,analysisText} from './analysis.mjs';
const report={report_id:11,report_type:'FBS',readings:[{code:'FBS',unit:'mg/dL',value:'98.50'}]};
const sample=(r=report)=>({...r,syntheticOnly:true,clinicalRangesEnabled:false,
 readings:r.readings.map(x=>({...x,status_level:null,interval:null,reason:'MISSING_RANGE'}))});
test('confirmed FBS',()=>assert.deepEqual(groupReasons(report,sample()),[['MISSING_RANGE',['FBS']]]));
test('separate unit issue, even with reversed API order',()=>{
 const r={report_id:9,report_type:'FBC',readings:['WBC','RBC','HGB','PLT'].map(code=>({code,value:'1',unit:code==='PLT'?'/µL':'test'}))};
 const d=sample(r);d.readings.reverse()[0].reason='UNIT_MISMATCH';
 assert.deepEqual(groupReasons(r,d),[['MISSING_RANGE',['WBC','RBC','HGB']],['UNIT_MISMATCH',['PLT']]]);
});
for(const [name,patch] of Object.entries({unit:{unit:'other'},precision:{value:'98.5'},level:{status_level:'Normal'},
 interval:{interval:{}},code:{code:'PLT'},unknown:{reason:'UNKNOWN'}})){
 test('reject '+name,()=>{const d=sample();Object.assign(d.readings[0],patch);assert.throws(()=>groupReasons(report,d));});
}
for(const [name,patch] of Object.entries({wrongId:{report_id:12},partial:{readings:[]},live:{syntheticOnly:false},enabled:{clinicalRangesEnabled:true}})){
 test(name,()=>assert.throws(()=>groupReasons(report,{...sample(),...patch})));
}
test('languages',()=>{for(const k of Object.keys(analysisText('en')))assert.equal(new Set(['en','si','ta'].map(l=>analysisText(l)[k])).size,3);});
test('request contract',async t=>{
 const signal=new AbortController().signal;
 t.mock.method(globalThis,'fetch',async(path,opts)=>{
   assert.equal(path,'/api/reports/11/analysis');
   assert.equal(opts.headers['X-HealthBeat'],'dashboard');assert.equal(opts.signal,signal);
   assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');
   return {ok:true,json:async()=>sample()};
 });
 assert.deepEqual(await loadAnalysis(report,signal),[['MISSING_RANGE',['FBS']]]);
});
test('session expiry',async t=>{
 t.mock.method(globalThis,'fetch',async()=>({ok:false,status:401}));
 await assert.rejects(loadAnalysis(report),{status:401});
});
