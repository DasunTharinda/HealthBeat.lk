import React,{useState,useEffect,useRef} from 'react';
import {messages,review} from './reviewQueue.mjs';
import {words,categories,slots,guidance} from './mealDrafts.mjs';
import {labels,levels} from './explanations.mjs';
import {copy} from './clinicalSummary.mjs';
import './reviewQueue.css';

function Translation({r,l,name}){
 const c=r.content,w=words[l];
 return <section lang={l}><h4>{name}</h4>
 {r.kind==='explanation'?<p>{c['explanation_'+l]||'—'}</p>:<>
 <strong>{c['title_'+l]||'—'}</strong><p>{c['summary_'+l]||'—'}</p>
 {c.items.map(i=><div key={i.item_id}>
 <b>{slots.includes(i.meal_slot)?w[16+slots.indexOf(i.meal_slot)]:'—'} · {guidance.includes(i.guidance_type)?w[22+guidance.indexOf(i.guidance_type)]:'—'}</b>
 <p>{i['food_desc_'+l]||'—'}</p>{i['portion_note_'+l]&&<p>{w[8]} · {i['portion_note_'+l]}</p>}
 </div>)}</>}
 </section>;
}
export default function ReviewQueue({lang,onDenied,onApproved}){
 const l=messages[lang]?lang:'en',t=messages[l],s=copy[l];
 const [open,show]=useState(false),[rows,setRows]=useState([]),[busy,setBusy]=useState(false);
 const [error,warn]=useState(null),[checked,check]=useState('');
 const pending=useRef(null);
 useEffect(()=>()=>{pending.current?.abort();pending.current=null;},[]);
 async function load(row=null){
   if(pending.current)return;
   if(row&&(checked!==row.version||row.reason!=='ready'||!window.confirm(t[8])))return;
   const c=new AbortController();pending.current=c;
   const timer=setTimeout(()=>c.abort(),15000);
   setBusy(true);warn(null);check('');setRows([]);
   try{
     const result=await review(c.signal,row);
     if(pending.current!==c)return;
     if(row)onApproved();else setRows(result.records);
   }catch(e){
     if(pending.current!==c)return;
     if(e.status===401||e.status===403)onDenied();
     else warn([409,422].includes(e.status)?9:10);
   }finally{
     clearTimeout(timer);
     if(pending.current===c){pending.current=null;setBusy(false);}
   }
 }
 return <div className="hb-exp hb-queue">
  <button type="button" className="secondary" aria-expanded={open} disabled={busy}
    onClick={()=>{show(!open);if(!open)load();else{check('');setRows([]);}}}>{t[open?1:0]}</button>
  {open&&<>
    <button type="button" className="secondary" disabled={busy} onClick={()=>load()}>{s[7]}</button>
    <h3>{t[0]}</h3><p>{t[11]}</p>
    <div role="status">{busy?s[8]:error?t[error]:rows.length?'':t[2]}</div>
    {rows.map(r=>{
      const c=r.content,meal=r.kind==='meal';
      const name=meal?(categories.includes(c.condition_type)?words[l][13+categories.indexOf(c.condition_type)]:'—'):
        [c.report_type,c.param_code,levels.includes(c.status_level)?labels[l][4+levels.indexOf(c.status_level)]:'—'].join(' · ');
      return <article key={r.version}>
        <strong>{s[meal?4:3]} #{r.id} · {name}</strong>
        {r.reason!=='ready'&&<p className="hb-lock">{t[{sample:3,incomplete:4,locked:5}[r.reason]]}</p>}
        <details onToggle={e=>{if(!e.currentTarget.open&&checked===r.version)check('');}}>
          <summary>{labels[l][23]} · {s[5]}</summary>
          <div className="hb-exp-row">{[['en','English'],['si','සිංහල'],['ta','தமிழ்']].map(([key,title])=>
           <Translation key={key} r={r} l={key} name={title}/>)}</div>
          {r.reason==='ready'&&<>
           <label><input type="checkbox" checked={checked===r.version} onChange={e=>check(e.target.checked?r.version:'')}/> {t[6]}</label>
           <button className="primary" type="button" disabled={checked!==r.version||busy} onClick={()=>load(r)}>{t[7]}</button>
          </>}
        </details>
      </article>;
    })}
  </>}
 </div>;
}
