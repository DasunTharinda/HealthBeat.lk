// Metadata and aggregate counts only. Do not print identities or content.
const required={
 users:'user_id role auth_version is_email_verified',
 lab_parameters:'param_id param_code report_type',
 parameter_explanations:'explanation_id param_id status_level explanation_en explanation_si explanation_ta validated_by validation_status validated_at',
 meal_plans:'plan_id condition_type title_en title_si title_ta summary_en summary_si summary_ta validated_by validation_status validated_at',
 meal_items:'item_id plan_id meal_slot guidance_type food_desc_en food_desc_si food_desc_ta portion_note_en portion_note_si portion_note_ta'
};
let pool;
try{
 if(process.env.NODE_ENV==='production')throw Error('Local development only');
 pool=(await import('./src/config/database.js')).default;
 const [columns]=await pool.execute(`SELECT TABLE_NAME AS tbl,COLUMN_NAME AS col,COLUMN_TYPE AS typ
 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
 AND TABLE_NAME IN ('users','lab_parameters','parameter_explanations','meal_plans','meal_items')
 ORDER BY ORDINAL_POSITION`);
 let ok=true;
 for(const [table,names] of Object.entries(required)){
   const rows=columns.filter(r=>r.tbl===table);
   const missing=names.split(' ').filter(n=>!rows.some(r=>r.col===n));
   console.log(table,missing.length?'missing '+missing.join(', '):'required columns present');
   if(missing.length)ok=false;
   for(const r of rows)if(['role','validation_status','status_level','validated_by'].includes(r.col))console.log(' ',r.col,r.typ);
   if(table==='parameter_explanations')console.log(' columns',rows.map(r=>r.col).join(', '));
 }
 if(!ok){process.exitCode=1;console.log('Review schema differences. No changes made.');}
 else{
   for(const [table,key] of [['users','role'],['parameter_explanations','validation_status'],['meal_plans','validation_status']]){
     const [rows]=await pool.execute('SELECT '+key+' AS label,COUNT(*) AS total FROM '+table+' GROUP BY '+key);
     console.log(table,rows.map(r=>r.label+'='+r.total).join(', ')||'0 rows');
   }
   console.log('Read-only inventory complete. No approval or role changes.');
 }
}catch(e){
 console.error('Inventory failed.',/^[A-Z0-9_]+$/.test(e.code||'')?e.code:'Check local configuration.');
 process.exitCode=1;
}finally{if(pool)await pool.end();}
