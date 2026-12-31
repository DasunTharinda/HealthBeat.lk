import test from 'node:test';
import assert from 'node:assert/strict';
import {mountClinical} from '../src/routes/clinicalRoutes.js';
import {checkWorkspace} from '../../frontend/src/clinicalAccess.mjs';

function mock(options={}){
 let handlers,reads=0;
 const db={async execute(sql,args){
   reads++;
   assert.deepEqual(args,[7,1]);
   if(options.offline)throw Error('hidden');
   return [options.revoked?[]:[{role:options.role??'patient'}]];
 }};
 const auth=(req,res,next)=>{
   if(options.signedOut)return res.status(401).json({});
   Object.assign(req,{user:{user_id:7,role:'admin'},authVersion:1,authExpiresAt:Date.now()+60000});
   return next();
 };
 const old=process.env.NODE_ENV;
 try{
   process.env.NODE_ENV=options.production?'production':'test';
   mountClinical({get(path,...chain){
     assert.equal(path,'/api/clinical/access');
     assert.equal(chain[1],auth);
     handlers=chain;
   }},db,auth);
 }finally{if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;}
 async function request(path,init){
   assert.equal(path,'/api/clinical/access');
   const req={query:options.query??{},get:key=>key==='Sec-Fetch-Site'?options.site??'same-origin':init.headers[key]};
   const res={locals:{},code:200,set(k,v){this[k]=v;},status(n){this.code=n;return this;},
     json(data){return Response.json(data,{status:this.code});}};
   const chain=handlers.slice();
   const next=()=>chain.shift()(req,res,next);
   const response=await next();
   assert.equal(res['Cache-Control'],'private, no-store');
   return response;
 }
 return {request,handlers,reads:()=>reads};
}
test('No production access endpoint',()=>assert.equal(mock({production:true}).handlers,undefined));
for(const role of ['admin','clinical_reviewer']){
 test(role+' reads only their database role',async()=>{
   const api=mock({role});
   const r=await api.request('/api/clinical/access',{headers:{'X-HealthBeat':'dashboard'}});
   assert.deepEqual(await r.json(),{role});
   assert.deepEqual(await checkWorkspace(null,api.request),{status:200,role});
   assert.equal(api.reads(),2);
 });
}
test('Patient cannot use a stale admin claim',async()=>{
 assert.deepEqual(await checkWorkspace(null,mock().request),{status:403,code:'STAFF_ONLY'});
});
test('No session stops before role lookup',async()=>{
 const api=mock({signedOut:true});
 assert.equal((await checkWorkspace(null,api.request)).status,401);
 assert.equal(api.reads(),0);
});
test('Revocation returns 401',async()=>assert.equal((await checkWorkspace(null,mock({revoked:true}).request)).status,401));
test('Missing dashboard header',async()=>{
 const api=mock();
 assert.equal((await api.request('/api/clinical/access',{headers:{}})).status,403);
 assert.equal(api.reads(),0);
});
for(const [label,options,status] of [['Cross-site',{site:'cross-site'},403],['Lookup unavailable',{offline:true},503],['Unexpected parameters',{role:'admin',query:{user_id:2}},400]]){
 test(label,async()=>assert.rejects(checkWorkspace(null,mock(options).request),{status}));
}
test('Unexpected success payload fails closed',async()=>assert.rejects(checkWorkspace(null,()=>Response.json({role:'patient'}))));
