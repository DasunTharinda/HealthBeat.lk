
import { mkdir, open, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPORT_STORAGE_DIR = fileURLToPath(
    new URL('../../storage/reports/', import.meta.url)
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png'
};


// Save uploaded medical report

export async function saveReportFile(file) {

    const extension = ALLOWED_TYPES[file?.detectedMime];

    if (
        !extension ||
        extension !== file.detectedExtension ||
        !Buffer.isBuffer(file.buffer) ||
        file.buffer.length === 0 ||
        file.buffer.length > MAX_FILE_SIZE
    ) {
        throw new Error('Invalid report file.');
    }

    await mkdir(REPORT_STORAGE_DIR, {
        recursive: true,
        mode: 0o700
    });

    const filename = `${randomUUID()}.${extension}`;

    const absolutePath = path.join(
        REPORT_STORAGE_DIR,
        filename
    );

    const handle = await open(
        absolutePath,
        'wx',
        0o600
    );

    try {

        await handle.writeFile(file.buffer);
        await handle.close();

    } catch (error) {

        await handle.close().catch(() => {});
        await unlink(absolutePath).catch(() => {});

        throw error;
    }

    return `storage/reports/${filename}`;
}


// Delete stored medical report

export async function deleteReportFile(filePath) {

    const validPath =
        /^storage\/reports\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(pdf|jpg|png)$/;

    if (
        typeof filePath !== 'string' ||
        !validPath.test(filePath)
    ) {
        throw new Error('Invalid report file path.');
    }

    const filename = path.posix.basename(filePath);

    const absolutePath = path.join(
        REPORT_STORAGE_DIR,
        filename
    );

    try {

        await unlink(absolutePath);

        return true;

    } catch (error) {

        if (error.code === 'ENOENT') {
            return false;
        }

        throw error;
    }
}
