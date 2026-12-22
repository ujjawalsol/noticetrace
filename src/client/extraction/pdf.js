import { getDocument, GlobalWorkerOptions, Util } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { DocumentError, maxPages, maxPixels, pageScale } from './files.js';

GlobalWorkerOptions.workerSrc = workerUrl;

async function pageTokens(page, viewport) {
  const reader = page.streamTextContent().getReader();
  const tokens = [];
  let characters = 0;
  let items = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return tokens;
    for (const item of value.items) {
      characters += item.str?.length ?? 0;
      if (++items > 6000 || characters > 60000) {
        const limit = new DocumentError('Too much text on this page. Try a smaller screenshot.');
        // A worker that already sent its final chunk may never acknowledge
        // cancellation. Report the limit immediately and destroy the task below.
        reader.cancel(limit).catch(() => {});
        throw limit;
      }
      if (!item.str?.trim()) continue;
      const [a, b, , , x, baseline] = Util.transform(viewport.transform, item.transform);
      if (![a, b, x, baseline].every(Number.isFinite) || a <= 0 || Math.abs(b) > 0.1 * a) continue;
      if (x < 0 || x >= viewport.width || baseline < 0 || baseline >= viewport.height) continue;
      tokens.push({ text: item.str, x, y: baseline - a * 0.35, height: a });
    }
  }
}

export async function pdfPage(data, number, signal, progress, pageCount) {
  signal.throwIfAborted();
  const task = getDocument({
    data, maxImageSize: maxPixels, canvasMaxAreaInBytes: maxPixels * 4,
    useWorkerFetch: false, stopAtErrors: true, verbosity: 0,
  });
  let render;
  function stop() {
    render?.cancel();
    task.destroy().catch(() => {});
  }
  signal.addEventListener('abort', stop, { once: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > maxPages) throw new DocumentError('Choose a PDF with up to 10 pages or export a single page.');
    signal.throwIfAborted();
    pageCount(pdf.numPages);
    progress('Rendering page ' + number + ' of ' + pdf.numPages);
    const page = await pdf.getPage(number);
    // A visible annotation may replace the text beneath it. Never ask the
    // student to confirm a preview which could hide that correction.
    const annotations = await page.getAnnotations({ intent: 'display' });
    if (annotations.some(item => item.subtype !== 'Link' || item.hasAppearance)) {
      throw new DocumentError('This page contains annotations. Use a screenshot showing all visible corrections.');
    }
    signal.throwIfAborted();
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: pageScale(width, height, 3) });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    render = page.render({ canvas, viewport, annotationMode: 0 });
    await render.promise;
    signal.throwIfAborted();
    progress('Reading PDF text');
    const tokens = await pageTokens(page, viewport).catch(error => {
      if (error instanceof DocumentError) throw error;
      return [];
    });
    return { canvas, tokens };
  } catch (error) {
    if (error.name === 'PasswordException') throw new DocumentError('Choose an unlocked PDF or a screenshot.');
    throw error;
  } finally {
    signal.removeEventListener('abort', stop);
    if (!signal.aborted) stop();
  }
}
