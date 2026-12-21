const maxBytes = 8 * 1024 * 1024;
export const maxPixels = 16_000_000;
export const maxPages = 10;

export class DocumentError extends Error {}

function dimensions(width, height) {
  if (!width || !height || width > 8192 || height > 8192 || width * height > maxPixels) {
    throw new DocumentError('Use an image up to 16 megapixels and 8192 pixels per side.');
  }
}

function checkJpeg(view) {
  // Skip metadata segments to find a baseline, extended or progressive frame.
  let offset = 2;
  while (offset + 4 <= view.byteLength && view.getUint8(offset++) === 0xff) {
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 3 > view.byteLength) break;
    const marker = view.getUint8(offset++);
    const size = view.getUint16(offset);
    if (size < 2 || offset + size > view.byteLength || marker === 0xda) break;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && size >= 8) {
      return dimensions(view.getUint16(offset + 5), view.getUint16(offset + 3));
    }
    offset += size;
  }
  throw new DocumentError('Cannot read this JPEG. Export a new JPEG or PNG.');
}

export async function inspectFile(file) {
  if (!file.size || file.size > maxBytes) throw new DocumentError('Choose a nonempty file up to 8 MiB.');
  const data = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(data.buffer);
  const starts = (...bytes) => bytes.every((byte, i) => data[i] === byte);
  let type;
  if (starts(0x89, 80, 78, 71, 13, 10, 26, 10) && data.length >= 24 && view.getUint32(12) === 0x49484452) {
    type = 'image/png';
    dimensions(view.getUint32(16), view.getUint32(20));
  } else if (starts(0xff, 0xd8, 0xff)) {
    type = 'image/jpeg';
    checkJpeg(view);
  } else if (starts(37, 80, 68, 70, 45)) {
    type = 'application/pdf';
  }
  if (!type || (file.type && file.type !== type && file.type !== 'application/octet-stream')) {
    throw new DocumentError('Choose a PNG, JPEG or PDF with a matching file type.');
  }
  return { type, data };
}

export function pageScale(width, height, target) {
  const scale = Math.min(target, Math.sqrt(4_000_000 / (width * height)), 3200 / Math.max(width, height));
  if (!Number.isFinite(scale) || Math.min(width, height) * scale < 1) {
    throw new DocumentError('This page has unsupported dimensions. Try a screenshot instead.');
  }
  return scale;
}

export async function imagePage(file, signal) {
  const image = await createImageBitmap(file);
  try {
    signal.throwIfAborted();
    dimensions(image.width, image.height);
    const scale = pageScale(image.width, image.height, Math.max(1, Math.min(2, 1600 / image.width)));
    const canvas = document.createElement('canvas');
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { canvas, count: 1 };
  } finally {
    image.close();
  }
}
