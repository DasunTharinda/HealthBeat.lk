import express from 'express';
import cookieParser from 'cookie-parser';

import pool from './config/database.js';

import { getHealth } from './health.js';

import authRoutes from './routes/authRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

const PORT = process.env.PORT || '5000';

const app = express();

app.disable('x-powered-by');

app.use(express.json({ limit: '16kb' }));

app.use(cookieParser());

// Authentication APIs

app.use('/api/auth', authRoutes);

// Laboratory Report APIs

app.use('/api/reports', reportRoutes);

// Health Check API

app.get('/api/health', async (_req, res) => {

    const result = await getHealth(pool);

    res.set('Cache-Control', 'no-store')
       .status(result.status)
       .json(result.body);

});

// 404 handler

app.use((_req, res) => {

    res.status(404).json({
        error: 'Not found'
    });

});

// Start backend server

app.listen(Number(PORT), '127.0.0.1', () => {

    console.log(
        `HealthBeat API: http://127.0.0.1:${PORT}/api/health`
    );

});
