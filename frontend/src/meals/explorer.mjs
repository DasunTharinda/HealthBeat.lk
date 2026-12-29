const labels={
 title:['Meal plans','ආහාර සැලසුම්','உணவுத் திட்டங்கள்'],
 open:['Explore meal plans','ආහාර සැලසුම් බලන්න','உணவுத் திட்டங்களைக் காண்க'],
 intro:['Browse Sri Lankan meal plans without uploading a report.','වාර්තාවක් උඩුගත නොකර ශ්‍රී ලාංකික ආහාර සැලසුම් බලන්න.','அறிக்கையைப் பதிவேற்றாமல் இலங்கை உணவுத் திட்டங்களைப் பாருங்கள்.'],
 back:['Dashboard','පාලක පුවරුව','முகப்பு'],
 empty:['No approved meal plans yet','තවම අනුමත ආහාර සැලසුම් නැහැ','இன்னும் அங்கீகரிக்கப்பட்ட உணவுத் திட்டங்கள் இல்லை'],
 waiting:['Loading plans…','සැලසුම් ලබා ගනිමින්…','திட்டங்கள் ஏற்றப்படுகின்றன…'],
 failed:['Could not load meal plans.','ආහාර සැලසුම් ලබාගත නොහැකි විය.','உணவுத் திட்டங்களை ஏற்ற முடியவில்லை.'],
 retry:['Try again','නැවත උත්සාහ කරන්න','மீண்டும் முயல்க'],
 demo:['Preview examples','උදාහරණ බලන්න','மாதிரிகளைக் காண்க'],
 hide:['Close examples','උදාහරණ වසන්න','மாதிரிகளை மூடுக'],
 note:['Layout demo only. These examples are not dietary advice and cannot be saved.','මේ උදාහරණ පිටුවේ සැකැස්ම පෙන්වීමට පමණයි. මේවා පෝෂණ උපදෙස් නොවේ. සුරැකිය නොහැක.','இவை வடிவமைப்புக்கான மாதிரிகள் மட்டும். உணவு ஆலோசனை அல்ல. இவற்றைச் சேமிக்க முடியாது.'],
 Breakfast:['Breakfast','උදෑසන ආහාරය','காலை உணவு'],
 Mid_Morning:['Mid-morning','පෙරවරු කෙටි ආහාරය','முற்பகல்'],
 Lunch:['Lunch','දහවල් ආහාරය','மதிய உணவு'],
 Evening_Snack:['Evening snack','සවස කෙටි ආහාරය','மாலைச் சிற்றுண்டி'],
 Dinner:['Dinner','රාත්‍රී ආහාරය','இரவு உணவு'],
 General_Tip:['General tip','සාමාන්‍ය උපදෙස්','பொதுக் குறிப்பு'],
 Recommended:['Recommended','නිර්දේශිත','பரிந்துரைக்கப்பட்டது'],
 Limit:['Limit','සීමා කරන්න','குறைக்கவும்'],
 Avoid:['Avoid','වළකින්න','தவிர்க்கவும்']
};
export function mealText(lang){
 const i=['en','si','ta'].indexOf(lang);
 return Object.fromEntries(Object.entries(labels).map(([k,v])=>[k,v[Math.max(0,i)]]));
}
const positive=x=>Number.isSafeInteger(x)&&x>0;
const text=x=>typeof x==='string'&&x.trim().length>0;
function valid(p){
 return positive(p?.plan_id)&&!p.demo&&text(p.title)&&text(p.summary)&&
 ['High_Blood_Sugar','High_Cholesterol','Both'].includes(p.condition_type)&&
 Array.isArray(p.items)&&p.items.length>0&&p.items.every(i=>positive(i?.item_id)&&
 ['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip'].includes(i.meal_slot)&&
 ['Recommended','Limit','Avoid'].includes(i.guidance_type)&&text(i.food_desc)&&
 (i.portion_note===null||text(i.portion_note)))&&new Set(p.items.map(i=>i.item_id)).size===p.items.length;
}
export async function loadMeals(lang,signal,request=fetch){
 if(!['en','si','ta'].includes(lang))throw Error('Language');
 const res=await request('/api/meal-plans?lang='+lang,{signal,credentials:'same-origin',
    cache:'no-store',headers:{'X-HealthBeat':'dashboard'}});
 if(!res.ok)throw Object.assign(Error('Request failed'),{status:res.status});
 const data=await res.json();
 if(data?.lang!==lang||!Array.isArray(data.plans)||!data.plans.every(valid)||
 new Set(data.plans.map(p=>p.plan_id)).size!==data.plans.length)throw Error('Unexpected catalogue');
 return data.plans;
}
