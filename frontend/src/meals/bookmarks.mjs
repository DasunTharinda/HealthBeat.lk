export const labels={
 en:['Saved plans','Save plan','Remove from saved','No saved plans yet','No saved plans in this category','Plan saved','Removed from saved','Could not confirm the change. Check your saved plans.','Plan no longer available','Updating…'],
 si:['සුරැකි සැලසුම්','සුරකින්න','සුරැකි ලැයිස්තුවෙන් ඉවත් කරන්න','තවම සැලසුම් සුරැකී නැත','මෙම කාණ්ඩයේ සුරැකි සැලසුම් නැත','සැලැස්ම සුරැකිණි','සුරැකි ලැයිස්තුවෙන් ඉවත් කළා','වෙනස තහවුරු කළ නොහැක. සුරැකි ලැයිස්තුව බලන්න.','මෙම සැලැස්ම දැන් ලබාගත නොහැක','යාවත්කාලීන වෙමින්…'],
 ta:['சேமித்த திட்டங்கள்','சேமிக்கவும்','சேமிப்பிலிருந்து நீக்கவும்','இன்னும் திட்டங்கள் சேமிக்கப்படவில்லை','இந்தப் பிரிவில் சேமித்த திட்டங்கள் இல்லை','திட்டம் சேமிக்கப்பட்டது','சேமிப்பிலிருந்து நீக்கப்பட்டது','மாற்றத்தை உறுதிப்படுத்த முடியவில்லை. சேமித்த திட்டங்களைச் சரிபார்க்கவும்.','திட்டம் இப்போது கிடைக்கவில்லை','புதுப்பிக்கப்படுகிறது…']
};
const valid=n=>Number.isInteger(n)&&n>0&&n<=2147483647;
async function send(path,method,signal,request){
 const response=await request('/api/saved-meal-plans'+path,{method,signal,credentials:'same-origin',cache:'no-store',headers:{'X-HealthBeat':'dashboard'}});
 if(!response.ok)throw Object.assign(Error('Saved plans unavailable'),{status:response.status});
 return response.json();
}
export async function savedIds(signal,request=fetch){
 const {ids}=await send('','GET',signal,request);
 if(!Array.isArray(ids)||!ids.every(valid)||new Set(ids).size!==ids.length)throw Error('Invalid saved list');
 return new Set(ids);
}
export async function changeSaved(plan,save,signal,request=fetch){
 if(plan?.demo||!valid(plan?.plan_id)||typeof save!=='boolean')throw Error('Invalid plan');
 const result=await send('/'+plan.plan_id,save?'PUT':'DELETE',signal,request);
 if(result.plan_id!==plan.plan_id||result.saved!==save)throw Error('Invalid confirmation');
}
