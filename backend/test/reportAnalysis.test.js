import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readAnalysis,checkAnalysisSchema} from '../src/services/reportAnalysis.js';

function setup(t){
    const db=new DatabaseSync(':memory:');
    t.after(()=>db.close());
    db.exec(`
    CREATE TABLE users(user_id,gender,auth_version,is_email_verified);
    CREATE TABLE lab_reports(report_id,user_id,report_type,verification_status,verified_at);
    CREATE TABLE report_values(value_id,report_id,report_type,param_id,verified_value TEXT,
        verified_value_text,verified_unit,ocr_page,ocr_line);
    CREATE TABLE lab_parameters(param_id,report_type,param_code,unit,male_min,male_max,female_min,female_max);
    INSERT INTO users VALUES(1,'Male',2,1),(2,'Female',2,1);
    INSERT INTO lab_reports VALUES(1,1,'FBS','Verified','today'),(2,1,'FBC','Verified','today');
    INSERT INTO lab_parameters VALUES (1,'FBS','FBS','mg/dL',NULL,NULL,NULL,NULL),
        (2,'FBC','WBC','10^9/L',NULL,NULL,NULL,NULL),(3,'FBC','RBC','10^12/L',NULL,NULL,NULL,NULL),
        (4,'FBC','HGB','g/dL',NULL,NULL,NULL,NULL),(5,'FBC','PLT','10^9/L',NULL,NULL,NULL,NULL);
    INSERT INTO report_values VALUES (1,1,'FBS',1,'98.5000','98.50','mg/dL',1,4),
        (2,2,'FBC',2,'7.5','7.50','10^9/L',1,4),(3,2,'FBC',3,'4.8','4.80','10^12/L',1,5),
        (4,2,'FBC',4,'14.2','14.20','g/dL',1,6),(5,2,'FBC',5,'250','250','/µL',1,7);`);
    const auth={user:{user_id:1},authVersion:2,authExpiresAt:Date.now()+60000};
    const pool={async execute(sql,args=[]){
        assert.match(sql,/^SELECT /);
        return [db.prepare(sql).all(...args)];
    }};
    return {db,pool,auth,read:(id=1)=>readAnalysis(pool,auth,id)};
}
test('catalogue',async t=>assert.deepEqual(await checkAnalysisSchema(setup(t).pool),{parameters:5,allBoundsNull:5}));
test('catalogue unit mismatch',async t=>{
    const {db,pool}=setup(t);
    db.exec("UPDATE lab_parameters SET unit='other' WHERE param_id=1");
    await assert.rejects(checkAnalysisSchema(pool),/Catalogue mismatch/);
});
test('missing ranges preserve decimals without profile disclosure',async t=>{
    assert.deepEqual((await setup(t).read()).readings,[{code:'FBS',unit:'mg/dL',value:'98.50',
        status_level:null,interval:null,reason:'MISSING_RANGE'}]);
});
test('FBC order and alternate platelet scale',async t=>{
    const r=await setup(t).read(2);
    assert.deepEqual(r.readings.map(x=>x.code),['WBC','RBC','HGB','PLT']);
    assert.equal(r.readings[3].reason,'UNIT_MISMATCH');
});
test('populating bounds alone never enables results',async t=>{
    const {db,read}=setup(t);
    db.exec('UPDATE lab_parameters SET male_min=1,male_max=2');
    const [x]=(await read()).readings;
    assert.deepEqual([x.status_level,x.interval,x.reason],[null,null,'UNREVIEWED_RANGE']);
});
for(const [label,sql,id] of [
    ['pending',"UPDATE lab_reports SET verification_status='Pending'",1],
    ['no confirmation','UPDATE lab_reports SET verified_at=NULL',1],
    ['different owner','UPDATE lab_reports SET user_id=2',1],
    ['revoked','UPDATE users SET auth_version=3',1],
    ['unverified account','UPDATE users SET is_email_verified=0',1],
    ['partial FBC','DELETE FROM report_values WHERE param_id=4',2],
    ['wrong type',"UPDATE report_values SET report_type='FBC'",1]
])test(label,async t=>{const {db,read}=setup(t);db.exec(sql);assert.equal(await read(id),null);});
test('invalid id',async t=>assert.equal(await setup(t).read('1'),null));
test('expired during query',async t=>{
    const {auth,pool,read}=setup(t);
    const execute=pool.execute;
    pool.execute=(...args)=>{auth.authExpiresAt=0;return execute(...args);};
    assert.equal(await read(),null);
});
