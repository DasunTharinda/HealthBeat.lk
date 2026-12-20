import test from 'node:test';
import assert from 'node:assert/strict';
import {mountAnalysis} from '../src/routes/analysisRoutes.js';

function fixture(t) {
    const old=process.env.NODE_ENV;
    process.env.NODE_ENV='test';
    t.after(()=>{if(old===undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV=old;});
    const auth=()=>{};
    const pool={async execute(sql,args){
        assert.deepEqual(args,[7,3,11]);
        assert.match(sql,/^SELECT /);
        return [[{gender:'Female',verification_status:'Verified',report_type:'FBS',param_id:5,
            param_code:'FBS',unit:'mg/dL',verified_unit:'mg/dL',verified_value:'98.5000',
            verified_value_text:'98.50',female_min:null,female_max:null}]];
    }};
    let handle,guard;
    mountAnalysis({get(path,g,a,h){
        assert.equal(path,'/api/reports/:reportId/analysis');
        assert.equal(a,auth);
        guard=g; handle=h;
    }},pool,auth);
    const headers={'X-HealthBeat':'dashboard','Sec-Fetch-Site':'same-origin'};
    const req={get:k=>headers[k],user:{user_id:7},authVersion:3,authExpiresAt:Date.now()+60000,
        params:{reportId:'11'},query:{}};
    const res={code:200,set(k,v){this[k]=v;},status(n){this.code=n;return this;},
        sendStatus(n){this.code=n;},json(data){this.data=data;}};
    return {headers,req,pool,res,run:async()=>{await guard(req,res,()=>handle(req,res));return res.code;}};
}
test('development route uses auth, private response and exact saved text',async t=>{
    const {run,res}=fixture(t);
    assert.equal(await run(),200);
    assert.equal(res['Cache-Control'],'no-store');
    assert.deepEqual(res.data,{report_id:11,report_type:'FBS',syntheticOnly:true,clinicalRangesEnabled:false,
        readings:[{code:'FBS',value:'98.50',unit:'mg/dL',status_level:null,interval:null,reason:'MISSING_RANGE'}]});
});
test('production disabled',t=>{
    fixture(t);
    process.env.NODE_ENV='production';
    mountAnalysis({get(){assert.fail('mounted in production');}},null,null);
});
for(const [label,change,code] of [
    ['no dashboard header',f=>delete f.headers['X-HealthBeat'],403],
    ['cross site',f=>f.headers['Sec-Fetch-Site']='cross-site',403],
    ['expired',f=>f.req.authExpiresAt=1,401],
    ['no session',f=>delete f.req.user,401],
    ['zero',f=>f.req.params.reportId='0',400],
    ['overflow',f=>f.req.params.reportId='2147483648',400],
    ['invalid id',f=>f.req.params.reportId='1.2',400],
    ['reject client limits',f=>f.req.query={female_min:'1'},400]
])test(label,async t=>{
    const f=fixture(t);change(f);
    f.pool.execute=async()=>{throw Error('Unexpected database access');};
    assert.equal(await f.run(),code);
    assert.equal(f.res['Cache-Control'],'no-store');
});
test('unavailable reports share a single response',async t=>{
    const f=fixture(t);f.pool.execute=async()=>[[]];
    assert.equal(await f.run(),404);
    assert.deepEqual(f.res.data,{message:'Report unavailable.'});
});
test('expiry during query',async t=>{
    const f=fixture(t);f.pool.execute=async()=>{f.req.authExpiresAt=0;return [[]];};
    assert.equal(await f.run(),401);
});
test('database errors redacted',async t=>{
    const f=fixture(t);f.pool.execute=async()=>{throw Error('private');};
    assert.equal(await f.run(),500);
    assert.deepEqual(f.res.data,{message:'Report unavailable.'});
});
