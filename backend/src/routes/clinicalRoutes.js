import {contentAccess} from '../services/contentAccess.js';

function dashboard(req,res,next){
    res.set('Cache-Control','private, no-store');
    const site=req.get('Sec-Fetch-Site');
    if(req.get('X-HealthBeat')!=='dashboard'||(site && site!=='same-origin'))
        return res.status(403).json({code:'REQUEST_DENIED'});
    return next();
}

// Apply to each protected route. Publication needs a separate reviewer check.
export function requireWorkspace(pool){
    return async function workspace(req,res,next){
        let access;
        try{access=await contentAccess(pool,req);}
        catch{return res.status(503).json({code:'ACCESS_UNAVAILABLE'});}
        if(access.status===401)return res.status(401).json({code:'SIGN_IN_REQUIRED'});
        if(access.status!==200)return res.status(403).json({code:'STAFF_ONLY'});
        res.locals.staff={actorId:access.actorId,role:access.role};
        return next();
    };
}

export function mountClinical(app,pool,requireAuth){
    if(process.env.NODE_ENV==='production')return;
    app.get('/api/clinical/access',dashboard,requireAuth,requireWorkspace(pool),(req,res)=>{
        if(Object.keys(req.query).length)return res.status(400).json({code:'INVALID_REQUEST'});
        return res.json({role:res.locals.staff.role});
    });
}
