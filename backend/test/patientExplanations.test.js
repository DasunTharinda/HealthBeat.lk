import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {lookup,mountPatientExplanations} from '../src/routes/patientExplanations.js';
import {listMealPlans} from '../src/services/mealPlans.js';
import {labels,parse} from '../../frontend/src/review/reviewed.mjs';
function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(`CREATE TABLE users(user_id,auth_version,is_email_verified,gender);
 INSERT INTO users VALUES(1,2,1,'Male');
 CREATE TABLE lab_reports(report_id,user_id,report_type,verification_status,verified_at);
 INSERT INTO lab_reports VALUES(7,1,'FBS','Verified',CURRENT_TIMESTAMP);
 CREATE TABLE report_values(report_id,report_type,param_id,verified_value,verified_value_text,verified_unit,ocr_page,ocr_line,value_id);
 INSERT INTO report_values VALUES(7,'FBS',1,'2','2','mg/dL',1,1,1);
 CREATE TABLE lab_parameters(param_id,report_type,param_code,unit,male_min,male_max,female_min,female_max);
 INSERT INTO lab_parameters VALUES(1,'FBS','FBS','mg/dL','1','3',NULL,NULL);
 CREATE TABLE parameter_explanations(param_id,status_level,validation_status,validated_by,validated_at,explanation_en,explanation_si,explanation_ta);
 INSERT INTO parameter_explanations VALUES(1,'Normal','Validated','Fixture',CURRENT_TIMESTAMP,'A','අ','அ');`);
 return {db,async execute(sql,args){return [db.prepare(sql).all(...args)];}};
}
const reading={code:'FBS',reason:null,status_level:'Normal',interval:{unit:'mg/dL'},unit:'mg/dL'};
for(const [l,v] of [['en','A'],['si','අ'],['ta','அ']])test('Synthetic server classification selects '+l,async t=>{
 assert.equal(await lookup(fixture(t),'FBS',reading,l),v);
 assert.ok(labels(l).every(Boolean));
});
for(const expression of ["validation_status='Draft'","validated_by='  '","validated_at=NULL","validated_at='2999-01-01'","status_level='Low'","explanation_si=''","explanation_ta='சோதனைக்கு மட்டும்'","explanation_en='TEST ONLY'"])
test('Hide explanation with '+expression,async t=>{
 const p=fixture(t);p.db.exec('UPDATE parameter_explanations SET '+expression);
 assert.equal(await lookup(p,'FBS',reading,'en'),null);
});
test('Ambiguous match',async t=>{
 const p=fixture(t);p.db.exec('INSERT INTO parameter_explanations SELECT * FROM parameter_explanations');
 assert.equal(await lookup(p,'FBS',reading,'en'),null);
});
async function run(p,opts={}){
 let handlers,output;
 mountPatientExplanations({get(path,...h){handlers=h;}},p,(_q,_s,next)=>next());
 const req={params:{reportId:'7'},user:{user_id:1},authVersion:2,authExpiresAt:Date.now()+60000,
 get:k=>({'X-HealthBeat':'dashboard','X-HealthBeat-Language':'en'}[k]),query:{},...opts};
 const res={set(k,v){assert.match(v,/no-store/);},sendStatus(n){output=n;},json(x){output=x;}};
 await handlers[0](req,res,()=>handlers[2](req,res));
 await output;return output;
}
test('Real analysis with unreviewed bounds never interprets',async t=>{
 const p=fixture(t);p.db.exec('DROP TABLE parameter_explanations');
 const data=await run(p);
 assert.deepEqual(data,{id:7,type:'FBS',lang:'en',items:[{code:'FBS',text:null}]});
 const r={report_id:7,report_type:'FBS',readings:[reading]};
 assert.deepEqual(parse(r,'en',data),[]);
 assert.throws(()=>parse(r,'ta',data));
 assert.throws(()=>parse({...r,report_id:8},'en',data));
});
test('Reject another owner',async t=>assert.equal(await run(fixture(t),{user:{user_id:2}}),404));
test('Unconfirmed report',async t=>{
 const p=fixture(t);p.db.exec('UPDATE lab_reports SET verified_at=NULL');
 assert.equal(await run(p),404);
});
test('Reject supplied status',async t=>assert.equal(await run(fixture(t),{query:{status_level:'Normal'}}),400));
test('Missing dashboard header',async t=>assert.equal(await run(fixture(t),{get:()=>null}),403));
test('Revoked after analysis',async t=>{
 const p=fixture(t),exec=p.execute;
 p.execute=async(...args)=>{const data=await exec(...args);p.db.exec('UPDATE users SET auth_version=3');return data;};
 assert.equal(await run(p),401);
});
test('Database failure',async()=>assert.equal(await run({execute(){throw Error();}}),500));
test('No production endpoint',()=>{
 const prior=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';mountPatientExplanations({get:()=>assert.fail()});}
 finally{if(prior===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=prior;}
});
test('Marked item in another language hides entire meal',async()=>{
 const row={plan_id:1,item_id:1,condition_type:'Both',meal_slot:'Lunch',guidance_type:'Limit'};
 for(const k of ['title','summary','food_desc'])for(const l of ['en','si','ta'])row[k+'_'+l]='A';
 const pool={execute:async()=>[[row]]};
 assert.equal((await listMealPlans(pool)).length,1);
 row.food_desc_si='පරීක්ෂාව සඳහා පමණි';
 assert.deepEqual(await listMealPlans(pool),[]);
});
