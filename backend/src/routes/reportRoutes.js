
import express from 'express';
import rateLimit from 'express-rate-limit';

import {
    requireAuth
} from '../middleware/authMiddleware.js';

import {
    uploadReport,
    validateReportFile
} from '../middleware/uploadMiddleware.js';

import {
    uploadLabReport
} from '../controllers/reportController.js';


const router = express.Router();


// Prevent cross-site report uploads in local development

function requireTrustedOrigin(req, res, next) {

    const allowedOrigins = [
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5000'
    ];

    const origin = req.get('Origin');

    if (!allowedOrigins.includes(origin)) {

        return res.status(403).json({
            message: 'Request origin is not allowed.'
        });

    }

    next();

}


// Report upload rate limiter

const reportUploadLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 20,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: 'Too many upload requests. Please try again later.'
    }

});


// POST /api/reports/upload

router.post(

    '/upload',

    requireTrustedOrigin,

    reportUploadLimiter,

    requireAuth,

    uploadReport,

    validateReportFile,

    uploadLabReport

);


export default router;
