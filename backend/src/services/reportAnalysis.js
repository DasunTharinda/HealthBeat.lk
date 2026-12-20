import {classifyVerified} from './referenceRange.js';

const query = `SELECT r.report_type, r.verification_status, u.gender,
    v.param_id, CAST(v.verified_value AS CHAR) AS verified_value,
    v.verified_value_text, v.verified_unit, p.param_code, p.unit,
    CAST(p.male_min AS CHAR) AS male_min, CAST(p.male_max AS CHAR) AS male_max,
    CAST(p.female_min AS CHAR) AS female_min, CAST(p.female_max AS CHAR) AS female_max
    FROM lab_reports r
    JOIN users u ON u.user_id=r.user_id
    JOIN report_values v ON v.report_id=r.report_id AND v.report_type=r.report_type
    JOIN lab_parameters p ON p.param_id=v.param_id AND p.report_type=v.report_type
    WHERE r.user_id=? AND u.auth_version=? AND u.is_email_verified=1
      AND r.report_id=? AND r.verification_status='Verified' AND r.verified_at IS NOT NULL
    ORDER BY v.ocr_page,v.ocr_line,v.value_id`;

// No approved, population-specific reference dataset is installed in phase 4.2.
// Keep classification disabled for populated but unreviewed catalogue entries.
function evaluate(row) {
    const result = classifyVerified(row,row);
    return result.status_level === null ? result :
        {status_level:null,interval:null,reason:'UNREVIEWED_RANGE'};
}

// Pass only authentication middleware context and a parsed integer report ID.
export async function readAnalysis(pool, auth, reportId) {
    const uid = auth?.user?.user_id;
    const version = auth?.authVersion;
    const active = () => Number.isSafeInteger(auth?.authExpiresAt) && Date.now()<auth.authExpiresAt;
    if (!Number.isSafeInteger(uid) || uid<1 || !Number.isSafeInteger(version) || version<0 ||
        !Number.isSafeInteger(reportId) || reportId<1 || reportId>2147483647 || !active()) return null;
    const [rows] = await pool.execute(query,[uid,version,reportId]);
    if (!active() || !rows.length) return null;
    const type = rows[0].report_type;
    const expected = type==='FBC' ? ['WBC','RBC','HGB','PLT'] : type==='FBS' ? ['FBS'] : [];
    if (rows.length!==expected.length || !expected.every(code=>rows.some(
        r=>r.param_code===code && r.report_type===type && r.verification_status==='Verified'
    ))) return null;
    return {report_id:reportId,report_type:type,readings:rows.map(r=>({
        code:r.param_code,value:r.verified_value_text,unit:r.verified_unit,...evaluate(r)
    }))};
}

export async function checkAnalysisSchema(pool) {
    await pool.execute(query+' LIMIT 0',[0,0,0]);
    const [rows] = await pool.execute(`SELECT report_type,param_code,unit,
        male_min,male_max,female_min,female_max FROM lab_parameters
        WHERE (report_type='FBC' AND param_code IN ('WBC','RBC','HGB','PLT'))
        OR (report_type='FBS' AND param_code='FBS') ORDER BY param_code`);
    const expected=['FBS:FBS:mg/dL','FBC:HGB:g/dL','FBC:PLT:10^9/L','FBC:RBC:10^12/L','FBC:WBC:10^9/L'];
    const keys=rows.map(r=>[r.report_type,r.param_code,r.unit].join(':'));
    if (keys.length!==5 || !expected.every(k=>keys.includes(k))) throw Error('Catalogue mismatch');
    const missing=rows.filter(r=>[r.male_min,r.male_max,r.female_min,r.female_max].every(v=>v===null));
    return {parameters:rows.length,allBoundsNull:missing.length};
}
