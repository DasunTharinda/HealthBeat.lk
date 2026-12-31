export const labels={
 en:['Manage explanations','Close editor','Parameter','Level','Low','Normal','High','Save draft','Update draft','Cancel','Edit','Draft','Validated','No explanations yet.','Draft saved.','Please check all three languages.','Record changed, locked or already exists. Reload before editing.','Request failed. Reload to check the saved state.','Reload','Loading…','No lab parameters available.','Discard unsaved changes?','Drafts stay private to staff. Use no patient details.','View','Saving…'],
 si:['පැහැදිලි කිරීම් කළමනාකරණය','වසන්න','පරීක්ෂණය','මට්ටම','අඩු','සාමාන්‍ය','ඉහළ','කෙටුම්පත සුරකින්න','යාවත්කාලීන කරන්න','අවලංගු කරන්න','සංස්කරණය','කෙටුම්පත','අනුමත කළ','තවම පැහැදිලි කිරීම් නැත.','කෙටුම්පත සුරැකිණි.','භාෂා තුනම පරීක්ෂා කරන්න.','දැනටමත් වාර්තාවක් ඇත හෝ එය වෙනස් කර ඇත. නැවත පූරණය කරන්න.','ඉල්ලීම අසාර්ථකයි. නැවත පූරණය කර බලන්න.','නැවත පූරණය','පූරණය වෙමින්…','පරීක්ෂණ නොමැත.','සුරැකූ නැති වෙනස්කම් ඉවත් කරන්නද?','කෙටුම්පත් කාර්ය මණ්ඩලයට පමණි. රෝගී තොරතුරු ඇතුළත් නොකරන්න.','බලන්න','සුරකිමින්…'],
 ta:['விளக்கங்களை நிர்வகிக்கவும்','மூடவும்','பரிசோதனை','நிலை','குறைவு','சாதாரணம்','அதிகம்','வரைவைச் சேமிக்கவும்','வரைவைப் புதுப்பிக்கவும்','ரத்து செய்','திருத்து','வரைவு','அங்கீகரிக்கப்பட்டது','இன்னும் விளக்கங்கள் இல்லை.','வரைவு சேமிக்கப்பட்டது.','மூன்று மொழிகளையும் சரிபார்க்கவும்.','பதிவு உள்ளது அல்லது மாறியுள்ளது. மீண்டும் ஏற்றவும்.','கோரிக்கை தோல்வியடைந்தது. மீண்டும் ஏற்றிச் சரிபார்க்கவும்.','மீண்டும் ஏற்றவும்','ஏற்றப்படுகிறது…','பரிசோதனைகள் இல்லை.','சேமிக்காத மாற்றங்களை நீக்கவா?','வரைவுகள் பணியாளர்களுக்கு மட்டும். நோயாளி விவரங்களைச் சேர்க்க வேண்டாம்.','காண்க','சேமிக்கப்படுகிறது…']
};
export const levels=['Low','Normal','High'];
export async function explanations(signal,form=null,request=fetch){
 const headers={'X-HealthBeat':'dashboard'};
 const options={headers,signal,cache:'no-store',credentials:'same-origin',method:'GET'};
 let url='/api/clinical/explanations';
 if(form){
   const {id,param_id,status_level,en,si,ta,version}=form;
   if(id)url+='/'+id;
   options.method=id?'PUT':'POST';
   headers['Content-Type']='application/json';
   options.body=JSON.stringify(id?{version,en,si,ta}:{param_id,status_level,en,si,ta});
 }
 const res=await request(url,options);
 if(!res.ok)throw Object.assign(Error('Request failed'),{status:res.status});
 const data=await res.json();
 if(form?!Number.isSafeInteger(data.id):!Array.isArray(data.records)||!Array.isArray(data.parameters))throw Error('Bad response');
 return data;
}
