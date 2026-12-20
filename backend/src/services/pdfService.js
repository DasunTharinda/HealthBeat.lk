import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { extractImageText } from './ocrService.js';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;
let busy = false;

async function readPage(page) {
    const content = await page.getTextContent();
    const text = content.items.map(item =>
        typeof item.str === 'string' ? item.str + (item.hasEOL ? '\n' : ' ') : ''
    ).join('').replace(/[ \t]+\n/g, '\n').trim();
    if (text) return { method: 'embedded', text };

    const base = page.getViewport({ scale: 1 });
    const side = Math.max(base.width, base.height);
    if (!Number.isFinite(side) || side <= 0 || side > 10000) {
        throw new RangeError('Invalid PDF dimensions.');
    }
    const viewport = page.getViewport({ scale: Math.min(3, 2400 / side) });
    const width = Math.ceil(viewport.width);
    const height = Math.ceil(viewport.height);
    if (!(width > 0 && height > 0 && width * height <= 6000000)) {
        throw new RangeError('Invalid PDF dimensions.');
    }
    const canvas = createCanvas(width, height);
    try {
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const png = canvas.toBuffer('image/png');
        if (png.length > MAX_BYTES) throw new RangeError('Rendered page exceeds 5 MB.');
        const result = await extractImageText(png);
        return { method: 'ocr', text: result.text };
    } finally {
        canvas.width = canvas.height = 1;
    }
}

// Local synthetic testing only. Embedded text may be incomplete or invisible.
// Do not treat extraction as verification. No file paths, database writes or logs.
export async function extractPdfText(buffer) {
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw new TypeError('Expected PDF bytes.');
    if (buffer.length > MAX_BYTES) throw new RangeError('PDF exceeds 5 MB.');
    if (!buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new TypeError('Invalid PDF header.');
    if (busy) throw new Error('PDF processing is busy.');
    busy = true;
    let task;
    try {
        task = getDocument({
            data: new Uint8Array(buffer), stopAtErrors: true, verbosity: 0,
            maxImageSize: 16000000, useSystemFonts: false, enableXfa: false
        });
        const doc = await task.promise;
        if (doc.numPages < 1 || doc.numPages > MAX_PAGES) {
            throw new RangeError('Expected 1 to 5 PDF pages.');
        }
        const pages = [];
        for (let number = 1; number <= doc.numPages; number++) {
            const page = await doc.getPage(number);
            try {
                const result = await readPage(page);
                pages.push({ number, ...result, hasText: Boolean(result.text) });
            } finally {
                page.cleanup();
            }
        }
        return { pages, requiresManualReview: true };
    } finally {
        try { await task?.destroy(); } finally { busy = false; }
    }
}
