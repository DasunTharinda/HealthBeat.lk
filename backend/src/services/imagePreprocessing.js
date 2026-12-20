import sharp from 'sharp';

const MAX_BYTES = 5 * 1024 * 1024;
// Prototype processing limits, independent of the upload size rule.
const MAX_PIXELS = 16_000_000;
const MAX_SIDE = 8192;
const OUTPUT_SIDE = 3000;
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const JPEG = Buffer.from([255, 216, 255]);

export async function prepareImageForOCR(buffer) {
    if (!Buffer.isBuffer(buffer) || !buffer.length) {
        throw new TypeError('A non-empty image buffer is required.');
    }
    if (buffer.length > MAX_BYTES) throw new RangeError('Image exceeds 5 MB.');
    const expected = buffer.subarray(0, 8).equals(PNG) ? 'png'
        : buffer.subarray(0, 3).equals(JPEG) ? 'jpeg' : null;
    if (!expected) throw new TypeError('Expected a PNG or JPEG image.');

    const image = sharp(buffer, { failOn: 'warning', limitInputPixels: MAX_PIXELS });
    const metadata = await image.metadata();
    if (metadata.format !== expected || (metadata.pages ?? 1) !== 1) {
        throw new TypeError('Expected a single PNG or JPEG image.');
    }
    if (!metadata.width || !metadata.height ||
        Math.max(metadata.width, metadata.height) > MAX_SIDE ||
        metadata.width * metadata.height > MAX_PIXELS) {
        throw new RangeError('Unsupported image dimensions.');
    }
    // Preserve the original. Only the OCR copy is transformed.
    return image.autoOrient()
        .flatten({ background: '#ffffff' })
        .resize({ width: OUTPUT_SIDE, height: OUTPUT_SIDE,
            fit: 'inside', withoutEnlargement: true })
        .greyscale()
        .normalise()
        .toColourspace('b-w')
        .png()
        .toBuffer();
}
