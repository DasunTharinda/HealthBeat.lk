import {createHash} from 'node:crypto';
import {requireWorkspace} from './clinicalRoutes.js';

const tri=name=>['en','si','ta'].map(k=>name+'_'+k);
const plan=['condition_type',...tri('title'),...tri('summary')];
const item=['meal_slot','guidance_type',...tri('food_desc'),...tri('portion_note')];
const validId=n=>Number.isInteger(n)&&n>0&&n<=2147483647;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function texts(row,keys){
 return keys.map(key=>{
   const v=row[key], optional=key.startsWith('portion_note');
   if(optional&&v===null)return null;
   if(typeof v!=='string'||/[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]/.test(v)||
      v.length>(optional||key.startsWith('title')?150:1000)||(!optional&&!v.trim()))throw Error();
   return v.trim()||null;
 });
}
function parse(body,edit){
 try{
   if(!exact(body,[...plan,'items',...(edit?['version']:[])])||
     !['High_Blood_Sugar','High_Cholesterol','Both'].includes(body.condition_type)||
     (edit&&(typeof body.version!=='string'||!/^[a-f0-9]{64}$/.test(body.version)))||
     !Array.isArray(body.items)||!body.items.length||body.items.length>20)return null;
   const ids=new Set();
   const rows=body.items.map(i=>{
     if(!exact(i,['item_id',...item])||
       !['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip'].includes(i.meal_slot)||
       !['Recommended','Limit','Avoid'].includes(i.guidance_type))throw Error();
     if(i.item_id!==null){
       if(!edit||!validId(i.item_id)||ids.has(i.item_id))throw Error();
       ids.add(i.item_id);
     }
     const values=[i.meal_slot,i.guidance_type,...texts(i,item.slice(2))];
     if(![0,3].includes(values.slice(-3).filter(Boolean).length))throw Error();
     return {id:i.item_id,values};
   });
   return {fields:[body.condition_type,...texts(body,plan.slice(1))],rows,ids};
 }catch{return null;}
}
const revision=r=>createHash('sha256').update(JSON.stringify([
 r.plan_id,...plan.map(k=>r[k]),r.items.map(i=>[i.item_id,...item.map(k=>i[k])])
])).digest('hex');
const selectPlan="SELECT plan_id,"+plan.join(',')+" FROM meal_plans WHERE validation_status='Draft'";
const selectItem="SELECT item_id,"+item.join(',')+" FROM meal_items WHERE plan_id=? ORDER BY item_id";
const assignments=names=>names.map(k=>k+'=?').join(',');
const marks=names=>names.map(()=>'?').join(',');
function protect(req,res,next){
    res.set('Cache-Control','private, no-store');
    const site=req.get('Sec-Fetch-Site');
    if(req.get('X-HealthBeat')!=='dashboard'||(site&&site!=='same-origin'))
        return res.status(403).json({code:'REQUEST_DENIED'});
    return next();
}
function handler(pool,mode){
 return async(req,res)=>{
    const fail=status=>res.status(status).json({code:'MEAL_DRAFT_'+status});
    const edit=mode==='edit',id=Number(req.params.id);
    if(Object.keys(req.query).length||(edit&&(!validId(id)||String(id)!==req.params.id)))return fail(400);
    const values=mode==='list'?null:parse(req.body,edit);
    if(mode!=='list'&&!values)return fail(400);
    let db,active=false;
    try{
      db=await pool.getConnection();
      await db.beginTransaction();
      active=true;
      const {role,actorId}=res.locals.staff;
      const [account]=await db.execute('SELECT role FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1 FOR UPDATE',[actorId,req.authVersion]);
      if(account[0]?.role!==role||Date.now()>=req.authExpiresAt)return fail(401);
      let result;
      if(mode==='list'){
        const [records]=await db.execute(selectPlan+' ORDER BY plan_id DESC',[]);
        const [items]=await db.execute("SELECT i.plan_id,i."+item.concat('item_id').join(',i.')+
          " FROM meal_items i JOIN meal_plans p ON p.plan_id=i.plan_id WHERE p.validation_status='Draft' ORDER BY i.item_id",[]);
        const groups=new Map(records.map(p=>[p.plan_id,[]]));
        for(const {plan_id,...i} of items)groups.get(plan_id)?.push(i);
        for(const r of records){r.items=groups.get(r.plan_id);r.version=revision(r);}
        result={records};
      }else{
        let planId=id;
        if(edit){
          const [[old]]=await db.execute(selectPlan+' AND plan_id=? FOR UPDATE',[id]);
          if(!old)return fail(404);
          [old.items]=await db.execute(selectItem+' FOR UPDATE',[id]);
          if(revision(old)!==req.body.version)return fail(409);
          if([...values.ids].some(n=>!old.items.some(i=>i.item_id===n)))return fail(400);
          await db.execute('UPDATE meal_plans SET '+assignments(plan)+
           ",validated_by=NULL,validated_at=NULL WHERE plan_id=? AND validation_status='Draft'",[...values.fields,id]);
          for(const i of old.items)if(!values.ids.has(i.item_id))
            await db.execute('DELETE FROM meal_items WHERE plan_id=? AND item_id=?',[id,i.item_id]);
        }else{
          const [created]=await db.execute('INSERT INTO meal_plans ('+plan.join(',')+
            ",validation_status,validated_by,validated_at) VALUES ("+marks(plan)+",'Draft',NULL,NULL)",values.fields);
          planId=created.insertId;
          if(!validId(planId))throw Error();
        }
        for(const row of values.rows){
          if(row.id===null)await db.execute('INSERT INTO meal_items (plan_id,'+item.join(',')+
            ') VALUES (?,'+marks(item)+')',[planId,...row.values]);
          else await db.execute('UPDATE meal_items SET '+assignments(item)+
            ' WHERE plan_id=? AND item_id=?',[...row.values,planId,row.id]);
        }
        result={id:planId};
      }
      if(Date.now()>=req.authExpiresAt)return fail(401);
      await db.commit();
      active=false;
      return Date.now()>=req.authExpiresAt?fail(401):res.status(mode==='create'?201:200).json(result);
    }catch(e){
      return fail(e.code==='ER_DUP_ENTRY'?409:503);
    }finally{
      if(active)try{await db.rollback();}catch{db.destroy();db=null;}
      db?.release();
    }
 };
}
export function mountMealDrafts(app,pool,requireAuth){
 if(process.env.NODE_ENV==='production')return;
 const path='/api/clinical/meal-drafts';
 const guards=[protect,requireAuth,requireWorkspace(pool)];
 app.get(path,...guards,handler(pool,'list'));
 app.post(path,...guards,handler(pool,'create'));
 app.put(path+'/:id',...guards,handler(pool,'edit'));
}
