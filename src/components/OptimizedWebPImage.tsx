import React, { useEffect, useMemo, useState } from 'react';
import { Store } from 'lucide-react';
import { sanitizeImageSrc } from '../utils/security';
import { compressDataUrlToWebPClient, toFastWebPUrl } from '../utils/webpImage';

interface OptimizedWebPImageProps {
  src?: string;
  alt: string;
  width?: number;
  quality?: number;
  priority?: boolean;
  className?: string;
  fallbackClassName?: string;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
}

/**
 * Fast WebP-first image loader for Directory cards, avatars, banners, and galleries.
 * - Routes local assets through server-side Sharp WebP cache (/api/media/webp)
 * - Re-encodes heavy legacy base64 JPEG/PNG strings into lightweight WebP client-side
 * - Uses native lazy loading + async decoding + clean shimmer placeholder for 4G networks
 * - Guarantees zero broken image icons via graceful fallback
 */
export const OptimizedWebPImage: React.FC<OptimizedWebPImageProps> = ({
  src,
  alt,
  width = 560,
  quality = 72,
  priority = false,
  className = '',
  fallbackClassName,
  onClick,
}) => {
  const sanitizedOriginal = useMemo(() => sanitizeImageSrc(src || ''), [src]);
  const initialFastSrc = useMemo(
    () => toFastWebPUrl(sanitizedOriginal, width, quality),
    [sanitizedOriginal, width, quality]
  );

  const [resolvedSrc, setResolvedSrc] = useState<string>(initialFastSrc);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);
  const [triedFallback, setTriedFallback] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setTriedFallback(false);
    setLoaded(false);

    if (!sanitizedOriginal) {
      setResolvedSrc('');
      return;
    }

    if (
      sanitizedOriginal.startsWith('data:image/') &&
      !sanitizedOriginal.startsWith('data:image/webp') &&
      !sanitizedOriginal.startsWith('data:image/svg')
    ) {
      // Immediately show compressed WebP version once encoded (cached in memory after 1st load)
      setResolvedSrc(sanitizedOriginal);
      compressDataUrlToWebPClient(sanitizedOriginal, width, quality / 100).then((webpUrl) => {
        if (active && webpUrl && webpUrl !== sanitizedOriginal) {
          setResolvedSrc(webpUrl);
        }
      });
    } else {
      setResolvedSrc(initialFastSrc);
    }

    return () => {
      active = false;
    };
  }, [sanitizedOriginal, initialFastSrc, width, quality]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt || 'प्रतिष्ठान फोटो'}
        className={
          fallbackClassName ||
          `${className} bg-gradient-to-br from-slate-100 to-indigo-50 text-indigo-400 flex items-center justify-center`
        }
      >
        <Store className="w-6 h-6 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'low'}
      referrerPolicy="no-referrer"
      onClick={onClick}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (!triedFallback && resolvedSrc !== sanitizedOriginal && sanitizedOriginal) {
          setTriedFallback(true);
          setResolvedSrc(sanitizedOriginal);
        } else {
          setFailed(true);
        }
      }}
      className={`${className} transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-90 bg-slate-100'
      }`}
    />
  );
};
