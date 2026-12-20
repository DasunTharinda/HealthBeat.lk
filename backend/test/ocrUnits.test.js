import test from 'node:test';
import assert from 'node:assert/strict';
import { extractLabCandidates } from '../src/parsers/labParser.js';
const parse = (text, type = 'FBC') => extractLabCandidates(type, [{text}]);
const source = `HEALTHBEAT TEST LABORATORY
SYNTHETIC TEST REPORT
Report Type: Full Blood Count (FBC)
WBC 7.50 10"9/L
RBC 4.80 10M2/L
HGB 14.20 g/dL
PLT 250 1079/L
SOFTWARE TESTING ONLY
NOT A REAL MEDICAL REPORT`;
test('report 9 preserves the readable values and flags three unknown units',()=>{
    const r = parse(source);
    assert.deepEqual(r.candidates.map(c=>[c.code,c.value,c.unit]),[['HGB','14.20','g/dL']]);
    assert.deepEqual(r.uncertainUnits.map(c=>[c.code,c.value,c.rawUnit,c.line]),[
        ['WBC','7.50','10"9/L',4],['RBC','4.80','10M2/L',5],['PLT','250','1079/L',7]]);
    assert.ok(r.uncertainUnits.every(c=>c.unit===null && c.requiresManualReview));
});
test('no uncertain units for an intact exponent',()=>{
    const r=parse('RBC 4.80 10^12/L');
    assert.equal(r.candidates[0].unit,'10^12/L');
    assert.equal(r.uncertainUnits.length,0);
});
test('report mismatch hides uncertain readings too',()=>{
    assert.equal(parse('WBC 7.50 1079/L','FBS').uncertainUnits.length,0);
    assert.equal(parse(source+'\nFBS 95 mg/dL').uncertainUnits.length,0);
});
test('never guess uncertain numbers or ranges',()=>{
    const r=parse('WBC 7.S0 1079/L\nPLT 200-300 1079/L\nRBC 4.80 10M2/L 3-6');
    assert.equal(r.uncertainUnits.length+r.candidates.length,0);
});
