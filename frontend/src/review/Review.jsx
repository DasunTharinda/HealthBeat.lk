import React,{useState,useEffect} from 'react';
import {labels} from './labels.mjs';
import {units,prepare,valid,change,ready} from './model.mjs';
import {words,warningText} from './history.mjs';

export default function Review({lang,id,onSaving,onExpired,onResults}){
  const w=words(lang);
  const [report,setReport]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [preview,setPreview]=useState(false);
  const [saving,setSaving]=useState(false);
  const [done,setDone]=useState(false);
  const [failure,setFailure]=useState('');
  const already=report?.verification_status==='Verified';
  const t=labels(lang);
  useEffect(()=>{
    const c=new AbortController();
    // Defer until the effect survives the development StrictMode remount.
    const timer=setTimeout(async()=>{
      setBusy(true);
      try{
        const res=await fetch('/api/reports/'+id+'/ocr',{
          method:'POST',credentials:'same-origin',cache:'no-store',signal:c.signal
        });
        if(c.signal.aborted)return;
        if(res.status===401){onExpired();return;}
        if(!res.ok){setError(String(res.status));return;}
        const data=await res.json();
        if(!c.signal.aborted)setReport({...data,rows:prepare(data,id)});
      }catch{if(!c.signal.aborted)setError('API');}
      finally{if(!c.signal.aborted)setBusy(false);}
    },0);
    return ()=>{clearTimeout(timer);c.abort();};
  },[id]);
  async function save(){
    if(!preview || saving || done || !report.ticket || !ready(rows)) return;
    onSaving(true); setSaving(true); setFailure('');
    try{
      const payload={ticket:report.ticket,rows:rows.map(({source,value,unit,checked})=>
        ({code:source.code,value,unit,checked}))};
      const res=await fetch('/api/reports/'+id+'/verify',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
      });
      if(res.status===401){onExpired();return;}
      if(res.status!==201){setFailure(String(res.status));return;}
      const result=await res.json();
      if(result.verification_status!=='Verified'||String(result.report_id)!==id) throw Error();
      setDone(true);
    }catch{setFailure('API');}
    finally{setSaving(false);onSaving(false);}
  }
  function edit(index,patch){
    if(saving||done) return;
    setFailure('');
    setPreview(false);
    setReport(old=>({...old,rows:old.rows.map((r,i)=>index===i?change(r,patch):r)}));
  }
  const rows=already?[]:(report?.rows||[]);
  const count=rows.filter(r=>r.checked).length;
  return <div className="hb36-review">
    <h1>{t.title} · #{id}</h1><p>{t.note}</p>
    {busy&&<p role="status">{t.wait}</p>}
    {(already||failure==='409')&&<button onClick={onResults}>{w.view}</button>}
    {error&&<p role="alert">{error} · {error==='401'?t.login:t.error}</p>}
    {report&&<div className="layout"><section>
      <h2>{report.report_type} · #{id} <span>{count} / {rows.length}</span></h2>
      {!!rows.length&&<progress max={rows.length} value={count} aria-label={t.checked}/>}
      {report.warnings.map((w,i)=><p className="warn" key={i} >{warningText(lang,w,t.warning)}</p>)}
      {already?<p>{t.already}</p>:!rows.length?<p>{t.empty}</p>:!report.ticket?<p role="alert">{t.blocked}</p>:null}
      {new Set(rows.map(r=>r.source.code)).size!==rows.length&&<p role="alert">{t.duplicate}</p>}
      {rows.map((r,i)=>{
        const s=r.source;
        return <fieldset disabled={saving||done} key={i}><legend>{s.code}</legend>
          <small>{t.page} {s.page} / {s.line} · OCR {s.value} {s.rawUnit||s.unit||'—'}</small>
          <div className="fields">
            <label>{t.value}<input autoComplete="off" inputMode="decimal" value={r.value}
              onChange={e=>edit(i,{value:e.target.value})}/></label>
            <label>{t.unit}<select className={r.unit?'':'warn'} value={r.unit} onChange={e=>edit(i,{unit:e.target.value})}>
              <option value="">{t.choose}</option>{units[s.code].map(u=><option key={u}>{u}</option>)}
            </select></label>
          </div>
          {!/^\d{1,8}(\.\d{1,4})?$/.test(r.value)&&<small role="alert">{t.format}</small>}
          <label className="check"><input type="checkbox" checked={r.checked} disabled={!valid(r)}
            onChange={e=>edit(i,{checked:e.target.checked})}/>{t.checked}</label>
        </fieldset>;
      })}
      {!!rows.length&&<button disabled={done||saving||!ready(rows)} onClick={()=>setPreview(true)}>{t.finish}</button>}
      {preview&&<article role="status"><strong>{done?t.saved:saving?t.saving:failure?t.failed:t.draft}</strong>
        {rows.map(r=><div key={r.source.code}>{r.source.code} · {r.value} {r.unit}</div>)}
        {done&&<button onClick={onResults}>{w.view}</button>}
        {!done && report.ticket && <button type="button" onClick={save} disabled={saving}>{saving?t.saving:t.save}</button>}
        {failure&&<p role="alert">{failure} · {failure==='401'?t.login:t.failed}</p>}
      </article>}
    </section><aside><h2>{t.source}</h2>
      {report.pages.map(p=><pre key={p.number}>#{p.number} · {p.method}{'\n'}{p.text}</pre>)}
    </aside></div>}
  </div>;
}
