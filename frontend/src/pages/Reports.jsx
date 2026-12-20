import TestGuide from '../review/TestGuide.jsx';
import Analysis from '../review/Analysis.jsx';
import React,{useEffect,useState} from 'react';
import {words,readHistory,target} from '../review/history.mjs';
import {labels} from '../review/labels.mjs';
import Review from '../review/Review.jsx';
import '../review/history.css';

export default function Reports({lang,start,onBack,onUpload,onExpired,logoutBusy}){
  const [screen,setScreen]=useState(start);
  const [stack,setStack]=useState([null]);
  const [retry,setRetry]=useState(0);
  const [saving,setSaving]=useState(false);
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const before=stack[stack.length-1];
  const w=words(lang),t=labels(lang);
  const go=next=>{
    setData(null); setError(''); setScreen(next);
    window.scrollTo(0,0);
  };
  useEffect(()=>{
    if(screen?.mode==='review')return;
    const c=new AbortController();
    readHistory(screen?.id,before,c.signal).then(result=>{
      if(!c.signal.aborted)setData(result);
    }).catch(e=>{
      if(c.signal.aborted)return;
      if(e.status===401)onExpired();
      else setError(String(e.status||'API'));
    });
    return ()=>c.abort();
  },[screen,before,retry]);
  const blocked=logoutBusy||saving;
  return <div className="hb36">
    <div className="hb36-nav">
      <button type="button" disabled={blocked} onClick={screen?()=>go(null):onBack}>← {screen?w.reports:w.back}</button>
      {!screen&&<button type="button" disabled={blocked} onClick={onUpload}>+ {w.upload}</button>}
    </div>
    {screen?.mode==='review' ? <Review key={screen.id} lang={lang} id={String(screen.id)}
      onExpired={onExpired} onSaving={setSaving} onResults={()=>go({mode:'view',id:screen.id})}/> :
    <>
      <h1>{screen?w.view+' · #'+screen.id:w.reports}</h1>
      <p>{screen?w.caution:w.note}</p>
      {error?<div role="alert">{error} · {t.error}
        <button onClick={()=>{setError('');setRetry(n=>n+1);}}>{w.retry}</button></div>:
      !data?<p role="status">{t.wait}</p>:screen?
      <section className="hb36-box">
        <h2>{data.report_type} · {w.verified}</h2><p>{data.confirmed}</p>
        <table><thead><tr><th>{w.test}</th><th>{t.value}</th><th>{t.unit}</th></tr></thead>
          <tbody>{data.readings.map(r=><tr key={r.code}><th scope="row">{r.code}</th>
            <td>{r.value??'—'}</td><td>{r.unit??'—'}</td></tr>)}</tbody></table>
        <Analysis key={data.report_id} report={data} lang={lang} onExpired={onExpired} retryLabel={w.retry} blocked={blocked}/>
        <TestGuide key={data.report_id} report={data} lang={lang}/>
      </section>:
      <>
        <section className="hb36-box">
          {!data.items.length&&<p>{w.empty}</p>}
          {data.items.map(r=>{
            const dest=target(r),pending=dest.mode==='review';
            return <div key={r.report_id} className="hb36-row">
              <div><strong>{r.report_type} · #{r.report_id}</strong><small>{r.uploaded}</small></div>
              <span className={pending?'hb36-wait':'hb36-ok'}>{pending?w.pending:w.verified}</span>
              <button disabled={blocked} onClick={()=>go(dest)}>{pending?w.review:w.view}</button>
            </div>;
          })}
        </section>
        <div className="hb36-nav">
          {stack.length>1&&<button disabled={blocked} onClick={()=>{go(null);setStack(stack.slice(0,-1));}}>← {w.newer}</button>}
          {data.more&&<button disabled={blocked} onClick={()=>{go(null);setStack([...stack,data.items.at(-1).report_id]);}}>{w.older} →</button>}
        </div>
      </>}
    </>}
  </div>;
}
