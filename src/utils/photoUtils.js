/**
 * Shared helpers for candidate portrait cropping, zooming, Sony Alpha AI super-resolution
 * enhancement (progressive upscaling + dual-scale edge clarity), and proportional display framing.
 */

export function isVectorAvatar(photo) {
  return Boolean(photo && (/\.svg(\?|#|$)/i.test(photo) || photo.startsWith('data:image/svg')));
}

export function isPreCroppedPhoto(photo) {
  return Boolean(photo && photo.includes('#cropped=1'));
}

/**
 * Returns responsive Tailwind classes so uploaded candidate photos fill their full-width container
 * cleanly with balanced portrait zoom when not already manually cropped.
 */
export function getCandidatePhotoImgClass(photo, extraHoverClass = '') {
  if (isVectorAvatar(photo)) {
    return `h-full max-h-full w-auto object-contain drop-shadow ${extraHoverClass}`.trim();
  }
  if (isPreCroppedPhoto(photo)) {
    return `w-full h-full object-cover object-center ${extraHoverClass}`.trim();
  }
  return `w-full h-full object-cover object-[50%_18%] scale-[1.18] origin-[50%_22%] ${extraHoverClass}`.trim();
}

export function markCroppedUrl(url) {
  if (!url || isVectorAvatar(url) || url.includes('#cropped=1')) return url;
  return `${url}#cropped=1`;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Applies a Sony Alpha G-Master style portrait super-clarity enhancement pass on Canvas ImageData:
 * - Center-weighted auto white balance & shadow/highlight DR recovery (DRO-style LUT)
 * - Natural vibrance & subtle center-weighted portrait depth focus
 * - Dual-radius multi-scale luminance detail reconstruction (3x3 micro-detail + 5x5 local clarity)
 *   that sharpens eyes, hair, and uniform badges cleanly while smoothing low-gradient noise on skin.
 */
export function applySonyAlphaEnhancement(imageData, mode = 'natural') {
  const { data, width, height } = imageData;
  const totalPixels = width * height;
  const strength = mode === 'pro' ? 1.3 : 1.0;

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

  // Gentle color-cast correction preserving warm Indonesian skin tones
  const wbStrength = 0.28 * Math.min(1.15, strength);
  const wbGainR = 1 + (Math.min(1.18, Math.max(0.85, avgGray / Math.max(1, avgR))) - 1) * wbStrength;
  const wbGainG = 1 + (Math.min(1.15, Math.max(0.88, avgGray / Math.max(1, avgG))) - 1) * wbStrength;
  const wbGainB = 1 + (Math.min(1.22, Math.max(0.85, avgGray / Math.max(1, avgB))) - 1) * wbStrength;

  // Compute 2nd & 98.5th luminance percentiles for clean tonal contrast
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

  const shadowLiftAmount = avgGray < 128 ? Math.min(0.18, ((128 - avgGray) / 128) * 0.22) : 0.04;

  // Build smooth DRO tonal S-curve + shadow lift LUT
  const toneLut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    let n = (v - blackFloor) / span;
    if (n < 0) n = 0;
    if (n > 1) n = 1;
    n = n + shadowLiftAmount * Math.sin(Math.PI * Math.pow(n, 0.72)) * (1 - n * 0.65);
    const sCurve = n * n * (3 - 2 * n);
    n = n * (1 - 0.18 * Math.min(1.2, strength)) + sCurve * (0.18 * Math.min(1.2, strength));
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

      let r = toneLut[clampByte(data[p] * wbGainR)];
      let g = toneLut[clampByte(data[p + 1] * wbGainG)];
      let b = toneLut[clampByte(data[p + 2] * wbGainB)];

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const avgC = (r + g + b) / 3;
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const vibBoost = 1 + vibranceAmt * (1 - sat);
      r = clampByte(avgC + (r - avgC) * vibBoost);
      g = clampByte(avgC + (g - avgC) * vibBoost);
      b = clampByte(avgC + (b - avgC) * vibBoost);

      const dx = x - focusCenterX;
      const normDist = (dx * dx + dySq) / maxDistSq;
      const vignette = 1.025 - normDist * 0.085;
      r = clampByte(r * vignette);
      g = clampByte(g * vignette);
      b = clampByte(b * vignette);

      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      lumaBuffer[idx] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // 3. Dual-Scale Multi-Radius Clarity & De-Blur Reconstruction
  const fineBoost = 0.68 * strength;
  const clarityBoost = 0.22 * strength;
  const skinSmoothAmt = 0.20;
  for (let y = 2; y < height - 2; y++) {
    const row = y * width;
    for (let x = 2; x < width - 2; x++) {
      const idx = row + x;
      const centerL = lumaBuffer[idx];

      // 3x3 Gaussian blur -> fine high-frequency detail
      const avg3 =
        (lumaBuffer[idx - width - 1] +
          lumaBuffer[idx - width] * 2 +
          lumaBuffer[idx - width + 1] +
          lumaBuffer[idx - 1] * 2 +
          centerL * 4 +
          lumaBuffer[idx + 1] * 2 +
          lumaBuffer[idx + width - 1] +
          lumaBuffer[idx + width] * 2 +
          lumaBuffer[idx + width + 1]) /
        16;

      // 5x5 Sparse blur -> local optical micro-contrast (clarity)
      const avg5 =
        (lumaBuffer[idx - width * 2] +
          lumaBuffer[idx + width * 2] +
          lumaBuffer[idx - 2] +
          lumaBuffer[idx + 2] +
          lumaBuffer[idx - width - 1] +
          lumaBuffer[idx - width + 1] +
          lumaBuffer[idx + width - 1] +
          lumaBuffer[idx + width + 1] +
          avg3 * 4) /
        12;

      const fineDetail = centerL - avg3;
      const medDetail = centerL - avg5;
      const absFine = Math.abs(fineDetail);

      let delta = 0;
      if (absFine < 3.6) {
        // Softly denoise micro-grain on smooth skin/background while preserving subtle clarity
        delta = -fineDetail * skinSmoothAmt + medDetail * (clarityBoost * 0.45);
      } else if (absFine < 54) {
        // Restore razor-sharp detail on eyes, brows, hair, and uniform badges
        delta = fineDetail * fineBoost + Math.max(-28, Math.min(28, medDetail)) * clarityBoost;
      } else {
        // Soft-clamp high-contrast edges cleanly without harsh white halos
        delta = Math.sign(fineDetail) * 54 * fineBoost * 0.65;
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
 * Computes pixel-accurate image placement inside a portrait frame so CSS preview,
 * lightbox view, and exported 1200x1500 Canvas render match 1:1.
 * Allows free panning (left/right & up/down) even when zoom <= 1.0 or aspect matches 4:5.
 */
export function computePortraitDrawRect(
  imgW,
  imgH,
  frameW,
  frameH,
  { zoom = 1, offsetX = 50, offsetY = 50 } = {}
) {
  const safeImgW = Math.max(1, Number(imgW) || 1);
  const safeImgH = Math.max(1, Number(imgH) || 1);
  const safeZoom = Math.min(4, Math.max(0.5, Number(zoom) || 1));

  const baseScale = Math.max(frameW / safeImgW, frameH / safeImgH);
  const finalScale = baseScale * safeZoom;
  const drawW = safeImgW * finalScale;
  const drawH = safeImgH * finalScale;

  const panRangeX = Math.max(frameW * 0.5, drawW - frameW);
  const panRangeY = Math.max(frameH * 0.5, drawH - frameH);

  const clampedX = Math.min(100, Math.max(0, Number(offsetX ?? 50)));
  const clampedY = Math.min(100, Math.max(0, Number(offsetY ?? 50)));
  const normX = (clampedX - 50) / 50; // -1 .. +1
  const normY = (clampedY - 50) / 50; // -1 .. +1

  const drawX = (frameW - drawW) / 2 - normX * (panRangeX / 2);
  const drawY = (frameH - drawH) / 2 - normY * (panRangeY / 2);

  return { drawX, drawY, drawW, drawH, finalScale, panRangeX, panRangeY };
}

/**
 * Progressively upscales a cropped source region onto a target size in <=1.45x steps
 * so zoomed low-res crops add pixels smoothly without blurry bilinear smearing.
 */
function buildProgressiveCanvas(img, srcX, srcY, srcW, srcH, dstW, dstH) {
  const outW = Math.max(1, Math.round(dstW));
  const outH = Math.max(1, Math.round(dstH));
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = outW;
  targetCanvas.height = outH;

  if (srcW >= outW * 0.85 || srcH >= outH * 0.85) {
    const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    return targetCanvas;
  }

  let curCanvas = document.createElement('canvas');
  curCanvas.width = Math.max(1, Math.round(srcW));
  curCanvas.height = Math.max(1, Math.round(srcH));
  const curCtx = curCanvas.getContext('2d');
  curCtx.imageSmoothingEnabled = true;
  curCtx.imageSmoothingQuality = 'high';
  curCtx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, curCanvas.width, curCanvas.height);

  let safety = 0;
  while ((curCanvas.width < outW || curCanvas.height < outH) && safety < 6) {
    safety++;
    const nextW = Math.min(outW, Math.round(curCanvas.width * 1.4));
    const nextH = Math.min(outH, Math.round(curCanvas.height * 1.4));
    const isFinal = nextW >= outW && nextH >= outH;
    const stepCanvas = isFinal ? targetCanvas : document.createElement('canvas');
    if (!isFinal) {
      stepCanvas.width = nextW;
      stepCanvas.height = nextH;
    }
    const stepCtx = stepCanvas.getContext('2d', { willReadFrequently: isFinal });
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(curCanvas, 0, 0, curCanvas.width, curCanvas.height, 0, 0, stepCanvas.width, stepCanvas.height);
    curCanvas = stepCanvas;
    if (isFinal) break;
  }

  return targetCanvas;
}

/**
 * Renders cropped, zoomed, and AI super-resolution (1200x1500) portrait onto a crisp Canvas.
 */
export async function renderCroppedPortraitBlob(
  imageSrc,
  {
    zoom = 1.25,
    offsetX = 50,
    offsetY = 20,
    outWidth = 1200,
    outHeight = 1500,
    aiEnhance = true,
    aiMode = 'natural'
  } = {}
) {
  const img = await loadImageElement(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outWidth, outHeight);

  const { drawX, drawY, drawW, drawH, finalScale } = computePortraitDrawRect(
    img.width,
    img.height,
    outWidth,
    outHeight,
    { zoom, offsetX, offsetY }
  );

  const dstX = Math.max(0, drawX);
  const dstY = Math.max(0, drawY);
  const dstRight = Math.min(outWidth, drawX + drawW);
  const dstBottom = Math.min(outHeight, drawY + drawH);
  const dstW = dstRight - dstX;
  const dstH = dstBottom - dstY;

  if (dstW > 1 && dstH > 1) {
    const srcX = Math.max(0, (dstX - drawX) / finalScale);
    const srcY = Math.max(0, (dstY - drawY) / finalScale);
    const srcW = Math.max(1, Math.min(img.width - srcX, dstW / finalScale));
    const srcH = Math.max(1, Math.min(img.height - srcY, dstH / finalScale));
    const regionCanvas = buildProgressiveCanvas(img, srcX, srcY, srcW, srcH, dstW, dstH);
    ctx.drawImage(regionCanvas, dstX, dstY, dstW, dstH);
  }

  if (aiEnhance) {
    const imgData = ctx.getImageData(0, 0, outWidth, outHeight);
    applySonyAlphaEnhancement(imgData, aiMode);
    ctx.putImageData(imgData, 0, 0);
  }

  const webpDataUrl = canvas.toDataURL('image/webp', 0.86);
  const useWebp = webpDataUrl.startsWith('data:image/webp');
  const dataUrl = useWebp ? webpDataUrl : canvas.toDataURL('image/jpeg', 0.88);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve({
          blob,
          dataUrl: markCroppedUrl(dataUrl)
        });
      },
      useWebp ? 'image/webp' : 'image/jpeg',
      useWebp ? 0.86 : 0.88
    );
  });
}

/**
 * Generates an instant HD Sony Alpha AI enhanced preview source for the Edit Photo Studio
 * (upscales small photos cleanly up to 1200px so preview shows realistic pixel clarity).
 */
export async function generateEnhancedPreviewUrl(imageSrc, aiMode = 'natural') {
  const img = await loadImageElement(imageSrc);
  const maxDim = Math.max(img.width, img.height);
  const targetMaxDim = Math.min(1280, Math.max(960, Math.round(maxDim * 1.35)));
  const scale = targetMaxDim / Math.max(1, maxDim);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = buildProgressiveCanvas(img, 0, 0, img.width, img.height, w, h);

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return imageSrc;

  const imgData = ctx.getImageData(0, 0, w, h);
  applySonyAlphaEnhancement(imgData, aiMode);
  ctx.putImageData(imgData, 0, 0);

  return canvas.toDataURL('image/jpeg', 0.92);
}
