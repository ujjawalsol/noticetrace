// A disposable outer worker lets cancellation stop even Tesseract initialization.
import { createWorker, PSM } from 'tesseract.js';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

const local = path => new URL(path, self.location.href).href;
const fail = () => self.postMessage({ failed: true });

self.onmessage = async ({ data: image }) => {
  let worker;
  try {
    worker = await createWorker('eng', 1, {
      langPath: local('/ocr'), workerPath: local(workerUrl), corePath: local(coreUrl), workerBlobURL: false,
      cacheMethod: 'none', errorHandler: fail,
      logger({ status, progress }) {
        if (status === 'recognizing text') self.postMessage({ percent: Math.round(progress * 100) });
      },
    });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const result = await worker.recognize(image, {}, { blocks: true });
    const tokens = [];
    for (const block of result.data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          for (const { text, bbox, confidence } of line.words) {
            const { x0, y0, y1 } = bbox;
            tokens.push({ text, x: x0, y: (y0 + y1) / 2, height: y1 - y0, confidence });
          }
        }
      }
    }
    self.postMessage({ tokens });
  } catch {
    fail();
  } finally {
    await worker?.terminate();
  }
};
