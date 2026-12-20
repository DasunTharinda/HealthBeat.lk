import React from 'react';
import {badgeText,statusRows,examples} from './badgeModel.mjs';
import {analysisText} from './analysis.mjs';
import './rangeBadges.css';

export default function RangeBadges({groups,lang}){
  const words=badgeText(lang), detail=analysisText(lang);
  const reasons=[...new Set(groups.map(([reason])=>reason))];
  return <>
    <ul className="hb47-list">
      {statusRows(groups).map(({code,reason})=>
        <li key={code}><strong>{code}</strong><span className="hb47-label">{words[reason]}</span></li>)}
    </ul>
    {reasons.map(reason=><p className="hb47-note" key={reason}>{detail[reason]}</p>)}
    {import.meta.env.DEV && <details className="hb47-demo">
      <summary>{words.demo}</summary>
      <p>{words.note}</p>
      <p><strong>{words.range} · 10 – 20</strong></p>
      <ul>{examples.map(({level,value,desc})=>
        <li key={level}><b>{value}</b><span className={'hb47-label hb47-'+level}>{words[level]}</span>
        <span>{words[desc]}</span></li>)}</ul>
    </details>}
  </>;
}
