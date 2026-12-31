import {createHash} from 'node:crypto';
import {requireWorkspace} from './clinicalRoutes.js';

const languages=['en','si','ta'];
const levels=['Low','Normal','High'];
const fields='explanation_id,param_id,status_level,explanation_en,explanation_si,explanation_ta,validation_status';
const revision=row=>createHash('sha256').update(JSON.stringify(fields.split(',').map(k=>row[k]))).digest('hex');
const validId=id=>Number.isInteger(id)&&id>0&&id<=2147483647;
function parse(body,edit){
    const keys=edit?['version',...languages]:['param_id','status_level',...languages];
    if(!body||typeof body!=='object'||Object.keys(body).length!==keys.length||
       !keys.every(k=>Object.hasOwn(body,k)))return null;
    if(edit? !/^[a-f0-9]{64}$/.test(String(body.version)) :
       !validId(body.param_id)||!levels.includes(body.status_level))return null;
    const values=languages.map(k=>typeof body[k]==='string'?body[k].trim():'');
    if(values.some(v=>!v||v.length>1000||/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(v.replaceAll('\r\n','\n'))))return null;
    return values;
}
function protect(req,res,next){
    res.set('Cache-Control','private, no-store');
    const site=req.get('Sec-Fetch-Site');
    if(req.get('X-HealthBeat')!=='dashboard'||(site&&site!=='same-origin'))
        return res.status(403).json({code:'REQUEST_DENIED'});
    return next();
}
function handler(pool,mode){
 return async(req,res)=>{
    const fail=status=>res.status(status).json({code:'EXPLANATION_'+status});
    const edit=mode==='edit',id=Number(req.params.id);
    if(Object.keys(req.query).length||(edit&&(!validId(id)||String(id)!==req.params.id)))return fail(400);
    const values=mode==='list'?null:parse(req.body,edit);
    if(mode!=='list'&&!values)return fail(400);
    let db,active=false;
    try{
      db=await pool.getConnection();
      await db.beginTransaction();
      active=true;
      const {role,actorId}=res.locals.staff;
      const [account]=await db.execute('SELECT role FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1 FOR UPDATE',[actorId,req.authVersion]);
      if(account[0]?.role!==role||Date.now()>=req.authExpiresAt)return fail(401);
      let result;
      if(mode==='list'){
        const [parameters]=await db.execute('SELECT param_id,param_code,report_type FROM lab_parameters ORDER BY report_type,param_code',[]);
        const [rows]=await db.execute('SELECT '+fields+' FROM parameter_explanations ORDER BY param_id,explanation_id',[]);
        result={parameters,records:rows.map(r=>({...r,version:revision(r)}))};
      }else if(edit){
        const [[row]]=await db.execute('SELECT '+fields+' FROM parameter_explanations WHERE explanation_id=? FOR UPDATE',[id]);
        if(!row)return fail(404);
        if(row.validation_status!=='Draft'||revision(row)!==req.body.version)return fail(409);
        await db.execute("UPDATE parameter_explanations SET explanation_en=?,explanation_si=?,explanation_ta=?,validated_by=NULL,validated_at=NULL WHERE explanation_id=? AND validation_status='Draft'",[...values,id]);
        result={id};
      }else{
        const {param_id,status_level}=req.body;
        const [params]=await db.execute('SELECT param_id FROM lab_parameters WHERE param_id=? FOR UPDATE',[param_id]);
        if(!params.length)return fail(404);
        const [existing]=await db.execute('SELECT explanation_id FROM parameter_explanations WHERE param_id=? AND status_level=? FOR UPDATE',[param_id,status_level]);
        if(existing.length)return fail(409);
        const [info]=await db.execute("INSERT INTO parameter_explanations (param_id,status_level,explanation_en,explanation_si,explanation_ta,validation_status) VALUES (?,?,?,?,?,'Draft')",[param_id,status_level,...values]);
        result={id:info.insertId};
      }
      if(Date.now()>=req.authExpiresAt)return fail(401);
      await db.commit();
      active=false;
      return Date.now()>=req.authExpiresAt?fail(401):res.status(mode==='create'?201:200).json(result);
    }catch(e){
      return fail(e.code==='ER_DUP_ENTRY'?409:503);
    }finally{
      if(active)try{await db.rollback();}catch{db.destroy();db=null;}
      db?.release();
    }
 };
}
export function mountExplanations(app,pool,requireAuth){
 if(process.env.NODE_ENV==='production')return;
 const path='/api/clinical/explanations';
 const guards=[protect,requireAuth,requireWorkspace(pool)];
 app.get(path,...guards,handler(pool,'list'));
 app.post(path,...guards,handler(pool,'create'));
 app.put(path+'/:id',...guards,handler(pool,'edit'));
}
