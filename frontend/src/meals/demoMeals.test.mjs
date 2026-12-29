import test from 'node:test';
import assert from 'node:assert/strict';
import {demoMeals,goals} from './demoMeals.mjs';
for(const lang of ['en','si','ta']){
 test('Three examples, 15 distinct slots with isolated IDs '+lang,()=>{
    const data=demoMeals(lang);
    assert.equal(data.length,3);
    assert.equal(new Set(data.flatMap(p=>p.items.map(i=>i.item_id))).size,15);
    for(const p of data){
        assert.ok(p.demo && p.plan_id.startsWith('demo-') && !p.validation_status);
        assert.deepEqual(p.items.map(i=>i.meal_slot),['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner']);
        for(const row of p.items){
            assert.match(row.food_desc,{si:/[අ-ෆ]/,en:/[a-z]/,ta:/[அ-ஹ]/}[lang]);
            assert.equal(row.guidance_type,null);
            assert.equal(row.portion_note,null);
        }
    }
 });
 for(const goal of goals)test(lang+' filter '+goal,()=>{
    assert.deepEqual(demoMeals(lang,goal).map(p=>p.condition_type),[goal]);
 });
}
test('Reject unsupported filters',()=>{
 assert.throws(()=>demoMeals('de'));
 assert.throws(()=>demoMeals('en','Other'));
});
test('Separate calls return fresh examples',()=>{
 demoMeals()[0].items.length=0;
 assert.equal(demoMeals()[0].items.length,5);
});
