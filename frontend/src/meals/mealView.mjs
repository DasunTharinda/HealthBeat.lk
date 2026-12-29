export const categories=['all','High_Blood_Sugar','High_Cholesterol','Both'];
export const slots=['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip'];
const copy={
 all:['All plans','සියලු සැලසුම්','அனைத்துத் திட்டங்களும்'],
 High_Blood_Sugar:['High blood sugar','අධික රුධිර සීනි','உயர் இரத்தச் சர்க்கரை'],
 High_Cholesterol:['High cholesterol','අධික කොලෙස්ටරෝල්','அதிக கொலஸ்ட்ரால்'],
 Both:['Both conditions','තත්ත්ව දෙකම','இரண்டும்'],
 filter:['Filter approved plans','අනුමත සැලසුම් තෝරන්න','அங்கீகரிக்கப்பட்ட திட்டங்களை வடிகட்டுக'],
 none:['No approved plans in this category','මෙම කාණ්ඩයට අනුමත සැලසුම් නැහැ','இந்தப் பிரிவில் அங்கீகரிக்கப்பட்ட திட்டங்கள் இல்லை'],
 details:['View details','විස්තර බලන්න','விவரங்களைக் காண்க'],
 less:['Hide details','විස්තර සඟවන්න','விவரங்களை மறைக்கவும்'],
 portion:['Portion','ප්‍රමාණය','அளவு'],
 sample:['Examples are independent of the health filters.','උදාහරණ සෞඛ්‍ය කාණ්ඩ අනුව වෙනස් නොවේ.','உதாரணங்கள் சுகாதார வடிகட்டிகளுக்கு உட்பட்டவை அல்ல.']
};
export function viewText(lang){
 const i=['en','si','ta'].indexOf(lang);
 return Object.fromEntries(Object.entries(copy).map(([key,v])=>[key,v[Math.max(0,i)]]));
}
// The authenticated list already includes full items. Keep category selection local.
export function filterPlans(plans,category){
 if(!categories.includes(category))throw Error('Unknown category');
 return plans.filter(p=>!p.demo && Number.isSafeInteger(p.plan_id) && p.plan_id>0 &&
    categories.slice(1).includes(p.condition_type) && (category==='all'||category===p.condition_type));
}
export function bySlot(items){
 return slots.map(slot=>[slot,items.filter(item=>item.meal_slot===slot)]).filter(([,rows])=>rows.length);
}
