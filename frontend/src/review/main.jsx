import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {labels} from './labels.mjs';
import {units,prepare,valid,change,ready} from './model.mjs';
import './review.css';

function App(){
  const saved=localStorage.getItem('healthbeat-language');
  const [lang,setLang]=useState(['si','ta'].includes(saved)?saved:'en');
  const [id,setId]=useState('');
  const [report,setReport]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [preview,setPreview]=useState(false);
  const [saving,setSaving]=useState(false);
  const [done,setDone]=useState(false);
  const [failure,setFailure]=useState('');
  const already=report?.verification_status==='Verified';
  const t=labels(lang);
  useEffect(()=>{ document.documentElement.lang=lang; },[lang]);
  function clear(){
    if(saving) return;
    setDone(false); setFailure(''); setId(''); setReport(null); setError(''); setPreview(false);
  }
  async function load(event){
    event.preventDefault();
    if(busy || report) return;
    setBusy(true); setError('');
    try{
      const res=await fetch('/api/reports/'+id+'/ocr',{method:'POST',credentials:'same-origin',cache:'no-store'});
      if(!res.ok){setError(String(res.status));return;}
      const data=await res.json();
      setReport({...data,rows:prepare(data,id)});
    }catch{setError('API');}
    finally{setBusy(false);}
  }
  async function save(){
    if(!preview || saving || done || !report.ticket || !ready(rows)) return;
    setSaving(true); setFailure('');
    try{
      const payload={ticket:report.ticket,rows:rows.map(({source,value,unit,checked})=>
        ({code:source.code,value,unit,checked}))};
      const res=await fetch('/api/reports/'+id+'/verify',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
      });
      if(res.status!==201){setFailure(String(res.status));return;}
      const result=await res.json();
      if(result.verification_status!=='Verified'||String(result.report_id)!==id) throw Error();
      setDone(true);
    }catch{setFailure('API');}
    finally{setSaving(false);}
  }
  function edit(index,patch){
    if(saving||done) return;
    setFailure('');
    setPreview(false);
    setReport(old=>({...old,rows:old.rows.map((r,i)=>index===i?change(r,patch):r)}));
  }
  const rows=already?[]:(report?.rows||[]);
  const count=rows.filter(r=>r.checked).length;
  return <main>
    <header><a href="/">HealthBeat.lk</a>
      <select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value)}>
        <option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option>
      </select>
    </header>
    <h1>{t.title}</h1><p>{t.note}</p>
    <form autoComplete="off" onSubmit={load}>
      <label>{t.id}<input required pattern="[1-9][0-9]{0,9}" inputMode="numeric" disabled={busy||!!report}
        value={id} onChange={e=>setId(e.target.value)}/></label>
      {report?<button key="clear" disabled={saving} type="button" onClick={clear}>{t.clear}</button>:
        <button key="load" disabled={busy}>{busy?t.wait:t.read}</button>}
    </form>
    {error&&<p role="alert">{error} · {error==='401'?t.login:t.error}</p>}
    {report&&<div className="layout"><section>
      <h2>{report.report_type} · #{id} <span>{count} / {rows.length}</span></h2>
      {!!rows.length&&<progress max={rows.length} value={count} aria-label={t.checked}/>}
      {report.warnings.map((w,i)=><p className="warn" key={i} >{w.startsWith('Check highlighted units')?t.warning:w}</p>)}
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
        {!done && report.ticket && <button type="button" onClick={save} disabled={saving}>{saving?t.saving:t.save}</button>}
        {failure&&<p role="alert">{failure} · {failure==='401'?t.login:t.failed}</p>}
      </article>}
    </section><aside><h2>{t.source}</h2>
      {report.pages.map(p=><pre key={p.number}>#{p.number} · {p.method}{'\n'}{p.text}</pre>)}
    </aside></div>}
  </main>;
}
const root=createRoot(document.getElementById('root'));
root.render(<App/>);
window.addEventListener('pagehide',()=>root.unmount());
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
