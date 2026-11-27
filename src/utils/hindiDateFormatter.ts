/**
 * Centralized Hindi date formatting utility for News Articles, Social Posts,
 * Comments, and Portal Updates.
 *
 * Always formats dates consistently in IST (Asia/Kolkata) using canonical Hindi
 * month names — e.g. '12 नवंबर 2026' or '12 नवंबर 2026, 4:35 PM' — regardless
 * of browser locale quirks.
 */

export const HINDI_MONTH_NAMES = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
] as const;

export type HindiDateInput =
  | string
  | number
  | Date
  | { seconds: number; nanoseconds?: number }
  | { toDate: () => Date }
  | null
  | undefined;

export interface FormatHindiDateOptions {
  /** Append localized 12-hour IST time, e.g. '12 नवंबर 2026, 4:35 PM' */
  includeTime?: boolean;
  /** Target IANA timezone (defaults to 'Asia/Kolkata') */
  timeZone?: string;
  /** Fallback string returned if input is empty or invalid (defaults to '') */
  fallback?: string;
}

const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Safely parses strings, timestamps, Date objects, or Firestore-like timestamps
 * into a valid Date instance (or null if invalid).
 */
export function parseValidDate(input: HindiDateInput): Date | null {
  if (input === null || input === undefined || input === '') return null;

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    const ms = input < 1e12 ? input * 1000 : input;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  if (typeof input === 'object') {
    if ('toDate' in input && typeof input.toDate === 'function') {
      try {
        const d = input.toDate();
        return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
      } catch {
        return null;
      }
    }
    if ('seconds' in input && typeof input.seconds === 'number' && Number.isFinite(input.seconds)) {
      const d = new Date(input.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  const trimmed = String(input).trim();
  if (!trimmed) return null;

  // Avoid UTC-midnight off-by-one-day shifts for date-only strings like '2026-11-12'
  const dateOnlyMatch = ISO_DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const [, y, m, day] = dateOnlyMatch;
    const d = new Date(`${y}-${m}-${day}T12:00:00+05:30`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats any supported date value into a readable Hindi localized format,
 * e.g. '12 नवंबर 2026' (or '12 नवंबर 2026, 4:35 PM' when `includeTime` is true).
 */
export function formatHindiDate(
  input: HindiDateInput,
  options: FormatHindiDateOptions = {}
): string {
  const { includeTime = false, timeZone = 'Asia/Kolkata', fallback = '' } = options;
  const date = parseValidDate(input);
  if (!date) return fallback;

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      ...(includeTime
        ? {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          }
        : {}),
    }).formatToParts(date);

    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value || '';

    const day = Number(getPart('day'));
    const monthIndex = Number(getPart('month')) - 1;
    const year = getPart('year');
    const hindiMonth = HINDI_MONTH_NAMES[monthIndex];

    if (day && hindiMonth && year) {
      const baseDate = `${day} ${hindiMonth} ${year}`;
      if (!includeTime) return baseDate;

      const hour = getPart('hour');
      const minute = getPart('minute');
      const dayPeriod = getPart('dayPeriod');
      if (hour && minute) {
        return dayPeriod
          ? `${baseDate}, ${hour}:${minute} ${dayPeriod}`
          : `${baseDate}, ${hour}:${minute}`;
      }
      return baseDate;
    }
  } catch {
    // Fallback below if Intl timeZone lookup fails
  }

  const day = date.getDate();
  const hindiMonth = HINDI_MONTH_NAMES[date.getMonth()] || '';
  const year = date.getFullYear();
  const baseDate = `${day} ${hindiMonth} ${year}`.trim();
  if (!includeTime) return baseDate || fallback;

  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${baseDate}, ${hours12}:${minutes} ${period}`;
}

/**
 * Formats a date with IST time in Hindi format, e.g. '12 नवंबर 2026, 4:35 PM'.
 */
export function formatHindiDateTime(input: HindiDateInput, fallback = ''): string {
  return formatHindiDate(input, { includeTime: true, fallback });
}

/**
 * Formats News Article publication dates into readable Hindi format, e.g. '12 नवंबर 2026'.
 */
export function formatNewsDate(publishedAt: HindiDateInput, fallback = ''): string {
  return formatHindiDate(publishedAt, { includeTime: false, fallback });
}

/**
 * Formats Social Post & Comment dates into readable Hindi format,
 * e.g. '12 नवंबर 2026' or '12 नवंबर 2026, 4:35 PM'.
 */
export function formatSocialPostDate(
  createdAt: HindiDateInput,
  options: { includeTime?: boolean; fallback?: string } = {}
): string {
  return formatHindiDate(createdAt, options);
}
