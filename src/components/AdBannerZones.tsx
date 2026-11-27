import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdBannerAlign, AdBannerItem, AdBannerPlacementZone, AdBannersConfig } from '../types';
import { sanitizeImageSrc, sanitizeUrl } from '../utils/security';

export const DEFAULT_AD_BANNERS_CONFIG: AdBannersConfig = {
  items: [],
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

const TARGET_PAGE_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'पूरी वेबसाइट पर (सभी पेज)' },
  { id: 'home', label: 'केवल होम पेज (Home)' },
  { id: 'news', label: 'समाचार व मंडी भाव' },
  { id: 'newspapers', label: 'बड़नगर के सभी अखबार' },
  { id: 'transport', label: 'बस व ट्रेन समय सारणी' },
  { id: 'directory', label: 'व्यापार व सेवा निर्देशिका' },
  { id: 'rentals', label: 'किराए पर उपलब्ध' },
  { id: 'famous', label: 'प्रसिद्ध मंदिर, खान-पान व गौरव' },
  { id: 'avashyakta', label: 'आवश्यकता (मिस्त्री / सेवा)' },
  { id: 'complaints', label: 'जनसमस्या शिकायत डेस्क' },
  { id: 'blood', label: 'रक्तदान सेवा' },
  { id: 'sahyog', label: 'जनसहयोग अभियान' },
  { id: 'membership', label: 'संस्था सदस्यता' },
  { id: 'polls', label: 'जनमत सर्वे व सुझाव' },
  { id: 'contacts', label: 'आपातकालीन संपर्क' },
  { id: 'posts', label: 'सोशल पोस्ट फ़ीड' },
];

const ZONE_LABELS: Record<AdBannerPlacementZone, string> = {
  PAGE_TOP: 'पेज के सबसे ऊपर',
  HOME_MIDDLE: 'होम पेज के बीच में',
  PAGE_BOTTOM: 'पेज के सबसे नीचे',
};

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

/**
 * Compresses an uploaded image file cleanly in browser so it loads instantaneously
 * and stays compact enough for Firestore + localStorage + Server JSON sync.
 */
export async function compressAdBannerImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('इमेज पढ़ने में त्रुटि हुई।'));
    reader.readAsDataURL(file);
  });

  if (!dataUrl.startsWith('data:image/')) {
    throw new Error('कृपया केवल सही इमेज फ़ाइल (JPG, PNG, WEBP) चुनें।');
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1280;
      let width = img.naturalWidth || img.width || 1000;
      let height = img.naturalHeight || img.height || 500;

      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      // Try WebP first, then JPEG; step down quality if needed so each ad image stays <= ~150KB
      const formats = ['image/webp', 'image/jpeg'];
      const qualities = [0.84, 0.72, 0.6, 0.48];
      let bestResult = '';
      for (const fmt of formats) {
        for (const q of qualities) {
          const out = canvas.toDataURL(fmt, q);
          if (!bestResult || out.length < bestResult.length) {
            bestResult = out;
          }
          if (out.startsWith(`data:${fmt}`) && out.length <= 165000) {
            resolve(out);
            return;
          }
        }
      }
      resolve(bestResult || dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function normalizeAndSortAds(items: AdBannerItem[]): AdBannerItem[] {
  return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function getZoneOrderList(currentTab: string): AdBannerPlacementZone[] {
  return currentTab === 'home'
    ? ['PAGE_TOP', 'HOME_MIDDLE', 'PAGE_BOTTOM']
    : ['PAGE_TOP', 'PAGE_BOTTOM'];
}

interface AdBannerStudioModalProps {
  isOpen: boolean;
  editingAd: AdBannerItem | null;
  defaultZone: AdBannerPlacementZone;
  defaultTargetPage: string;
  onClose: () => void;
  onSave: (item: AdBannerItem) => Promise<void> | void;
}

export const AdBannerStudioModal: React.FC<AdBannerStudioModalProps> = ({
  isOpen,
  editingAd,
  defaultZone,
  defaultTargetPage,
  onClose,
  onSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(editingAd?.title || '');
  const [imageUrl, setImageUrl] = useState(editingAd?.imageUrl || '');
  const [linkUrl, setLinkUrl] = useState(editingAd?.linkUrl || '');
  const [placementZone, setPlacementZone] = useState<AdBannerPlacementZone>(
    editingAd?.placementZone || defaultZone
  );
  const [targetPage, setTargetPage] = useState<string>(
    editingAd?.targetPage || defaultTargetPage || 'all'
  );
  const [widthPercent, setWidthPercent] = useState<number>(editingAd?.widthPercent ?? 100);
  const [heightPx, setHeightPx] = useState<number>(editingAd?.heightPx ?? 160);
  const [autoHeight, setAutoHeight] = useState<boolean>(editingAd?.autoHeight ?? false);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>(editingAd?.fitMode || 'contain');
  const [horizontalAlign, setHorizontalAlign] = useState<AdBannerAlign>(
    editingAd?.horizontalAlign || 'center'
  );
  const [offsetXPx, setOffsetXPx] = useState<number>(editingAd?.offsetXPx ?? 0);
  const [marginTopPx, setMarginTopPx] = useState<number>(editingAd?.marginTopPx ?? 8);
  const [marginBottomPx, setMarginBottomPx] = useState<number>(editingAd?.marginBottomPx ?? 8);
  const [borderRadiusPx, setBorderRadiusPx] = useState<number>(editingAd?.borderRadiusPx ?? 14);
  const [showAdBadge, setShowAdBadge] = useState<boolean>(editingAd?.showAdBadge ?? true);
  const [isHidden, setIsHidden] = useState<boolean>(editingAd?.isHidden ?? false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const safePreviewSrc = sanitizeImageSrc(imageUrl, '');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsCompressing(true);
    try {
      const compressed = await compressAdBannerImage(file);
      setImageUrl(compressed);
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanName) setTitle(cleanName.slice(0, 60));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'इमेज अपलोड करने में समस्या आई।');
    } finally {
      setIsCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSrc = sanitizeImageSrc(imageUrl, '');
    if (!cleanedSrc) {
      setErrorMsg('कृपया विज्ञापन इमेज अपलोड करें या सही इमेज URL दर्ज करें।');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const nowIso = new Date().toISOString();
      const item: AdBannerItem = {
        id: editingAd?.id || `ad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.trim() || 'स्थानीय विज्ञापन',
        imageUrl: cleanedSrc,
        linkUrl: linkUrl.trim(),
        placementZone,
        targetPage: targetPage || 'all',
        widthPercent: clampNumber(widthPercent, 20, 100),
        heightPx: clampNumber(heightPx, 60, 520),
        autoHeight,
        fitMode,
        horizontalAlign,
        offsetXPx: clampNumber(offsetXPx, -150, 150),
        marginTopPx: clampNumber(marginTopPx, 0, 80),
        marginBottomPx: clampNumber(marginBottomPx, 0, 80),
        borderRadiusPx: clampNumber(borderRadiusPx, 0, 32),
        showAdBadge,
        sortOrder: editingAd?.sortOrder ?? Date.now(),
        isHidden,
        createdAt: editingAd?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await onSave(item);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'एड बैनर सहेजने में त्रुटि हुई।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border-2 border-indigo-200 shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#1e3a8a] via-indigo-800 to-purple-800 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-black leading-tight">
                {editingAd ? 'एड इमेज व साइज-पोजीशन सेट करें' : 'नई एड इमेज जोड़ें व सेट करें'}
              </h3>
              <p className="text-[11px] text-blue-100">
                एडमिन द्वारा छोटा-बड़ा, ऊपर-नीचे व दाएं-बाएं स्थायी सेटिंग
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto text-xs">
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 font-bold">
              {errorMsg}
            </div>
          )}

          {/* Live Preview Box */}
          <div className="rounded-xl bg-slate-100 border border-slate-300 p-3 space-y-2 overflow-hidden">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>लाइव प्रीव्यू (वेबसाइट पर ऐसा दिखेगा):</span>
              <span className="text-indigo-700 font-mono">
                चौड़ाई {widthPercent}% • {autoHeight ? 'ऑटो ऊँचाई' : `${heightPx}px`} •{' '}
                {horizontalAlign === 'left' ? 'बाएं' : horizontalAlign === 'right' ? 'दाएं' : 'बीच'}
                {offsetXPx !== 0 ? ` (${offsetXPx > 0 ? `+${offsetXPx}` : offsetXPx}px)` : ''}
              </span>
            </div>
            <div
              className="w-full bg-white rounded-lg border border-dashed border-slate-300 p-2 flex overflow-hidden min-h-[90px]"
              style={{
                justifyContent:
                  horizontalAlign === 'left'
                    ? 'flex-start'
                    : horizontalAlign === 'right'
                    ? 'flex-end'
                    : 'center',
              }}
            >
              {safePreviewSrc ? (
                <div
                  className="relative overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs transition-all"
                  style={{
                    width: `${widthPercent}%`,
                    height: autoHeight ? 'auto' : `${Math.min(heightPx, 240)}px`,
                    marginTop: `${Math.min(marginTopPx, 24)}px`,
                    marginBottom: `${Math.min(marginBottomPx, 24)}px`,
                    borderRadius: `${borderRadiusPx}px`,
                    transform: `translateX(${offsetXPx}px)`,
                  }}
                >
                  {showAdBadge && (
                    <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold">
                      विज्ञापन
                    </span>
                  )}
                  <img
                    src={safePreviewSrc}
                    alt={title || 'Ad Preview'}
                    className={`w-full ${autoHeight ? 'h-auto max-h-[240px]' : 'h-full'} ${
                      fitMode === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                </div>
              ) : (
                <div className="w-full py-6 flex flex-col items-center justify-center text-slate-400 gap-1">
                  <ImageIcon className="w-7 h-7" />
                  <span className="font-semibold">नीचे से एड इमेज अपलोड करें या URL डालें</span>
                </div>
              )}
            </div>
          </div>

          {/* Image Upload & URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">1. विज्ञापन इमेज अपलोड करें *</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isCompressing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border-2 border-dashed border-indigo-400 text-indigo-900 font-black flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Upload className="w-4 h-4" />
                <span>{isCompressing ? 'इमेज तैयार हो रही है...' : 'गैलरी / फ़ाइल से इमेज चुनें'}</span>
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">या इमेज लिंक (URL) पेस्ट करें</label>
              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={imageUrl.startsWith('data:') ? 'गैलरी से इमेज चुनी गई है' : 'https://example.com/ad.jpg'}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
              />
            </div>
          </div>

          {/* Title & Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-800 block">विज्ञापन शीर्षक / नाम</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="उदा. श्री गणेश ज्वेलर्स बड़नगर"
                className="w-full p-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-bold"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-800 block">क्लिक लिंक (वैकल्पिक — WhatsApp / Call / Site)</label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://wa.me/91... या tel:+91..."
                className="w-full p-2 rounded-xl border border-slate-300 bg-white text-slate-900"
              />
            </div>
          </div>

          {/* Zone & Page */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
            <div className="space-y-1">
              <label className="font-black text-amber-950 block">ऊपर / बीच / नीचे स्थान (Zone)</label>
              <select
                value={placementZone}
                onChange={(e) => setPlacementZone(e.target.value as AdBannerPlacementZone)}
                className="w-full p-2 rounded-xl border border-amber-300 bg-white text-slate-900 font-bold"
              >
                <option value="PAGE_TOP">⬆️ पेज के सबसे ऊपर (Page Top)</option>
                <option value="HOME_MIDDLE">↕️ होम पेज के बीच में (Home Middle)</option>
                <option value="PAGE_BOTTOM">⬇️ पेज के सबसे नीचे (Page Bottom)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-black text-amber-950 block">किस पेज पर दिखाएं (Target Page)</label>
              <select
                value={targetPage}
                onChange={(e) => setTargetPage(e.target.value)}
                className="w-full p-2 rounded-xl border border-amber-300 bg-white text-slate-900 font-bold"
              >
                {TARGET_PAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Size Controls: छोटा / बड़ा */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 space-y-3">
            <div className="font-black text-blue-950 flex items-center justify-between">
              <span>📐 छोटा / बड़ा साइज सेटिंग (Width & Height)</span>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={autoHeight}
                    onChange={(e) => setAutoHeight(e.target.checked)}
                    className="rounded"
                  />
                  <span>ऑटो ऊँचाई</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>चौड़ाई (छोटा ↔ बड़ा):</span>
                  <span className="text-blue-700 font-mono">{widthPercent}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={widthPercent}
                  onChange={(e) => setWidthPercent(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>ऊँचाई (Height):</span>
                  <span className="text-blue-700 font-mono">
                    {autoHeight ? 'Auto' : `${heightPx}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={520}
                  step={10}
                  disabled={autoHeight}
                  value={heightPx}
                  onChange={(e) => setHeightPx(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer disabled:opacity-40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 shrink-0">इमेज फिट:</span>
                <button
                  type="button"
                  onClick={() => setFitMode('contain')}
                  className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                    fitMode === 'contain'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  पूरी इमेज दिखे (Contain)
                </button>
                <button
                  type="button"
                  onClick={() => setFitMode('cover')}
                  className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                    fitMode === 'cover'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  बॉक्स भरें (Cover)
                </button>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>कोनों की गोलाई:</span>
                  <span className="text-blue-700 font-mono">{borderRadiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  step={2}
                  value={borderRadiusPx}
                  onChange={(e) => setBorderRadiusPx(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Horizontal & Vertical Position Controls: दाएं-बाएं व ऊपर-नीचे */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-3">
            <div className="font-black text-emerald-950">
              🧭 दाएं-बाएं व ऊपर-नीचे सूक्ष्म सेटिंग (Position Offset)
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-700">दाएं / बाएं स्थान:</span>
              <button
                type="button"
                onClick={() => setHorizontalAlign('left')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  horizontalAlign === 'left'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" /> बाएं (Left)
              </button>
              <button
                type="button"
                onClick={() => setHorizontalAlign('center')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  horizontalAlign === 'center'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                <AlignCenter className="w-3.5 h-3.5" /> बीच (Center)
              </button>
              <button
                type="button"
                onClick={() => setHorizontalAlign('right')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  horizontalAlign === 'right'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                <AlignRight className="w-3.5 h-3.5" /> दाएं (Right)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>बाएं ◀ ▶ दाएं खिसकाएं:</span>
                  <span className="text-emerald-700 font-mono">{offsetXPx}px</span>
                </div>
                <input
                  type="range"
                  min={-150}
                  max={150}
                  step={5}
                  value={offsetXPx}
                  onChange={(e) => setOffsetXPx(Number(e.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>ऊपर से दूरी (Top):</span>
                  <span className="text-emerald-700 font-mono">{marginTopPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={4}
                  value={marginTopPx}
                  onChange={(e) => setMarginTopPx(Number(e.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>नीचे से दूरी (Bottom):</span>
                  <span className="text-emerald-700 font-mono">{marginBottomPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={4}
                  value={marginBottomPx}
                  onChange={(e) => setMarginBottomPx(Number(e.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAdBadge}
                  onChange={(e) => setShowAdBadge(e.target.checked)}
                />
                <span>'विज्ञापन' टैग दिखाएं</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-rose-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHidden}
                  onChange={(e) => setIsHidden(e.target.checked)}
                />
                <span>नागरिकों के लिए हाईड रखें</span>
              </label>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                disabled={saving || isCompressing}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white font-black shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'सहेजा जा रहा है...' : 'स्थायी सहेजें'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdBannerZoneProps {
  zone: AdBannerPlacementZone;
  currentTab: string;
  config: AdBannersConfig;
  isAdmin: boolean;
  onUpdateConfig: (nextConfig: AdBannersConfig) => Promise<void> | void;
}

export const AdBannerZone: React.FC<AdBannerZoneProps> = ({
  zone,
  currentTab,
  config,
  isAdmin,
  onUpdateConfig,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdBannerItem | null>(null);

  const allItemsSorted = useMemo(() => normalizeAndSortAds(config?.items || []), [config]);

  const visibleZoneItems = useMemo(() => {
    return allItemsSorted.filter((item) => {
      if (item.placementZone !== zone) return false;
      const matchesTab = !item.targetPage || item.targetPage === 'all' || item.targetPage === currentTab;
      if (!matchesTab) return false;
      if (!isAdmin && item.isHidden) return false;
      return Boolean(sanitizeImageSrc(item.imageUrl, ''));
    });
  }, [allItemsSorted, zone, currentTab, isAdmin]);

  const commitItems = async (nextItems: AdBannerItem[]) => {
    const normalized = nextItems.map((it, idx) => ({
      ...it,
      sortOrder: idx,
    }));
    await onUpdateConfig({
      items: normalized,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
      updatedBy: config.updatedBy || 'सुपर एडमिन',
    });
  };

  const handleSaveSingleAd = async (savedItem: AdBannerItem) => {
    const exists = allItemsSorted.some((it) => it.id === savedItem.id);
    const nextItems = exists
      ? allItemsSorted.map((it) => (it.id === savedItem.id ? savedItem : it))
      : [...allItemsSorted, { ...savedItem, sortOrder: allItemsSorted.length }];
    await commitItems(nextItems);
  };

  const handlePatchAd = async (id: string, patch: Partial<AdBannerItem>) => {
    const nowIso = new Date().toISOString();
    const nextItems = allItemsSorted.map((it) =>
      it.id === id ? { ...it, ...patch, updatedAt: nowIso } : it
    );
    await commitItems(nextItems);
  };

  const handleMoveVertical = async (ad: AdBannerItem, direction: 'UP' | 'DOWN') => {
    const sameZone = allItemsSorted.filter(
      (it) =>
        it.placementZone === ad.placementZone &&
        (!it.targetPage || it.targetPage === 'all' || it.targetPage === currentTab)
    );
    const idxInZone = sameZone.findIndex((it) => it.id === ad.id);
    const swapIdx = direction === 'UP' ? idxInZone - 1 : idxInZone + 1;

    if (idxInZone !== -1 && swapIdx >= 0 && swapIdx < sameZone.length) {
      const sibling = sameZone[swapIdx];
      const nextItems = allItemsSorted.map((it) => {
        if (it.id === ad.id) return { ...it, sortOrder: sibling.sortOrder, updatedAt: new Date().toISOString() };
        if (it.id === sibling.id) return { ...it, sortOrder: ad.sortOrder, updatedAt: new Date().toISOString() };
        return it;
      });
      await commitItems(normalizeAndSortAds(nextItems));
      return;
    }

    const zones = getZoneOrderList(currentTab);
    const zIdx = zones.indexOf(ad.placementZone);
    const nextZoneIdx = direction === 'UP' ? zIdx - 1 : zIdx + 1;
    if (nextZoneIdx >= 0 && nextZoneIdx < zones.length) {
      await handlePatchAd(ad.id, { placementZone: zones[nextZoneIdx] });
    }
  };

  const handleDeleteAd = async (id: string) => {
    const nextItems = allItemsSorted.filter((it) => it.id !== id);
    await commitItems(nextItems);
  };

  // For citizens (non-admin): never render empty placeholders when no active ad exists in this zone
  if (!isAdmin && visibleZoneItems.length === 0) {
    return null;
  }

  // On Admin mode, show zone bar:
  // - At PAGE_TOP always show the Admin Ad Manager header strip so admin always has 1-click "+ नई एड इमेज जोड़ें"
  // - At HOME_MIDDLE or PAGE_BOTTOM, show compact "+ यहाँ एड इमेज जोड़ें" trigger when admin is viewing
  const showZoneBar = isAdmin && (zone === 'PAGE_TOP' || visibleZoneItems.length > 0 || currentTab === 'home');

  return (
    <div className="space-y-2.5 overflow-x-hidden">
      {showZoneBar && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/75 px-3 py-1.5 text-[11px]">
          <div className="flex items-center gap-1.5 font-black text-indigo-950">
            <span>📢</span>
            <span>एड इमेज स्थान: {ZONE_LABELS[zone]}</span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">
              {visibleZoneItems.length} एड
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAd(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-black shadow-2xs cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>यहाँ एड इमेज लगाएँ</span>
          </button>
        </div>
      )}

      {visibleZoneItems.map((ad) => {
        const safeSrc = sanitizeImageSrc(ad.imageUrl, '');
        if (!safeSrc) return null;
        const safeHref = ad.linkUrl ? sanitizeUrl(ad.linkUrl, '') : '';
        const hasValidLink = Boolean(safeHref && safeHref !== '#');
        const zones = getZoneOrderList(currentTab);
        const canMoveUp =
          zones.indexOf(ad.placementZone) > 0 ||
          visibleZoneItems.findIndex((x) => x.id === ad.id) > 0;
        const canMoveDown =
          zones.indexOf(ad.placementZone) < zones.length - 1 ||
          visibleZoneItems.findIndex((x) => x.id === ad.id) < visibleZoneItems.length - 1;

        const bannerContent = (
          <div
            className={`relative overflow-hidden transition-all border ${
              ad.isHidden && isAdmin
                ? 'border-rose-400 bg-rose-50/40 opacity-75'
                : 'border-slate-200/90 bg-white shadow-xs'
            }`}
            style={{
              width: `${clampNumber(ad.widthPercent, 20, 100)}%`,
              height: ad.autoHeight ? 'auto' : `${clampNumber(ad.heightPx, 60, 520)}px`,
              borderRadius: `${clampNumber(ad.borderRadiusPx, 0, 32)}px`,
              transform: ad.offsetXPx ? `translateX(${clampNumber(ad.offsetXPx, -150, 150)}px)` : undefined,
            }}
          >
            {ad.showAdBadge && (
              <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-slate-900/70 text-white text-[9px] font-bold tracking-wide pointer-events-none">
                विज्ञापन
              </span>
            )}
            {isAdmin && ad.isHidden && (
              <span className="absolute top-1.5 left-1.5 z-10 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black pointer-events-none">
                नागरिकों के लिए हाईड
              </span>
            )}
            <img
              src={safeSrc}
              alt={ad.title || 'विज्ञापन'}
              loading="lazy"
              decoding="async"
              className={`w-full ${ad.autoHeight ? 'h-auto max-h-[520px]' : 'h-full'} ${
                ad.fitMode === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
          </div>
        );

        return (
          <div
            key={ad.id}
            className="w-full space-y-1.5"
            style={{
              marginTop: `${clampNumber(ad.marginTopPx, 0, 80)}px`,
              marginBottom: `${clampNumber(ad.marginBottomPx, 0, 80)}px`,
            }}
          >
            {/* Actual Positioned Banner Row */}
            <div
              className="w-full flex overflow-hidden"
              style={{
                justifyContent:
                  ad.horizontalAlign === 'left'
                    ? 'flex-start'
                    : ad.horizontalAlign === 'right'
                    ? 'flex-end'
                    : 'center',
              }}
            >
              {hasValidLink ? (
                <a
                  href={safeHref}
                  target={safeHref.startsWith('http') ? '_blank' : undefined}
                  rel={safeHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="contents"
                  title={ad.title || 'विज्ञापन लिंक खोलें'}
                >
                  {bannerContent}
                </a>
              ) : (
                bannerContent
              )}
            </div>

            {/* Admin Inline Size & Position Quick-Adjustment Controls */}
            {isAdmin && (
              <div className="rounded-xl bg-amber-50/95 border border-amber-300 px-2.5 py-2 text-[10px] sm:text-[11px] text-amber-950 space-y-1.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-black flex items-center gap-1.5">
                    <span>📢 {ad.title || 'विज्ञापन'}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-amber-300 font-mono text-[10px]">
                      {ad.widthPercent}% × {ad.autoHeight ? 'Auto' : `${ad.heightPx}px`}
                    </span>
                    {hasValidLink && (
                      <span title="क्लिक लिंक जुड़ा है" className="inline-flex items-center">
                        <ExternalLink className="w-3 h-3 text-blue-700" />
                      </span>
                    )}
                  </span>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAd(ad);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>पूरा एडिट</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePatchAd(ad.id, { isHidden: !ad.isHidden })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                        ad.isHidden
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {ad.isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{ad.isHidden ? 'दिखाएं' : 'हाईड'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAd(ad.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                      title="यह विज्ञापन हटाएं"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>हटाएं</span>
                    </button>
                  </div>
                </div>

                {/* Quick Size (छोटा-बड़ा), Vertical (ऊपर-नीचे) & Horizontal (दाएं-बाएं) Controls */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-200/80">
                  {/* छोटा / बड़ा (Width & Height) */}
                  <div className="inline-flex items-center gap-1 bg-white rounded-lg border border-amber-300 px-1.5 py-0.5">
                    <span className="font-bold text-slate-600">साइज:</span>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, {
                          widthPercent: clampNumber(ad.widthPercent - 10, 20, 100),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-200 font-bold cursor-pointer inline-flex items-center gap-0.5"
                      title="चौड़ाई छोटी करें"
                    >
                      <Minimize2 className="w-2.5 h-2.5" /> छोटा
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, {
                          widthPercent: clampNumber(ad.widthPercent + 10, 20, 100),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-200 font-bold cursor-pointer inline-flex items-center gap-0.5"
                      title="चौड़ाई बड़ी करें"
                    >
                      <Maximize2 className="w-2.5 h-2.5" /> बड़ा
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, {
                          autoHeight: false,
                          heightPx: clampNumber(ad.heightPx - 20, 60, 520),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 font-bold cursor-pointer"
                      title="ऊँचाई कम करें"
                    >
                      ऊँचाई -
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, {
                          autoHeight: false,
                          heightPx: clampNumber(ad.heightPx + 20, 60, 520),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 font-bold cursor-pointer"
                      title="ऊँचाई बढ़ाएँ"
                    >
                      ऊँचाई +
                    </button>
                  </div>

                  {/* ऊपर / नीचे (Zone & Vertical Margin) */}
                  <div className="inline-flex items-center gap-1 bg-white rounded-lg border border-amber-300 px-1.5 py-0.5">
                    <span className="font-bold text-slate-600">ऊपर-नीचे:</span>
                    <button
                      type="button"
                      disabled={!canMoveUp}
                      onClick={() => handleMoveVertical(ad, 'UP')}
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-200 font-bold disabled:opacity-35 cursor-pointer inline-flex items-center gap-0.5"
                      title="ऊपर ले जाएं"
                    >
                      <ArrowUp className="w-2.5 h-2.5" /> ऊपर
                    </button>
                    <button
                      type="button"
                      disabled={!canMoveDown}
                      onClick={() => handleMoveVertical(ad, 'DOWN')}
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-200 font-bold disabled:opacity-35 cursor-pointer inline-flex items-center gap-0.5"
                      title="नीचे ले जाएं"
                    >
                      <ArrowDown className="w-2.5 h-2.5" /> नीचे
                    </button>
                  </div>

                  {/* दाएं / बाएं (Align + Shift) */}
                  <div className="inline-flex items-center gap-1 bg-white rounded-lg border border-amber-300 px-1.5 py-0.5">
                    <span className="font-bold text-slate-600">दाएं-बाएं:</span>
                    <button
                      type="button"
                      onClick={() => handlePatchAd(ad.id, { horizontalAlign: 'left' })}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        ad.horizontalAlign === 'left'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 hover:bg-emerald-100'
                      }`}
                    >
                      बाएं
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePatchAd(ad.id, { horizontalAlign: 'center' })}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        ad.horizontalAlign === 'center'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 hover:bg-emerald-100'
                      }`}
                    >
                      बीच
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePatchAd(ad.id, { horizontalAlign: 'right' })}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        ad.horizontalAlign === 'right'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 hover:bg-emerald-100'
                      }`}
                    >
                      दाएं
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, { offsetXPx: clampNumber((ad.offsetXPx || 0) - 15, -150, 150) })
                      }
                      className="px-1 py-0.5 rounded bg-slate-100 hover:bg-emerald-100 font-bold cursor-pointer"
                      title="थोड़ा बाएं खिसकाएं"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePatchAd(ad.id, { offsetXPx: clampNumber((ad.offsetXPx || 0) + 15, -150, 150) })
                      }
                      className="px-1 py-0.5 rounded bg-slate-100 hover:bg-emerald-100 font-bold cursor-pointer"
                      title="थोड़ा दाएं खिसकाएं"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {modalOpen && (
        <AdBannerStudioModal
          isOpen={modalOpen}
          editingAd={editingAd}
          defaultZone={zone}
          defaultTargetPage={currentTab || 'all'}
          onClose={() => {
            setModalOpen(false);
            setEditingAd(null);
          }}
          onSave={handleSaveSingleAd}
        />
      )}
    </div>
  );
};

interface AdminAdBannersManagerProps {
  config: AdBannersConfig;
  onUpdateConfig: (nextConfig: AdBannersConfig) => Promise<void> | void;
}

export const AdminAdBannersManager: React.FC<AdminAdBannersManagerProps> = ({
  config,
  onUpdateConfig,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdBannerItem | null>(null);

  const items = useMemo(() => normalizeAndSortAds(config?.items || []), [config]);

  const commitItems = async (nextItems: AdBannerItem[]) => {
    await onUpdateConfig({
      items: nextItems.map((it, idx) => ({ ...it, sortOrder: idx })),
      isCustomized: true,
      updatedAt: new Date().toISOString(),
      updatedBy: config.updatedBy || 'सुपर एडमिन',
    });
  };

  const handleSaveSingleAd = async (savedItem: AdBannerItem) => {
    const exists = items.some((it) => it.id === savedItem.id);
    const nextItems = exists
      ? items.map((it) => (it.id === savedItem.id ? savedItem : it))
      : [...items, { ...savedItem, sortOrder: items.length }];
    await commitItems(nextItems);
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-indigo-400 p-5 space-y-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-indigo-100 text-indigo-800">📢</span>
            <span>वेबसाइट एड इमेज (विज्ञापन बैनर) व साइज-पोजीशन प्रबंधन</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            यहाँ से या सीधे वेबसाइट के किसी भी पेज से एडमिन एड इमेज लगा सकते हैं और उसे छोटा-बड़ा, ऊपर-नीचे व दाएं-बाएं सेट कर सकते हैं।
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingAd(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ नई एड इमेज जोड़ें</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
          <p className="text-sm font-black text-slate-700">अभी कोई विज्ञापन (एड इमेज) नहीं जुड़ा है।</p>
          <p className="text-xs text-slate-500">
            ऊपर दिए '+ नई एड इमेज जोड़ें' बटन पर क्लिक कर विज्ञापन अपलोड करें और साइज-पोजीशन सेट करें।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((ad, idx) => (
            <div
              key={ad.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={sanitizeImageSrc(ad.imageUrl, '')}
                  alt={ad.title}
                  className="w-20 h-14 rounded-lg object-contain bg-white border border-slate-200 shrink-0"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-black text-slate-900 truncate flex items-center gap-2">
                    <span>{ad.title || `विज्ञापन #${idx + 1}`}</span>
                    {ad.isHidden && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                        हाईड
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 font-semibold">
                    स्थान: {ZONE_LABELS[ad.placementZone]} • पेज:{' '}
                    {TARGET_PAGE_OPTIONS.find((p) => p.id === ad.targetPage)?.label || ad.targetPage}
                  </div>
                  <div className="text-[11px] text-indigo-700 font-mono">
                    चौड़ाई {ad.widthPercent}% • {ad.autoHeight ? 'Auto ऊँचाई' : `${ad.heightPx}px`} •{' '}
                    {ad.horizontalAlign === 'left'
                      ? 'बाएं'
                      : ad.horizontalAlign === 'right'
                      ? 'दाएं'
                      : 'बीच'}
                    {ad.offsetXPx ? ` (${ad.offsetXPx}px)` : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAd(ad);
                    setModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> एडिट व साइज/पोजीशन
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitItems(
                      items.map((it) => (it.id === ad.id ? { ...it, isHidden: !it.isHidden } : it))
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  {ad.isHidden ? 'दिखाएं' : 'हाईड करें'}
                </button>
                <button
                  type="button"
                  onClick={() => commitItems(items.filter((it) => it.id !== ad.id))}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  हटाएं
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <AdBannerStudioModal
          isOpen={modalOpen}
          editingAd={editingAd}
          defaultZone="PAGE_TOP"
          defaultTargetPage="all"
          onClose={() => {
            setModalOpen(false);
            setEditingAd(null);
          }}
          onSave={handleSaveSingleAd}
        />
      )}
    </div>
  );
};
