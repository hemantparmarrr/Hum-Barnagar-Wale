import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import { formatHindiDate, formatNewsDate } from '../utils/hindiDateFormatter';
import {
  Megaphone,
  Wheat,
  AlertCircle,
  Calendar,
  User,
  Plus,
  RefreshCw,
  Edit3,
  Trash2,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  ImagePlus,
  X,
  Share2,
  Copy,
  Check,
  Link2,
  MoreVertical,
  MapPin,
  Sparkles,
  Camera,
  Clock,
  ZoomIn,
  ZoomOut,
  Download,
  Maximize2,
  ArrowLeft,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Lock,
  Images,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  NewsArticle,
  MandiBhavItem,
  MandiDailySnapshot,
  DevDarshanEntry,
  DevDarshanPromoterAssignment,
  User as UserType,
} from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import { LiveMarketRatesSection } from './LiveMarketRatesSection';
import { MandiBhavDedicatedCard } from './MandiBhavDedicatedCard';
import { DevDarshanPromoterManagerModal } from './DevDarshanPromoterManagerModal';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

const getDarshanPhotos = (entry: DevDarshanEntry): string[] => {
  if (Array.isArray(entry.photoUrls) && entry.photoUrls.length > 0) {
    const clean = entry.photoUrls.filter((u) => typeof u === 'string' && u.trim().length > 0);
    if (clean.length > 0) return clean;
  }
  return entry.photoUrl ? [entry.photoUrl] : [];
};

const MAX_DARSHAN_PHOTOS = 8;

const compressDevDarshanPhoto = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const MAX_DIM = 1080;
          let width = img.width;
          let height = img.height;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(reader.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const webpData = canvas.toDataURL('image/webp', 0.82);
          if (webpData.startsWith('data:image/webp')) {
            resolve(webpData);
          } else {
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          }
        } catch {
          resolve(reader.result as string);
        }
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('फोटो पढ़ने में समस्या आई'));
    reader.readAsDataURL(file);
  });
};

interface NewsViewProps {
  news: NewsArticle[];
  mandiBhav: MandiBhavItem[];
  onAddNews: (article: Omit<NewsArticle, 'id' | 'publishedAt'>) => Promise<void>;
  onUpdateNews?: (id: string, article: Partial<NewsArticle>) => Promise<void>;
  onDeleteNews?: (id: string) => Promise<void>;
  isAdmin?: boolean;
  currentUser?: UserType | null;
  devDarshanItems?: DevDarshanEntry[];
  onAddDevDarshan?: (entry: {
    templeName: string;
    templeAddress: string;
    photoUrl: string;
    photoUrls?: string[];
    caption?: string;
    promoterAssignmentId?: string;
  }) => Promise<void>;
  onUpdateDevDarshan?: (
    id: string,
    entry: {
      templeName: string;
      templeAddress: string;
      photoUrl: string;
      photoUrls?: string[];
      caption?: string;
    }
  ) => Promise<void>;
  onDeleteDevDarshan?: (id: string) => Promise<void>;
  devDarshanPromoters?: DevDarshanPromoterAssignment[];
  onAssignDevDarshanPromoter?: (payload: {
    userId?: string;
    userName: string;
    userMobile?: string;
    username?: string;
    templeName: string;
    templeAddress: string;
    defaultCaption?: string;
  }) => Promise<void>;
  onUpdateDevDarshanPromoter?: (
    id: string,
    payload: Partial<DevDarshanPromoterAssignment>
  ) => Promise<void>;
  onDeleteDevDarshanPromoter?: (id: string) => Promise<void>;
  mandiNotice?: string;
  mandiHistoryByDate?: Record<string, MandiDailySnapshot>;
  onPublishDailyMandi?: (payload: {
    date: string;
    rates: MandiBhavItem[];
    notice?: string;
    updatedBy?: string;
    alsoPostToFeed?: boolean;
    alsoPublishNews?: boolean;
  }) => Promise<void>;
  onUpdateMandiNotice?: (notice: string) => Promise<void>;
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
  onAutoRefreshMandi?: () => Promise<void>;
  lastMandiSync?: string;
  onCreateSocialPost?: (postData: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
  }) => Promise<any>;
  onRequireAuth?: () => void;
  initialCategory?: string;
  onCategoryChange?: (category: string) => void;
  initialMandiDate?: string;
  selectedNewsId?: string;
  onSelectNews?: (id?: string) => void;
  selectedDevDarshanId?: string;
  onSelectDevDarshan?: (id?: string) => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

const NewsViewBase: React.FC<NewsViewProps> = ({
  news,
  mandiBhav,
  onAddNews,
  onUpdateNews,
  onDeleteNews,
  isAdmin = false,
  currentUser = null,
  devDarshanItems = [],
  onAddDevDarshan,
  onUpdateDevDarshan,
  onDeleteDevDarshan,
  devDarshanPromoters = [],
  onAssignDevDarshanPromoter,
  onUpdateDevDarshanPromoter,
  onDeleteDevDarshanPromoter,
  mandiNotice = '',
  mandiHistoryByDate = {},
  onPublishDailyMandi,
  onUpdateMandiNotice,
  onUpdateMandiRate,
  onAddMandiItem,
  onDeleteMandiItem,
  onAutoRefreshMandi,
  lastMandiSync,
  onCreateSocialPost,
  onRequireAuth,
  initialCategory,
  onCategoryChange,
  initialMandiDate,
  selectedNewsId,
  onSelectNews,
  selectedDevDarshanId,
  onSelectDevDarshan,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'ALL');
  const [showSubSectionHidePanel, setShowSubSectionHidePanel] = useState<boolean>(false);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    onCategoryChange?.(selectedCategory);
  }, [selectedCategory, onCategoryChange]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'नगर समाचार' | 'मंडी भाव' | 'प्रशासनिक सूचना' | 'धार्मिक एवं उत्सव'>('नगर समाचार');
  const [authorName, setAuthorName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedNewsId, setCopiedNewsId] = useState<string | null>(null);
  const [copiedDirectUrlNewsId, setCopiedDirectUrlNewsId] = useState<string | null>(null);
  const [openMenuNewsId, setOpenMenuNewsId] = useState<string | null>(null);
  const [lightboxNewsArticle, setLightboxNewsArticle] = useState<NewsArticle | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [uploadingNewsPhoto, setUploadingNewsPhoto] = useState<boolean>(false);

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

  const getNewsDirectUrl = (article: NewsArticle): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/news/${encodeURIComponent(article.id)}`;
  };

  const handleCopyNewsDirectLink = async (article: NewsArticle) => {
    const directUrl = getNewsDirectUrl(article);
    try {
      await navigator.clipboard.writeText(directUrl);
    } catch {
      const input = document.createElement('textarea');
      input.value = directUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedDirectUrlNewsId(article.id);
    setTimeout(() => setCopiedDirectUrlNewsId(null), 2500);
  };

  const handleShareNewsArticle = async (article: NewsArticle) => {
    const directUrl = getNewsDirectUrl(article);
    if (navigator.share) {
      try {
        await navigator.share({
          url: directUrl,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(directUrl);
    } catch {
      const input = document.createElement('textarea');
      input.value = directUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedNewsId(article.id);
    setTimeout(() => setCopiedNewsId(null), 2500);
  };

  // Mandi Admin & Auto-refresh states
  const [isRefreshingMandi, setIsRefreshingMandi] = useState(false);
  const [refreshSuccess, setRefreshSuccess] = useState(false);
  const [showEditNoticeModal, setShowEditNoticeModal] = useState(false);
  const [tempNotice, setTempNotice] = useState(mandiNotice || '');
  const [savingNotice, setSavingNotice] = useState(false);

  // Mandi Rate Edit Modal
  const [showRateModal, setShowRateModal] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState<MandiBhavItem | null>(null);
  const [rateForm, setRateForm] = useState({
    commodity: '',
    variety: '',
    minPrice: 0,
    modalPrice: 0,
    maxPrice: 0,
    unit: 'प्रति क्विंटल (₹/Qtl)',
    arrivals: 'सामान्य आवक',
    trend: 'STABLE' as 'UP' | 'DOWN' | 'STABLE',
  });
  const [savingRate, setSavingRate] = useState(false);

  // Mandi Bhav is exclusively displayed inside बड़नगर अपडेट (always visible)

  // बड़नगर देव दर्शन sub-section states
  const [showAddDarshanModal, setShowAddDarshanModal] = useState(false);
  const [editingDarshanEntry, setEditingDarshanEntry] = useState<DevDarshanEntry | null>(null);
  const [showPromoterManagerModal, setShowPromoterManagerModal] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [darshanTempleName, setDarshanTempleName] = useState('');
  const [darshanTempleAddress, setDarshanTempleAddress] = useState('');
  const [darshanPhotoUrls, setDarshanPhotoUrls] = useState<string[]>([]);
  const [darshanCaption, setDarshanCaption] = useState('');
  const [uploadingDarshanPhoto, setUploadingDarshanPhoto] = useState(false);
  const [submittingDarshan, setSubmittingDarshan] = useState(false);
  const [darshanFormError, setDarshanFormError] = useState<string | null>(null);
  const [lightboxDarshan, setLightboxDarshan] = useState<DevDarshanEntry | null>(null);
  const [lightboxPhotoIdx, setLightboxPhotoIdx] = useState<number>(0);
  const [focusedPhotoIdx, setFocusedPhotoIdx] = useState<number>(0);
  const [cardPhotoIndices, setCardPhotoIndices] = useState<Record<string, number>>({});
  const [copiedDarshanId, setCopiedDarshanId] = useState<string | null>(null);
  const [deletingDarshanId, setDeletingDarshanId] = useState<string | null>(null);

  const myDarshanAssignments = useMemo(() => {
    if (!currentUser) return [];
    const myId = String(currentUser.id || '').trim();
    const myMob = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    const myUname = String(currentUser.username || '').trim().toLowerCase().replace(/^@+/, '');
    return devDarshanPromoters.filter((p) => {
      if (!p || !p.isActive) return false;
      if (myId && p.userId && p.userId === myId) return true;
      if (myMob.length === 10 && p.userMobile && p.userMobile.replace(/\D/g, '').slice(-10) === myMob) {
        return true;
      }
      if (
        myUname &&
        p.username &&
        p.username.trim().toLowerCase().replace(/^@+/, '') === myUname
      ) {
        return true;
      }
      return false;
    });
  }, [devDarshanPromoters, currentUser]);

  const activePromoterAssignment = useMemo(() => {
    if (isAdmin || myDarshanAssignments.length === 0) return null;
    return (
      myDarshanAssignments.find((a) => a.id === selectedAssignmentId) ||
      myDarshanAssignments[0]
    );
  }, [isAdmin, myDarshanAssignments, selectedAssignmentId]);

  const canUploadDevDarshan = Boolean(
    onAddDevDarshan && (isAdmin || myDarshanAssignments.length > 0)
  );

  useEffect(() => {
    setFocusedPhotoIdx(0);
  }, [selectedDevDarshanId]);

  useEffect(() => {
    if (!lightboxNewsArticle && !lightboxDarshan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxNewsArticle(null);
        setLightboxDarshan(null);
        setLightboxZoom(1);
      } else if (lightboxDarshan && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const photos = getDarshanPhotos(lightboxDarshan);
        if (photos.length > 1) {
          e.preventDefault();
          setLightboxPhotoIdx((prev) =>
            e.key === 'ArrowRight'
              ? (prev + 1) % photos.length
              : (prev - 1 + photos.length) % photos.length
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxNewsArticle, lightboxDarshan]);

  const todayAutoHindiDate = useMemo(() => {
    return formatHindiDate(new Date());
  }, [showAddDarshanModal]);

  const orderedSubCategories = useMemo(() => {
    const subItems = [
      { id: 'news_dev_darshan', catId: 'बड़नगर देव दर्शन', label: '🛕 बड़नगर देव दर्शन' },
      { id: 'news_mandi', catId: 'मंडी भाव', label: '🌾 कृषि मंडी भाव' },
      { id: 'news_city', catId: 'नगर समाचार', label: 'नगर समाचार' },
      { id: 'news_admin', catId: 'प्रशासनिक सूचना', label: 'प्रशासनिक सूचनाएँ' },
      { id: 'news_festivals', catId: 'धार्मिक एवं उत्सव', label: 'मेले व उत्सव' },
      { id: 'news_live_market', catId: 'लाइव बाज़ार भाव', label: 'सोना-चांदी व शेयर बाज़ार (लाइव)' },
    ];
    return orderSubSectionItems(subItems, subSectionOrder);
  }, [subSectionOrder]);

  const categories = useMemo(
    () => [
      { id: 'ALL', label: 'सभी बड़नगर अपडेट', subId: null as string | null },
      ...orderedSubCategories.map((it) => ({
        id: it.catId,
        label: it.label,
        subId: it.id as string | null,
      })),
    ],
    [orderedSubCategories]
  );

  const newsCategoryToSubId: Record<string, string> = useMemo(
    () => ({
      'बड़नगर देव दर्शन': 'news_dev_darshan',
      'मंडी भाव': 'news_mandi',
      'नगर समाचार': 'news_city',
      'प्रशासनिक सूचना': 'news_admin',
      'धार्मिक एवं उत्सव': 'news_festivals',
      'लाइव बाज़ार भाव': 'news_live_market',
    }),
    []
  );

  const visibleCategories = useMemo(
    () => categories.filter((c) => !c.subId || !hiddenSubSections.includes(c.subId)),
    [categories, hiddenSubSections]
  );

  const hiddenNewsSubCount = useMemo(
    () => categories.filter((c) => c.subId && hiddenSubSections.includes(c.subId)).length,
    [categories, hiddenSubSections]
  );

  useEffect(() => {
    const activeSubId = newsCategoryToSubId[selectedCategory];
    if (activeSubId && hiddenSubSections.includes(activeSubId)) {
      setSelectedCategory('ALL');
    }
  }, [selectedCategory, hiddenSubSections, newsCategoryToSubId]);

  const filteredDevDarshan = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    return devDarshanItems.filter((item) => {
      if (!q) return true;
      return (
        item.templeName.toLowerCase().includes(q) ||
        item.templeAddress.toLowerCase().includes(q) ||
        (item.caption || '').toLowerCase().includes(q) ||
        (item.darshanDateLabel || '').toLowerCase().includes(q) ||
        (item.uploadedByName || '').toLowerCase().includes(q)
      );
    });
  }, [devDarshanItems, searchKeyword]);

  const canDeleteDarshanEntry = (entry: DevDarshanEntry): boolean => {
    if (isAdmin) return true;
    if (!currentUser) return false;
    const myId = String(currentUser.id || '').trim();
    const myMobile = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    const myUsername = String(currentUser.username || '').trim().toLowerCase().replace(/^@+/, '');
    if (entry.uploadedByUserId && myId && entry.uploadedByUserId === myId) return true;
    if (
      entry.uploadedByMobile &&
      myMobile.length === 10 &&
      entry.uploadedByMobile.replace(/\D/g, '').slice(-10) === myMobile
    ) {
      return true;
    }
    if (
      entry.uploadedByUsername &&
      myUsername &&
      entry.uploadedByUsername.trim().toLowerCase().replace(/^@+/, '') === myUsername
    ) {
      return true;
    }
    if (
      entry.promoterAssignmentId &&
      myDarshanAssignments.some((a) => a.id === entry.promoterAssignmentId)
    ) {
      return true;
    }
    return false;
  };

  const handleDarshanPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remainingSlots = MAX_DARSHAN_PHOTOS - darshanPhotoUrls.length;
    if (remainingSlots <= 0) {
      setDarshanFormError(`आप एक बार में अधिकतम ${MAX_DARSHAN_PHOTOS} फोटो अपलोड कर सकते हैं।`);
      e.target.value = '';
      return;
    }
    const filesToProcess = files.slice(0, remainingSlots);
    setUploadingDarshanPhoto(true);
    setDarshanFormError(null);
    try {
      const compressedList: string[] = [];
      for (const file of filesToProcess) {
        const compressed = await compressDevDarshanPhoto(file);
        if (compressed) compressedList.push(compressed);
      }
      if (compressedList.length > 0) {
        setDarshanPhotoUrls((prev) => [...prev, ...compressedList].slice(0, MAX_DARSHAN_PHOTOS));
      }
      if (files.length > remainingSlots) {
        setDarshanFormError(
          `अधिकतम ${MAX_DARSHAN_PHOTOS} फोटो ही जोड़ी जा सकती हैं — शुरुआती ${remainingSlots} फोटो जोड़ी गई हैं।`
        );
      }
    } catch {
      setDarshanFormError('भगवान की फोटो अपलोड करने में समस्या आई।');
    } finally {
      setUploadingDarshanPhoto(false);
      e.target.value = '';
    }
  };

  const applyPromoterAssignmentToForm = (assignment: DevDarshanPromoterAssignment) => {
    setSelectedAssignmentId(assignment.id);
    setDarshanTempleName(assignment.templeName || '');
    setDarshanTempleAddress(assignment.templeAddress || '');
    setDarshanCaption(assignment.defaultCaption || '');
  };

  const openAddDarshanModal = () => {
    setEditingDarshanEntry(null);
    setDarshanPhotoUrls([]);
    setDarshanFormError(null);
    if (!isAdmin && myDarshanAssignments.length > 0) {
      applyPromoterAssignmentToForm(myDarshanAssignments[0]);
    } else {
      setSelectedAssignmentId('');
      setDarshanTempleName('');
      setDarshanTempleAddress('');
      setDarshanCaption('');
    }
    setShowAddDarshanModal(true);
  };

  const openEditDarshanModal = (entry: DevDarshanEntry) => {
    setEditingDarshanEntry(entry);
    setDarshanTempleName(entry.templeName || '');
    setDarshanTempleAddress(entry.templeAddress || '');
    setDarshanCaption(entry.caption || '');
    setDarshanPhotoUrls(getDarshanPhotos(entry));
    setDarshanFormError(null);
    setShowAddDarshanModal(true);
  };

  const openDarshanLightbox = (entry: DevDarshanEntry, startIdx = 0) => {
    setLightboxDarshan(entry);
    setLightboxPhotoIdx(startIdx);
  };

  const handleSubmitDevDarshan = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = Boolean(editingDarshanEntry);
    if (!isEditing && !onAddDevDarshan) return;
    if (isEditing && !onUpdateDevDarshan) return;

    const isPromoterMode = !isEditing && !isAdmin && Boolean(activePromoterAssignment);
    const cleanTemple = isPromoterMode
      ? (activePromoterAssignment?.templeName || '').trim()
      : darshanTempleName.trim();
    const cleanAddress = isPromoterMode
      ? (activePromoterAssignment?.templeAddress || '').trim()
      : darshanTempleAddress.trim();

    if (darshanPhotoUrls.length === 0) {
      setDarshanFormError('कृपया कम से कम 1 भगवान के दर्शन की फोटो अपलोड करें।');
      return;
    }
    if (!cleanTemple) {
      setDarshanFormError('कृपया मंदिर का नाम दर्ज करें।');
      return;
    }
    if (!cleanAddress) {
      setDarshanFormError('कृपया मंदिर का पता दर्ज करें।');
      return;
    }

    setSubmittingDarshan(true);
    setDarshanFormError(null);
    try {
      if (isEditing && editingDarshanEntry && onUpdateDevDarshan) {
        await onUpdateDevDarshan(editingDarshanEntry.id, {
          templeName: cleanTemple,
          templeAddress: cleanAddress,
          photoUrl: darshanPhotoUrls[0],
          photoUrls: darshanPhotoUrls,
          caption: darshanCaption.trim() || undefined,
        });
      } else if (onAddDevDarshan) {
        await onAddDevDarshan({
          templeName: cleanTemple,
          templeAddress: cleanAddress,
          photoUrl: darshanPhotoUrls[0],
          photoUrls: darshanPhotoUrls,
          caption: darshanCaption.trim() || undefined,
          promoterAssignmentId: isPromoterMode ? activePromoterAssignment?.id : undefined,
        });
      }
      setShowAddDarshanModal(false);
      setEditingDarshanEntry(null);
      setDarshanPhotoUrls([]);
      if (isAdmin) {
        setDarshanTempleName('');
        setDarshanTempleAddress('');
        setDarshanCaption('');
      }
    } catch (err: any) {
      setDarshanFormError(err?.message || 'देव दर्शन सहेजने में समस्या आई।');
    } finally {
      setSubmittingDarshan(false);
    }
  };

  const handleDeleteDarshan = async (id: string) => {
    if (!onDeleteDevDarshan) return;
    setDeletingDarshanId(id);
    try {
      await onDeleteDevDarshan(id);
      if (lightboxDarshan?.id === id) setLightboxDarshan(null);
    } finally {
      setDeletingDarshanId(null);
    }
  };

  const handleShareDarshan = async (entry: DevDarshanEntry) => {
    const shareUrl = `${window.location.origin}/dev-darshan/${encodeURIComponent(entry.id)}`;
    const shareBody = [
      `🛕 बड़नगर देव दर्शन`,
      `मंदिर: ${entry.templeName}`,
      `📍 पता: ${entry.templeAddress}`,
      `📅 दिनांक: ${entry.darshanDateLabel}`,
      entry.caption ? `🙏 ${entry.caption}` : '',
      `दर्शन देखें:`,
    ]
      .filter(Boolean)
      .join('\n');
    const shareText = `${shareBody} ${shareUrl}`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `बड़नगर देव दर्शन — ${entry.templeName}`,
          text: shareBody,
          url: shareUrl,
        });
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(shareText);
    } catch {}
    setCopiedDarshanId(entry.id);
    setTimeout(() => setCopiedDarshanId((prev) => (prev === entry.id ? null : prev)), 2500);
  };

  const todayIstDateKey = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, []);

  const isPublishedTodayIst = (iso?: string): boolean => {
    if (!iso) return false;
    try {
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) return false;
      const key = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(dt);
      return key === todayIstDateKey;
    } catch {
      return false;
    }
  };

  const filteredNews = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    return news
      .filter((n) => {
        const catSubId = newsCategoryToSubId[n.category];
        if (catSubId && hiddenSubSections.includes(catSubId)) return false;
        if (selectedCategory !== 'ALL' && n.category !== selectedCategory) return false;
        if (q) {
          const match =
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.authorName.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aToday = isPublishedTodayIst(a.publishedAt) ? 1 : 0;
        const bToday = isPublishedTodayIst(b.publishedAt) ? 1 : 0;
        if (aToday !== bToday) return bToday - aToday;
        const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return tB - tA;
      });
  }, [news, selectedCategory, searchKeyword, todayIstDateKey, hiddenSubSections, newsCategoryToSubId]);

  const devDarshanPagination = useListPagination(filteredDevDarshan, {
    initialCount: 10,
    step: 10,
    resetKey: `${selectedCategory}|${searchKeyword}`,
  });

  const newsPagination = useListPagination(filteredNews, {
    initialCount: 10,
    step: 10,
    resetKey: `${selectedCategory}|${searchKeyword}`,
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNewsPhoto(true);
    try {
      const compressed = await compressDevDarshanPhoto(file);
      if (compressed) setImageUrl(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) setImageUrl(result);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingNewsPhoto(false);
      e.target.value = '';
    }
  };

  const openAddNewsModal = () => {
    setEditingNewsId(null);
    setTitle('');
    setContent('');
    setImageUrl('');
    setCategory('नगर समाचार');
    setAuthorName('');
    setIsUrgent(false);
    setShowAddModal(true);
  };

  const openEditNewsModal = (article: NewsArticle) => {
    setEditingNewsId(article.id);
    setTitle(article.title);
    setContent(article.content);
    setImageUrl(article.imageUrl || '');
    setCategory(article.category);
    setAuthorName(article.authorName);
    setIsUrgent(Boolean(article.isUrgentNotice));
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    setSubmitting(true);
    try {
      if (editingNewsId && onUpdateNews) {
        await onUpdateNews(editingNewsId, {
          title,
          content,
          category,
          authorName: authorName || 'बड़नगर प्रशासन',
          isUrgentNotice: isUrgent,
          imageUrl: imageUrl.trim() || undefined,
        });
      } else {
        await onAddNews({
          title,
          content,
          category,
          authorName: authorName || 'बड़नगर प्रशासन',
          isUrgentNotice: isUrgent,
          imageUrl: imageUrl.trim() || undefined,
        });
      }
      setShowAddModal(false);
      setEditingNewsId(null);
      setTitle('');
      setContent('');
      setImageUrl('');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshRates = async () => {
    if (!onAutoRefreshMandi) return;
    setIsRefreshingMandi(true);
    try {
      await onAutoRefreshMandi();
      setRefreshSuccess(true);
      setTimeout(() => setRefreshSuccess(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRefreshingMandi(false);
    }
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiNotice) return;
    setSavingNotice(true);
    try {
      await onUpdateMandiNotice(tempNotice);
      setShowEditNoticeModal(false);
    } catch {
      // handled
    } finally {
      setSavingNotice(false);
    }
  };

  const openRateEditor = (item?: MandiBhavItem) => {
    if (item) {
      setSelectedCommodity(item);
      setRateForm({
        commodity: item.commodity,
        variety: item.variety,
        minPrice: item.minPrice,
        modalPrice: item.modalPrice,
        maxPrice: item.maxPrice,
        unit: item.unit || 'प्रति क्विंटल (₹/Qtl)',
        arrivals: item.arrivals || 'सामान्य आवक',
        trend: item.trend || 'STABLE',
      });
    } else {
      setSelectedCommodity(null);
      setRateForm({
        commodity: '',
        variety: 'देसी / मालवी',
        minPrice: 2000,
        modalPrice: 2200,
        maxPrice: 2400,
        unit: 'प्रति क्विंटल (₹/Qtl)',
        arrivals: '500 बोरी आवक',
        trend: 'STABLE',
      });
    }
    setShowRateModal(true);
  };

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiRate || !rateForm.commodity || !rateForm.modalPrice) return;
    setSavingRate(true);
    try {
      await onUpdateMandiRate(rateForm);
      setShowRateModal(false);
    } catch {
      // handled
    } finally {
      setSavingRate(false);
    }
  };

  const {
    title: rawHeaderTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('news', {
    title: 'बड़नगर अपडेट',
    subtitle:
      'बड़नगर देव दर्शन, स्थानीय समाचार, नगर पालिका सूचनाएँ, प्रशासनिक आदेश व लाइव बाज़ार भाव',
  });

  const headerTitle =
    rawHeaderTitle === 'बड़नगर समाचार एवं सूचनाएँ' ||
    rawHeaderTitle === 'समाचार एवं सूचनाएँ' ||
    rawHeaderTitle === 'समाचार सूचनाएं'
      ? 'बड़नगर अपडेट'
      : rawHeaderTitle;

  const focusedNewsArticle = useMemo(
    () => (selectedNewsId ? news.find((n) => n.id === selectedNewsId) : undefined),
    [selectedNewsId, news]
  );

  const focusedDarshanEntry = useMemo(
    () => (selectedDevDarshanId ? devDarshanItems.find((d) => d.id === selectedDevDarshanId) : undefined),
    [selectedDevDarshanId, devDarshanItems]
  );

  const isDirectItemFocused = Boolean(selectedNewsId || selectedDevDarshanId);

  return (
    <div className="space-y-6">
      {/* Focused Single News Update View (Opened directly via shared /news/:id link — shows ONLY this item) */}
      {selectedNewsId && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <button
              type="button"
              onClick={() => onSelectNews?.(undefined)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold shadow-2xs transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-purple-700" />
              <span>सभी बड़नगर अपडेट देखें</span>
            </button>
            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-lg">
              {headerTitle}
            </span>
          </div>

          {focusedNewsArticle ? (
            <article
              className={`bg-white rounded-2xl border p-4 sm:p-6 shadow-sm space-y-4 ${
                focusedNewsArticle.isUrgentNotice
                  ? 'border-red-300 bg-red-50/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                    {focusedNewsArticle.category}
                  </span>
                  {focusedNewsArticle.isUrgentNotice && (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-red-600 text-white inline-flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      अति आवश्यक सूचना
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  <span>{formatNewsDate(focusedNewsArticle.publishedAt)}</span>
                </div>
              </div>

              <h1 className="text-lg sm:text-2xl font-black text-slate-900 leading-snug">
                {focusedNewsArticle.title}
              </h1>

              {focusedNewsArticle.imageUrl && (
                <div
                  onClick={() => {
                    setLightboxZoom(1);
                    setLightboxNewsArticle(focusedNewsArticle);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLightboxZoom(1);
                      setLightboxNewsArticle(focusedNewsArticle);
                    }
                  }}
                  title="इमेज पूरी स्क्रीन पर बड़ा करके देखने के लिए क्लिक करें"
                  className="relative group rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-zoom-in"
                >
                  <img
                    src={focusedNewsArticle.imageUrl}
                    alt={focusedNewsArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[560px] object-contain bg-slate-950/5 group-hover:scale-[1.01] transition duration-300"
                  />
                  <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 backdrop-blur-xs text-white text-[11px] font-bold shadow-xs">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>बड़ा करके देखें</span>
                  </div>
                </div>
              )}

              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                {focusedNewsArticle.content}
              </p>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                  <User className="w-3.5 h-3.5 text-purple-600" />
                  <span>स्रोत: {focusedNewsArticle.authorName}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleShareNewsArticle(focusedNewsArticle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>शेयर करें</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyNewsDirectLink(focusedNewsArticle)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedDirectUrlNewsId === focusedNewsArticle.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">लिंक कॉपी हुई!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>लिंक कॉपी करें</span>
                      </>
                    )}
                  </button>
                  {isAdmin && onUpdateNews && (
                    <button
                      type="button"
                      onClick={() => openEditNewsModal(focusedNewsArticle)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>एडिट</span>
                    </button>
                  )}
                  {isAdmin && onDeleteNews && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteNews(focusedNewsArticle.id);
                        onSelectNews?.(undefined);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>हटाएं</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-2xs">
              <Megaphone className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-black text-slate-800">
                यह जानकारी उपलब्ध नहीं है या हटा दी गई है
              </h3>
              <p className="text-xs text-slate-500">
                अन्य सभी नवीनतम समाचार एवं सूचनाएं देखने के लिए नीचे क्लिक करें।
              </p>
              <button
                type="button"
                onClick={() => onSelectNews?.(undefined)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>सभी बड़नगर अपडेट देखें</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Focused Single Dev Darshan View (Opened directly via shared /dev-darshan/:id link — shows ONLY this item) */}
      {!selectedNewsId && selectedDevDarshanId && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('बड़नगर देव दर्शन');
                onSelectDevDarshan?.(undefined);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold shadow-2xs transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-700" />
              <span>सभी बड़नगर देव दर्शन देखें</span>
            </button>
            <span className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              🛕 बड़नगर देव दर्शन
            </span>
          </div>

          {focusedDarshanEntry ? (() => {
            const focusedPhotos = getDarshanPhotos(focusedDarshanEntry);
            const safeFocusedIdx = Math.min(focusedPhotoIdx, Math.max(0, focusedPhotos.length - 1));
            const currentFocusedPhoto = focusedPhotos[safeFocusedIdx] || focusedDarshanEntry.photoUrl;
            return (
            <article className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
              <div
                onClick={() => openDarshanLightbox(focusedDarshanEntry, safeFocusedIdx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDarshanLightbox(focusedDarshanEntry, safeFocusedIdx);
                  }
                }}
                className="relative bg-slate-950/5 cursor-zoom-in group"
                title="बड़ी तस्वीर में दर्शन करें"
              >
                <img
                  src={currentFocusedPhoto}
                  alt={focusedDarshanEntry.templeName}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[560px] object-contain mx-auto"
                />
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/75 backdrop-blur-xs text-white text-xs font-bold">
                  <Calendar className="w-3.5 h-3.5 text-amber-300" />
                  <span>{focusedDarshanEntry.darshanDateLabel}</span>
                </div>
                {focusedPhotos.length > 1 && (
                  <>
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 text-white text-xs font-bold tabular-nums">
                      <Images className="w-3.5 h-3.5 text-amber-300" />
                      <span>
                        {safeFocusedIdx + 1} / {focusedPhotos.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedPhotoIdx(
                          (safeFocusedIdx - 1 + focusedPhotos.length) % focusedPhotos.length
                        );
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition"
                      aria-label="पिछली फोटो"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedPhotoIdx((safeFocusedIdx + 1) % focusedPhotos.length);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition"
                      aria-label="अगली फोटो"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
                <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/65 text-white text-[11px] font-bold">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>बड़ा करके देखें</span>
                </div>
              </div>

              {focusedPhotos.length > 1 && (
                <div className="px-4 py-2.5 bg-amber-50/40 border-b border-amber-100 flex items-center gap-2 overflow-x-auto">
                  {focusedPhotos.map((pUrl, idx) => (
                    <button
                      key={`focused-thumb-${idx}`}
                      type="button"
                      onClick={() => setFocusedPhotoIdx(idx)}
                      className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                        idx === safeFocusedIdx
                          ? 'border-amber-600 ring-2 ring-amber-300'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={pUrl}
                        alt={`दर्शन फोटो ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 sm:p-6 space-y-3">
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 flex items-start gap-2">
                  <span>🛕</span>
                  <span>{focusedDarshanEntry.templeName}</span>
                </h1>
                <div className="flex items-start gap-1.5 text-xs sm:text-sm text-slate-600 font-medium">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>{focusedDarshanEntry.templeAddress}</span>
                </div>
                {focusedDarshanEntry.caption && (
                  <p className="text-xs sm:text-sm text-amber-950 bg-amber-50/80 border border-amber-200 rounded-xl p-3 leading-relaxed whitespace-pre-line">
                    {focusedDarshanEntry.caption}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                    <User className="w-3.5 h-3.5 text-amber-600" />
                    <span>{focusedDarshanEntry.uploadedByName || 'बड़नगर श्रद्धालु'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShareDarshan(focusedDarshanEntry)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                    >
                      {copiedDarshanId === focusedDarshanEntry.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>लिंक कॉपी हुई!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>दर्शन शेयर करें</span>
                        </>
                      )}
                    </button>
                    {canDeleteDarshanEntry(focusedDarshanEntry) && onUpdateDevDarshan && (
                      <button
                        type="button"
                        onClick={() => openEditDarshanModal(focusedDarshanEntry)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-xs font-bold transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट</span>
                      </button>
                    )}
                    {canDeleteDarshanEntry(focusedDarshanEntry) && onDeleteDevDarshan && (
                      <button
                        type="button"
                        disabled={deletingDarshanId === focusedDarshanEntry.id}
                        onClick={async () => {
                          await handleDeleteDarshan(focusedDarshanEntry.id);
                          onSelectDevDarshan?.(undefined);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>हटाएं</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
            );
          })() : (
            <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-3 shadow-2xs">
              <Sparkles className="w-10 h-10 text-amber-300 mx-auto" />
              <h3 className="text-sm font-black text-slate-800">
                यह देव दर्शन पोस्ट उपलब्ध नहीं है या हटा दी गई है
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('बड़नगर देव दर्शन');
                  onSelectDevDarshan?.(undefined);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>सभी देव दर्शन देखें</span>
              </button>
            </div>
          )}
        </div>
      )}

      {!isDirectItemFocused && (
        <>
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Megaphone className="w-6 h-6 text-purple-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
            {canUploadDevDarshan && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('बड़नगर देव दर्शन');
                  openAddDarshanModal();
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>देव दर्शन फोटो जोड़ें</span>
              </button>
            )}
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="light"
              />
            )}

            {isAdmin ? (
              <button
                onClick={openAddNewsModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>अपडेट / सूचना जोड़ें (Admin)</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                बड़नगर अपडेट पटल
              </span>
            )}
          </div>
        </div>

        {isAdmin && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            hasBadge={false}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}
      </div>

      {/* Search and Category Filter Chips */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              selectedCategory === 'बड़नगर देव दर्शन'
                ? 'मंदिर का नाम, पता या दिनांक से देव दर्शन खोजें...'
                : 'बड़नगर अपडेट या सूचना को कीवर्ड से खोजें (उदा. मेला, मंदिर, राशन, सड़क, आदेश)...'
            }
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600 bg-white"
          />
          {searchKeyword && (
            <button
              type="button"
              onClick={() => setSearchKeyword('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1 min-w-0">
            {visibleCategories.map((c) => {
              const isDarshanTab = c.id === 'बड़नगर देव दर्शन';
              const active = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                    active
                      ? isDarshanTab
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white border-amber-700 shadow-xs'
                        : 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                      : isDarshanTab
                        ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {c.label}
                  {isDarshanTab && devDarshanItems.length > 0 && (
                    <span
                      className={`ml-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                        active ? 'bg-white/25 text-white' : 'bg-amber-200/80 text-amber-950'
                      }`}
                    >
                      {devDarshanItems.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
            <InlineSubSectionBarTrigger
              hiddenCount={hiddenNewsSubCount}
              isOpen={showSubSectionHidePanel}
              onClick={() => setShowSubSectionHidePanel((prev) => !prev)}
            />
          )}
        </div>

        {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
          <InlineSubSectionBarControls
            title="बड़नगर अपडेट — लेफ्ट-राइट लाइन आगे-पीछे व हाइड (Admin)"
            items={orderedSubCategories.map((c) => ({ id: c.id, label: c.label }))}
            hiddenSubSections={hiddenSubSections}
            onToggleHidden={onToggleSubSectionHidden}
            onMoveOrder={onUpdateSubSectionOrder}
            isOpen={showSubSectionHidePanel}
            onClose={() => setShowSubSectionHidePanel(false)}
          />
        )}
      </div>

      {/* बड़नगर देव दर्शन Sub-Section */}
      {selectedCategory === 'बड़नगर देव दर्शन' && !hiddenSubSections.includes('news_dev_darshan') && (
        <div className="space-y-4">
          {/* Sub-section Hero Header */}
          <div className="rounded-2xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-2xl leading-none">🛕</span>
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  बड़नगर देव दर्शन
                </h2>
              </div>
              <p className="text-xs text-amber-50 max-w-xl leading-relaxed">
                बड़नगर क्षेत्र के पावन मंदिरों में विराजमान भगवान के स्थाई दैनिक दर्शन — एडमिन एवं एडमिन द्वारा प्रमोट किए गए मंदिर प्रतिनिधि एक या अधिक स्थाई फोटो अपलोड कर सकते हैं, जो सभी नागरिकों को हमेशा दिखते हैं।
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-amber-100">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>आज का दिनांक: {todayAutoHindiDate}</span>
                </span>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 border-l border-white/30 pl-2 tabular-nums">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>
                      प्रमोटेड मंदिर प्रतिनिधि:{' '}
                      {devDarshanPromoters.filter((p) => p.isActive).length}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
              {isAdmin && onAssignDevDarshanPromoter && (
                <button
                  type="button"
                  onClick={() => setShowPromoterManagerModal(true)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900/25 hover:bg-slate-900/35 border border-white/30 text-white text-xs font-black transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>मंदिर प्रमोटर सेट करें (Admin)</span>
                </button>
              )}
              {canUploadDevDarshan && (
                <button
                  type="button"
                  onClick={openAddDarshanModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-orange-700 hover:bg-amber-50 text-xs font-black shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>+ देव दर्शन फोटो अपलोड करें</span>
                </button>
              )}
            </div>
          </div>

          {/* Promoter Role Banner OR Quiet Citizen Notice */}
          {!isAdmin && myDarshanAssignments.length > 0 && (
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                  <UserCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>आपको देव दर्शन फोटो अपलोड करने हेतु एडमिन द्वारा प्रमोट किया गया है</span>
                </div>
                <p className="text-[11px] text-amber-900/85">
                  निर्धारित मंदिर:{' '}
                  <span className="font-bold">
                    {myDarshanAssignments.map((a) => a.templeName).join(' • ')}
                  </span>{' '}
                  — अपलोड करते समय मंदिर का नाम व पता पहले से भरा मिलेगा, आप 1 से अधिक स्थाई फोटो डाल सकते हैं।
                </p>
              </div>
              <button
                type="button"
                onClick={openAddDarshanModal}
                className="self-start sm:self-center min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>फोटो अपलोड करें</span>
              </button>
            </div>
          )}

          {!isAdmin && myDarshanAssignments.length === 0 && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[11px] text-slate-600 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                देव दर्शन फोटो केवल एडमिन एवं एडमिन द्वारा प्रमोट किए गए मंदिर प्रतिनिधि ही अपलोड कर सकते हैं। सभी दर्शन फोटो स्थाई रूप से सबके लिए उपलब्ध हैं।
              </span>
            </div>
          )}

          {/* Dev Darshan Gallery */}
          {filteredDevDarshan.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-amber-300 p-8 sm:p-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl mx-auto">
                🛕
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-800">
                {searchKeyword.trim()
                  ? 'खोज के अनुसार कोई देव दर्शन नहीं मिला'
                  : 'अभी बड़नगर देव दर्शन में कोई फोटो अपलोड नहीं है'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {canUploadDevDarshan
                  ? 'भगवान के पावन दर्शन की 1 या अधिक स्थाई फोटो अपलोड कर बड़नगर वासियों को घर बैठे दर्शन लाभ कराएं।'
                  : 'शीघ्र ही एडमिन व मंदिर प्रतिनिधियों द्वारा आज के पावन देव दर्शन यहाँ प्रकाशित किए जाएंगे।'}
              </p>
              {canUploadDevDarshan && (
                <button
                  type="button"
                  onClick={openAddDarshanModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>पहली देव दर्शन फोटो जोड़ें</span>
                </button>
              )}
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {devDarshanPagination.visibleItems.map((entry) => {
                const allowDelete = canDeleteDarshanEntry(entry) && Boolean(onDeleteDevDarshan);
                const photos = getDarshanPhotos(entry);
                const rawIdx = cardPhotoIndices[entry.id] || 0;
                const activeIdx = Math.min(rawIdx, Math.max(0, photos.length - 1));
                const activePhotoUrl = photos[activeIdx] || entry.photoUrl;

                return (
                  <article
                    key={entry.id}
                    className="bg-white rounded-2xl border border-amber-200/80 shadow-xs overflow-hidden flex flex-col hover:shadow-md transition"
                  >
                    {/* Deity Photo (Multi-photo support) */}
                    <div
                      className="relative aspect-[4/3] bg-amber-950/5 overflow-hidden cursor-pointer group"
                      onClick={() => openDarshanLightbox(entry, activeIdx)}
                      title="बड़ी तस्वीर में दर्शन करें"
                    >
                      <img
                        src={activePhotoUrl}
                        alt={entry.templeName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                        loading="lazy"
                      />
                      <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 backdrop-blur-xs text-white text-[11px] font-bold shadow-xs">
                        <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{entry.darshanDateLabel}</span>
                      </div>

                      {photos.length > 1 && (
                        <>
                          <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 text-white text-[11px] font-bold tabular-nums">
                            <Images className="w-3 h-3 text-amber-300" />
                            <span>
                              {activeIdx + 1}/{photos.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCardPhotoIndices((prev) => ({
                                ...prev,
                                [entry.id]: (activeIdx - 1 + photos.length) % photos.length,
                              }));
                            }}
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition"
                            aria-label="पिछली फोटो"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCardPhotoIndices((prev) => ({
                                ...prev,
                                [entry.id]: (activeIdx + 1) % photos.length,
                              }));
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition"
                            aria-label="अगली फोटो"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}

                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-bold opacity-90">
                        बड़ा करके देखें
                      </div>
                    </div>

                    {/* Multi-photo thumbnail strip */}
                    {photos.length > 1 && (
                      <div className="px-3 py-2 bg-amber-50/40 border-b border-amber-100/80 flex items-center gap-1.5 overflow-x-auto">
                        {photos.map((thumbUrl, tIdx) => (
                          <button
                            key={`${entry.id}-thumb-${tIdx}`}
                            type="button"
                            onClick={() =>
                              setCardPhotoIndices((prev) => ({ ...prev, [entry.id]: tIdx }))
                            }
                            className={`w-11 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                              tIdx === activeIdx
                                ? 'border-amber-600'
                                : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={thumbUrl}
                              alt={`${entry.templeName} ${tIdx + 1}`}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Temple Name, Address & Actions */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug flex items-start gap-1.5">
                          <span className="shrink-0">🛕</span>
                          <span>{entry.templeName}</span>
                        </h3>
                        <div className="flex items-start gap-1.5 text-xs text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                          <span className="leading-snug">{entry.templeAddress}</span>
                        </div>
                        {entry.caption && (
                          <p className="text-xs text-amber-950 bg-amber-50/70 border border-amber-100 rounded-xl p-2.5 leading-relaxed mt-1 whitespace-pre-line">
                            {entry.caption}
                          </p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
                          <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="truncate font-semibold">
                            {entry.uploadedByName || 'बड़नगर श्रद्धालु'}
                          </span>
                          {photos.length > 1 && (
                            <span className="text-[10px] text-amber-700 font-bold shrink-0 tabular-nums">
                              • {photos.length} फोटो
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleShareDarshan(entry)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition inline-flex items-center gap-1 cursor-pointer ${
                              copiedDarshanId === entry.id
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {copiedDarshanId === entry.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>कॉपी हुआ</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3.5 h-3.5 text-amber-600" />
                                <span>शेयर</span>
                              </>
                            )}
                          </button>

                          {canDeleteDarshanEntry(entry) && Boolean(onUpdateDevDarshan) && (
                            <button
                              type="button"
                              onClick={() => openEditDarshanModal(entry)}
                              className="px-2 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title="देव दर्शन पोस्ट एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>एडिट</span>
                            </button>
                          )}

                          {allowDelete && (
                            <button
                              type="button"
                              disabled={deletingDarshanId === entry.id}
                              onClick={() => handleDeleteDarshan(entry.id)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition cursor-pointer disabled:opacity-50"
                              title="देव दर्शन पोस्ट हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <ListSeeMoreBar
              totalCount={devDarshanPagination.totalCount}
              visibleCount={devDarshanPagination.visibleCount}
              remainingCount={devDarshanPagination.remainingCount}
              hasMore={devDarshanPagination.hasMore}
              canCollapse={devDarshanPagination.canCollapse}
              step={devDarshanPagination.step}
              itemLabel="देव दर्शन पोस्ट"
              onShowMore={devDarshanPagination.showMore}
              onShowAll={devDarshanPagination.showAll}
              onShowLess={devDarshanPagination.showLess}
            />
            </>
          )}
        </div>
      )}

      {/* 0. Dedicated Live Market Tab ONLY when selected explicitly */}
      {selectedCategory === 'लाइव बाज़ार भाव' && !hiddenSubSections.includes('news_live_market') && (
        <LiveMarketRatesSection />
      )}

      {/* 0.5 Dedicated Mandi Bhav Page when 'मंडी भाव' tab is active */}
      {selectedCategory === 'मंडी भाव' && !hiddenSubSections.includes('news_mandi') && (
        <MandiBhavDedicatedCard
          mandiBhav={mandiBhav}
          mandiNotice={mandiNotice}
          lastMandiSync={lastMandiSync}
          historyByDate={mandiHistoryByDate}
          initialDate={initialMandiDate}
          isAdmin={isAdmin}
          currentUser={currentUser}
          onPublishDailyMandi={onPublishDailyMandi}
          onUpdateMandiRate={onUpdateMandiRate}
          onAddMandiItem={onAddMandiItem}
          onDeleteMandiItem={onDeleteMandiItem}
          onUpdateMandiNotice={onUpdateMandiNotice}
          onCreateSocialPost={onCreateSocialPost}
          onAddNews={onAddNews}
          onRequireAuth={onRequireAuth}
        />
      )}

      {/* 1. News Articles List (Today's updates appear first) */}
      {selectedCategory !== 'लाइव बाज़ार भाव' &&
        selectedCategory !== 'बड़नगर देव दर्शन' &&
        (selectedCategory !== 'मंडी भाव' || filteredNews.length > 0) && (
      <div className="space-y-3">
        {filteredNews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
            <Megaphone className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">वर्तमान में कोई समाचार अथवा सूचना उपलब्ध नहीं है</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              नगर पालिका अथवा सामाजिक सूचनाएं अधिकृत एडमिन द्वारा प्रकाशित होने पर यहाँ प्रदर्शित की जाएंगी।
            </p>
          </div>
        ) : (
          newsPagination.visibleItems.map((article) => (
            <div
              key={article.id}
              className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-2.5 ${
                article.isUrgentNotice ? 'border-red-300 bg-red-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100">
                    {article.category}
                  </span>
                  {isPublishedTodayIst(article.publishedAt) && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-600 text-white">
                      आज का अपडेट
                    </span>
                  )}
                  {article.isUrgentNotice && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-600 text-white flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      अति आवश्यक सूचना
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="w-3 h-3" />
                    <span>{formatNewsDate(article.publishedAt)}</span>
                  </div>
                  {(copiedDirectUrlNewsId === article.id || copiedNewsId === article.id) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      <Check className="w-3 h-3" />
                      <span>लिंक कॉपी!</span>
                    </span>
                  )}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuNewsId(openMenuNewsId === article.id ? null : article.id)
                      }
                      className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition cursor-pointer"
                      title="विकल्प (लिंक, शेयर, एडिट, डिलीट)"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {openMenuNewsId === article.id && (
                      <div className="absolute right-0 top-9 z-30 w-56 rounded-2xl bg-white border border-slate-200 shadow-lg p-1.5 space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            await handleCopyNewsDirectLink(article);
                            setOpenMenuNewsId(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 font-bold text-left transition cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div>पोस्ट की लिंक कॉपी करें</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              /news/{article.id}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            setOpenMenuNewsId(null);
                            await handleShareNewsArticle(article);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-blue-50 text-[#1e3a8a] font-bold text-left transition cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>पोस्ट शेयर करें</span>
                        </button>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuNewsId(null);
                              openEditNewsModal(article);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-amber-50 text-amber-900 font-bold text-left transition cursor-pointer border-t border-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>पोस्ट एडिट करें</span>
                          </button>
                        )}

                        {isAdmin && onDeleteNews && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuNewsId(null);
                              onDeleteNews(article.id);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-red-50 text-red-600 font-bold text-left transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            <span>पोस्ट डिलीट करें</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Attached Photo if available — Clickable to open full-screen zoomable Lightbox */}
              {article.imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLightboxZoom(1);
                    setLightboxNewsArticle(article);
                  }}
                  className="relative group block rounded-xl overflow-hidden max-h-80 w-full bg-slate-100 border border-slate-200 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-purple-500"
                  title="पूरी इमेज बड़ा करके देखें"
                >
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover max-h-80 group-hover:scale-[1.02] transition duration-300"
                    loading="lazy"
                  />
                  <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 backdrop-blur-xs text-white text-[11px] font-bold shadow-xs">
                    <Maximize2 className="w-3 h-3" />
                    <span>पूरी इमेज देखें</span>
                  </div>
                </button>
              )}

              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                {article.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {article.content}
              </p>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <div className="flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>स्रोत: {article.authorName}</span>
                </div>
              </div>
            </div>
          ))
        )}
        <ListSeeMoreBar
          totalCount={newsPagination.totalCount}
          visibleCount={newsPagination.visibleCount}
          remainingCount={newsPagination.remainingCount}
          hasMore={newsPagination.hasMore}
          canCollapse={newsPagination.canCollapse}
          step={newsPagination.step}
          itemLabel="समाचार / अपडेट"
          onShowMore={newsPagination.showMore}
          onShowAll={newsPagination.showAll}
          onShowLess={newsPagination.showLess}
        />
      </div>
      )}

      {/* 1.4 Dedicated Krishi Upaj Mandi Bhav Card inside बड़नगर अपडेट (ALL tab) */}
      {selectedCategory === 'ALL' && !hiddenSubSections.includes('news_mandi') && (
        <div className="mt-4">
          <MandiBhavDedicatedCard
            mandiBhav={mandiBhav}
            mandiNotice={mandiNotice}
            lastMandiSync={lastMandiSync}
            historyByDate={mandiHistoryByDate}
            initialDate={initialMandiDate}
            isAdmin={isAdmin}
            currentUser={currentUser}
            compactMode
            onOpenDedicatedTab={() => setSelectedCategory('मंडी भाव')}
            onPublishDailyMandi={onPublishDailyMandi}
            onUpdateMandiRate={onUpdateMandiRate}
            onAddMandiItem={onAddMandiItem}
            onDeleteMandiItem={onDeleteMandiItem}
            onUpdateMandiNotice={onUpdateMandiNotice}
            onCreateSocialPost={onCreateSocialPost}
            onAddNews={onAddNews}
            onRequireAuth={onRequireAuth}
          />
        </div>
      )}

      {/* 1.5 Live Market Section (Gold, Silver, Sensex, Nifty 50) shown BELOW updates in ALL tab */}
      {selectedCategory === 'ALL' && !hiddenSubSections.includes('news_live_market') && (
        <div className="mt-4">
          <LiveMarketRatesSection />
        </div>
      )}
        </>
      )}

      {/* Modal: Publish / Edit News (Admin Only) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-purple-600" />
                {editingNewsId ? 'समाचार संपादित करें (Admin)' : 'समाचार अथवा सूचना प्रेषित करें (Admin)'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">समाचार का शीर्षक *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. बड़नगर में आयोजित होगा निःशुल्क नेत्र शिविर"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">श्रेणी *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600 bg-white"
                  >
                    <option value="नगर समाचार">नगर समाचार</option>
                    <option value="प्रशासनिक सूचना">प्रशासनिक सूचना</option>
                    <option value="धार्मिक एवं उत्सव">धार्मिक एवं उत्सव</option>
                    <option value="मंडी भाव">मंडी भाव</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रेषक / शाखा</label>
                  <input
                    type="text"
                    placeholder="उदा. नगर पालिका परिषद बड़नगर"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विस्तृत समाचार सामग्री *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="समाचार अथवा सूचना का पूर्ण विवरण..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600"
                />
              </div>

              {/* Photo Upload / URL input */}
              <div className="space-y-1.5 bg-purple-50/50 p-3 rounded-xl border border-purple-100">
                <label className="block text-xs font-bold text-slate-700">
                  समाचार फोटो संलग्न करें (Image Upload / URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-purple-300 text-purple-700 hover:bg-purple-100 text-xs font-bold cursor-pointer shadow-2xs">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{uploadingNewsPhoto ? 'फोटो प्रोसेस हो रही...' : 'गैलरी / डिवाइस से फोटो चुनें'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-slate-400">अथवा फोटो लिंक (URL) दर्ज करें:</span>
                </div>
                {imageUrl.startsWith('data:') ? (
                  <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2">
                    <span>✅ गैलरी से फोटो संलग्न हो गई है</span>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      हटाएं
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    placeholder="उदा. https://.../photo.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-purple-600 bg-white"
                  />
                )}
                {imageUrl && (
                  <div className="relative inline-block mt-1">
                    <img
                      src={imageUrl}
                      alt="पूर्वावलोकन"
                      referrerPolicy="no-referrer"
                      className="h-24 w-36 object-cover rounded-lg border border-purple-300 shadow-2xs"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5 shadow-xs hover:bg-red-700"
                      title="फोटो हटाएं"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="urgentFlag"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 h-4 w-4"
                />
                <label htmlFor="urgentFlag" className="text-xs text-slate-700">
                  यह अति आवश्यक प्रशासनिक सूचना है (Urgent Alert)
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                >
                  {submitting ? 'प्रसारित किया जा रहा है...' : editingNewsId ? 'बदलाव सहेजें' : 'प्रकाशित करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Admin Edit Mandi Notice */}
      {showEditNoticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-amber-600" />
                मंडी बुलेटिन / प्रशासनिक सूचना लिखें (Admin)
              </h3>
              <button onClick={() => setShowEditNoticeModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मंडी सूचना संदेश (नागरिकों व किसानों को यहाँ दिखेगा) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={tempNotice}
                  onChange={(e) => setTempNotice(e.target.value)}
                  placeholder="उदा. बड़नगर मंडी में नीलामी समय, अवकाश, या लहसुन/सोयाबीन आवक की विशेष सूचना लिखें..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditNoticeModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingNotice}
                  className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  {savingNotice ? 'सहेजा जा रहा है...' : 'सूचना सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Admin Edit / Add Commodity Rate */}
      {showRateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Wheat className="w-4 h-4 text-emerald-600" />
                {selectedCommodity ? `${selectedCommodity.commodity} का भाव संपादित करें` : 'नई जिंस / फसल का भाव जोड़ें'}
              </h3>
              <button onClick={() => setShowRateModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRate} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">फसल / जिंस का नाम *</label>
                  <input
                    type="text"
                    required
                    value={rateForm.commodity}
                    onChange={(e) => setRateForm({ ...rateForm, commodity: e.target.value })}
                    placeholder="उदा. सोयाबीन, गेहूं, लहसुन"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">किस्म (Variety)</label>
                  <input
                    type="text"
                    value={rateForm.variety}
                    onChange={(e) => setRateForm({ ...rateForm, variety: e.target.value })}
                    placeholder="उदा. लोकवान, देसी, पूसा"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">न्यूनतम भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.minPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, minPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मॉडल भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.modalPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, modalPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अधिकतम भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.maxPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, maxPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">आवक विवरण</label>
                  <input
                    type="text"
                    value={rateForm.arrivals}
                    onChange={(e) => setRateForm({ ...rateForm, arrivals: e.target.value })}
                    placeholder="उदा. 450 बोरी, बंपर आवक"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">भाव का रुझान</label>
                  <select
                    value={rateForm.trend}
                    onChange={(e) => setRateForm({ ...rateForm, trend: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                  >
                    <option value="UP">तेजी (UP)</option>
                    <option value="DOWN">मंदी (DOWN)</option>
                    <option value="STABLE">स्थिर (STABLE)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRateModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingRate}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  {savingRate ? 'सहेजा जा रहा है...' : 'भाव सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add बड़नगर देव दर्शन Modal */}
      {showAddDarshanModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => !submittingDarshan && setShowAddDarshanModal(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl border border-amber-200 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-gradient-to-r from-orange-600 to-amber-600 text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl">🛕</span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black truncate">
                    {editingDarshanEntry
                      ? 'बड़नगर देव दर्शन — पोस्ट एडिट करें'
                      : 'बड़नगर देव दर्शन — स्थाई फोटो अपलोड'}
                  </h3>
                  <p className="text-[11px] text-amber-100 truncate">
                    {editingDarshanEntry
                      ? 'मंदिर का नाम, पता, विवरण या दर्शन फोटो अपडेट करें'
                      : isAdmin
                        ? 'एडमिन मोड — किसी भी मंदिर/स्थान के 1 से अधिक स्थाई फोटो जोड़ें'
                        : 'एडमिन द्वारा भरी गई मंदिर जानकारी के साथ 1 से अधिक स्थाई फोटो डालें'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submittingDarshan}
                onClick={() => {
                  setShowAddDarshanModal(false);
                  setEditingDarshanEntry(null);
                }}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitDevDarshan} className="p-5 space-y-4">
              {darshanFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  ⚠️ {darshanFormError}
                </div>
              )}

              {/* Automatic Date Preview (Read-Only, Auto-Stamped) */}
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-700 shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wide">
                      दिनांक (ऑटो — सभी को स्थाई दिखेगा)
                    </div>
                    <div className="text-xs sm:text-sm font-black text-amber-950">
                      {todayAutoHindiDate}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-900">
                  <Clock className="w-3.5 h-3.5" />
                  <span>स्थाई पब्लिक</span>
                </span>
              </div>

              {/* Role-specific info box */}
              {!isAdmin && activePromoterAssignment ? (
                <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
                    <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>एडमिन द्वारा पहले से भरी गई मंदिर जानकारी</span>
                  </div>
                  {myDarshanAssignments.length > 1 && (
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-900 mb-1">
                        अपना निर्धारित मंदिर चुनें:
                      </label>
                      <select
                        value={activePromoterAssignment.id}
                        onChange={(e) => {
                          const found = myDarshanAssignments.find((a) => a.id === e.target.value);
                          if (found) applyPromoterAssignmentToForm(found);
                        }}
                        className="w-full text-xs p-2 rounded-xl border border-emerald-300 bg-white font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                      >
                        {myDarshanAssignments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.templeName} — {a.templeAddress}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : isAdmin ? (
                <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="text-xs font-bold text-indigo-950">
                    एडमिन अधिकार: आप बड़नगर के किसी भी मंदिर या स्थान की 1 से अधिक स्थाई फोटो अपलोड कर सकते हैं।
                  </div>
                  {devDarshanPromoters.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                        सेट किए गए मंदिर से झटपट भरें (वैकल्पिक):
                      </label>
                      <select
                        value=""
                        onChange={(e) => {
                          const found = devDarshanPromoters.find((a) => a.id === e.target.value);
                          if (found) {
                            setDarshanTempleName(found.templeName);
                            setDarshanTempleAddress(found.templeAddress);
                            if (found.defaultCaption) setDarshanCaption(found.defaultCaption);
                          }
                        }}
                        className="w-full text-xs p-2 rounded-xl border border-indigo-200 bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="">-- किसी भी नए/अन्य मंदिर के लिए खाली छोड़ें --</option>
                        {devDarshanPromoters.map((p) => (
                          <option key={p.id} value={p.id}>
                            🛕 {p.templeName} ({p.templeAddress})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : null}

              {/* Multi-Photo Upload (1 to 8 permanent photos) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-black text-slate-800">
                    भगवान के दर्शन की फोटो अपलोड करें (1 से {MAX_DARSHAN_PHOTOS} फोटो) *
                  </label>
                  <span className="text-[11px] font-bold text-amber-800 tabular-nums">
                    {darshanPhotoUrls.length} / {MAX_DARSHAN_PHOTOS}
                  </span>
                </div>

                {darshanPhotoUrls.length > 0 ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {darshanPhotoUrls.map((pUrl, idx) => (
                        <div
                          key={`darshan-upload-${idx}`}
                          className="relative rounded-xl overflow-hidden border border-amber-200 bg-slate-50 aspect-square group"
                        >
                          <img
                            src={pUrl}
                            alt={`दर्शन फोटो ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums">
                            {idx === 0 ? 'मुख्य #1' : `#${idx + 1}`}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDarshanPhotoUrls((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer shadow-xs"
                            title="यह फोटो हटाएं"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDarshanPhotoUrls((prev) => {
                                  const next = [...prev];
                                  const [picked] = next.splice(idx, 1);
                                  return [picked, ...next];
                                })
                              }
                              className="absolute bottom-1.5 left-1.5 right-1.5 py-1 rounded-md bg-black/65 hover:bg-amber-600 text-white text-[10px] font-bold cursor-pointer transition"
                            >
                              मुख्य फोटो बनाएं
                            </button>
                          )}
                        </div>
                      ))}

                      {darshanPhotoUrls.length < MAX_DARSHAN_PHOTOS && (
                        <label className="rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50 aspect-square flex flex-col items-center justify-center gap-1.5 text-center p-2 cursor-pointer transition">
                          <ImagePlus className="w-5 h-5 text-amber-700" />
                          <span className="text-[11px] font-black text-amber-900">
                            {uploadingDarshanPhoto ? 'लोड हो रहा...' : '+ और फोटो जोड़ें'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handleDarshanPhotoUpload}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 hover:bg-amber-50 transition cursor-pointer text-center">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Camera className="w-6 h-6" />
                    </div>
                    <div className="text-xs font-black text-amber-950">
                      {uploadingDarshanPhoto
                        ? 'फोटो अपलोड हो रही हैं...'
                        : 'यहाँ क्लिक कर 1 या अधिक भगवान की फोटो चुनें'}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      आप एक साथ {MAX_DARSHAN_PHOTOS} तक स्थाई फोटो चुन सकते हैं (JPG, PNG, WebP)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleDarshanPhotoUpload}
                    />
                  </label>
                )}
              </div>

              {/* Temple Name */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-black text-slate-800">
                    मंदिर का नाम *
                  </label>
                  {!editingDarshanEntry && !isAdmin && activePromoterAssignment && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800">
                      <Lock className="w-3 h-3" />
                      <span>एडमिन द्वारा निर्धारित</span>
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  readOnly={!editingDarshanEntry && !isAdmin && Boolean(activePromoterAssignment)}
                  value={darshanTempleName}
                  onChange={(e) => {
                    if (!editingDarshanEntry && !isAdmin && activePromoterAssignment) return;
                    setDarshanTempleName(e.target.value);
                  }}
                  placeholder="उदा. श्री बुद्धेश्वर महादेव मंदिर / श्री चिंतामण गणेश मंदिर"
                  className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none ${
                    !editingDarshanEntry && !isAdmin && activePromoterAssignment
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950 font-bold cursor-not-allowed'
                      : 'border-slate-300 focus:border-amber-600 bg-white'
                  }`}
                />
              </div>

              {/* Temple Address */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-black text-slate-800">
                    मंदिर का पता *
                  </label>
                  {!editingDarshanEntry && !isAdmin && activePromoterAssignment && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800">
                      <Lock className="w-3 h-3" />
                      <span>एडमिन द्वारा निर्धारित</span>
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  readOnly={!editingDarshanEntry && !isAdmin && Boolean(activePromoterAssignment)}
                  value={darshanTempleAddress}
                  onChange={(e) => {
                    if (!editingDarshanEntry && !isAdmin && activePromoterAssignment) return;
                    setDarshanTempleAddress(e.target.value);
                  }}
                  placeholder="उदा. डाबरी चौक, बड़नगर, जिला उज्जैन (म.प्र.)"
                  className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none ${
                    !editingDarshanEntry && !isAdmin && activePromoterAssignment
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950 font-semibold cursor-not-allowed'
                      : 'border-slate-300 focus:border-amber-600 bg-white'
                  }`}
                />
              </div>

              {/* Optional Caption / Aarti Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  दर्शन विवरण / प्रातः श्रृंगार संदेश (वैकल्पिक)
                </label>
                <textarea
                  rows={2}
                  value={darshanCaption}
                  onChange={(e) => setDarshanCaption(e.target.value)}
                  placeholder="उदा. आज प्रातः भस्म आरती / विशेष श्रृंगार दर्शन — जय महाकाल!"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600 bg-white resize-none"
                />
              </div>

              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingDarshan}
                  onClick={() => {
                    setShowAddDarshanModal(false);
                    setEditingDarshanEntry(null);
                  }}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submittingDarshan || uploadingDarshanPhoto}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {submittingDarshan
                      ? editingDarshanEntry
                        ? 'अपडेट हो रहा है...'
                        : 'अपलोड हो रहा है...'
                      : editingDarshanEntry
                        ? 'परिवर्तन सहेजें'
                        : darshanPhotoUrls.length > 1
                          ? `${darshanPhotoUrls.length} स्थाई फोटो प्रकाशित करें`
                          : 'स्थाई देव दर्शन प्रकाशित करें'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Dev Darshan Lightbox (Multi-Photo Gallery Support) */}
      {lightboxDarshan && (() => {
        const lbPhotos = getDarshanPhotos(lightboxDarshan);
        const safeLbIdx = Math.min(lightboxPhotoIdx, Math.max(0, lbPhotos.length - 1));
        const activeLbPhoto = lbPhotos[safeLbIdx] || lightboxDarshan.photoUrl;
        return (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setLightboxDarshan(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-amber-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-950 flex items-center justify-center max-h-[60vh] overflow-hidden shrink-0">
              <img
                src={activeLbPhoto}
                alt={lightboxDarshan.templeName}
                referrerPolicy="no-referrer"
                className="w-full max-h-[60vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxDarshan(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/70 text-amber-200 text-xs font-bold">
                <Calendar className="w-3.5 h-3.5" />
                <span>{lightboxDarshan.darshanDateLabel}</span>
              </div>
              {lbPhotos.length > 1 && (
                <>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/75 text-white text-xs font-bold tabular-nums">
                    {safeLbIdx + 1} / {lbPhotos.length}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPhotoIdx((safeLbIdx - 1 + lbPhotos.length) % lbPhotos.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                    aria-label="पिछली फोटो"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxPhotoIdx((safeLbIdx + 1) % lbPhotos.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                    aria-label="अगली फोटो"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {lbPhotos.length > 1 && (
              <div className="px-4 py-2 bg-slate-900 flex items-center gap-2 overflow-x-auto shrink-0">
                {lbPhotos.map((pUrl, pIdx) => (
                  <button
                    key={`lb-thumb-${pIdx}`}
                    type="button"
                    onClick={() => setLightboxPhotoIdx(pIdx)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                      pIdx === safeLbIdx
                        ? 'border-amber-400'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={pUrl}
                      alt={`फोटो ${pIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="p-4 sm:p-5 space-y-2 overflow-y-auto">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                🛕 {lightboxDarshan.templeName}
              </h3>
              <div className="flex items-start gap-1.5 text-xs text-slate-600">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <span>{lightboxDarshan.templeAddress}</span>
              </div>
              {lightboxDarshan.caption && (
                <p className="text-xs text-amber-950 bg-amber-50 border border-amber-100 rounded-xl p-2.5 whitespace-pre-line">
                  {lightboxDarshan.caption}
                </p>
              )}
              <div className="pt-2 flex items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100">
                <span>अपलोडकर्ता: {lightboxDarshan.uploadedByName || 'बड़नगर श्रद्धालु'}</span>
                <button
                  type="button"
                  onClick={() => handleShareDarshan(lightboxDarshan)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedDarshanId === lightboxDarshan.id ? 'कॉपी हुआ!' : 'शेयर करें'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Full-Screen Zoomable Lightbox for बड़नगर अपडेट (News Article Images) */}
      {lightboxNewsArticle && lightboxNewsArticle.imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
          onClick={() => {
            setLightboxNewsArticle(null);
            setLightboxZoom(1);
          }}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-slate-700/40"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar */}
            <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-600 text-white shrink-0">
                  {lightboxNewsArticle.category}
                </span>
                <span className="text-xs font-bold truncate text-slate-100">
                  {lightboxNewsArticle.title}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  disabled={lightboxZoom <= 1}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-40 cursor-pointer transition"
                  title="ज़ूम आउट"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono font-bold text-slate-200 w-10 text-center">
                  {Math.round(lightboxZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                  disabled={lightboxZoom >= 3}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-40 cursor-pointer transition"
                  title="ज़ूम इन"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <a
                  href={lightboxNewsArticle.imageUrl}
                  download={`barnagar-update-${lightboxNewsArticle.id}.jpg`}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition"
                  title="इमेज डाउनलोड करें"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxNewsArticle(null);
                    setLightboxZoom(1);
                  }}
                  className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition"
                  aria-label="बंद करें"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Image Stage */}
            <div className="relative bg-slate-950 flex-1 min-h-[260px] max-h-[65vh] overflow-auto flex items-center justify-center p-2">
              <img
                src={lightboxNewsArticle.imageUrl}
                alt={lightboxNewsArticle.title}
                referrerPolicy="no-referrer"
                onClick={() => setLightboxZoom((z) => (z > 1 ? 1 : 2))}
                style={{
                  transform: `scale(${lightboxZoom})`,
                  transformOrigin: 'center center',
                }}
                className="max-w-full max-h-[62vh] object-contain transition-transform duration-200 cursor-zoom-in"
              />
            </div>

            {/* Caption / Details Footer */}
            <div className="p-4 bg-white border-t border-slate-200 space-y-1.5 max-h-44 overflow-y-auto shrink-0">
              <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                {lightboxNewsArticle.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                {lightboxNewsArticle.content}
              </p>
              <div className="pt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-slate-100">
                <span>
                  स्रोत: {lightboxNewsArticle.authorName} •{' '}
                  {formatNewsDate(lightboxNewsArticle.publishedAt)}
                </span>
                <button
                  type="button"
                  onClick={() => handleShareNewsArticle(lightboxNewsArticle)}
                  className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3 h-3" />
                  <span>{copiedNewsId === lightboxNewsArticle.id ? 'लिंक कॉपी!' : 'शेयर करें'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Dev Darshan Temple Promoter Manager Modal */}
      {isAdmin &&
        onAssignDevDarshanPromoter &&
        onUpdateDevDarshanPromoter &&
        onDeleteDevDarshanPromoter && (
          <DevDarshanPromoterManagerModal
            isOpen={showPromoterManagerModal}
            onClose={() => setShowPromoterManagerModal(false)}
            promoters={devDarshanPromoters}
            currentUser={currentUser}
            onAssignPromoter={onAssignDevDarshanPromoter}
            onUpdatePromoter={onUpdateDevDarshanPromoter}
            onDeletePromoter={onDeleteDevDarshanPromoter}
          />
        )}
    </div>
  );
};

export const NewsView = React.memo(NewsViewBase);
NewsView.displayName = 'NewsView';
