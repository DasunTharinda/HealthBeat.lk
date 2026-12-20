const counts = ['10^9/L','10^3/µL','/µL'];
export const units = {WBC:counts, PLT:counts, RBC:['10^12/L','10^6/µL'], HGB:['g/dL','g/L'], FBS:['mg/dL','mmol/L']};
const normalize = s => s.toLowerCase().replace(/[µμ]/g,'u');
export function prepare(data,id) {
  if (String(data.report_id)!==id || !['FBC','FBS'].includes(data.report_type) ||
      ![data.pages,data.warnings,data.candidates,data.uncertainUnits].every(Array.isArray)) throw Error();
  return [...data.candidates,...data.uncertainUnits].sort((a,b)=>a.page-b.page || a.line-b.line).map(source=>{
    const {code,unit}=source;
    if (!Object.hasOwn(units,code) || (code==='FBS')!==(data.report_type==='FBS')) throw Error();
    const choice = !source.rawUnit && unit && units[code].find(u=>normalize(u)===normalize(unit));
    return {source,value:source.value,unit:choice||'',checked:false};
  });
}
export function valid(row) {
  return /^\d{1,8}(\.\d{1,4})?$/.test(row.value) && units[row.source.code].includes(row.unit);
}
export function change(row,patch) {
  return {...row,...patch,checked:patch.checked===true && valid(row) && !('value' in patch || 'unit' in patch)};
}
export function ready(rows) {
  return rows.length>0 && rows.every(r=>r.checked && valid(r)) &&
    new Set(rows.map(r=>r.source.code)).size===rows.length;
}
