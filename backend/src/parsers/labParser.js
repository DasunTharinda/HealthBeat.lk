// Candidate extraction only. Never infer units, repair digits or assign clinical status.
const tests = {
    FBS: ['FBS', /^(?:mg\/dl|mmol\/l)$/i],
    WBC: ['FBC', /^(?:10\^9\/L|10\^3\/[uµμ]L|\/[uµμ]L)$/i],
    RBC: ['FBC', /^(?:10\^12\/L|10\^6\/[uµμ]L)$/i],
    HGB: ['FBC', /^g\/(?:dl|l)$/i],
    PLT: ['FBC', /^(?:10\^9\/L|10\^3\/[uµμ]L|\/[uµμ]L)$/i]
};
const labels = /^(FBS|Fasting Blood Sugar|Fasting Blood Glucose|WBC|RBC|HGB|HB|Haemoglobin|Hemoglobin|PLT|Platelets)\b/i;
const reading = /^(?:[:=]\s*)?(\d{1,8}(?:\.\d{1,4})?)(?:\s*([a-zA-Zµμ/][a-zA-Zµμ/]*|10\^\d{1,2}\/[uµμ]?L))?$/i;

export function extractLabCandidates(type, pages) {
    if (!['FBC','FBS'].includes(type) || !Array.isArray(pages)) throw new TypeError('Invalid report.');
    const candidates = [];
    const uncertainUnits = [];
    const warnings = new Set();
    const seen = new Set();
    let mismatch = false;
    for (const [i,page] of pages.entries()) {
        const lines = page.text.split(/\r\n?|\n/);
        for (const [j,raw] of lines.entries()) {
            const line = raw.trim().replace(/[ \t]+/g,' ');
            if (!line || line.length > 250) continue;
            const heading = line.match(/^(?:report type\s*:\s*)?(FBC|FBS|Full Blood Count|Fasting Blood Sugar|Fasting Blood Glucose)(?:\s*\((?:FBC|FBS)\))?$/i);
            if (heading) {
                if ((/^(FBC|Full)/i.test(heading[1]) ? 'FBC' : 'FBS') !== type) mismatch = true;
                continue;
            }
            const label = line.match(labels)?.[1].toUpperCase();
            if (!label) continue;
            const code = label.startsWith('FASTING') ? 'FBS' : label.startsWith('H') ? 'HGB'
                : label === 'PLATELETS' ? 'PLT' : label;
            const [family, units] = tests[code];
            const rest = line.slice(label.length).trim();
            const match = /\d10\^/.test(rest) ? null : rest.match(reading);
            // A separate numeric token plus a damaged unit can be shown for
            // review only. Never convert an OCR guess into a valid unit.
            if (!match && ['WBC','RBC','PLT'].includes(code)) {
                const parts = rest.match(/^(?:[:=]\s*)?(\d{1,8}(?:\.\d{1,4})?)\s+(10[0-9A-Za-z"'“”^]{1,4}\/L)$/i);
                if (parts) {
                    if (type !== family) { mismatch = true; continue; }
                    if (seen.has(code)) warnings.add('Multiple '+code+' readings. Check each source line.');
                    seen.add(code);
                    if (uncertainUnits.length < 100) {
                        uncertainUnits.push({code, value:parts[1], unit:null, rawUnit:parts[2],
                            page:i+1, line:j+1, requiresManualReview:true});
                    } else warnings.add('Some uncertain rows omitted. Check the original.');
                    warnings.add('Check highlighted units against the original report. No unit was inferred.');
                    continue;
                }
            }
            if (!match) {
                if (/\d/.test(rest)) warnings.add('Skipped ambiguous line on page '+(i+1)+', line '+(j+1)+'.');
                continue;
            }
            if (family !== type) { mismatch = true; continue; }
            const [,value,unit] = match;
            if (unit && !units.test(unit)) {
                warnings.add('Check the unit for '+code+'. Line skipped.');
                continue;
            }
            if (seen.has(code)) warnings.add('Multiple '+code+' readings. Check each source line.');
            seen.add(code);
            if (!unit) warnings.add('Missing unit for '+code+'.');
            if (candidates.length < 100) {
                candidates.push({code, value, unit:unit || null, page:i+1, line:j+1});
            } else warnings.add('Preview limited to 100 readings.');
        }
    }
    if (mismatch) {
        warnings.add('Possible report type mismatch. Check the original and selected type.');
        candidates.length = 0;
        uncertainUnits.length = 0;
    }
    return { candidates, uncertainUnits, warnings:[...warnings], requiresManualReview:true };
}
