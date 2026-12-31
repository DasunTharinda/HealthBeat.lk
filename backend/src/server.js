import { mountPatientExplanations } from './routes/patientExplanations.js';
import { mountReviewQueue } from './routes/clinicalReview.js';
import { mountMealDrafts } from './routes/mealDraftRoutes.js';
import { mountExplanations } from './routes/explanationRoutes.js';
import { mountClinicalSummary } from './routes/clinicalSummary.js';
import { mountClinical } from './routes/clinicalRoutes.js';
import { mountBookmarks } from './routes/mealBookmarks.js';
import { mountMealPlans } from './routes/mealPlanRoutes.js';
import { mountAnalysis } from './routes/analysisRoutes.js';
import { mountHistory } from './routes/reportHistory.js';
import express from 'express';
import cookieParser from 'cookie-parser';

import pool from './config/database.js';

import { getHealth } from './health.js';

import authRoutes from './routes/authRoutes.js';

import reportRoutes from './routes/reportRoutes.js';

import {
    createOcrRouter
} from './routes/ocrRoutes.js';

import {
    requireAuth
} from './middleware/authMiddleware.js';

const PORT = process.env.PORT || '5000';

const app = express();

app.disable('x-powered-by');

app.use(express.json({
    limit: '16kb'
}));

app.use(cookieParser());


// Authentication APIs

app.use('/api/auth', authRoutes);


// Laboratory Report Upload APIs

app.use('/api/reports', reportRoutes);


// OCR Preview API - Local development only

if (process.env.NODE_ENV !== 'production') {

    mountHistory(app, pool, requireAuth);
    mountAnalysis(app, pool, requireAuth);
    mountMealPlans(app, pool, requireAuth);
    mountBookmarks(app, pool, requireAuth);
    mountClinical(app, pool, requireAuth);
    mountClinicalSummary(app, pool, requireAuth);
    mountExplanations(app, pool, requireAuth);
    mountMealDrafts(app, pool, requireAuth);
    mountReviewQueue(app, pool, requireAuth);
    mountPatientExplanations(app, pool, requireAuth);
    app.use(
        '/api/reports',
        createOcrRouter(pool, requireAuth)
    );

}


// Health Check API

app.get('/api/health', async (_req, res) => {

    const result = await getHealth(pool);

    res.set('Cache-Control', 'no-store')
       .status(result.status)
       .json(result.body);

});


// 404 Handler

app.use((_req, res) => {

    res.status(404).json({
        error: 'Not found'
    });

});


// Start Backend Server

app.listen(Number(PORT), '127.0.0.1', () => {

    console.log(
        `HealthBeat API: http://127.0.0.1:${PORT}/api/health`
    );

    if (process.env.NODE_ENV !== 'production') {

        console.log(
            'HealthBeat OCR Preview API enabled'
        );

    }

});