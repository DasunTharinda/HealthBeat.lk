// Synthetic UI fixtures. No account, nutrition advice, database IDs or clinical approval.
export const goals=['High_Blood_Sugar','High_Cholesterol','Both'];
const slots=['Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner'];
const examples=[
 ['String hoppers','ඉඳිආප්ප','இடியாப்பம்'],['Papaya','පැපොල්','பப்பாளி'],
 ['Rice and curry','බත් සහ ව්‍යංජන','சோறும் கறியும்'],['Tea','තේ','தேநீர்'],
 ['Pittu','පිට්ටු','பிட்டு'],['Hoppers','ආප්ප','ஆப்பம்'],['Banana','කෙසෙල්','வாழைப்பழம்'],
 ['Dhal curry','පරිප්පු ව්‍යංජනය','பருப்புக் கறி'],['Guava','පේර','கொய்யா'],
 ['Coconut roti','පොල් රොටී','தேங்காய் ரொட்டி'],['Milk rice','කිරිබත්','பாற்சோறு'],
 ['Mango','අඹ','மாம்பழம்'],['Jackfruit curry','කොස් ව්‍යංජනය','பலாக்காய்க் கறி'],
 ['Wood apple','දිවුල්','விளாம்பழம்'],['Vegetable soup','එළවළු සුප්','மரக்கறி சூப்']
];
export function demoMeals(lang='en',condition){
 const i=['en','si','ta'].indexOf(lang);
 if(i<0 || (condition!==undefined&&!goals.includes(condition)))throw new TypeError('Invalid filter');
 return goals.flatMap((goal,n)=>condition!==undefined&&condition!==goal?[]:[{
    demo:true,plan_id:'demo-'+(n+1),condition_type:goal,
    title:['Example','උදාහරණය','மாதிரி'][i]+' '+['A','B','C'][n],
    summary:['Food names for interface testing only.','අතුරුමුහුණත පරීක්ෂා කිරීමට පමණක් යොදාගත් ආහාර නම්.','இடைமுகச் சோதனைக்கான உணவுப் பெயர்கள் மட்டும்.'][i],
    items:slots.map((meal_slot,j)=>({meal_slot,item_id:'demo-'+(n*5+j+1),
      food_desc:examples[n*5+j][i],portion_note:null,guidance_type:null}))
 }]);
}
