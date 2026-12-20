import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {historyHandler,mountHistory} from '../src/routes/reportHistory.js';

async function request({id,before,uid=1,version=2,fail=false,expired=false}={}){
    const db=new DatabaseSync(':memory:');
    try{
        db.exec(`
            CREATE TABLE users(user_id,auth_version,is_email_verified);
            CREATE TABLE lab_reports(report_id INTEGER,user_id,report_type,upload_date,verified_at,verification_status,file_path);
            CREATE TABLE lab_parameters(param_id,report_type,param_code);
            CREATE TABLE report_values(value_id,report_id,report_type,param_id,verified_value_text,verified_unit,ocr_page,ocr_line);
            INSERT INTO users VALUES(1,2,1),(2,2,1);
            INSERT INTO lab_reports VALUES
              (9,1,'FBC','2026-12-18','2026-12-20','Verified','private'),
              (10,2,'FBS','2026-12-19',NULL,'Pending','private');
            INSERT INTO lab_parameters VALUES (1,'FBC','PLT'),(2,'FBC','WBC');
            INSERT INTO report_values VALUES(1,9,'FBC',1,'250','/µL',1,7),(2,9,'FBC',2,'7.50','10^9/L',1,4);
        `);
        for(let i=11;i<=20;i++)db.prepare("INSERT INTO lab_reports VALUES (?,1,'FBC','today',NULL,'Pending','hidden')").run(i);
        const pool={async execute(sql,args){
            if(fail)throw Error('private');
            return [db.prepare(sql).all(...args)];
        }};
        const req={user:{user_id:uid},authVersion:version,authExpiresAt:expired?0:Date.now()+60000,
            params:{reportId:id},query:{before}};
        const res={code:200,status(n){this.code=n;return this;},json(data){this.data=data;}};
        await historyHandler(pool,id!==undefined)(req,res);
        return res;
    }finally{db.close();}
}
test('newest ten and next page contain only owner reports',async()=>{
    const a=await request();
    assert.equal(a.code,200);
    assert.equal(a.data.items.length,10);
    assert.equal(a.data.items[0].report_id,20);
    assert.equal(a.data.more,true);
    assert.ok(!JSON.stringify(a.data).includes('file_path'));
    const b=await request({before:'11'});
    assert.deepEqual(b.data.items.map(r=>r.report_id),[9]);
    assert.equal(b.data.more,false);
});
test('preserves stored unit, precision and source order',async()=>{
    const r=await request({id:'9'});
    assert.deepEqual(r.data.readings,[{code:'WBC',value:'7.50',unit:'10^9/L'},{code:'PLT',value:'250',unit:'/µL'}]);
});
test('other account cannot read results',async()=>assert.equal((await request({uid:2,id:'9'})).code,404));
test('pending report has no visible results',async()=>assert.equal((await request({id:'11'})).code,404));
test('revoked session cannot read results',async()=>assert.equal((await request({id:'9',version:1})).code,404));
test('expired session rejected',async()=>assert.equal((await request({expired:true})).code,401));
test('invalid cursor and ID rejected',async()=>{
    for(const x of [{id:'0'},{before:['10']},{id:'2147483648'}])assert.equal((await request(x)).code,400);
});
test('no DB details in errors',async()=>{
    const r=await request({fail:true});
    assert.equal(r.code,500);
    assert.ok(!JSON.stringify(r.data).includes('private'));
});
test('both routes protect against cross-site reads and disable caching',()=>{
    const routes=[];
    const auth=()=>{};
    mountHistory({get(...args){routes.push(args);}},null,auth);
    assert.equal(routes.length,2);
    for(const [,guard,gate] of routes){
        assert.equal(gate,auth);
        const res={set(k,v){assert.equal(k,'Cache-Control');assert.equal(v,'no-store');},sendStatus(n){return n;}};
        assert.equal(guard({get:()=>undefined},res),403);
        assert.equal(guard({get:k=>k==='X-HealthBeat'?'dashboard':'cross-site'},res),403);
    }
});
