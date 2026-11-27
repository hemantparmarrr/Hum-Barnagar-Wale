import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  LayoutGrid,
  Megaphone,
  Minus,
  Plus,
  Send,
  Share2,
  Table2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wheat,
  X,
} from 'lucide-react';
import { MandiBhavItem, MandiDailySnapshot, User as UserType } from '../types';

export const CORE_SIX_MANDI_CROPS: Array<{
  key: string;
  commodity: string;
  variety: string;
  matchTerms: string[];
}> = [
  {
    key: 'soyabean',
    commodity: 'सोयाबीन',
    variety: 'पीला JS-9560 / 2034',
    matchTerms: ['सोयाबीन', 'soyabean', 'soybean'],
  },
  {
    key: 'gehun',
    commodity: 'गेहूं',
    variety: 'लोकवन / मालवराज',
    matchTerms: ['गेहूं', 'गेहूँ', 'gehun', 'wheat'],
  },
  {
    key: 'chana',
    commodity: 'चना',
    variety: 'देसी / विशाल',
    matchTerms: ['चना', 'chana', 'gram'],
  },
  {
    key: 'dollar-chana',
    commodity: 'डॉलर चना',
    variety: 'काबुली बोल्ड',
    matchTerms: ['डॉलर', 'काबुली', 'dollar'],
  },
  {
    key: 'lahsun',
    commodity: 'लहसुन',
    variety: 'रियावन / देसी बोल्ड',
    matchTerms: ['लहसुन', 'lahsun', 'garlic'],
  },
  {
    key: 'pyaj',
    commodity: 'प्याज',
    variety: 'लाल नासिक / मालवी',
    matchTerms: ['प्याज', 'प्याज़', 'pyaj', 'pyaz', 'onion'],
  },
];

export function getTodayIstDateKey(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value || '2026';
    const m = parts.find((p) => p.type === 'month')?.value || '01';
    const d = parts.find((p) => p.type === 'day')?.value || '01';
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatHindiFullDate(dateKey: string): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
    return new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return dateKey;
  }
}

export function formatHindiShortDate(dateKey: string): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
    return new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
    }).format(dt);
  } catch {
    return dateKey;
  }
}

export function formatHindiLastUpdated(iso?: string): string {
  if (!iso) return 'अभी अपडेट नहीं';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
  } catch {
    return iso;
  }
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 6, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function matchCoreCropIndex(name: string): number {
  const lower = String(name || '').trim().toLowerCase();
  // Check Dollar Chana before generic Chana
  if (lower.includes('डॉलर') || lower.includes('dollar') || lower.includes('काबुली')) {
    return 3;
  }
  if (lower.includes('सोयाबीन') || lower.includes('soya') || lower.includes('soy')) return 0;
  if (lower.includes('गेहूं') || lower.includes('गेहूँ') || lower.includes('wheat') || lower.includes('gehun')) return 1;
  if (lower.includes('चना') || lower.includes('chana')) return 2;
  if (lower.includes('लहसुन') || lower.includes('garlic') || lower.includes('lahsun')) return 4;
  if (lower.includes('प्याज') || lower.includes('प्याज़') || lower.includes('onion') || lower.includes('pya')) return 5;
  return -1;
}

function sortAndEnsureCoreCrops(rates: MandiBhavItem[]): MandiBhavItem[] {
  const slots: Array<MandiBhavItem | null> = [null, null, null, null, null, null];
  const extras: MandiBhavItem[] = [];

  for (const r of rates || []) {
    if (!r || !r.commodity) continue;
    const idx = matchCoreCropIndex(r.commodity);
    if (idx >= 0 && !slots[idx]) {
      slots[idx] = {
        ...r,
        commodity: CORE_SIX_MANDI_CROPS[idx].commodity,
      };
    } else {
      extras.push(r);
    }
  }

  const ordered: MandiBhavItem[] = [];
  slots.forEach((item, idx) => {
    if (item) {
      ordered.push(item);
    } else {
      ordered.push({
        id: `crop-${CORE_SIX_MANDI_CROPS[idx].key}`,
        commodity: CORE_SIX_MANDI_CROPS[idx].commodity,
        variety: CORE_SIX_MANDI_CROPS[idx].variety,
        minPrice: 0,
        maxPrice: 0,
        modalPrice: 0,
        unit: 'प्रति क्विंटल (₹/Qtl)',
        arrivals: 'सामान्य आवक',
        trend: 'STABLE',
      });
    }
  });

  return [...ordered, ...extras];
}

export interface MandiBhavDedicatedCardProps {
  mandiBhav: MandiBhavItem[];
  mandiNotice?: string;
  lastMandiSync?: string;
  historyByDate?: Record<string, MandiDailySnapshot>;
  initialDate?: string;
  isAdmin?: boolean;
  currentUser?: UserType | null;
  compactMode?: boolean;
  onOpenDedicatedTab?: () => void;
  onPublishDailyMandi?: (payload: {
    date: string;
    rates: MandiBhavItem[];
    notice?: string;
    updatedBy?: string;
    alsoPostToFeed?: boolean;
    alsoPublishNews?: boolean;
  }) => Promise<void>;
  onUpdateMandiRate?: (rateData: Partial<MandiBhavItem> & { date?: string }) => Promise<void>;
  onAddMandiItem?: (itemData: {
    commodity: string;
    variety?: string;
    minPrice: number;
    modalPrice: number;
    maxPrice: number;
    trend?: 'UP' | 'DOWN' | 'STABLE';
    date?: string;
  }) => Promise<void>;
  onDeleteMandiItem?: (id: string, date?: string) => Promise<void>;
  onUpdateMandiNotice?: (notice: string) => Promise<void>;
  onCreateSocialPost?: (postData: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
  }) => Promise<any>;
  onAddNews?: (article: {
    title: string;
    content: string;
    category: 'नगर समाचार' | 'मंडी भाव' | 'प्रशासनिक सूचना' | 'धार्मिक एवं उत्सव';
    authorName: string;
    isUrgentNotice?: boolean;
  }) => Promise<void>;
  onRequireAuth?: () => void;
}

const QUICK_EXTRA_CROPS: Array<{ commodity: string; variety: string }> = [
  { commodity: 'मसूर', variety: 'देसी / मलका' },
  { commodity: 'मेथी', variety: 'पीली / देसी' },
  { commodity: 'धनिया', variety: 'ईगल / बादामी' },
  { commodity: 'मक्का', variety: 'पीली / देसी' },
  { commodity: 'रायड़ा / सरसों', variety: 'काली / पीली' },
  { commodity: 'मूंग', variety: 'चमकी / देसी' },
  { commodity: 'उड़द', variety: 'काली बोल्ड' },
  { commodity: 'अलसी', variety: 'देसी' },
  { commodity: 'मटर / बटला', variety: 'सफेद / हरा' },
];

export const MandiBhavDedicatedCard: React.FC<MandiBhavDedicatedCardProps> = ({
  mandiBhav,
  mandiNotice = '',
  lastMandiSync,
  historyByDate = {},
  initialDate,
  isAdmin = false,
  currentUser = null,
  compactMode = false,
  onOpenDedicatedTab,
  onPublishDailyMandi,
  onUpdateMandiRate,
  onAddMandiItem,
  onDeleteMandiItem,
  onUpdateMandiNotice,
  onCreateSocialPost,
  onAddNews,
  onRequireAuth,
}) => {
  const todayKey = useMemo(() => getTodayIstDateKey(), []);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) return initialDate;
    return todayKey;
  });
  const [viewMode, setViewMode] = useState<'CARDS' | 'TABLE'>('CARDS');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [postingToFeed, setPostingToFeed] = useState(false);
  const [feedPostSuccess, setFeedPostSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Admin: Dedicated "+ नया आइटम जोड़ें" modal state
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [newItemForm, setNewItemForm] = useState<{
    commodity: string;
    variety: string;
    minPrice: string;
    modalPrice: string;
    maxPrice: string;
    trend: 'UP' | 'DOWN' | 'STABLE';
    date: string;
  }>({
    commodity: '',
    variety: '',
    minPrice: '',
    modalPrice: '',
    maxPrice: '',
    trend: 'STABLE',
    date: todayKey,
  });
  const [savingNewItem, setSavingNewItem] = useState(false);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);

  const openAddItemModal = () => {
    setNewItemForm({
      commodity: '',
      variety: '',
      minPrice: '',
      modalPrice: '',
      maxPrice: '',
      trend: 'STABLE',
      date: selectedDate || todayKey,
    });
    setActionError(null);
    setShowAddItemModal(true);
  };

  const handleSubmitNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMandiItem) return;
    const commodity = newItemForm.commodity.trim();
    const modalVal = Math.round(Number(newItemForm.modalPrice) || 0);
    const minVal = Math.round(Number(newItemForm.minPrice) || modalVal);
    const maxVal = Math.round(Number(newItemForm.maxPrice) || modalVal);
    if (!commodity || modalVal <= 0) {
      setActionError('कृपया फसल/आइटम का नाम और मान्य मॉडल भाव दर्ज करें।');
      return;
    }
    setSavingNewItem(true);
    setActionError(null);
    try {
      await onAddMandiItem({
        commodity,
        variety: newItemForm.variety.trim() || 'देसी',
        minPrice: Math.min(minVal, modalVal),
        modalPrice: modalVal,
        maxPrice: Math.max(maxVal, modalVal),
        trend: newItemForm.trend,
        date: newItemForm.date || selectedDate,
      });
      setSelectedDate(newItemForm.date || selectedDate);
      setShowAddItemModal(false);
      setFeedPostSuccess(`"${commodity}" मंडी भाव सूची में सफलतापूर्वक जोड़ा गया!`);
      setTimeout(() => setFeedPostSuccess(null), 4000);
    } catch (err: any) {
      setActionError(err?.message || 'नया आइटम जोड़ने में त्रुटि आई।');
    } finally {
      setSavingNewItem(false);
    }
  };

  const handleDeleteCustomItem = async (item: MandiBhavItem) => {
    if (!onDeleteMandiItem || !isAdmin || !item.id) return;
    setDeletingItemId(item.id);
    setActionError(null);
    try {
      await onDeleteMandiItem(item.id, selectedDate);
      setFeedPostSuccess(`"${item.commodity}" मंडी सूची से हटाया गया।`);
      setTimeout(() => setFeedPostSuccess(null), 3500);
    } catch (err: any) {
      setActionError(err?.message || 'आइटम हटाने में त्रुटि आई।');
    } finally {
      setDeletingItemId(null);
    }
  };

  // Bulk Daily Post / Update Modal state
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishDate, setPublishDate] = useState<string>(todayKey);
  const [publishNotice, setPublishNotice] = useState<string>(mandiNotice || '');
  const [publishRows, setPublishRows] = useState<MandiBhavItem[]>([]);
  const [alsoPostToFeed, setAlsoPostToFeed] = useState(true);
  const [alsoPublishNews, setAlsoPublishNews] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);

  // Single Crop Quick Edit Modal
  const [editingCrop, setEditingCrop] = useState<MandiBhavItem | null>(null);
  const [singleForm, setSingleForm] = useState({
    commodity: '',
    variety: '',
    minPrice: 0,
    modalPrice: 0,
    maxPrice: 0,
    arrivals: 'सामान्य आवक',
    trend: 'STABLE' as 'UP' | 'DOWN' | 'STABLE',
  });
  const [savingSingle, setSavingSingle] = useState(false);

  // Notice Modal
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(mandiNotice || '');
  const [savingNotice, setSavingNotice] = useState(false);

  useEffect(() => {
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) {
      setSelectedDate(initialDate);
    }
  }, [initialDate]);

  // Sorted list of available recorded dates (newest first)
  const availableDates = useMemo(() => {
    const keys = new Set<string>(Object.keys(historyByDate || {}).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
    keys.add(todayKey);
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [historyByDate, todayKey]);

  // Active snapshot for the selected date
  const activeSnapshot: MandiDailySnapshot | null = useMemo(() => {
    const fromHistory = historyByDate?.[selectedDate];
    if (fromHistory && Array.isArray(fromHistory.rates) && fromHistory.rates.length > 0) {
      return {
        ...fromHistory,
        rates: sortAndEnsureCoreCrops(fromHistory.rates),
      };
    }
    if (selectedDate === todayKey && mandiBhav.length > 0) {
      return {
        date: todayKey,
        rates: sortAndEnsureCoreCrops(mandiBhav),
        notice: mandiNotice,
        lastUpdatedIso: lastMandiSync || new Date().toISOString(),
      };
    }
    return null;
  }, [historyByDate, selectedDate, todayKey, mandiBhav, mandiNotice, lastMandiSync]);

  // Previous recorded snapshot before selectedDate (for day-over-day comparison)
  const previousSnapshot: MandiDailySnapshot | null = useMemo(() => {
    const prevKey = availableDates.find((d) => d < selectedDate && historyByDate?.[d]?.rates?.length);
    return prevKey ? historyByDate[prevKey] : null;
  }, [availableDates, selectedDate, historyByDate]);

  const activeRates = activeSnapshot?.rates || [];
  const displayedNotice = activeSnapshot?.notice || mandiNotice;
  const displayedLastUpdatedIso = activeSnapshot?.lastUpdatedIso || lastMandiSync;

  const getPreviousModalPrice = (commodityName: string): number | null => {
    if (!previousSnapshot?.rates?.length) return null;
    const targetIdx = matchCoreCropIndex(commodityName);
    const match = previousSnapshot.rates.find((r) => {
      if (targetIdx >= 0) return matchCoreCropIndex(r.commodity) === targetIdx;
      return r.commodity.trim().toLowerCase() === commodityName.trim().toLowerCase();
    });
    return match && match.modalPrice > 0 ? match.modalPrice : null;
  };

  const buildShareUrl = (dateKey: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://humbarnagarwale.ai.studio';
    return `${origin}/news?sub=mandi&date=${encodeURIComponent(dateKey)}`;
  };

  const buildFormattedBulletinText = (dateKey: string, rates: MandiBhavItem[], updatedIso?: string) => {
    const dateHindi = formatHindiFullDate(dateKey);
    const updatedHindi = formatHindiLastUpdated(updatedIso);
    const lines = rates
      .filter((r) => r.modalPrice > 0 || r.minPrice > 0 || r.maxPrice > 0)
      .map(
        (r) =>
          `• ${r.commodity}: न्यूनतम ₹${r.minPrice.toLocaleString('en-IN')} | मॉडल ₹${r.modalPrice.toLocaleString('en-IN')} | अधिकतम ₹${r.maxPrice.toLocaleString('en-IN')}`
      )
      .join('\n');

    return [
      `🌾 कृषि उपज मंडी समिति बड़नगर — दैनिक मंडी भाव`,
      `📅 तारीख: ${dateHindi}`,
      `🕒 अंतिम अपडेट: ${updatedHindi}`,
      `━━━━━━━━━━━━━━━━━━`,
      lines || 'आज के भाव शीघ्र अपडेट होंगे।',
      `━━━━━━━━━━━━━━━━━━`,
      `(सभी भाव प्रति क्विंटल ₹/Qtl में हैं)`,
      `🔗 पूरा भाव व पुरानी तारीखें देखें: ${buildShareUrl(dateKey)}`,
      `— हम बड़नगर वाले (बड़नगर अपडेट)`,
    ].join('\n');
  };

  const handleShareWhatsApp = (singleCrop?: MandiBhavItem) => {
    const text = singleCrop
      ? [
          `🌾 बड़नगर मंडी भाव — ${singleCrop.commodity} (${singleCrop.variety || 'देसी'})`,
          `📅 तारीख: ${formatHindiFullDate(selectedDate)}`,
          `• न्यूनतम भाव: ₹${singleCrop.minPrice.toLocaleString('en-IN')} / क्विंटल`,
          `• मॉडल भाव: ₹${singleCrop.modalPrice.toLocaleString('en-IN')} / क्विंटल`,
          `• अधिकतम भाव: ₹${singleCrop.maxPrice.toLocaleString('en-IN')} / क्विंटल`,
          `🕒 अंतिम अपडेट: ${formatHindiLastUpdated(displayedLastUpdatedIso)}`,
          `🔗 सभी फसलों के भाव देखें: ${buildShareUrl(selectedDate)}`,
        ].join('\n')
      : buildFormattedBulletinText(selectedDate, activeRates, displayedLastUpdatedIso);

    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeOrCopyShare = async (singleCrop?: MandiBhavItem) => {
    const key = singleCrop ? singleCrop.commodity : 'ALL';
    const text = singleCrop
      ? `बड़नगर मंडी भाव (${formatHindiFullDate(selectedDate)}) — ${singleCrop.commodity}: न्यूनतम ₹${singleCrop.minPrice}, मॉडल ₹${singleCrop.modalPrice}, अधिकतम ₹${singleCrop.maxPrice} प्रति क्विंटल। ${buildShareUrl(selectedDate)}`
      : buildFormattedBulletinText(selectedDate, activeRates, displayedLastUpdatedIso);

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `बड़नगर मंडी भाव — ${formatHindiFullDate(selectedDate)}`,
          text,
          url: buildShareUrl(selectedDate),
        });
        return;
      } catch {
        // Fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      setActionError('कॉपी करने में समस्या आई। कृपया WhatsApp शेयर बटन का उपयोग करें।');
    }
  };

  const handlePostCurrentRatesToFeed = async () => {
    setActionError(null);
    if (!currentUser) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        setActionError('सोशल फीड में पोस्ट करने के लिए कृपया लॉगिन करें।');
      }
      return;
    }
    if (!onCreateSocialPost || activeRates.length === 0) return;
    setPostingToFeed(true);
    try {
      const text = buildFormattedBulletinText(selectedDate, activeRates, displayedLastUpdatedIso);
      await onCreateSocialPost({
        content: text,
        mediaType: 'TEXT',
      });
      setFeedPostSuccess(`${formatHindiFullDate(selectedDate)} के मंडी भाव सोशल फीड में पोस्ट हो गए!`);
      setTimeout(() => setFeedPostSuccess(null), 4000);
    } catch {
      setActionError('सोशल फीड में पोस्ट करने में त्रुटि आई। कृपया पुनः प्रयास करें।');
    } finally {
      setPostingToFeed(false);
    }
  };

  const openBulkPublishModal = (dateToEdit?: string) => {
    const targetDate = dateToEdit || selectedDate || todayKey;
    setPublishDate(targetDate);
    const existingSnap = historyByDate?.[targetDate];
    const seedRates =
      existingSnap && existingSnap.rates.length > 0
        ? sortAndEnsureCoreCrops(existingSnap.rates)
        : sortAndEnsureCoreCrops(mandiBhav);
    setPublishRows(seedRates.map((r) => ({ ...r })));
    setPublishNotice(existingSnap?.notice || mandiNotice || '');
    setAlsoPostToFeed(false);
    setAlsoPublishNews(false);
    setActionError(null);
    setShowPublishModal(true);
  };

  const handlePublishDateChangeInModal = (newDate: string) => {
    setPublishDate(newDate);
    const existingSnap = historyByDate?.[newDate];
    if (existingSnap && existingSnap.rates.length > 0) {
      setPublishRows(sortAndEnsureCoreCrops(existingSnap.rates).map((r) => ({ ...r })));
      setPublishNotice(existingSnap.notice || mandiNotice || '');
    }
  };

  const handleBulkRowChange = (idx: number, field: keyof MandiBhavItem, value: string | number) => {
    setPublishRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleAddExtraCropRow = () => {
    setPublishRows((prev) => [
      ...prev,
      {
        id: `crop-extra-${Date.now()}`,
        commodity: '',
        variety: 'देसी / मालवी',
        minPrice: 0,
        modalPrice: 0,
        maxPrice: 0,
        unit: 'प्रति क्विंटल (₹/Qtl)',
        arrivals: 'सामान्य आवक',
        trend: 'STABLE',
      },
    ]);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const cleaned = publishRows
      .filter((r) => r.commodity.trim() && (Number(r.modalPrice) > 0 || Number(r.minPrice) > 0 || Number(r.maxPrice) > 0))
      .map((r) => {
        const minP = Math.max(0, Number(r.minPrice) || 0);
        const maxP = Math.max(minP, Number(r.maxPrice) || 0);
        const modP = Math.max(0, Number(r.modalPrice) || Math.round((minP + maxP) / 2));
        return {
          ...r,
          commodity: r.commodity.trim(),
          variety: (r.variety || 'देसी / मालवी').trim(),
          minPrice: minP,
          maxPrice: maxP,
          modalPrice: modP,
          unit: r.unit || 'प्रति क्विंटल (₹/Qtl)',
          arrivals: r.arrivals || 'सामान्य आवक',
          trend: r.trend || 'STABLE',
        };
      });

    if (cleaned.length === 0) {
      setActionError('कम से कम एक फसल का मान्य भाव दर्ज करें।');
      return;
    }

    setSavingBulk(true);
    try {
      if (onPublishDailyMandi) {
        await onPublishDailyMandi({
          date: publishDate,
          rates: cleaned,
          notice: publishNotice.trim(),
          updatedBy: currentUser?.fullName || 'एडमिन',
          alsoPostToFeed,
          alsoPublishNews,
        });
      }
      if (alsoPostToFeed && onCreateSocialPost) {
        const text = buildFormattedBulletinText(publishDate, cleaned, new Date().toISOString());
        await onCreateSocialPost({ content: text, mediaType: 'TEXT' });
      }
      if (alsoPublishNews && onAddNews) {
        const summaryLines = cleaned
          .map(
            (r) =>
              `${r.commodity} (${r.variety}): न्यूनतम ₹${r.minPrice}, मॉडल ₹${r.modalPrice}, अधिकतम ₹${r.maxPrice} प्रति क्विंटल`
          )
          .join('\n');
        await onAddNews({
          title: `बड़नगर मंडी भाव — ${formatHindiFullDate(publishDate)}`,
          content: `${summaryLines}\n\n${publishNotice.trim() ? `मंडी सूचना: ${publishNotice.trim()}` : ''}`.trim(),
          category: 'मंडी भाव',
          authorName: currentUser?.fullName || 'कृषि उपज मंडी अपडेट डेस्क',
          isUrgentNotice: false,
        });
      }
      setSelectedDate(publishDate);
      setShowPublishModal(false);
      setFeedPostSuccess(`${formatHindiFullDate(publishDate)} के मंडी भाव सफलतापूर्वक अपडेट व सहेजे गए!`);
      setTimeout(() => setFeedPostSuccess(null), 4000);
    } catch {
      setActionError('मंडी भाव सहेजने में त्रुटि आई। कृपया पुनः प्रयास करें।');
    } finally {
      setSavingBulk(false);
    }
  };

  const openSingleCropEdit = (item: MandiBhavItem) => {
    setEditingCrop(item);
    setSingleForm({
      commodity: item.commodity,
      variety: item.variety || '',
      minPrice: item.minPrice,
      modalPrice: item.modalPrice,
      maxPrice: item.maxPrice,
      arrivals: item.arrivals || 'सामान्य आवक',
      trend: item.trend || 'STABLE',
    });
  };

  const handleSaveSingleCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiRate || !singleForm.commodity.trim()) return;
    setSavingSingle(true);
    try {
      await onUpdateMandiRate({
        ...singleForm,
        unit: 'प्रति क्विंटल (₹/Qtl)',
        date: selectedDate,
      });
      setEditingCrop(null);
    } finally {
      setSavingSingle(false);
    }
  };

  const handleSaveNoticeOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiNotice || !noticeDraft.trim()) return;
    setSavingNotice(true);
    try {
      await onUpdateMandiNotice(noticeDraft.trim());
      setShowNoticeModal(false);
    } finally {
      setSavingNotice(false);
    }
  };

  const canManageMandi = Boolean(isAdmin || onPublishDailyMandi && isAdmin);
  const canEditRates = Boolean(isAdmin && (onPublishDailyMandi || onUpdateMandiRate));

  return (
    <section
      aria-label="कृषि उपज मंडी बड़नगर दैनिक भाव"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {/* Header Band — Clean Editorial Agricultural Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-emerald-800">
              <Wheat className="w-5 h-5 shrink-0" />
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                कृषि उपज मंडी बड़नगर — दैनिक जिंस भाव
              </h2>
            </div>

            {/* Clean unboxed metadata with typographic separators (no static pills) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                तारीख: {formatHindiFullDate(selectedDate)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-900">
                <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                Last Updated: {formatHindiLastUpdated(displayedLastUpdatedIso)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>इकाई: ₹ / क्विंटल</span>
            </div>
          </div>

          {/* Primary Action Toolbar — Post & Share Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && onAddMandiItem && (
              <button
                type="button"
                onClick={openAddItemModal}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>नया आइटम जोड़ें</span>
              </button>
            )}

            {canEditRates && (
              <button
                type="button"
                onClick={() => openBulkPublishModal(selectedDate)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span>मंडी भाव पोस्ट / अपडेट करें</span>
              </button>
            )}

            {onCreateSocialPost && activeRates.length > 0 && (
              <button
                type="button"
                onClick={handlePostCurrentRatesToFeed}
                disabled={postingToFeed}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>{postingToFeed ? 'पोस्ट हो रहा है...' : 'फीड में पोस्ट करें'}</span>
              </button>
            )}

            {activeRates.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp शेयर</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNativeOrCopyShare()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === 'ALL' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="text-emerald-800">कॉपी हो गया</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 shrink-0" />
                      <span>शेयर / कॉपी</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Historical Date Browser Toolbar */}
        <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-700 transition whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="पिछली तारीख का भाव देखें"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>पिछली तारीख</span>
              </button>

              <label className="relative inline-flex items-center">
                <span className="sr-only">तारीख चुनें</span>
                <input
                  type="date"
                  value={selectedDate}
                  max={todayKey}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-700 tabular-nums cursor-pointer"
                />
              </label>

              <button
                type="button"
                disabled={selectedDate >= todayKey}
                onClick={() => {
                  const next = shiftDateKey(selectedDate, 1);
                  setSelectedDate(next > todayKey ? todayKey : next);
                }}
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-300 text-xs font-bold text-slate-700 transition whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="अगली तारीख का भाव देखें"
              >
                <span>अगली तारीख</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {selectedDate !== todayKey && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayKey)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-900 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  आज के भाव पर लौटें
                </button>
              )}
            </div>

            {/* View Toggle (Cards / Table) & Dedicated Page Link */}
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('CARDS')}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'CARDS'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>कार्ड</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('TABLE')}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'TABLE'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>तालिका</span>
                </button>
              </div>

              {compactMode && onOpenDedicatedTab && (
                <button
                  type="button"
                  onClick={onOpenDedicatedTab}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  पूरा मंडी पेज खोलें →
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Quick-Date Scroller for Past Dates */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap shrink-0 mr-1">
              पुरानी तारीखें:
            </span>
            {availableDates.slice(0, 12).map((dateKey) => {
              const isSelected = dateKey === selectedDate;
              const isToday = dateKey === todayKey;
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer border ${
                    isSelected
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-900'
                  }`}
                >
                  {isToday ? `आज · ${formatHindiShortDate(dateKey)}` : formatHindiShortDate(dateKey)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Feedback Banners */}
      {(feedPostSuccess || actionError) && (
        <div className="px-4 sm:px-5 pt-3">
          {feedPostSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
              <span>{feedPostSuccess}</span>
              <button
                type="button"
                onClick={() => setFeedPostSuccess(null)}
                className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {actionError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center justify-between gap-2">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-rose-700 hover:text-rose-950 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* Daily Mandi Notice */}
        {displayedNotice && (
          <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Megaphone className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-800 leading-relaxed">
                <span className="font-bold text-amber-950 mr-1.5">मंडी सूचना:</span>
                <span>{displayedNotice}</span>
              </div>
            </div>
            {isAdmin && onUpdateMandiNotice && (
              <button
                type="button"
                onClick={() => {
                  setNoticeDraft(displayedNotice || '');
                  setShowNoticeModal(true);
                }}
                className="text-xs font-bold text-amber-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                संपादित करें
              </button>
            )}
          </div>
        )}

        {/* Empty State for Unrecorded Past Dates (e.g., Sunday/Holiday) */}
        {!activeSnapshot || activeRates.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 space-y-3">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-sm font-black text-slate-900">
                {formatHindiFullDate(selectedDate)} का मंडी भाव दर्ज नहीं है
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                संभवतः इस दिन बड़नगर कृषि उपज मंडी में अवकाश था या इस तारीख का भाव अभी दर्ज नहीं किया गया है।
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedDate(availableDates[0] || todayKey)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
              >
                ताज़ा दर्ज भाव देखें ({formatHindiShortDate(availableDates[0] || todayKey)})
              </button>
              {canEditRates && (
                <button
                  type="button"
                  onClick={() => openBulkPublishModal(selectedDate)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  + इस तारीख का भाव दर्ज करें
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'CARDS' ? (
          /* Dedicated 6-Crop Cards Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {activeRates.map((item, idx) => {
              const prevModal = getPreviousModalPrice(item.commodity);
              const diff = prevModal !== null && item.modalPrice > 0 ? item.modalPrice - prevModal : null;
              const isUp = diff !== null ? diff > 0 : item.trend === 'UP';
              const isDown = diff !== null ? diff < 0 : item.trend === 'DOWN';

              return (
                <article
                  key={item.id || `${item.commodity}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 transition-colors"
                >
                  {/* Crop Title & Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-black text-slate-900 truncate">
                        {item.commodity}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.variety || 'देसी / मालवी'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleShareWhatsApp(item)}
                        className="w-8 h-8 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 flex items-center justify-center transition cursor-pointer"
                        title={`${item.commodity} का भाव शेयर करें`}
                        aria-label={`${item.commodity} का भाव शेयर करें`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      {canEditRates && onUpdateMandiRate && (
                        <button
                          type="button"
                          onClick={() => openSingleCropEdit(item)}
                          className="w-8 h-8 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 flex items-center justify-center transition cursor-pointer"
                          title={`${item.commodity} का भाव एडिट करें`}
                          aria-label={`${item.commodity} का भाव एडिट करें`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAdmin && onDeleteMandiItem && matchCoreCropIndex(item.commodity) === -1 && (
                        <button
                          type="button"
                          disabled={deletingItemId === item.id}
                          onClick={() => handleDeleteCustomItem(item)}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                          title={`${item.commodity} हटाएं`}
                          aria-label={`${item.commodity} हटाएं`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Three Clear Tabular Price Columns: Min | Model | Max */}
                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100">
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500">
                        न्यूनतम
                      </span>
                      <span className="block text-sm font-bold text-slate-800 tabular-nums mt-0.5">
                        {item.minPrice > 0 ? `₹${item.minPrice.toLocaleString('en-IN')}` : '—'}
                      </span>
                    </div>

                    <div className="text-center border-x border-slate-100 px-1">
                      <span className="block text-[11px] font-bold text-emerald-800">
                        मॉडल भाव
                      </span>
                      <span className="block text-base font-black text-emerald-700 tabular-nums mt-0.5">
                        {item.modalPrice > 0 ? `₹${item.modalPrice.toLocaleString('en-IN')}` : '—'}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] font-semibold text-slate-500">
                        अधिकतम
                      </span>
                      <span className="block text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {item.maxPrice > 0 ? `₹${item.maxPrice.toLocaleString('en-IN')}` : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Clean Unboxed Footer Metadata Row */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span
                      className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                        isUp ? 'text-emerald-700' : isDown ? 'text-rose-700' : 'text-slate-600'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      ) : isDown ? (
                        <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {diff !== null
                        ? diff > 0
                          ? `तेजी +₹${diff.toLocaleString('en-IN')}`
                          : diff < 0
                            ? `मंदी -₹${Math.abs(diff).toLocaleString('en-IN')}`
                            : 'पिछले दिन जैसा स्थिर'
                        : isUp
                          ? 'तेजी का रुझान'
                          : isDown
                            ? 'नरमी का रुझान'
                            : 'स्थिर भाव'}
                    </span>

                    <span className="truncate">
                      {item.arrivals || 'सामान्य आवक'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Compact Comparison Table View */
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">फसल / जिंस</th>
                  <th className="p-3">किस्म</th>
                  <th className="p-3 text-right">न्यूनतम (₹)</th>
                  <th className="p-3 text-right text-emerald-900">मॉडल भाव (₹)</th>
                  <th className="p-3 text-right">अधिकतम (₹)</th>
                  <th className="p-3 text-right">रुझान</th>
                  {canEditRates && <th className="p-3 text-right">एडिट</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeRates.map((item, idx) => {
                  const prevModal = getPreviousModalPrice(item.commodity);
                  const diff = prevModal !== null && item.modalPrice > 0 ? item.modalPrice - prevModal : null;
                  const isUp = diff !== null ? diff > 0 : item.trend === 'UP';
                  const isDown = diff !== null ? diff < 0 : item.trend === 'DOWN';

                  return (
                    <tr key={item.id || `${item.commodity}-${idx}`} className="hover:bg-slate-50/80">
                      <td className="p-3 font-black text-slate-900">{item.commodity}</td>
                      <td className="p-3 text-slate-600">{item.variety || '—'}</td>
                      <td className="p-3 text-right font-semibold text-slate-700 tabular-nums">
                        ₹{item.minPrice.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-right font-black text-emerald-800 text-sm tabular-nums">
                        ₹{item.modalPrice.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-right font-semibold text-slate-900 tabular-nums">
                        ₹{item.maxPrice.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isUp ? 'text-emerald-700' : isDown ? 'text-rose-700' : 'text-slate-600'
                          }`}
                        >
                          {diff !== null
                            ? diff > 0
                              ? `▲ +₹${diff}`
                              : diff < 0
                                ? `▼ -₹${Math.abs(diff)}`
                                : 'स्थिर'
                            : isUp
                              ? '▲ तेजी'
                              : isDown
                                ? '▼ नरमी'
                                : 'स्थिर'}
                        </span>
                      </td>
                      {canEditRates && (
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => openSingleCropEdit(item)}
                            className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            एडिट
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Farmer Confirmation Disclaimer Note */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 font-semibold leading-relaxed">
            <span className="font-black text-amber-900">नोट:</span> किसान भाई अपनी उपज बेचने से पहले बड़नगर कृषि उपज मंडी के आधिकारिक बोर्ड या व्यापारियों से अंतिम भाव की पुष्टि अवश्य करें।
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-slate-500">
            <span>
              सभी भाव प्रति क्विंटल (100 किग्रा) में हैं · उपज की गुणवत्ता व नमी के अनुसार अंतर संभव है।
            </span>
            {activeSnapshot?.updatedBy && (
              <span>अपडेटकर्ता: {activeSnapshot.updatedBy}</span>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Bulk Daily Mandi Bhav Post / Update (All 6 Crops + Date Picker) */}
      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
          onClick={() => !savingBulk && setShowPublishModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Wheat className="w-5 h-5 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    दैनिक मंडी भाव पोस्ट / अपडेट करें
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    सोयाबीन, गेहूं, चना, डॉलर चना, लहसुन व प्याज के न्यूनतम, मॉडल और अधिकतम भाव दर्ज करें
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => setShowPublishModal(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkSubmit} className="p-5 space-y-4">
              {/* Target Date & Notice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मंडी भाव की तारीख चुनें *
                  </label>
                  <input
                    type="date"
                    required
                    max={todayKey}
                    value={publishDate}
                    onChange={(e) => handlePublishDateChangeInModal(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मंडी सूचना संदेश (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    value={publishNotice}
                    onChange={(e) => setPublishNotice(e.target.value)}
                    placeholder="उदा. नीलामी प्रातः 10:30 बजे से प्रारंभ..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              {/* Crop Rows */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">
                    प्रमुख फसलों के भाव (₹ प्रति क्विंटल)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddExtraCropRow}
                    className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    अन्य फसल जोड़ें
                  </button>
                </div>

                {publishRows.map((row, idx) => (
                  <div
                    key={row.id || idx}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={row.commodity}
                        onChange={(e) => handleBulkRowChange(idx, 'commodity', e.target.value)}
                        placeholder="फसल का नाम (उदा. सोयाबीन)"
                        className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-700"
                      />
                      <input
                        type="text"
                        value={row.variety}
                        onChange={(e) => handleBulkRowChange(idx, 'variety', e.target.value)}
                        placeholder="किस्म (उदा. लोकवन / काबुली बोल्ड)"
                        className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                          न्यूनतम (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={row.minPrice || ''}
                          onChange={(e) => handleBulkRowChange(idx, 'minPrice', Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold tabular-nums focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-emerald-800 mb-0.5">
                          मॉडल भाव (₹) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={row.modalPrice || ''}
                          onChange={(e) => handleBulkRowChange(idx, 'modalPrice', Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-lg border border-emerald-400 bg-white text-xs font-black text-emerald-900 tabular-nums focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                          अधिकतम (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={row.maxPrice || ''}
                          onChange={(e) => handleBulkRowChange(idx, 'maxPrice', Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold tabular-nums focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Optional Cross-Post Checkboxes */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                {onCreateSocialPost && (
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoPostToFeed}
                      onChange={(e) => setAlsoPostToFeed(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>सहेजते ही सोशल हलचल फीड में भी पोस्ट करें</span>
                  </label>
                )}
                {onAddNews && (
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoPublishNews}
                      onChange={(e) => setAlsoPublishNews(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>बड़नगर अपडेट समाचार कार्ड के रूप में भी प्रकाशित करें</span>
                  </label>
                )}
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingBulk}
                  onClick={() => setShowPublishModal(false)}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingBulk}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-black cursor-pointer"
                >
                  {savingBulk ? 'सहेजा जा रहा है...' : `${formatHindiShortDate(publishDate)} के भाव प्रकाशित करें`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Single Crop Edit Modal */}
      {editingCrop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4"
          onClick={() => !savingSingle && setEditingCrop(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-slate-900">
                {editingCrop.commodity} का भाव अपडेट करें ({formatHindiShortDate(selectedDate)})
              </h3>
              <button
                type="button"
                onClick={() => setEditingCrop(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSingleCrop} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">फसल का नाम *</label>
                  <input
                    type="text"
                    required
                    value={singleForm.commodity}
                    onChange={(e) => setSingleForm({ ...singleForm, commodity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">किस्म</label>
                  <input
                    type="text"
                    value={singleForm.variety}
                    onChange={(e) => setSingleForm({ ...singleForm, variety: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">न्यूनतम (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={singleForm.minPrice || ''}
                    onChange={(e) => setSingleForm({ ...singleForm, minPrice: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-800 mb-1">मॉडल (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={singleForm.modalPrice || ''}
                    onChange={(e) => setSingleForm({ ...singleForm, modalPrice: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-emerald-400 text-xs font-black text-emerald-900 tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अधिकतम (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={singleForm.maxPrice || ''}
                    onChange={(e) => setSingleForm({ ...singleForm, maxPrice: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">आवक</label>
                  <input
                    type="text"
                    value={singleForm.arrivals}
                    onChange={(e) => setSingleForm({ ...singleForm, arrivals: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">रुझान</label>
                  <select
                    value={singleForm.trend}
                    onChange={(e) => setSingleForm({ ...singleForm, trend: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:border-emerald-700"
                  >
                    <option value="UP">तेजी (UP)</option>
                    <option value="DOWN">नरमी (DOWN)</option>
                    <option value="STABLE">स्थिर (STABLE)</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCrop(null)}
                  className="flex-1 min-h-[42px] py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingSingle}
                  className="flex-1 min-h-[42px] py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                >
                  {savingSingle ? 'सहेजा जा रहा है...' : 'भाव सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Mandi Notice Edit Modal */}
      {showNoticeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4"
          onClick={() => !savingNotice && setShowNoticeModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-slate-900">मंडी सूचना संपादित करें</h3>
              <button
                type="button"
                onClick={() => setShowNoticeModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveNoticeOnly} className="space-y-3">
              <textarea
                rows={4}
                required
                value={noticeDraft}
                onChange={(e) => setNoticeDraft(e.target.value)}
                placeholder="बड़नगर मंडी नीलामी समय या अवकाश सूचना..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-700"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoticeModal(false)}
                  className="flex-1 min-h-[42px] py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingNotice}
                  className="flex-1 min-h-[42px] py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                >
                  {savingNotice ? 'सहेजा जा रहा है...' : 'सूचना सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal 4: Admin — Add New Custom Mandi Item */}
      {showAddItemModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => !savingNewItem && setShowAddItemModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-slate-200 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  मंडी भाव में नया आइटम / फसल जोड़ें
                </h3>
                <p className="text-[11px] text-slate-500">
                  केवल एडमिन — नई जिंस तुरंत मंडी भाव कार्ड में जुड़ जाएगी
                </p>
              </div>
              <button
                type="button"
                disabled={savingNewItem}
                onClick={() => setShowAddItemModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Crop Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-600 block">
                त्वरित चयन (या नीचे नया नाम लिखें):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_EXTRA_CROPS.map((preset) => (
                  <button
                    key={preset.commodity}
                    type="button"
                    onClick={() =>
                      setNewItemForm((prev) => ({
                        ...prev,
                        commodity: preset.commodity,
                        variety: preset.variety,
                      }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      newItemForm.commodity === preset.commodity
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    + {preset.commodity}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitNewItem} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    फसल / आइटम का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={newItemForm.commodity}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, commodity: e.target.value }))
                    }
                    placeholder="उदा. मसूर, मेथी, धनिया, मक्का..."
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    किस्म (Variety)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={newItemForm.variety}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, variety: e.target.value }))
                    }
                    placeholder="उदा. देसी / बोल्ड"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    न्यूनतम (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newItemForm.minPrice}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, minPrice: e.target.value }))
                    }
                    placeholder="4500"
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-800 mb-1">
                    मॉडल भाव (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newItemForm.modalPrice}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, modalPrice: e.target.value }))
                    }
                    placeholder="5200"
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-emerald-400 text-xs font-black text-emerald-900 tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    अधिकतम (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newItemForm.maxPrice}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, maxPrice: e.target.value }))
                    }
                    placeholder="5800"
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold tabular-nums focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    तारीख
                  </label>
                  <input
                    type="date"
                    max={todayKey}
                    value={newItemForm.date}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    बाज़ार रुझान
                  </label>
                  <select
                    value={newItemForm.trend}
                    onChange={(e) =>
                      setNewItemForm((prev) => ({
                        ...prev,
                        trend: e.target.value as 'UP' | 'DOWN' | 'STABLE',
                      }))
                    }
                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:border-emerald-700"
                  >
                    <option value="STABLE">स्थिर</option>
                    <option value="UP">तेजी ▲</option>
                    <option value="DOWN">मंदी ▼</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingNewItem}
                  onClick={() => setShowAddItemModal(false)}
                  className="flex-1 min-h-[42px] py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingNewItem}
                  className="flex-1 min-h-[42px] py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-black cursor-pointer"
                >
                  {savingNewItem ? 'जोड़ा जा रहा है...' : '+ मंडी में जोड़ें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
