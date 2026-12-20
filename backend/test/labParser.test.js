import test from 'node:test';
import assert from 'node:assert/strict';
import { extractLabCandidates } from '../src/parsers/labParser.js';
const parse = (type,...texts)=>extractLabCandidates(type,texts.map(text=>({text})));
test('report 6 isolates the FBS row',()=>{
    const result=parse('FBS','Report Type: Fasting Blood Sugar (FBS)\nFBS : 95 mg/dL');
    assert.deepEqual(result.candidates,[{code:'FBS',value:'95',unit:'mg/dL',page:1,line:2}]);
    assert.equal(result.requiresManualReview,true);
});
test('file size labels are not readings',()=>{
    for(const n of ['BELOW | 5,242,879 bytes','EXACT | 5,242,880 bytes'])
        assert.deepEqual(parse('FBC','Synthetic FBC report\n'+n).candidates,[]);
});
test('preserves four FBC values and trailing zeros',()=>{
    const rows=parse('FBC','WBC 7.50 10^9/L\nRBC 4.80 10^12/L\nHB 14.20 g/dL\nPlatelets 250 10^9/L').candidates;
    assert.deepEqual(rows.map(r=>[r.code,r.value]),[['WBC','7.50'],['RBC','4.80'],['HGB','14.20'],['PLT','250']]);
});
test('keeps missing units unknown',()=>assert.equal(parse('FBC','WBC 7.5').candidates[0].unit,null));
test('skips reference ranges and uncertain digits',()=>assert.equal(parse('FBS','FBS 70-99\nFBS 9S mg/dL\nFBS < 90 mg/dL').candidates.length,0));
test('blocks conflicting heading',()=>assert.equal(parse('FBC','Report Type: Fasting Blood Sugar (FBS)\nWBC 7').candidates.length,0));
test('blocks mixed families',()=>assert.equal(parse('FBS','WBC 7\nFBS 95').candidates.length,0));
test('flags repeated values across pages',()=>{
    const result=parse('FBS','FBS 95 mg/dL','FBS 96 mg/dL');
    assert.equal(result.candidates[1].page,2);
    assert.match(result.warnings.join(' '),/Multiple/);
});
test('skips incompatible units',()=>assert.equal(parse('FBS','FBS 95 g/L').candidates.length,0));
test('ignores unqualified glucose',()=>assert.equal(parse('FBS','Glucose 95 mg/dL').candidates.length,0));
