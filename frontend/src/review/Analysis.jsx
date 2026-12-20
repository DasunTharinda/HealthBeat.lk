import RangeBadges from './RangeBadges.jsx';
import React,{useEffect,useState} from 'react';
import {analysisText,loadAnalysis} from './analysis.mjs';
import './analysis.css';

export default function Analysis({report,lang,onExpired,retryLabel,blocked}){
 const [attempt,retry]=useState(0);
 const [state,setState]=useState(null);
 const t=analysisText(lang);
 useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const timer=setTimeout(()=>controller.abort(),12000);
    loadAnalysis(report,controller.signal).then(groups=>{
       if(active)setState({report,groups});
    }).catch(error=>{
       if(!active)return;
       if(error.status===401)onExpired();
       else setState({report,error:true});
    }).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
 },[report,attempt]);
 const result=state?.report===report?state:null;
 return <section className="hb44" aria-label={t.title}>
    <h3>{t.title}</h3>
    <div aria-live="polite">
      {!result?<p>{t.waiting}</p>:result.error?
        <div role="alert">{t.failed} <button type="button" disabled={blocked}
          onClick={()=>{setState(null);retry(n=>n+1);}}>{retryLabel}</button></div>:
        <RangeBadges groups={result.groups} lang={lang}/>}
    </div>
 </section>;
}
