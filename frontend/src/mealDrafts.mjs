export const categories=['High_Blood_Sugar','High_Cholesterol','Both'];
export const slots=['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip'];
export const guidance=['Recommended','Limit','Avoid'];
export const words={
 en:['Manage meal plans','Category','Title','Summary','Meal item','Meal slot','Guidance','Description','Portion note','Add item','Remove item','No meal drafts yet.','Enter all three translations. Leave all portion notes blank or fill in all three.','High blood sugar','High cholesterol','Both conditions','Breakfast','Mid-morning','Lunch','Evening snack','Dinner','General tip','Recommended','Limit','Avoid','Remove this item from the form?'],
 si:['ආහාර සැලසුම් කළමනාකරණය','කාණ්ඩය','මාතෘකාව','සාරාංශය','ආහාර අයිතමය','ආහාර වේල','උපදෙස්','විස්තරය','ප්‍රමාණය පිළිබඳ සටහන','අයිතමයක් එක් කරන්න','අයිතමය ඉවත් කරන්න','ආහාර සැලසුම් කෙටුම්පත් නැත.','භාෂා තුනෙන්ම ලියන්න. ප්‍රමාණ සටහන් තුනම පුරවන්න හෝ තුනම හිස්ව තබන්න.','අධික රුධිර සීනි','අධික කොලෙස්ටරෝල්','තත්ත්ව දෙකම','උදෑසන ආහාරය','පෙරවරු කෙටි ආහාරය','දිවා ආහාරය','සවස කෙටි ආහාරය','රාත්‍රී ආහාරය','පොදු උපදෙස','නිර්දේශිතයි','සීමා කරන්න','වළකින්න','මෙම අයිතමය පෝරමයෙන් ඉවත් කරන්නද?'],
 ta:['உணவுத் திட்டங்களை நிர்வகிக்கவும்','வகை','தலைப்பு','சுருக்கம்','உணவுப் பொருள்','உணவு நேரம்','வழிகாட்டல்','விவரம்','அளவு பற்றிய குறிப்பு','பொருளைச் சேர்க்கவும்','பொருளை நீக்கவும்','உணவுத் திட்ட வரைவுகள் இல்லை.','மூன்று மொழிகளிலும் எழுதவும். அளவுக் குறிப்புகள் மூன்றையும் நிரப்பவும் அல்லது மூன்றையும் காலியாக விடவும்.','உயர் இரத்தச் சர்க்கரை','அதிக கொலஸ்ட்ரால்','இரண்டும்','காலை உணவு','முற்பகல்','மதிய உணவு','மாலைச் சிற்றுண்டி','இரவு உணவு','பொதுக் குறிப்பு','பரிந்துரைக்கப்படுகிறது','குறைக்கவும்','தவிர்க்கவும்','இந்தப் பொருளைப் படிவத்திலிருந்து நீக்கவா?']
};
const langs=['en','si','ta'];
const count=(obj,key)=>langs.filter(l=>obj[key+'_'+l]?.trim()).length;
export const emptyItem=()=>({item_id:null,meal_slot:'',guidance_type:'',
 food_desc_en:'',food_desc_si:'',food_desc_ta:'',portion_note_en:'',portion_note_si:'',portion_note_ta:''});
export function complete(f){
 return categories.includes(f.condition_type)&&count(f,'title')===3&&count(f,'summary')===3&&
 f.items.length>=1&&f.items.length<=20&&f.items.every(i=>slots.includes(i.meal_slot)&&
 guidance.includes(i.guidance_type)&&count(i,'food_desc')===3&&[0,3].includes(count(i,'portion_note')));
}
export const sizeWarning={
 en:'This draft exceeds 16 KB. Shorten the text or remove items.',
 si:'කෙටුම්පත 16 KB ඉක්මවයි. විස්තර කෙටි කරන්න හෝ අයිතම ඉවත් කරන්න.',
 ta:'வரைவு 16 KB ஐ மீறுகிறது. உரையைச் சுருக்கவும் அல்லது பொருட்களை நீக்கவும்.'
};
export function tooLarge({plan_id,...body}){
 return new TextEncoder().encode(JSON.stringify(body)).length>16384;
}
export async function meals(signal,form=null,request=fetch){
 const headers={'X-HealthBeat':'dashboard'};
 const options={headers,signal,cache:'no-store',credentials:'same-origin',method:'GET'};
 let url='/api/clinical/meal-drafts';
 if(form){
   const {plan_id,...body}=form;
   if(plan_id)url+='/'+plan_id;
   options.method=plan_id?'PUT':'POST';
   headers['Content-Type']='application/json';
   options.body=JSON.stringify(body);
 }
 const res=await request(url,options);
 if(!res.ok)throw Object.assign(Error('Request failed'),{status:res.status});
 const data=await res.json();
 if(form?!Number.isSafeInteger(data.id):!Array.isArray(data.records))throw Error('Bad response');
 return data;
}
