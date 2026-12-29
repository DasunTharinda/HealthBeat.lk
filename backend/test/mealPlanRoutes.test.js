import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMealPlans} from '../src/routes/mealPlanRoutes.js';

function routes(production=false){
    const map=new Map();
    const calls=[];
    const pool={async execute(sql,params){calls.push(params);return [[]];}};
    const auth=(req,res,next)=>req.user?next():res.status(401).json({});
    const previous=process.env.NODE_ENV;
    try{
        process.env.NODE_ENV=production?'production':'test';
        mountMealPlans({get:(path,...handlers)=>map.set(path,handlers)},pool,auth);
    }finally{
        if(previous===undefined)delete process.env.NODE_ENV;
        else process.env.NODE_ENV=previous;
    }
    async function request({id,query={},site='same-origin',header='dashboard',user={user_id:1},expiry=Date.now()+60000}={}){
        const [guard,middleware,read]=map.get('/api/meal-plans'+(id===undefined?'':'/:planId'));
        assert.equal(middleware,auth);
        const req={query,params:{planId:id},user,authVersion:1,authExpiresAt:expiry,
            get:k=>({'Sec-Fetch-Site':site,'X-HealthBeat':header})[k]};
        const res={code:200,set(k,v){this[k]=v;},status(n){this.code=n;return this;},json(data){this.body=data;}};
        await guard(req,res,()=>middleware(req,res,()=>read(req,res)));
        assert.equal(res['Cache-Control'],'private, no-store');
        return res;
    }
    return {map,calls,pool,request};
}
test('Production has no preview routes',()=>assert.equal(routes(true).map.size,0));
test('Empty catalogue returns 200',async()=>{
    const r=await routes().request();
    assert.equal(r.code,200);
    assert.deepEqual(r.body,{lang:'en',plans:[]});
});
test('Exact combined category and Sinhala',async()=>{
    const {calls,request}=routes();
    assert.deepEqual((await request({query:{condition:'Both',lang:'si'}})).body,{lang:'si',plans:[]});
    assert.deepEqual(calls,[['Both']]);
});
test('Missing or withheld plan returns 404',async()=>{
    const {calls,request}=routes();
    assert.equal((await request({id:'7'})).code,404);
    assert.deepEqual(calls,[[7]]);
});
test('Detail returns only selected language',async()=>{
    const {pool,request}=routes();
    pool.execute=async()=>[[{plan_id:7,condition_type:'Both',title_en:'A',title_si:'ආ',title_ta:'அ',
        summary_en:'B',summary_si:'ඇ',summary_ta:'ஆ',item_id:9,meal_slot:'Dinner',
        guidance_type:'Limit',food_desc_en:'C',food_desc_si:'ඉ',food_desc_ta:'இ'}]];
    const {body}=await request({id:'7',query:{lang:'ta'}});
    assert.equal(body.plan.title,'அ');
    assert.equal(body.plan.items[0].food_desc,'இ');
    assert.equal(body.plan.title_en,undefined);
});
for(const [name,options,status] of [
    ['No login',{user:null},401],['Expired',{expiry:0},401],['Cross-site',{site:'cross-site'},403],
    ['No dashboard header',{header:''},403],['Zero',{id:'0'},400],['Overflow',{id:'2147483648'},400],
    ['Noninteger',{id:'2.5'},400],['Bad language',{query:{lang:'fr'}},400],
    ['Duplicate language',{query:{lang:['si','ta']}},400],['Invalid category',{query:{condition:'all'}},400],
    ['Detail category',{id:'1',query:{condition:'Both'}},400],['Client status',{query:{validation_status:'Draft'}},400]
])test(name,async()=>{
    const {calls,request}=routes();
    assert.equal((await request(options)).code,status);
    assert.equal(calls.length,0);
});
test('Database errors are hidden',async()=>{
    const {pool,request}=routes();
    pool.execute=async()=>{throw Error('private');};
    const r=await request();
    assert.equal(r.code,500);
    assert.deepEqual(r.body,{message:'Could not load meal plans.'});
});
test('Expiry during read',async t=>{
    const {pool,request}=routes();
    t.mock.method(Date,'now',()=>100);
    pool.execute=async()=>{Date.now.mock.mockImplementation(()=>201);return [[]];};
    assert.equal((await request({expiry:200})).code,401);
});
