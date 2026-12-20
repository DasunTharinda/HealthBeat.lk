import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyVerified } from '../src/services/referenceRange.js';

// Arbitrary comparison fixtures only. Never seed these numbers into a database.
const row = {verification_status:'Verified',gender:'Male',param_id:1, report_type:'FBS',
    verified_value:'2.0000',verified_value_text:'2.00',verified_unit:'mg/dL'};
const param = {param_id:1,report_type:'FBS',param_code:'FBS',unit:'mg/dL',
    male_min:'1.00',male_max:'3.00',female_min:'4.00',female_max:'5.00'};
const run = (r={},p={}) => classifyVerified({...row,...r},{...param,...p});
for (const [v,expected] of [['0.9999','Low'],['1','Normal'],['2.25','Normal'],
    ['3.0000','Normal'],['3.0001','High']]) {
    test('boundary '+v,()=>assert.equal(run({verified_value:v,verified_value_text:v}).status_level,expected));
}
test('select female interval',()=>assert.deepEqual(run({gender:'Female'}),
    {status_level:'Low',reason:null,interval:{min:'4.00',max:'5.00',unit:'mg/dL'}}));
test('verified value takes precedence over OCR',()=>assert.equal(run({ocr_raw_value:'9'}).status_level,'Normal'));
for (const [code,unit] of [['PLT','10^9/L'],['WBC','10^9/L'],['RBC','10^12/L'],['HGB','g/dL']]) {
    test(code,()=>assert.equal(run({report_type:'FBC',verified_unit:unit},
        {report_type:'FBC',param_code:code,unit}).status_level,'Normal'));
}
for (const [name,r,p,reason] of [
    ['pending',{verification_status:'Pending'},{},'NOT_VERIFIED'],
    ['other',{gender:'Other'},{},'NO_APPLICABLE_RANGE'],
    ['missing gender',{gender:null},{},'NO_APPLICABLE_RANGE'],
    ['no fallback',{gender:'Female'},{female_max:null},'MISSING_RANGE'],
    ['no min',{},{male_min:null},'MISSING_RANGE'],
    ['reversed',{},{male_min:'4'},'INVALID_RANGE'],
    ['equal',{},{male_min:'3'},'INVALID_RANGE'],
    ['empty',{},{male_max:''},'INVALID_RANGE'],
    ['wrong type',{report_type:'FBC'},{},'PARAMETER_MISMATCH'],
    ['wrong id',{},{param_id:2},'PARAMETER_MISMATCH'],
    ['wrong code',{},{param_code:'HGB'},'UNSUPPORTED_PARAMETER'],
    ['alternate unit',{verified_unit:'mmol/L'},{},'UNIT_MISMATCH'],
    ['catalogue unit',{},{unit:'mmol/L'},'UNIT_MISMATCH'],
    ['platelet scale',{report_type:'FBC',verified_unit:'/µL',verified_value:'250.0000',verified_value_text:'250'},
        {report_type:'FBC',param_code:'PLT',unit:'10^9/L'},'UNIT_MISMATCH'],
    ['different saved text',{verified_value_text:'3'},{},'INVALID_VALUE']
]) test(name,()=>assert.deepEqual(run(r,p),{status_level:null,reason,interval:null}));
for (const v of [null,undefined,'',' 2','-2','2e0','2.00001','NaN','100000000',2]) {
    test('invalid '+String(v),()=>assert.equal(run({verified_value:v,verified_value_text:v}).reason,'INVALID_VALUE'));
}
