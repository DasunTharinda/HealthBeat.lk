import express from 'express';
import mysql from 'mysql2/promise';
import {getHealth} from './health.js';
const {DB_HOST='127.0.0.1',DB_PORT='3306',DB_USER,DB_PASSWORD,DB_NAME='healthbeat',PORT='5000'}=process.env;
if (!DB_USER || !DB_PASSWORD) throw new Error('Set DB_USER and DB_PASSWORD in backend/.env.');
const pool = mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    connectionLimit: 5,
    connectTimeout: 4000,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: DB_HOST === '127.0.0.1'
});
const app = express();
app.disable('x-powered-by');
app.get('/api/health',async (_req,res)=>{const result=await getHealth(pool);res.set('Cache-Control','no-store').status(result.status).json(result.body);});
app.use((_req,res)=>res.status(404).json({error:'Not found'}));
app.listen(Number(PORT),'127.0.0.1',()=>console.log(`HealthBeat API: http://127.0.0.1:${PORT}/api/health`));
