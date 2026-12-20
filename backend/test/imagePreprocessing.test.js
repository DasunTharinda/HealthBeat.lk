import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { prepareImageForOCR } from '../src/services/imagePreprocessing.js';
import { extractImageText } from '../src/services/ocrService.js';

const sample = await readFile(new URL('../ocr-demo/sample.png', import.meta.url));
const blank = (width, height) => sharp({ create: {
    width, height, channels: 3, background: '#ffffff'
} }).png().toBuffer();

test('creates a grayscale PNG without changing the original', async () => {
    const original = Buffer.from(sample);
    const output = await prepareImageForOCR(sample);
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, 'png');
    assert.equal(meta.channels, 1);
    assert.equal(meta.width, 1200);
    assert.deepEqual(sample, original);
});

test('corrects JPEG orientation and strips EXIF', async () => {
    const input = await sharp(sample).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const meta = await sharp(await prepareImageForOCR(input)).metadata();
    assert.deepEqual([meta.width, meta.height], [510, 1200]);
    assert.equal(meta.exif, undefined);
});

test('limits a large image while preserving proportions', async () => {
    const output = await prepareImageForOCR(await blank(3600, 1800));
    const meta = await sharp(output).metadata();
    assert.deepEqual([meta.width, meta.height], [3000, 1500]);
});

test('rejects a truncated PNG with a valid signature', async () => {
    await assert.rejects(prepareImageForOCR(sample.subarray(0, 40)));
});

test('rejects a very wide image', async () => {
    await assert.rejects(prepareImageForOCR(await blank(8193, 20)), /dimensions/);
});

test('reads a low contrast synthetic JPEG including the decimal point', async () => {
    const input = await sharp(sample).linear(0.25, 155).jpeg({ quality: 90 }).toBuffer();
    const result = await extractImageText(input);
    assert.match(result.text, /VALUE 67\.89/);
    assert.equal(result.requiresManualReview, true);
});
