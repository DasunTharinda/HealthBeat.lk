const copy={
  reports:['My reports','මගේ වාර්තා','எனது அறிக்கைகள்'],
  open:['Open reports','වාර්තා බලන්න','அறிக்கைகளைத் திறக்கவும்'],
  back:['Dashboard','පාලක පුවරුව','முகப்பு'],
  upload:['Upload report','වාර්තාව උඩුගත කරන්න','அறிக்கையைப் பதிவேற்றவும்'],
  pending:['Pending','තහවුරු කළ යුතුයි','நிலுவையில்'],
  verified:['Confirmed by you','ඔබ තහවුරු කළා','நீங்கள் உறுதி செய்தது'],
  view:['View results','ප්‍රතිඵල බලන්න','முடிவுகளைக் காண்க'],
  review:['Review report','වාර්තාව පරීක්ෂා කරන්න','அறிக்கையைச் சரிபார்க்கவும்'],
  empty:['No reports yet.','තවම වාර්තා නැත.','இன்னும் அறிக்கைகள் இல்லை.'],
  older:['Older','පැරණි වාර්තා','பழையவை'],
  newer:['Newer','අලුත් වාර්තා','புதியவை'],
  test:['Test','පරීක්ෂණය','சோதனை'],
  retry:['Try again','නැවත උත්සාහ කරන්න','மீண்டும் முயலவும்'],
  note:['Review uploads and see the readings you confirmed.','උඩුගත කළ වාර්තා පරීක්ෂා කර ඔබ තහවුරු කළ අගයන් බලන්න.','பதிவேற்றங்களைச் சரிபார்த்து நீங்கள் உறுதி செய்த மதிப்புகளைப் பார்க்கவும்.'],
  after:['After upload, check each reading against your original test file.','උඩුගත කළ පසු අගයන් මුල් පරීක්ෂණ ගොනුව සමඟ සසඳන්න.','பதிவேற்றிய பின் அசல் சோதனைக் கோப்புடன் ஒவ்வொரு மதிப்பையும் ஒப்பிடவும்.'],
  caution:['Synthetic data only. Units are shown as saved. No conversion or clinical assessment.','කෘත්‍රිම දත්ත පමණි. ඒකක සුරැකූ ආකාරයටම පෙන්වයි. ඒකක පරිවර්තනය හෝ වෛද්‍ය ඇගයීම සිදු නොවේ.','சோதனைத் தரவு மட்டும். அலகுகள் சேமித்தபடியே காட்டப்படும். அலகு மாற்றமோ மருத்துவ மதிப்பீடோ இல்லை.']
};
export const words=lang=>Object.fromEntries(Object.entries(copy).map(([key,a])=>[key,a[lang==='si'?1:lang==='ta'?2:0]]));
export function target(report){
  const id=report?.report_id;
  if(!Number.isInteger(id)||id<1||id>2147483647) return null;
  if(report.verification_status==='Pending')return {mode:'review',id};
  if(report.verification_status==='Verified')return {mode:'view',id};
  return null;
}
export async function readHistory(id,before,signal){
  const path=id?id+'/results':'history'+(before?'?before='+before:'');
  const res=await fetch('/api/reports/'+path,{cache:'no-store',credentials:'same-origin',
    headers:{'X-HealthBeat':'dashboard'},signal});
  if(!res.ok) throw Object.assign(Error(),{status:res.status});
  const data=await res.json();
  if(id ? data.report_id!==id||!Array.isArray(data.readings)||!data.readings.length :
    !Array.isArray(data.items)||data.items.some(r=>!target(r))) throw Error();
  return data;
}

export function warningText(lang,text,unitMessage){
  if(text.startsWith('Check highlighted units'))return unitMessage;
  if(lang==='en')return text;
  const si=lang==='si';
  const code=text.match(/\b(WBC|RBC|PLT|HGB|FBS)\b/)?.[0];
  if(text.startsWith('Possible report type mismatch'))return si?
    'වාර්තා වර්ගය නොගැළපිය හැක. මුල් වාර්තාව සහ තෝරාගත් වර්ගය පරීක්ෂා කරන්න.':
    'அறிக்கை வகை பொருந்தாமல் இருக்கலாம். அசலையும் தேர்ந்தெடுத்த வகையையும் சரிபார்க்கவும்.';
  if(code&&text.startsWith('Multiple '))return code+' · '+(si?'අගයන් කිහිපයක් ඇත. මුල් වාර්තාව බලන්න.':'பல மதிப்புகள் உள்ளன. அசலைச் சரிபார்க்கவும்.');
  if(code&&text.startsWith('Missing unit'))return code+' · '+(si?'ඒකකය සඳහන් වී නැත.':'அலகு காணப்படவில்லை.');
  if(code&&text.startsWith('Check the unit'))return code+' · '+(si?'ඒකකය පරීක්ෂා කරන්න. පේළිය මඟ හැර ඇත.':'அலகைச் சரிபார்க்கவும். வரி தவிர்க்கப்பட்டது.');
  const match=text.match(/^Skipped ambiguous line on page (\d+), line (\d+)/);
  if(match)return (si?'අපැහැදිලි පේළිය මඟ හැර ඇත. පිටුව / පේළිය ':'தெளிவற்ற வரி தவிர்க்கப்பட்டது. பக்கம் / வரி ')+match[1]+' / '+match[2];
  if(text.startsWith('Preview limited')||text.startsWith('Some uncertain rows'))return si?'සියලු පේළි පෙන්වා නැත. මුල් වාර්තාව බලන්න.':'எல்லா வரிகளும் காட்டப்படவில்லை. அசலைப் பார்க்கவும்.';
  return text;
}
