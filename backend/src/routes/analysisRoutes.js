import {readAnalysis} from '../services/reportAnalysis.js';

export function mountAnalysis(app,pool,requireAuth) {
    if (process.env.NODE_ENV === 'production') return;
    function guard(req,res,next) {
        res.set('Cache-Control','no-store');
        const site=req.get('Sec-Fetch-Site');
        if (req.get('X-HealthBeat')!=='dashboard' || (site && site!=='same-origin'))
            return res.sendStatus(403);
        return next();
    }
    app.get('/api/reports/:reportId/analysis',guard,requireAuth,async (req,res)=>{
        const fail=code=>res.status(code).json({message:'Report unavailable.'});
        const active=()=>Number.isSafeInteger(req.user?.user_id) && req.user.user_id>0 &&
            Number.isSafeInteger(req.authVersion) && req.authVersion>=0 &&
            Number.isSafeInteger(req.authExpiresAt) && Date.now()<req.authExpiresAt;
        if (!active()) return fail(401);
        const id=req.params.reportId;
        if (typeof id!=='string' || !/^[1-9]\d{0,9}$/.test(id) || Number(id)>2147483647 ||
            Object.keys(req.query).length) return fail(400);
        try {
            const report=await readAnalysis(pool,req,Number(id));
            if (!active()) return fail(401);
            if (!report) return fail(404);
            return res.json({...report,syntheticOnly:true,clinicalRangesEnabled:false});
        } catch {
            return fail(500);
        }
    });
}
