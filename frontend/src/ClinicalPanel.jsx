import ReviewQueue from './ReviewQueue.jsx';
import MealDraftEditor from './MealDraftEditor.jsx';
import ExplanationEditor from './ExplanationEditor.jsx';
import React,{useEffect,useState,useRef} from 'react';
import {checkWorkspace} from './clinicalAccess.mjs';
import {copy,readSummary} from './clinicalSummary.mjs';
import './clinicalPanel.css';

export default function ClinicalPanel({lang,logoutBusy}){
 const meals=useRef(null);
 const memory=useRef(null);
 const t=copy[lang]??copy.en;
 const [view,setView]=useState(null);
 const [attempt,retry]=useState(0);
 useEffect(()=>{
   let controller,revision=0;
   async function refresh(){
     const current=++revision;
     controller?.abort();
     setView(null);
     if(document.hidden||logoutBusy)return;
     controller=new AbortController();
     const c=controller;
     const timer=setTimeout(()=>c.abort(),10000);
     let role;
     try{
       const access=await checkWorkspace(c.signal);
       if(current!==revision)return;
       if(access.status!==200){memory.current=meals.current=null;return;}
       role=access.role;
       setView({role,loading:true});
       const result=await readSummary(c.signal);
       if(current===revision)setView(result);
     }catch{
       if(current===revision)setView(role?{role,failed:true}:null);
     }finally{clearTimeout(timer);}
   }
   refresh();
   document.addEventListener('visibilitychange',refresh);
   return ()=>{revision++;controller?.abort();document.removeEventListener('visibilitychange',refresh);};
 },[attempt,logoutBusy]);
 if(!view||logoutBusy)return null;
 const c=view.counts;
 return <section className="hb-clinical" lang={lang} aria-labelledby="staff-title">
   <header><div><small>{t[2]}</small><h2 id="staff-title">{t[view.role==='admin'?0:1]}</h2></div>
    <button type="button" className="secondary" disabled={view.loading} onClick={()=>retry(n=>n+1)}>{view.failed?t[11]:t[7]}</button>
   </header>
   {view.loading?<p role="status">{t[8]}</p>:view.failed?<p role="alert">{t[9]}</p>:
     <><div className="hb-clinical-grid">{['explanation','meal'].map((key,i)=>
      <article key={key}><h3>{t[3+i]}</h3><dl>
       <div><dt>{t[5]}</dt><dd>{c[key+'Draft']}</dd></div>
       <div><dt>{t[6]}</dt><dd>{c[key+'Validated']}</dd></div>
      </dl></article>)}</div>
     <ReviewQueue lang={lang} onDenied={()=>{memory.current=meals.current=null;setView(null);}} onApproved={()=>retry(n=>n+1)}/>
     <ExplanationEditor lang={lang} memory={memory} onDenied={()=>{memory.current=meals.current=null;setView(null);}}
       onCreate={()=>setView(v=>v?.counts?{...v,counts:{...v.counts,explanationDraft:v.counts.explanationDraft+1}}:v)}/>
     <MealDraftEditor lang={lang} memory={meals} onDenied={()=>{memory.current=meals.current=null;setView(null);}}
       onCreate={()=>setView(v=>v?.counts?{...v,counts:{...v.counts,mealDraft:v.counts.mealDraft+1}}:v)}/></>}
 </section>;
}
