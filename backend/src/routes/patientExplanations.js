import {readAnalysis} from '../services/reportAnalysis.js';
const sample=s=>/\b(?:test only|test item|test plan|demo|dummy|placeholder|sample only|testing purposes)\b|පරීක්ෂාව සඳහා පමණි|சோதனைக்கு மட்டும்/i.test(s);
const languages=['en','si','ta'];
const sql=`SELECT p.report_type,p.param_code,e.status_level,e.validation_status,
 e.explanation_en,e.explanation_si,e.explanation_ta,e.validated_by,
 (e.validated_at IS NOT NULL AND e.validated_at<=CURRENT_TIMESTAMP) AS dated
 FROM parameter_explanations e JOIN lab_parameters p ON p.param_id=e.param_id
 WHERE p.report_type=? AND p.param_code=? AND e.status_level=?
 AND e.validation_status='Validated' LIMIT 2`;

// Only call with server analysis. Phase 4 currently withholds all classifications.
export async function lookup(pool,type,r,lang){
 if(!languages.includes(lang))throw Error();
 if(!['Low','Normal','High'].includes(r.status_level)||r.reason!==null||
    !r.interval||r.interval.unit!==r.unit)return null;
 const [rows]=await pool.execute(sql,[type,r.code,r.status_level]);
 const e=rows[0];
 if(rows.length!==1||e.report_type!==type||e.param_code!==r.code||
    e.status_level!==r.status_level||e.validation_status!=='Validated'||e.dated!==1||
    typeof e.validated_by!=='string'||!e.validated_by.trim()||/\b(test|demo|dummy)\b/i.test(e.validated_by))return null;
 for(const l of languages){
    const t=e['explanation_'+l];
    if(typeof t!=='string'||!t.trim()||t.length>1000||sample(t))return null;
 }
 return e['explanation_'+lang];
}

export function mountPatientExplanations(app,pool,requireAuth){
 if(process.env.NODE_ENV==='production')return;
 app.get('/api/reports/:reportId/explanations',(req,res,next)=>{
   res.set('Cache-Control','private, no-store');
   const site=req.get('Sec-Fetch-Site');
   if(req.get('X-HealthBeat')!=='dashboard'||(site&&site!=='same-origin'))return res.sendStatus(403);
   return next();
 },requireAuth,async(req,res)=>{
   const id=req.params.reportId,lang=req.get('X-HealthBeat-Language');
   if(!/^[1-9]\d{0,9}$/.test(id)||+id>2147483647||!languages.includes(lang)||
      Object.keys(req.query).length||Object.keys(req.body??{}).length)return res.sendStatus(400);
   const live=()=>Number.isSafeInteger(req.authExpiresAt)&&Date.now()<req.authExpiresAt;
   if(!live())return res.sendStatus(401);
   try{
     const report=await readAnalysis(pool,req,+id);
     if(!live())return res.sendStatus(401);
     if(!report)return res.sendStatus(404);
     const items=[];
     for(const r of report.readings){
       const text=await lookup(pool,report.report_type,r,lang);
       items.push({code:r.code,text});
     }
     const [rows]=await pool.execute('SELECT user_id FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1',[req.user.user_id,req.authVersion]);
     if(!live()||rows.length!==1||rows[0].user_id!==req.user.user_id)return res.sendStatus(401);
     return res.json({id:+id,type:report.report_type,lang,items});
   }catch{return res.sendStatus(500);}
 });
}
