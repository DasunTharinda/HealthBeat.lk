import test from 'node:test';
import assert from 'node:assert/strict';
import {createVerification} from '../src/services/verification.js';
import {extractLabCandidates} from '../src/parsers/labParser.js';

function setup(type='FBC'){
    const bytes=Buffer.from('synthetic');
    const report={report_type:type,file_path:'demo.png',verification_status:'Pending'};
    const req={user:{user_id:3},authVersion:4,authExpiresAt:Date.now()+60000,params:{reportId:'9'}};
    const data=extractLabCandidates(type,[{text:type==='FBC'?
      'WBC 7.50 10"9/L\nRBC 4.80 10M2/L\nHGB 14.20 g/dL\nPLT 250 1079/L':'FBS 95 mg/dL'}]);
    const log={writes:[],commits:0,rollbacks:0,releases:0,owner:true,bytes};
    const db={
      async beginTransaction(){},
      async execute(sql,args){
        if((sql.match(/\?/g)||[]).length!==args.length)throw Error('SQL parameters');
        if(sql.includes('JOIN users')){
          assert.match(sql,/r.user_id=\? AND u.auth_version=\?.*FOR UPDATE/);
          assert.deepEqual(args,[9,3,4]);
          return [log.owner?[report]:[]];
        }
        if(sql.startsWith('SELECT value_id'))return [log.existing||[]];
        if(sql.startsWith('INSERT')){
          if(log.writes.length===log.failAt) throw Error('private DB details');
          log.writes.push(args);
          return [{affectedRows:log.noParam?0:1}];
        }
        assert.match(sql,/UPDATE lab_reports.*verified_at/s);
        assert.deepEqual(args,[9,3]);
        return [{affectedRows:log.stale?0:1}];
      },
      async commit(){log.commits++;},
      async rollback(){log.rollbacks++;},
      release(){log.releases++;}
    };
    const api=createVerification({getConnection:async()=>db},async()=>({bytes:log.bytes}));
    const ticket=api.issue(req,report,data,bytes);
    const choice={WBC:'10^9/L',RBC:'10^12/L',PLT:'10^9/L'};
    req.body={ticket,rows:[...data.candidates,...data.uncertainUnits].map(s=>({
      code:s.code,value:s.value,unit:s.unit||choice[s.code],checked:true}))};
    return {api,req,log,report,data};
}
test('report 9 keeps raw unit, trailing zeros and corrected value separately',async()=>{
    const {api,req,log}=setup();
    req.body.rows.find(v=>v.code==='WBC').value='7.5012';
    assert.equal(await api.save(req),201);
    assert.equal(log.writes.length,4);
    assert.deepEqual(log.writes.find(v=>v[9]==='WBC'),[9,'7.50','7.5012','7.50','7.5012','10"9/L','10^9/L',1,1,'WBC','FBC']);
    assert.equal(await api.save(req),409);
    assert.equal(log.commits,1);
    assert.equal(log.releases,1);
});
test('FBS with a selected alternative unit is stored without conversion',async()=>{
    const {api,req,log}=setup('FBS');
    Object.assign(req.body.rows[0],{value:'5.0000',unit:'mmol/L'});
    assert.equal(await api.save(req),201);
    assert.deepEqual(log.writes[0].slice(1,7),['95','5.0000','95','5.0000','mg/dL','mmol/L']);
});
for(const [name,mutate,status] of [
 ['missing checkbox',x=>x.req.body.rows[0].checked=false,422],
 ['invalid unit',x=>x.req.body.rows[0].unit='unknown',422],
 ['too many decimals',x=>x.req.body.rows[0].value='1.23456',422],
 ['client supplied raw data',x=>x.req.body.rows[0].raw='1',422],
 ['duplicate',x=>x.req.body.rows[0]=x.req.body.rows[1],422],
 ['partial',x=>x.req.body.rows.pop(),422],
 ['wrong account',x=>x.req.user.user_id=8,404],
 ['wrong report',x=>x.req.params.reportId='10',404],
 ['expired session',x=>x.req.authExpiresAt=0,401],
 ['invalid ticket',x=>x.req.body.ticket='no',409],
 ['revoked or not owner',x=>x.log.owner=false,404],
 ['file changed',x=>x.log.bytes=Buffer.from('other'),409],
 ['already verified',x=>x.report.verification_status='Verified',409],
 ['prior data',x=>x.log.existing=[{}],409],
 ['missing parameter',x=>x.log.noParam=true,500],
 ['second insert fails',x=>x.log.failAt=1,500],
 ['conditional update lost',x=>x.log.stale=true,409]
]) test(name,async()=>{
    const x=setup();
    mutate(x);
    assert.equal(await x.api.save(x.req),status);
    assert.equal(x.log.commits,0);
    assert.equal(x.log.rollbacks,x.log.releases);
    if(status===500||x.log.stale)assert.equal(x.log.rollbacks,1);
});
test('partial OCR cannot authorize a complete report',()=>{
    const x=setup();
    x.data.uncertainUnits.pop();
    assert.equal(x.api.issue(x.req,x.report,x.data,x.log.bytes),null);
});
