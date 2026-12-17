import pool from '../config/database.js';
import { saveReportFile, deleteReportFile } from '../utils/reportStorage.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png'];

export async function uploadLabReport(req, res) {
    res.set('Cache-Control', 'no-store');
    const userId = req.user?.user_id;
    const reportType = req.body?.report_type;

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!['FBC', 'FBS'].includes(reportType)) {
        return res.status(400).json({ message: 'Report type must be FBC or FBS.' });
    }
    if (!Buffer.isBuffer(req.file?.buffer)) {
        return res.status(400).json({ message: 'Please select a report file.' });
    }
    if (req.file.buffer.length === 0) {
        return res.status(400).json({ message: 'The report file is empty.' });
    }
    if (req.file.buffer.length > MAX_FILE_SIZE) {
        return res.status(413).json({ message: 'File size must not exceed 5 MB.' });
    }
    if (!allowedMimeTypes.includes(req.file.detectedMime)) {
        return res.status(415).json({ message: 'Only PDF, JPG and PNG files are allowed.' });
    }

    let filePath;
    let result;
    try {
        filePath = await saveReportFile(req.file);
        [result] = await pool.execute(
            `INSERT INTO lab_reports (user_id, report_type, file_path, verification_status)
             VALUES (?, ?, ?, 'Pending')`,
            [userId, reportType, filePath]
        );
    } catch (error) {
        const definiteRejection = !error.fatal && [
            'ER_NO_REFERENCED_ROW_2', 'ER_DATA_TOO_LONG', 'ER_BAD_NULL_ERROR',
            'ER_DUP_ENTRY', 'ER_CHECK_CONSTRAINT_VIOLATED'
        ].includes(error.code);

        if (filePath && definiteRejection) {
            try {
                await deleteReportFile(filePath);
            } catch (cleanupError) {
                console.error('Report cleanup error:', cleanupError.code || 'INTERNAL_ERROR');
            }
        } else if (filePath) {
            // Keep the file if the database may have committed the insert.
            console.error('Report storage reconciliation required.');
        }
        console.error('Report upload error:', error.code || 'INTERNAL_ERROR');
        return res.status(500).json({
            message: 'Unable to upload report. Please try again later.'
        });
    }

    return res.status(201).json({
        message: 'Report uploaded successfully.',
        report: {
            report_id: result.insertId,
            report_type: reportType,
            verification_status: 'Pending'
        }
    });
}
