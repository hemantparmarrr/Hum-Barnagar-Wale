import React, { useState, useEffect, useRef } from 'react';
import { ListSeeMoreBar } from './ListSeeMoreBar';
import {
  Building2,
  BedDouble,
  Home,
  Store,
  Tent,
  Truck,
  Wrench,
  Speaker,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  Phone,
  MapPin,
  User as UserIcon,
  Check,
  X,
  Upload,
  Image as ImageIcon,
  ShieldCheck,
  Folder,
  FolderOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Lock,
  Search,
  SlidersHorizontal,
  IndianRupee,
  MessageCircle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { RentalCategorySubSection, RentalItem, User } from '../types';
import {
  saveAbandonedFormDraft,
  clearAbandonedFormDraft,
} from '../utils/abandonedDraftTracker';
import { sanitizeImageSrc } from '../utils/security';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import { saveAdminSettingToFirestore } from '../firebase';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

export const DEFAULT_RENTAL_CATEGORIES: RentalCategorySubSection[] = [
  {
    id: 'rent-house-room',
    title: '🏠 मकान / फ्लैट / कमरा / पीजी किराए पर (Residential Property)',
    subtitle: 'मकान, स्वतंत्र घर, 1BHK/2BHK फ्लैट, सिंगल कमरा, दुकान के ऊपर रूम व हॉस्टल',
    iconKey: 'home',
    order: 0,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-shop-office',
    title: '🏪 दुकान / ऑफिस / गोदाम / शोरूम किराए पर (Commercial Property)',
    subtitle: 'मुख्य बाजार की दुकान, ऑफिस स्पेस, गोदाम (Godown), खाली प्लॉट व शोरूम',
    iconKey: 'store',
    order: 1,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-event-tent',
    title: '⛺ शादी-ब्याह / मैरिज गार्डन / टेंट, बर्तन व कैटरिंग सामान',
    subtitle: 'मैरिज गार्डन, धर्मशाला, टेंट हाउस सामान, कुर्सियाँ, दरी, बड़े बर्तन, स्टेज व डेकोरेशन',
    iconKey: 'tent',
    order: 2,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-tractor-agri',
    title: '🚜 ट्रैक्टर / ट्रॉली / हार्वेस्टर एवं कृषि यंत्र किराए पर',
    subtitle: 'ट्रैक्टर, रोटावेटर, थ्रेशर, सीड ड्रिल, कल्टीवेटर, स्प्रे पंप एवं खेती के सभी उपकरण',
    iconKey: 'truck',
    order: 3,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-vehicles',
    title: '🚗 कार / पिकअप / लोडिंग वाहन / बारात वाहन किराए पर',
    subtitle: 'कार, बोलेरो, तूफान, छोटा हाथी, पिकअप, आयशर व माल वाहक गाड़ियाँ',
    iconKey: 'truck',
    order: 4,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-electronics-dj',
    title: '🔊 जनरेटर / कूलर / एसी / साउंड-डीजे / लाइट व कैमरा किराए पर',
    subtitle: 'जनरेटर सेट, बड़े कूलर, एसी, पंखे, साउंड सिस्टम, डीजे, रोड लाइट, कैमरा व ड्रोन',
    iconKey: 'speaker',
    order: 5,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-tools-furniture',
    title: '🛠️ मशीनरी / कंस्ट्रक्शन टूल्स / फर्नीचर एवं अन्य सभी किराए का सामान',
    subtitle: 'सेंटरिंग सामान, मिक्सर मशीन, ड्रिल/कटर मशीन, सीढ़ी, फर्नीचर, मेडिकल बेड/ऑक्सीजन व अन्य सामान',
    iconKey: 'wrench',
    order: 6,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_RENTAL_ITEMS: RentalItem[] = [
  {
    id: 'rent-item-demo-1',
    categoryId: 'rent-house-room',
    title: '2 कमरों का साफ-सुथरा मकान (लैट-बाथ व किचन सहित)',
    rentPrice: '₹4,500',
    rentUnit: 'प्रति माह',
    securityDeposit: '₹5,000',
    locationOrWard: 'बड़नगर — स्टेशन रोड / नई आबादी क्षेत्र',
    ownerName: 'बड़नगर प्रॉपर्टी मालिक',
    contactNumber: '9826000000',
    description:
      'परिवार के रहने हेतु 2 कमरे, किचन, स्वतंत्र पानी व बिजली मीटर की सुविधा सहित किराए पर उपलब्ध।',
    isAvailable: true,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-item-demo-2',
    categoryId: 'rent-shop-office',
    title: 'मुख्य मार्ग पर दुकान / ऑफिस हेतु स्पेस उपलब्ध',
    rentPrice: '₹6,000',
    rentUnit: 'प्रति माह',
    securityDeposit: '₹15,000',
    locationOrWard: 'बड़नगर मुख्य बाजार क्षेत्र',
    ownerName: 'स्थानीय दुकान मालिक',
    contactNumber: '9826000000',
    description: 'मेन रोड पर शटर वाली दुकान एवं ऑफिस खोलने के लिए उपयुक्त स्थान।',
    isAvailable: true,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rent-item-demo-3',
    categoryId: 'rent-house-room',
    title: 'सिंगल कमरा (Room / PG) विद्यार्थी या नौकरीपेशा हेतु किराए पर',
    rentPrice: '₹1,800',
    rentUnit: 'प्रति माह',
    securityDeposit: '₹2,000',
    locationOrWard: 'बड़नगर — कॉलेज रोड क्षेत्र',
    ownerName: 'बड़नगर भवन स्वामी',
    contactNumber: '9826000000',
    description: 'सिंगल रूम, स्वच्छ वातावरण, बिजली-पानी सुविधा सहित कम किराए में उपलब्ध।',
    isAvailable: true,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

type PropertyTypeFilter =
  | 'ALL'
  | 'ROOM'
  | 'FLAT'
  | 'SHOP'
  | 'EVENT_TENT'
  | 'VEHICLE_AGRI'
  | 'OTHER_ITEMS';

type RentRangeFilter =
  | 'ALL'
  | 'UNDER_2000'
  | '2000_5000'
  | '5000_10000'
  | 'ABOVE_10000';

const PROPERTY_TYPE_OPTIONS: { id: PropertyTypeFilter; label: string }[] = [
  { id: 'ALL', label: 'सभी प्रकार (All)' },
  { id: 'ROOM', label: '🛏️ कमरा / रूम (Room)' },
  { id: 'FLAT', label: '🏢 फ्लैट / मकान (Flat / House)' },
  { id: 'SHOP', label: '🏪 दुकान / ऑफिस (Shop)' },
  { id: 'EVENT_TENT', label: '⛺ मैरिज गार्डन / टेंट' },
  { id: 'VEHICLE_AGRI', label: '🚜 वाहन / कृषि यंत्र' },
  { id: 'OTHER_ITEMS', label: '🛠️ जनरेटर / मशीनरी व अन्य' },
];

const RENT_RANGE_OPTIONS: { id: RentRangeFilter; label: string }[] = [
  { id: 'ALL', label: 'सभी किराया रेंज (All Rent)' },
  { id: 'UNDER_2000', label: '₹2,000 से कम (Under ₹2,000)' },
  { id: '2000_5000', label: '₹2,000 – ₹5,000' },
  { id: '5000_10000', label: '₹5,000 – ₹10,000' },
  { id: 'ABOVE_10000', label: '₹10,000 से अधिक (₹10,000+)' },
];

const parseNumericRentAmount = (rentStr: string): number | null => {
  if (!rentStr) return null;
  const cleaned = String(rentStr).replace(/,/g, '');
  const match = cleaned.match(/\d+/);
  return match ? Number(match[0]) : null;
};

const buildWhatsAppOwnerUrl = (item: RentalItem): string => {
  const digits = String(item.contactNumber || '').replace(/\D/g, '');
  const phoneWithCountry =
    digits.length === 10
      ? `91${digits}`
      : digits.length > 10
        ? digits
        : `91${digits}`;
  const prefilledText = `नमस्ते ${item.ownerName || ''} जी, मैंने "हम बड़नगर वाले" पोर्टल के रेंटेड प्रॉपर्टी सेक्शन में आपकी लिस्टिंग "${item.title}" (किराया: ${item.rentPrice} ${item.rentUnit || ''}, स्थान: ${item.locationOrWard || 'बड़नगर'}) देखी है। कृपया इसके बारे में जानकारी साझा करें।`;
  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(prefilledText)}`;
};

interface RentalPropertyAndItemsViewProps {
  currentUser: User | null;
  isAdmin?: boolean;
  compactHeader?: boolean;
  onStartSelfListingRental?: (draft: Partial<RentalItem>) => Promise<void>;
  onOpenAuthModal?: () => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

const RENT_UNITS = [
  'प्रति माह (Per Month)',
  'प्रति दिन (Per Day)',
  'प्रति घंटा (Per Hour)',
  'प्रति कार्यक्रम / सीजन (Per Event)',
  'तय अनुसार (Negotiable)',
];

const optimizeRentalImage = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl || typeof window === 'undefined') {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 1100;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const w = Math.max(320, Math.round(img.width * scale));
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
};

export const RentalPropertyAndItemsView: React.FC<RentalPropertyAndItemsViewProps> = ({
  currentUser,
  isAdmin = false,
  compactHeader = false,
  onStartSelfListingRental,
  onOpenAuthModal,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const [categories, setCategories] = useState<RentalCategorySubSection[]>(() => {
    try {
      const saved = localStorage.getItem('barnagar_permanent_rental_categories_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_RENTAL_CATEGORIES;
  });

  const [items, setItems] = useState<RentalItem[]>(() => {
    try {
      const saved = localStorage.getItem('barnagar_permanent_rental_items_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return DEFAULT_RENTAL_ITEMS;
  });

  // CRITICAL: All sub-sections are CLOSED by default so NO rental items are visible out in the open!
  // Only when a user clicks a sub-section does it open.
  const [openSubSections, setOpenSubSections] = useState<Record<string, boolean>>({});
  const [openItemDetails, setOpenItemDetails] = useState<Record<string, boolean>>({});

  // Add / Edit Rental Item Form State
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formCategoryId, setFormCategoryId] = useState<string>(
    DEFAULT_RENTAL_CATEGORIES[0].id
  );
  const [formTitle, setFormTitle] = useState('');
  const [formRentPrice, setFormRentPrice] = useState('');
  const [formRentUnit, setFormRentUnit] = useState(RENT_UNITS[0]);
  const [formDeposit, setFormDeposit] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formOwnerName, setFormOwnerName] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formAltContact, setFormAltContact] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formImages, setFormImages] = useState<string[]>([]);
  const [formAvailable, setFormAvailable] = useState(true);
  const [savingItem, setSavingItem] = useState(false);

  // Admin Add / Edit Sub-Section State (Strictly Admin-Only)
  const [showAdminSubSectionEditor, setShowAdminSubSectionEditor] = useState(false);
  const [showSubSectionForm, setShowSubSectionForm] = useState(false);
  const [editingSubSectionId, setEditingSubSectionId] = useState<string | null>(null);
  const [subTitleInput, setSubTitleInput] = useState('');
  const [subSubtitleInput, setSubSubtitleInput] = useState('');
  const [subIconKeyInput, setSubIconKeyInput] =
    useState<RentalCategorySubSection['iconKey']>('building');
  const [savingSubSection, setSavingSubSection] = useState(false);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  // Editable main section header for Admin
  const {
    title: rentalHeaderTitle,
    subtitle: rentalHeaderSubtitle,
    isEditing: isEditingRentalHeader,
    setIsEditing: setIsEditingRentalHeader,
    saveHeader: saveRentalHeader,
  } = usePermanentSectionHeader('rentals', {
    title: '🏠 किराए पर उपलब्ध',
    subtitle:
      'मकान, दुकान, कमरा, गोदाम, शादी-टेंट, ट्रैक्टर/कृषि यंत्र, वाहन, जनरेटर, साउंड व अन्य सभी किराए पर उपलब्ध प्रॉपर्टी व सामान के सब-सेक्शन। किसी भी सब-सेक्शन पर क्लिक कर खोलने पर ही उसके अन्दर का सामान दिखेगा।',
  });

  // Guard against 5-second background poll clobbering optimistic mutations
  const lastMutationAtRef = useRef<number>(0);

  // Lightbox for viewing item photo full-screen with zoom
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    title: string;
    zoom: number;
  } | null>(null);

  // Search & Filter Bar State (Property Type: room, flat, shop + Rent Range + Keyword)
  const [searchQuery, setSearchQuery] = useState('');
  const [catVisibleLimits, setCatVisibleLimits] = useState<Record<string, number>>({});
  const [selectedPropertyType, setSelectedPropertyType] =
    useState<PropertyTypeFilter>('ALL');
  const [selectedRentRange, setSelectedRentRange] =
    useState<RentRangeFilter>('ALL');

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState(false);

  const showToast = (msg: string, isError = false) => {
    setStatusIsError(isError);
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage(null);
      setStatusIsError(false);
    }, 4500);
  };

  const getAdminActorPayload = () => ({
    adminRole: currentUser?.role || 'CITIZEN',
    adminUsername: currentUser?.username || '',
    adminMobile: currentUser?.mobile || '',
    adminEmail: currentUser?.email || '',
    actorUserId: currentUser?.id || '',
  });

  const getRentalDeletedSet = () => {
    try {
      const raw = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
      if (Array.isArray(raw)) return new Set(raw.map(String));
    } catch {}
    return new Set<string>();
  };

  // Load & sync from server (/api/rentals)
  const fetchRentalsFromServer = async (force = false) => {
    if (!force && Date.now() - lastMutationAtRef.current < 4000) {
      return;
    }
    try {
      const res = await fetch(`/api/rentals?_t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!force && Date.now() - lastMutationAtRef.current < 4000) {
        return;
      }
      if (json.success) {
        const delSet = getRentalDeletedSet();
        if (Array.isArray(json.categories) && json.categories.length > 0) {
          const cleanCats = json.categories.filter(
            (c: RentalCategorySubSection) => c && c.id && !delSet.has(String(c.id))
          );
          if (cleanCats.length > 0) {
            setCategories(cleanCats);
            try {
              localStorage.setItem(
                'barnagar_permanent_rental_categories_v1',
                JSON.stringify(cleanCats)
              );
            } catch {}
          }
        }
        if (Array.isArray(json.items)) {
          const cleanItems = json.items.filter(
            (it: RentalItem) => it && it.id && !delSet.has(String(it.id))
          );
          setItems(cleanItems);
          try {
            localStorage.setItem(
              'barnagar_permanent_rental_items_v1',
              JSON.stringify(cleanItems)
            );
          } catch {}
        }
      }
    } catch {}
  };

  useEffect(() => {
    fetchRentalsFromServer();
    const handleLiveRentalsEvent = (e: Event) => {
      if (Date.now() - lastMutationAtRef.current < 4000) {
        return;
      }
      const detail = (e as CustomEvent).detail;
      if (detail && typeof detail === 'object') {
        const delSet = getRentalDeletedSet();
        if (Array.isArray(detail.categories) && detail.categories.length > 0) {
          const cleanCats = detail.categories.filter(
            (c: RentalCategorySubSection) => c && c.id && !delSet.has(String(c.id))
          );
          if (cleanCats.length > 0) {
            setCategories(cleanCats);
          }
        }
        if (Array.isArray(detail.items)) {
          const cleanItems = detail.items.filter(
            (it: RentalItem) => it && it.id && !delSet.has(String(it.id))
          );
          setItems(cleanItems);
        }
      } else {
        fetchRentalsFromServer();
      }
    };
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchRentalsFromServer();
      }
    };
    window.addEventListener('bn-rentals-live-updated', handleLiveRentalsEvent);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    let cancelled = false;
    let pollTimer: number | null = null;
    const scheduleRentalsPoll = () => {
      if (cancelled) return;
      import('../utils/autoSmoothnessGuard')
        .then(({ getAdaptiveIntervalMs, shouldDeferBackgroundWork }) => {
          if (cancelled) return;
          pollTimer = window.setTimeout(() => {
            if (cancelled) return;
            if (!shouldDeferBackgroundWork()) {
              fetchRentalsFromServer();
            }
            scheduleRentalsPoll();
          }, getAdaptiveIntervalMs(45000));
        })
        .catch(() => {});
    };
    scheduleRentalsPoll();
    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      window.removeEventListener('bn-rentals-live-updated', handleLiveRentalsEvent);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  useEffect(() => {
    setCatVisibleLimits({});
  }, [searchQuery, selectedPropertyType]);

  const persistRentalsState = (
    nextCategories: RentalCategorySubSection[],
    nextItems: RentalItem[]
  ) => {
    const nowTs = Date.now();
    lastMutationAtRef.current = nowTs;
    setCategories(nextCategories);
    setItems(nextItems);
    try {
      localStorage.setItem(
        'barnagar_permanent_rental_categories_v1',
        JSON.stringify(nextCategories)
      );
      localStorage.setItem(
        'barnagar_permanent_rental_items_v1',
        JSON.stringify(nextItems)
      );
      const rawLocks = JSON.parse(localStorage.getItem('bn_admin_lock_timestamps') || '{}');
      const nextLocks = rawLocks && typeof rawLocks === 'object' ? rawLocks : {};
      nextLocks.rentals = nowTs;
      localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(nextLocks));
      if (isAdmin) {
        saveAdminSettingToFirestore(
          'rentalCategories',
          nextCategories,
          currentUser?.fullName || 'सुपर एडमिन',
          nowTs,
          true
        );
      }
      window.dispatchEvent(
        new CustomEvent('bn-rentals-live-updated', {
          detail: { categories: nextCategories, items: nextItems },
        })
      );
    } catch {}
  };

  const persistRentalHalfFilledDraft = (useBeacon = false) => {
    if (editingItemId || isAdmin || !currentUser) return;
    const targetCat = categories.find((c) => c.id === formCategoryId);
    saveAbandonedFormDraft({
      currentUser,
      module: 'rentals',
      stage: 'HALF_FILLED_FORM',
      formData: {
        'किराया श्रेणी': targetCat?.title || formCategoryId,
        'प्रॉपर्टी/सामान का नाम': formTitle,
        'किराया राशि': formRentPrice,
        'किराया इकाई': formRentUnit,
        'सिक्योरिटी डिपॉजिट': formDeposit,
        'पता / वार्ड': formLocation,
        'मालिक का नाम': formOwnerName,
        'मोबाइल नंबर': formContact,
        'वैकल्पिक नंबर': formAltContact,
        'विवरण': formDesc,
        'फोटो संख्या': formImages.length > 0 ? `${formImages.length} फोटो अपलोड` : '',
      },
      ignoreKeysForMeaningfulness: [
        'किराया श्रेणी',
        'किराया इकाई',
        'पता / वार्ड',
        'मालिक का नाम',
        'मोबाइल नंबर',
      ],
      useBeacon,
    });
  };

  useEffect(() => {
    if (!showItemForm || editingItemId || isAdmin || !currentUser) return;
    const timer = setTimeout(() => {
      persistRentalHalfFilledDraft(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [
    showItemForm,
    editingItemId,
    isAdmin,
    currentUser,
    formCategoryId,
    formTitle,
    formRentPrice,
    formRentUnit,
    formDeposit,
    formLocation,
    formOwnerName,
    formContact,
    formAltContact,
    formDesc,
    formImages,
  ]);

  useEffect(() => {
    if (!showItemForm || editingItemId || isAdmin || !currentUser) return;
    const handleUnload = () => persistRentalHalfFilledDraft(true);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [
    showItemForm,
    editingItemId,
    isAdmin,
    currentUser,
    formCategoryId,
    formTitle,
    formRentPrice,
    formRentUnit,
    formDeposit,
    formLocation,
    formOwnerName,
    formContact,
    formAltContact,
    formDesc,
    formImages,
  ]);

  const closeRentalItemForm = () => {
    persistRentalHalfFilledDraft(false);
    setShowItemForm(false);
    setEditingItemId(null);
  };

  const openAddItemForCategory = (catId?: string) => {
    if (!isAdmin && !currentUser) {
      showToast('किराए पर जानकारी जोड़ने के लिए पहले लॉगिन / साइन-अप करें।', true);
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setEditingItemId(null);
    setFormCategoryId(catId || categories[0]?.id || DEFAULT_RENTAL_CATEGORIES[0].id);
    setFormTitle('');
    setFormRentPrice('');
    setFormRentUnit(
      catId === 'rent-house-room' || catId === 'rent-shop-office'
        ? RENT_UNITS[0]
        : RENT_UNITS[1]
    );
    setFormDeposit('');
    setFormLocation(currentUser?.wardLocality || '');
    setFormOwnerName(currentUser?.fullName || '');
    setFormContact(currentUser?.mobile ? String(currentUser.mobile).replace(/\D/g, '').slice(-10) : '');
    setFormAltContact('');
    setFormDesc('');
    setFormImages([]);
    setFormAvailable(true);
    setShowItemForm(true);
  };

  const openEditItemModal = (item: RentalItem) => {
    setEditingItemId(item.id);
    setFormCategoryId(item.categoryId);
    setFormTitle(item.title);
    setFormRentPrice(item.rentPrice);
    setFormRentUnit(item.rentUnit || RENT_UNITS[0]);
    setFormDeposit(item.securityDeposit || '');
    setFormLocation(item.locationOrWard || '');
    setFormOwnerName(item.ownerName || '');
    setFormContact(item.contactNumber || '');
    setFormAltContact(item.alternateContact || '');
    setFormDesc(item.description || '');
    setFormImages(
      Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : item.imageUrl
          ? [item.imageUrl]
          : []
    );
    setFormAvailable(item.isAvailable !== false);
    setShowItemForm(true);
  };

  const handleImageFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const processed = await Promise.all(
      Array.from(fileList).slice(0, 5).map((f) => optimizeRentalImage(f))
    );
    const valid = processed.filter(Boolean);
    setFormImages((prev) => [...prev, ...valid].slice(0, 6));
    e.target.value = '';
  };

  const handleSaveItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin && !editingItemId && !currentUser) {
      showToast('किराए पर जानकारी जोड़ने के लिए पहले लॉगिन / साइन-अप करें।', true);
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    if (!formTitle.trim() || !formContact.trim()) return;
    setSavingItem(true);

    const targetCat = categories.find((c) => c.id === formCategoryId);
    const payload: Partial<RentalItem> = {
      categoryId: formCategoryId,
      categoryTitle: targetCat?.title || '',
      title: formTitle.trim(),
      rentPrice: formRentPrice.trim() || 'तय अनुसार',
      rentUnit: formRentUnit,
      securityDeposit: formDeposit.trim() || undefined,
      locationOrWard: formLocation.trim() || 'बड़नगर',
      ownerName: formOwnerName.trim() || currentUser?.fullName || 'नागरिक',
      contactNumber: formContact.trim(),
      alternateContact: formAltContact.trim() || undefined,
      description: formDesc.trim(),
      images: formImages,
      imageUrl: formImages[0] || undefined,
      isAvailable: formAvailable,
      addedBy: currentUser?.fullName || formOwnerName.trim() || 'नागरिक',
      addedByMobile: currentUser?.mobile || formContact.trim(),
      addedByUsername: currentUser?.username,
      addedByUserId: currentUser?.id,
    };

    try {
      if (editingItemId) {
        const res = await fetch(`/api/rentals/items/${editingItemId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.items)) {
          persistRentalsState(json.categories || categories, json.items);
        } else {
          const nextItems = items.map((it) =>
            it.id === editingItemId
              ? ({ ...it, ...payload, updatedAt: new Date().toISOString() } as RentalItem)
              : it
          );
          persistRentalsState(categories, nextItems);
        }
        showToast('✅ किराए के सामान / प्रॉपर्टी की जानकारी अपडेट कर दी गई है!');
      } else if (!isAdmin && onStartSelfListingRental) {
        await onStartSelfListingRental(payload);
        clearAbandonedFormDraft({
          currentUser,
          module: 'rentals',
          stage: 'HALF_FILLED_FORM',
        });
      } else {
        const res = await fetch('/api/rentals/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.items)) {
          persistRentalsState(json.categories || categories, json.items);
        } else {
          const newItem: RentalItem = {
            id: `rent-item-${Date.now()}`,
            categoryId: formCategoryId,
            categoryTitle: targetCat?.title || '',
            title: payload.title!,
            rentPrice: payload.rentPrice!,
            rentUnit: payload.rentUnit!,
            securityDeposit: payload.securityDeposit,
            locationOrWard: payload.locationOrWard!,
            ownerName: payload.ownerName!,
            contactNumber: payload.contactNumber!,
            alternateContact: payload.alternateContact,
            description: payload.description || '',
            images: formImages,
            imageUrl: formImages[0],
            isAvailable: formAvailable,
            isHidden: false,
            addedBy: payload.addedBy,
            addedByMobile: payload.addedByMobile,
            addedByUsername: payload.addedByUsername,
            addedByUserId: payload.addedByUserId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          persistRentalsState(categories, [newItem, ...items]);
        }
        showToast(
          '✅ आपका सामान / प्रॉपर्टी सब-सेक्शन के अन्दर सुरक्षित जोड़ दिया गया है (क्लिक कर खोलने पर दिखेगा)!'
        );
      }
      setShowItemForm(false);
      setEditingItemId(null);
    } catch (err: any) {
      showToast(err?.message || 'किराया जानकारी सहेजने में समस्या हुई।', true);
    } finally {
      setSavingItem(false);
    }
  };

  // Admin: Toggle Hide / Unhide Item
  const handleToggleHideItem = async (item: RentalItem) => {
    const nextHidden = !item.isHidden;
    const optimistic = items.map((it) =>
      it.id === item.id
        ? { ...it, isHidden: nextHidden, updatedAt: new Date().toISOString() }
        : it
    );
    persistRentalsState(categories, optimistic);
    try {
      const res = await fetch(`/api/rentals/items/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isHidden: nextHidden }),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.items)) {
        persistRentalsState(json.categories || categories, json.items);
      }
    } catch {}
    showToast(
      nextHidden
        ? '🙈 यह सामान / प्रॉपर्टी हाईड (छुपा) कर दी गई है।'
        : '👁️ यह सामान / प्रॉपर्टी अब सभी के लिए अनहाइड (दृश्यमान) कर दी गई है।'
    );
  };

  // Admin: Delete Item
  const handleDeleteItem = async (itemId: string) => {
    const optimistic = items.filter((it) => it.id !== itemId);
    persistRentalsState(categories, optimistic);
    try {
      const res = await fetch(`/api/rentals/items/${itemId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.items)) {
        persistRentalsState(json.categories || categories, json.items);
      }
    } catch {}
    showToast('🗑️ किराए का सामान / प्रॉपर्टी स्थायी रूप से डिलीट कर दी गई है।');
  };

  const openSubSectionEditorFor = (cat: RentalCategorySubSection) => {
    if (!isAdmin) return;
    setShowSubSectionForm(false);
    setConfirmDeleteSubId(null);
    setEditingSubSectionId(cat.id);
    setSubTitleInput(cat.title);
    setSubSubtitleInput(cat.subtitle || '');
    setSubIconKeyInput(cat.iconKey || 'building');
  };

  // Admin-Only: Add / Edit Sub-Section
  const handleSaveSubSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      showToast('❌ केवल एडमिन ही किराया सब-सेक्शन का नाम व विवरण बदल सकते हैं।', true);
      return;
    }
    if (!subTitleInput.trim()) {
      showToast('❌ सब-सेक्शन का नाम दर्ज करना अनिवार्य है।', true);
      return;
    }
    setSavingSubSection(true);
    lastMutationAtRef.current = Date.now();
    try {
      if (editingSubSectionId) {
        const res = await fetch(`/api/rentals/categories/${editingSubSectionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: subTitleInput.trim(),
            subtitle: subSubtitleInput.trim(),
            iconKey: subIconKeyInput || 'building',
            ...getAdminActorPayload(),
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(
            json.message || '❌ सब-सेक्शन अपडेट करने में त्रुटि हुई।',
            true
          );
          return;
        }
        if (Array.isArray(json.categories)) {
          persistRentalsState(json.categories, json.items || items);
        } else {
          const nextCats = categories.map((c) =>
            c.id === editingSubSectionId
              ? {
                  ...c,
                  title: subTitleInput.trim(),
                  subtitle: subSubtitleInput.trim(),
                  iconKey: subIconKeyInput || c.iconKey || 'building',
                  updatedAt: new Date().toISOString(),
                }
              : c
          );
          persistRentalsState(nextCats, items);
        }
        showToast('✅ किराया सब-सेक्शन का नाम व विवरण सफलतापूर्वक अपडेट हो गया है!');
      } else {
        const res = await fetch('/api/rentals/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: subTitleInput.trim(),
            subtitle: subSubtitleInput.trim(),
            iconKey: subIconKeyInput || 'building',
            ...getAdminActorPayload(),
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || '❌ नया सब-सेक्शन बनाने में त्रुटि हुई।', true);
          return;
        }
        if (Array.isArray(json.categories)) {
          persistRentalsState(json.categories, json.items || items);
        } else {
          const newCat: RentalCategorySubSection = {
            id: `rent-cat-${Date.now()}`,
            title: subTitleInput.trim(),
            subtitle: subSubtitleInput.trim(),
            iconKey: subIconKeyInput || 'building',
            order: categories.length,
            isHidden: false,
            createdAt: new Date().toISOString(),
          };
          persistRentalsState([...categories, newCat], items);
        }
        showToast('✅ नया रेंटल सब-सेक्शन जोड़ दिया गया है!');
      }
      setShowSubSectionForm(false);
      setEditingSubSectionId(null);
      setSubTitleInput('');
      setSubSubtitleInput('');
      setSubIconKeyInput('building');
    } catch {
      showToast('❌ सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।', true);
    } finally {
      setSavingSubSection(false);
    }
  };

  // Admin-Only: Move Sub-Section Up or Down
  const handleMoveSubSection = async (catId: string, dir: 'UP' | 'DOWN') => {
    if (!isAdmin) return;
    const sorted = [...categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const idx = sorted.findIndex((c) => c.id === catId);
    if (idx === -1) return;
    const targetIdx = dir === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const swapped = [...sorted];
    [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
    const orderedIds = swapped.map((c) => c.id);
    const prevCats = categories;
    const reordered = swapped.map((c, order) => ({ ...c, order }));
    persistRentalsState(reordered, items);
    try {
      const res = await fetch('/api/rentals/categories/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds, ...getAdminActorPayload() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        persistRentalsState(prevCats, items);
        showToast(json.message || '❌ क्रम बदलने में त्रुटि हुई।', true);
        return;
      }
      if (Array.isArray(json.categories)) {
        persistRentalsState(json.categories, json.items || items);
      }
      showToast('✅ सब-सेक्शन क्रम अपडेट कर दिया गया है!');
    } catch {
      persistRentalsState(prevCats, items);
      showToast('❌ सर्वर से संपर्क नहीं हो सका।', true);
    }
  };

  // Admin-Only: Toggle Hide / Unhide Sub-Section
  const handleToggleHideSubSection = async (cat: RentalCategorySubSection) => {
    if (!isAdmin) return;
    const nextHidden = !cat.isHidden;
    const prevCats = categories;
    const nextCats = categories.map((c) =>
      c.id === cat.id
        ? { ...c, isHidden: nextHidden, updatedAt: new Date().toISOString() }
        : c
    );
    persistRentalsState(nextCats, items);
    try {
      const res = await fetch(`/api/rentals/categories/${cat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isHidden: nextHidden, ...getAdminActorPayload() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        persistRentalsState(prevCats, items);
        showToast(json.message || '❌ स्थिति बदलने में त्रुटि हुई।', true);
        return;
      }
      if (Array.isArray(json.categories)) {
        persistRentalsState(json.categories, json.items || items);
      }
      showToast(
        nextHidden
          ? '🙈 यह सब-सेक्शन हाईड कर दिया गया है।'
          : '👁️ यह सब-सेक्शन अब अनहाइड (दिखाया) कर दिया गया है।'
      );
    } catch {
      persistRentalsState(prevCats, items);
      showToast('❌ सर्वर से संपर्क नहीं हो सका।', true);
    }
  };

  // Admin-Only: Delete Sub-Section
  const handleDeleteSubSection = async (catId: string) => {
    if (!isAdmin) return;
    const prevCats = categories;
    const prevItems = items;
    const nextCats = categories.filter((c) => c.id !== catId);
    const nextItems = items.filter((it) => it.categoryId !== catId);
    setConfirmDeleteSubId(null);
    if (editingSubSectionId === catId) {
      setEditingSubSectionId(null);
    }
    persistRentalsState(nextCats, nextItems);
    try {
      const res = await fetch(`/api/rentals/categories/${catId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getAdminActorPayload()),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        persistRentalsState(prevCats, prevItems);
        showToast(json.message || '❌ सब-सेक्शन हटाने में त्रुटि हुई।', true);
        return;
      }
      if (Array.isArray(json.categories)) {
        persistRentalsState(json.categories, json.items || nextItems);
      }
      showToast('🗑️ रेंटल सब-सेक्शन डिलीट कर दिया गया है।');
    } catch {
      persistRentalsState(prevCats, prevItems);
      showToast('❌ सर्वर से संपर्क नहीं हो सका।', true);
    }
  };

  const renderCategoryIcon = (iconKey?: string) => {
    switch (iconKey) {
      case 'home':
        return <Home className="w-5 h-5 text-emerald-700 shrink-0" />;
      case 'store':
        return <Store className="w-5 h-5 text-blue-700 shrink-0" />;
      case 'tent':
        return <Tent className="w-5 h-5 text-amber-700 shrink-0" />;
      case 'truck':
        return <Truck className="w-5 h-5 text-orange-700 shrink-0" />;
      case 'speaker':
        return <Speaker className="w-5 h-5 text-purple-700 shrink-0" />;
      case 'wrench':
        return <Wrench className="w-5 h-5 text-rose-700 shrink-0" />;
      default:
        return <Building2 className="w-5 h-5 text-indigo-700 shrink-0" />;
    }
  };

  const renderPropertyFilterIcon = (typeId: PropertyTypeFilter, active: boolean) => {
    const iconCls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-emerald-700'}`;
    switch (typeId) {
      case 'ROOM':
        return <BedDouble className={iconCls} />;
      case 'FLAT':
        return <Building2 className={iconCls} />;
      case 'SHOP':
        return <Store className={iconCls} />;
      case 'EVENT_TENT':
        return <Tent className={iconCls} />;
      case 'VEHICLE_AGRI':
        return <Truck className={iconCls} />;
      case 'OTHER_ITEMS':
        return <Wrench className={iconCls} />;
      default:
        return <Home className={iconCls} />;
    }
  };

  const getRentalItemPropertyTypeMeta = (
    item: RentalItem,
    cat?: RentalCategorySubSection
  ) => {
    const text = `${item.title} ${item.description || ''} ${item.categoryTitle || ''} ${cat?.title || ''}`.toLowerCase();

    const isShop =
      item.categoryId === 'rent-shop-office' ||
      text.includes('दुकान') ||
      text.includes('shop') ||
      text.includes('ऑफिस') ||
      text.includes('office') ||
      text.includes('गोदाम') ||
      text.includes('godown') ||
      text.includes('शोरूम') ||
      text.includes('showroom');

    if (isShop) {
      return {
        typeKey: 'shop',
        label: 'दुकान / ऑफिस (Shop)',
        Icon: Store,
        badgeClass: 'bg-amber-50 text-amber-950 border-amber-300',
        iconBoxClass: 'bg-amber-100 text-amber-800 border-amber-300',
      };
    }

    const isRoom =
      text.includes('कमरा') ||
      text.includes('कमरों') ||
      text.includes('रूम') ||
      text.includes('room') ||
      text.includes('पीजी') ||
      text.includes('pg') ||
      text.includes('हॉस्टल') ||
      text.includes('hostel') ||
      text.includes('सिंगल');

    const isFlatOrHouse =
      text.includes('फ्लैट') ||
      text.includes('flat') ||
      text.includes('bhk') ||
      text.includes('मकान') ||
      text.includes('घर') ||
      text.includes('house') ||
      text.includes('भवन');

    if (isRoom && !text.includes('bhk') && !text.includes('फ्लैट') && !text.includes('flat')) {
      return {
        typeKey: 'room',
        label: 'कमरा / रूम (Room)',
        Icon: BedDouble,
        badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
        iconBoxClass: 'bg-sky-100 text-sky-700 border-sky-300',
      };
    }

    if (isFlatOrHouse || item.categoryId === 'rent-house-room') {
      return {
        typeKey: 'flat',
        label: 'फ्लैट / मकान (Flat)',
        Icon: Building2,
        badgeClass: 'bg-indigo-50 text-indigo-900 border-indigo-300',
        iconBoxClass: 'bg-indigo-100 text-indigo-700 border-indigo-300',
      };
    }

    if (item.categoryId === 'rent-event-tent') {
      return {
        typeKey: 'event',
        label: 'टेंट / गार्डन (Event)',
        Icon: Tent,
        badgeClass: 'bg-purple-50 text-purple-900 border-purple-300',
        iconBoxClass: 'bg-purple-100 text-purple-700 border-purple-300',
      };
    }

    if (
      item.categoryId === 'rent-tractor-agri' ||
      item.categoryId === 'rent-vehicles'
    ) {
      return {
        typeKey: 'vehicle',
        label: 'वाहन / कृषि (Vehicle)',
        Icon: Truck,
        badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
        iconBoxClass: 'bg-orange-100 text-orange-700 border-orange-300',
      };
    }

    if (item.categoryId === 'rent-electronics-dj') {
      return {
        typeKey: 'electronics',
        label: 'इलेक्ट्रॉनिक्स / साउंड',
        Icon: Speaker,
        badgeClass: 'bg-fuchsia-50 text-fuchsia-900 border-fuchsia-300',
        iconBoxClass: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-300',
      };
    }

    return {
      typeKey: 'equipment',
      label: 'मशीनरी / सामान',
      Icon: Wrench,
      badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
      iconBoxClass: 'bg-rose-100 text-rose-700 border-rose-300',
    };
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedPropertyType !== 'ALL' ||
    selectedRentRange !== 'ALL';

  const matchesRentalFilters = (
    item: RentalItem,
    cat?: RentalCategorySubSection
  ): boolean => {
    // 1. Keyword Search Filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = `${item.title} ${item.locationOrWard || ''} ${item.ownerName || ''} ${item.description || ''} ${item.rentPrice || ''} ${cat?.title || ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    // 2. Property Type Filter (room, flat, shop, etc.)
    if (selectedPropertyType !== 'ALL') {
      const text = `${item.title} ${item.description || ''} ${item.categoryTitle || ''}`.toLowerCase();
      if (selectedPropertyType === 'ROOM') {
        const isRoomMatch =
          text.includes('कमरा') ||
          text.includes('कमरों') ||
          text.includes('रूम') ||
          text.includes('room') ||
          text.includes('पीजी') ||
          text.includes('pg') ||
          text.includes('हॉस्टल') ||
          text.includes('hostel') ||
          text.includes('सिंगल');
        if (!isRoomMatch) return false;
      } else if (selectedPropertyType === 'FLAT') {
        const isFlatOrHouseMatch =
          text.includes('फ्लैट') ||
          text.includes('flat') ||
          text.includes('bhk') ||
          text.includes('मकान') ||
          text.includes('घर') ||
          text.includes('house') ||
          text.includes('भवन');
        if (!isFlatOrHouseMatch && item.categoryId !== 'rent-house-room') return false;
        if (
          !isFlatOrHouseMatch &&
          (text.includes('सिंगल कमरा') || text.includes('single room'))
        ) {
          return false;
        }
      } else if (selectedPropertyType === 'SHOP') {
        const isShopMatch =
          item.categoryId === 'rent-shop-office' ||
          text.includes('दुकान') ||
          text.includes('shop') ||
          text.includes('ऑफिस') ||
          text.includes('office') ||
          text.includes('गोदाम') ||
          text.includes('godown') ||
          text.includes('शोरूम') ||
          text.includes('showroom');
        if (!isShopMatch) return false;
      } else if (selectedPropertyType === 'EVENT_TENT') {
        if (item.categoryId !== 'rent-event-tent') return false;
      } else if (selectedPropertyType === 'VEHICLE_AGRI') {
        if (
          item.categoryId !== 'rent-tractor-agri' &&
          item.categoryId !== 'rent-vehicles'
        ) {
          return false;
        }
      } else if (selectedPropertyType === 'OTHER_ITEMS') {
        if (
          item.categoryId !== 'rent-electronics-dj' &&
          item.categoryId !== 'rent-tools-furniture'
        ) {
          return false;
        }
      }
    }

    // 3. Rent Range Filter
    if (selectedRentRange !== 'ALL') {
      const numericRent = parseNumericRentAmount(item.rentPrice);
      if (numericRent === null) return false;
      if (selectedRentRange === 'UNDER_2000' && numericRent >= 2000) return false;
      if (
        selectedRentRange === '2000_5000' &&
        (numericRent < 2000 || numericRent > 5000)
      ) {
        return false;
      }
      if (
        selectedRentRange === '5000_10000' &&
        (numericRent < 5000 || numericRent > 10000)
      ) {
        return false;
      }
      if (selectedRentRange === 'ABOVE_10000' && numericRent <= 10000) {
        return false;
      }
    }

    return true;
  };

  const visibleCategories = [...categories]
    .filter((c) => isAdmin || !c.isHidden)
    .filter((c) => {
      if (selectedPropertyType === 'ROOM' || selectedPropertyType === 'FLAT') {
        return (
          c.id === 'rent-house-room' ||
          items.some(
            (it) =>
              it.categoryId === c.id &&
              (isAdmin || !it.isHidden) &&
              matchesRentalFilters(it, c)
          )
        );
      }
      if (selectedPropertyType === 'SHOP') {
        return (
          c.id === 'rent-shop-office' ||
          items.some(
            (it) =>
              it.categoryId === c.id &&
              (isAdmin || !it.isHidden) &&
              matchesRentalFilters(it, c)
          )
        );
      }
      if (selectedPropertyType === 'EVENT_TENT') {
        return c.id === 'rent-event-tent';
      }
      if (selectedPropertyType === 'VEHICLE_AGRI') {
        return c.id === 'rent-tractor-agri' || c.id === 'rent-vehicles';
      }
      if (selectedPropertyType === 'OTHER_ITEMS') {
        return c.id === 'rent-electronics-dj' || c.id === 'rent-tools-furniture';
      }
      return true;
    })
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const totalMatchingItemsCount = items.filter((it) => {
    if (!isAdmin && it.isHidden) return false;
    const cat = categories.find((c) => c.id === it.categoryId);
    if (!isAdmin && cat?.isHidden) return false;
    return matchesRentalFilters(it, cat);
  }).length;

  return (
    <div id="rental-property-container" className="space-y-4">
      {/* Header Banner */}
      <div
        className={`rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-800 to-[#1e3a8a] text-white ${
          compactHeader ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
        } shadow-md border border-emerald-700/60`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-black">
              <Building2 className="w-3.5 h-3.5" />
              <span>बड़नगर — किराए पर उपलब्ध पटल</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-2xl font-black tracking-tight">
                {rentalHeaderTitle}
              </h2>
              {isAdmin && (
                <SectionHeaderEditButton
                  isEditing={isEditingRentalHeader}
                  onToggle={() => setIsEditingRentalHeader((p) => !p)}
                />
              )}
            </div>
            <p className="text-xs text-emerald-100/90 max-w-2xl">
              {rentalHeaderSubtitle}
            </p>
            {isAdmin && isEditingRentalHeader && (
              <InlineSectionHeaderEditor
                initialTitle={rentalHeaderTitle}
                initialSubtitle={rentalHeaderSubtitle}
                hasBadge={false}
                onSave={saveRentalHeader}
                onCancel={() => setIsEditingRentalHeader(false)}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openAddItemForCategory()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {isAdmin || currentUser
                  ? '+ किराए पर प्रॉपर्टी / सामान डालें'
                  : 'लॉगिन कर किराए पर प्रॉपर्टी / सामान डालें'}
              </span>
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminSubSectionEditor((prev) => !prev);
                    setShowSubSectionForm(false);
                    setConfirmDeleteSubId(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-black transition cursor-pointer ${
                    showAdminSubSectionEditor
                      ? 'bg-white text-emerald-950 border-white shadow-sm'
                      : 'bg-white/15 hover:bg-white/25 text-white border-white/30'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>सब-सेक्शन एडिटर (Admin)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingSubSectionId(null);
                    setSubTitleInput('');
                    setSubSubtitleInput('');
                    setSubIconKeyInput('building');
                    setShowSubSectionForm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-black transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ नया रेंट सब-सेक्शन बनाएं (Admin)</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Status Toast */}
      {statusMessage && (
        <div
          className={`p-3 rounded-xl border-2 text-xs sm:text-sm font-black flex items-center justify-between gap-2 shadow-2xs ${
            statusIsError
              ? 'bg-rose-50 border-rose-400 text-rose-950'
              : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
              setStatusIsError(false);
            }}
            className="opacity-75 hover:opacity-100 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DEDICATED ADMIN-ONLY RENTAL SUB-SECTION EDITOR PANEL */}
      {isAdmin && showAdminSubSectionEditor && (
        <div
          id="admin-rental-subsection-editor"
          className="bg-amber-50/95 border-2 border-amber-500 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-amber-950 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0" />
                <span>एडमिन-ओनली किराया सब-सेक्शन एडिटर</span>
              </h3>
              <p className="text-[11px] sm:text-xs font-semibold text-amber-900/90 mt-0.5">
                यहाँ से केवल एडमिन किसी भी किराया सब-सेक्शन का नाम, विवरण (Description), आइकॉन, क्रम और दृश्यता बदल सकते हैं।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingSubSectionId(null);
                  setSubTitleInput('');
                  setSubSubtitleInput('');
                  setSubIconKeyInput('building');
                  setShowSubSectionForm(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>नया सब-सेक्शन</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAdminSubSectionEditor(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-amber-300 text-xs font-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>बंद करें</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {[...categories]
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
              .map((cat, idx, arr) => {
                const isEditingThis = editingSubSectionId === cat.id;
                const catItemCount = items.filter((it) => it.categoryId === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className={`rounded-xl border-2 p-3 sm:p-3.5 transition ${
                      isEditingThis
                        ? 'bg-white border-blue-600 shadow-sm'
                        : cat.isHidden
                          ? 'bg-rose-50/70 border-rose-300'
                          : 'bg-white border-amber-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                          {renderCategoryIcon(cat.iconKey)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-black text-slate-900">
                              {idx + 1}. {cat.title}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                              {catItemCount} प्रविष्टियाँ
                            </span>
                            {cat.isHidden && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                                हाईड है
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                            {cat.subtitle || 'विवरण अभी खाली है — एडिट कर विवरण लिखें।'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveSubSection(cat.id, 'UP')}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-800 border border-slate-300 cursor-pointer"
                          title="ऊपर करें"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => handleMoveSubSection(cat.id, 'DOWN')}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-800 border border-slate-300 cursor-pointer"
                          title="नीचे करें"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingThis) {
                              setEditingSubSectionId(null);
                            } else {
                              openSubSectionEditorFor(cat);
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-black cursor-pointer ${
                            isEditingThis
                              ? 'bg-blue-700 text-white border-blue-800'
                              : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isEditingThis ? 'बंद करें' : 'नाम व विवरण एडिट करें'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleHideSubSection(cat)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            cat.isHidden
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                          title={cat.isHidden ? 'पब्लिक को दिखाएं' : 'पब्लिक से छुपाएं'}
                        >
                          {cat.isHidden ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {confirmDeleteSubId === cat.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteSubSection(cat.id)}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black cursor-pointer"
                            >
                              पक्का हटाएं
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSubId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
                            >
                              नहीं
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSubId(cat.id)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                            title="सब-सेक्शन डिलीट करें"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditingThis && (
                      <form
                        onSubmit={handleSaveSubSectionSubmit}
                        className="mt-3 pt-3 border-t border-slate-200 space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-black text-slate-800 mb-1">
                              सब-सेक्शन का नाम (Title) *
                            </label>
                            <input
                              type="text"
                              required
                              value={subTitleInput}
                              onChange={(e) => setSubTitleInput(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-xl border-2 border-blue-300 focus:border-blue-600 focus:outline-none bg-white font-bold text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-black text-slate-800 mb-1">
                              आइकॉन (Icon)
                            </label>
                            <select
                              value={subIconKeyInput || 'building'}
                              onChange={(e) =>
                                setSubIconKeyInput(
                                  e.target.value as RentalCategorySubSection['iconKey']
                                )
                              }
                              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
                            >
                              <option value="home">🏠 मकान / कमरा / फ्लैट</option>
                              <option value="store">🏪 दुकान / ऑफिस / गोदाम</option>
                              <option value="tent">⛺ टेंट / मैरिज गार्डन</option>
                              <option value="truck">🚜 वाहन / ट्रैक्टर</option>
                              <option value="speaker">🔊 साउंड / डीजे / लाइट</option>
                              <option value="wrench">🛠️ मशीनरी / उपकरण</option>
                              <option value="building">🏢 अन्य प्रॉपर्टी / सेवा</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-black text-slate-800 mb-1">
                            सब-सेक्शन विवरण (Description — नागरिकों को सब-सेक्शन के नीचे दिखेगा)
                          </label>
                          <textarea
                            rows={2}
                            value={subSubtitleInput}
                            onChange={(e) => setSubSubtitleInput(e.target.value)}
                            placeholder="इस किराया श्रेणी में क्या-क्या शामिल है उसका स्पष्ट विवरण लिखें..."
                            className="w-full text-xs p-2.5 rounded-xl border-2 border-slate-300 focus:border-blue-600 focus:outline-none bg-white text-slate-900"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSubSectionId(null)}
                            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            रद्द करें
                          </button>
                          <button
                            type="submit"
                            disabled={savingSubSection}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {savingSubSection ? 'सेव हो रहा है...' : 'बदलाव सेव करें'}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Admin New Sub-Section Creation Form */}
      {isAdmin && showSubSectionForm && !editingSubSectionId && (
        <form
          onSubmit={handleSaveSubSectionSubmit}
          className="bg-amber-50/90 border-2 border-amber-400 rounded-2xl p-4 space-y-3 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-amber-200 pb-2">
            <h3 className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              <span>➕ नया रेंटल सब-सेक्शन जोड़ें (केवल एडमिन)</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowSubSectionForm(false);
                setEditingSubSectionId(null);
              }}
              className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                सब-सेक्शन का नाम *
              </label>
              <input
                type="text"
                required
                value={subTitleInput}
                onChange={(e) => setSubTitleInput(e.target.value)}
                placeholder="उदा. 🏥 मेडिकल उपकरण व बेड किराए पर"
                className="w-full text-xs p-2.5 rounded-xl border border-amber-400 bg-white font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                सब-सेक्शन आइकॉन (Icon)
              </label>
              <select
                value={subIconKeyInput || 'building'}
                onChange={(e) =>
                  setSubIconKeyInput(e.target.value as RentalCategorySubSection['iconKey'])
                }
                className="w-full text-xs p-2.5 rounded-xl border border-amber-300 bg-white font-bold text-slate-900"
              >
                <option value="home">🏠 मकान / कमरा / फ्लैट</option>
                <option value="store">🏪 दुकान / ऑफिस / गोदाम</option>
                <option value="tent">⛺ टेंट / मैरिज गार्डन</option>
                <option value="truck">🚜 वाहन / ट्रैक्टर</option>
                <option value="speaker">🔊 साउंड / डीजे / लाइट</option>
                <option value="wrench">🛠️ मशीनरी / उपकरण</option>
                <option value="building">🏢 अन्य प्रॉपर्टी / सेवा</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                सब-सेक्शन विवरण (इसमें क्या-क्या किराए पर दे सकते हैं)
              </label>
              <textarea
                rows={2}
                value={subSubtitleInput}
                onChange={(e) => setSubSubtitleInput(e.target.value)}
                placeholder="उदा. ऑक्सीजन कंसंट्रेटर, व्हीलचेयर, हॉस्पिटल बेड आदि"
                className="w-full text-xs p-2.5 rounded-xl border border-amber-300 bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowSubSectionForm(false);
                setEditingSubSectionId(null);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={savingSubSection}
              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
            >
              {savingSubSection ? 'सेव हो रहा है...' : 'सब-सेक्शन सेव करें'}
            </button>
          </div>
        </form>
      )}

      {/* Add / Edit Rental Property or Item Form */}
      {showItemForm && (
        <form
          onSubmit={handleSaveItemSubmit}
          className="bg-white border-2 border-emerald-500 rounded-2xl p-4 sm:p-5 space-y-4 shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                {editingItemId
                  ? '✏️ किराए की प्रॉपर्टी / सामान एडिट करें'
                  : '➕ किराए पर देने के लिए प्रॉपर्टी या सामान जोड़ें'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {!isAdmin && !editingItemId
                  ? 'चरण 1 / 2 • जानकारी सबमिट करने के बाद आप व्यक्तिगत सहयोग फॉर्म पर पहुंचेंगे — एडमिन अप्रूवल के बाद यह लाइव दिखेगा।'
                  : 'यहाँ डाला गया सामान बाहर ओपन में नहीं दिखेगा — केवल चुने गए सब-सेक्शन को क्लिक कर खोलने पर ही दिखेगा।'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeRentalItemForm}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-[11px] font-black text-emerald-950 mb-1">
                1. किस रेंट सब-सेक्शन में डालना है? *
              </label>
              <select
                value={formCategoryId}
                onChange={(e) => setFormCategoryId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border-2 border-emerald-400 bg-emerald-50/40 font-black text-slate-900"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                2. प्रॉपर्टी या सामान का नाम / शीर्षक *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="उदा. 2BHK मकान किराए पर / मुख्य बाजार में दुकान / ट्रैक्टर रोटावेटर / जनरेटर सेट"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                3. किराया राशि (Rent Amount) *
              </label>
              <input
                type="text"
                required
                value={formRentPrice}
                onChange={(e) => setFormRentPrice(e.target.value)}
                placeholder="उदा. ₹5,000 या ₹500"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                4. किराए की अवधि (प्रति माह / प्रति दिन)
              </label>
              <select
                value={formRentUnit}
                onChange={(e) => setFormRentUnit(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white"
              >
                {RENT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                5. सिक्योरिटी जमा / एडवांस (वैकल्पिक)
              </label>
              <input
                type="text"
                value={formDeposit}
                onChange={(e) => setFormDeposit(e.target.value)}
                placeholder="उदा. ₹10,000 या कोई नहीं"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                6. मालिक / देने वाले का नाम *
              </label>
              <input
                type="text"
                required
                value={formOwnerName}
                onChange={(e) => setFormOwnerName(e.target.value)}
                placeholder="आपका नाम"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                7. संपर्क मोबाइल नंबर *
              </label>
              <input
                type="tel"
                required
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                placeholder="10 अंकों का मोबाइल नंबर"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-800 mb-1">
                8. पता / वार्ड / मोहल्ला (बड़नगर) *
              </label>
              <input
                type="text"
                required
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder="उदा. स्टेशन रोड, वार्ड क्र. 5, बड़नगर"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-800 mb-1">
              9. प्रॉपर्टी / सामान का पूरा विवरण व शर्तें
            </label>
            <textarea
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="सामान या प्रॉपर्टी की स्थिति, सुविधाएं व शर्तें लिखें..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 text-slate-900"
            />
          </div>

          {/* Photo Upload */}
          <div className="space-y-2">
            <label className="block text-[11px] font-black text-slate-800">
              10. प्रॉपर्टी / सामान की फोटो जोड़ें (वैकल्पिक — सब-सेक्शन खोलने पर ही दिखेगी)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-950 text-xs font-black cursor-pointer">
                <Upload className="w-4 h-4 text-emerald-700" />
                <span>गैलरी से फोटो चुनें</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageFilesUpload}
                  className="hidden"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formAvailable}
                  onChange={(e) => setFormAvailable(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>अभी किराए के लिए उपलब्ध है</span>
              </label>
            </div>

            {formImages.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-1">
                {formImages.map((imgUrl, i) => (
                  <div
                    key={i}
                    className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-300 shrink-0 bg-slate-50"
                  >
                    <img
                      src={sanitizeImageSrc(imgUrl)}
                      alt={`Rental ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute top-1 right-1 p-0.5 rounded-full bg-rose-600 text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={closeRentalItemForm}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={savingItem}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>
                {savingItem
                  ? 'सेव हो रहा है...'
                  : editingItemId
                    ? 'अपडेट सेव करें'
                    : 'सब-सेक्शन में सेव करें'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar (Filter by Property Type: Room, Flat, Shop & Rent Range) */}
      <div className="bg-white border-2 border-emerald-200 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-950">
            <SlidersHorizontal className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>प्रॉपर्टी के प्रकार (Room, Flat, Shop) एवं किराए (Rent Range) के अनुसार खोजें व फ़िल्टर करें</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black">
              {totalMatchingItemsCount} प्रॉपर्टी / सामान उपलब्ध
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedPropertyType('ALL');
                  setSelectedRentRange('ALL');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-black cursor-pointer transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>फ़िल्टर रीसेट करें</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Property Type Pills (Room, Flat, Shop, etc.) */}
        {(() => {
          const allOpt = PROPERTY_TYPE_OPTIONS.find((o) => o.id === 'ALL');
          const controllableOpts = orderSubSectionItems(
            PROPERTY_TYPE_OPTIONS.filter((o) => o.id !== 'ALL').map((o) => ({
              ...o,
              subId: `rental_pt:${o.id}`,
              origId: o.id,
              id: `rental_pt:${o.id}`,
            })),
            subSectionOrder
          );
          const visibleOpts = controllableOpts.filter(
            (o) => !hiddenSubSections.includes(o.subId)
          );
          const hiddenRentalPtCount = controllableOpts.filter((o) =>
            hiddenSubSections.includes(o.subId)
          ).length;

          return (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-1 min-w-0">
                  {allOpt && (
                    <button
                      type="button"
                      onClick={() => setSelectedPropertyType('ALL')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition cursor-pointer shrink-0 ${
                        selectedPropertyType === 'ALL'
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                          : 'bg-slate-50 hover:bg-emerald-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      {renderPropertyFilterIcon('ALL', selectedPropertyType === 'ALL')}
                      <span>{allOpt.label}</span>
                    </button>
                  )}
                  {visibleOpts.map((opt) => {
                    const active = selectedPropertyType === opt.origId;
                    return (
                      <button
                        key={opt.subId}
                        type="button"
                        onClick={() => setSelectedPropertyType(opt.origId)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition cursor-pointer shrink-0 ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                            : 'bg-slate-50 hover:bg-emerald-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        {renderPropertyFilterIcon(opt.origId, active)}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                  <InlineSubSectionBarTrigger
                    hiddenCount={hiddenRentalPtCount}
                    isOpen={showSubBarControls}
                    onClick={() => setShowSubBarControls((prev) => !prev)}
                  />
                )}
              </div>

              {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                <InlineSubSectionBarControls
                  title="किराए पर उपलब्ध — लेफ्ट-राइट प्रॉपर्टी लाइन आगे-पीछे व हाइड (Admin)"
                  items={controllableOpts.map((o) => ({ id: o.subId, label: o.label }))}
                  hiddenSubSections={hiddenSubSections}
                  onToggleHidden={(subId) => {
                    if (
                      selectedPropertyType !== 'ALL' &&
                      `rental_pt:${selectedPropertyType}` === subId &&
                      !hiddenSubSections.includes(subId)
                    ) {
                      setSelectedPropertyType('ALL');
                    }
                    onToggleSubSectionHidden?.(subId);
                  }}
                  onMoveOrder={onUpdateSubSectionOrder}
                  isOpen={showSubBarControls}
                  onClose={() => setShowSubBarControls(false)}
                />
              )}
            </div>
          );
        })()}

        {/* Search Input + Property Type Dropdown + Rent Range Dropdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Keyword Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="खोजें: कमरा, फ्लैट, दुकान, मोहल्ला..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 focus:border-emerald-600 focus:outline-none text-xs font-bold text-slate-900 bg-slate-50/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Property Type Select (Room, Flat, Shop) */}
          <div>
            <select
              value={selectedPropertyType}
              onChange={(e) =>
                setSelectedPropertyType(e.target.value as PropertyTypeFilter)
              }
              aria-label="प्रॉपर्टी प्रकार चुनें (Property Type)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-emerald-600 focus:outline-none text-xs font-black text-slate-900 bg-white cursor-pointer"
            >
              {PROPERTY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  प्रॉपर्टी प्रकार: {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Rent Range Select */}
          <div className="relative">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedRentRange}
              onChange={(e) =>
                setSelectedRentRange(e.target.value as RentRangeFilter)
              }
              aria-label="किराया रेंज चुनें (Rent Range)"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 focus:border-emerald-600 focus:outline-none text-xs font-black text-slate-900 bg-white cursor-pointer"
            >
              {RENT_RANGE_OPTIONS.map((rng) => (
                <option key={rng.id} value={rng.id}>
                  किराया: {rng.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Privacy Notice Banner */}
      <div className="bg-amber-50/90 border border-amber-300 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-950">
        <div className="flex items-center gap-2 font-bold">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            इसमें डाले गए मकान, दुकान या किराए के सामान बाहर ओपन में नहीं दिखते हैं — जिस श्रेणी का सामान देखना हो, उस सब-सेक्शन पर <strong>क्लिक कर खोलें</strong>।
          </span>
        </div>
        {Object.values(openSubSections).some(Boolean) && (
          <button
            type="button"
            onClick={() => setOpenSubSections({})}
            className="px-2.5 py-1 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-amber-950 text-[11px] font-black shrink-0 cursor-pointer"
          >
            सभी बंद करें
          </button>
        )}
      </div>

      {/* COLLAPSED-BY-DEFAULT RENTAL SUB-SECTIONS LIST */}
      <div className="space-y-3">
        {visibleCategories.map((cat) => {
          const isOpen = Boolean(openSubSections[cat.id]);
          const categoryItems = items.filter(
            (it) =>
              it.categoryId === cat.id &&
              (!it.approvalStatus || it.approvalStatus === 'APPROVED') &&
              (isAdmin || !it.isHidden) &&
              matchesRentalFilters(it, cat)
          );
          const publicCount = items.filter(
            (it) =>
              it.categoryId === cat.id &&
              (!it.approvalStatus || it.approvalStatus === 'APPROVED') &&
              !it.isHidden &&
              matchesRentalFilters(it, cat)
          ).length;

          return (
            <div
              key={cat.id}
              className={`rounded-2xl bg-white border-2 transition-all overflow-hidden shadow-2xs ${
                cat.isHidden
                  ? 'border-rose-300 bg-rose-50/30'
                  : isOpen
                    ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-emerald-400'
              }`}
            >
              {/* Sub-Section Closed/Toggle Header Bar (Items are NEVER shown unless this is clicked) */}
              <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 via-white to-emerald-50/40">
                <button
                  type="button"
                  onClick={() =>
                    setOpenSubSections((prev) => ({
                      ...prev,
                      [cat.id]: !isOpen,
                    }))
                  }
                  className="flex items-start sm:items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100/80 border border-emerald-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    {isOpen ? (
                      <FolderOpen className="w-5 h-5 text-emerald-800" />
                    ) : (
                      renderCategoryIcon(cat.iconKey)
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 group-hover:text-emerald-800 transition">
                        {cat.title}
                      </h3>
                      {cat.isHidden && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                          🔴 हाईड (Hidden)
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black">
                        {isAdmin ? categoryItems.length : publicCount} उपलब्ध
                      </span>
                    </div>
                    {cat.subtitle && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {cat.subtitle}
                      </p>
                    )}
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSubSections((prev) => ({
                        ...prev,
                        [cat.id]: !isOpen,
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                      isOpen
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        <span>बंद करें</span>
                      </>
                    ) : (
                      <>
                        <Folder className="w-3.5 h-3.5 text-emerald-700" />
                        <span>क्लिक कर सामान खोलें ({isAdmin ? categoryItems.length : publicCount})</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAddItemForCategory(cat.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    title="इस सब-सेक्शन में किराए का सामान / प्रॉपर्टी जोड़ें"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>इसमें जोड़ें</span>
                  </button>

                  {/* Admin Controls on Sub-Section: Move Up/Down, Inline Edit, Hide, Delete */}
                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-1 pl-1 border-l border-slate-300">
                      <button
                        type="button"
                        onClick={() => handleMoveSubSection(cat.id, 'UP')}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 cursor-pointer"
                        title="सब-सेक्शन को ऊपर करें"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSubSection(cat.id, 'DOWN')}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 cursor-pointer"
                        title="सब-सेक्शन को नीचे करें"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingSubSectionId === cat.id) {
                            setEditingSubSectionId(null);
                          } else {
                            openSubSectionEditorFor(cat);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-black cursor-pointer ${
                          editingSubSectionId === cat.id
                            ? 'bg-blue-700 text-white border-blue-800'
                            : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
                        }`}
                        title="सब-सेक्शन का नाम व विवरण एडिट करें (Admin)"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleHideSubSection(cat)}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          cat.isHidden
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                        title={
                          cat.isHidden
                            ? 'सब-सेक्शन अनहाइड (दिखाएं) करें'
                            : 'सब-सेक्शन हाईड (छुपाएं) करें'
                        }
                      >
                        {cat.isHidden ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {confirmDeleteSubId === cat.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteSubSection(cat.id)}
                            className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black cursor-pointer"
                          >
                            पक्का हटाएं
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSubId(null)}
                            className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
                          >
                            नहीं
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSubId(cat.id)}
                          className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                          title="सब-सेक्शन डिलीट करें (Admin)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Inline Sub-Section Editor right inside the card when Admin clicks एडिट */}
              {isAdmin && !showAdminSubSectionEditor && editingSubSectionId === cat.id && (
                <form
                  onSubmit={handleSaveSubSectionSubmit}
                  className="p-4 bg-amber-50 border-t-2 border-amber-400 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-950">
                      ✏️ केवल एडमिन — सब-सेक्शन का नाम, आइकॉन व विवरण एडिट करें:
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingSubSectionId(null)}
                      className="text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-black text-slate-800 mb-1">
                        सब-सेक्शन का नाम *
                      </label>
                      <input
                        type="text"
                        required
                        value={subTitleInput}
                        onChange={(e) => setSubTitleInput(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-amber-400 bg-white font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-black text-slate-800 mb-1">
                        आइकॉन चुनें
                      </label>
                      <select
                        value={subIconKeyInput || 'building'}
                        onChange={(e) =>
                          setSubIconKeyInput(
                            e.target.value as RentalCategorySubSection['iconKey']
                          )
                        }
                        className="w-full text-xs p-2.5 rounded-xl border border-amber-300 bg-white font-bold text-slate-900"
                      >
                        <option value="home">🏠 मकान / कमरा / फ्लैट</option>
                        <option value="store">🏪 दुकान / ऑफिस / गोदाम</option>
                        <option value="tent">⛺ टेंट / मैरिज गार्डन</option>
                        <option value="truck">🚜 वाहन / ट्रैक्टर</option>
                        <option value="speaker">🔊 साउंड / डीजे / लाइट</option>
                        <option value="wrench">🛠️ मशीनरी / उपकरण</option>
                        <option value="building">🏢 अन्य प्रॉपर्टी / सेवा</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-black text-slate-800 mb-1">
                        विवरण (Description)
                      </label>
                      <textarea
                        rows={2}
                        value={subSubtitleInput}
                        onChange={(e) => setSubSubtitleInput(e.target.value)}
                        placeholder="इस सब-सेक्शन का पूरा विवरण लिखें..."
                        className="w-full text-xs p-2.5 rounded-xl border border-amber-300 bg-white text-slate-900"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingSubSectionId(null)}
                      className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      रद्द करें
                    </button>
                    <button
                      type="submit"
                      disabled={savingSubSection}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                    >
                      {savingSubSection ? 'सेव हो रहा है...' : 'अपडेट सेव करें'}
                    </button>
                  </div>
                </form>
              )}

              {/* Expanded Sub-Section Content — ONLY rendered when user clicks to open */}
              {isOpen && (
                <div className="p-4 bg-slate-50/70 border-t border-emerald-200 space-y-3 animate-fadeIn">
                  {categoryItems.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-600">
                        अभी इस सब-सेक्शन में कोई किराए की प्रॉपर्टी या सामान दर्ज नहीं है।
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddItemForCategory(cat.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>पहला सामान / प्रॉपर्टी इसमें जोड़ें</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {categoryItems.slice(0, catVisibleLimits[cat.id] ?? 10).map((item) => {
                        const itemImgs = (
                          Array.isArray(item.images) && item.images.length > 0
                            ? item.images
                            : item.imageUrl
                              ? [item.imageUrl]
                              : []
                        ).filter((u) => Boolean(sanitizeImageSrc(u)));
                        const isItemDetailOpen = Boolean(openItemDetails[item.id]);
                        const propertyTypeMeta = getRentalItemPropertyTypeMeta(item, cat);
                        const PropertyTypeIcon = propertyTypeMeta.Icon;
                        const normMob = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
                        const cleanUserMobile = normMob(currentUser?.mobile);
                        const isItemOwner = Boolean(
                          currentUser &&
                            ((item.addedByUserId &&
                              currentUser.id &&
                              item.addedByUserId === currentUser.id) ||
                              (cleanUserMobile.length === 10 &&
                                (normMob(item.addedByMobile) === cleanUserMobile ||
                                  normMob(item.contactNumber) === cleanUserMobile)) ||
                              (item.addedByUsername &&
                                currentUser.username &&
                                item.addedByUsername.toLowerCase() ===
                                  currentUser.username.toLowerCase()))
                        );

                        return (
                          <div
                            key={item.id}
                            className={`rounded-2xl bg-white border-2 p-4 shadow-2xs flex flex-col justify-between gap-3 transition ${
                              item.isHidden
                                ? 'border-rose-400 bg-rose-50/40'
                                : 'border-emerald-200 hover:border-emerald-400'
                            }`}
                          >
                            <div className="space-y-2.5">
                              {/* Top Badges: Property Type Icon Badge + Rent Price + Availability + Admin Hidden Badge */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    data-property-type={propertyTypeMeta.typeKey}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-black shadow-2xs ${propertyTypeMeta.badgeClass}`}
                                    title={`प्रॉपर्टी प्रकार: ${propertyTypeMeta.label}`}
                                  >
                                    <PropertyTypeIcon className="w-3.5 h-3.5 shrink-0" />
                                    <span>{propertyTypeMeta.label}</span>
                                  </span>

                                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-2xs">
                                    <span>किराया: {item.rentPrice}</span>
                                    <span className="text-[11px] font-bold text-emerald-100">
                                      ({item.rentUnit})
                                    </span>
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {item.isHidden && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                                      🔴 हाईड (पब्लिक को नहीं दिखेगा)
                                    </span>
                                  )}
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                      item.isAvailable !== false
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {item.isAvailable !== false
                                      ? '✓ किराए हेतु उपलब्ध'
                                      : 'बुक / अनुपलब्ध'}
                                  </span>
                                </div>
                              </div>

                              {/* Item Title with Visual Property Type Icon */}
                              <div className="flex items-start gap-2.5">
                                <div
                                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${propertyTypeMeta.iconBoxClass}`}
                                  title={propertyTypeMeta.label}
                                >
                                  <PropertyTypeIcon className="w-4 h-4" />
                                </div>
                                <h4 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                                  {item.title}
                                </h4>
                              </div>

                              {/* Location & Owner Quick Info */}
                              <div className="space-y-1 text-xs text-slate-700 font-semibold">
                                <p className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  <span>{item.locationOrWard}</span>
                                </p>
                                <p className="flex items-center gap-1.5">
                                  <UserIcon className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                  <span>मालिक / संपर्क: {item.ownerName}</span>
                                  {item.securityDeposit && (
                                    <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                      सिक्योरिटी: {item.securityDeposit}
                                    </span>
                                  )}
                                </p>
                              </div>

                              {/* Toggleable Full Details & Photos inside the card */}
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenItemDetails((prev) => ({
                                    ...prev,
                                    [item.id]: !isItemDetailOpen,
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 border border-slate-200 text-xs font-black cursor-pointer transition"
                              >
                                {isItemDetailOpen ? (
                                  <>
                                    <ChevronDown className="w-3.5 h-3.5" />
                                    <span>विवरण व फोटो बंद करें</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>
                                      पूरा विवरण {itemImgs.length > 0 ? `व ${itemImgs.length} फोटो` : ''} खोलकर देखें
                                    </span>
                                  </>
                                )}
                              </button>

                              {isItemDetailOpen && (
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 animate-fadeIn">
                                  {item.description && (
                                    <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                                      {item.description}
                                    </p>
                                  )}

                                  {itemImgs.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                      {itemImgs.map((imgUrl, idx) => (
                                        <div
                                          key={idx}
                                          onClick={() =>
                                            setLightboxPhoto({
                                              url: sanitizeImageSrc(imgUrl),
                                              title: item.title,
                                              zoom: 1,
                                            })
                                          }
                                          className="relative h-28 rounded-xl overflow-hidden border border-slate-300 bg-white cursor-zoom-in group"
                                        >
                                          <img
                                            src={sanitizeImageSrc(imgUrl)}
                                            alt={item.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition"
                                          />
                                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold flex items-center gap-1">
                                            <ZoomIn className="w-3 h-3" />
                                            <span>ज़ूम</span>
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Bottom Action Bar: Contact Owner (WhatsApp Only) + Admin Edit / Hide / Delete */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200">
                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={buildWhatsAppOwnerUrl(item)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-black shadow-2xs transition"
                                  title="WhatsApp पर मालिक से संपर्क करें (Contact Owner on WhatsApp)"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 fill-slate-950/15" />
                                  <span>WhatsApp पर संपर्क करें ({item.contactNumber})</span>
                                </a>
                              </div>

                              {/* Admin or Creator Edit & Delete Buttons (Hide remains Admin-only) */}
                              {(isAdmin || isItemOwner) && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditItemModal(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-black cursor-pointer"
                                    title="एडिट करें"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>एडिट</span>
                                  </button>

                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleHideItem(item)}
                                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-black cursor-pointer ${
                                        item.isHidden
                                          ? 'bg-emerald-600 text-white border-emerald-700'
                                          : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
                                      }`}
                                      title={
                                        item.isHidden
                                          ? 'अनहाइड (पब्लिक को दिखाएं)'
                                          : 'हाइड (पब्लिक से छुपाएं)'
                                      }
                                    >
                                      {item.isHidden ? (
                                        <>
                                          <Eye className="w-3.5 h-3.5" />
                                          <span>अनहाइड</span>
                                        </>
                                      ) : (
                                        <>
                                          <EyeOff className="w-3.5 h-3.5" />
                                          <span>हाइड</span>
                                        </>
                                      )}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-black cursor-pointer"
                                    title="डिलीट करें"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>डिलीट</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      </div>
                      <ListSeeMoreBar
                        visibleCount={Math.min(catVisibleLimits[cat.id] ?? 10, categoryItems.length)}
                        totalCount={categoryItems.length}
                        hasMore={(catVisibleLimits[cat.id] ?? 10) < categoryItems.length}
                        canCollapse={(catVisibleLimits[cat.id] ?? 10) > 10 && categoryItems.length > 10}
                        remainingCount={Math.max(0, categoryItems.length - (catVisibleLimits[cat.id] ?? 10))}
                        step={10}
                        itemLabel="किराया प्रविष्टियाँ"
                        onShowMore={() =>
                          setCatVisibleLimits((prev) => ({
                            ...prev,
                            [cat.id]: (prev[cat.id] ?? 10) + 10,
                          }))
                        }
                        onShowAll={() =>
                          setCatVisibleLimits((prev) => ({
                            ...prev,
                            [cat.id]: categoryItems.length,
                          }))
                        }
                        onShowLess={() =>
                          setCatVisibleLimits((prev) => ({
                            ...prev,
                            [cat.id]: 10,
                          }))
                        }
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Full-Screen Zoom Lightbox for Rental Item Photo */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col justify-between p-4 select-none"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="flex items-center justify-between gap-3 bg-slate-900/90 px-4 py-3 rounded-2xl border border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-sm sm:text-base font-black text-white truncate">
              {lightboxPhoto.title}
            </h4>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setLightboxPhoto((p) =>
                    p ? { ...p, zoom: Math.max(0.5, Number((p.zoom - 0.25).toFixed(2))) } : null
                  )
                }
                className="p-2 rounded-xl bg-slate-800 text-white cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-black text-amber-300 min-w-[48px] text-center">
                {Math.round(lightboxPhoto.zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setLightboxPhoto((p) =>
                    p ? { ...p, zoom: Math.min(3.5, Number((p.zoom + 0.35).toFixed(2))) } : null
                  )
                }
                className="p-2 rounded-xl bg-slate-800 text-white cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxPhoto((p) => (p ? { ...p, zoom: 1 } : null))
                }
                className="p-2 rounded-xl bg-slate-800 text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer"
              >
                बंद करें
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.title}
              onClick={() =>
                setLightboxPhoto((p) =>
                  p ? { ...p, zoom: p.zoom < 1.8 ? 2 : 1 } : null
                )
              }
              style={{
                transform: `scale(${lightboxPhoto.zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 0.18s ease-out',
              }}
              className="max-w-full max-h-[78vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
