import React, { useState, useEffect } from 'react';
import { BarnagarNewspaperSection, BarnagarNewspaperEdition, User } from '../types';
import { sanitizeUrl, sanitizeImageSrc } from '../utils/security';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  Newspaper,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Image as ImageIcon,
  FileText,
  Phone,
  Calendar,
  Eye,
  Upload,
  Sparkles,
  MinusCircle,
  PlusCircle,
  UserCheck,
  ShieldCheck,
  Folder,
  FolderOpen,
  Share2,
  Loader2,
  ListChecks,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Search,
  Copy,
  Send,
  MessageCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  Maximize2,
} from 'lucide-react';

interface NewspapersViewProps {
  newspapers: BarnagarNewspaperSection[];
  isAdmin: boolean;
  currentUser?: User | null;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  onAddNewspaperSection: (data: {
    name: string;
    journalistName?: string;
    assignedJournalistId?: string;
    journalistUsername?: string;
    journalistMobile?: string;
    tagline?: string;
    bureauContact?: string;
    epaperUrl?: string;
    accentColor?: string;
    dateFolderNames?: Record<string, string>;
  }) => Promise<void>;
  onUpdateNewspaperSection: (
    id: string,
    data: Partial<BarnagarNewspaperSection>
  ) => Promise<void>;
  onDeleteNewspaperSection: (id: string) => Promise<void>;
  onReorderNewspaperSections: (orderedIds: string[]) => Promise<void>;
  onAddEdition: (
    newspaperId: string,
    edition: {
      title: string;
      date: string;
      folderName?: string;
      journalistName?: string;
      description?: string;
      extractedHeadings?: string[];
      imageUrl?: string;
      images?: string[];
      pdfUrl?: string;
      externalUrl?: string;
      postedToFeed?: boolean;
      socialPostId?: string;
    }
  ) => Promise<void>;
  onUpdateEdition?: (
    newspaperId: string,
    editionId: string,
    edition: Partial<BarnagarNewspaperEdition>
  ) => Promise<void>;
  onDeleteEdition: (newspaperId: string, editionId: string) => Promise<void>;
  onCreateSocialPost?: (postData: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
    mediaUrl?: string;
    mediaUrls?: string[];
  }) => Promise<any>;
  selectedNewspaperId?: string;
  selectedDateKey?: string;
}

const ACCENT_THEMES: Record<
  string,
  {
    border: string;
    headerBg: string;
    badgeBg: string;
    btnBg: string;
    stripBg: string;
  }
> = {
  blue: {
    border: 'border-blue-300',
    headerBg: 'bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-indigo-900',
    badgeBg: 'bg-blue-100 text-blue-900 border-blue-300',
    btnBg: 'bg-blue-700 hover:bg-blue-800 text-white',
    stripBg: 'bg-blue-50/50',
  },
  crimson: {
    border: 'border-rose-300',
    headerBg: 'bg-gradient-to-r from-rose-900 via-red-800 to-orange-900',
    badgeBg: 'bg-rose-100 text-rose-900 border-rose-300',
    btnBg: 'bg-rose-700 hover:bg-rose-800 text-white',
    stripBg: 'bg-rose-50/50',
  },
  emerald: {
    border: 'border-emerald-300',
    headerBg: 'bg-gradient-to-r from-emerald-900 via-teal-800 to-slate-900',
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    btnBg: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    stripBg: 'bg-emerald-50/50',
  },
  amber: {
    border: 'border-amber-300',
    headerBg: 'bg-gradient-to-r from-amber-900 via-orange-800 to-yellow-900',
    badgeBg: 'bg-amber-100 text-amber-950 border-amber-300',
    btnBg: 'bg-amber-700 hover:bg-amber-800 text-white',
    stripBg: 'bg-amber-50/50',
  },
  purple: {
    border: 'border-purple-300',
    headerBg: 'bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900',
    badgeBg: 'bg-purple-100 text-purple-900 border-purple-300',
    btnBg: 'bg-purple-700 hover:bg-purple-800 text-white',
    stripBg: 'bg-purple-50/50',
  },
};

const HINDI_MONTHS = [
  'जनवरी',
  'फरवरी',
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
];

const formatHindiDateFolder = (dateStr: string): string => {
  if (!dateStr) return 'आज का अखबार फोल्डर';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (!isNaN(day) && monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${HINDI_MONTHS[monthIdx]} ${year}`;
    }
  }
  return dateStr;
};

const optimizeCuttingImage = (dataUrl: string): Promise<string> => {
  return new Promise((resolve) => {
    if (!dataUrl || typeof window === 'undefined') {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 1400;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const targetW = Math.max(480, Math.round(img.width * scale));
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};
const stripLegacyStampBannerIfPresent = (dataUrl: string): Promise<{ url: string; wasCropped: boolean }> => {
  return new Promise((resolve) => {
    if (!dataUrl || typeof window === 'undefined' || !dataUrl.startsWith('data:image/')) {
      resolve({ url: dataUrl, wasCropped: false });
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.width;
        const h = img.height;
        if (w < 120 || h < 120) {
          resolve({ url: dataUrl, wasCropped: false });
          return;
        }
        const probeCanvas = document.createElement('canvas');
        probeCanvas.width = w;
        probeCanvas.height = Math.min(h, 160);
        const pCtx = probeCanvas.getContext('2d');
        if (!pCtx) {
          resolve({ url: dataUrl, wasCropped: false });
          return;
        }
        pCtx.drawImage(img, 0, 0);

        // Check if top row is dark slate (#0f172a -> R:15, G:23, B:42)
        const sampleXs = [
          Math.floor(w * 0.02),
          Math.floor(w * 0.5),
          Math.floor(w * 0.98),
        ];
        let isTopDarkSlate = true;
        for (const sx of sampleXs) {
          const px = pCtx.getImageData(sx, 4, 1, 1).data;
          if (px[0] > 42 || px[1] > 52 || px[2] > 78 || px[2] < 20) {
            isTopDarkSlate = false;
            break;
          }
        }
        if (!isTopDarkSlate) {
          resolve({ url: dataUrl, wasCropped: false });
          return;
        }

        // Look for the amber/gold divider line (#f59e0b -> R:245, G:158, B:11) between y = 44 and y = 115
        let cropY = 0;
        const maxScanY = Math.min(probeCanvas.height - 1, 120);
        for (let y = 44; y <= maxScanY; y++) {
          const midPx = pCtx.getImageData(Math.floor(w * 0.5), y, 1, 1).data;
          if (midPx[0] > 180 && midPx[1] > 100 && midPx[2] < 75) {
            cropY = y + 3;
          }
        }

        if (cropY <= 0 || cropY >= h - 40) {
          resolve({ url: dataUrl, wasCropped: false });
          return;
        }

        const outCanvas = document.createElement('canvas');
        outCanvas.width = w;
        outCanvas.height = h - cropY;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve({ url: dataUrl, wasCropped: false });
          return;
        }
        outCtx.drawImage(img, 0, cropY, w, h - cropY, 0, 0, w, h - cropY);
        resolve({ url: outCanvas.toDataURL('image/jpeg', 0.88), wasCropped: true });
      } catch {
        resolve({ url: dataUrl, wasCropped: false });
      }
    };
    img.onerror = () => resolve({ url: dataUrl, wasCropped: false });
    img.src = dataUrl;
  });
};

const cleanNewspaperSectionTitle = (rawName?: string): string => {
  if (!rawName) return 'अखबार';
  let text = String(rawName).trim();
  text = text
    .replace(/हम\s*बड़नगर\s*वाले(?:\s*अखबार)?(?:\s*हेडिंग)?/gi, '')
    .replace(/📅?\s*दिनांक\s*[:—–-]?\s*(?:\d{1,2}\s+[^\s)]+\s+20\d{2}|20\d{2}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]20\d{2})?/gi, '')
    .replace(/\(\s*(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[^\s)]+\s+20\d{2})\s*\)/g, '')
    .replace(/(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+(?:जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)\s+20\d{2})/g, '')
    .replace(/अखबार\s*हेडिंग/gi, '')
    .replace(/^[—–:\-|•\s]+|[—–:\-|•\s]+$/g, '')
    .trim();
  return text || 'बड़नगर अखबार';
};

const cleanNewspaperHeadingText = (rawText: string, newspaperName?: string): string => {
  if (!rawText) return '';
  let text = String(rawText).trim();

  for (let pass = 0; pass < 4; pass++) {
    text = text.replace(/^(?:[\d०-९]+[.)]\s*|[•▪▸►\-–—*:|]+\s*)/, '').trim();
    text = text.replace(/\[[^\]]*\]\s*/g, '').trim();
    text = text.replace(/📰\s*अखबार\s*:[^|\n]+(?:\|\s*📅\s*दिनांक\s*:[^\n]+)?/gi, '').trim();
    text = text.replace(/📅?\s*दिनांक\s*[:—–-]?\s*(?:\d{1,2}\s+[^\s)]+\s+20\d{2}|20\d{2}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]20\d{2})?/gi, '').trim();
    text = text.replace(/हम\s*बड़नगर\s*वाले(?:\s*अखबार)?(?:\s*हेडिंग|\s*की\s*प्रमुख\s*खबरें|\s*समाचार)?/gi, '').trim();
    text = text.replace(/अखबार\s*हेडिंग|अखबार\s*की\s*हेडिंग|अखबार\s*समाचार|प्रमुख\s*समाचार/gi, '').trim();

    if (newspaperName && newspaperName.trim()) {
      const escapedNp = newspaperName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text
        .replace(new RegExp(`^${escapedNp}\\s*(?:\\([^)]*\\))?\\s*[—–:-]?\\s*`, 'i'), '')
        .trim();
    }

    const cleanSecName = cleanNewspaperSectionTitle(newspaperName);
    if (cleanSecName && cleanSecName.trim()) {
      const escapedClean = cleanSecName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text
        .replace(new RegExp(`^${escapedClean}\\s*(?:\\([^)]*\\))?\\s*[—–:-]?\\s*`, 'i'), '')
        .trim();
    }

    text = text
      .replace(/\(\s*(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[^\s)]+\s+20\d{2}|\d{1,2}[/-]\d{1,2}[/-]20\d{2})\s*\)/g, '')
      .replace(/(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+(?:जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)\s+20\d{2})\s*(?:की\s*(?:प्रमुख\s*)?खबरें|—\s*अखबार)?/g, '')
      .replace(/^[^\n—–]{2,50}\(\s*(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[^\s)]+\s+20\d{2})\s*\)\s*[—–:-]?\s*/g, '')
      .replace(/कटिंग\s*#\s*\d+\s*(?:की\s*(?:प्रमुख|मुख्य)\s*खबर|[:—–-]\s*बड़नगर\s*नगर\s*एवं\s*क्षेत्र\s*की\s*प्रमुख\s*खबर|[:—–-])?\s*/gi, '')
      .replace(/बड़नगर\s*नगर\s*एवं\s*क्षेत्र\s*की\s*प्रमुख\s*खबर/gi, '')
      .replace(/^की\s*(?:प्रमुख\s*)?खबरें$/gi, '')
      .replace(/^📌\s*मुख्य\s*शीर्षक\s*:\s*/gi, '')
      .replace(/^[—–:\-|•\s]+|[—–:\-|•\s]+$/g, '')
      .trim();
  }

  if (text.length < 3) return '';
  return text;
};

export const NewspapersView: React.FC<NewspapersViewProps> = ({
  newspapers,
  isAdmin,
  currentUser,
  canAdd = false,
  canEdit = false,
  canDelete = false,
  onAddNewspaperSection,
  onUpdateNewspaperSection,
  onDeleteNewspaperSection,
  onReorderNewspaperSections,
  onAddEdition,
  onUpdateEdition,
  onDeleteEdition,
  onCreateSocialPost,
  selectedNewspaperId,
  selectedDateKey,
}) => {
  const hasAdminControls = isAdmin || canAdd || canEdit || canDelete;

  const sortedNewspapers = [...newspapers].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  // Add New Newspaper Section State
  const [showAddSectionForm, setShowAddSectionForm] = useState(false);
  const [newSecName, setNewSecName] = useState('');
  const [newSecJournalist, setNewSecJournalist] = useState('');
  const [newSecJournalistUsername, setNewSecJournalistUsername] = useState('');
  const [newSecJournalistMobile, setNewSecJournalistMobile] = useState('');
  const [newSecTagline, setNewSecTagline] = useState('');
  const [newSecContact, setNewSecContact] = useState('');
  const [newSecEpaper, setNewSecEpaper] = useState('');
  const [newSecColor, setNewSecColor] = useState('blue');
  const [submittingSection, setSubmittingSection] = useState(false);

  // Inline Rename / Edit State for a Newspaper Long-Row Section
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editJournalist, setEditJournalist] = useState('');
  const [editJournalistUsername, setEditJournalistUsername] = useState('');
  const [editJournalistMobile, setEditJournalistMobile] = useState('');
  const [editTagline, setEditTagline] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editEpaper, setEditEpaper] = useState('');
  const [editColor, setEditColor] = useState('blue');
  const [savingEdit, setSavingEdit] = useState(false);

  // Quick Section Name Only Edit State
  const [quickRenameSectionId, setQuickRenameSectionId] = useState<string | null>(null);
  const [quickRenameSectionValue, setQuickRenameSectionValue] = useState('');

  // Compact Date Button Expand / Collapse & Folder Name Editing State (Closed by default, opens on click)
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [editingFolderKey, setEditingFolderKey] = useState<string | null>(null); // `${sectionId}__${dateKey}`
  const [editingFolderNameValue, setEditingFolderNameValue] = useState('');
  const [savingFolderName, setSavingFolderName] = useState(false);

  // Auto-open target newspaper date folder when navigated from feed link ("अखबार पढ़ने के लिए क्लिक करे")
  useEffect(() => {
    let targetNpId = selectedNewspaperId;
    let targetDate = selectedDateKey;
    if (typeof window !== 'undefined' && (!targetNpId || !targetDate)) {
      const params = new URLSearchParams(window.location.search);
      targetNpId = targetNpId || params.get('newspaperId') || undefined;
      targetDate = targetDate || params.get('date') || undefined;
    }
    if (!targetNpId && !targetDate) return;

    const matchingSections = targetNpId
      ? sortedNewspapers.filter((s) => s.id === targetNpId || s.name === targetNpId)
      : sortedNewspapers;

    const nextOpen: Record<string, boolean> = {};
    let scrollTargetId: string | null = null;

    matchingSections.forEach((sec) => {
      if (targetDate) {
        const key = `${sec.id}__${targetDate}`;
        nextOpen[key] = true;
        if (!scrollTargetId) {
          scrollTargetId = `newspaper-folder-${sec.id}-${targetDate}`;
        }
      } else {
        const dates = Array.from(
          new Set((sec.editions || []).map((e) => e.date).filter(Boolean))
        ).sort((a, b) => b.localeCompare(a));
        if (dates[0]) {
          const key = `${sec.id}__${dates[0]}`;
          nextOpen[key] = true;
          if (!scrollTargetId) {
            scrollTargetId = `newspaper-folder-${sec.id}-${dates[0]}`;
          }
        }
      }
    });

    if (Object.keys(nextOpen).length > 0) {
      setOpenFolders((prev) => ({ ...prev, ...nextOpen }));
      if (scrollTargetId && typeof document !== 'undefined') {
        const targetIdCopy = scrollTargetId;
        setTimeout(() => {
          const el = document.getElementById(targetIdCopy);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 180);
      }
    }
  }, [selectedNewspaperId, selectedDateKey, newspapers.length]);

  // Automatically strip legacy baked-in stamp banners & extract real headings for existing editions
  const processedLegacyEditionsRef = React.useRef<Set<string>>(new Set());
  useEffect(() => {
    let cancelled = false;
    const processLegacyEditions = async () => {
      for (const sec of sortedNewspapers) {
        const eds = Array.isArray(sec.editions) ? sec.editions : [];
        for (const ed of eds) {
          if (cancelled || !ed?.id || processedLegacyEditionsRef.current.has(ed.id)) {
            continue;
          }
          const rawImages =
            Array.isArray(ed.images) && ed.images.length > 0
              ? ed.images
              : ed.imageUrl
                ? [ed.imageUrl]
                : [];
          if (rawImages.length === 0) {
            processedLegacyEditionsRef.current.add(ed.id);
            continue;
          }

          const cleanH = (Array.isArray(ed.extractedHeadings) ? ed.extractedHeadings : [])
            .map((h) => cleanNewspaperHeadingText(h, sec.name))
            .filter(Boolean);
          const cleanT = cleanNewspaperHeadingText(ed.title || '', sec.name);
          const hadFakeText =
            (ed.title && cleanT !== ed.title.trim()) ||
            (Array.isArray(ed.extractedHeadings) &&
              ed.extractedHeadings.some((h) => cleanNewspaperHeadingText(h, sec.name) !== h.trim()));

          processedLegacyEditionsRef.current.add(ed.id);

          const strippedResults = await Promise.all(
            rawImages.map((im) => stripLegacyStampBannerIfPresent(im))
          );
          const anyCropped = strippedResults.some((r) => r.wasCropped);
          const cleanImages = strippedResults.map((r) => r.url);

          let finalHeadings = cleanH;
          let finalTitle = cleanT || cleanH[0] || '';

          if (finalHeadings.length === 0) {
            try {
              const res = await fetch('/api/newspapers/extract-headings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  images: cleanImages,
                  newspaperName: cleanNewspaperSectionTitle(sec.name),
                  date: ed.date,
                }),
              });
              const json = await res.json();
              if (json.success && Array.isArray(json.headings)) {
                const ocrClean = json.headings
                  .map((h: string) => cleanNewspaperHeadingText(h, sec.name))
                  .filter(Boolean);
                if (ocrClean.length > 0) {
                  finalHeadings = ocrClean;
                  finalTitle =
                    cleanNewspaperHeadingText(json.mainTitle || '', sec.name) ||
                    ocrClean[0];
                }
              }
            } catch {
              // ignore network error
            }
          }

          if (!cancelled && onUpdateEdition && (anyCropped || hadFakeText || finalHeadings.length > 0)) {
            await onUpdateEdition(sec.id, ed.id, {
              title: finalTitle,
              extractedHeadings: finalHeadings,
              description: finalHeadings.join('\n') || undefined,
              imageUrl: cleanImages[0],
              images: cleanImages,
            });
          }
        }
      }
    };
    processLegacyEditions();
    return () => {
      cancelled = true;
    };
  }, [newspapers]);

  // Add / Edit Edition / Cutting + Smart Heading Extraction State
  const [addingEditionForId, setAddingEditionForId] = useState<string | null>(null);
  const [showSmartScannerModal, setShowSmartScannerModal] = useState(false);
  const [selectedNewspaperIdForScanner, setSelectedNewspaperIdForScanner] = useState<string>(
    sortedNewspapers[0]?.id || ''
  );
  const [editingEditionId, setEditingEditionId] = useState<string | null>(null);
  const [editionTitle, setEditionTitle] = useState('');
  const [editionDate, setEditionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [editionFolderName, setEditionFolderName] = useState('');
  const [editionJournalist, setEditionJournalist] = useState('');
  const [editionDesc, setEditionDesc] = useState('');
  const [editionImageUrl, setEditionImageUrl] = useState('');
  const [editionImages, setEditionImages] = useState<string[]>([]);
  const [extractedHeadings, setExtractedHeadings] = useState<string[]>([]);
  const [newHeadingInput, setNewHeadingInput] = useState('');
  const [extractingHeadings, setExtractingHeadings] = useState(false);
  const [autoPostToFeed, setAutoPostToFeed] = useState(true);
  const [editionExternalUrl, setEditionExternalUrl] = useState('');
  const [savingEdition, setSavingEdition] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Full-Screen Photo Viewer (LightBox) State for Newspaper Cutting & Main Heading
  const [previewEdition, setPreviewEdition] = useState<{
    newspaperName: string;
    journalistName?: string;
    edition: BarnagarNewspaperEdition;
    activeImageIdx?: number;
  } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [lightboxRotation, setLightboxRotation] = useState<number>(0);

  const openCuttingLightbox = (params: {
    newspaperName: string;
    journalistName?: string;
    edition: BarnagarNewspaperEdition;
    activeImageIdx?: number;
  }) => {
    setLightboxZoom(1);
    setLightboxRotation(0);
    setPreviewEdition(params);
  };

  // Search State across all Newspapers & Date Folders
  const [newspaperSearchQuery, setNewspaperSearchQuery] = useState('');

  // Share Destination Modal State ("कहाँ शेयर करना है?")
  const [sharePromptData, setSharePromptData] = useState<{
    kind: 'FOLDER' | 'CUTTING';
    newspaperId?: string;
    newspaperName: string;
    journalistName?: string;
    dateKey: string;
    folderLabel: string;
    title: string;
    headings: string[];
    description?: string;
    images: string[];
  } | null>(null);
  const [copiedShareText, setCopiedShareText] = useState(false);

  const showBannerMsg = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 5000);
  };

  const buildShareTextPayload = (item: {
    newspaperId?: string;
    newspaperName: string;
    journalistName?: string;
    dateKey: string;
    folderLabel: string;
    title: string;
    headings: string[];
    description?: string;
  }) => {
    const cleanedHeadings = item.headings
      .map((h) => cleanNewspaperHeadingText(h, item.newspaperName))
      .filter(Boolean);
    const cleanedTitle = cleanNewspaperHeadingText(item.title, item.newspaperName);
    const displayHeadings =
      cleanedHeadings.length > 0
        ? cleanedHeadings
        : cleanedTitle
          ? [cleanedTitle]
          : [];
    const headingsBlock =
      displayHeadings.length > 0
        ? `\n\n${displayHeadings.map((h) => `• ${h}`).join('\n')}`
        : '';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/newspapers?newspaperId=${encodeURIComponent(
      item.newspaperId || ''
    )}&date=${encodeURIComponent(item.dateKey)}`;
    return {
      shareUrl,
      textWithoutUrl: `👉 अखबार पढ़ने के लिए क्लिक करे:${headingsBlock}`,
      fullText: `👉 अखबार पढ़ने के लिए क्लिक करे: ${shareUrl}${headingsBlock}`,
    };
  };

  const normalizeNewspaperFolderLabel = (rawLabel: string): string => {
    return rawLabel
      .replace(/—\s*अखबार कटिंग फोल्डर/g, '— अखबार')
      .replace(/अखबार कटिंग फोल्डर/g, 'अखबार')
      .trim();
  };

  const getFolderDisplayName = (
    section: BarnagarNewspaperSection,
    dateKey: string,
    editionsInDate?: BarnagarNewspaperEdition[]
  ): string => {
    const customFromSection = section.dateFolderNames?.[dateKey];
    if (customFromSection && customFromSection.trim()) {
      return normalizeNewspaperFolderLabel(customFromSection);
    }
    const customFromEdition = editionsInDate?.find(
      (e) => e.folderName && e.folderName.trim()
    )?.folderName;
    if (customFromEdition && customFromEdition.trim()) {
      return normalizeNewspaperFolderLabel(customFromEdition);
    }
    return `${formatHindiDateFolder(dateKey)} — अखबार`;
  };

  const handleQuickAddRow = async () => {
    setSubmittingSection(true);
    try {
      const nextNum = sortedNewspapers.length + 1;
      const colorKeys = Object.keys(ACCENT_THEMES);
      const pickedColor = colorKeys[(nextNum - 1) % colorKeys.length];
      await onAddNewspaperSection({
        name: `बड़नगर अखबार सेक्शन #${nextNum} (नाम बदलें)`,
        journalistName: '',
        tagline: 'बड़नगर की ताजा खबरें, कटिंग एवं दैनिक ई-पेपर',
        bureauContact: '',
        epaperUrl: '',
        accentColor: pickedColor,
      });
    } finally {
      setSubmittingSection(false);
    }
  };

  const handleQuickRemoveLastRow = async () => {
    if (sortedNewspapers.length === 0) return;
    const lastSec = sortedNewspapers[sortedNewspapers.length - 1];
    await onDeleteNewspaperSection(lastSec.id);
  };

  const handleCreateSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecName.trim()) return;
    setSubmittingSection(true);
    try {
      await onAddNewspaperSection({
        name: newSecName.trim(),
        journalistName: newSecJournalist.trim(),
        journalistUsername: newSecJournalistUsername.trim().replace(/^@+/, '') || undefined,
        journalistMobile: newSecJournalistMobile.trim().replace(/\D/g, '') || undefined,
        tagline:
          newSecTagline.trim() ||
          'बड़नगर संस्करण • दैनिक समाचार एवं प्रमुख खबरें',
        bureauContact: newSecContact.trim(),
        epaperUrl: newSecEpaper.trim(),
        accentColor: newSecColor,
      });
      setNewSecName('');
      setNewSecJournalist('');
      setNewSecJournalistUsername('');
      setNewSecJournalistMobile('');
      setNewSecTagline('');
      setNewSecContact('');
      setNewSecEpaper('');
      setShowAddSectionForm(false);
      showBannerMsg('✅ नया अखबार सेक्शन सफलतापूर्वक जोड़ दिया गया है!');
    } finally {
      setSubmittingSection(false);
    }
  };

  const startEditingSection = (sec: BarnagarNewspaperSection) => {
    setEditingSectionId(sec.id);
    setEditName(sec.name);
    setEditJournalist(sec.journalistName || '');
    setEditJournalistUsername(sec.journalistUsername || '');
    setEditJournalistMobile(sec.journalistMobile || '');
    setEditTagline(sec.tagline || '');
    setEditContact(sec.bureauContact || '');
    setEditEpaper(sec.epaperUrl || '');
    setEditColor(sec.accentColor || 'blue');
  };

  const handleSaveSectionEdit = async (secId: string) => {
    if (!editName.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateNewspaperSection(secId, {
        name: editName.trim(),
        journalistName: editJournalist.trim(),
        journalistUsername: editJournalistUsername.trim().replace(/^@+/, '') || undefined,
        journalistMobile: editJournalistMobile.trim().replace(/\D/g, '') || undefined,
        tagline: editTagline.trim(),
        bureauContact: editContact.trim(),
        epaperUrl: editEpaper.trim(),
        accentColor: editColor,
      });
      setEditingSectionId(null);
      showBannerMsg('✅ अखबार सेक्शन का नाम एवं विवरण अपडेट हो गया है!');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveQuickSectionRename = async (sec: BarnagarNewspaperSection) => {
    if (!quickRenameSectionValue.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateNewspaperSection(sec.id, {
        name: quickRenameSectionValue.trim(),
      });
      setQuickRenameSectionId(null);
      showBannerMsg(`✅ अखबार सेक्शन का नाम "${quickRenameSectionValue.trim()}" सेव हो गया है!`);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveFolderName = async (
    section: BarnagarNewspaperSection,
    dateKey: string
  ) => {
    if (!editingFolderNameValue.trim()) return;
    setSavingFolderName(true);
    try {
      const nextFolderMap = {
        ...(section.dateFolderNames || {}),
        [dateKey]: editingFolderNameValue.trim(),
      };
      await onUpdateNewspaperSection(section.id, {
        dateFolderNames: nextFolderMap,
      });
      setEditingFolderKey(null);
      showBannerMsg(
        `✅ फोल्डर का नाम "${editingFolderNameValue.trim()}" सफलतापूर्वक अपडेट कर दिया गया है!`
      );
    } finally {
      setSavingFolderName(false);
    }
  };

  const handleMoveRow = async (index: number, direction: 'UP' | 'DOWN') => {
    const targetIdx = direction === 'UP' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sortedNewspapers.length) return;
    const copy = [...sortedNewspapers];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    await onReorderNewspaperSections(copy.map((s) => s.id));
  };

  // Run Server-Side OCR / Gemini Headline Extraction on cutting image(s)
  const runHeadlineExtraction = async (
    imgs: string[],
    newspaperId?: string,
    targetDate?: string
  ) => {
    if (!imgs || imgs.length === 0) return;
    const targetSec = sortedNewspapers.find(
      (s) => s.id === (newspaperId || addingEditionForId || selectedNewspaperIdForScanner)
    );
    const npName = targetSec?.name || 'बड़नगर अखबार';
    const dStr = targetDate || editionDate || new Date().toISOString().split('T')[0];

    setExtractingHeadings(true);
    try {
      const res = await fetch('/api/newspapers/extract-headings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: imgs,
          newspaperName: npName,
          date: dStr,
        }),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.headings)) {
        const cleanedList = json.headings
          .map((h: string) => cleanNewspaperHeadingText(h, npName))
          .filter(Boolean);
        if (cleanedList.length > 0) {
          setExtractedHeadings(cleanedList);
          if (!editionTitle.trim()) {
            const cleanedMain = cleanNewspaperHeadingText(json.mainTitle || '', npName);
            setEditionTitle(cleanedMain || cleanedList[0]);
          }
          if (!editionDesc.trim()) {
            setEditionDesc(cleanedList.join('\n'));
          }
        }
        if (!editionFolderName.trim()) {
          const existingFolder = targetSec?.dateFolderNames?.[dStr];
          setEditionFolderName(
            existingFolder
              ? normalizeNewspaperFolderLabel(existingFolder)
              : `${formatHindiDateFolder(dStr)} — अखबार`
          );
        }
      }
    } catch {
      // Keep user input clean without injecting fake newspaper name or date headings
    } finally {
      setExtractingHeadings(false);
    }
  };

  const handleEditionImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    newspaperId?: string
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const readPromises: Promise<string>[] = [];
    Array.from(fileList).forEach((file) => {
      readPromises.push(
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve(typeof reader.result === 'string' ? reader.result : '');
          };
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        })
      );
    });

    const loadedImages = (await Promise.all(readPromises)).filter(Boolean);
    if (loadedImages.length === 0) return;

    const dStr = editionDate || new Date().toISOString().split('T')[0];

    // Optimize cutting images cleanly without stamping any banner onto the newspaper image
    const optimizedImages = await Promise.all(
      loadedImages.map((rawUrl) => optimizeCuttingImage(rawUrl))
    );

    const combinedImages = [...editionImages, ...optimizedImages];
    setEditionImages(combinedImages);
    setEditionImageUrl(combinedImages[0]);

    // Automatically extract actual headings written in the newspaper cutting
    await runHeadlineExtraction(combinedImages, newspaperId, dStr);
  };

  const openAddCuttingForSection = (
    newspaperId: string,
    presetDate?: string,
    presetFolderName?: string
  ) => {
    const sec = sortedNewspapers.find((s) => s.id === newspaperId);
    const dKey = presetDate || new Date().toISOString().split('T')[0];
    setAddingEditionForId(newspaperId);
    setEditingEditionId(null);
    setEditionTitle('');
    setEditionDate(dKey);
    setEditionFolderName(
      normalizeNewspaperFolderLabel(
        presetFolderName ||
          sec?.dateFolderNames?.[dKey] ||
          `${formatHindiDateFolder(dKey)} — अखबार`
      )
    );
    setEditionJournalist(sec?.journalistName || '');
    setEditionDesc('');
    setEditionImageUrl('');
    setEditionImages([]);
    setExtractedHeadings([]);
    setNewHeadingInput('');
    setEditionExternalUrl('');
    setAutoPostToFeed(true);
  };

  const startEditingEdition = (newspaperId: string, ed: BarnagarNewspaperEdition) => {
    const sec = sortedNewspapers.find((s) => s.id === newspaperId);
    const dKey = ed.date || new Date().toISOString().split('T')[0];
    const cleanTitle = cleanNewspaperHeadingText(ed.title, sec?.name);
    const cleanH = Array.isArray(ed.extractedHeadings)
      ? ed.extractedHeadings
          .map((h) => cleanNewspaperHeadingText(h, sec?.name))
          .filter(Boolean)
      : [];
    setAddingEditionForId(newspaperId);
    setEditingEditionId(ed.id);
    setEditionTitle(cleanTitle);
    setEditionDate(dKey);
    setEditionFolderName(
      normalizeNewspaperFolderLabel(
        ed.folderName ||
          sec?.dateFolderNames?.[dKey] ||
          `${formatHindiDateFolder(dKey)} — अखबार`
      )
    );
    setEditionJournalist(ed.journalistName || '');
    setEditionDesc(
      ed.description
        ? ed.description
            .split('\n')
            .map((l) => cleanNewspaperHeadingText(l, sec?.name))
            .filter(Boolean)
            .join('\n')
        : ''
    );
    const imgs =
      Array.isArray(ed.images) && ed.images.length > 0
        ? ed.images
        : ed.imageUrl
          ? [ed.imageUrl]
          : [];
    setEditionImages(imgs);
    setEditionImageUrl(ed.imageUrl || imgs[0] || '');
    setExtractedHeadings(
      cleanH.length > 0 ? cleanH : cleanTitle ? [cleanTitle] : []
    );
    setEditionExternalUrl(ed.externalUrl || '');
    setAutoPostToFeed(false);
  };

  const publishNewspaperCuttingToFeed = async (params: {
    newspaperId?: string;
    newspaperName: string;
    journalistName?: string;
    dateKey: string;
    folderLabel: string;
    title: string;
    headings: string[];
    description?: string;
    images: string[];
  }) => {
    if (!onCreateSocialPost) return;
    const cleanedHeadings = params.headings
      .map((h) => cleanNewspaperHeadingText(h, params.newspaperName))
      .filter(Boolean);
    const cleanedTitle = cleanNewspaperHeadingText(params.title, params.newspaperName);
    const finalHeadings =
      cleanedHeadings.length > 0
        ? cleanedHeadings
        : cleanedTitle
          ? [cleanedTitle]
          : [];
    const headingsBlock =
      finalHeadings.length > 0
        ? `\n\n${finalHeadings.map((h) => `• ${h}`).join('\n')}`
        : '';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const folderDeepLink = `${origin}/newspapers?newspaperId=${encodeURIComponent(
      params.newspaperId || ''
    )}&date=${encodeURIComponent(params.dateKey)}`;

    const postContent = `👉 अखबार पढ़ने के लिए क्लिक करे: ${folderDeepLink}${headingsBlock}`;

    await onCreateSocialPost({
      content: postContent,
      mediaType: 'TEXT',
      mediaUrl: undefined,
      mediaUrls: undefined,
    });
  };

  const handleAddEditionSubmit = async (
    e: React.FormEvent,
    newspaperId: string
  ) => {
    e.preventDefault();
    const targetSec = sortedNewspapers.find((s) => s.id === newspaperId);
    const cleanHeadings = extractedHeadings
      .map((h) => cleanNewspaperHeadingText(h, targetSec?.name))
      .filter(Boolean);
    const finalTitle =
      cleanNewspaperHeadingText(editionTitle, targetSec?.name) ||
      cleanHeadings[0] ||
      'प्रमुख समाचार';

    setSavingEdition(true);
    try {
      const dKey = editionDate || new Date().toISOString().split('T')[0];
      const finalFolderName = normalizeNewspaperFolderLabel(
        editionFolderName.trim() ||
          targetSec?.dateFolderNames?.[dKey] ||
          `${formatHindiDateFolder(dKey)} — अखबार`
      );
      const finalImages =
        editionImages.length > 0
          ? editionImages
          : editionImageUrl.trim()
            ? [editionImageUrl.trim()]
            : [];
      const finalHeadingsList =
        cleanHeadings.length > 0 ? cleanHeadings : [finalTitle];
      const finalDesc =
        editionDesc
          .split('\n')
          .map((l) => cleanNewspaperHeadingText(l, targetSec?.name))
          .filter(Boolean)
          .join('\n') || finalHeadingsList.join('\n');

      if (targetSec && finalFolderName) {
        const currentFolderMap = targetSec.dateFolderNames || {};
        if (currentFolderMap[dKey] !== finalFolderName) {
          await onUpdateNewspaperSection(newspaperId, {
            dateFolderNames: {
              ...currentFolderMap,
              [dKey]: finalFolderName,
            },
          });
        }
      }

      if (editingEditionId && onUpdateEdition) {
        await onUpdateEdition(newspaperId, editingEditionId, {
          title: finalTitle,
          date: dKey,
          folderName: finalFolderName,
          journalistName: editionJournalist.trim() || undefined,
          description: finalDesc,
          extractedHeadings: finalHeadingsList,
          imageUrl: finalImages[0] || undefined,
          images: finalImages.length > 0 ? finalImages : undefined,
          externalUrl: editionExternalUrl.trim() || undefined,
          postedToFeed: autoPostToFeed ? true : undefined,
        });
      } else {
        await onAddEdition(newspaperId, {
          title: finalTitle,
          date: dKey,
          folderName: finalFolderName,
          journalistName: editionJournalist.trim() || undefined,
          description: finalDesc,
          extractedHeadings: finalHeadingsList,
          imageUrl: finalImages[0] || undefined,
          images: finalImages.length > 0 ? finalImages : undefined,
          externalUrl: editionExternalUrl.trim() || undefined,
          postedToFeed: autoPostToFeed,
        });
      }

      // Immediately expand this date folder so the uploaded newspaper is visible right away
      setOpenFolders((prev) => ({
        ...prev,
        [`${newspaperId}__${dKey}`]: true,
      }));

      if (autoPostToFeed && onCreateSocialPost) {
        await publishNewspaperCuttingToFeed({
          newspaperId,
          newspaperName: targetSec?.name || 'बड़नगर अखबार',
          journalistName: editionJournalist.trim() || targetSec?.journalistName,
          dateKey: dKey,
          folderLabel: finalFolderName,
          title: finalTitle,
          headings: finalHeadingsList,
          description: finalDesc,
          images: finalImages,
        });
      }

      setEditionTitle('');
      setEditionJournalist('');
      setEditionDesc('');
      setEditionImageUrl('');
      setEditionImages([]);
      setExtractedHeadings([]);
      setNewHeadingInput('');
      setEditionExternalUrl('');
      setEditingEditionId(null);
      setAddingEditionForId(null);
      setShowSmartScannerModal(false);

      showBannerMsg(
        autoPostToFeed
          ? `✅ अखबार व उसमें लिखी हेडिंग्स "${finalFolderName}" में सेव हो गईं और होम फीड में पोस्ट भी हो गईं!`
          : `✅ अखबार व उसमें लिखी हेडिंग्स "${finalFolderName}" में सेव हो गईं!`
      );
    } finally {
      setSavingEdition(false);
    }
  };

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('newspapers', {
    title: '📰 बड़नगर अखबार (Barnagar Newspapers)',
    subtitle:
      'बड़नगर नगर व तहसील के सभी प्रमुख दैनिक समाचार पत्रों, डेट-वाइज कटिंग फोल्डर, लिखित समाचार हेडिंग्स एवं ई-पेपर की विशेष कतारें।',
    badgeText: 'बड़नगर डिजिटल प्रेस एवं दैनिक समाचार पत्र पटल',
  });

  // Reusable Smart Cutting Form Content (used both in top modal and inside any newspaper section)
  const renderCuttingScannerForm = (targetSectionId: string, onCloseForm: () => void) => {
    const targetSec = sortedNewspapers.find((s) => s.id === targetSectionId);
    return (
      <form
        onSubmit={(e) => handleAddEditionSubmit(e, targetSectionId)}
        className="p-4 sm:p-5 bg-gradient-to-br from-slate-50 via-blue-50/40 to-amber-50/30 border-b border-slate-200 space-y-4 rounded-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="space-y-0.5">
            <h4 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>
                {editingEditionId
                  ? `✏️ "${targetSec?.name || 'अखबार'}" की कटिंग व लिखित हेडिंग एडिट करें`
                  : `📰 "${targetSec?.name || 'अखबार'}" में कटिंग इमेज डालें — ऑटो लिखित हेडिंग, डेट फोल्डर व पोस्ट`}
              </span>
            </h4>
            <p className="text-[11px] text-slate-600 font-medium">
              अखबार की कटिंग की 1 या अधिक फोटो चुनें — सभी कटिंग की हेडिंग अपने-आप लिखित में आ जाएगी, दिनांक के फोल्डर में सेव होगी और फीड में पोस्ट भी हो जाएगी।
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseForm}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Upload Cutting Image(s) & Date Folder Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-[11px] font-black text-blue-950 mb-1">
              1. अखबार कटिंग की इमेज चुनें (1 या अधिक) *
            </label>
            <label className="flex items-center justify-center gap-2 w-full text-xs p-2.5 rounded-xl border-2 border-dashed border-blue-500 bg-blue-50/80 text-blue-950 font-black cursor-pointer hover:bg-blue-100 transition">
              <Upload className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                {editionImages.length > 0
                  ? `${editionImages.length} कटिंग फोटो चुनी गई ✓ (और जोड़ें)`
                  : 'गैलरी से कटिंग इमेज डालें'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleEditionImageUpload(e, targetSectionId)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-700 mb-1">
              2. अखबार कटिंग की दिनांक (Date) *
            </label>
            <input
              type="date"
              value={editionDate}
              onChange={(e) => {
                const nextD = e.target.value;
                setEditionDate(nextD);
                const savedFolder = targetSec?.dateFolderNames?.[nextD];
                setEditionFolderName(
                  savedFolder
                    ? normalizeNewspaperFolderLabel(savedFolder)
                    : `${formatHindiDateFolder(nextD)} — अखबार`
                );
              }}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-black text-amber-900 mb-1">
              3. 📁 डेट फोल्डर का नाम (दिनांक के साथ केवल अखबार)
            </label>
            <input
              type="text"
              value={editionFolderName}
              onChange={(e) => setEditionFolderName(e.target.value)}
              placeholder={`${formatHindiDateFolder(editionDate)} — अखबार`}
              className="w-full text-xs p-2.5 rounded-xl border-2 border-amber-400 bg-amber-50/50 font-black text-slate-900"
            />
          </div>
        </div>

        {/* Uploaded Cutting Image Previews + Re-Extract Button */}
        {editionImages.length > 0 && (
          <div className="p-3 rounded-xl bg-white border border-blue-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-700" />
                <span>अपलोड की गई अखबार कटिंग ({editionImages.length} इमेज):</span>
              </span>
              <button
                type="button"
                disabled={extractingHeadings}
                onClick={() =>
                  runHeadlineExtraction(editionImages, targetSectionId, editionDate)
                }
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                {extractingHeadings ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>कटिंग से हेडिंग पढ़ी जा रही है...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>🔍 कटिंग से सभी हेडिंग लिखित में निकालें</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {editionImages.map((imgSrc, imgIdx) => (
                <div
                  key={imgIdx}
                  className="relative w-44 h-36 rounded-xl overflow-hidden border-2 border-slate-200 shrink-0 bg-white group"
                >
                  <img
                    src={sanitizeImageSrc(imgSrc)}
                    alt={`अखबार ${imgIdx + 1}`}
                    className="w-full h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextImgs = editionImages.filter((_, i) => i !== imgIdx);
                      setEditionImages(nextImgs);
                      setEditionImageUrl(nextImgs[0] || '');
                    }}
                    className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer"
                    title="यह इमेज हटाएं"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Loading indicator while Gemini extracts headings */}
        {extractingHeadings && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-300 flex items-center gap-3 text-indigo-950">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-700 shrink-0" />
            <div>
              <p className="text-xs sm:text-sm font-black">
                अखबार की कटिंग इमेज से सभी खबरों की हेडिंग लिखित (Text) में निकाली जा रही हैं...
              </p>
              <p className="text-[11px] text-indigo-700">
                कृपया प्रतीक्षा करें, अभी सभी हेडिंग नीचे लिखित सूची में आ जाएंगी।
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Written Headings List (सभी कटिंग की लिखित हेडिंग) */}
        <div className="p-3.5 rounded-xl bg-white border-2 border-emerald-300 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs sm:text-sm font-black text-emerald-950 flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-emerald-700" />
                <span>📝 सभी अखबार कटिंग की लिखित हेडिंग्स ({extractedHeadings.length})</span>
              </label>
              <p className="text-[11px] text-slate-600">
                कटिंग से निकली सभी हेडिंग यहाँ लिखित में दी गई हैं। आप किसी भी हेडिंग को एडिट कर सकते हैं या नई हेडिंग जोड़ सकते हैं।
              </p>
            </div>
          </div>

          {extractedHeadings.length > 0 && (
            <div className="space-y-2">
              {extractedHeadings.map((heading, hIdx) => (
                <div key={hIdx} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-700 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                    {hIdx + 1}
                  </span>
                  <input
                    type="text"
                    value={heading}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExtractedHeadings((prev) =>
                        prev.map((item, i) => (i === hIdx ? val : item))
                      );
                    }}
                    className="flex-1 text-xs font-bold p-2 rounded-lg border border-emerald-300 bg-emerald-50/30 text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExtractedHeadings((prev) => prev.filter((_, i) => i !== hIdx))
                    }
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    title="हेडिंग हटाएं"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add another written heading manually */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newHeadingInput}
              onChange={(e) => setNewHeadingInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newHeadingInput.trim()) {
                  e.preventDefault();
                  const nextH = [...extractedHeadings, newHeadingInput.trim()];
                  setExtractedHeadings(nextH);
                  if (!editionTitle.trim()) setEditionTitle(newHeadingInput.trim());
                  setNewHeadingInput('');
                }
              }}
              placeholder="कोई अन्य कटिंग हेडिंग लिखित में जोड़ें (लिखकर + दबाएं)..."
              className="flex-1 text-xs p-2 rounded-lg border border-slate-300 bg-slate-50"
            />
            <button
              type="button"
              onClick={() => {
                if (!newHeadingInput.trim()) return;
                const nextH = [...extractedHeadings, newHeadingInput.trim()];
                setExtractedHeadings(nextH);
                if (!editionTitle.trim()) setEditionTitle(newHeadingInput.trim());
                setNewHeadingInput('');
              }}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>हेडिंग जोड़ें</span>
            </button>
          </div>
        </div>

        {/* Main Title, Journalist, Written Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              मुख्य खबर / अंक का शीर्षक *
            </label>
            <input
              type="text"
              required
              placeholder="उदा. बड़नगर नगर विकास एवं प्रमुख समाचार"
              value={editionTitle}
              onChange={(e) => setEditionTitle(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              पत्रकार / रिपोर्टर का नाम (वैकल्पिक)
            </label>
            <input
              type="text"
              placeholder={targetSec?.journalistName || 'संवाददाता का नाम'}
              value={editionJournalist}
              onChange={(e) => setEditionJournalist(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              ऑनलाइन लिंक / PDF URL (वैकल्पिक)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={editionExternalUrl}
              onChange={(e) => setEditionExternalUrl(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            सभी कटिंग का लिखित विवरण / सारांश (पोस्ट में भी दिखाई देगा)
          </label>
          <textarea
            rows={3}
            placeholder="अखबार की कटिंग का लिखित विवरण..."
            value={editionDesc}
            onChange={(e) => setEditionDesc(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white"
          />
        </div>

        {/* Auto-Post to Community Feed Checkbox + Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <label className="flex items-center gap-2.5 cursor-pointer bg-blue-50 px-3.5 py-2 rounded-xl border border-blue-200">
            <input
              type="checkbox"
              checked={autoPostToFeed}
              onChange={(e) => setAutoPostToFeed(e.target.checked)}
              className="w-4 h-4 accent-[#1e3a8a] rounded cursor-pointer"
            />
            <span className="text-xs font-black text-[#1e3a8a]">
              📢 सेव करते ही सभी लिखित हेडिंग्स और कटिंग इमेज को मुख्य फीड (Post) में भी ऑटो-पोस्ट करें
            </span>
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCloseForm}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={savingEdition || extractingHeadings}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {savingEdition
                  ? 'सेव व पोस्ट हो रहा...'
                  : autoPostToFeed
                    ? 'फोल्डर में सेव करें व पोस्ट करें'
                    : 'डेट फोल्डर में सेव करें'}
              </span>
            </button>
          </div>
        </div>
      </form>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#1e3a8a] to-indigo-950 text-white p-5 sm:p-7 shadow-lg border border-blue-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold">
              <Newspaper className="w-3.5 h-3.5" />
              <span>{headerBadge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {headerTitle}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasAdminControls && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="dark"
              />
            )}
            <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 text-center">
              <span className="block text-[10px] text-blue-200 font-semibold">
                कुल अखबार सेक्शन (लाइनें)
              </span>
              <span className="text-lg font-black text-amber-300">
                {sortedNewspapers.length} अखबार
              </span>
            </div>
          </div>
        </div>

        {hasAdminControls && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            initialBadgeText={headerBadge}
            hasBadge={true}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}

        {/* Admin Quick Toolbar: स्मार्ट कटिंग स्कैनर + अखबार सेक्शन व फोल्डर नाम नियंत्रण */}
        {hasAdminControls && (
          <div className="mt-5 pt-4 border-t border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-950/40 p-3.5 rounded-2xl border border-amber-400/30">
            <div className="space-y-0.5">
              <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                एडमिन स्मार्ट अखबार कटिंग फीचर: इमेज से लिखित हेडिंग, डेट फोल्डर, ऑटो-पोस्ट व नाम एडिट
              </span>
              <p className="text-[11px] text-slate-300">
                अखबार की कटिंग इमेज डालें — सभी कटिंग की हेडिंग लिखित में आ जाएगी, दिनांक के हिसाब से फोल्डर बनेगा और फीड में पोस्ट भी हो जाएगा। आप सेक्शन व फोल्डर के नाम भी एडिट कर सकते हैं।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(isAdmin || canAdd || canEdit) && sortedNewspapers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const defaultNpId =
                      selectedNewspaperIdForScanner || sortedNewspapers[0]?.id || '';
                    setSelectedNewspaperIdForScanner(defaultNpId);
                    openAddCuttingForSection(defaultNpId);
                    setShowSmartScannerModal((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-black text-xs shadow-sm transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>📸 कटिंग इमेज डालें (लिखित हेडिंग + डेट फोल्डर + पोस्ट)</span>
                </button>
              )}

              {(isAdmin || canAdd) && (
                <>
                  <button
                    type="button"
                    disabled={submittingSection}
                    onClick={handleQuickAddRow}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+1 अखबार सेक्शन बढ़ाएं</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAddSectionForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-black text-xs shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>नया अखबार सेक्शन जोड़ें</span>
                  </button>
                </>
              )}

              {(isAdmin || canDelete) && sortedNewspapers.length > 0 && (
                <button
                  type="button"
                  onClick={handleQuickRemoveLastRow}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                  title="अंतिम अखबार लाइन घटाएं"
                >
                  <MinusCircle className="w-4 h-4" />
                  <span>-1 घटाएं</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Status Confirmation Banner */}
      {statusBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs sm:text-sm font-black flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-800 hover:text-emerald-950 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* GLOBAL NEWSPAPER HEADING & KEYWORD SEARCH BAR (सभी फोल्डरों में से खबर बाहर निकालें) */}
      <div className="bg-white rounded-2xl border-2 border-blue-600 p-4 sm:p-5 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                🔍 बड़नगर अखबार में खबर / हेडिंग खोजें (Search News Across All Folders)
              </h2>
              <p className="text-[11px] text-slate-600 font-medium">
                यहाँ कोई भी शब्द (Keyword), हेडिंग, तारीख या अखबार का नाम लिखें — चाहे कितने भी फोल्डर हों, संबंधित खबर तुरंत फोल्डर से बाहर निकल कर नीचे दिख जाएगी।
              </p>
            </div>
          </div>
          {newspaperSearchQuery.trim() && (
            <button
              type="button"
              onClick={() => setNewspaperSearchQuery('')}
              className="self-start sm:self-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>खोज साफ करें</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-blue-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={newspaperSearchQuery}
            onChange={(e) => setNewspaperSearchQuery(e.target.value)}
            placeholder="खबर की हेडिंग, कीवर्ड, गाँव/शहर का नाम या तारीख लिखकर खोजें (उदा. बड़नगर, मंडी, मंदिर, सड़क, विकास)..."
            className="w-full pl-10 pr-10 py-3 rounded-xl border-2 border-blue-200 bg-blue-50/30 focus:bg-white focus:border-blue-600 focus:outline-none text-xs sm:text-sm font-bold text-slate-900"
          />
          {newspaperSearchQuery && (
            <button
              type="button"
              onClick={() => setNewspaperSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search Results Pulled Out of All Folders */}
        {newspaperSearchQuery.trim() !== '' && (() => {
          const q = newspaperSearchQuery.trim().toLowerCase();
          const matchedItems: {
            section: BarnagarNewspaperSection;
            edition: BarnagarNewspaperEdition;
            folderDisplayName: string;
            matchedHeadings: string[];
          }[] = [];

          sortedNewspapers.forEach((sec) => {
            const eds = Array.isArray(sec.editions) ? sec.editions : [];
            eds.forEach((ed) => {
              const dKey = ed.date || '';
              const folderLabel = getFolderDisplayName(sec, dKey, [ed]);
              const hindiD = formatHindiDateFolder(dKey);
              const edHeadings = Array.isArray(ed.extractedHeadings)
                ? ed.extractedHeadings
                : [];
              const matchingH = edHeadings.filter((h) =>
                h.toLowerCase().includes(q)
              );
              const inTitle = (ed.title || '').toLowerCase().includes(q);
              const inDesc = (ed.description || '').toLowerCase().includes(q);
              const inSecName = (sec.name || '').toLowerCase().includes(q);
              const inFolder =
                folderLabel.toLowerCase().includes(q) ||
                dKey.toLowerCase().includes(q) ||
                hindiD.toLowerCase().includes(q);
              const inJournalist =
                (ed.journalistName || '').toLowerCase().includes(q) ||
                (sec.journalistName || '').toLowerCase().includes(q);

              if (
                matchingH.length > 0 ||
                inTitle ||
                inDesc ||
                inSecName ||
                inFolder ||
                inJournalist
              ) {
                matchedItems.push({
                  section: sec,
                  edition: ed,
                  folderDisplayName: folderLabel,
                  matchedHeadings:
                    matchingH.length > 0
                      ? matchingH
                      : edHeadings.length > 0
                        ? edHeadings
                        : [ed.title],
                });
              }
            });
          });

          return (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-blue-50/60 border-2 border-amber-400 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                <span className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>
                    📂 सभी फोल्डरों से बाहर निकाली गई खबरें ("{newspaperSearchQuery.trim()}") — कुल {matchedItems.length} परिणाम मिले
                  </span>
                </span>
              </div>

              {matchedItems.length === 0 ? (
                <div className="py-6 text-center text-xs sm:text-sm font-bold text-slate-600">
                  "{newspaperSearchQuery}" कीवर्ड से जुड़ी कोई अखबार हेडिंग या खबर नहीं मिली। कृपया दूसरा शब्द लिखकर देखें।
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {matchedItems.map(({ section, edition, folderDisplayName, matchedHeadings }) => {
                    const edImages =
                      Array.isArray(edition.images) && edition.images.length > 0
                        ? edition.images
                        : edition.imageUrl
                          ? [edition.imageUrl]
                          : [];
                    const cleanSecName = cleanNewspaperSectionTitle(section.name);
                    const cleanMatchedHeadings = matchedHeadings
                      .map((h) => cleanNewspaperHeadingText(h, section.name))
                      .filter(Boolean);
                    const cleanEdTitle =
                      cleanNewspaperHeadingText(edition.title, section.name) ||
                      cleanMatchedHeadings[0] ||
                      '';
                    return (
                      <div
                        key={`${section.id}-${edition.id}`}
                        className="bg-white rounded-xl border-2 border-blue-200 p-3.5 shadow-xs flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          {/* Clean Newspaper Name Only (without 'हम बड़नगर वाले' or Date headings) */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5 bg-blue-950 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-black">
                            <span className="text-amber-300">📰 {cleanSecName}</span>
                          </div>

                          <div className="flex items-start gap-3">
                            {edImages.length > 0 && sanitizeImageSrc(edImages[0]) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewEdition({
                                    newspaperName: cleanSecName,
                                    journalistName:
                                      edition.journalistName || section.journalistName,
                                    edition,
                                    activeImageIdx: 0,
                                  })
                                }
                                className="w-24 h-24 rounded-lg overflow-hidden border border-slate-300 shrink-0 relative group cursor-pointer bg-white"
                              >
                                <img
                                  src={sanitizeImageSrc(edImages[0])}
                                  alt={cleanEdTitle || cleanSecName}
                                  className="w-full h-full object-contain"
                                />
                                <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                                  <Eye className="w-4 h-4" />
                                </span>
                              </button>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              {cleanMatchedHeadings.length > 0 ? (
                                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 space-y-1">
                                  {cleanMatchedHeadings.map((h, i) => (
                                    <p
                                      key={i}
                                      className="text-xs sm:text-sm font-black text-slate-900 leading-snug"
                                    >
                                      • {h}
                                    </p>
                                  ))}
                                </div>
                              ) : cleanEdTitle ? (
                                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                                  {cleanEdTitle}
                                </h4>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                          {edImages.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewEdition({
                                  newspaperName: cleanSecName,
                                  journalistName:
                                    edition.journalistName || section.journalistName,
                                  edition,
                                  activeImageIdx: 0,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>पूरी कटिंग देखें</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setCopiedShareText(false);
                              setSharePromptData({
                                kind: 'CUTTING',
                                newspaperId: section.id,
                                newspaperName: cleanSecName,
                                journalistName:
                                  edition.journalistName || section.journalistName,
                                dateKey: edition.date,
                                folderLabel: folderDisplayName,
                                title: cleanEdTitle,
                                headings: cleanMatchedHeadings,
                                description: edition.description,
                                images: edImages,
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>शेयर करें</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* TOP ADMIN SMART CUTTING SCANNER & AUTO-POST PANEL */}
      {hasAdminControls && showSmartScannerModal && sortedNewspapers.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-amber-400 shadow-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 p-3 rounded-xl border border-amber-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-amber-950">
                किस अखबार सेक्शन में कटिंग व डेट फोल्डर बनाना है चुनें:
              </span>
              <select
                value={selectedNewspaperIdForScanner || sortedNewspapers[0]?.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedNewspaperIdForScanner(nextId);
                  setAddingEditionForId(nextId);
                  const sec = sortedNewspapers.find((s) => s.id === nextId);
                  if (sec) {
                    setEditionJournalist(sec.journalistName || '');
                    setEditionFolderName(
                      normalizeNewspaperFolderLabel(
                        sec.dateFolderNames?.[editionDate] ||
                          `${formatHindiDateFolder(editionDate)} — अखबार`
                      )
                    );
                  }
                }}
                className="text-xs font-black p-2 rounded-xl border-2 border-amber-400 bg-white text-slate-900"
              >
                {sortedNewspapers.map((np) => (
                  <option key={np.id} value={np.id}>
                    {np.name} {np.journalistName ? `(${np.journalistName})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {renderCuttingScannerForm(
            selectedNewspaperIdForScanner || sortedNewspapers[0].id,
            () => {
              setShowSmartScannerModal(false);
              setAddingEditionForId(null);
            }
          )}
        </div>
      )}

      {/* Custom Add New Newspaper Section Form (Admin) */}
      {hasAdminControls && showAddSectionForm && (
        <form
          onSubmit={handleCreateSectionSubmit}
          className="bg-white rounded-2xl p-5 border-2 border-blue-600 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-blue-700" />
              नया बड़नगर अखबार एवं पत्रकार (लंबी लाइन वाला सेक्शन) जोड़ें
            </h3>
            <button
              type="button"
              onClick={() => setShowAddSectionForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                अखबार का नाम *
              </label>
              <input
                type="text"
                required
                placeholder="उदा. दैनिक भास्कर — बड़नगर"
                value={newSecName}
                onChange={(e) => setNewSecName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                अखबार के पत्रकार / संवाददाता का नाम
              </label>
              <input
                type="text"
                placeholder="उदा. श्री राजेश शर्मा (ब्यूरो प्रमुख)"
                value={newSecJournalist}
                onChange={(e) => setNewSecJournalist(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-blue-300 bg-blue-50/40 focus:outline-none focus:border-blue-600 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                पत्रकार यूज़र ID (प्रमोट हेतु Username)
              </label>
              <input
                type="text"
                placeholder="उदा. @rajesh_patrakar"
                value={newSecJournalistUsername}
                onChange={(e) => setNewSecJournalistUsername(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-emerald-400 bg-emerald-50/40 focus:outline-none focus:border-emerald-600 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                पत्रकार मोबाइल (लॉगिन नंबर)
              </label>
              <input
                type="text"
                placeholder="उदा. 98260XXXXX"
                value={newSecJournalistMobile}
                onChange={(e) => setNewSecJournalistMobile(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-emerald-400 bg-emerald-50/40 focus:outline-none focus:border-emerald-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ब्यूरो संपर्क / कार्यालय फोन
              </label>
              <input
                type="text"
                placeholder="उदा. 07367-22XXXX"
                value={newSecContact}
                onChange={(e) => setNewSecContact(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                उप-शीर्षक / विवरण (Tagline)
              </label>
              <input
                type="text"
                placeholder="उदा. बड़नगर तहसील की दैनिक खबरें"
                value={newSecTagline}
                onChange={(e) => setNewSecTagline(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ई-पेपर लिंक (वैकल्पिक URL)
              </label>
              <input
                type="url"
                placeholder="https://epaper..."
                value={newSecEpaper}
                onChange={(e) => setNewSecEpaper(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">पट्टी का रंग:</span>
              {[
                { id: 'blue', label: 'नीला' },
                { id: 'crimson', label: 'लाल' },
                { id: 'emerald', label: 'हरा' },
                { id: 'amber', label: 'केसरिया' },
                { id: 'purple', label: 'बैंगनी' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setNewSecColor(c.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    newSecColor === c.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddSectionForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                disabled={submittingSection}
                className="px-5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-xs cursor-pointer"
              >
                {submittingSection ? 'जुड़ रहा है...' : 'अखबार सेक्शन जोड़ें'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Long Horizontal Strip Sections (लंबी लाइन वाले सेक्शन) for Each Newspaper */}
      {sortedNewspapers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Newspaper className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            अभी कोई अखबार सेक्शन उपलब्ध नहीं है।
          </p>
          {hasAdminControls && (
            <button
              type="button"
              onClick={handleQuickAddRow}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>पहली अखबार लाइन जोड़ें</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {sortedNewspapers.map((section, idx) => {
            const theme =
              ACCENT_THEMES[section.accentColor || 'blue'] || ACCENT_THEMES.blue;
            const isEditingThis = editingSectionId === section.id;
            const isAddingEditionThis =
              addingEditionForId === section.id && !showSmartScannerModal;
            const editions = Array.isArray(section.editions)
              ? section.editions
              : [];

            // Group editions by Date Folder (डेट के हिसाब से फोल्डर)
            const groupedByDate = new Map<string, BarnagarNewspaperEdition[]>();
            editions.forEach((ed) => {
              const dKey = ed.date || 'अन्य दिनांक';
              const list = groupedByDate.get(dKey) || [];
              list.push(ed);
              groupedByDate.set(dKey, list);
            });
            // Also include any custom folder dates from section.dateFolderNames
            if (section.dateFolderNames) {
              Object.keys(section.dateFolderNames).forEach((dKey) => {
                if (!groupedByDate.has(dKey)) {
                  groupedByDate.set(dKey, []);
                }
              });
            }
            const sortedDateKeys = Array.from(groupedByDate.keys()).sort((a, b) =>
              b.localeCompare(a)
            );

            const currentUsernameClean = (currentUser?.username || '')
              .replace(/^@+/, '')
              .trim()
              .toLowerCase();
            const currentMobileClean = (currentUser?.mobile || '')
              .replace(/\D/g, '')
              .trim();
            const secUsernameClean = (section.journalistUsername || '')
              .replace(/^@+/, '')
              .trim()
              .toLowerCase();
            const secMobileClean = (section.journalistMobile || '')
              .replace(/\D/g, '')
              .trim();

            const isAssignedJournalist = Boolean(
              currentUser &&
                ((secUsernameClean &&
                  currentUsernameClean &&
                  secUsernameClean === currentUsernameClean) ||
                  (secMobileClean &&
                    currentMobileClean &&
                    secMobileClean === currentMobileClean) ||
                  (section.assignedJournalistId &&
                    currentUser.id === section.assignedJournalistId))
            );
            const canManageThisNewspaper = Boolean(
              hasAdminControls || isAssignedJournalist
            );

            return (
              <div
                key={section.id}
                className={`w-full rounded-2xl bg-white border-2 ${theme.border} shadow-xs overflow-hidden transition-all`}
              >
                {/* Full-Width Long Line Header Bar (लंबी लाइन पट्टी) */}
                <div
                  className={`${theme.headerBg} text-white px-4 py-3.5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
                >
                  {isEditingThis ? (
                    <div className="flex-1 bg-white/95 text-slate-900 p-3.5 rounded-xl space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            अखबार सेक्शन का नाम एडिट करें *
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="अखबार का नाम"
                            className="w-full text-xs font-black p-2 rounded-lg border border-blue-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-blue-800 mb-0.5">
                            ✍️ अखबार के पत्रकार का नाम लिखें
                          </label>
                          <input
                            type="text"
                            value={editJournalist}
                            onChange={(e) => setEditJournalist(e.target.value)}
                            placeholder="पत्रकार / संवाददाता का नाम लिखें"
                            className="w-full text-xs font-bold p-2 rounded-lg border-2 border-amber-400 bg-amber-50/40 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-emerald-800 mb-0.5">
                            ⭐ पत्रकार यूज़र ID (Username प्रमोट करें)
                          </label>
                          <input
                            type="text"
                            value={editJournalistUsername}
                            onChange={(e) => setEditJournalistUsername(e.target.value)}
                            placeholder="@rajesh_patrakar"
                            className="w-full text-xs font-bold p-2 rounded-lg border border-emerald-400 bg-emerald-50/40 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-emerald-800 mb-0.5">
                            📱 पत्रकार लॉगिन मोबाइल नंबर
                          </label>
                          <input
                            type="text"
                            value={editJournalistMobile}
                            onChange={(e) => setEditJournalistMobile(e.target.value)}
                            placeholder="98260XXXXX"
                            className="w-full text-xs font-mono p-2 rounded-lg border border-emerald-400 bg-emerald-50/40 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            ब्यूरो संपर्क / कार्यालय फोन
                          </label>
                          <input
                            type="text"
                            value={editContact}
                            onChange={(e) => setEditContact(e.target.value)}
                            placeholder="मोबाइल नंबर / कार्यालय"
                            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            उप-शीर्षक / विवरण
                          </label>
                          <input
                            type="text"
                            value={editTagline}
                            onChange={(e) => setEditTagline(e.target.value)}
                            placeholder="विवरण"
                            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                            ई-पेपर लिंक (URL)
                          </label>
                          <input
                            type="text"
                            value={editEpaper}
                            onChange={(e) => setEditEpaper(e.target.value)}
                            placeholder="https://..."
                            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-600">
                            रंग:
                          </span>
                          {[
                            { id: 'blue', label: 'नीला' },
                            { id: 'crimson', label: 'लाल' },
                            { id: 'emerald', label: 'हरा' },
                            { id: 'amber', label: 'केसरिया' },
                            { id: 'purple', label: 'बैंगनी' },
                          ].map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setEditColor(c.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                editColor === c.id
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-100 text-slate-700 border-slate-300'
                              }`}
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSectionId(null)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>रद्द</span>
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveSectionEdit(section.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{savingEdit ? 'सेव हो रहा...' : 'सेक्शन नाम व विवरण सेव करें'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Left side of the Long Horizontal Row */}
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center font-black text-sm shrink-0">
                          #{idx + 1}
                        </div>
                        <div className="min-w-0 space-y-1">
                          {quickRenameSectionId === section.id ? (
                            <div className="flex flex-wrap items-center gap-1.5 bg-white/95 p-1.5 rounded-xl">
                              <input
                                type="text"
                                value={quickRenameSectionValue}
                                onChange={(e) => setQuickRenameSectionValue(e.target.value)}
                                placeholder="अखबार सेक्शन का नया नाम..."
                                className="text-xs font-black text-slate-900 px-2.5 py-1 rounded-lg border border-blue-400 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveQuickSectionRename(section)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>सेव</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setQuickRenameSectionId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                              >
                                रद्द
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                                {cleanNewspaperSectionTitle(section.name)}
                              </h2>
                              {(isAdmin || canEdit) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuickRenameSectionId(section.id);
                                    setQuickRenameSectionValue(
                                      cleanNewspaperSectionTitle(section.name)
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-amber-200 text-[10px] font-bold cursor-pointer"
                                  title="अखबार सेक्शन का नाम एडिट करें"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>सेक्शन नाम बदलें</span>
                                </button>
                              )}
                              {isAssignedJournalist && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black shadow-2xs">
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>आपका प्रमोटेड अखबार</span>
                                </span>
                              )}
                            </div>
                          )}

                          {/* Journalist / Reporter Name & Promoted ID Strip inside the Long Row */}
                          <div className="flex flex-wrap items-center gap-2">
                            {section.journalistName ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold">
                                <UserCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                <span>पत्रकार / संवाददाता: {section.journalistName}</span>
                              </span>
                            ) : (
                              hasAdminControls && (
                                <button
                                  type="button"
                                  onClick={() => startEditingSection(section)}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-dashed border-amber-300/60 text-amber-200 text-[11px] font-bold cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>+ पत्रकार का नाम व प्रमोट ID लिखें</span>
                                </button>
                              )
                            )}

                            {(section.journalistUsername || section.journalistMobile) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[11px] font-bold">
                                <ShieldCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                                <span>
                                  पत्रकार ID:{' '}
                                  {section.journalistUsername
                                    ? `@${section.journalistUsername.replace(/^@+/, '')}`
                                    : section.journalistMobile}
                                </span>
                              </span>
                            )}

                            {section.tagline && (
                              <span className="text-xs text-blue-100/90 line-clamp-1">
                                • {section.tagline}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right side Actions on the Long Horizontal Row */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {section.bureauContact && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 border border-white/20 text-[11px] font-semibold text-blue-100">
                            <Phone className="w-3 h-3 text-amber-300" />
                            <span>{section.bureauContact}</span>
                          </span>
                        )}

                        {section.epaperUrl && sanitizeUrl(section.epaperUrl, '') && (
                          <a
                            href={sanitizeUrl(section.epaperUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-2xs transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>ई-पेपर खोलें</span>
                          </a>
                        )}

                        {canManageThisNewspaper && (
                          <div className="flex flex-wrap items-center gap-1.5 pl-1 border-l border-white/20">
                            {(isAdmin || canAdd || canEdit || isAssignedJournalist) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSmartScannerModal(false);
                                  if (isAddingEditionThis) {
                                    setAddingEditionForId(null);
                                  } else {
                                    openAddCuttingForSection(section.id);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black transition cursor-pointer shadow-2xs"
                                title="इस अखबार में कटिंग इमेज डालें — ऑटो लिखित हेडिंग, डेट फोल्डर व पोस्ट"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>
                                  {isAssignedJournalist && !hasAdminControls
                                    ? 'अपना अखबार / कटिंग डालें'
                                    : '📸 कटिंग डालें (हेडिंग + फोल्डर + पोस्ट)'}
                                </span>
                              </button>
                            )}

                            {(isAdmin || canEdit) && (
                              <button
                                type="button"
                                onClick={() => startEditingSection(section)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold transition cursor-pointer"
                                title="अखबार सेक्शन का नाम, पत्रकार का नाम व यूज़र ID एडिट करें"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>सेक्शन / पत्रकार एडिट</span>
                              </button>
                            )}

                            {(isAdmin || canEdit) && (
                              <div className="inline-flex items-center rounded-xl bg-black/25 p-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveRow(idx, 'UP')}
                                  className="p-1 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                                  title="ऊपर ले जाएं"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === sortedNewspapers.length - 1}
                                  onClick={() => handleMoveRow(idx, 'DOWN')}
                                  className="p-1 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                                  title="नीचे ले जाएं"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {(isAdmin || canDelete) && (
                              <button
                                type="button"
                                onClick={() => onDeleteNewspaperSection(section.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition cursor-pointer"
                                title="यह अखबार सेक्शन हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>हटाएं</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Inline Cutting Scanner & Folder Uploader Form inside this Newspaper Section */}
                {canManageThisNewspaper && isAddingEditionThis && (
                  <div className="p-3 sm:p-4 bg-slate-100 border-b border-slate-200">
                    {renderCuttingScannerForm(section.id, () =>
                      setAddingEditionForId(null)
                    )}
                  </div>
                )}

                {/* DATE-WISE FOLDERS BODY (अखबार वाले सेक्शन में डेट के हिसाब से फोल्डर) */}
                <div className={`${theme.stripBg} px-4 py-3.5 sm:px-6 space-y-3`}>
                  {sortedDateKeys.length === 0 ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1 text-xs text-slate-600">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>
                          <strong>{section.name}</strong>
                          {section.journalistName
                            ? ` (पत्रकार: ${section.journalistName})`
                            : ''}{' '}
                          — बड़नगर संस्करण के डेट-वाइज फोल्डर, लिखित हेडिंग्स व कटिंग यहाँ प्रदर्शित होती हैं।
                        </span>
                      </div>
                      {canManageThisNewspaper && (
                        <button
                          type="button"
                          onClick={() => openAddCuttingForSection(section.id)}
                          className="text-xs font-black text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>पहली अखबार कटिंग व डेट फोल्डर बनाएं</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Compact Folder Buttons (only shown when switching folders, without extra 'दिनांक चुनें' heading) */}
                      {sortedDateKeys.length > 1 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {sortedDateKeys.map((dateKey, dateIdx) => {
                            const editionsInDate = groupedByDate.get(dateKey) || [];
                            const folderCompositeKey = `${section.id}__${dateKey}`;
                            const isOpen =
                              openFolders[folderCompositeKey] !== undefined
                                ? Boolean(openFolders[folderCompositeKey])
                                : dateIdx === 0;
                            const folderDisplayName = getFolderDisplayName(
                              section,
                              dateKey,
                              editionsInDate
                            );
                            return (
                              <button
                                key={dateKey}
                                type="button"
                                onClick={() =>
                                  setOpenFolders((prev) => ({
                                    ...prev,
                                    [folderCompositeKey]: !isOpen,
                                  }))
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer shadow-2xs ${
                                  isOpen
                                    ? 'bg-[#1e3a8a] text-white border-blue-900 ring-2 ring-amber-400'
                                    : 'bg-white hover:bg-amber-50 text-slate-900 border-slate-300'
                                }`}
                              >
                                {isOpen ? (
                                  <FolderOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                ) : (
                                  <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                )}
                                <span>{folderDisplayName}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Newspaper Cuttings & Main Headings List (NO 'हम बड़नगर वाले' or Date Folder Header Bar) */}
                      {sortedDateKeys.map((dateKey, dateIdx) => {
                        const editionsInDate = groupedByDate.get(dateKey) || [];
                        const folderCompositeKey = `${section.id}__${dateKey}`;
                        const isOpen =
                          openFolders[folderCompositeKey] !== undefined
                            ? Boolean(openFolders[folderCompositeKey])
                            : dateIdx === 0;
                        if (!isOpen) return null;

                        const folderDisplayName = getFolderDisplayName(
                          section,
                          dateKey,
                          editionsInDate
                        );
                        const cleanSecName = cleanNewspaperSectionTitle(section.name);

                        return (
                          <div
                            key={dateKey}
                            id={`newspaper-folder-${section.id}-${dateKey}`}
                            className="bg-white rounded-2xl border-2 border-blue-200 shadow-sm overflow-hidden animate-fadeIn"
                          >
                            {/* Newspaper Cutting & Written Heading Only */}
                            <div className="p-3.5 sm:p-5 space-y-4 bg-white">
                              <div className="grid grid-cols-1 gap-4">
                                {editionsInDate.map((ed) => {
                                  const edImages = (
                                    Array.isArray(ed.images) && ed.images.length > 0
                                      ? ed.images
                                      : ed.imageUrl
                                        ? [ed.imageUrl]
                                        : []
                                  ).filter((im) => Boolean(sanitizeImageSrc(im)));

                                  const rawHeadings =
                                    Array.isArray(ed.extractedHeadings) &&
                                    ed.extractedHeadings.length > 0
                                      ? ed.extractedHeadings
                                      : ed.title
                                        ? [ed.title]
                                        : [];
                                  const cleanHeadings = rawHeadings
                                    .map((h) => cleanNewspaperHeadingText(h, section.name))
                                    .filter(Boolean);
                                  const cleanTitle =
                                    cleanNewspaperHeadingText(ed.title, section.name) ||
                                    cleanHeadings[0] ||
                                    '';
                                  const displayHeadings =
                                    cleanHeadings.length > 0
                                      ? cleanHeadings
                                      : cleanTitle
                                        ? [cleanTitle]
                                        : [];

                                  return (
                                    <div
                                      key={ed.id}
                                      className="bg-slate-50/70 rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-3"
                                    >
                                      {/* Main Written Heading(s) from the Newspaper (Clickable to open in LightBox) */}
                                      {displayHeadings.length > 0 && (
                                        <div
                                          onClick={() =>
                                            openCuttingLightbox({
                                              newspaperName: cleanSecName,
                                              journalistName:
                                                ed.journalistName || section.journalistName,
                                              edition: ed,
                                              activeImageIdx: 0,
                                            })
                                          }
                                          className="bg-white hover:bg-emerald-50/40 p-3 sm:p-3.5 rounded-xl border border-emerald-200 space-y-1.5 cursor-pointer transition"
                                          title="क्लिक कर फुल-स्क्रीन में ज़ूम करके पढ़ें"
                                        >
                                          {displayHeadings.map((hItem, i) => (
                                            <h4
                                              key={i}
                                              className="text-sm sm:text-base font-black text-slate-900 leading-snug flex items-start gap-2"
                                            >
                                              <span className="text-emerald-700 shrink-0">•</span>
                                              <span>{hItem}</span>
                                            </h4>
                                          ))}
                                        </div>
                                      )}

                                      {/* Full Newspaper Cutting Image(s) Directly Visible (Click opens Full-Screen Zoom LightBox) */}
                                      {edImages.length > 0 ? (
                                        <div className="grid grid-cols-1 gap-3">
                                          {edImages.map((imgSrc, imgIdx) => (
                                            <div
                                              key={imgIdx}
                                              onClick={() =>
                                                openCuttingLightbox({
                                                  newspaperName: cleanSecName,
                                                  journalistName:
                                                    ed.journalistName || section.journalistName,
                                                  edition: ed,
                                                  activeImageIdx: imgIdx,
                                                })
                                              }
                                              className="w-full rounded-xl overflow-hidden border-2 border-slate-200 hover:border-blue-500 bg-white flex items-center justify-center cursor-zoom-in group relative shadow-2xs transition"
                                            >
                                              <img
                                                src={sanitizeImageSrc(imgSrc)}
                                                alt={cleanTitle || cleanSecName}
                                                className="w-full max-h-[600px] object-contain"
                                              />
                                              <span className="absolute bottom-2 right-2 px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-[11px] font-black flex items-center gap-1.5 opacity-95 group-hover:bg-blue-700 transition shadow-md">
                                                <ZoomIn className="w-3.5 h-3.5 text-amber-300" />
                                                <span>फुल-स्क्रीन में ज़ूम करके पढ़ें</span>
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        /* Newspaper Print Cutting Sheet when no raster image is attached (Click opens Full-Screen Reader) */
                                        <div
                                          onClick={() =>
                                            openCuttingLightbox({
                                              newspaperName: cleanSecName,
                                              journalistName:
                                                ed.journalistName || section.journalistName,
                                              edition: ed,
                                              activeImageIdx: 0,
                                            })
                                          }
                                          className="w-full rounded-xl border-2 border-stone-300 hover:border-blue-500 bg-[#fdfbf7] p-4 sm:p-6 shadow-inner space-y-3 cursor-zoom-in transition"
                                        >
                                          {cleanTitle && (
                                            <div className="border-b-2 border-stone-800 pb-2">
                                              <h3 className="text-base sm:text-xl font-black text-stone-900 leading-snug">
                                                {cleanTitle}
                                              </h3>
                                            </div>
                                          )}
                                          {ed.description && (
                                            <p className="text-xs sm:text-sm text-stone-800 leading-relaxed whitespace-pre-line font-medium">
                                              {ed.description
                                                .split('\n')
                                                .map((l) => cleanNewspaperHeadingText(l, section.name))
                                                .filter(Boolean)
                                                .join('\n')}
                                            </p>
                                          )}
                                        </div>
                                      )}

                                      {/* Action Bar */}
                                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openCuttingLightbox({
                                                newspaperName: cleanSecName,
                                                journalistName:
                                                  ed.journalistName || section.journalistName,
                                                edition: ed,
                                                activeImageIdx: 0,
                                              })
                                            }
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer shadow-2xs"
                                          >
                                            <Maximize2 className="w-3.5 h-3.5" />
                                            <span>फुल-स्क्रीन फोटो व्यूअर (ज़ूम करके पढ़ें)</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              setCopiedShareText(false);
                                              setSharePromptData({
                                                kind: 'CUTTING',
                                                newspaperId: section.id,
                                                newspaperName: section.name,
                                                journalistName:
                                                  ed.journalistName || section.journalistName,
                                                dateKey: ed.date,
                                                folderLabel: folderDisplayName,
                                                title: cleanTitle,
                                                headings: displayHeadings,
                                                description: ed.description,
                                                images: edImages,
                                              });
                                            }}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-black cursor-pointer"
                                          >
                                            <Share2 className="w-3.5 h-3.5" />
                                            <span>शेयर करें</span>
                                          </button>

                                          {ed.externalUrl &&
                                            sanitizeUrl(ed.externalUrl, '') && (
                                              <a
                                                href={sanitizeUrl(ed.externalUrl)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold"
                                              >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                <span>ई-पेपर लिंक</span>
                                              </a>
                                            )}
                                        </div>

                                        {(hasAdminControls || isAssignedJournalist) && (
                                          <div className="flex items-center gap-1">
                                            {(isAdmin ||
                                              canEdit ||
                                              isAssignedJournalist) && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setShowSmartScannerModal(false);
                                                  startEditingEdition(section.id, ed);
                                                }}
                                                className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                                                title="यह अखबार व हेडिंग एडिट करें"
                                              >
                                                <Edit3 className="w-4 h-4" />
                                              </button>
                                            )}
                                            {(isAdmin ||
                                              canDelete ||
                                              isAssignedJournalist) && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onDeleteEdition(section.id, ed.id)
                                                }
                                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                                title="यह अखबार हटाएं"
                                              >
                                                <Trash2 className="w-4 h-4" />
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL-SCREEN INTERACTIVE PHOTO VIEWER (LIGHTBOX) FOR NEWSPAPER CUTTING & HEADING */}
      {previewEdition && (() => {
        const modalImages = (
          Array.isArray(previewEdition.edition.images) &&
          previewEdition.edition.images.length > 0
            ? previewEdition.edition.images
            : previewEdition.edition.imageUrl
              ? [previewEdition.edition.imageUrl]
              : []
        ).filter((im) => Boolean(sanitizeImageSrc(im)));

        const currentIdx = previewEdition.activeImageIdx || 0;
        const activeImg = modalImages[currentIdx] || modalImages[0];
        const cleanSecTitle = cleanNewspaperSectionTitle(previewEdition.newspaperName);
        const cleanedModalHeadings = (
          Array.isArray(previewEdition.edition.extractedHeadings) &&
          previewEdition.edition.extractedHeadings.length > 0
            ? previewEdition.edition.extractedHeadings
            : previewEdition.edition.title
              ? [previewEdition.edition.title]
              : []
        )
          .map((h) => cleanNewspaperHeadingText(h, previewEdition.newspaperName))
          .filter(Boolean);
        const mainHeadingText =
          cleanNewspaperHeadingText(
            previewEdition.edition.title,
            previewEdition.newspaperName
          ) ||
          cleanedModalHeadings[0] ||
          '';

        return (
          <div
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col select-none"
            onClick={() => setPreviewEdition(null)}
          >
            {/* Top Bar: Newspaper Name, Main Heading & Interactive Zoom Toolbar */}
            <div
              className="px-3 sm:px-6 py-3 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black shrink-0">
                    📰 {cleanSecTitle}
                  </span>
                  {modalImages.length > 1 && (
                    <span className="text-[11px] font-bold text-slate-300">
                      पेज / कटिंग {currentIdx + 1} / {modalImages.length}
                    </span>
                  )}
                </div>
                {mainHeadingText && (
                  <h3 className="text-sm sm:text-lg font-black text-white mt-1 leading-snug line-clamp-2">
                    {mainHeadingText}
                  </h3>
                )}
              </div>

              {/* Zoom & Rotate Controls */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                  }
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer flex items-center gap-1 text-xs font-bold"
                  title="ज़ूम आउट (-)"
                >
                  <ZoomOut className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">छोटा</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => (z === 1 ? 2 : 1))}
                  className="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-black cursor-pointer min-w-[64px] text-center"
                  title="क्लिक कर 100% / 200% ज़ूम बदलें"
                >
                  {Math.round(lightboxZoom * 100)}%
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => Math.min(4, Number((z + 0.35).toFixed(2))))
                  }
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer flex items-center gap-1 text-xs font-bold"
                  title="ज़ूम इन (+)"
                >
                  <ZoomIn className="w-4 h-4 text-emerald-400" />
                  <span className="hidden sm:inline">बड़ा (Zoom+)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLightboxZoom(1);
                    setLightboxRotation(0);
                  }}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="रीसेट करें (100%)"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="hidden md:inline">रीसेट</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightboxRotation((r) => (r + 90) % 360)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                  title="घुमाएं (Rotate 90°)"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewEdition(null)}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer flex items-center gap-1 ml-1"
                  title="बंद करें"
                >
                  <X className="w-4 h-4" />
                  <span>बंद करें</span>
                </button>
              </div>
            </div>

            {/* Center Zoomable & Scrollable Cutting Viewport */}
            <div
              className="relative flex-1 w-full overflow-auto flex items-center justify-center p-2 sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              {activeImg ? (
                <div className="min-w-full min-h-full flex items-center justify-center">
                  <img
                    src={sanitizeImageSrc(activeImg)}
                    alt={mainHeadingText || cleanSecTitle}
                    onClick={() =>
                      setLightboxZoom((z) => (z < 1.8 ? 2 : z < 2.8 ? 3 : 1))
                    }
                    style={{
                      transform: `scale(${lightboxZoom}) rotate(${lightboxRotation}deg)`,
                      transformOrigin: 'center center',
                      transition: 'transform 0.18s ease-out',
                    }}
                    className={`max-w-full max-h-[76vh] object-contain rounded-lg shadow-2xl bg-white ${
                      lightboxZoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
                    }`}
                  />
                </div>
              ) : (
                <div
                  style={{
                    transform: `scale(${lightboxZoom})`,
                    transformOrigin: 'center center',
                    transition: 'transform 0.18s ease-out',
                  }}
                  className="max-w-2xl w-full rounded-2xl border-2 border-stone-300 bg-[#fdfbf7] p-6 sm:p-8 shadow-2xl space-y-4"
                >
                  {mainHeadingText && (
                    <h2 className="text-lg sm:text-2xl font-black text-stone-900 border-b-2 border-stone-800 pb-3 leading-snug">
                      {mainHeadingText}
                    </h2>
                  )}
                  {cleanedModalHeadings.length > 0 && (
                    <ul className="space-y-2">
                      {cleanedModalHeadings.map((h, i) => (
                        <li
                          key={i}
                          className="text-sm sm:text-base font-bold text-stone-900 leading-relaxed"
                        >
                          • {h}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Previous / Next Cutting Image Arrows */}
              {modalImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoom(1);
                      setPreviewEdition({
                        ...previewEdition,
                        activeImageIdx:
                          (currentIdx - 1 + modalImages.length) % modalImages.length,
                      });
                    }}
                    className="fixed left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/90 hover:bg-blue-700 text-white border border-white/25 flex items-center justify-center cursor-pointer shadow-xl"
                    title="पिछली कटिंग"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoom(1);
                      setPreviewEdition({
                        ...previewEdition,
                        activeImageIdx: (currentIdx + 1) % modalImages.length,
                      });
                    }}
                    className="fixed right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/90 hover:bg-blue-700 text-white border border-white/25 flex items-center justify-center cursor-pointer shadow-xl"
                    title="अगली कटिंग"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Bar: Clean Main Headings & Multiple Image Thumbnails */}
            <div
              className="px-4 sm:px-6 py-3 bg-slate-950/95 border-t border-slate-800 space-y-2.5 shrink-0 max-h-[28vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {cleanedModalHeadings.length > 0 && (
                <div className="bg-slate-900/90 border border-emerald-500/40 rounded-xl p-3 space-y-1">
                  {cleanedModalHeadings.map((h, i) => (
                    <p
                      key={i}
                      className="text-xs sm:text-base font-black text-emerald-200 leading-snug"
                    >
                      • {h}
                    </p>
                  ))}
                </div>
              )}

              {modalImages.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  {modalImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setLightboxZoom(1);
                        setPreviewEdition({
                          ...previewEdition,
                          activeImageIdx: idx,
                        });
                      }}
                      className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                        idx === currentIdx
                          ? 'border-amber-400 ring-2 ring-amber-400/50'
                          : 'border-slate-700 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={sanitizeImageSrc(imgUrl)}
                        alt={`Cutting ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* WHERE TO SHARE CHOOSER MODAL ("अखबार कटिंग / फोल्डर कहाँ शेयर करना है?") */}
      {sharePromptData && (() => {
        const { shareUrl, textWithoutUrl, fullText } = buildShareTextPayload(sharePromptData);
        const encodedText = encodeURIComponent(fullText);
        const encodedTextOnly = encodeURIComponent(textWithoutUrl);
        const encodedUrl = encodeURIComponent(shareUrl);
        const cleanShareHeadings = sharePromptData.headings
          .map((h) => cleanNewspaperHeadingText(h, sharePromptData.newspaperName))
          .filter(Boolean);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSharePromptData(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl border-2 border-emerald-500"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black">
                    <Share2 className="w-3 h-3" />
                    <span>अखबार कटिंग शेयर करें</span>
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    📤 यह खबर कहाँ शेयर करना है?
                  </h3>
                  <p className="text-xs text-slate-600 font-semibold">
                    📰 {cleanNewspaperSectionTitle(sharePromptData.newspaperName)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSharePromptData(null)}
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Preview of Headings being shared */}
              {cleanShareHeadings.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 max-h-36 overflow-y-auto">
                  {cleanShareHeadings.slice(0, 5).map((h, i) => (
                    <p key={i} className="text-[11px] font-semibold text-slate-700">
                      • {h}
                    </p>
                  ))}
                </div>
              )}

              {/* Share Destinations Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodedText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSharePromptData(null)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp पर शेयर करें</span>
                </a>

                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTextOnly}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSharePromptData(null)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-black shadow-xs transition"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>Facebook पर शेयर करें</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTextOnly}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSharePromptData(null)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-xs transition"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Telegram पर शेयर करें</span>
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodedText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSharePromptData(null)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black shadow-xs transition"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>X (Twitter) पर शेयर करें</span>
                </a>

                {onCreateSocialPost && (
                  <button
                    type="button"
                    onClick={async () => {
                      await publishNewspaperCuttingToFeed({
                        newspaperId: sharePromptData.newspaperId,
                        newspaperName: sharePromptData.newspaperName,
                        journalistName: sharePromptData.journalistName,
                        dateKey: sharePromptData.dateKey,
                        folderLabel: sharePromptData.folderLabel,
                        title: sharePromptData.title,
                        headings: sharePromptData.headings,
                        description: sharePromptData.description,
                        images: sharePromptData.images,
                      });
                      setSharePromptData(null);
                      showBannerMsg(
                        '✅ यह अखबार फोल्डर / कटिंग होम पेज (कम्युनिटी फीड) में सफलतापूर्वक पोस्ट हो गई है!'
                      );
                    }}
                    className="sm:col-span-2 flex items-center justify-center gap-2 p-3 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-indigo-700 hover:from-blue-950 hover:to-indigo-800 text-white text-xs font-black shadow-xs transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>📢 होम पेज (कम्युनिटी फीड) में पोस्ट करें</span>
                  </button>
                )}

                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.share({
                          title: sharePromptData.title,
                          text: textWithoutUrl,
                          url: shareUrl,
                        });
                        setSharePromptData(null);
                      } catch {
                        // user cancelled native share
                      }
                    }}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>अन्य मोबाइल ऐप पर शेयर</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(fullText);
                      setCopiedShareText(true);
                      showBannerMsg('✅ अखबार फोल्डर व हेडिंग्स कॉपी कर ली गई हैं!');
                    } catch {
                      setCopiedShareText(true);
                    }
                  }}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-black transition cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>
                    {copiedShareText ? '✓ कॉपी हो गया!' : 'खबर व लिंक कॉपी करें'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
