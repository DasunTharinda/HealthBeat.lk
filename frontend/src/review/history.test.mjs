import test from 'node:test';
import assert from 'node:assert/strict';
import {target,words,readHistory} from './history.mjs';
test('route from upload and verified list',()=>{
  assert.deepEqual(target({report_id:9,verification_status:'Pending'}),{mode:'review',id:9});
  assert.deepEqual(target({report_id:9,verification_status:'Verified'}),{mode:'view',id:9});
  assert.equal(target({report_id:0,verification_status:'Verified'}),null);
  assert.equal(target(null),null);
});
test('three language dictionaries',()=>{
  for(const lang of ['en','si','ta']) assert.ok(Object.values(words(lang)).every(Boolean));
});
test('requests saved results using same origin without caching',async t=>{
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    assert.equal(path,'/api/reports/9/results');
    assert.equal(opts.credentials,'same-origin');
    assert.equal(opts.cache,'no-store');
    assert.equal(opts.headers['X-HealthBeat'],'dashboard');
    return Response.json({report_id:9,readings:[{value:'7.50'}]});
  });
  assert.equal((await readHistory(9)).readings[0].value,'7.50');
});
test('wrong result ID fails closed',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({report_id:8,readings:[{}]}));
  await assert.rejects(readHistory(9));
});
test('authentication failure forwarded',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:401}));
  await assert.rejects(readHistory(null,null),{status:401});
});
