import { createWorker } from 'tesseract.js';
import english from '@tesseract.js-data/eng';
import { readFile } from 'node:fs/promises';

// Only read the synthetic test image bundled with this script.
const sample = await readFile(new URL('./sample.png', import.meta.url));
const expected = 'HEALTHBEAT TEST SYNTHETIC REPORT FBC SAMPLE 12345 VALUE 67.89';

const worker = await createWorker(english.code, 1, {
    langPath: english.langPath,
    gzip: english.gzip,
    cacheMethod: 'none'
});
try {
    const { data } = await worker.recognize(sample);
    const text = data.text.trim();
    console.log(text);
    if (text.replace(/\s+/g, ' ') === expected) {
        console.log('PASS - OCR sample matched');
    } else {
        console.error('FAIL - OCR text differs from expected sample');
        process.exitCode = 1;
    }
} finally {
    await worker.terminate();
}
