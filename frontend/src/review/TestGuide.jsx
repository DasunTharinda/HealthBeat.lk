import React from 'react';
import {guideFor} from './testGuide.mjs';
import './testGuide.css';

export default function TestGuide({report,lang}){
 const guide=guideFor(report.report_type,report.readings.map(r=>r.code),lang);
 if(!guide.items.length)return null;
 return <section className="hb48" lang={guide.language} aria-label={guide.title}>
   <h3>{guide.title}</h3>
   <p>{guide.note}</p>
   {guide.items.map(item=><details key={item.code}>
     <summary><strong>{item.code}</strong> · {item.name}</summary>
     <p>{item.description}</p>
   </details>)}
 </section>;
}
