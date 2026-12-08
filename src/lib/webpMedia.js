/**
 * Browser-side WebP conversion helpers for House of Nina Admin uploads.
 * - Images -> resized WebP File (`image/webp`)
 * - Videos -> animated WebP File (`image/webp`) via RIFF VP8X/ANIM/ANMF muxing
 */

export function isWebpMedia(src) {
  if (!src || typeof src !== 'string') return false;
  return /\.webp(\?|#|$)/i.test(src) || /^data:image\/webp/i.test(src);
}

function replaceExtWithWebp(filename = 'upload.webp') {
  const base = String(filename).replace(/\.[^/.]+$/, '') || 'upload';
  return `${base}.webp`;
}

export function fileToWebpFile(file, maxDimension = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Unable to decode image file.'));
      image.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('WebP conversion failed.'));
              return;
            }
            resolve(new File([blob], replaceExtWithWebp(file.name), { type: 'image/webp' }));
          },
          'image/webp',
          quality
        );
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function writeUint32LE(arr, offset, value) {
  arr[offset] = value & 0xff;
  arr[offset + 1] = (value >> 8) & 0xff;
  arr[offset + 2] = (value >> 16) & 0xff;
  arr[offset + 3] = (value >> 24) & 0xff;
}

function writeUint24LE(arr, offset, value) {
  arr[offset] = value & 0xff;
  arr[offset + 1] = (value >> 8) & 0xff;
  arr[offset + 2] = (value >> 16) & 0xff;
}

function fourCC(str) {
  return new Uint8Array([str.charCodeAt(0), str.charCodeAt(1), str.charCodeAt(2), str.charCodeAt(3)]);
}

function extractFrameChunk(webpBytes) {
  let offset = 12; // Skip "RIFF" + size + "WEBP"
  while (offset + 8 <= webpBytes.length) {
    const tag = String.fromCharCode(
      webpBytes[offset],
      webpBytes[offset + 1],
      webpBytes[offset + 2],
      webpBytes[offset + 3]
    );
    const size =
      webpBytes[offset + 4] |
      (webpBytes[offset + 5] << 8) |
      (webpBytes[offset + 6] << 16) |
      (webpBytes[offset + 7] << 24);
    const paddedSize = size + (size & 1);
    if (tag === 'VP8 ' || tag === 'VP8L') {
      return webpBytes.slice(offset, offset + 8 + paddedSize);
    }
    offset += 8 + paddedSize;
  }
  return null;
}

function encodeAnimatedWebp(frameByteArrays, width, height, durationMs = 100) {
  const chunks = [];

  // VP8X chunk (4 + 4 + 10 = 18 bytes)
  const vp8x = new Uint8Array(18);
  vp8x.set(fourCC('VP8X'), 0);
  writeUint32LE(vp8x, 4, 10);
  vp8x[8] = 0x02; // Animation flag
  writeUint24LE(vp8x, 12, width - 1);
  writeUint24LE(vp8x, 15, height - 1);
  chunks.push(vp8x);

  // ANIM chunk (4 + 4 + 6 = 14 bytes)
  const anim = new Uint8Array(14);
  anim.set(fourCC('ANIM'), 0);
  writeUint32LE(anim, 4, 6);
  // Background color = 0, loop count = 0 (infinite)
  chunks.push(anim);

  for (const frameBytes of frameByteArrays) {
    const bitStreamChunk = extractFrameChunk(frameBytes);
    if (!bitStreamChunk) continue;
    const payloadSize = 16 + bitStreamChunk.length;
    const anmf = new Uint8Array(8 + payloadSize + (payloadSize & 1));
    anmf.set(fourCC('ANMF'), 0);
    writeUint32LE(anmf, 4, payloadSize);
    writeUint24LE(anmf, 8, 0); // X
    writeUint24LE(anmf, 11, 0); // Y
    writeUint24LE(anmf, 14, width - 1);
    writeUint24LE(anmf, 17, height - 1);
    writeUint24LE(anmf, 20, durationMs);
    anmf[23] = 0x02; // Do not blend
    anmf.set(bitStreamChunk, 24);
    chunks.push(anmf);
  }

  const bodySize = chunks.reduce((sum, c) => sum + c.length, 0);
  const totalSize = 4 + bodySize; // "WEBP" + chunks
  const out = new Uint8Array(8 + totalSize);
  out.set(fourCC('RIFF'), 0);
  writeUint32LE(out, 4, totalSize);
  out.set(fourCC('WEBP'), 8);
  let cursor = 12;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return new Blob([out], { type: 'image/webp' });
}

export async function videoFileToAnimatedWebp(file, { maxWidth = 420, fps = 10, maxDurationSec = 3.5, quality = 0.72 } = {}) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = objectUrl;

    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error('Unable to load video metadata.'));
    });

    const scale = Math.min(1, maxWidth / (video.videoWidth || maxWidth));
    const width = Math.max(2, Math.round((video.videoWidth || maxWidth) * scale) & ~1);
    const height = Math.max(2, Math.round((video.videoHeight || 560) * scale) & ~1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const duration = Math.min(video.duration || maxDurationSec, maxDurationSec);
    const frameCount = Math.max(1, Math.floor(duration * fps));
    const frameDurationMs = Math.round(1000 / fps);
    const frameByteArrays = [];

    for (let i = 0; i < frameCount; i += 1) {
      const targetTime = Math.min(duration - 0.01, i / fps);
      await new Promise((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = Math.max(0, targetTime);
      });

      ctx.drawImage(video, 0, 0, width, height);
      const frameBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (frameBlob) {
        frameByteArrays.push(new Uint8Array(await frameBlob.arrayBuffer()));
      }
    }

    if (frameByteArrays.length === 0) {
      throw new Error('Could not extract video frames for WebP conversion.');
    }

    const webpBlob = encodeAnimatedWebp(frameByteArrays, width, height, frameDurationMs);
    return new File([webpBlob], replaceExtWithWebp(file.name), { type: 'image/webp' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
