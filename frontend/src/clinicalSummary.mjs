export const copy={
 en:['Admin dashboard','Clinical review dashboard','Content overview','Report explanations','Meal plans','Draft','Validated','Refresh','Loading…','Unable to load the overview.','Read-only preview. Counts reflect database status.','Retry'],
 si:['පරිපාලක පුවරුව','සායනික සමාලෝචන පුවරුව','අන්තර්ගත සාරාංශය','වාර්තා පැහැදිලි කිරීම්','ආහාර සැලසුම්','කෙටුම්පත්','අනුමත කළ','යළි පූරණය කරන්න','පූරණය වෙමින්…','සාරාංශය ලබාගත නොහැක.','මෙහි දත්ත බැලිය හැක්කේ පමණි. ගණන් දත්ත ගබඩාවේ තත්ත්වය අනුව දැක්වේ.','නැවත උත්සාහ කරන්න'],
 ta:['நிர்வாகப் பலகை','மருத்துவ மதிப்பாய்வுப் பலகை','உள்ளடக்கச் சுருக்கம்','அறிக்கை விளக்கங்கள்','உணவுத் திட்டங்கள்','வரைவுகள்','அங்கீகரிக்கப்பட்டவை','புதுப்பிக்கவும்','ஏற்றப்படுகிறது…','சுருக்கத்தை ஏற்ற முடியவில்லை.','பார்வைக்கு மட்டும். எண்ணிக்கைகள் தரவுத்தள நிலையைக் காட்டுகின்றன.','மீண்டும் முயலவும்']
};
export async function readSummary(signal,request=fetch){
 const res=await request('/api/clinical/summary',{signal,cache:'no-store',credentials:'same-origin',headers:{'X-HealthBeat':'dashboard'}});
 if(res.status===401||res.status===403)return null;
 if(!res.ok)throw Error('Unavailable');
 const data=await res.json();
 if(!['admin','clinical_reviewer'].includes(data?.role)||
 !['explanationDraft','explanationValidated','mealDraft','mealValidated'].every(k=>
   Number.isSafeInteger(data.counts?.[k])&&data.counts[k]>=0))throw Error('Invalid summary');
 return data;
}
