import test from 'node:test';
import assert from 'node:assert/strict';
import {loadMeals,mealText} from './explorer.mjs';
import {demoMeals} from './demoMeals.mjs';
const plan={plan_id:1,title:'A',summary:'B',condition_type:'Both',items:[
 {item_id:1,meal_slot:'Dinner',guidance_type:'Limit',food_desc:'C',portion_note:null}]};
const read=plans=>loadMeals('en',undefined,async()=>Response.json({lang:'en',plans}));
for(const lang of ['en','si','ta'])test(lang+' header, labels and empty response',async()=>{
 const labels=mealText(lang);
 assert.ok(Object.values(labels).every(v=>v.trim()));
 for(const row of demoMeals(lang)[0].items)assert.ok(labels[row.meal_slot]);
 const data=await loadMeals(lang,null,async(path,opts)=>{
    assert.equal(path,'/api/meal-plans?lang='+lang);
    assert.equal(opts.headers['X-HealthBeat'],'dashboard');
    assert.equal(opts.cache,'no-store');
    assert.equal(opts.credentials,'same-origin');
    return Response.json({lang,plans:[]});
 });
 assert.deepEqual(data,[]);
});
test('Valid response',async()=>assert.deepEqual(await read([plan]),[plan]));
for(const status of [401,403,500])test('HTTP '+status,async()=>{
 await assert.rejects(loadMeals('en',null,async()=>new Response(null,{status})),{status});
});
test('Language mismatch',async()=>assert.rejects(loadMeals('ta',null,async()=>Response.json({lang:'si',plans:[]}))));
for(const [name,plans] of [['repeated plan',[plan,plan]],['demo',demoMeals()],['missing items',[{...plan,items:[]}]],
 ['bad guidance',[{...plan,items:[{...plan.items[0],guidance_type:'unknown'}]}]]])
 test('Reject '+name,async()=>assert.rejects(read(plans)));
