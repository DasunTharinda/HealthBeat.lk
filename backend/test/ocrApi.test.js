import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createOcrRouter } from '../src/routes/ocrRoutes.js';
import { readStoredReport, runPreview } from '../src/services/ocrPreview.js';

const sample = await readFile(new URL('../ocr-demo/sample.png', import.meta.url));
const name = '12345678-1234-4321-8123-123456789abc.png';
async function request(t, { id=7, user=1, origin='http://127.0.0.1:5173', revoke=false,
    run=async () => [{text:'DEMO'}] } = {}) {
    let reads = 0, queries = 0;
    const pool = { async execute(sql, args) {
        queries++;
        const ok = /r\.user_id = \?/.test(sql) && args[0] === 7 && args[1] === 1 &&
            args[2] === 3 && !(revoke && queries > 1);
        return [ok ? [{file_path: name, report_type:'FBC'}] : []];
    }};
    const auth = (req,res,next) => {
        if (!user) return res.sendStatus(401);
        req.user = { user_id:user };
        req.authVersion = 3;
        req.authExpiresAt = Date.now() + 60000;
        next();
    };
    const app = express();
    app.use('/api/reports', createOcrRouter(pool, auth, async () => {
        reads++;
        return {bytes:sample,isPdf:false};
    }, run));
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await once(server,'listening');
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/reports/${id}/ocr`,
        {method:'POST',headers:{origin}});
    return { res, reads, queries };
}
test('owner preview runs real PNG OCR with a mock account and database',async t=>{
    const {res,queries}=await request(t,{run:runPreview});
    assert.equal(res.status,200);
    assert.equal(res.headers.get('cache-control'),'no-store');
    const data=await res.json();
    assert.equal(data.requiresManualReview,true);
    assert.match(data.pages[0].text,/67\.89/);
    assert.equal(queries,2);
    assert.ok(!('file_path' in data));
});
test('other user cannot read a stored report with mock database', async t=>{
    const {res,reads}=await request(t,{user:2});
    assert.equal(res.status,404);
    assert.equal(reads,0);
});
test('anonymous user denied',async t=>assert.equal((await request(t,{user:0})).res.status,401));
test('unknown origin denied',async t=>assert.equal((await request(t,{origin:'https://example.org'})).res.status,403));
test('invalid ID rejected',async t=>assert.equal((await request(t,{id:0})).res.status,400));
test('revoked account cannot receive result',async t=>assert.equal((await request(t,{revoke:true})).res.status,404));
test('worker deadline is enforced',async t=>{
    const {res}=await request(t,{run:input=>runPreview(input,1)});
    assert.equal(res.status,504);
});
test('local storage reads UUID files and rejects traversal',async t=>{
    const dir=await mkdtemp(join(tmpdir(),'hb-preview-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    await writeFile(join(dir,name),sample);
    assert.deepEqual((await readStoredReport('reports/'+name,dir)).bytes,sample);
    await assert.rejects(readStoredReport('../'+name,dir),/Unsupported/);
});
