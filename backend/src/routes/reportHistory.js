// Mounted only in the development block, alongside OCR.
const number = x => typeof x === 'string' && /^[1-9]\d{0,9}$/.test(x) && Number(x)<=2147483647;
const owner = ` FROM lab_reports r JOIN users u ON u.user_id=r.user_id
    WHERE r.user_id=? AND u.auth_version=? AND u.is_email_verified=1`;
const listSql = `SELECT r.report_id,r.report_type,r.verification_status,
    CAST(r.upload_date AS CHAR) AS uploaded ` + owner +
    ' AND r.report_id < ? ORDER BY r.report_id DESC LIMIT 11';
const detailSql = `SELECT r.report_id,r.report_type,CAST(r.verified_at AS CHAR) AS confirmed,
    p.param_code,v.verified_value_text,v.verified_unit
    FROM lab_reports r JOIN users u ON u.user_id=r.user_id
    JOIN report_values v ON v.report_id=r.report_id AND v.report_type=r.report_type
    JOIN lab_parameters p ON p.param_id=v.param_id AND p.report_type=r.report_type
    WHERE r.user_id=? AND u.auth_version=? AND u.is_email_verified=1
    AND r.report_id=? AND r.verification_status='Verified'
    ORDER BY v.ocr_page,v.ocr_line,v.value_id`;

export function historyHandler(pool,detail=false){
    return async function history(req,res){
        const uid=req.user?.user_id;
        const active=()=>Number.isInteger(uid)&&uid>0&&Number.isInteger(req.authVersion)
            && Date.now()<req.authExpiresAt;
        const fail=status=>res.status(status).json({message:'Report unavailable.'});
        if(!active()) return fail(401);
        const key=detail ? req.params.reportId : req.query.before;
        if((detail||key!==undefined)&&!number(key)) return fail(400);
        try{
            const [rows]=await pool.execute(detail?detailSql:listSql,
                [uid,req.authVersion,key===undefined?2147483648:Number(key)]);
            if(!active()) return fail(401);
            if(!detail) return res.json({items:rows.slice(0,10),more:rows.length>10});
            if(!rows.length) return fail(404);
            const {report_id,report_type,confirmed}=rows[0];
            const readings=rows.map(r=>({code:r.param_code,value:r.verified_value_text,unit:r.verified_unit}));
            return res.json({report_id,report_type,confirmed,readings});
        }catch{ return fail(500); }
    };
}

export function mountHistory(app,pool,requireAuth){
    function protect(req,res,next){
        res.set('Cache-Control','no-store');
        if(req.get('X-HealthBeat')!=='dashboard' ||
            (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site')!=='same-origin')){
            return res.sendStatus(403);
        }
        next();
    }
    app.get('/api/reports/history',protect,requireAuth,historyHandler(pool));
    app.get('/api/reports/:reportId/results',protect,requireAuth,historyHandler(pool,true));
}
