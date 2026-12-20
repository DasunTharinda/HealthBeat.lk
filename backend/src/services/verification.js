import {createHash,randomUUID} from 'node:crypto';

const counts=['10^9/L','10^3/µL','/µL'];
const units={WBC:counts,PLT:counts,RBC:['10^12/L','10^6/µL'],HGB:['g/dL','g/L'],FBS:['mg/dL','mmol/L']};
const panels={FBC:['WBC','RBC','HGB','PLT'],FBS:['FBS']};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const numeric=x=>typeof x==='string' && /^\d{1,8}(\.\d{1,4})?$/.test(x);
const exact=(obj,keys)=>obj && typeof obj==='object' && !Array.isArray(obj)
    && Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
class Failure extends Error {
    constructor(status){super(); this.status=status;}
}
function requireOk(ok,status){ if(!ok) throw new Failure(status); }

// Only store parsed rows and a content fingerprint in this development process.
export function createVerification(pool,read){
    const tickets=new Map();
    function issue(req,report,data,bytes){
        const codes=panels[report.report_type];
        const rows=[...data.candidates,...data.uncertainUnits];
        if(report.verification_status!=='Pending' || !codes || rows.length!==codes.length ||
           !codes.every(code=>rows.some(r=>r.code===code && numeric(r.value))) ||
           data.warnings.some(w=>!w.startsWith('Check highlighted units') && !w.startsWith('Missing unit for '))) return null;
        const key=randomUUID();
        if(tickets.size>=128) tickets.delete(tickets.keys().next().value);
        const until=Math.min(Date.now()+600000,req.authExpiresAt);
        const timer=setTimeout(()=>tickets.delete(key),Math.max(0,until-Date.now()));
        timer.unref();
        tickets.set(key,{until,rows,id:Number(req.params.reportId),uid:req.user.user_id,
            version:req.authVersion,type:report.report_type,path:report.file_path,hash:digest(bytes)});
        return key;
    }
    async function save(req){
        let db, transaction=false;
        try{
            const uid=req.user?.user_id;
            const active=()=>Number.isInteger(uid) && uid>0 && Number.isInteger(req.authVersion)
                && Date.now()<req.authExpiresAt;
            requireOk(active(),401);
            requireOk(/^[1-9]\d{0,9}$/.test(req.params.reportId) && Number(req.params.reportId)<=2147483647,400);
            requireOk(exact(req.body,['ticket','rows']) && typeof req.body.ticket==='string',400);
            const {ticket,rows}=req.body;
            const draft=tickets.get(ticket);
            requireOk(draft && draft.until>Date.now(),409);
            requireOk(draft.uid===uid && draft.version===req.authVersion && draft.id===Number(req.params.reportId),404);
            requireOk(Array.isArray(rows) && rows.length===draft.rows.length,422);
            const entries=draft.rows.map(source=>{
                const item=rows.find(x=>x?.code===source.code);
                requireOk(exact(item,['code','value','unit','checked']) && item.checked===true &&
                    numeric(item.value) && units[source.code].includes(item.unit),422);
                return {source,item};
            });
            db=await pool.getConnection();
            await db.beginTransaction();
            transaction=true;
            const [found]=await db.execute(
                `SELECT r.report_type,r.file_path,r.verification_status FROM lab_reports r
                 JOIN users u ON r.user_id=u.user_id
                 WHERE r.report_id=? AND r.user_id=? AND u.auth_version=? AND u.is_email_verified=1 FOR UPDATE`,
                [draft.id,uid,req.authVersion]);
            const report=found[0];
            requireOk(report,404);
            requireOk(report.verification_status==='Pending' && report.report_type===draft.type &&
                report.file_path===draft.path,409);
            const input=await read(report.file_path);
            requireOk(digest(input.bytes)===draft.hash,409);
            const [existing]=await db.execute('SELECT value_id FROM report_values WHERE report_id=? FOR UPDATE',[draft.id]);
            requireOk(!existing.length,409);
            for(const {source:s,item:v} of entries){
                const [result]=await db.execute(
                    `INSERT INTO report_values
                    (report_id,param_id,report_type,ocr_raw_value,verified_value,ocr_value_text,
                     verified_value_text,ocr_raw_unit,verified_unit,ocr_page,ocr_line,status_level)
                     SELECT ?,param_id,report_type,?,?,?,?,?,?,?,?,NULL FROM lab_parameters
                     WHERE param_code=? AND report_type=?`,
                    [draft.id,s.value,v.value,s.value,v.value,s.rawUnit||s.unit||null,v.unit,s.page,s.line,s.code,draft.type]);
                requireOk(result.affectedRows===1,500);
            }
            const [changed]=await db.execute(
                `UPDATE lab_reports SET verification_status='Verified', verified_at=CURRENT_TIMESTAMP
                 WHERE report_id=? AND user_id=? AND verification_status='Pending'`,[draft.id,uid]);
            requireOk(changed.affectedRows===1,409);
            requireOk(active(),401);
            requireOk(draft.until>Date.now(),409);
            await db.commit();
            transaction=false;
            tickets.delete(ticket);
            return 201;
        }catch(err){
            if(transaction){
                try{await db.rollback();}catch{db.destroy();db=null;}
            }
            return err instanceof Failure ? err.status : err.code==='ER_DUP_ENTRY'?409:500;
        }finally{ db?.release(); }
    }
    return {issue,save};
}
