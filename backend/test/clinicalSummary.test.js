import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountClinicalSummary} from '../src/routes/clinicalSummary.js';
import {readSummary,copy} from '../../frontend/src/clinicalSummary.mjs';
function setup(t,role,change=()=>{}){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified,role);
 CREATE TABLE parameter_explanations(validation_status);
 CREATE TABLE meal_plans(validation_status);`);
 db.prepare('INSERT INTO users VALUES(1,1,1,?)').run(role);
 let chain;
 const pool={execute(sql,args){
   if(sql.includes('COUNT'))change(db);
   return [db.prepare(sql).all(...args)];
 }};
 mountClinicalSummary({get(path,...handlers){assert.equal(path,'/api/clinical/summary');chain=handlers;}},pool,(req,res,next)=>{
    if(!role)return res.status(401).json({});
    Object.assign(req,{user:{user_id:1},authVersion:1,authExpiresAt:Date.now()+5000});
    return next();
 });
 async function api(path,init){
   assert.equal(path,'/api/clinical/summary');
   const req={query:{},get:k=>init.headers[k]};
   const res={locals:{},code:200,set(k,v){this[k]=v;},status(n){this.code=n;return this;},json(body){return Response.json(body,{status:this.code});}};
   const queue=chain.slice();
   const next=()=>queue.shift()(req,res,next);
   const result=await next();
   assert.equal(res['Cache-Control'],'private, no-store');
   return result;
 }
 return {db,api};
}
for(const role of ['admin','clinical_reviewer'])test(role+' sees only status counts',async t=>{
 const {db,api}=setup(t,role);
 assert.deepEqual((await readSummary(null,api)).counts,{explanationDraft:0,explanationValidated:0,mealDraft:0,mealValidated:0});
 db.exec("INSERT INTO parameter_explanations VALUES ('Draft'),('Draft'),('Validated'); INSERT INTO meal_plans VALUES ('Validated')");
 assert.deepEqual(await readSummary(null,api),{role,counts:{explanationDraft:2,explanationValidated:1,mealDraft:0,mealValidated:1}});
});
for(const role of [null,'patient'])test('No dashboard for '+role,async t=>assert.equal(await readSummary(null,setup(t,role).api),null));
test('Role changed during query',async t=>assert.equal(await readSummary(null,setup(t,'admin',db=>db.exec("UPDATE users SET role='patient'")).api),null));
test('Lookup failure is not a zero count',async t=>assert.rejects(readSummary(null,setup(t,'admin',()=>{throw Error();}).api)));
test('Reject bad data',async()=>assert.rejects(readSummary(null,()=>Response.json({role:'admin',counts:{}}))));
test('Complete translations',()=>{for(const lang of ['en','si','ta']){assert.equal(copy[lang].length,12);assert.ok(copy[lang].every(v=>v.trim()));}});
test('No summary route in production',()=>{
 const old=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';mountClinicalSummary({get(){assert.fail();}},null,null);}
 finally{if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;}
});
