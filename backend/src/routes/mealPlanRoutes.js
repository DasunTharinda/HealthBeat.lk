import {listMealPlans,getMealPlan} from '../services/mealPlans.js';

function protect(req,res,next){
    res.set('Cache-Control','private, no-store');
    const site=req.get('Sec-Fetch-Site');
    if(req.get('X-HealthBeat')!=='dashboard'||(site && site!=='same-origin'))
        return res.status(403).json({message:'Request denied.'});
    return next();
}

function active(req){
    return Number.isSafeInteger(req.user?.user_id) && req.user.user_id>0 &&
        Number.isSafeInteger(req.authVersion) && req.authVersion>=0 &&
        Number.isSafeInteger(req.authExpiresAt) && Date.now()<req.authExpiresAt;
}

function read(pool,detail){
    return async (req,res)=>{
        const deny=()=>res.status(401).json({message:'Sign in required.'});
        if(!active(req))return deny();
        const query=req.query;
        const {lang='en',condition}=query;
        const id=req.params.planId;
        if(Object.keys(query).some(k=>k!=='lang' && (detail||k!=='condition')) ||
           !['en','si','ta'].includes(lang) ||
           (condition!==undefined && !['High_Blood_Sugar','High_Cholesterol','Both'].includes(condition)) ||
           (detail && (typeof id!=='string'||!/^[1-9]\d{0,9}$/.test(id)||Number(id)>2147483647)))
            return res.status(400).json({message:'Invalid meal plan request.'});
        try {
            const result=detail?await getMealPlan(pool,Number(id),lang):
                await listMealPlans(pool,{lang,condition});
            if(!active(req))return deny();
            if(result===null)return res.status(404).json({message:'Meal plan unavailable.'});
            return res.json(detail?{lang,plan:result}:{lang,plans:result});
        }catch{
            return res.status(500).json({message:'Could not load meal plans.'});
        }
    };
}

export function mountMealPlans(app,pool,requireAuth){
    if(process.env.NODE_ENV==='production')return;
    app.get('/api/meal-plans',protect,requireAuth,read(pool,false));
    app.get('/api/meal-plans/:planId',protect,requireAuth,read(pool,true));
}
