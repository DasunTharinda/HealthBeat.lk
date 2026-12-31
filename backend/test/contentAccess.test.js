import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import {contentAccess} from '../src/services/contentAccess.js';

function setup(t,role='admin'){
 const sql=new DatabaseSync(':memory:');
 t.after(()=>sql.close());
 sql.exec('CREATE TABLE users(user_id,auth_version,is_email_verified,role)');
 sql.prepare('INSERT INTO users VALUES(1,3,1,?)').run(role);
 const req={user:{user_id:1,role:'admin'},authVersion:3,authExpiresAt:Date.now()+60000,
   body:{role:'admin',user_id:1},query:{role:'admin'}};
 const db={execute:(s,args)=>[sql.prepare(s).all(...args)]};
 return {sql,db,req};
}
for(const role of ['admin','clinical_reviewer'])test('Allow workspace for '+role,t=>{
 const {db,req}=setup(t,role);
 return contentAccess(db,req).then(result=>assert.deepEqual(result,{status:200,role,actorId:1}));
});
for(const role of ['patient','unknown','ADMIN',null])test('Reject spoofed access for '+role,async t=>{
 const {db,req}=setup(t,role);
 assert.deepEqual(await contentAccess(db,req),{status:403});
});
for(const [label,change] of [['revoked','UPDATE users SET auth_version=4'],['unverified','UPDATE users SET is_email_verified=0'],['missing account','DELETE FROM users']]){
 test(label,async t=>{
   const {db,req,sql}=setup(t);
   sql.exec(change);
   assert.deepEqual(await contentAccess(db,req),{status:401});
 });
}
test('Recheck role after demotion',async t=>{
 const {db,req,sql}=setup(t);
 assert.equal((await contentAccess(db,req)).status,200);
 sql.exec("UPDATE users SET role='patient'");
 assert.deepEqual(await contentAccess(db,req),{status:403});
});
test('Invalid sessions rejected before SQL',async t=>{
 const {req}=setup(t);
 for(const change of [{user:null},{user:{user_id:'1'}},{authVersion:-1},{authExpiresAt:0}]){
   assert.deepEqual(await contentAccess({}, {...req,...change}),{status:401});
 }
});
test('Session expires during lookup',async t=>{
 const {req}=setup(t);
 const db={execute(){req.authExpiresAt=0;return [[{role:'admin'}]];}};
 assert.deepEqual(await contentAccess(db,req),{status:401});
});
test('Database failure never grants access',async t=>{
 const {req}=setup(t);
 await assert.rejects(contentAccess({execute(){throw Error('offline');}},req),/offline/);
});
