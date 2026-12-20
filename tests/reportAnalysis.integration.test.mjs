import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountHistory} from '../backend/src/routes/reportHistory.js';
import {mountAnalysis} from '../backend/src/routes/analysisRoutes.js';
import {readHistory} from '../frontend/src/review/history.mjs';
import {loadAnalysis} from '../frontend/src/review/analysis.mjs';
import {statusRows,badgeText} from '../frontend/src/review/badgeModel.mjs';
import {guideFor} from '../frontend/src/review/testGuide.mjs';

// Isolated Node test process. No network, real accounts or MySQL.
process.env.NODE_ENV='test';
function setup(t){
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    db.exec(`
    CREATE TABLE users(user_id,gender,auth_version,is_email_verified);
    CREATE TABLE lab_reports(report_id,user_id,report_type,verification_status,verified_at);
    CREATE TABLE report_values(value_id,report_id,report_type,param_id,verified_value TEXT,
        verified_value_text,verified_unit,ocr_page,ocr_line);
    CREATE TABLE lab_parameters(param_id,report_type,param_code,unit,male_min,male_max,female_min,female_max);
    INSERT INTO users VALUES(1,'Male',2,1),(2,'Female',2,1);
    INSERT INTO lab_reports VALUES(1,1,'FBS','Verified','today'),(2,1,'FBC','Verified','today');
    INSERT INTO lab_parameters VALUES (1,'FBS','FBS','mg/dL',NULL,NULL,NULL,NULL),
        (2,'FBC','WBC','10^9/L',NULL,NULL,NULL,NULL),(3,'FBC','RBC','10^12/L',NULL,NULL,NULL,NULL),
        (4,'FBC','HGB','g/dL',NULL,NULL,NULL,NULL),(5,'FBC','PLT','10^9/L',NULL,NULL,NULL,NULL);
    INSERT INTO report_values VALUES (1,1,'FBS',1,'98.5000','98.50','mg/dL',1,4),
        (2,2,'FBC',2,'7.5','7.50','10^9/L',1,4),(3,2,'FBC',3,'4.8','4.80','10^12/L',1,5),
        (4,2,'FBC',4,'14.2','14.20','g/dL',1,6),(5,2,'FBC',5,'250','250','/µL',1,7);`);
    const auth={user:{user_id:1},authVersion:2,authExpiresAt:Date.now()+60000};
    const pool={async execute(sql,args=[]){
        assert.match(sql,/^SELECT /);
        return [db.prepare(sql).all(...args)];
    }};
    const routes=new Map();
    const app={get(path,...handlers){routes.set(path,handlers);}};
    const session=(req,res,next)=>{Object.assign(req,auth);return next();};
    mountHistory(app,pool,session);
    mountAnalysis(app,pool,session);
    t.mock.method(globalThis,'fetch',async (url,options)=>{
        const [,id,action]=url.match(/^\/api\/reports\/(\d+)\/(results|analysis)$/);
        const [guard,middleware,handler]=routes.get('/api/reports/:reportId/'+action);
        assert.equal(middleware,session);
        assert.equal(options.cache,'no-store');
        assert.equal(options.credentials,'same-origin');
        const req={params:{reportId:id},query:{},get:k=>options.headers[k]};
        let response,pending;
        const res={
            code:200,set(k,v){this[k]=v;},
            status(n){this.code=n;return this;},
            json(data){response=Response.json(data,{status:this.code});},
            sendStatus(n){response=new Response(null,{status:n});}
        };
        guard(req,res,()=>{pending=middleware(req,res,()=>handler(req,res));});
        await pending;
        assert.equal(res['Cache-Control'],'no-store');
        return response;
    });
    return {auth,db};
}

for(const [id,codes,values] of [
    [1,['FBS'],['98.50']],
    [2,['WBC','RBC','HGB','PLT'],['7.50','4.80','14.20','250']]
])test('Saved decimals, missing ranges and translated guides for '+codes.join(', '),async t=>{
    const {db}=setup(t);
    db.exec("UPDATE report_values SET verified_unit='10^9/L' WHERE param_id=5");
    const report=await readHistory(id);
    assert.deepEqual(report.readings.map(x=>x.value),values);
    const rows=statusRows(await loadAnalysis(report));
    assert.deepEqual(rows,codes.map(code=>({code,reason:'MISSING_RANGE'})));
    for(const lang of ['en','si','ta']){
        const guide=guideFor(report.report_type,report.readings.map(x=>x.code),lang);
        assert.deepEqual(guide.items.map(x=>x.code),codes);
        assert.equal(guide.language,lang);
        assert.ok(guide.items.every(x=>x.name && x.description));
        assert.ok(rows.every(x=>badgeText(lang)[x.reason]));
    }
});
test('Alternate platelet unit is isolated and preserved',async t=>{
    setup(t);
    const report=await readHistory(2);
    const rows=statusRows(await loadAnalysis(report));
    assert.deepEqual(rows.filter(x=>x.reason==='UNIT_MISMATCH'),[{code:'PLT',reason:'UNIT_MISMATCH'}]);
    assert.deepEqual(report.readings.at(-1),{code:'PLT',value:'250',unit:'/µL'});
});
test('Unreviewed bounds stay inactive',async t=>{
    const {db}=setup(t);
    db.exec('UPDATE lab_parameters SET male_min=1,male_max=2');
    assert.deepEqual(await loadAnalysis(await readHistory(1)),[['UNREVIEWED_RANGE',['FBS']]]);
});
test('Changed reading between requests blocks stale badges',async t=>{
    const {db}=setup(t);
    const report=await readHistory(1);
    db.exec("UPDATE report_values SET verified_value_text='12.00',verified_value='12' WHERE param_id=1");
    await assert.rejects(loadAnalysis(report),e=>!e.status);
});
for(const [name,change,status] of [
    ['owner changed',({auth})=>{auth.user.user_id=2;},404],
    ['pending',({db})=>db.exec("UPDATE lab_reports SET verification_status='Pending'"),404],
    ['revoked',({db})=>db.exec('UPDATE users SET auth_version=3'),404],
    ['expired',({auth})=>{auth.authExpiresAt=0;},401]
])test('Both requests denied after session or report change - '+name,async t=>{
    const state=setup(t);
    const report=await readHistory(1);
    change(state);
    await assert.rejects(loadAnalysis(report),{status});
    await assert.rejects(readHistory(1),{status});
});
