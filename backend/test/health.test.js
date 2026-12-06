import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getHealth} from '../src/health.js';
test('successful database probe',async()=>{const r=await getHealth({query:async(sql)=>assert.equal(sql,'SELECT 1')});assert.equal(r.status,200);assert.equal(r.body.database,'connected');});
test('failure is sanitized',async()=>{const r=await getHealth({query:async()=>{throw Error('private database information')}});assert.equal(r.status,503);assert.equal(r.body.database,'unavailable');assert.ok(!JSON.stringify(r).includes('private'));});
