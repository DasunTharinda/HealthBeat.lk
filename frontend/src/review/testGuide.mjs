// Educational draft for synthetic reports. No interpretation of values.
// https://medlineplus.gov/lab-tests/complete-blood-count-cbc/
// https://medlineplus.gov/lab-tests/blood-glucose-test/
const terms = {
 WBC:[
  ['White blood cell count','Counts white blood cells in a sample of blood. These cells help fight infections.'],
  ['සුදු රුධිරාණු ගණන','රුධිර සාම්පලයේ ඇති සුදු රුධිරාණු ගණන මනියි. මේ සෛල ආසාදනවලට එරෙහිව සටන් කිරීමට උපකාරී වේ.'],
  ['வெள்ளை இரத்த அணுக்களின் எண்ணிக்கை','இரத்த மாதிரியில் உள்ள வெள்ளை இரத்த அணுக்களை எண்ணுகிறது. இவை தொற்றுகளை எதிர்த்துப் போராட உதவுகின்றன.']],
 RBC:[
  ['Red blood cell count','Counts red blood cells in a sample of blood. They carry oxygen around the body.'],
  ['රතු රුධිරාණු ගණන','රුධිර සාම්පලයේ ඇති රතු රුධිරාණු ගණන මනියි. මේ සෛල ශරීරය පුරා ඔක්සිජන් ගෙන යයි.'],
  ['சிவப்பு இரத்த அணுக்களின் எண்ணிக்கை','இரத்த மாதிரியில் உள்ள சிவப்பு இரத்த அணுக்களை எண்ணுகிறது. இவை உடல் முழுவதும் ஆக்சிஜனைக் கொண்டு செல்கின்றன.']],
 HGB:[
  ['Haemoglobin','Measures the concentration of haemoglobin in blood. This protein in red blood cells carries oxygen.'],
  ['හිමොග්ලොබින්','රුධිරයේ හිමොග්ලොබින් සාන්ද්‍රණය මනියි. රතු රුධිරාණුවල ඇති මෙම ප්‍රෝටීනය ඔක්සිජන් ගෙන යයි.'],
  ['ஹீமோகுளோபின்','இரத்தத்தில் ஹீமோகுளோபினின் செறிவை அளவிடுகிறது. சிவப்பு இரத்த அணுக்களில் உள்ள இந்தப் புரதம் ஆக்சிஜனைக் கொண்டு செல்கிறது.']],
 PLT:[
  ['Platelet count','Counts platelets in a sample of blood. Platelets help form clots to stop bleeding.'],
  ['රුධිර පට්ටිකා ගණන','රුධිර සාම්පලයේ ඇති රුධිර පට්ටිකා ගණන මනියි. රුධිරය කැටි ගැසීමට උදව් වන මේ පට්ටිකා ලේ ගැලීම නතර කිරීමට දායක වේ.'],
  ['இரத்தத் தட்டுகளின் எண்ணிக்கை','இரத்த மாதிரியில் உள்ள இரத்தத் தட்டுகளை எண்ணுகிறது. இரத்தம் உறைய உதவுவதன் மூலம் இவை இரத்தப்போக்கை நிறுத்த உதவுகின்றன.']],
 FBS:[
  ['Fasting blood sugar','Measures the level of glucose in blood after fasting. Glucose is a sugar the body uses for energy.'],
  ['නිරාහාර රුධිර සීනි','නිරාහාරව සිටීමෙන් පසු රුධිරයේ ග්ලූකෝස් මට්ටම මනියි. ග්ලූකෝස් යනු ශරීරය ශක්තිය ලබාගැනීමට භාවිත කරන සීනි වර්ගයකි.'],
  ['வெறும் வயிற்றில் இரத்தச் சர்க்கரை','உண்ணாமல் இருந்த பிறகு இரத்தத்தில் உள்ள குளுக்கோஸ் அளவை அளவிடுகிறது. உடலுக்கு ஆற்றல் தரும் சர்க்கரை வகைகளில் குளுக்கோஸும் ஒன்று.']]
};
export function guideFor(type,codes,lang){
 const index=lang==='si'?1:lang==='ta'?2:0;
 const allowed=type==='FBC'?['WBC','RBC','HGB','PLT']:type==='FBS'?['FBS']:[];
 const items=[...new Set(codes)].filter(c=>allowed.includes(c)).map(code=>{
   const [name,description]=terms[code][index];
   return {code,name,description};
 });
 return {items,language:['en','si','ta'][index],
 title:['What these tests measure','මේ පරීක්ෂණවලින් මනින්නේ මොනවාද?','இந்தப் பரிசோதனைகள் எதை அளவிடுகின்றன?'][index],
 note:['Educational draft. These descriptions do not assess your results.','අධ්‍යාපනික කෙටුම්පතකි. මෙහි ඔබේ ප්‍රතිඵල ඇගයීමක් සිදු නොවේ.','கல்விக்கான வரைவு. இந்த விளக்கங்கள் உங்கள் முடிவுகளை மதிப்பிடுவதில்லை.'][index]};
}
