// Internal comparison only. The caller must supply a reviewed, applicable
// catalogue row and authenticated report data, never client-provided limits.
const units = new Map([
    ['FBC:WBC','10^9/L'], ['FBC:RBC','10^12/L'], ['FBC:HGB','g/dL'],
    ['FBC:PLT','10^9/L'], ['FBS:FBS','mg/dL']
]);

// mysql2 DECIMAL strings. Compare integer ten-thousandths without rounding.
function scaled(s, pattern) {
    if (typeof s !== 'string' || !pattern.test(s)) return null;
    const [whole, fraction = ''] = s.split('.');
    return BigInt(whole + fraction.padEnd(4, '0'));
}
const reading = s => scaled(s, /^\d{1,8}(?:\.\d{1,4})?$/);
const bound = s => scaled(s, /^\d{1,6}(?:\.\d{1,2})?$/);
const skip = reason => ({status_level:null, reason, interval:null});

export function classifyVerified(row, parameter) {
    if (row?.verification_status !== 'Verified') return skip('NOT_VERIFIED');
    if (!parameter || !Number.isSafeInteger(row.param_id) || row.param_id < 1 ||
        row.param_id !== parameter.param_id || row.report_type !== parameter.report_type ||
        typeof parameter.param_code !== 'string' || typeof row.report_type !== 'string')
        return skip('PARAMETER_MISMATCH');
    const unit = units.get(row.report_type + ':' + parameter.param_code);
    if (!unit) return skip('UNSUPPORTED_PARAMETER');
    if (row.verified_unit !== unit || parameter.unit !== unit) return skip('UNIT_MISMATCH');
    const value = reading(row.verified_value);
    if (value === null || reading(row.verified_value_text) !== value) return skip('INVALID_VALUE');
    if (row.gender !== 'Male' && row.gender !== 'Female') return skip('NO_APPLICABLE_RANGE');
    const prefix = row.gender.toLowerCase();
    const min = parameter[prefix + '_min'];
    const max = parameter[prefix + '_max'];
    if (min == null || max == null) return skip('MISSING_RANGE');
    const lo = bound(min), hi = bound(max);
    if (lo === null || hi === null || lo >= hi) return skip('INVALID_RANGE');
    return {
        status_level: value < lo ? 'Low' : value > hi ? 'High' : 'Normal',
        reason:null, interval:{min,max,unit}
    };
}
