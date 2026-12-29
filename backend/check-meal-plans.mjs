import {listMealPlans} from './src/services/mealPlans.js';
let pool;
try {
    if(process.env.NODE_ENV==='production') throw Error();
    pool=(await import('./src/config/database.js')).default;
    const [[counts]]=await pool.execute(`SELECT
      (SELECT COUNT(*) FROM meal_plans) AS plans,
      (SELECT COUNT(*) FROM meal_items) AS items,
      (SELECT COUNT(*) FROM user_saved_meal_plans) AS bookmarks`);
    const visible=await listMealPlans(pool);
    console.log('Meal SQL OK | plans:',counts.plans,'| items:',counts.items,'| saved:',counts.bookmarks);
    console.log('Eligible plans:',visible.length,'| Read-only check complete.');
} catch(e){
    console.error('Meal SQL check failed.', /^[A-Z0-9_]+$/.test(e.code||'')?e.code:'Check local configuration.');
    process.exitCode=1;
} finally {if(pool) await pool.end();}
