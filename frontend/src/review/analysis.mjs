const messages={
 title:['Reference ranges','යොමු පරාස','குறிப்பு வரம்புகள்'],
 waiting:['Checking ranges…','පරාස පරීක්ෂා කරමින්…','வரம்புகள் சரிபார்க்கப்படுகின்றன…'],
 failed:['Could not check reference ranges.','යොමු පරාස පරීක්ෂා කළ නොහැකි විය.','குறிப்பு வரம்புகளைச் சரிபார்க்க முடியவில்லை.'],
 MISSING_RANGE:['No reference range is available.','යොමු පරාසයක් ලබා දී නැත.','குறிப்பு வரம்பு கிடைக்கவில்லை.'],
 UNIT_MISMATCH:['The saved unit differs from the reference unit. No conversion was made.','සුරැකූ ඒකකය යොමු ඒකකයට නොගැළපේ. ඒකක පරිවර්තනය කර නැත.','சேமித்த அலகு குறிப்பு அலகுடன் பொருந்தவில்லை. அலகு மாற்றப்படவில்லை.'],
 NO_APPLICABLE_RANGE:['No applicable range for this profile.','මෙම පැතිකඩට අදාළ පරාසයක් නැත.','இந்தச் சுயவிவரத்திற்குப் பொருந்தும் வரம்பு இல்லை.'],
 UNREVIEWED_RANGE:['The range is awaiting review.','පරාසය තවම සමාලෝචනය කර නැත.','வரம்பு இன்னும் மதிப்பாய்வு செய்யப்படவில்லை.'],
 INVALID_RANGE:['The reference range is invalid.','යොමු පරාසය වලංගු නැත.','குறிப்பு வரம்பு செல்லுபடியாகவில்லை.'],
 INVALID_VALUE:['Check the saved reading against the original report.','සුරැකූ අගය මුල් වාර්තාව සමඟ සසඳන්න.','சேமித்த மதிப்பை அசல் அறிக்கையுடன் ஒப்பிடவும்.']
};
export const analysisText=lang=>Object.fromEntries(Object.entries(messages).map(
 ([key,values])=>[key,values[lang==='si'?1:lang==='ta'?2:0]]));
const reasons=new Set(Object.keys(messages).filter(k=>k===k.toUpperCase()));
export function groupReasons(report,data){
 const codes=report.report_type==='FBS'?['FBS']:report.report_type==='FBC'?['WBC','RBC','HGB','PLT']:[];
 if(!codes.length||data?.report_id!==report.report_id||data.report_type!==report.report_type||
    data.syntheticOnly!==true||data.clinicalRangesEnabled!==false||
    !Array.isArray(data.readings)||data.readings.length!==codes.length||
    report.readings.length!==codes.length)throw Error();
 const groups=new Map();
 const remaining=new Set(codes);
 for(const r of report.readings){
    const item=data.readings.find(x=>x.code===r.code);
    if(!remaining.delete(r.code)||!item||item.value!==r.value||item.unit!==r.unit||
       item.interval!==null||item.status_level!==null||!reasons.has(item.reason))throw Error();
    if(!groups.has(item.reason))groups.set(item.reason,[]);
    groups.get(item.reason).push(r.code);
 }
 return [...groups];
}
export async function loadAnalysis(report,signal){
 const id=report.report_id;
 if(!Number.isInteger(id)||id<1||id>2147483647)throw Error();
 const res=await fetch('/api/reports/'+id+'/analysis',{signal,credentials:'same-origin',
    cache:'no-store',headers:{'X-HealthBeat':'dashboard'}});
 if(!res.ok)throw Object.assign(Error(),{status:res.status});
 return groupReasons(report,await res.json());
}
