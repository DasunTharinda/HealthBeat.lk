import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {listMealPlans,getMealPlan} from '../src/services/mealPlans.js';

function fixture(t){
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    db.exec(`CREATE TABLE meal_plans(plan_id INTEGER PRIMARY KEY,condition_type,title_en,title_si,title_ta,
      summary_en,summary_si,summary_ta,validation_status,validated_by,validated_at);
      CREATE TABLE meal_items(item_id INTEGER PRIMARY KEY,plan_id,meal_slot,guidance_type,
      food_desc_en,food_desc_si,food_desc_ta,portion_note_en,portion_note_si,portion_note_ta);`);
    for(const [n,category] of ['High_Blood_Sugar','High_Cholesterol','Both'].entries()){
        db.prepare(`INSERT INTO meal_plans VALUES(?,?,'Plan','සැලැස්ම','திட்டம்','EN','SI','TA',
            'Validated','fixture','2020-01-01 00:00:00')`).run(n+1,category);
        db.prepare(`INSERT INTO meal_items VALUES(?,?,'Dinner','Limit','A','අ','அ',NULL,NULL,NULL)`).run(n+1,n+1);
    }
    db.exec("INSERT INTO meal_items VALUES(4,1,'Breakfast','Recommended','B','ආ','ஆ','one','එක','ஒன்று')");
    return {db,async execute(sql,params){
        assert.match(sql,/^SELECT /);
        return [db.prepare(sql).all(...params)];
    }};
}
test('Groups rows by plan and orders meal slots',async t=>{
    const plans=await listMealPlans(fixture(t));
    assert.deepEqual(plans.map(p=>p.plan_id),[1,2,3]);
    assert.deepEqual(plans[0].items.map(i=>i.meal_slot),['Breakfast','Dinner']);
    assert.equal(plans[0].items[1].portion_note,null);
});
for(const [lang,title,food,note] of [['en','Plan','B','one'],['si','සැලැස්ම','ආ','එක'],['ta','திட்டம்','ஆ','ஒன்று']])
test('Selected language only '+lang,async t=>{
    const p=await getMealPlan(fixture(t),1,lang);
    assert.deepEqual(Object.keys(p).sort(),['condition_type','items','plan_id','summary','title']);
    assert.deepEqual([p.title,p.items[0].food_desc,p.items[0].portion_note],[title,food,note]);
});
for(const condition of ['High_Blood_Sugar','High_Cholesterol','Both'])
test('Exact match '+condition,async t=>{
    assert.deepEqual((await listMealPlans(fixture(t),{condition})).map(p=>p.condition_type),[condition]);
});
for(const clause of ["validation_status='Draft'","validated_by=NULL","validated_by='   '",
    "validated_at=NULL","validated_at='2999-01-01'","title_si='  '","summary_ta=''"])
test('List and details exclude '+clause,async t=>{
    const pool=fixture(t);
    pool.db.exec('UPDATE meal_plans SET '+clause+' WHERE plan_id=1');
    assert.equal(await getMealPlan(pool,1),null);
    assert.equal((await listMealPlans(pool)).length,2);
});
for(const clause of ["food_desc_ta=''","portion_note_si=NULL","meal_slot='Other'","guidance_type='Other'"])
test('Suppress whole plan on '+clause,async t=>{
    const pool=fixture(t);
    pool.db.exec('UPDATE meal_items SET '+clause+' WHERE item_id=4');
    assert.equal(await getMealPlan(pool,1),null);
});
test('No items, unknown ID and empty catalogue',async t=>{
    const pool=fixture(t);
    pool.db.exec('DELETE FROM meal_items');
    assert.equal(await getMealPlan(pool,1),null);
    assert.equal(await getMealPlan(pool,99),null);
    assert.deepEqual(await listMealPlans(pool),[]);
});
test('Invalid inputs rejected before SQL',async ()=>{
    for(const id of [0,-1,1.5,'1',null,undefined,2147483648])
        await assert.rejects(getMealPlan({},id),/Invalid meal plan ID/);
    for(const filter of [{lang:'fr'},{condition:'All'},{condition:['Both']},{planId:0}])
        await assert.rejects(listMealPlans({},filter),/Invalid meal plan filter/);
});
