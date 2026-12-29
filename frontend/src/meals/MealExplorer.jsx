import React,{useState,useEffect,useRef} from 'react';
import {mealText,loadMeals} from './explorer.mjs';
import {demoMeals} from './demoMeals.mjs';
import './explorer.css';

import {categories,viewText,filterPlans,bySlot} from './mealView.mjs';
import './mealView.css';

import {labels,savedIds,changeSaved} from './bookmarks.mjs';

function Cards({plans,t,action}){
 return <div className="hb-meal-grid">{plans.map(plan=>
   <article key={plan.plan_id}>
    {!plan.demo && <span className="hb-goal">{t[plan.condition_type]}</span>}
    <h3>{plan.title}</h3>
    {!plan.demo && <p>{plan.summary}</p>}
    <details className="hb-plan-details">
     <summary>
      <span>{t.details}</span><span>{t.less}</span>
      <span className="hb-plan-name"> · {plan.title}</span>
     </summary>
     <dl>{bySlot(plan.items).map(([slot,items])=>
       <div key={slot}>
        <dt>{t[slot]}</dt>
        {items.map(item=><dd key={item.item_id}>
         {item.food_desc}
         {!plan.demo && <>
          <small className="hb-guidance" data-guide={item.guidance_type}>{t[item.guidance_type]}</small>
          {item.portion_note && <small>{t.portion} · {item.portion_note}</small>}
         </>}
        </dd>)}
       </div>
     )}</dl>
    </details>
    {!plan.demo && action?.(plan)}
   </article>)}</div>;
}

export default function MealExplorer({lang,onBack,onExpired,logoutBusy}){
 const t={...mealText(lang),...viewText(lang)};
 const [category,choose]=useState('all');
 const [attempt,retry]=useState(0);
 const [result,setResult]=useState(null);
 const [demo,toggle]=useState(false);
 const [only,setOnly]=useState(false);
 const [notice,message]=useState(null);
 const [busy,setBusy]=useState(false);
 const pending=useRef(null);
 const b=labels[lang]??labels.en;
 useEffect(()=>()=>{pending.current?.abort();pending.current=null;},[]);
 const expired=useRef(onExpired);
 useEffect(()=>{expired.current=onExpired;},[onExpired]);
 useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const timer=setTimeout(()=>controller.abort(),12000);
    Promise.all([loadMeals(lang,controller.signal),savedIds(controller.signal)]).then(([plans,ids])=>{
        if(active)setResult({lang,plans,ids});
    }).catch(error=>{
        if(!active)return;
        if(error.status===401)expired.current();
        else setResult({lang,error:true});
    }).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
 },[lang,attempt]);
 const current=result?.lang===lang?result:null;
 const saved=(current?.plans??[]).filter(p=>current.ids.has(p.plan_id));
 const visible=filterPlans(only?saved:(current?.plans??[]),category);
 async function update(plan,save){
    if(pending.current||logoutBusy)return;
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);
    message(9);
    const timer=setTimeout(()=>controller.abort(),12000);
    try{
       await changeSaved(plan,save,controller.signal);
       if(pending.current===controller)message(save?5:6);
    }catch(error){
       if(pending.current!==controller)return;
       if(error.status===401){expired.current();return;}
       message(error.status===404?8:7);
    }finally{
       clearTimeout(timer);
       if(pending.current===controller){
          pending.current=null;
          setBusy(false);
          setResult(null);
          retry(n=>n+1);
       }
    }
 }
 function action(plan){
    const isSaved=current.ids.has(plan.plan_id);
    const label=b[isSaved?2:1];
    return <button className="secondary" type="button" disabled={busy||logoutBusy}
      aria-label={label+' · '+plan.title} onClick={()=>update(plan,!isSaved)}>{label}</button>;
 }
 return <section className="hb-meals" lang={lang}>
    <button className="secondary" type="button" onClick={onBack} disabled={logoutBusy}>← {t.back}</button>
    <h1>{t.title}</h1><p>{t.intro}</p>
    <div className="hb-meal-filters">
     <button type="button" aria-pressed={only} disabled={busy||logoutBusy||!current?.plans}
       onClick={()=>{setOnly(v=>!v);choose('all');message(null);toggle(false);}}>
       {b[0]}{current?.plans?' ('+saved.length+')':''}
     </button>
    </div>
    <p role="status">{notice!==null?b[notice]:''}</p>
    <strong id="meal-filter-title">{t.filter}</strong>
    <div className="hb-meal-filters" role="group" aria-labelledby="meal-filter-title">
     {categories.map(key=><button key={key} type="button" aria-pressed={category===key}
        disabled={logoutBusy} onClick={()=>choose(key)}>{t[key]}</button>)}
    </div>
    {!current?<p role="status">{t.waiting}</p>:current.error?
     <div role="alert"><p>{t.failed}</p><button className="primary" disabled={logoutBusy} type="button"
       onClick={()=>{setResult(null);retry(x=>x+1);}}>{t.retry}</button></div>:
     <>
      {visible.length?<Cards key={category} plans={visible} t={t} action={action}/>:
        <div className="hb-meal-empty" role="status">
         <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 24h38c-2 10-9 15-19 15S7 34 5 24ZM16 40h16M24 23C24 12 32 6 42 7c-1 10-7 15-18 16Zm0 0L35 13M23 22C14 22 9 17 8 10c8 0 13 3 15 12Z"/>
         </svg><h2>{only?b[category==='all'?3:4]:category==='all'?t.empty:t.none}</h2>
        </div>}
      {!only && <div className="hb-meal-demo">
       <button type="button" className="secondary" aria-expanded={demo} aria-controls="meal-examples"
         disabled={logoutBusy} onClick={()=>toggle(v=>!v)}>{demo?t.hide:t.demo}</button>
       <div hidden={!demo} id="meal-examples">
        <p>{t.note} {t.sample}</p>{demo&&<Cards plans={demoMeals(lang)} t={t}/>}
       </div>
      </div>}
     </>}
 </section>;
}
