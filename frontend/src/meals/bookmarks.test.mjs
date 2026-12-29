import test from 'node:test';
import assert from 'node:assert/strict';
import {savedIds,changeSaved,labels} from './bookmarks.mjs';
test('Saved labels available in three languages',()=>{
 for(const lang of ['en','si','ta']){
   assert.equal(labels[lang].length,10);
   assert.ok(labels[lang].every(s=>s.trim()));
 }
});
test('Read and update without sending a user ID',async()=>{
 const request=(url,options)=>{
    assert.equal(options.headers['X-HealthBeat'],'dashboard');
    assert.equal(options.body,undefined);
    assert.equal(url,'/api/saved-meal-plans'+(options.method==='GET'?'':'/1'));
    return Response.json(options.method==='GET'?{ids:[1]}:{plan_id:1,saved:options.method==='PUT'});
 };
 assert.ok((await savedIds(null,request)).has(1));
 for(const value of [true,false])await changeSaved({plan_id:1},value,null,request);
});
test('Block demo writes before network access',async()=>{
 let calls=0;
 for(const plan of [{demo:true,plan_id:1},{plan_id:'demo-A'}])
    await assert.rejects(changeSaved(plan,true,null,()=>calls++));
 assert.equal(calls,0);
});
test('Reject invalid lists, wrong confirmations and expired sessions',async()=>{
 for(const ids of [[1,1],[0],['demo']])await assert.rejects(savedIds(null,()=>Response.json({ids})));
 await assert.rejects(changeSaved({plan_id:1},true,null,()=>Response.json({plan_id:2,saved:true})));
 await assert.rejects(savedIds(null,()=>new Response(null,{status:401})),{status:401});
});
