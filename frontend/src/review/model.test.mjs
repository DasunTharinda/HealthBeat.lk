import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,change,ready} from './model.mjs';
import {labels} from './labels.mjs';
const sample={report_id:9,report_type:'FBC',warnings:[],pages:[],
  uncertainUnits:[{code:'WBC',rawUnit:'1079/L',value:'7.50',page:1,line:4}],candidates:[]};
const [row]=prepare(sample,'9');
test('unknown unit blocks confirmation',()=>{
  assert.equal(row.unit,'');
  assert.equal(change(row,{checked:true}).checked,false);
});
const checked=change(change(row,{unit:'10^9/L'}),{checked:true});
test('editing clears confirmation and preserves source',()=>{
  assert.ok(ready([checked]));
  const next=change(checked,{value:'8.00'});
  assert.equal(next.source.value,'7.50');
  assert.equal(next.checked,false);
});
test('empty, duplicate and invalid drafts blocked',()=>{
  for(const rows of [[],[checked,checked],[{...checked,value:'7.5?'}],[{...checked,unit:'g/L'}]]) assert.equal(ready(rows),false);
});
test('reject mismatched ID',()=>assert.throws(()=>prepare(sample,'6')));
test('all languages have labels',()=>{
  for(const lang of ['en','si','ta']) assert.ok(Object.values(labels(lang)).every(Boolean));
});
