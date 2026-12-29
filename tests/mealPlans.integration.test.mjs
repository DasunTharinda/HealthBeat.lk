import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {mountMealPlans} from '../backend/src/routes/mealPlanRoutes.js';
import {mountBookmarks} from '../backend/src/routes/mealBookmarks.js';
import {loadMeals} from '../frontend/src/meals/explorer.mjs';
import {changeSaved,savedIds} from '../frontend/src/meals/bookmarks.mjs';
import {filterPlans,bySlot} from '../frontend/src/meals/mealView.mjs';

const mysql=process.env.HB_MEAL_TEST_DB==='temporary-mysql';
if(process.env.NODE_ENV==='production')throw Error('Local tests only');
const tables={
 users:'user_id INT PRIMARY KEY,auth_version INT,is_email_verified INT',
 meal_plans:'plan_id INT PRIMARY KEY,condition_type TEXT,title_en TEXT,title_si TEXT,title_ta TEXT,summary_en TEXT,summary_si TEXT,summary_ta TEXT,validation_status TEXT,validated_by TEXT,validated_at DATETIME',
 meal_items:'item_id INT PRIMARY KEY,plan_id INT,meal_slot TEXT,guidance_type TEXT,food_desc_en TEXT,food_desc_si TEXT,food_desc_ta TEXT,portion_note_en TEXT,portion_note_si TEXT,portion_note_ta TEXT',
 user_saved_meal_plans:'saved_id INTEGER PRIMARY KEY,user_id INT,plan_id INT,UNIQUE(user_id,plan_id)'
};
async function database(t){
 if(!mysql){
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    for(const [name,ddl] of Object.entries(tables))db.exec('CREATE TABLE '+name+' ('+ddl+')');
    return {
      execute(sql,args=[]){
        const st=db.prepare(sql.replace(/ FOR UPDATE$/,''));
        return [sql.startsWith('SELECT')?st.all(...args):st.run(...args)];
      },
      beginTransaction:()=>db.exec('BEGIN'),commit:()=>db.exec('COMMIT'),
      rollback:()=>db.exec('ROLLBACK'),release(){}
    };
 }
 // Single session, unique temporary names. Never fall back to permanent tables.
 const pool=(await import('../backend/src/config/database.js')).default;
 let conn;
 t.after(async()=>{try{conn?.destroy();}finally{await pool.end();}});
 conn=await pool.getConnection();
 const prefix='hb58_'+randomBytes(8).toString('hex')+'_';
 for(const [name,ddl] of Object.entries(tables)){
   await conn.query('CREATE TEMPORARY TABLE '+prefix+name+' ('+
     ddl.replace('saved_id INTEGER PRIMARY KEY','saved_id INT AUTO_INCREMENT PRIMARY KEY')+
     ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
 }
 return {
   execute(sql,args=[]){
     const rewritten=sql.replace(/\b(FROM|JOIN|INTO|UPDATE)\s+(\w+)/gi,(_,verb,name)=>{
       if(!Object.hasOwn(tables,name))throw Error('Unexpected table');
       return verb+' '+prefix+name;
     });
     if(!rewritten.includes(prefix)||/;/.test(rewritten))throw Error('Unexpected test query');
     return conn.execute(rewritten,args);
   },
   beginTransaction:()=>conn.beginTransaction(),commit:()=>conn.commit(),
   rollback:()=>conn.rollback(),release(){},destroy:()=>conn.destroy()
 };
}

// Dispatch real frontend requests to registered handlers with a simulated login.
function client(db,user,version=0){
 const routes=new Map(),app={};
 for(const method of ['GET','PUT','DELETE']){
   app[method.toLowerCase()]=(path,...handlers)=>routes.set(method+' '+path,handlers);
 }
 const auth=(req,res,next)=>{
   req.user={user_id:user};req.authVersion=version;req.authExpiresAt=Date.now()+60000;
   return next();
 };
 const pool={execute:(...args)=>db.execute(...args),getConnection:()=>db};
 mountMealPlans(app,pool,auth);
 mountBookmarks(app,pool,auth);
 return async (path,options)=>{
   const request=new Request(new URL(path,'http://localhost'),options);
   const url=new URL(request.url);
   const id=url.pathname.match(/\/(\d+)$/)?.[1];
   const key=request.method+' '+url.pathname.replace(/\/\d+$/,'/:planId');
   assert.ok(routes.has(key),key);
   const chain=[...routes.get(key)];
   const req={method:request.method,get:k=>request.headers.get(k),params:{planId:id},
     query:Object.fromEntries(url.searchParams)};
   const headers=new Headers();
   const res={code:200,set:(k,v)=>headers.set(k,v),status(code){this.code=code;return this;},
     json(body){return Response.json(body,{status:this.code,headers});}};
   const next=()=>chain.shift()(req,res,next);
   const response=await next();
   assert.match(response.headers.get('Cache-Control'),/no-store/);
   return response;
 };
}

test('Meal plan integration / '+(mysql?'temporary MySQL':'in-memory SQLite'),async t=>{
 const db=await database(t);
 await db.execute('INSERT INTO users VALUES (1,0,1),(2,0,1)');
 const categories=['High_Blood_Sugar','High_Cholesterol','Both'];
 for(const [i,category] of categories.entries()){
   await db.execute(`INSERT INTO meal_plans VALUES (?,?,'Test','පරීක්ෂාව','சோதனை','EN','SI','TA','Validated','fixture','2020-01-01 00:00:00')`,[i+1,category]);
   await db.execute(`INSERT INTO meal_items VALUES (?,?,'Lunch','Limit','A','අ','அ','one','එක','ஒன்று')`,[i+1,i+1]);
 }
 const a=client(db,1),b=client(db,2);
 const ids=async api=>[...await savedIds(null,api)];
 const [plan]=await loadMeals('en',null,a);
 await t.test('Start empty, save twice and re-read through a fresh client',async()=>{
   assert.deepEqual(await ids(a),[]);
   for(let n=0;n<2;n++)await changeSaved(plan,true,null,a);
   assert.deepEqual(await ids(client(db,1)),[1]);
 });
 for(const [lang,title,note] of [['en','Test','one'],['si','පරීක්ෂාව','එක'],['ta','சோதனை','ஒன்று']]){
   await t.test(lang+' / saved filter and translated details',async()=>{
     const saved=await savedIds(null,a);
     const plans=(await loadMeals(lang,null,a)).filter(p=>saved.has(p.plan_id));
     assert.equal(plans.length,1);
     assert.equal(filterPlans(plans,categories[0])[0].title,title);
     assert.equal(filterPlans(plans,categories[1]).length,0);
     assert.equal(bySlot(plans[0].items)[0][1][0].portion_note,note);
   });
 }
 await t.test('Independent accounts and revoked session',async()=>{
   assert.deepEqual(await ids(b),[]);
   await changeSaved(plan,false,null,b);
   await assert.rejects(changeSaved(plan,false,null,client(db,1,7)),{status:401});
   assert.deepEqual(await ids(a),[1]);
 });
 await t.test('Remove twice and reload',async()=>{
   for(let i=0;i<2;i++)await changeSaved(plan,false,null,a);
   assert.deepEqual(await ids(client(db,1)),[]);
 });
 await t.test('Withdrawn plan disappears and cannot be saved again',async()=>{
   await changeSaved(plan,true,null,a);
   await db.execute("UPDATE meal_plans SET validation_status='Draft' WHERE plan_id=1");
   assert.deepEqual(await ids(a),[]);
   assert.equal((await loadMeals('en',null,a)).length,2);
   await assert.rejects(changeSaved(plan,true,null,a),{status:404});
 });
});
