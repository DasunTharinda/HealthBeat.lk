import React,{useState,useEffect,useRef} from 'react';
import {labels} from './explanations.mjs';
import {tooLarge,sizeWarning,words,meals,emptyItem,complete,categories,slots,guidance} from './mealDrafts.mjs';
import './mealDraftEditor.css';

const languages=[['en','English'],['si','සිංහල'],['ta','தமிழ்']];
const blank={condition_type:'',title_en:'',title_si:'',title_ta:'',summary_en:'',summary_si:'',summary_ta:'',items:[emptyItem()]};

export default function MealDraftEditor({lang,memory,onDenied,onCreate}){
 const t=labels[lang]??labels.en;
 const [open,show]=useState(!!memory.current);
 const [form,setForm]=useState(memory.current??blank);
 const [data,setData]=useState(null);
 const [busy,setBusy]=useState(false);
 const [notice,say]=useState(null);
 const pending=useRef(null);
 const title=useRef(null);
 const change=value=>{memory.current=value;setForm(value??blank);say(null);};
 const discard=()=>!memory.current||window.confirm(t[21]);
 const w=words[lang]??words.en;
 const large=tooLarge(form);
 const valid=!large&&complete(form);
 async function run(save=false){
   if(pending.current)return;
   const c=new AbortController();
   pending.current=c;
   const timeout=setTimeout(()=>c.abort(),15000);
   setBusy(true);say(null);
   try{
     if(save){
       await meals(c.signal,form);
       if(pending.current!==c)return;
       if(!form.plan_id)onCreate();
       change(null);
       setData(null);
     }
     const result=await meals(c.signal);
     if(pending.current===c){setData(result);say(save?14:null);}
   }catch(e){
     if(pending.current!==c)return;
     if([401,403].includes(e.status)){memory.current=null;onDenied();return;}
     say(e.status===400?15:[404,409].includes(e.status)?16:17);
   }finally{
     clearTimeout(timeout);
     if(pending.current===c){pending.current=null;setBusy(false);}
   }
 }
 useEffect(()=>{
   if(open)run();
   return ()=>{pending.current?.abort();pending.current=null;};
 },[open]);
 const patch=value=>change({...form,...value});
 function itemPatch(index,value){
   patch({items:form.items.map((i,n)=>n===index?{...i,...value}:i)});
 }
 function select(label,values,start,current,update){
   return <label>{label}<select required value={current} onChange={e=>update(e.target.value)}>
     <option value="">—</option>
     {values.map((v,n)=><option key={v} value={v}>{w[start+n]}</option>)}
   </select></label>;
 }
 function fields(obj,key,label,update,max=1000){
   return <div className="hb-exp-row">{languages.map(([l,name])=>{
     const field=key+'_'+l;
     return <label key={field}>{label} · {name}
       <textarea lang={l} rows={max===150?2:3} maxLength={max} required={key!=='portion_note'}
        value={obj[field]??''} onChange={e=>update({[field]:e.target.value})}/>
     </label>;
   })}</div>;
 }
 return <div className="hb-exp hb-meal-edit">
  <button type="button" className="secondary" disabled={busy} aria-expanded={open}
    onClick={()=>{if(!open||discard()){change(null);setData(null);show(!open);}}}>
    {open?t[1]+' · ':''}{w[0]}</button>
  {open&&<>
   <h3 ref={title} tabIndex={-1}>{w[0]} {form.plan_id?'#'+form.plan_id:''}</h3>
   <p>{t[22]} {w[12]}</p>
   <div role="status">{busy?t[data?24:19]:notice!==null?t[notice]:''}</div>
   {(!data||[16,17].includes(notice))&&!busy&&<button type="button" className="secondary"
    onClick={()=>{if(discard()){change(null);setData(null);run();}}}>{t[18]}</button>}
   {data&&<>
    <form onSubmit={e=>{e.preventDefault();if(valid&&!busy)run(true);}}>
     <fieldset disabled={busy}>
      <legend>{t[11]}</legend>
      {select(w[1],categories,13,form.condition_type,v=>patch({condition_type:v}))}
      {fields(form,'title',w[2],patch,150)}
      {fields(form,'summary',w[3],patch)}
      {form.items.map((i,n)=><fieldset key={i.item_id??'new'+n}>
       <legend>{w[4]} {n+1}</legend>
       <div className="hb-exp-row">
        {select(w[5],slots,16,i.meal_slot,v=>itemPatch(n,{meal_slot:v}))}
        {select(w[6],guidance,22,i.guidance_type,v=>itemPatch(n,{guidance_type:v}))}
       </div>
       {fields(i,'food_desc',w[7],v=>itemPatch(n,v))}
       {fields(i,'portion_note',w[8],v=>itemPatch(n,v),150)}
       <button type="button" className="secondary hb-remove" disabled={form.items.length===1}
        onClick={()=>{if(window.confirm(w[25]))patch({items:form.items.filter((_,j)=>j!==n)});}}>{w[10]}</button>
      </fieldset>)}
      <button type="button" className="secondary" disabled={form.items.length>=20}
       onClick={()=>patch({items:[...form.items,emptyItem()]})}>{w[9]} ({form.items.length}/20)</button>
      {large&&<p role="alert">{sizeWarning[lang]??sizeWarning.en}</p>}
      <button type="submit" className="primary" disabled={!valid}>{form.plan_id?t[8]:t[7]}</button>
      {memory.current&&<button type="button" className="secondary" onClick={()=>{if(discard())change(null);}}>{t[9]}</button>}
     </fieldset>
    </form>
    {!data.records.length&&<p>{w[11]}</p>}
    {data.records.map(r=><article key={r.plan_id}>
      <strong>#{r.plan_id} · {r['title_'+lang]} · {t[11]}</strong>
      <details><summary>{t[23]} · {w[13+categories.indexOf(r.condition_type)]}</summary>
       {languages.map(([l,name])=><section key={l} lang={l}>
         <b>{name} · {r['title_'+l]}</b><p>{r['summary_'+l]}</p>
         <ul>{r.items.map(i=><li key={i.item_id}>{words[l][16+slots.indexOf(i.meal_slot)]} · {words[l][22+guidance.indexOf(i.guidance_type)]} · {i['food_desc_'+l]} {i['portion_note_'+l]}</li>)}</ul>
       </section>)}
      </details>
      <button type="button" disabled={busy} className="secondary" onClick={()=>{if(discard()){change(r);title.current?.focus();}}}>{t[10]}</button>
    </article>)}
   </>}
  </>}
 </div>;
}
