import test from 'node:test';
import assert from 'node:assert/strict';
import {mountBookmarks} from '../backend/src/routes/mealBookmarks.js';

function register(pool,production=false){
 const routes=new Map(), app={};
 for(const verb of ['get','put','delete']){
   app[verb]=(path,...chain)=>routes.set(verb,{path,chain});
 }
 const auth=(req,res,next)=>req.user?next():res.status(401).json({});
 const old=process.env.NODE_ENV;
 try{
   process.env.NODE_ENV=production?'production':'test';
   mountBookmarks(app,pool,auth);
 }finally{
   if(old===undefined)delete process.env.NODE_ENV;
   else process.env.NODE_ENV=old;
 }
 return {routes,auth};
}

async function invoke(method,route,req){
 const chain=route.chain.slice();
 const res={code:200,set(k,v){this[k]=v;},status(code){this.code=code;return this;},json(body){this.body=body;}};
 const next=()=>chain.shift()(req,res,next);
 req.method=method.toUpperCase();
 await next();
 assert.equal(res['Cache-Control'],'private, no-store');
 return res.code;
}

test('Saved plan routes stay disabled in production',()=>{
 assert.equal(register({},true).routes.size,0);
});
for(const method of ['get','put','delete']){
 test(method+' requires authentication, same-origin dashboard headers and active session',async()=>{
   let calls=0;
   const {routes,auth}=register({getConnection(){calls++;throw Error('Unexpected SQL');}});
   const route=routes.get(method);
   assert.equal(route.path,'/api/saved-meal-plans'+(method==='get'?'':'/:planId'));
   assert.equal(route.chain[1],auth);
   const base={user:{user_id:4},authVersion:1,authExpiresAt:Date.now()+60000,
     params:{planId:'3'},query:{},get:k=>k==='X-HealthBeat'?'dashboard':'same-origin'};
   for(const [changes,status] of [
      [{user:null},401],[{authExpiresAt:0},401],[{authVersion:undefined},401],
      [{get:()=>undefined},403],[{get:k=>k==='X-HealthBeat'?'dashboard':'cross-site'},403],
      [{query:{user_id:7}},400],[{body:{user_id:7}},400]
   ]) assert.equal(await invoke(method,route,{...base,...changes}),status);
   assert.equal(calls,0);
 });
}

test('Expiry during removal rolls back the change and releases the connection',async()=>{
 const steps=[];
 const req={user:{user_id:4},authVersion:1,authExpiresAt:Date.now()+60000,
    params:{planId:'3'},query:{},get:k=>k==='X-HealthBeat'?'dashboard':'same-origin'};
 const conn={
   beginTransaction(){steps.push('begin');},
   execute(sql,args){
     if(sql.startsWith('SELECT'))return [[{user_id:4}]];
     assert.match(sql,/DELETE FROM user_saved_meal_plans WHERE user_id=\? AND plan_id=\?/);
     assert.deepEqual(args,[4,3]);
     steps.push('remove');
     req.authExpiresAt=0;
     return [{}];
   },
   commit(){steps.push('commit');},rollback(){steps.push('rollback');},release(){steps.push('release');}
 };
 const {routes}=register({getConnection:()=>conn});
 assert.equal(await invoke('delete',routes.get('delete'),req),401);
 assert.deepEqual(steps,['begin','remove','rollback','release']);
});
