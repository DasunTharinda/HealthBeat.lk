import {getMealPlan,listMealPlans} from '../services/mealPlans.js';

function protect(req,res,next){
    res.set('Cache-Control','private, no-store');
    const site=req.get('Sec-Fetch-Site');
    if(req.get('X-HealthBeat')!=='dashboard'||(site && site!=='same-origin'))
        return res.status(403).json({message:'Request denied.'});
    return next();
}

async function apply(conn,user,id,method){
    if(method==='GET'){
        const [rows]=await conn.execute('SELECT plan_id FROM user_saved_meal_plans WHERE user_id=?',[user]);
        const saved=new Set(rows.map(r=>r.plan_id));
        const ids=saved.size?(await listMealPlans(conn)).map(p=>p.plan_id).filter(n=>saved.has(n)):[];
        return {ids};
    }
    if(method==='DELETE'){
        await conn.execute('DELETE FROM user_saved_meal_plans WHERE user_id=? AND plan_id=?',[user,id]);
        return {plan_id:id,saved:false};
    }
    await conn.execute('SELECT plan_id FROM meal_plans WHERE plan_id=? FOR UPDATE',[id]);
    await conn.execute('SELECT item_id FROM meal_items WHERE plan_id=? FOR UPDATE',[id]);
    if(!await getMealPlan(conn,id))return null;
    const [existing]=await conn.execute('SELECT saved_id FROM user_saved_meal_plans WHERE user_id=? AND plan_id=?',[user,id]);
    if(!existing.length)await conn.execute('INSERT INTO user_saved_meal_plans(user_id,plan_id) VALUES (?,?)',[user,id]);
    return {plan_id:id,saved:true};
}

function handler(pool){
    return async (req,res)=>{
        const user=req.user?.user_id, version=req.authVersion, raw=req.params.planId;
        const active=()=>Number.isSafeInteger(req.authExpiresAt)&&Date.now()<req.authExpiresAt;
        const deny=()=>res.status(401).json({message:'Sign in required.'});
        if(!active()||!Number.isSafeInteger(user)||user<1||!Number.isSafeInteger(version)||version<0)return deny();
        const method=req.method==='HEAD'?'GET':req.method;
        if(Object.keys(req.query).length||req.body!=null&&Object.keys(req.body).length||
           (method!=='GET'&&(!/^[1-9]\d{0,9}$/.test(raw)||Number(raw)>2147483647)))
            return res.status(400).json({message:'Invalid request.'});
        let conn,started=false;
        try{
            conn=await pool.getConnection();
            await conn.beginTransaction();
            started=true;
            // The account lock serializes repeat saves and checks session revocation.
            const [account]=await conn.execute('SELECT user_id FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1 FOR UPDATE',[user,version]);
            if(!account.length||!active())return deny();
            const data=await apply(conn,user,Number(raw),method);
            if(!active())return deny();
            if(!data)return res.status(404).json({message:'Plan unavailable.'});
            await conn.commit();
            started=false;
            return active()?res.json(data):deny();
        }catch{
            return res.status(500).json({message:'Saved plans unavailable.'});
        }finally{
            if(started)try{await conn.rollback();}catch{conn.destroy();conn=null;}
            conn?.release();
        }
    };
}

export function mountBookmarks(app,pool,requireAuth){
    if(process.env.NODE_ENV==='production')return;
    const path='/api/saved-meal-plans';
    app.get(path,protect,requireAuth,handler(pool));
    app.put(path+'/:planId',protect,requireAuth,handler(pool));
    app.delete(path+'/:planId',protect,requireAuth,handler(pool));
}
