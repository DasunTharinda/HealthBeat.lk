// Call after requireAuth. Staff workspace access alone never authorizes publication.
export async function contentAccess(db,req){
    const id=req.user?.user_id;
    const version=req.authVersion;
    const active=()=>Number.isSafeInteger(req.authExpiresAt)&&Date.now()<req.authExpiresAt;
    if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(version)||version<0||!active())
        return {status:401};
    const [rows]=await db.execute(
        'SELECT role FROM users WHERE user_id=? AND auth_version=? AND is_email_verified=1',
        [id,version]);
    if(!active()||rows.length!==1)return {status:401};
    const role=rows[0].role;
    if(role!=='admin'&&role!=='clinical_reviewer')return {status:403};
    return {status:200,actorId:id,role};
}
