import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { deflateSync } from 'node:zlib';
import { extractPdfText } from '../src/services/pdfService.js';

// Build small synthetic PDFs entirely in memory, reusing the existing OCR demo.
const sample = await readFile(new URL('../ocr-demo/sample.png', import.meta.url));
const pixels = await sharp(sample).greyscale().raw().toBuffer();
function stream(data, extras = '') {
    return `<< ${extras} /Length ${data.length} >>\nstream\n${data}\nendstream`;
}
function pdf(types) {
    const kids = types.map((_, i) => (5 + 2 * i) + ' 0 R').join(' ');
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        `<< /Type /Pages /Count ${types.length} /Kids [${kids}] >>`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        stream(deflateSync(pixels).toString('latin1'),
            '/Type /XObject /Subtype /Image /Width 1200 /Height 510 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode')
    ];
    for (const type of types) {
        const id = objects.length + 2;
        objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 255]
            /Resources << /Font << /F 3 0 R >> /XObject << /Pic 4 0 R >> >>
            /Contents ${id} 0 R >>`);
        objects.push(stream(type === 'scan' ? 'q 600 0 0 255 0 0 cm /Pic Do Q'
            : 'BT /F 24 Tf 30 150 Td (TEST VALUE 12.34) Tj ET'));
    }
    let data = '%PDF-1.4\n';
    const offsets = ['0000000000 65535 f '];
    objects.forEach((obj, i) => {
        offsets.push(String(data.length).padStart(10, '0') + ' 00000 n ');
        data += `${i+1} 0 obj\n${obj}\nendobj\n`;
    });
    const start = data.length;
    data += `xref\n0 ${offsets.length}\n${offsets.join('\n')}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
    return Buffer.from(data, 'latin1');
}
test('reads embedded text and requires review', async () => {
    const result = await extractPdfText(pdf(['text']));
    assert.equal(result.requiresManualReview, true);
    assert.equal(result.pages[0].method, 'embedded');
    assert.equal(result.pages[0].text, 'TEST VALUE 12.34');
});
test('reads an image-only second page with OCR in page order', async () => {
    const { pages } = await extractPdfText(pdf(['text', 'scan']));
    assert.deepEqual(pages.map(p => [p.number, p.method]), [[1,'embedded'],[2,'ocr']]);
    assert.match(pages[1].text, /VALUE 67\.89/);
});
test('rejects an empty buffer', () => assert.rejects(extractPdfText(Buffer.alloc(0)), /bytes/));
test('rejects PNG input', () => assert.rejects(extractPdfText(sample), /header/));
test('rejects oversized input', () => assert.rejects(extractPdfText(Buffer.alloc(5242881)), /5 MB/));
test('rejects a broken PDF', () => assert.rejects(extractPdfText(Buffer.from('%PDF-1.4\nbroken'))));
test('rejects more than five pages', () => assert.rejects(extractPdfText(pdf(Array(6).fill('text'))), /1 to 5/));
