import {createHash} from 'node:crypto';
import {requireWorkspace} from './clinicalRoutes.js';

const languages=['en','si','ta'];
const tri=k=>languages.map(l=>k+'_'+l);
const spec={
 explanation:{table:'parameter_explanations',key:'explanation_id',
  fields:['param_id','status_level',...tri('explanation')]},
 meal:{table:'meal_plans',key:'plan_id',fields:['condition_type',...tri('title'),...tri('summary')]}
};
const itemFields=['item_id','meal_slot','guidance_type',...tri('food_desc'),...tri('portion_note')];
const integer=n=>Number.isSafeInteger(n)&&n>0;
const text=(v,max=1000)=>typeof v==='string'&&!!v.trim()&&v.length<=max&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(v.replaceAll('\r\n','\n'));
const full=(row,key,max)=>tri(key).every(k=>text(row[k],max));
const sample=s=>/\b(?:test only|test item|test plan|demo|dummy|placeholder|sample only|testing purposes)\b|පරීක්ෂාව සඳහා පමණි|சோதனைக்கு மட்டும்/i.test(s);
const slots=['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner'];
function complete(kind,r){
 if(kind==='explanation')return integer(r.param_id)&&text(r.param_code)&&text(r.report_type)&&
    ['Low','Normal','High'].includes(r.status_level)&&full(r,'explanation');
 return ['High_Blood_Sugar','High_Cholesterol','Both'].includes(r.condition_type)&&
    full(r,'title',150)&&full(r,'summary')&&r.items.length<=20&&
    slots.every(s=>r.items.some(i=>i.meal_slot===s))&&r.items.every(i=>
     integer(i.item_id)&&[...slots,'General_Tip'].includes(i.meal_slot)&&
     ['Recommended','Limit','Avoid'].includes(i.guidance_type)&&full(i,'food_desc')&&
     (tri('portion_note').every(k=>i[k]===null)||full(i,'portion_note',150)));
}
// Only the operator can enroll a separately credential-checked reviewer.
// Tie access to one account, session generation, exact name and area of practice.
function allowed(kind,account,id,version,config){
 const entry=config?.[kind];
 return account.role==='clinical_reviewer'&&entry?.userId===id&&entry.authVersion===version&&
    entry.name===account.full_name&&text(entry.name,100)&&entry.name===entry.name.trim()&&
    !/\b(test|demo|dummy)\b/i.test(entry.name)&&
    entry.credential===(kind==='meal'?'certified_nutritionist':'slmc_medical_officer')&&
    Number.isSafeInteger(entry.expiresAt)&&Date.now()<entry.expiresAt;
}
function settings(){
 try{return JSON.parse(process.env.HB_CLINICAL_REVIEWERS||'{}');}catch{return {};}
}
async function collect(db,kind,id,can){
 const {table,key,fields}=spec[kind];
 const filter=id?' AND '+key+'=? FOR UPDATE':' ORDER BY '+key;
 const [rows]=await db.execute('SELECT '+[key,...fields].join(',')+' FROM '+table+
   " WHERE validation_status='Draft'"+filter,id?[id]:[]);
 const result=[];
 for(const r of rows){
   if(kind==='meal'){
     [r.items]=await db.execute('SELECT '+itemFields.join(',')+' FROM meal_items WHERE plan_id=? ORDER BY item_id'+(id?' FOR UPDATE':''),[r[key]]);
   }else{
     const [[param]]=await db.execute('SELECT param_code,report_type FROM lab_parameters WHERE param_id=?'+(id?' FOR UPDATE':''),[r.param_id]);
     Object.assign(r,param);
   }
   const serialized=JSON.stringify([kind,r]);
   const reason=sample(serialized)?'sample':!complete(kind,r)?'incomplete':!can?'locked':'ready';
   result.push({kind,id:r[key],content:r,reason,version:createHash('sha256').update(serialized).digest('hex')});
 }
 return result;
}
function guard(req,res,next){
 res.set('Cache-Control','private, no-store');
 const site=req.get('Sec-Fetch-Site');
 if(req.get('X-HealthBeat')!=='dashboard'||(site&&site!=='same-origin'))return res.status(403).json({code:'REQUEST_DENIED'});
 return next();
}
function handler(pool,write,config){
 return async(req,res)=>{
   const fail=status=>res.status(status).json({code:'REVIEW_'+status});
   const b=req.body;
   if(Object.keys(req.query).length)return fail(400);
   if(write&&(!b||Object.keys(b).length!==4||typeof b.kind!=='string'||!Object.hasOwn(spec,b.kind)||
     !integer(b.id)||b.confirm!==true||typeof b.version!=='string'||!/^[a-f0-9]{64}$/.test(b.version)))return fail(400);
   let db,active=false;
   try{
     const {actorId,role}=res.locals.staff;
     db=await pool.getConnection();
     await db.beginTransaction();active=true;
     const [[account]]=await db.execute('SELECT role,full_name FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1 FOR UPDATE',[actorId,req.authVersion]);
     if(account?.role!==role||Date.now()>=req.authExpiresAt)return fail(401);
     const can=kind=>allowed(kind,account,actorId,req.authVersion,config);
     let result;
     if(!write){
       const records=[];
       for(const kind of Object.keys(spec))records.push(...await collect(db,kind,null,can(kind)));
       result={records};
     }else{
       if(!can(b.kind))return fail(403);
       const [entry]=await collect(db,b.kind,b.id,true);
       if(!entry||entry.version!==b.version)return fail(409);
       if(entry.reason!=='ready')return fail(422);
       const {table,key}=spec[b.kind];
       const [info]=await db.execute('UPDATE '+table+
         " SET validation_status='Validated',validated_by=?,validated_at=CURRENT_TIMESTAMP WHERE "+key+
         "=? AND validation_status='Draft'",[account.full_name,b.id]);
       if(info.affectedRows!==1)return fail(409);
       if(!can(b.kind))return fail(403);
       result={id:b.id,kind:b.kind,status:'Validated'};
     }
     if(Date.now()>=req.authExpiresAt)return fail(401);
     await db.commit();active=false;
     return res.status(200).json(result);
   }catch{return fail(503);}
   finally{
     if(active)try{await db.rollback();}catch{db.destroy();db=null;}
     db?.release();
   }
 };
}
export function mountReviewQueue(app,pool,requireAuth,config=settings()){
 if(process.env.NODE_ENV==='production')return;
 const path='/api/clinical/review';
 const guards=[guard,requireAuth,requireWorkspace(pool)];
 app.get(path,...guards,handler(pool,false,config));
 app.post(path,...guards,handler(pool,true,config));
}
