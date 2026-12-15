/**
 * Browser-side WebP conversion helpers for House of Nina Admin uploads.
 * - Images -> resized WebP File (`image/webp`)
 * - Videos -> animated WebP File (`image/webp`) via RIFF VP8X/ANIM/ANMF muxing
 */

export const MAX_PRODUCT_VIDEO_DURATION_SEC = 60;
export const DIRECT_VIDEO_PASSTHROUGH_BYTES = 20 * 1024 * 1024; // 20 MB

export function isWebpMedia(src) {
  if (!src || typeof src !== 'string') return false;
  return /\.webp(\?|#|$)/i.test(src) || /^data:image\/webp/i.test(src);
}

function replaceExtWithWebp(filename = 'upload.webp') {
  const base = String(filename).replace(/\.[^/.]+$/, '') || 'upload';
  return `${base}.webp`;
}

function replaceExtWithVideo(filename = 'upload.webm', ext = 'webm') {
  const base = String(filename).replace(/\.[^/.]+$/, '') || 'upload';
  return `${base}.${ext}`;
}

export async function getVideoMetadata(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = objectUrl;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Video metadata load timed out.')), 7000);
      const cleanup = () => {
        clearTimeout(timer);
        video.onloadedmetadata = null;
        video.onerror = null;
      };
      video.onloadedmetadata = () => { cleanup(); resolve(); };
      video.onerror = () => { cleanup(); reject(new Error('Unable to read video metadata.')); };
      try { video.load(); } catch {}
    });

    return {
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      width: video.videoWidth || 0,
      height: video.videoHeight || 0
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function videoFileToWebm(
  file,
  {
    maxWidth = 720,
    maxDurationSec = MAX_PRODUCT_VIDEO_DURATION_SEC,
    videoBitsPerSecond = 1400000,
    fps = 30
  } = {}
) {
  const isMp4OrWebm =
    file.type === 'video/mp4' ||
    file.type === 'video/webm' ||
    /\.(mp4|webm)$/i.test(file.name || '');

  // Fast path: already-compressed MP4/WebM under 20 MB uploads directly for crisp quality & instant progressive streaming
  if (isMp4OrWebm && file.size <= DIRECT_VIDEO_PASSTHROUGH_BYTES) {
    return file;
  }

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder not supported in this browser.');
  }

  const mimeCandidates = [
    { mime: 'video/webm;codecs=vp9', baseType: 'video/webm', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', baseType: 'video/webm', ext: 'webm' },
    { mime: 'video/webm', baseType: 'video/webm', ext: 'webm' },
    { mime: 'video/mp4;codecs=avc1', baseType: 'video/mp4', ext: 'mp4' },
    { mime: 'video/mp4', baseType: 'video/mp4', ext: 'mp4' }
  ];
  const selected = mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime));
  if (!selected) {
    throw new Error('Video recording not supported in this browser.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.preload = 'auto';
    video.src = objectUrl;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Video metadata load timed out.')), 8000);
      const cleanup = () => {
        clearTimeout(timer);
        video.onloadeddata = null;
        video.onloadedmetadata = null;
        video.onerror = null;
      };
      video.onloadeddata = () => { cleanup(); resolve(); };
      video.onloadedmetadata = () => {
        if (video.readyState >= 2) { cleanup(); resolve(); }
      };
      video.onerror = () => { cleanup(); reject(new Error('Unable to load video metadata.')); };
      try { video.load(); } catch {}
    });

    const scale = Math.min(1, maxWidth / (video.videoWidth || maxWidth));
    const width = Math.max(2, Math.round((video.videoWidth || maxWidth) * scale) & ~1);
    const height = Math.max(2, Math.round((video.videoHeight || 1280) * scale) & ~1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (typeof canvas.captureStream !== 'function') {
      throw new Error('Canvas stream capture not supported.');
    }

    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: selected.mime,
      videoBitsPerSecond
    });

    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : maxDurationSec;
    const targetDurationMs = Math.min(rawDuration, maxDurationSec) * 1000;

    let rafId = null;
    const drawLoop = () => {
      if (!video.paused && !video.ended) {
        ctx.drawImage(video, 0, 0, width, height);
        rafId = requestAnimationFrame(drawLoop);
      }
    };

    const encodedBlob = await new Promise((resolve, reject) => {
      let stopped = false;
      const finish = () => {
        if (stopped) return;
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        try { video.pause(); } catch {}
        if (recorder.state !== 'inactive') {
          try { recorder.stop(); } catch {}
        }
      };

      const safetyTimer = setTimeout(finish, targetDurationMs + 2000);

      recorder.onerror = (e) => {
        clearTimeout(safetyTimer);
        if (rafId) cancelAnimationFrame(rafId);
        reject(e?.error || new Error('Video encoding failed.'));
      };

      recorder.onstop = () => {
        clearTimeout(safetyTimer);
        if (rafId) cancelAnimationFrame(rafId);
        stream.getTracks().forEach((t) => t.stop());
        if (chunks.length === 0) {
          reject(new Error('No video data recorded.'));
          return;
        }
        resolve(new Blob(chunks, { type: selected.baseType }));
      };

      video.onended = finish;
      recorder.start(250);
      video.play()
        .then(() => {
          ctx.drawImage(video, 0, 0, width, height);
          rafId = requestAnimationFrame(drawLoop);
        })
        .catch((playErr) => {
          clearTimeout(safetyTimer);
          finish();
          reject(playErr);
        });
    });

    return new File([encodedBlob], replaceExtWithVideo(file.name, selected.ext), { type: selected.baseType });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function fileToWebpFile(file, maxDimension = 1000, quality = 0.78) {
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
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.preload = 'auto';
    video.src = objectUrl;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Video metadata load timed out.')), 7000);
      const cleanup = () => {
        clearTimeout(timer);
        video.onloadeddata = null;
        video.onloadedmetadata = null;
        video.onerror = null;
      };
      video.onloadeddata = () => { cleanup(); resolve(); };
      video.onloadedmetadata = () => {
        if (video.readyState >= 2) { cleanup(); resolve(); }
      };
      video.onerror = () => { cleanup(); reject(new Error('Unable to load video metadata.')); };
      try { video.load(); } catch {}
    });

    const scale = Math.min(1, maxWidth / (video.videoWidth || maxWidth));
    const width = Math.max(2, Math.round((video.videoWidth || maxWidth) * scale) & ~1);
    const height = Math.max(2, Math.round((video.videoHeight || 560) * scale) & ~1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : maxDurationSec;
    const duration = Math.min(rawDuration, maxDurationSec);
    const frameCount = Math.max(1, Math.floor(duration * fps));
    const frameDurationMs = Math.round(1000 / fps);
    const frameByteArrays = [];
    const deadline = Date.now() + 14000;

    for (let i = 0; i < frameCount; i += 1) {
      if (Date.now() > deadline) break;
      const targetTime = Math.max(0, Math.min(duration - 0.02, i / fps));

      // Only await 'seeked' when actually changing currentTime (setting 0 when already 0 never fires 'seeked')
      if (Math.abs((video.currentTime || 0) - targetTime) > 0.01) {
        await new Promise((resolve) => {
          const timer = setTimeout(() => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          }, 1200);
          const onSeeked = () => {
            clearTimeout(timer);
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
          try {
            video.currentTime = targetTime;
          } catch {
            clearTimeout(timer);
            video.removeEventListener('seeked', onSeeked);
            resolve();
          }
        });
      }

      ctx.drawImage(video, 0, 0, width, height);
      const frameBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (!frameBlob || frameBlob.type !== 'image/webp') {
        throw new Error('Browser does not support WebP canvas encoding.');
      }
      frameByteArrays.push(new Uint8Array(await frameBlob.arrayBuffer()));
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
