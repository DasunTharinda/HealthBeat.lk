// Forked for one local preview. Never log the document or its text.
import { extractImageText } from './ocrService.js';
import { extractPdfText } from './pdfService.js';

process.once('message', async ({ bytes, isPdf }) => {
    try {
        const pages = isPdf ? (await extractPdfText(bytes)).pages :
            [{ number: 1, method: 'ocr', ...(await extractImageText(bytes)) }];
        if (pages.some(p => p.text.length > 50000)) throw new Error();
        process.send({ pages: pages.map(({ number, method, text, hasText }) =>
            ({ number, method, text, hasText })) });
    } catch {
        process.send({ failed: true });
    }
});
