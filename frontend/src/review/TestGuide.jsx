import React,{useEffect,useState} from 'react';
import {labels,parse} from './reviewed.mjs';
import './testGuide.css';

function Reviewed({report,lang}){
 const [items,setItems]=useState(null);
 const [attempt,retry]=useState(0);
 const [title,empty,loading,error,again]=labels(lang);
 useEffect(()=>{
   const controller=new AbortController();
   const {signal}=controller;
   setItems(null);
   async function load(){
     const id=report.report_id;
     if(!Number.isSafeInteger(id)||id<1)throw Error();
     const response=await fetch('/api/reports/'+id+'/explanations',{signal,credentials:'same-origin',
       cache:'no-store',headers:{'X-HealthBeat':'dashboard','X-HealthBeat-Language':lang}});
     if(!response.ok)throw Error();
     const result=parse(report,lang,await response.json());
     if(!signal.aborted)setItems(result);
   }
   load().catch(()=>{if(!signal.aborted)setItems(false);});
   return ()=>controller.abort();
 },[report,lang,attempt]);
 return <section className="hb48" lang={lang} aria-label={title}>
   <h3>{title}</h3>
   <div aria-live="polite">
    {items===null?loading:items===false?<>{error} <button type="button" onClick={()=>retry(x=>x+1)}>{again}</button></>:
     items.length?items.map(i=><p key={i.code}><strong>{i.code}</strong> · {i.text}</p>):empty}
   </div>
 </section>;
}
export default function TestGuide({report,lang}){
 if(!import.meta.env.DEV)return null;
 return <Reviewed key={report.report_id+'-'+lang} report={report} lang={lang}/>;
}
