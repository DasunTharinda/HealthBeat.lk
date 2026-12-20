import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractImageText } from '../src/services/ocrService.js';

test('reads the synthetic PNG and flags it for manual review', async () => {
    const image = await readFile(new URL('../ocr-demo/sample.png', import.meta.url));
    const result = await extractImageText(image);
    assert.equal(result.text.replace(/\s+/g, ' '),
        'HEALTHBEAT TEST SYNTHETIC REPORT FBC SAMPLE 12345 VALUE 67.89');
    assert.equal(result.hasText, true);
    assert.equal(result.requiresManualReview, true);
});

test('rejects an empty image', async () => {
    await assert.rejects(extractImageText(Buffer.alloc(0)), /non-empty/);
});

test('rejects a file path instead of image bytes', async () => {
    await assert.rejects(extractImageText('sample.png'), /non-empty/);
});

test('rejects an input one byte above 5 MB', async () => {
    await assert.rejects(extractImageText(Buffer.alloc(5242881)), /exceeds 5 MB/);
});

test('rejects PDF input in the image-only service', async () => {
    await assert.rejects(extractImageText(Buffer.from('%PDF-1.7')), /PNG or JPEG/);
});
