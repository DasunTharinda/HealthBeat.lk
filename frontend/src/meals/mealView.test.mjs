import test from 'node:test';
import assert from 'node:assert/strict';
import {categories,slots,filterPlans,viewText,bySlot} from './mealView.mjs';
import {demoMeals} from './demoMeals.mjs';
import {mealText,loadMeals} from './explorer.mjs';
const plans=categories.slice(1).map((condition_type,i)=>({plan_id:i+1,condition_type,title:'Fixture',summary:'Test',
 items:[{item_id:1,meal_slot:'Breakfast',food_desc:'Fixture',guidance_type:'Limit',portion_note:'Test'}]}));
for(const key of categories)test('Category '+key,()=>{
 const actual=filterPlans([...plans,...demoMeals()],key);
 assert.deepEqual(actual.map(p=>p.plan_id),key==='all'?[1,2,3]:[categories.indexOf(key)]);
});
for(const lang of ['en','si','ta'])test('Labels and examples '+lang,()=>{
 const labels={...mealText(lang),...viewText(lang)};
 for(const key of [...slots,...categories,'filter','none','details','less','portion','sample','Recommended','Limit','Avoid'])
   assert.ok(labels[key]?.trim());
 for(const p of demoMeals(lang))assert.equal(bySlot(p.items).length,5);
});
test('Order, repeated slot and optional tip',()=>{
 const items=['Dinner','Breakfast','General_Tip','Dinner'].map((meal_slot,id)=>({meal_slot,id}));
 assert.deepEqual(bySlot(items).map(([slot,rows])=>[slot,rows.map(r=>r.id)]),
    [['Breakfast',[1]],['Dinner',[0,3]],['General_Tip',[2]]]);
 assert.equal(items[0].meal_slot,'Dinner');
});
test('Invalid category rejected',()=>assert.throws(()=>filterPlans(plans,'unknown')));
test('Empty catalogue remains empty',()=>assert.deepEqual(filterPlans([], 'Both'),[]));
test('Do not mix demo records into approved list',()=>assert.deepEqual(filterPlans([{...plans[0],demo:true}],'all'),[]));
test('Full list response preserves guidance and note in details',async()=>{
 const data=await loadMeals('en',null,async()=>Response.json({lang:'en',plans}));
 const [p]=filterPlans(data,'High_Cholesterol');
 assert.deepEqual(bySlot(p.items)[0][1],plans[1].items);
});
