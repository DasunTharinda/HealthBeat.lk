import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountBookmarks} from "../src/routes/mealBookmarks.js";

function fixture(t){
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    db.exec(`CREATE TABLE meal_plans(plan_id INTEGER PRIMARY KEY,condition_type,title_en,title_si,title_ta,
      summary_en,summary_si,summary_ta,validation_status,validated_by,validated_at);
      CREATE TABLE meal_items(item_id INTEGER PRIMARY KEY,plan_id,meal_slot,guidance_type,
      food_desc_en,food_desc_si,food_desc_ta,portion_note_en,portion_note_si,portion_note_ta);`);
    for(const [n,category] of ['High_Blood_Sugar','High_Cholesterol','Both'].entries()){
        db.prepare(`INSERT INTO meal_plans VALUES(?,?,'Plan','සැලැස්ම','திட்டம்','EN','SI','TA',
            'Validated','fixture','2020-01-01 00:00:00')`).run(n+1,category);
        db.prepare(`INSERT INTO meal_items VALUES(?,?,'Dinner','Limit','A','අ','அ',NULL,NULL,NULL)`).run(n+1,n+1);
    }
    db.exec("INSERT INTO meal_items VALUES(4,1,'Breakfast','Recommended','B','ආ','ஆ','one','එක','ஒன்று')");
    db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified);
        INSERT INTO users VALUES(1,0,1),(2,0,1);
        CREATE TABLE user_saved_meal_plans(saved_id INTEGER PRIMARY KEY,user_id,plan_id,UNIQUE(user_id,plan_id));`);
    const conn={
        beginTransaction:()=>db.exec('BEGIN'),commit:()=>db.exec('COMMIT'),
        rollback:()=>db.exec('ROLLBACK'),release(){},
        execute(sql,args){
            const statement=db.prepare(sql.replace(/ FOR UPDATE$/,''));
            return [sql.startsWith('SELECT')?statement.all(...args):statement.run(...args)];
        }
    };
    const routes={},app={};
    for(const verb of ['get','put','delete'])app[verb]=(path,...handlers)=>{routes[verb]=handlers;};
    mountBookmarks(app,{getConnection:()=>conn},(req,res,next)=>next());
    async function run(method,user=1,id='1',extra={}){
        const req={method,user:{user_id:user},authVersion:0,authExpiresAt:Date.now()+5000,
            query:{},params:{planId:id},get:key=>key==='X-HealthBeat'?'dashboard':'same-origin',...extra};
        const res={code:200,set(){},status(n){this.code=n;return this;},json(data){return [this.code,data];}};
        const chain=[...routes[method.toLowerCase()]];
        const next=()=>chain.shift()(req,res,next);
        return next();
    }
    return {db,run};
}
test('Save twice, list, isolate users and remove twice',async t=>{
 const {run}=fixture(t);
 for(let i=0;i<2;i++)assert.deepEqual(await run('PUT'),[200,{plan_id:1,saved:true}]);
 assert.deepEqual(await run('GET',2),[200,{ids:[]}]);
 await run('DELETE',2);
 assert.deepEqual(await run('GET'),[200,{ids:[1]}]);
 for(let i=0;i<2;i++)assert.deepEqual(await run('DELETE'),[200,{plan_id:1,saved:false}]);
 assert.deepEqual(await run('GET'),[200,{ids:[]}]);
});
test('Withdrawn, incomplete and unknown plans stay hidden',async t=>{
 const {run,db}=fixture(t);
 await run('PUT');
 db.exec("UPDATE meal_plans SET validation_status='Draft' WHERE plan_id=1; UPDATE meal_items SET food_desc_si='' WHERE plan_id=2");
 for(const id of ['1','2','99'])assert.equal((await run('PUT',1,id))[0],404);
 assert.deepEqual(await run('GET'),[200,{ids:[]}]);
});
test('Reject demo IDs, extra owner fields, revoked sessions and cross-site writes',async t=>{
 const {run}=fixture(t);
 for(const id of ['demo-A','0','01','2147483648'])assert.equal((await run('PUT',1,id))[0],400);
 for(const [extra,status] of [[{body:{user_id:2}},400],[{query:{user_id:2}},400],[{authVersion:3},401],[{authExpiresAt:0},401],[{get:k=>k==='X-HealthBeat'?'dashboard':'cross-site'},403]])
    assert.equal((await run('PUT',1,'1',extra))[0],status);
 assert.deepEqual(await run('GET'),[200,{ids:[]}]);
});
test('Failed inserts roll back and do not expose database errors',async t=>{
 const {run,db}=fixture(t);
 db.exec("CREATE TRIGGER fail AFTER INSERT ON user_saved_meal_plans BEGIN SELECT RAISE(FAIL,'private'); END");
 assert.deepEqual(await run('PUT'),[500,{message:'Saved plans unavailable.'}]);
 assert.deepEqual(await run('GET'),[200,{ids:[]}]);
});
