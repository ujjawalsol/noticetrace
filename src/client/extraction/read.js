import { extractPage } from '../../domain/extract.js';
import { inspectFile, imagePage } from './files.js';

async function recognize(canvas, signal, progress) {
  progress('Loading English OCR');
  const blob = await new Promise(resolve => canvas.toBlob(resolve));
  const bytes = await blob.arrayBuffer();
  signal.throwIfAborted();
  const worker = new Worker(new URL('./ocr.worker.js', import.meta.url), { type: 'module' });
  let cancel;
  try {
    return await new Promise((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener('abort', cancel, { once: true });
      worker.onerror = () => reject(new Error('OCR unavailable'));
      worker.onmessage = ({ data }) => {
        if (data.failed) reject(new Error('OCR failed'));
        else if (data.tokens) resolve(data.tokens);
        else progress('Reading text · ' + data.percent + '%');
      };
      worker.postMessage(bytes, [bytes]);
    });
  } finally {
    signal.removeEventListener('abort', cancel);
    worker.terminate();
  }
}

export async function readPage(file, number, signal, { progress, preview, pageCount, forceOcr }) {
  const { data, type } = await inspectFile(file);
  signal.throwIfAborted();
  const pdf = type === 'application/pdf';
  const page = pdf
    ? await (await import('./pdf.js')).pdfPage(data, number, signal, progress, pageCount)
    : await imagePage(file, signal);
  signal.throwIfAborted();
  preview(page.canvas);
  if (pdf && !forceOcr && page.tokens.length) {
    const parsed = extractPage(page.tokens);
    if (parsed.rows.length) {
      return { ...parsed, method: 'PDF text' };
    }
  }
  const tokens = await recognize(page.canvas, signal, progress);
  return { ...extractPage(tokens), method: pdf ? 'PDF scan OCR' : 'Image OCR' };
}
