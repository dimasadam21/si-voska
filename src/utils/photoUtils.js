/**
 * Shared helpers for candidate portrait cropping, zooming, and proportional display framing.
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

/**
 * Crops and zooms any image URL / Data URL onto a crisp 4:5 portrait canvas (default 600x760)
 * matching CSS object-cover + zoom + object-position percentage framing.
 */
export function renderCroppedPortraitBlob(
  imageSrc,
  { zoom = 1.25, offsetX = 50, offsetY = 20, outWidth = 600, outHeight = 760 } = {}
) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!imageSrc.startsWith('data:') && !imageSrc.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = outWidth;
        canvas.height = outHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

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

        const webpDataUrl = canvas.toDataURL('image/webp', 0.88);
        const dataUrl = webpDataUrl.startsWith('data:image/webp')
          ? webpDataUrl
          : canvas.toDataURL('image/jpeg', 0.88);

        canvas.toBlob(
          (blob) => {
            resolve({
              blob,
              dataUrl: markCroppedUrl(dataUrl)
            });
          },
          webpDataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
          0.88
        );
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk crop'));
    img.src = imageSrc;
  });
}
