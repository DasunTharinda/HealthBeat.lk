import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountMealDrafts} from '../src/routes/mealDraftRoutes.js';
import {meals,tooLarge,words,complete,emptyItem} from '../../frontend/src/mealDrafts.mjs';

const tri=k=>({[k+'_en']:'Test',[k+'_si']:'පරීක්ෂාව',[k+'_ta']:'சோதனை'});
const item={...emptyItem(),meal_slot:'Lunch',guidance_type:'Limit',...tri('food_desc')};
const draft={condition_type:'Both',...tri('title'),...tri('summary'),items:[item]};
function setup(t,role='admin'){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified,role);
 CREATE TABLE meal_plans(plan_id INTEGER PRIMARY KEY,condition_type,title_en,title_si,title_ta,summary_en,summary_si,summary_ta,validation_status,validated_by,validated_at);
 CREATE TABLE meal_items(item_id INTEGER PRIMARY KEY,plan_id REFERENCES meal_plans(plan_id),meal_slot,guidance_type,food_desc_en,food_desc_si,food_desc_ta,portion_note_en,portion_note_si,portion_note_ta)`);
 db.prepare('INSERT INTO users VALUES(1,1,1,?)').run(role);
 const conn={
  beginTransaction:()=>db.exec('BEGIN'),commit:()=>db.exec('COMMIT'),rollback:()=>db.exec('ROLLBACK'),release(){},
  execute(sql,args){
   const st=db.prepare(sql.replace(/ FOR UPDATE$/,''));
   return [sql.startsWith('SELECT')?st.all(...args):{insertId:st.run(...args).lastInsertRowid}];
  }
 };
 const routes={},app={};
 for(const method of ['GET','POST','PUT'])app[method.toLowerCase()]=(path,...handlers)=>{routes[method]={path,handlers};};
 mountMealDrafts(app,{...conn,getConnection:()=>conn},(req,res,next)=>{
  if(!role)return res.status(401).json({});
  Object.assign(req,{user:{user_id:1},authVersion:1,authExpiresAt:Date.now()+10000});
  return next();
 });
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
 return {db,api,send:form=>meals(null,form,api)};
}
for(const role of ['admin','clinical_reviewer'])test(role+' creates, edits, adds and removes items',async t=>{
 const {send,db}=setup(t,role);
 assert.deepEqual(await send(),{records:[]});
 assert.equal((await send(draft)).id,1);
 const [a]=(await send()).records;
 assert.equal(a.title_si,draft.title_si);
 assert.equal(a.items[0].portion_note_ta,null);
 await send({...a,title_en:'Changed',items:[{...a.items[0],...tri('portion_note')},{...item,meal_slot:'Dinner'}]});
 const [b]=(await send()).records;
 assert.equal(b.items.length,2);
 assert.equal(b.items[0].item_id,a.items[0].item_id);
 assert.equal(b.items[0].portion_note_ta,'சோதனை');
 await send({...b,items:b.items.slice(1)});
 const [c]=(await send()).records;
 assert.equal(c.items.length,1);
 assert.equal(c.items[0].item_id,b.items[1].item_id);
 assert.equal(c.title_en,'Changed');
 assert.deepEqual(db.prepare('SELECT validation_status,validated_at,validated_by FROM meal_plans').all().map(Object.values),[['Draft',null,null]]);
});
for(const [role,status] of [['patient',403],[null,401]])test('Block '+role,async t=>{
 const {send}=setup(t,role);
 await assert.rejects(send(),{status});
 await assert.rejects(send(draft),{status});
});
for(const [name,patch] of Object.entries({
 approval:{validation_status:'Validated'},category:{condition_type:'bad'},translation:{summary_si:' '},
 title:{title_en:'a'.repeat(151)},empty:{items:[]},oversize:{items:Array(21).fill(item)},
 partial:{items:[{...item,portion_note_si:'a'}]},slot:{items:[{...item,meal_slot:'bad'}]},
 guidance:{items:[{...item,guidance_type:'bad'}]},spoof:{items:[{...item,item_id:1}]}
}))test('Reject '+name,async t=>{
 const {send}=setup(t);
 await assert.rejects(send({...draft,...patch}),{status:400});
 assert.deepEqual(await send(),{records:[]});
});
test('Lock validated plans and reject stale or foreign items',async t=>{
 const {send,db}=setup(t);
 await send(draft);
 await send({...draft,title_en:'Other'});
 const [a,b]=(await send()).records;
 await assert.rejects(send({...a,items:b.items}),{status:400});
 await send({...a,items:[{...a.items[0],food_desc_en:'Changed'}]});
 await assert.rejects(send(a),{status:409});
 db.exec("UPDATE meal_plans SET validation_status='Validated'");
 assert.deepEqual(await send(),{records:[]});
 await assert.rejects(send(b),{status:404});
});
test('Child failure rolls back create and edit',async t=>{
 const {send,db}=setup(t);
 await send(draft);
 const before=await send();
 db.exec("CREATE TRIGGER blocked BEFORE INSERT ON meal_items BEGIN SELECT RAISE(ABORT,'test'); END");
 await assert.rejects(send({...before.records[0],title_en:'rollback',items:[item]}),{status:503});
 await assert.rejects(send(draft),{status:503});
 assert.deepEqual(await send(),before);
});
test('Guard against cross-site and missing header',async t=>{
 const {api}=setup(t);
 for(const headers of [{},{'Sec-Fetch-Site':'cross-site','X-HealthBeat':'dashboard'}])
 assert.equal((await api('/api/clinical/meal-drafts',{headers,method:'GET'})).status,403);
});
test('Three editor languages and client validation',()=>{
 for(const l of ['en','si','ta']){
   assert.equal(words[l].length,26);
   assert.ok(words[l].every(s=>s.trim()));
 }
 assert.ok(complete(draft));
 assert.equal(tooLarge(draft),false);
 assert.ok(tooLarge({...draft,items:Array(10).fill({...item,food_desc_si:'ක'.repeat(600)})}));
 assert.ok(!complete({...draft,items:[{...item,portion_note_en:'test'}]}));
});
test('No production meal editor',()=>{
 const env=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';mountMealDrafts({});}
 finally{if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;}
});
