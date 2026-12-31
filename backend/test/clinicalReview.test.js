import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountReviewQueue} from '../src/routes/clinicalReview.js';
import {review,messages} from '../../frontend/src/reviewQueue.mjs';
function setup(t,role='clinical_reviewer',name='Fixture One'){
 const config={};
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified,role,full_name);
 CREATE TABLE lab_parameters(param_id,param_code,report_type);
 INSERT INTO lab_parameters VALUES (1,'WBC','FBC');
 CREATE TABLE parameter_explanations(explanation_id INTEGER PRIMARY KEY,param_id,status_level,explanation_en,explanation_si,explanation_ta,validation_status,validated_by,validated_at);
 INSERT INTO parameter_explanations VALUES (1,1,'Normal','A','B','C','Draft',NULL,NULL);
 CREATE TABLE meal_plans(plan_id INTEGER PRIMARY KEY,condition_type,title_en,title_si,title_ta,summary_en,summary_si,summary_ta,validation_status,validated_by,validated_at);
 CREATE TABLE meal_items(item_id INTEGER PRIMARY KEY,plan_id REFERENCES meal_plans(plan_id),meal_slot,guidance_type,food_desc_en,food_desc_si,food_desc_ta,portion_note_en,portion_note_si,portion_note_ta)`);
 db.prepare('INSERT INTO users VALUES(1,1,1,?,?)').run(role,name);
 const conn={
  beginTransaction:()=>db.exec('BEGIN'),commit:()=>db.exec('COMMIT'),rollback:()=>db.exec('ROLLBACK'),release(){},
  execute(sql,args){
   const st=db.prepare(sql.replace(/ FOR UPDATE$/,''));
   return [sql.startsWith('SELECT')?st.all(...args):{affectedRows:st.run(...args).changes}];
  }
 };
 const routes={},app={};
 for(const method of ['GET','POST','PUT'])app[method.toLowerCase()]=(path,...handlers)=>{routes[method]={path,handlers};};
 mountReviewQueue(app,{...conn,getConnection:()=>conn},(req,res,next)=>{
  if(!role)return res.status(401).json({});
  Object.assign(req,{user:{user_id:1},authVersion:1,authExpiresAt:Date.now()+10000});
  return next();
 },config);
 async function api(url,{headers,method,body}){
  const {path,handlers}=routes[method];
  const id=url.split('/').pop();
  assert.equal(path.replace(':id',id),url);
  const req={query:{},params:{id},get:k=>headers[k],body:body&&JSON.parse(body)};
  const res={locals:{},code:200,set(k,v){this[k]=v;},status(n){this.code=n;return this;},json(obj){return Response.json(obj,{status:this.code});}};
  const chain=handlers.slice();
  const next=()=>chain.shift()(req,res,next);
  const result=await next();
  assert.equal(res['Cache-Control'],'private, no-store');
  return result;
 }
 db.exec("INSERT INTO meal_plans VALUES (1,'Both','A','B','C','D','E','F','Draft',NULL,NULL)");
 for(const slot of ['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner'])
   db.prepare("INSERT INTO meal_items VALUES(NULL,1,?,'Limit','A','B','C',NULL,NULL,NULL)").run(slot);
 function enroll(kind){
   config[kind]={userId:1,authVersion:1,name,credential:kind==='meal'?'certified_nutritionist':'slmc_medical_officer',expiresAt:Date.now()+60000};
   return config[kind];
 }
 return {db,api,enroll,send:r=>review(null,r,api)};
}
for(const [kind,table] of [['explanation','parameter_explanations'],['meal','meal_plans']]){
 test(kind+' requires explicit grant, records server identity and prevents replay',async t=>{
   const {db,send,enroll}=setup(t);
   const initial=(await send()).records;
   assert.ok(initial.every(r=>r.reason==='locked'));
   await assert.rejects(send(initial[0]),{status:403});
   enroll(kind);
   const records=(await send()).records;
   const target=records.find(r=>r.kind===kind);
   assert.equal(target.reason,'ready');
   assert.equal(records.find(r=>r.kind!==kind).reason,'locked');
   await send(target);
   const row=db.prepare('SELECT * FROM '+table).get();
   assert.equal(row.validated_by,'Fixture One');
   assert.ok(row.validated_at);
   assert.equal(row.validation_status,'Validated');
   assert.equal((await send()).records.length,1);
   await assert.rejects(send(target),{status:409});
 });
}
for(const [role,status] of [['patient',403],[null,401]])test('Block '+role,async t=>{
 const {send}=setup(t,role);
 await assert.rejects(send(),{status});
 await assert.rejects(send({kind:'meal',id:1,version:'0'.repeat(64)}),{status});
});
for(const [role,name] of [['admin','Fixture One'],['clinical_reviewer','HB Test Reviewer']])test('Workspace only '+role,async t=>{
 const {send,enroll}=setup(t,role,name);
 enroll('meal');
 const [,m]=(await send()).records;
 assert.equal(m.reason,'locked');
 await assert.rejects(send(m),{status:403});
});
for(const patch of [{userId:2},{authVersion:2},{expiresAt:1},{credential:'other'},{name:'Other'}])
 test('Deny mismatched '+Object.keys(patch)[0],async t=>{
  const {send,enroll}=setup(t);
  Object.assign(enroll('explanation'),patch);
  await assert.rejects(send((await send()).records[0]),{status:403});
 });
test('Block labeled fixtures even for enrolled reviewer',async t=>{
 const {send,enroll,db}=setup(t);
 enroll('meal');enroll('explanation');
 db.exec("UPDATE meal_plans SET title_en='TEST ONLY – Meal Plan 2'; UPDATE parameter_explanations SET explanation_en='TEST ONLY – Draft 2'");
 for(const row of (await send()).records){
   assert.equal(row.reason,'sample');
   await assert.rejects(send(row),{status:422});
 }
});
for(const sql of ["UPDATE meal_items SET food_desc_si='Z'","UPDATE meal_items SET portion_note_en='X'","DELETE FROM meal_items WHERE item_id=2","UPDATE lab_parameters SET param_code='X'","UPDATE parameter_explanations SET explanation_ta=''"]){
 test('Stale review after '+sql,async t=>{
   const {send,enroll,db}=setup(t);
   const n=sql.includes('meal_items')?1:0;
   enroll(n?'meal':'explanation');
   const old=(await send()).records[n];
   db.exec(sql);
   await assert.rejects(send(old),{status:409});
   const fresh=(await send()).records[n];
   if(!sql.includes("'Z'")&&!sql.includes("'X' WHERE")&&!sql.includes("param_code")){
     assert.equal(fresh.reason,'incomplete');
     await assert.rejects(send(fresh),{status:422});
   }
 });
}
test('Reject client attribution, missing consent and cross-site requests',async t=>{
 const {send,enroll,api}=setup(t);
 enroll('meal');
 const {kind,id,version}=(await send()).records[1];
 for(const patch of [{confirm:false},{validated_by:'abc'},{kind:'invalid'}]){
  const res=await api('/api/clinical/review',{headers:{'X-HealthBeat':'dashboard'},method:'POST',body:JSON.stringify({kind,id,version,confirm:true,...patch})});
  assert.equal(res.status,400);
 }
 for(const headers of [{},{'X-HealthBeat':'dashboard','Sec-Fetch-Site':'cross-site'}])
   assert.equal((await api('/api/clinical/review',{headers,method:'GET'})).status,403);
});
test('Failed write leaves draft intact',async t=>{
 const {send,db,enroll}=setup(t);enroll('meal');
 db.exec("CREATE TRIGGER blocked BEFORE UPDATE ON meal_plans BEGIN SELECT RAISE(ABORT,'test'); END");
 const before=await send();
 await assert.rejects(send(before.records[1]),{status:503});
 assert.deepEqual(await send(),before);
});
test('Trilingual labels and unexpected response',async()=>{
 for(const lang of ['si','en','ta'])assert.equal(messages[lang].filter(Boolean).length,12);
 await assert.rejects(review(null,null,async()=>Response.json({records:[{}]})));
});
test('No production routes',()=>{
 const old=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';mountReviewQueue({});}
 finally{if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;}
});
