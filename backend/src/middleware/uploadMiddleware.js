import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        // Allow exactly 5 MiB even if the parser signals a limit at equality.
        fileSize: MAX_FILE_SIZE + 1,
        files: 1,
        fields: 5,
        fieldSize: 1024,
        parts: 6
    }
}).single('report');

function rejectOversize(res) {
    return res.status(413).json({ message: 'File size must not exceed 5 MB.' });
}

export function uploadReport(req, res, next) {
    res.set('Cache-Control', 'no-store');
    if (!req.is('multipart/form-data')) {
        return res.status(415).json({ message: 'Multipart form data is required.' });
    }
    upload(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') return rejectOversize(res);
            return res.status(400).json({ message: 'Invalid report upload request.' });
        }
        if (error) {
            return res.status(400).json({ message: 'Unable to process uploaded file.' });
        }
        if (req.file?.buffer?.length > MAX_FILE_SIZE) return rejectOversize(res);
        return next();
    });
}

export async function validateReportFile(req, res, next) {
    if (!Buffer.isBuffer(req.file?.buffer)) {
        return res.status(400).json({ message: 'Please select a report file.' });
    }
    if (req.file.buffer.length === 0) {
        return res.status(400).json({ message: 'The report file is empty.' });
    }
    if (req.file.buffer.length > MAX_FILE_SIZE) return rejectOversize(res);

    let detectedType;
    try {
        detectedType = await fileTypeFromBuffer(req.file.buffer);
    } catch {
        return res.status(415).json({ message: 'Unable to determine the report file type.' });
    }
    if (!detectedType || !ALLOWED_FILE_TYPES.has(detectedType.mime)) {
        return res.status(415).json({ message: 'Only PDF, JPG and PNG files are allowed.' });
    }
    if (req.file.mimetype !== detectedType.mime) {
        return res.status(415).json({ message: 'File content does not match its declared type.' });
    }
    req.file.detectedMime = detectedType.mime;
    req.file.detectedExtension = detectedType.ext;
    return next();
}
