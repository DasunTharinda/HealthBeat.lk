import { extractLabCandidates } from '../parsers/labParser.js';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { readStoredReport, runPreview } from '../services/ocrPreview.js';

const origins = new Set(['http://127.0.0.1:5173', 'http://localhost:5173',
    'http://127.0.0.1:5000', 'http://localhost:5000']);
const query = `SELECT r.file_path, r.report_type, r.verification_status FROM lab_reports r
    JOIN users u ON u.user_id = r.user_id
    WHERE r.report_id = ? AND r.user_id = ? AND u.auth_version = ?
    AND u.is_email_verified = 1 LIMIT 1`;

import { createVerification } from '../services/verification.js';
export function createOcrRouter(pool, requireAuth, read = readStoredReport, run = runPreview) {
    const router = express.Router();
    let busy = false;
    const verification = createVerification(pool,read);
    const saveLimit = rateLimit({windowMs:60000,limit:12,legacyHeaders:false});
    router.post('/:reportId/verify', (req,res,next)=>{
        res.set('Cache-Control','no-store');
        if(!origins.has(req.get('origin'))) return res.sendStatus(403);
        if(!req.is('application/json')) return res.sendStatus(415);
        next();
    },saveLimit,requireAuth,async (req,res)=>{
        const status = await verification.save(req);
        return res.status(status).json(status===201 ?
            {report_id:Number(req.params.reportId),verification_status:'Verified'} :
            {message:'Verification unavailable.'});
    });
    const limit = rateLimit({ windowMs: 60000, limit: 6, legacyHeaders: false,
        message: { message: 'Too many OCR requests.' } });
    router.post('/:reportId/ocr', (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        if (!origins.has(req.get('origin'))) return res.status(403).json({ message: 'Origin denied.' });
        next();
    }, limit, requireAuth, async (req, res) => {
        const id = req.params.reportId;
        const uid = req.user?.user_id;
        const active = () => Number.isInteger(uid) && uid > 0 &&
            Number.isInteger(req.authVersion) && Date.now() < req.authExpiresAt;
        const denied = () => res.status(401).json({ message: 'Please log in again.' });
        const missing = () => res.status(404).json({ message: 'Report unavailable.' });
        if (!active()) return denied();
        if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647)
            return res.status(400).json({ message: 'Invalid report ID.' });
        if (busy) return res.status(503).json({ message: 'OCR busy. Try again later.' });
        busy = true;
        try {
            const lookup = async () => (await pool.execute(query, [Number(id), uid, req.authVersion]))[0][0];
            const report = await lookup();
            if (!report) return missing();
            let input;
            try { input = await read(report.file_path); }
            catch { return res.status(422).json({ message: 'Stored file unavailable or unsupported.' }); }
            let pages;
            try { pages = await run(input); }
            catch (err) {
                if (err.message === 'timeout') return res.status(504).json({ message: 'OCR timed out.' });
                if (err.message === 'worker') return res.status(503).json({ message: 'OCR worker unavailable.' });
                return res.status(422).json({ message: 'Unable to process report.' });
            }
            const current = await lookup();
            if (!active()) return denied();
            if (!current || current.file_path !== report.file_path || current.report_type !== report.report_type)
                return missing();
            const data = extractLabCandidates(report.report_type,pages);
            const ticket = verification.issue(req,current,data,input.bytes);
            return res.json({ticket, verification_status:current.verification_status, report_id: Number(id), report_type: report.report_type,
                ...data, pages });
        } catch {
            return res.status(500).json({ message: 'OCR preview unavailable.' });
        } finally { busy = false; }
    });
    return router;
}
