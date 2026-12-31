// Read-only catalogue. Session handling and bookmarks belong to separate routes.
const languages = ['en','si','ta'];
const conditions = ['High_Blood_Sugar','High_Cholesterol','Both'];
const slots = ['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip'];
const guidance = ['Recommended','Limit','Avoid'];
const present = text => typeof text === 'string' && text.trim().length > 0;
const complete = (row,key) => languages.every(lang => present(row[key+'_'+lang]));
const validId = n => Number.isInteger(n) && n > 0 && n <= 2147483647;

const query = `SELECT p.plan_id,p.condition_type,p.title_en,p.title_si,p.title_ta,
    p.summary_en,p.summary_si,p.summary_ta,i.item_id,i.meal_slot,i.guidance_type,
    i.food_desc_en,i.food_desc_si,i.food_desc_ta,
    i.portion_note_en,i.portion_note_si,i.portion_note_ta
    FROM meal_plans p JOIN meal_items i ON i.plan_id=p.plan_id
    WHERE p.validation_status='Validated' AND p.validated_by IS NOT NULL
    AND LENGTH(TRIM(p.validated_by))>0 AND p.validated_at IS NOT NULL
    AND p.validated_at<=CURRENT_TIMESTAMP`;

const sample=s=>/\b(?:test only|test item|test plan|demo|dummy|placeholder|sample only|testing purposes)\b|පරීක්ෂාව සඳහා පමණි|சோதனைக்கு மட்டும்/i.test(s);
function localize(rows,lang){
    if(rows.some(row=>Object.values(row).some(value=>typeof value==="string"&&sample(value)))) return null;
    const first=rows[0];
    if(!validId(first.plan_id) || !conditions.includes(first.condition_type) ||
       !complete(first,'title') || !complete(first,'summary')) return null;
    const items=[];
    for(const row of rows){
        if(!validId(row.item_id) || !slots.includes(row.meal_slot) ||
           !guidance.includes(row.guidance_type) || !complete(row,'food_desc')) return null;
        const hasNotes=languages.some(l=>present(row['portion_note_'+l]));
        if(hasNotes && !complete(row,'portion_note')) return null;
        items.push({item_id:row.item_id,meal_slot:row.meal_slot,guidance_type:row.guidance_type,
            food_desc:row['food_desc_'+lang],portion_note:hasNotes?row['portion_note_'+lang]:null});
    }
    items.sort((a,b)=>slots.indexOf(a.meal_slot)-slots.indexOf(b.meal_slot)||a.item_id-b.item_id);
    return {plan_id:first.plan_id,condition_type:first.condition_type,
        title:first['title_'+lang],summary:first['summary_'+lang],items};
}

// Exact category match. Both means combined management, not all categories.
export async function listMealPlans(pool,{lang='en',condition,planId}={}){
    if(!languages.includes(lang) || (condition!==undefined && !conditions.includes(condition)) ||
       (planId!==undefined && !validId(planId))) throw new TypeError('Invalid meal plan filter');
    let sql=query;
    const params=[];
    if(condition!==undefined){sql+=' AND p.condition_type=?';params.push(condition);}
    if(planId!==undefined){sql+=' AND p.plan_id=?';params.push(planId);}
    const [rows]=await pool.execute(sql+' ORDER BY p.plan_id,i.item_id',params);
    const groups=new Map();
    for(const row of rows){
        if(!groups.has(row.plan_id)) groups.set(row.plan_id,[]);
        groups.get(row.plan_id).push(row);
    }
    return [...groups.values()].map(group=>localize(group,lang)).filter(Boolean);
}

export async function getMealPlan(pool,planId,lang='en'){
    if(!validId(planId)) throw new TypeError('Invalid meal plan ID');
    return (await listMealPlans(pool,{planId,lang}))[0]??null;
}
