import { fork } from 'node:child_process';
import { lstat, open } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const reports = fileURLToPath(new URL('../../storage/reports/', import.meta.url));
const allowed = /^(?:(?:backend\/)?storage\/reports\/|reports\/)?([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(png|jpe?g|pdf))$/i;
const MAX = 5242880;

export async function readStoredReport(value, directory = reports) {
    const match = typeof value === 'string' && allowed.exec(value.replaceAll('\\', '/'));
    if (!match) throw new Error('Unsupported storage path');
    const path = join(directory, match[1]);
    if (!(await lstat(path)).isFile()) throw new Error('Not a regular file');
    const file = await open(path, 'r');
    try {
        const { size } = await file.stat();
        if (!size || size > MAX) throw new Error('Unsupported size');
        const bytes = Buffer.alloc(size);
        let offset = 0;
        while (offset < size) {
            const { bytesRead } = await file.read(bytes, offset, size - offset, offset);
            if (!bytesRead) throw new Error('Incomplete file');
            offset += bytesRead;
        }
        return { bytes, isPdf: match[2].toLowerCase() === 'pdf' };
    } finally {
        await file.close();
    }
}

export function runPreview(input, timeout = 30000) {
    return new Promise((resolve, reject) => {
        const env = {};
        for (const key of ['SystemRoot', 'TEMP', 'TMP', 'PATH', 'WINDIR']) {
            if (process.env[key]) env[key] = process.env[key];
        }
        const child = fork(new URL('./ocrPreviewWorker.js', import.meta.url), [], {
            env, serialization: 'advanced', stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
            execArgv: ['--max-old-space-size=256']
        });
        let done = false;
        function finish(error, pages) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            child.kill();
            if (error) reject(error);
            else resolve(pages);
        }
        const timer = setTimeout(() => finish(new Error('timeout')), timeout);
        child.once('error', () => finish(new Error('worker')));
        child.once('exit', () => finish(new Error('worker')));
        child.once('message', result => {
            if (!Array.isArray(result?.pages)) return finish(new Error('invalid'));
            finish(null, result.pages);
        });
        child.send(input, error => { if (error) finish(new Error('worker')); });
    });
}
