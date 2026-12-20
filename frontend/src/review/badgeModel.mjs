const labels={
  MISSING_RANGE:['Range missing','පරාසයක් නැත','வரம்பு இல்லை'],
  UNIT_MISMATCH:['Unit mismatch','ඒකක නොගැළපේ','அலகு பொருந்தவில்லை'],
  NO_APPLICABLE_RANGE:['No matching range','අදාළ පරාසයක් නැත','பொருந்தும் வரம்பு இல்லை'],
  UNREVIEWED_RANGE:['Awaiting review','සමාලෝචනයට ඇත','மதிப்பாய்வு நிலுவையில்'],
  INVALID_RANGE:['Invalid range','වලංගු නොවන පරාසය','தவறான வரம்பு'],
  INVALID_VALUE:['Check value','අගය පරීක්ෂා කරන්න','மதிப்பைச் சரிபார்க்கவும்'],
  Low:['Low','අඩු','குறைவு'],Normal:['Normal','සාමාන්‍ය','இயல்பு'],High:['High','ඉහළ','அதிகம்'],
  demo:['How the colours work · Demo','පාටවල තේරුම · උදාහරණය','நிறங்களின் பொருள் · எடுத்துக்காட்டு'],
  note:['These invented values are separate from your report.','මේ කල්පිත අගයන් ඔබේ වාර්තාවට අදාළ නැත.','இந்தக் கற்பனை மதிப்புகள் உங்கள் அறிக்கையுடன் தொடர்புடையவை அல்ல.'],
  range:['Example interval','උදාහරණ පරාසය','எடுத்துக்காட்டு வரம்பு'],
  left:['Below the interval','පරාසයට අඩුයි','வரம்புக்குக் கீழே'],
  middle:['Within the interval','පරාසය තුළ','வரம்பிற்குள்'],
  right:['Above the interval','පරාසයට වැඩියි','வரம்புக்கு மேலே']
};
export const badgeText=lang=>Object.fromEntries(Object.entries(labels).map(([k,v])=>[k,v[lang==='si'?1:lang==='ta'?2:0]]));
export function statusRows(groups){
 return groups.flatMap(([reason,codes])=>{
   if(!Object.hasOwn(labels,reason)||!reason.includes('_'))throw Error('Unexpected reason');
   return codes.map(code=>({reason,code}));
 });
}
// Fixed examples only. Never accept a saved result as a demo input.
export const examples=[
 {value:5,level:'Low',desc:'left'},
 {value:15,level:'Normal',desc:'middle'},
 {value:25,level:'High',desc:'right'}
];
