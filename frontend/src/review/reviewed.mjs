const words=[
 ['Reviewed explanations','No reviewed explanation is available for these readings.','Loading…','Could not load explanations.','Retry'],
 ['සමාලෝචනය කළ පැහැදිලි කිරීම්','මෙම අගයන් සඳහා සමාලෝචනය කළ පැහැදිලි කිරීමක් දැනට නැත.','පූරණය වෙමින්…','පැහැදිලි කිරීම් ලබාගත නොහැකි විය.','නැවත උත්සාහ කරන්න'],
 ['மதிப்பாய்வு செய்யப்பட்ட விளக்கங்கள்','இந்த அளவீடுகளுக்கு மதிப்பாய்வு செய்யப்பட்ட விளக்கங்கள் தற்போது கிடைக்கவில்லை.','ஏற்றுகிறது…','விளக்கங்களை ஏற்ற முடியவில்லை.','மீண்டும் முயலவும்']
];
export const labels=lang=>words[lang==='si'?1:lang==='ta'?2:0];
export function parse(report,lang,data){
 const codes=new Set(report.readings.map(r=>r.code));
 if(data?.id!==report.report_id||data.type!==report.report_type||data.lang!==lang||
    !Array.isArray(data.items)||!codes.size||data.items.length!==codes.size)throw Error();
 for(const i of data.items){
   if(!codes.delete(i.code)||(i.text!==null&&(typeof i.text!=='string'||!i.text.trim())))throw Error();
 }
 return data.items.filter(i=>i.text!==null);
}
