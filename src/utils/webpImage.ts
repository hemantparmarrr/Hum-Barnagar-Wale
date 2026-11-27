import { sanitizeImageSrc } from './security';

const webpDataUrlCache = new Map<string, string>();
let cachedSupportsWebP: boolean | null = null;

export function browserSupportsWebPEncode(): boolean {
  if (cachedSupportsWebP !== null) return cachedSupportsWebP;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const out = canvas.toDataURL('image/webp', 0.7);
    cachedSupportsWebP = out.startsWith('data:image/webp');
  } catch {
    cachedSupportsWebP = false;
  }
  return cachedSupportsWebP;
}

/**
 * Compresses an uploaded File to lightweight WebP (default 720px max, q=0.72)
 * so Directory photos open quickly even on slow 4G/rural connections.
 */
export function compressFileToWebP(
  file: File,
  options?: { maxDim?: number; quality?: number }
): Promise<string> {
  const maxDim = options?.maxDim ?? 720;
  const quality = options?.quality ?? 0.72;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('फोटो पढ़ने में त्रुटि'));
    reader.onload = (ev) => {
      const rawDataUrl = String(ev.target?.result || '');
      if (!rawDataUrl) {
        reject(new Error('खाली इमेज डेटा'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.max(1, Math.round((height * maxDim) / width));
              width = maxDim;
            } else {
              width = Math.max(1, Math.round((width * maxDim) / height));
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          if (browserSupportsWebPEncode()) {
            const webpOut = canvas.toDataURL('image/webp', quality);
            if (webpOut && webpOut.startsWith('data:image/webp')) {
              resolve(webpOut);
              return;
            }
          }
          resolve(canvas.toDataURL('image/jpeg', Math.min(0.76, quality + 0.04)));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Converts a heavy legacy base64 JPEG/PNG data URL to compact WebP on-the-fly
 * and caches the result in memory by content signature + target width.
 */
export function compressDataUrlToWebPClient(
  rawDataUrl: string,
  maxWidth = 640,
  quality = 0.72
): Promise<string> {
  if (!rawDataUrl || !rawDataUrl.startsWith('data:image/')) {
    return Promise.resolve(rawDataUrl);
  }
  if (rawDataUrl.startsWith('data:image/webp') || rawDataUrl.startsWith('data:image/svg')) {
    return Promise.resolve(rawDataUrl);
  }
  // Small data URLs (< 24 KB) don't need client re-encoding
  if (rawDataUrl.length < 24_000 || !browserSupportsWebPEncode()) {
    return Promise.resolve(rawDataUrl);
  }

  const cacheKey = `${maxWidth}:${quality}:${rawDataUrl.length}:${rawDataUrl.slice(0, 64)}:${rawDataUrl.slice(-32)}`;
  const cached = webpDataUrlCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(rawDataUrl);
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.max(1, Math.round((height * maxWidth) / width));
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        const out = canvas.toDataURL('image/webp', quality);
        const finalUrl = out && out.startsWith('data:image/webp') && out.length < rawDataUrl.length ? out : rawDataUrl;
        if (webpDataUrlCache.size > 160) {
          const firstKey = webpDataUrlCache.keys().next().value;
          if (firstKey) webpDataUrlCache.delete(firstKey);
        }
        webpDataUrlCache.set(cacheKey, finalUrl);
        resolve(finalUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.src = rawDataUrl;
  });
}

/**
 * Rewrites local static asset / upload URLs and supported CDN URLs
 * to lightweight WebP delivery URLs sized for fast 4G loading.
 */
export function toFastWebPUrl(rawUrl?: string, width = 640, quality = 72): string {
  const safe = sanitizeImageSrc(rawUrl || '');
  if (!safe) return '';

  // Already optimized WebP or inline SVG or already hitting our WebP route
  if (
    safe.startsWith('data:image/webp') ||
    safe.startsWith('data:image/svg') ||
    safe.startsWith('/api/media/webp')
  ) {
    return safe;
  }

  // Local static assets or uploads -> route through server-side Sharp WebP compressor & disk cache
  if (
    (safe.startsWith('/assets/') || safe.startsWith('/uploads/')) &&
    !/\.(svg|webp)(\?|$)/i.test(safe)
  ) {
    const clampedW = Math.min(1200, Math.max(80, Math.round(width)));
    const clampedQ = Math.min(85, Math.max(40, Math.round(quality)));
    return `/api/media/webp?src=${encodeURIComponent(safe)}&w=${clampedW}&q=${clampedQ}`;
  }

  // Known CDN URLs supporting native WebP query parameters
  if (/^https?:\/\/images\.unsplash\.com\//i.test(safe)) {
    try {
      const parsed = new URL(safe);
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('w', String(Math.min(1000, Math.max(120, Math.round(width)))));
      parsed.searchParams.set('q', String(Math.min(82, Math.max(45, Math.round(quality)))));
      return parsed.toString();
    } catch {
      return safe;
    }
  }

  return safe;
}
