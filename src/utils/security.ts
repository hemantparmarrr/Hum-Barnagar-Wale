/**
 * Cyber Security Utilities for "Hum Barnagar Wale"
 * Protects against XSS (Cross-Site Scripting), malicious URL schemes (javascript:/data:/vbscript:),
 * Prototype Pollution, and HTML Entity Injection.
 */

/**
 * Escapes HTML special characters to prevent Reflected/Stored XSS when injecting into HTML templates.
 */
export function escapeHtml(unsafe: string | undefined | null): string {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Strips dangerous XSS vectors (<script>, <iframe>, javascript: URIs, inline on*= handlers) from user text.
 */
export function sanitizeText(input: string | undefined | null): string {
  if (!input) return '';
  return String(input)
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*(iframe|object|embed|applet|meta|link|style|base|form)[^>]*>/gi, '')
    .replace(/\b(javascript|vbscript)\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/\bon[a-z]+\s*=\s*(['"][^'"]*['"]|[^\s>]+)/gi, '')
    .trim();
}

/**
 * Validates and sanitizes external/navigation URLs for safe use in <a href={...}>.
 * Strictly blocks javascript:, vbscript:, data:, and file: protocols.
 */
export function sanitizeUrl(rawUrl: string | undefined | null, fallback = '#'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // Strip control characters and whitespace tricks used to bypass protocol checks
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F-\u009F\s]+/g, '').toLowerCase();

  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:') ||
    normalized.startsWith('file:') ||
    normalized.startsWith('blob:')
  ) {
    return fallback;
  }

  // Allow safe relative paths
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  // Allow http:, https:, mailto:, tel:
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return trimmed;
    }
    return fallback;
  } catch {
    // If missing protocol but looks like a valid domain (e.g. www.bhaskar.com), prepend https://
    if (/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return fallback;
  }
}

/**
 * Validates image sources (<img src={...}>).
 * Allows https://, http://, safe relative paths (/...), and raster base64 data:image/(png|jpeg|jpg|webp|gif).
 * Blocks data:image/svg+xml (which can embed <script>) and javascript: URIs.
 */
export function sanitizeImageSrc(rawSrc: string | undefined | null, fallback = ''): string {
  if (!rawSrc || typeof rawSrc !== 'string') return fallback;
  const trimmed = rawSrc.trim();
  if (!trimmed) return fallback;

  const normalized = trimmed.replace(/[\u0000-\u001F\u007F-\u009F\s]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/') ||
    normalized.startsWith('data:image/svg')
  ) {
    return fallback;
  }

  // Allow safe raster base64 images uploaded by users/admins (fast prefix check without full-buffer regex backtracking)
  if (/^data:image\/[a-z0-9.+-]+(?:;[^,]+)*;base64,/i.test(trimmed)) {
    const headerSlice = trimmed.slice(0, 256).toLowerCase();
    if (headerSlice.includes('<script') || headerSlice.includes('javascript:')) {
      return fallback;
    }
    return trimmed;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Recursively sanitizes objects against Prototype Pollution (__proto__, constructor, prototype)
 * and XSS payloads in string properties.
 */
export function sanitizePayloadDeep<T>(input: T, depth = 0): T {
  if (depth > 8 || input === null || input === undefined) {
    return input;
  }
  if (typeof input === 'string') {
    // Preserve valid raster base64 image data URLs without corrupting base64 content
    if (/^data:image\/[a-z0-9.+-]+(?:;[^,]+)*;base64,/i.test(input)) {
      return sanitizeImageSrc(input) as unknown as T;
    }
    // Preserve valid base64 PDF, video, audio, or binary media uploads (including codec parameters)
    if (
      /^data:(application\/pdf|application\/octet-stream|video\/[a-z0-9.+-]+|audio\/[a-z0-9.+-]+)(?:;[^,]+)*;base64,/i.test(
        input
      )
    ) {
      return input;
    }
    return sanitizeText(input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizePayloadDeep(item, depth + 1)) as unknown as T;
  }
  if (typeof input === 'object') {
    const cleanObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(input as Record<string, any>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      cleanObj[key] = sanitizePayloadDeep(value, depth + 1);
    }
    return cleanObj as T;
  }
  return input;
}
