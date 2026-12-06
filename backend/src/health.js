// The dependency is injected so that the endpoint logic can be tested without a database.
export async function getHealth(pool) {
  try {
    await pool.query('SELECT 1');
    return {status:200,body:{service:'HealthBeat.lk',database:'connected'}};
  } catch {
    return {status:503,body:{service:'HealthBeat.lk',database:'unavailable'}};
  }
}
