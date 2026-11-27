import { useEffect, useRef, useState } from 'react';
import { AppLanguageCode } from '../types';

export interface AppLanguageOption {
  code: AppLanguageCode;
  nativeName: string;
  hindiName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_APP_LANGUAGES: AppLanguageOption[] = [
  { code: 'hi', nativeName: 'हिन्दी', hindiName: 'हिन्दी (मूल)', englishName: 'Hindi', dir: 'ltr' },
  { code: 'en', nativeName: 'English', hindiName: 'अंग्रेज़ी', englishName: 'English', dir: 'ltr' },
  { code: 'gu', nativeName: 'ગુજરાતી', hindiName: 'गुजराती', englishName: 'Gujarati', dir: 'ltr' },
  { code: 'mr', nativeName: 'मराठी', hindiName: 'मराठी', englishName: 'Marathi', dir: 'ltr' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', hindiName: 'पंजाबी', englishName: 'Punjabi', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', hindiName: 'बांग्ला', englishName: 'Bengali', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', hindiName: 'उर्दू', englishName: 'Urdu', dir: 'rtl' },
  { code: 'ta', nativeName: 'தமிழ்', hindiName: 'तमिल', englishName: 'Tamil', dir: 'ltr' },
  { code: 'te', nativeName: 'తెలుగు', hindiName: 'तेलुगु', englishName: 'Telugu', dir: 'ltr' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', hindiName: 'कन्नड़', englishName: 'Kannada', dir: 'ltr' },
  { code: 'ml', nativeName: 'മലയാളം', hindiName: 'मलयालम', englishName: 'Malayalam', dir: 'ltr' },
];

export const APP_LANGUAGE_STORAGE_KEY = 'bn_app_language';
const CLIENT_CACHE_PREFIX = 'bn_tr_cache_v1_';
const MAX_LOCAL_CACHE_ENTRIES = 2200;

const VALID_LANG_SET = new Set<AppLanguageCode>(SUPPORTED_APP_LANGUAGES.map((l) => l.code));

export function isValidAppLanguageCode(value: unknown): value is AppLanguageCode {
  return typeof value === 'string' && VALID_LANG_SET.has(value.trim().toLowerCase() as AppLanguageCode);
}

export function getStoredAppLanguage(fallback: AppLanguageCode = 'hi'): AppLanguageCode {
  try {
    const raw = localStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
    if (isValidAppLanguageCode(raw)) {
      return raw.trim().toLowerCase() as AppLanguageCode;
    }
  } catch {}
  return fallback;
}

export function saveStoredAppLanguage(lang: AppLanguageCode): void {
  try {
    localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, lang);
  } catch {}
}

export function getLanguageOption(code: AppLanguageCode): AppLanguageOption {
  return SUPPORTED_APP_LANGUAGES.find((l) => l.code === code) || SUPPORTED_APP_LANGUAGES[0];
}

// Per-language client translation memory + localStorage persistence
const memoryCacheByLang = new Map<AppLanguageCode, Map<string, string>>();
const saveTimersByLang = new Map<AppLanguageCode, number>();

function getLangCache(lang: AppLanguageCode): Map<string, string> {
  let cache = memoryCacheByLang.get(lang);
  if (cache) return cache;
  cache = new Map<string, string>();
  try {
    const raw = localStorage.getItem(`${CLIENT_CACHE_PREFIX}${lang}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) {
            cache.set(k, v);
          }
        }
      }
    }
  } catch {}
  memoryCacheByLang.set(lang, cache);
  return cache;
}

function scheduleLangCachePersist(lang: AppLanguageCode) {
  if (typeof window === 'undefined') return;
  if (saveTimersByLang.has(lang)) return;
  const timerId = window.setTimeout(() => {
    saveTimersByLang.delete(lang);
    try {
      const cache = memoryCacheByLang.get(lang);
      if (!cache) return;
      while (cache.size > MAX_LOCAL_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (!oldestKey) break;
        cache.delete(oldestKey);
      }
      const obj: Record<string, string> = {};
      for (const [k, v] of cache.entries()) {
        obj[k] = v;
      }
      localStorage.setItem(`${CLIENT_CACHE_PREFIX}${lang}`, JSON.stringify(obj));
    } catch {}
  }, 1500);
  saveTimersByLang.set(lang, timerId);
}

// Tokens that should never be altered by translation
const SKIP_EXACT_TOKENS = new Set([
  'pdf', 'png', 'jpg', 'jpeg', 'webp', 'csv', 'otp', 'upi', 'qr', 'gps', 'sos',
  'pwa', 'ios', 'android', 'whatsapp', 'youtube', 'instagram', 'facebook', 'gmail',
  'google', 'safari', 'chrome', 'live', 'new', 'pro', 'vip', 'ok', 'km', 'am', 'pm',
  '24x7', '24/7', 'app', 'web', 'sms', 'id', 'no', 'n/a', 'na', 'https', 'http',
  'qr code', 'upi id', 'mp', 'm.p.', 'in',
]);

// Short English UI words acceptable inside Hindi mode without forcing API translation
const HINDI_MODE_ALLOWED_SHORT_ENGLISH = new Set([
  'admin', 'super admin', 'login', 'logout', 'sign in', 'sign up', 'email', 'mobile',
  'ward', 'status', 'date', 'time', 'photo', 'video', 'share', 'like', 'comment',
  'save', 'saved', 'pinned', 'close', 'cancel', 'submit', 'search', 'reset', 'back',
  'next', 'done', 'edit', 'delete', 'view', 'download', 'upload', 'print', 'copy',
  'copied', 'barnagar', 'badnagar', 'ujjain', 'indore', 'bhopal', 'ratlam',
  'hum barnagar wale', 'madhya pradesh', 'india', 'blood', 'donation', 'profile',
  'home', 'news', 'polls', 'jobs', 'help', 'info', 'call', 'chat', 'post', 'posts',
  'story', 'stories', 'verified', 'pending', 'resolved', 'rejected', 'approved',
  'online', 'offline', 'desktop', 'mobile view', 'desktop view', 'full', 'auto',
]);

const HINGLISH_HINT_REGEX =
  /\b(hai|hain|mein|me|kya|nahi|nhi|karo|kare|karen|kripya|aaj|kal|sabhi|hamare|apna|kaise|kahan|batao|chahiye|zaroorat|jarurat|madad|dhanyawad|namaste|shivir|dost|bhai|behen|gaav|gaon|shehar|nagar|seva|samasya|shikayat|sahyog|raktdaan|mandi|bhav|kisan|dukan|kiraya|makan|naukri|sampark|jankari|suchna|badhai)\b/i;

function countRegexMatches(text: string, regex: RegExp): number {
  const m = text.match(regex);
  return m ? m.length : 0;
}

export function shouldTranslateCoreText(core: string, targetLang: AppLanguageCode): boolean {
  if (!core || core.length < 2 || core.length > 2800) return false;

  const lower = core.toLowerCase();
  if (SKIP_EXACT_TOKENS.has(lower)) return false;

  // Skip pure numbers, symbols, timestamps, phone numbers, currency
  if (/^[\d\s₹$€£.,:+\-/%()•·|—–!?@#*&[\]{}'"`~^=<>\\]+$/.test(core)) return false;

  // Skip URLs, emails, @usernames, ticket IDs, blood groups
  if (/^(https?:\/\/|www\.)\S+$/i.test(core)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(core)) return false;
  if (/^@[a-zA-Z0-9_.-]+$/.test(core)) return false;
  if (/^[A-Z]{2,6}-\d{2,10}$/i.test(core)) return false;
  if (/^(A|B|AB|O)[+-]$/i.test(core)) return false;
  if (/^\+?\d[\d\s\-()]{6,}$/.test(core)) return false;

  const devanagari = countRegexMatches(core, /[\u0900-\u097F]/g);
  const latin = countRegexMatches(core, /[A-Za-z]/g);
  const gujarati = countRegexMatches(core, /[\u0A80-\u0AFF]/g);
  const gurmukhi = countRegexMatches(core, /[\u0A00-\u0A7F]/g);
  const bengali = countRegexMatches(core, /[\u0980-\u09FF]/g);
  const arabicUrdu = countRegexMatches(core, /[\u0600-\u06FF]/g);
  const tamil = countRegexMatches(core, /[\u0B80-\u0BFF]/g);
  const telugu = countRegexMatches(core, /[\u0C00-\u0C7F]/g);
  const kannada = countRegexMatches(core, /[\u0C80-\u0CFF]/g);
  const malayalam = countRegexMatches(core, /[\u0D00-\u0D7F]/g);

  const nonDevanagariIndic =
    gujarati + gurmukhi + bengali + arabicUrdu + tamil + telugu + kannada + malayalam;
  const totalLetters = devanagari + latin + nonDevanagariIndic;

  if (totalLetters < 2) return false;

  // Case 1: Target is Hindi (default)
  // Keep native Hindi UI instantaneous, but translate ANY post/info written in English, Hinglish,
  // Gujarati, Punjabi, Bengali, Urdu, Tamil, Telugu, Kannada, Malayalam into Hindi!
  if (targetLang === 'hi') {
    if (nonDevanagariIndic >= 2) return true;
    // Already Hindi (possibly with a small parenthetical English hint like "जनसहयोग (Donation)")
    if (devanagari >= 2) {
      const latinWords = (core.match(/[A-Za-z]{2,}/g) || []).length;
      // Only translate mixed Hindi+English text if there is a substantial English sentence (>= 6 English words)
      return latinWords >= 6 && latin > devanagari;
    }
    // Purely Latin text while user selected Hindi:
    if (latin >= 3) {
      if (HINDI_MODE_ALLOWED_SHORT_ENGLISH.has(lower)) return false;
      const latinWords = core.match(/[A-Za-z]{2,}/g) || [];
      // Translate multi-word English/Hinglish posts, descriptions, notices, comments, or long phrases
      if (latinWords.length >= 2) return true;
      // Single long non-proper word (>= 10 letters)
      if (latin >= 10) return true;
    }
    return false;
  }

  // Case 2: Target is Marathi (uses Devanagari script like Hindi, so translate Hindi/other text too!)
  if (targetLang === 'mr') {
    return true;
  }

  // Case 3: Target is English
  if (targetLang === 'en') {
    if (devanagari > 0 || nonDevanagariIndic > 0) return true;
    // Purely Latin text: only translate if it looks like Hinglish (Romanized Hindi post)
    const latinWords = core.match(/[A-Za-z]{2,}/g) || [];
    if (latinWords.length >= 3 && HINGLISH_HINT_REGEX.test(core)) {
      return true;
    }
    return false;
  }

  // Case 4: Other Indian scripts (gu, pa, bn, ur, ta, te, kn, ml)
  const targetScriptCounts: Partial<Record<AppLanguageCode, number>> = {
    gu: gujarati,
    pa: gurmukhi,
    bn: bengali,
    ur: arabicUrdu,
    ta: tamil,
    te: telugu,
    kn: kannada,
    ml: malayalam,
  };
  const targetCount = targetScriptCounts[targetLang] || 0;
  const otherLetters = totalLetters - targetCount;
  // Already predominantly in the target script
  if (targetCount >= 2 && otherLetters <= 2 && targetCount / totalLetters >= 0.85) {
    return false;
  }
  return true;
}

const SKIP_TAG_NAMES = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'INPUT',
  'CODE',
  'PRE',
  'SVG',
  'MATH',
  'IFRAME',
  'CANVAS',
  'AUDIO',
  'VIDEO',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

function isInsideSkippedSubtree(node: Node | null): boolean {
  let curr: Node | null = node;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const el = curr as Element;
      if (SKIP_TAG_NAMES.has(el.tagName)) return true;
      if (el.getAttribute('data-no-translate') === 'true') return true;
      if (el.getAttribute('translate') === 'no') return true;
      if ((el as HTMLElement).isContentEditable) return true;
    }
    curr = curr.parentNode;
  }
  return false;
}

function splitEdgeWhitespace(raw: string): { leading: string; core: string; trailing: string } {
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return { leading: '', core: raw, trailing: '' };
  return { leading: match[1], core: match[2], trailing: match[3] };
}

// Track original vs applied values across the app lifetime (safe across React re-renders)
const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();
const trackedTextNodes = new Set<Text>();

const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const appliedAttrMap = new WeakMap<Element, Map<string, string>>();
const trackedAttrElements = new Set<Element>();

// In-flight deduplication across batches
const inflightKeyMap = new Map<string, Promise<string | null>>();

async function fetchTranslationBatch(
  targetLang: AppLanguageCode,
  texts: string[]
): Promise<Record<string, string>> {
  const res = await fetch('/api/translate/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetLang, texts }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || 'अनुवाद सर्वर से उत्तर नहीं मिला।');
  }
  return (data?.translations && typeof data.translations === 'object' ? data.translations : {}) as Record<
    string,
    string
  >;
}

export interface TranslationEngineStatus {
  isTranslating: boolean;
  translationError: string | null;
  clearTranslationError: () => void;
}

/**
 * React-safe whole-app & dynamic user content live translation engine.
 * - Translates all UI labels, headings, buttons, placeholders AND citizen posts/news/descriptions
 *   from ANY source language into the language selected in the user's Profile.
 * - Never destroys or replaces DOM nodes (preserves React fiber references cleanly).
 */
export function useAppLanguageTranslation(targetLang: AppLanguageCode): TranslationEngineStatus {
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const activeLangRef = useRef<AppLanguageCode>(targetLang);
  const generationRef = useRef<number>(0);

  useEffect(() => {
    activeLangRef.current = targetLang;
    generationRef.current += 1;
    const currentGen = generationRef.current;

    // Update <html lang="...">
    const langOpt = getLanguageOption(targetLang);
    try {
      document.documentElement.lang = langOpt.code;
    } catch {}

    const rootEl = document.getElementById('root') || document.body;
    if (!rootEl) return;

    const langCache = getLangCache(targetLang);

    // Pending strings -> nodes waiting for translation
    const pendingTextNodes = new Map<string, Set<Text>>();
    const pendingAttrTargets = new Map<string, Set<{ el: Element; attr: string }>>();
    let flushTimer: number | null = null;
    let activeRequests = 0;
    let isInternalMutation = false;

    const updateBusyState = () => {
      if (generationRef.current !== currentGen) return;
      setIsTranslating(activeRequests > 0 || pendingTextNodes.size > 0 || pendingAttrTargets.size > 0);
    };

    const setTextNodeSafely = (node: Text, nextValue: string) => {
      if (!node.isConnected) return;
      if (node.nodeValue === nextValue) {
        appliedTextMap.set(node, nextValue);
        return;
      }
      isInternalMutation = true;
      try {
        node.nodeValue = nextValue;
        appliedTextMap.set(node, nextValue);
      } finally {
        isInternalMutation = false;
      }
    };

    const setAttrSafely = (el: Element, attr: string, nextValue: string) => {
      if (!el.isConnected) return;
      let elApplied = appliedAttrMap.get(el);
      if (!elApplied) {
        elApplied = new Map<string, string>();
        appliedAttrMap.set(el, elApplied);
      }
      if (el.getAttribute(attr) === nextValue) {
        elApplied.set(attr, nextValue);
        return;
      }
      isInternalMutation = true;
      try {
        el.setAttribute(attr, nextValue);
        elApplied.set(attr, nextValue);
      } finally {
        isInternalMutation = false;
      }
    };

    const scheduleFlush = () => {
      if (flushTimer !== null) return;
      flushTimer = window.setTimeout(() => {
        flushTimer = null;
        void flushPendingBatches();
      }, 95);
    };

    const processTextNode = (node: Text) => {
      if (!node.isConnected) {
        trackedTextNodes.delete(node);
        return;
      }
      if (isInsideSkippedSubtree(node.parentNode)) return;

      const currentVal = node.nodeValue ?? '';
      const lastApplied = appliedTextMap.get(node);

      // Detect whether React/app rendered fresh original text into this node
      if (!originalTextMap.has(node) || (lastApplied !== undefined && currentVal !== lastApplied)) {
        originalTextMap.set(node, currentVal);
      }

      trackedTextNodes.add(node);
      const originalRaw = originalTextMap.get(node) ?? currentVal;
      const { leading, core, trailing } = splitEdgeWhitespace(originalRaw);

      if (!shouldTranslateCoreText(core, targetLang)) {
        // Restore original text if previously translated to another language
        if (currentVal !== originalRaw) {
          setTextNodeSafely(node, originalRaw);
        } else {
          appliedTextMap.set(node, originalRaw);
        }
        return;
      }

      const cached = langCache.get(core);
      if (cached !== undefined) {
        setTextNodeSafely(node, `${leading}${cached}${trailing}`);
        return;
      }

      // Queue for server batch translation
      let set = pendingTextNodes.get(core);
      if (!set) {
        set = new Set<Text>();
        pendingTextNodes.set(core, set);
      }
      set.add(node);
      scheduleFlush();
    };

    const processElementAttrs = (el: Element) => {
      if (!el.isConnected) {
        trackedAttrElements.delete(el);
        return;
      }
      if (el.getAttribute('data-no-translate') === 'true' || el.getAttribute('translate') === 'no') {
        return;
      }
      // Allow input/textarea placeholder translation, skip if inside data-no-translate
      if (isInsideSkippedSubtree(el.parentNode)) return;

      let elOrigMap = originalAttrMap.get(el);
      let elAppliedMap = appliedAttrMap.get(el);

      for (const attr of TRANSLATABLE_ATTRS) {
        const currentVal = el.getAttribute(attr);
        if (currentVal === null) continue;

        if (!elOrigMap) {
          elOrigMap = new Map<string, string>();
          originalAttrMap.set(el, elOrigMap);
        }
        const lastApplied = elAppliedMap?.get(attr);
        if (!elOrigMap.has(attr) || (lastApplied !== undefined && currentVal !== lastApplied)) {
          elOrigMap.set(attr, currentVal);
        }

        trackedAttrElements.add(el);
        const originalRaw = elOrigMap.get(attr) ?? currentVal;
        const { leading, core, trailing } = splitEdgeWhitespace(originalRaw);

        if (!shouldTranslateCoreText(core, targetLang)) {
          if (currentVal !== originalRaw) {
            setAttrSafely(el, attr, originalRaw);
          } else {
            if (!elAppliedMap) {
              elAppliedMap = new Map<string, string>();
              appliedAttrMap.set(el, elAppliedMap);
            }
            elAppliedMap.set(attr, originalRaw);
          }
          continue;
        }

        const cached = langCache.get(core);
        if (cached !== undefined) {
          setAttrSafely(el, attr, `${leading}${cached}${trailing}`);
          continue;
        }

        let targetSet = pendingAttrTargets.get(core);
        if (!targetSet) {
          targetSet = new Set();
          pendingAttrTargets.set(core, targetSet);
        }
        targetSet.add({ el, attr });
        scheduleFlush();
      }
    };

    const scanSubtree = (container: Node) => {
      if (container.nodeType === Node.TEXT_NODE) {
        processTextNode(container as Text);
        return;
      }
      if (container.nodeType !== Node.ELEMENT_NODE) return;

      const el = container as Element;
      if (el.getAttribute('data-no-translate') === 'true' || el.getAttribute('translate') === 'no') {
        return;
      }

      processElementAttrs(el);

      if (SKIP_TAG_NAMES.has(el.tagName)) {
        return;
      }

      // Walk attributes on descendant inputs/buttons/elements with placeholder/title/aria-label
      const attrEls = el.querySelectorAll('[placeholder], [title], [aria-label]');
      for (let i = 0; i < attrEls.length; i++) {
        processElementAttrs(attrEls[i]);
      }

      // Walk all text nodes cleanly
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let nextNode: Node | null = walker.nextNode();
      while (nextNode) {
        processTextNode(nextNode as Text);
        nextNode = walker.nextNode();
      }
    };

    const applyTranslationResult = (core: string, translated: string) => {
      const textTargets = pendingTextNodes.get(core);
      if (textTargets) {
        pendingTextNodes.delete(core);
        for (const node of textTargets) {
          if (!node.isConnected) {
            trackedTextNodes.delete(node);
            continue;
          }
          const origRaw = originalTextMap.get(node);
          if (origRaw === undefined) continue;
          const { leading, core: nodeCore, trailing } = splitEdgeWhitespace(origRaw);
          if (nodeCore === core) {
            setTextNodeSafely(node, `${leading}${translated}${trailing}`);
          }
        }
      }

      const attrTargets = pendingAttrTargets.get(core);
      if (attrTargets) {
        pendingAttrTargets.delete(core);
        for (const item of attrTargets) {
          if (!item.el.isConnected) {
            trackedAttrElements.delete(item.el);
            continue;
          }
          const origRaw = originalAttrMap.get(item.el)?.get(item.attr);
          if (origRaw === undefined) continue;
          const { leading, core: attrCore, trailing } = splitEdgeWhitespace(origRaw);
          if (attrCore === core) {
            setAttrSafely(item.el, item.attr, `${leading}${translated}${trailing}`);
          }
        }
      }
    };

    const flushPendingBatches = async () => {
      if (generationRef.current !== currentGen) return;

      const allCores = Array.from(
        new Set<string>([...pendingTextNodes.keys(), ...pendingAttrTargets.keys()])
      );
      if (allCores.length === 0) {
        updateBusyState();
        return;
      }

      // First resolve any strings already cached or currently in-flight
      const toRequest: string[] = [];
      for (const core of allCores) {
        const cached = langCache.get(core);
        if (cached !== undefined) {
          applyTranslationResult(core, cached);
          continue;
        }
        const flightKey = `${targetLang}::${core}`;
        if (!inflightKeyMap.has(flightKey)) {
          toRequest.push(core);
        }
      }

      if (toRequest.length === 0) {
        updateBusyState();
        return;
      }

      // Chunk into fast batches (max 38 strings or ~3600 chars per batch)
      const batches: string[][] = [];
      let currentBatch: string[] = [];
      let currentChars = 0;
      for (const str of toRequest) {
        if (currentBatch.length >= 38 || (currentChars + str.length > 3600 && currentBatch.length > 0)) {
          batches.push(currentBatch);
          currentBatch = [];
          currentChars = 0;
        }
        currentBatch.push(str);
        currentChars += str.length;
      }
      if (currentBatch.length > 0) {
        batches.push(currentBatch);
      }

      // Execute up to 2 batches concurrently for responsive translation
      const runBatch = async (batch: string[]) => {
        if (generationRef.current !== currentGen) return;
        activeRequests += 1;
        updateBusyState();

        let resolveFlight!: (val: Record<string, string>) => void;
        const batchPromise = new Promise<Record<string, string>>((r) => {
          resolveFlight = r;
        });

        for (const item of batch) {
          const fk = `${targetLang}::${item}`;
          inflightKeyMap.set(
            fk,
            batchPromise.then((map) => map[item] ?? null)
          );
        }

        try {
          const translations = await fetchTranslationBatch(targetLang, batch);
          resolveFlight(translations);

          let newlyCached = false;
          for (const sourceStr of batch) {
            const tr = translations[sourceStr];
            if (typeof tr === 'string' && tr.trim()) {
              langCache.set(sourceStr, tr.trim());
              newlyCached = true;
              if (generationRef.current === currentGen) {
                applyTranslationResult(sourceStr, tr.trim());
              }
            } else {
              // Drop from pending so it doesn't loop forever
              pendingTextNodes.delete(sourceStr);
              pendingAttrTargets.delete(sourceStr);
            }
          }
          if (newlyCached) {
            scheduleLangCachePersist(targetLang);
          }
          if (generationRef.current === currentGen) {
            setTranslationError(null);
          }
        } catch (err: any) {
          resolveFlight({});
          for (const sourceStr of batch) {
            pendingTextNodes.delete(sourceStr);
            pendingAttrTargets.delete(sourceStr);
          }
          if (generationRef.current === currentGen) {
            setTranslationError(
              err?.message || 'भाषा अनुवाद करने में समस्या आई। कृपया पुनः प्रयास करें।'
            );
          }
        } finally {
          for (const item of batch) {
            inflightKeyMap.delete(`${targetLang}::${item}`);
          }
          activeRequests = Math.max(0, activeRequests - 1);
          updateBusyState();
        }
      };

      const concurrency = 2;
      let cursor = 0;
      const workers = Array.from({ length: Math.min(concurrency, batches.length) }, async () => {
        while (cursor < batches.length && generationRef.current === currentGen) {
          const batchIndex = cursor++;
          await runBatch(batches[batchIndex]);
        }
      });
      await Promise.all(workers);
    };

    // 1. Re-evaluate all previously tracked nodes immediately (handles switching languages cleanly!)
    for (const node of Array.from(trackedTextNodes)) {
      if (!node.isConnected) {
        trackedTextNodes.delete(node);
        continue;
      }
      processTextNode(node);
    }
    for (const el of Array.from(trackedAttrElements)) {
      if (!el.isConnected) {
        trackedAttrElements.delete(el);
        continue;
      }
      processElementAttrs(el);
    }

    // 2. Full scan of current DOM tree
    scanSubtree(rootEl);

    // 3. Observe all future DOM updates (route/tab switches, newly loaded posts, comments, modals)
    const observer = new MutationObserver((mutations) => {
      if (isInternalMutation || generationRef.current !== currentGen) return;
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          if (mutation.target.nodeType === Node.TEXT_NODE) {
            processTextNode(mutation.target as Text);
          }
        } else if (mutation.type === 'attributes') {
          if (mutation.target.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(mutation.target as Element);
          }
        } else if (mutation.type === 'childList') {
          for (let i = 0; i < mutation.addedNodes.length; i++) {
            scanSubtree(mutation.addedNodes[i]);
          }
        }
      }
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });

    return () => {
      observer.disconnect();
      if (flushTimer !== null) {
        window.clearTimeout(flushTimer);
        flushTimer = null;
      }
      pendingTextNodes.clear();
      pendingAttrTargets.clear();
    };
  }, [targetLang]);

  return {
    isTranslating,
    translationError,
    clearTranslationError: () => setTranslationError(null),
  };
}
