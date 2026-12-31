import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mountExplanations} from '../src/routes/explanationRoutes.js';
import {explanations,labels} from '../../frontend/src/explanations.mjs';

const draft={param_id:1,status_level:'Normal',en:'Test',si:'පරීක්ෂාව',ta:'சோதனை'};
function setup(t,role='admin'){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified,role);
 CREATE TABLE lab_parameters(param_id INTEGER PRIMARY KEY,param_code,report_type);
 CREATE TABLE parameter_explanations(explanation_id INTEGER PRIMARY KEY,param_id,status_level,explanation_en,explanation_si,explanation_ta,validation_status,validated_at,validated_by);
 INSERT INTO lab_parameters VALUES(1,'WBC','FBC')`);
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
 mountExplanations(app,{...conn,getConnection:()=>conn},(req,res,next)=>{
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
 return {db,api,send:form=>explanations(null,form,api)};
}
for(const role of ['admin','clinical_reviewer'])test(role+' can create and edit a private draft',async t=>{
 const {send}=setup(t,role);
 const {id}=await send(draft);
 const {parameters,records:[r]}=await send();
 assert.equal(parameters[0].param_code,'WBC');
 assert.equal(r.validation_status,'Draft');
 assert.equal(r.explanation_ta,draft.ta);
 const edit={...draft,id,version:r.version,en:'Changed'};
 await send(edit);
 assert.equal((await send()).records[0].explanation_en,'Changed');
 await assert.rejects(send(edit),{status:409});
});
for(const role of ['patient',null])test('Reject read and write for '+role,async t=>{
 const {send}=setup(t,role);
 for(const input of [null,draft,{...draft,id:1}])await assert.rejects(send(input),{status:role?403:401});
});
test('One record per parameter and level',async t=>{
 const {send}=setup(t);
 await send(draft);
 await assert.rejects(send(draft),{status:409});
 await send({...draft,status_level:'Low'});
 assert.equal((await send()).records.length,2);
});
test('Validated content is locked',async t=>{
 const {send,db}=setup(t);
 const {id}=await send(draft);
 db.exec("UPDATE parameter_explanations SET validation_status='Validated'");
 const [r]=(await send()).records;
 await assert.rejects(send({...draft,id,version:r.version,en:'Changed'}),{status:409});
 assert.equal((await send()).records[0].explanation_en,'Test');
});
for(const [key,value] of [['si','  '],['ta',null],['en','a'.repeat(1001)],['status_level','Other'],['param_id',-1]]){
 test('Reject invalid '+key,async t=>assert.rejects(setup(t).send({...draft,[key]:value}),{status:400}));
}
test('Unknown parameter rejected',async t=>assert.rejects(setup(t).send({...draft,param_id:8}),{status:404}));
test('No client approval fields or cross-site writes',async t=>{
 const {api,send}=setup(t);
 for(const [extra,status] of [[{},400],[{'Sec-Fetch-Site':'cross-site'},403]]){
  const r=await api('/api/clinical/explanations',{method:'POST',headers:{'X-HealthBeat':'dashboard',...extra},body:JSON.stringify({...draft,validation_status:'Validated'})});
  assert.equal(r.status,status);
 }
 assert.equal((await send()).records.length,0);
});
test('Failed write rolled back',async t=>{
 const {db,send}=setup(t);
 db.exec("CREATE TRIGGER fail AFTER INSERT ON parameter_explanations BEGIN SELECT RAISE(FAIL,'private'); END");
 await assert.rejects(send(draft),{status:503});
 assert.equal((await send()).records.length,0);
});
test('Editor text in three languages',()=>{
 for(const lang of ['en','si','ta'])assert.equal(labels[lang].length,25);
});
test('No production editor endpoints',()=>{
 const old=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';mountExplanations({});}
 finally{if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;}
});
