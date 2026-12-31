import {requireWorkspace} from './clinicalRoutes.js';

const sql=`SELECT
 (SELECT COUNT(*) FROM parameter_explanations WHERE validation_status='Draft') AS explanationDraft,
 (SELECT COUNT(*) FROM parameter_explanations WHERE validation_status='Validated') AS explanationValidated,
 (SELECT COUNT(*) FROM meal_plans WHERE validation_status='Draft') AS mealDraft,
 (SELECT COUNT(*) FROM meal_plans WHERE validation_status='Validated') AS mealValidated
 FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1 AND role=?`;

export function mountClinicalSummary(app,pool,requireAuth){
 if(process.env.NODE_ENV==='production')return;
 app.get('/api/clinical/summary',(req,res,next)=>{
   res.set('Cache-Control','private, no-store');
   const site=req.get('Sec-Fetch-Site');
   if(req.get('X-HealthBeat')!=='dashboard'||(site&&site!=='same-origin'))
     return res.status(403).json({code:'REQUEST_DENIED'});
   return next();
 },requireAuth,requireWorkspace(pool),async(req,res)=>{
   if(Object.keys(req.query).length)return res.status(400).json({code:'INVALID_REQUEST'});
   const {role,actorId}=res.locals.staff;
   try{
     const [[row]]=await pool.execute(sql,[actorId,req.authVersion,role]);
     if(!row||Date.now()>=req.authExpiresAt)return res.status(401).json({code:'SIGN_IN_REQUIRED'});
     const counts={};
     for(const key of ['explanationDraft','explanationValidated','mealDraft','mealValidated']){
       const n=Number(row[key]);
       if(!Number.isSafeInteger(n)||n<0||row[key]==null)throw Error();
       counts[key]=n;
     }
     return res.json({role,counts});
   }catch{return res.status(503).json({code:'SUMMARY_UNAVAILABLE'});}
 });
}
