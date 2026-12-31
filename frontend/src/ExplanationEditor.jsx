import React,{useState,useEffect,useRef} from 'react';
import {labels,levels,explanations} from './explanations.mjs';
import './explanationEditor.css';

const languages=[['en','English'],['si','සිංහල'],['ta','தமிழ்']];
const blank={param_id:0,status_level:'',en:'',si:'',ta:''};

export default function ExplanationEditor({lang,memory,onDenied,onCreate}){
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
 const valid=form.param_id&&form.status_level&&languages.every(([k])=>form[k].trim()&&form[k].length<=1000);
 async function run(save=false){
   if(pending.current)return;
   const c=new AbortController();
   pending.current=c;
   const timeout=setTimeout(()=>c.abort(),15000);
   setBusy(true);say(null);
   try{
     if(save){
       await explanations(c.signal,form);
       if(pending.current!==c)return;
       if(!form.id)onCreate();
       change(null);
       setData(null);
     }
     const result=await explanations(c.signal);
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
 function edit(r){
   if(!discard())return;
   change({id:r.explanation_id,version:r.version,param_id:r.param_id,status_level:r.status_level,
     en:r.explanation_en,si:r.explanation_si,ta:r.explanation_ta});
   title.current?.focus();
 }
 const param=p=>p.report_type+' · '+p.param_code;
 return <div className="hb-exp">
  <button type="button" className="secondary" disabled={busy} aria-expanded={open} onClick={()=>{
    if(open&&!discard())return;
    change(null);setData(null);show(!open);
  }}>{open?t[1]:t[0]}</button>
  {open&&<>
    <h3 ref={title} tabIndex={-1}>{t[0]}</h3><p>{t[22]}</p>
    <div role="status">{busy?t[data?24:19]:notice!==null?t[notice]:''}</div>
    {(!data||[16,17].includes(notice))&&!busy&&<button type="button" className="secondary" onClick={()=>{
       if(discard()){change(null);setData(null);run();}
    }}>{t[18]}</button>}
    {data&&<>
     {!data.parameters.length?<p>{t[20]}</p>:<form onSubmit={e=>{e.preventDefault();if(valid&&!busy)run(true);}}>
      <fieldset disabled={busy}>
       <div className="hb-exp-row">
        <label>{t[2]}<select required disabled={!!form.id} value={form.param_id||''} onChange={e=>change({...form,param_id:Number(e.target.value)})}>
         <option value="">—</option>{data.parameters.map(p=><option key={p.param_id} value={p.param_id}>{param(p)}</option>)}
        </select></label>
        <label>{t[3]}<select required disabled={!!form.id} value={form.status_level} onChange={e=>change({...form,status_level:e.target.value})}>
         <option value="">—</option>{levels.map((v,i)=><option key={v} value={v}>{t[4+i]}</option>)}
        </select></label>
       </div>
       {languages.map(([k,name])=><label key={k}>{name}
         <textarea lang={k} rows="3" required maxLength={1000} value={form[k]} onChange={e=>change({...form,[k]:e.target.value})}/>
       </label>)}
       <button type="submit" className="primary" disabled={!valid}>{form.id?t[8]:t[7]}</button>
       {memory.current&&<button type="button" className="secondary" onClick={()=>{if(discard())change(null);}}>{t[9]}</button>}
      </fieldset>
     </form>}
     {!data.records.length&&<p>{t[13]}</p>}
     {data.records.map(r=>{
       const p=data.parameters.find(v=>v.param_id===r.param_id);
       const draft=r.validation_status==='Draft';
       return <article key={r.explanation_id}>
        <strong>{p?param(p):r.param_id} · {t[4+levels.indexOf(r.status_level)]} · {t[draft?11:12]}</strong>
        <details><summary>{t[23]}</summary>{languages.map(([k,name])=><div key={k}><b>{name}</b><p lang={k}>{r['explanation_'+k]}</p></div>)}</details>
        {draft&&<button type="button" className="secondary" disabled={busy} onClick={()=>edit(r)}>{t[10]}</button>}
       </article>;
     })}
    </>}
  </>}
 </div>;
}
