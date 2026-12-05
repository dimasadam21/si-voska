/**
 * Shared helpers for candidate portrait cropping, zooming, Sony Alpha AI enhancement,
 * and proportional display framing.
 */

export function isVectorAvatar(photo) {
  return Boolean(photo && (/\.svg(\?|#|$)/i.test(photo) || photo.startsWith('data:image/svg')));
}

export function isPreCroppedPhoto(photo) {
  return Boolean(photo && photo.includes('#cropped=1'));
}

/**
 * Returns responsive Tailwind classes so uploaded candidate photos fill their container
 * proportionally with automatic portrait zoom/crop when not already manually cropped.
 */
export function getCandidatePhotoImgClass(photo, extraHoverClass = '') {
  if (isVectorAvatar(photo)) {
    return `h-full max-h-full w-auto object-contain drop-shadow ${extraHoverClass}`.trim();
  }
  if (isPreCroppedPhoto(photo)) {
    return `w-full h-full object-cover object-center ${extraHoverClass}`.trim();
  }
  return `w-full h-full object-cover object-[50%_20%] scale-[1.28] origin-[50%_24%] ${extraHoverClass}`.trim();
}

export function markCroppedUrl(url) {
  if (!url || isVectorAvatar(url) || url.includes('#cropped=1')) return url;
  return `${url}#cropped=1`;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Applies a Sony Alpha G-Master style portrait enhancement pass on Canvas ImageData:
 * - Center-weighted auto white balance & shadow/highlight DR recovery (DRO-style LUT)
 * - Skin-safe noise softening on low-gradient areas
 * - Luminance-only detail sharpening for eyes, eyebrows, badges, and hair
 * - Natural vibrance & subtle center-weighted portrait depth vignette
 */
export function applySonyAlphaEnhancement(imageData, mode = 'natural') {
  const { data, width, height } = imageData;
  const totalPixels = width * height;
  const strength = mode === 'pro' ? 1.25 : 0.95;

  // 1. Sample center subject region (x: 20%..80%, y: 12%..85%) for color/exposure metering
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sampleCount = 0;
  const hist = new Uint32Array(256);

  const x0 = Math.floor(width * 0.2);
  const x1 = Math.floor(width * 0.8);
  const y0 = Math.floor(height * 0.12);
  const y1 = Math.floor(height * 0.85);

  for (let y = y0; y < y1; y += 2) {
    const rowOff = y * width;
    for (let x = x0; x < x1; x += 2) {
      const i = (rowOff + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      sumR += r;
      sumG += g;
      sumB += b;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
      hist[lum]++;
      sampleCount++;
    }
  }

  if (sampleCount === 0) return imageData;

  const avgR = sumR / sampleCount;
  const avgG = sumG / sampleCount;
  const avgB = sumB / sampleCount;
  const avgGray = (avgR + avgG + avgB) / 3;

  // Gentle color-cast correction (keeps natural warm Indonesian skin tone intact)
  const wbStrength = 0.28 * Math.min(1.15, strength);
  const wbGainR = 1 + (Math.min(1.18, Math.max(0.85, avgGray / Math.max(1, avgR))) - 1) * wbStrength;
  const wbGainG = 1 + (Math.min(1.15, Math.max(0.88, avgGray / Math.max(1, avgG))) - 1) * wbStrength;
  const wbGainB = 1 + (Math.min(1.22, Math.max(0.85, avgGray / Math.max(1, avgB))) - 1) * wbStrength;

  // Compute 2nd & 98th luminance percentiles for clean tonal contrast
  let cum = 0;
  let pLow = 0;
  let pHigh = 255;
  const lowTarget = sampleCount * 0.02;
  const highTarget = sampleCount * 0.985;
  for (let l = 0; l < 256; l++) {
    cum += hist[l];
    if (cum <= lowTarget) pLow = l;
    if (cum <= highTarget) pHigh = l;
  }
  const blackFloor = Math.min(28, pLow * 0.65);
  const whiteCeil = Math.max(228, pHigh + (255 - pHigh) * 0.45);
  const span = Math.max(150, whiteCeil - blackFloor);

  // Measure center median brightness to lift backlit/underexposed face shadows
  const shadowLiftAmount = avgGray < 128 ? Math.min(0.18, ((128 - avgGray) / 128) * 0.22) : 0.04;

  // Build smooth DRO tonal S-curve + shadow lift LUT
  const toneLut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    let n = (v - blackFloor) / span;
    if (n < 0) n = 0;
    if (n > 1) n = 1;
    // Shadow recovery without blowing highlights
    n = n + shadowLiftAmount * Math.sin(Math.PI * Math.pow(n, 0.72)) * (1 - n * 0.65);
    // Gentle Sony-style S-curve micro-contrast
    const sCurve = n * n * (3 - 2 * n);
    n = n * (1 - 0.18 * strength) + sCurve * (0.18 * strength);
    toneLut[v] = clampByte(Math.round(n * 255));
  }

  // 2. Apply White Balance, Tonal Curve, Natural Vibrance, and Portrait Depth Focus
  const lumaBuffer = new Float32Array(totalPixels);
  const vibranceAmt = 0.22 * strength;
  const focusCenterX = width * 0.5;
  const focusCenterY = height * 0.36;
  const maxDistSq = focusCenterX * focusCenterX + (height - focusCenterY) * (height - focusCenterY);

  for (let y = 0; y < height; y++) {
    const dy = y - focusCenterY;
    const dySq = dy * dy;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      const p = idx * 4;

      // White balance + DRO tone LUT
      let r = toneLut[clampByte(data[p] * wbGainR)];
      let g = toneLut[clampByte(data[p + 1] * wbGainG)];
      let b = toneLut[clampByte(data[p + 2] * wbGainB)];

      // Smart vibrance (boosts muted colors more cleanly than already-rich skin/uniform)
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const avgC = (r + g + b) / 3;
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const vibBoost = 1 + vibranceAmt * (1 - sat);
      r = clampByte(avgC + (r - avgC) * vibBoost);
      g = clampByte(avgC + (g - avgC) * vibBoost);
      b = clampByte(avgC + (b - avgC) * vibBoost);

      // Gentle Sony GM lens portrait focus vignette (+2.5% center clarity, -6.5% corners)
      const dx = x - focusCenterX;
      const normDist = (dx * dx + dySq) / maxDistSq;
      const vignette = 1.025 - normDist * 0.09;
      r = clampByte(r * vignette);
      g = clampByte(g * vignette);
      b = clampByte(b * vignette);

      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      lumaBuffer[idx] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // 3. Edge-Aware Unsharp Mask & Skin-Safe Denoising on Luminance
  const sharpBoost = 0.58 * strength;
  const skinSmoothAmt = 0.18;
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const localAvg =
        (lumaBuffer[idx - width - 1] +
          lumaBuffer[idx - width] * 2 +
          lumaBuffer[idx - width + 1] +
          lumaBuffer[idx - 1] * 2 +
          lumaBuffer[idx] * 4 +
          lumaBuffer[idx + 1] * 2 +
          lumaBuffer[idx + width - 1] +
          lumaBuffer[idx + width] * 2 +
          lumaBuffer[idx + width + 1]) /
        16;

      const detail = lumaBuffer[idx] - localAvg;
      const absD = Math.abs(detail);

      let delta = 0;
      if (absD < 4.5) {
        // Soften tiny phone sensor grain / JPEG compression on smooth skin & background wall
        delta = -detail * skinSmoothAmt;
      } else if (absD < 52) {
        // Sharpen crisp edges (eyes, brows, lips, blazer collar, OSIS pin, hair)
        delta = detail * sharpBoost;
      } else {
        // Tame extreme high-contrast edges cleanly without white halos
        delta = Math.sign(detail) * 52 * sharpBoost * 0.7;
      }

      if (delta !== 0) {
        const p = idx * 4;
        data[p] = clampByte(data[p] + delta);
        data[p + 1] = clampByte(data[p + 1] + delta);
        data[p + 2] = clampByte(data[p + 2] + delta);
      }
    }
  }

  return imageData;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar'));
    img.src = src;
  });
}

/**
 * Renders cropped, zoomed, and optionally Sony Alpha AI enhanced portrait onto a crisp Canvas.
 */
export async function renderCroppedPortraitBlob(
  imageSrc,
  {
    zoom = 1.28,
    offsetX = 50,
    offsetY = 20,
    outWidth = 800,
    outHeight = 1000,
    aiEnhance = true,
    aiMode = 'natural'
  } = {}
) {
  const img = await loadImageElement(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: aiEnhance });
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const baseScale = Math.max(outWidth / img.width, outHeight / img.height);
  const finalScale = baseScale * Math.max(1, Number(zoom) || 1);
  const drawW = img.width * finalScale;
  const drawH = img.height * finalScale;

  const maxShiftX = Math.max(0, drawW - outWidth);
  const maxShiftY = Math.max(0, drawH - outHeight);
  const drawX = -(maxShiftX * (Math.min(100, Math.max(0, Number(offsetX) || 0)) / 100));
  const drawY = -(maxShiftY * (Math.min(100, Math.max(0, Number(offsetY) || 0)) / 100));

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  if (aiEnhance) {
    const imgData = ctx.getImageData(0, 0, outWidth, outHeight);
    applySonyAlphaEnhancement(imgData, aiMode);
    ctx.putImageData(imgData, 0, 0);
  }

  const webpDataUrl = canvas.toDataURL('image/webp', 0.92);
  const useWebp = webpDataUrl.startsWith('data:image/webp');
  const dataUrl = useWebp ? webpDataUrl : canvas.toDataURL('image/jpeg', 0.92);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve({
          blob,
          dataUrl: markCroppedUrl(dataUrl)
        });
      },
      useWebp ? 'image/webp' : 'image/jpeg',
      0.92
    );
  });
}

/**
 * Generates an instant Sony Alpha AI enhanced preview source for the Edit Photo Studio
 * (processed once per source/mode toggle so zoom/pan stays instantaneous at 60fps).
 */
export async function generateEnhancedPreviewUrl(imageSrc, aiMode = 'natural') {
  const img = await loadImageElement(imageSrc);
  const maxDim = 960;
  const scale = Math.min(maxDim / Math.max(img.width, img.height), 1.4);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return imageSrc;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  applySonyAlphaEnhancement(imgData, aiMode);
  ctx.putImageData(imgData, 0, 0);

  return canvas.toDataURL('image/jpeg', 0.92);
}
