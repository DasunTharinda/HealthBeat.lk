export async function checkWorkspace(signal,request=fetch){
 const res=await request('/api/clinical/access',{credentials:'same-origin',cache:'no-store',
    headers:{'X-HealthBeat':'dashboard'},signal});
 if(res.status===401)return {status:401,code:'SIGN_IN_REQUIRED'};
 const data=await res.json().catch(()=>null);
 if(res.status===200 && ['admin','clinical_reviewer'].includes(data?.role))
    return {status:200,role:data.role};
 if(res.status===403 && data?.code==='STAFF_ONLY')return {status:403,code:'STAFF_ONLY'};
 throw Object.assign(Error('Workspace check failed'),{status:res.status});
}
