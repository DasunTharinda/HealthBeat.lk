export const messages={
 en:['Review queue','Close review queue','No drafts awaiting review.','Test content · Approval blocked','Incomplete content · Check translations and all five meal slots where applicable.','View only · Reviewer authorization required','I reviewed all three translations and the full content for patient use.','Validate for patient use','Make this revision available to patients?','Draft changed or unavailable. Refresh and review again.','Request failed. Refresh to check the current status.','Saved drafts only. Refresh after editing.'],
 si:['සමාලෝචන ලැයිස්තුව','ලැයිස්තුව වසන්න','සමාලෝචනයට කෙටුම්පත් නැත.','පරීක්ෂණ දත්ත · අනුමත කළ නොහැක','අන්තර්ගතය අසම්පූර්ණයි. පරිවර්තන සහ අදාළ නම් ආහාර වේල් පහම පරීක්ෂා කරන්න.','බැලීමට පමණි · සමාලෝචක අවසරය අවශ්‍යයි','රෝගීන් සඳහා සම්පූර්ණ අන්තර්ගතය සහ භාෂා තුනම පරීක්ෂා කළෙමි.','රෝගීන් සඳහා අනුමත කරන්න','මෙම සංස්කරණය රෝගීන්ට ලබා දෙන්නද?','කෙටුම්පත වෙනස් වී හෝ ලබා ගත නොහැක. යළි පූරණය කර සමාලෝචනය කරන්න.','ඉල්ලීම අසාර්ථකයි. තත්ත්වය යළි පරීක්ෂා කරන්න.','සුරැකි කෙටුම්පත් පමණි. සංස්කරණයෙන් පසු යළි පූරණය කරන්න.'],
 ta:['மதிப்பாய்வுப் பட்டியல்','பட்டியலை மூடவும்','மதிப்பாய்விற்கு வரைவுகள் இல்லை.','சோதனைத் தரவு · அங்கீகரிக்க முடியாது','உள்ளடக்கம் முழுமையில்லை. மொழிபெயர்ப்புகளையும் பொருந்தினால் ஐந்து உணவு நேரங்களையும் சரிபார்க்கவும்.','பார்வைக்கு மட்டும் · மதிப்பாய்வாளர் அனுமதி தேவை','நோயாளிகளுக்கான முழு உள்ளடக்கத்தையும் மூன்று மொழிபெயர்ப்புகளையும் சரிபார்த்தேன்.','நோயாளிகளுக்காக அங்கீகரிக்கவும்','இந்தப் பதிப்பை நோயாளிகளுக்குக் காட்டவா?','வரைவு மாறியுள்ளது அல்லது கிடைக்கவில்லை. புதுப்பித்து மீண்டும் பார்க்கவும்.','கோரிக்கை தோல்வியடைந்தது. நிலையை மீண்டும் சரிபார்க்கவும்.','சேமித்த வரைவுகள் மட்டும். திருத்திய பிறகு புதுப்பிக்கவும்.']
};
export async function review(signal,row=null,request=fetch){
 const headers={'X-HealthBeat':'dashboard'};
 const opts={signal,credentials:'same-origin',cache:'no-store',headers,method:'GET'};
 if(row){
   headers['Content-Type']='application/json';
   opts.method='POST';
   const {kind,id,version}=row;
   opts.body=JSON.stringify({kind,id,version,confirm:true});
 }
 const res=await request('/api/clinical/review',opts);
 if(!res.ok)throw Object.assign(Error('Review unavailable'),{status:res.status});
 const result=await res.json();
 if(row){
   if(result.status!=='Validated'||result.id!==row.id||result.kind!==row.kind)throw Error();
 }else if(!Array.isArray(result.records)||result.records.some(r=>
    !['meal','explanation'].includes(r?.kind)||!Number.isSafeInteger(r.id)||!r.content||
    (r.kind==='meal'&&!Array.isArray(r.content.items))||!['sample','incomplete','locked','ready'].includes(r.reason)||
    !/^[a-f0-9]{64}$/.test(r.version)))throw Error();
 return result;
}
