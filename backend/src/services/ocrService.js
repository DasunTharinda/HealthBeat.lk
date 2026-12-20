import { createWorker } from 'tesseract.js';
import english from '@tesseract.js-data/eng';

import { prepareImageForOCR } from './imagePreprocessing.js';

let busy = false;

// Local demo for synthetic images. No database operations or text logging.
export async function extractImageText(buffer) {
    if (busy) throw new Error('OCR is busy. Please try again later.');
    busy = true;
    let worker;
    try {
        const prepared = await prepareImageForOCR(buffer);
        worker = await createWorker(english.code, 1, {
            langPath: english.langPath,
            gzip: english.gzip,
            cacheMethod: 'none'
        });
        const { data } = await worker.recognize(prepared);
        const text = data.text.trim();
        return {
            text,
            hasText: text.length > 0,
            requiresManualReview: true
        };
    } finally {
        try {
            if (worker) await worker.terminate();
        } finally {
            busy = false;
        }
    }
}
