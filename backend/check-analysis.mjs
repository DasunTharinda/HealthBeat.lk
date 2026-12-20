import {checkAnalysisSchema} from './src/services/reportAnalysis.js';
let pool;
try {
    if (process.env.NODE_ENV==='production') throw Error('Local only');
    pool=(await import('./src/config/database.js')).default;
    const result=await checkAnalysisSchema(pool);
    console.log('Analysis SQL OK | parameters:',result.parameters,'| all bounds NULL:',result.allBoundsNull);
    console.log('Read-only check complete. No clinical ranges enabled.');
} catch(e) {
    console.error('Check failed:',e.code || (e.message==='Catalogue mismatch'?'Catalogue mismatch':'Check local configuration'));
    process.exitCode=1;
} finally { if(pool) await pool.end(); }
