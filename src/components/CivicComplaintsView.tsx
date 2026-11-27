import React, { useState } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  AlertTriangle,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  MapPin,
  Camera,
  Send,
  Building,
  User,
  ArrowRight,
  Heart,
  MessageCircle,
  ImagePlus,
  Images,
  Trash2,
  ShieldCheck,
  X,
  Lock,
  Edit3,
  Save,
  RotateCcw,
  Share2,
  Copy,
  Check,
  Link2,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import {
  CivicComplaint,
  DEFAULT_GRIEVANCE_CATEGORIES,
  GrievanceCategory,
  GrievanceStatus,
  User as UserType,
} from '../types';
import { BADNAGAR_COMPLAINT_WARDS } from '../data/seedData';
import {
  CivicComplaintDraft,
  getCivicComplaintDraftKey,
  readDraft,
  writeDraft,
  clearDraft,
  formatDraftSavedTime,
} from '../utils/draftStorage';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

interface CivicComplaintsViewProps {
  complaints: CivicComplaint[];
  onSubmitComplaint: (complaintData: {
    title: string;
    category: GrievanceCategory;
    ward_locality: string;
    description: string;
    userName: string;
    userMobile: string;
    mediaUrls?: string[];
  }) => Promise<string>;
  onLikeComplaint?: (complaintId: string) => Promise<void>;
  onCommentComplaint?: (complaintId: string, content: string) => Promise<void>;
  onUpdateComplaintStatus?: (
    complaintId: string,
    status: GrievanceStatus,
    note: string,
    departmentRef?: string,
    mediaUrls?: string[]
  ) => Promise<void>;
  onUpdateComplaint?: (complaintId: string, data: Partial<CivicComplaint>) => Promise<void>;
  onDeleteComplaint?: (complaintId: string) => Promise<void>;
  onDeleteComplaintUpdate?: (complaintId: string, updateId: string) => Promise<void>;
  isSuperAdmin?: boolean;
  initialTrackTicket?: string;
  onSelectTrackTicket?: (ticket?: string) => void;
  onClearTrackTicket?: () => void;
  currentUser?: UserType | null;
  onOpenAuthModal?: () => void;
}

const compressComplaintImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const MAX_DIM = 1280;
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
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(reader.result as string);
        }
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('फोटो पढ़ने में त्रुटि हुई'));
    reader.readAsDataURL(file);
  });
};

export const CivicComplaintsView: React.FC<CivicComplaintsViewProps> = ({
  complaints,
  onSubmitComplaint,
  onLikeComplaint,
  onCommentComplaint,
  onUpdateComplaintStatus,
  onUpdateComplaint,
  onDeleteComplaint,
  onDeleteComplaintUpdate,
  isSuperAdmin = false,
  initialTrackTicket,
  onSelectTrackTicket,
  onClearTrackTicket,
  currentUser,
}) => {
  const [editingComplaint, setEditingComplaint] = useState<CivicComplaint | null>(null);
  const [editComplaintForm, setEditComplaintForm] = useState({
    title: '',
    category: 'सड़क एवं गड्ढे' as GrievanceCategory,
    wardLocality: '',
    description: '',
  });
  const [savingComplaintEdit, setSavingComplaintEdit] = useState(false);

  const openEditComplaintModal = (c: CivicComplaint) => {
    setEditingComplaint(c);
    setEditComplaintForm({
      title: c.title,
      category: c.category,
      wardLocality: c.wardLocality,
      description: c.description,
    });
  };

  const handleSaveComplaintEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComplaint || !onUpdateComplaint || !editComplaintForm.title.trim()) return;
    setSavingComplaintEdit(true);
    try {
      await onUpdateComplaint(editingComplaint.id, {
        title: editComplaintForm.title.trim(),
        category: editComplaintForm.category,
        wardLocality: editComplaintForm.wardLocality.trim(),
        description: editComplaintForm.description.trim(),
      });
      setEditingComplaint(null);
    } finally {
      setSavingComplaintEdit(false);
    }
  };
  const [activeTab, setActiveTab] = useState<'LIST' | 'NEW'>('LIST');
  const [complaintCommentInput, setComplaintCommentInput] = useState('');
  const [submittingComplaintComment, setSubmittingComplaintComment] = useState(false);
  const [searchTicket, setSearchTicket] = useState(initialTrackTicket || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedWard, setSelectedWard] = useState<string>('ALL');

  const complaintDraftKey = getCivicComplaintDraftKey(currentUser?.id);
  const hasMeaningfulComplaintDraft = (d: {
    title?: string;
    description?: string;
    address?: string;
    customWard?: string;
    photoUrlInput?: string;
  } | null): boolean =>
    Boolean(
      d &&
        (d.title?.trim() ||
          d.description?.trim() ||
          d.address?.trim() ||
          d.customWard?.trim() ||
          d.photoUrlInput?.trim())
    );

  const initialComplaintDraft =
    readDraft<CivicComplaintDraft>(complaintDraftKey) ||
    (currentUser?.id ? readDraft<CivicComplaintDraft>(getCivicComplaintDraftKey(null)) : null);
  const hasInitialComplaintDraft = hasMeaningfulComplaintDraft(initialComplaintDraft);

  const [customWard, setCustomWard] = useState<string>(
    hasInitialComplaintDraft ? initialComplaintDraft?.customWard || '' : ''
  );
  const [selectedComplaint, setSelectedComplaint] = useState<CivicComplaint | null>(
    initialTrackTicket
      ? complaints.find((c) => c.ticketNumber.toLowerCase() === initialTrackTicket.toLowerCase()) || null
      : null
  );
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  // New complaint form state (initialized from saved draft if present)
  const [formData, setFormData] = useState({
    title: hasInitialComplaintDraft ? initialComplaintDraft?.title || '' : '',
    category: (hasInitialComplaintDraft && initialComplaintDraft?.category
      ? initialComplaintDraft.category
      : 'सड़क एवं गड्ढे') as GrievanceCategory,
    wardLocality:
      hasInitialComplaintDraft && initialComplaintDraft?.wardLocality
        ? initialComplaintDraft.wardLocality
        : currentUser?.wardLocality || BADNAGAR_COMPLAINT_WARDS[0],
    address: hasInitialComplaintDraft ? initialComplaintDraft?.address || '' : '',
    description: hasInitialComplaintDraft ? initialComplaintDraft?.description || '' : '',
    userName:
      (hasInitialComplaintDraft ? initialComplaintDraft?.userName : '') ||
      (currentUser ? currentUser.fullName : ''),
    userMobile:
      (hasInitialComplaintDraft ? initialComplaintDraft?.userMobile : '') ||
      (currentUser ? currentUser.mobile : ''),
  });
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState(
    hasInitialComplaintDraft ? initialComplaintDraft?.photoUrlInput || '' : ''
  );
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [hasLocation, setHasLocation] = useState(
    hasInitialComplaintDraft ? Boolean(initialComplaintDraft?.hasLocation) : false
  );
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<string | null>(null);
  const [createdComplaintMeta, setCreatedComplaintMeta] = useState<{
    ticketNumber: string;
    title: string;
    wardLocality: string;
    category: string;
  } | null>(null);
  const [copiedComplaintKey, setCopiedComplaintKey] = useState<string | null>(null);
  const [complaintDraftSavedAt, setComplaintDraftSavedAt] = useState<string | null>(
    hasInitialComplaintDraft ? initialComplaintDraft?.savedAt || null : null
  );
  const [complaintDraftRestored, setComplaintDraftRestored] = useState<boolean>(
    hasInitialComplaintDraft
  );
  const [isSavingComplaintDraft, setIsSavingComplaintDraft] = useState<boolean>(false);
  const hasRestoredWardRef = React.useRef<boolean>(hasInitialComplaintDraft);
  const complaintDraftHydratedKeyRef = React.useRef<string>(complaintDraftKey);
  const skipNextComplaintDraftSaveRef = React.useRef<boolean>(hasInitialComplaintDraft);
  const latestComplaintDraftRef = React.useRef({
    key: complaintDraftKey,
    formData,
    customWard,
    photoUrlInput,
    hasLocation,
  });

  // Super Admin direct resolution (निराकरण) state inside modal
  const [adminStatus, setAdminStatus] = useState<GrievanceStatus>('RESOLVED');
  const [adminNote, setAdminNote] = useState('');
  const [adminDeptRef, setAdminDeptRef] = useState('');
  const [adminResolutionPhotos, setAdminResolutionPhotos] = useState<string[]>([]);
  const [uploadingResolutionPhotos, setUploadingResolutionPhotos] = useState(false);
  const [savingAdminResolution, setSavingAdminResolution] = useState(false);

  // Restore saved draft if user session hydrates after initial mount
  React.useEffect(() => {
    if (complaintDraftHydratedKeyRef.current === complaintDraftKey) return;
    complaintDraftHydratedKeyRef.current = complaintDraftKey;
    const currentHasTyped = hasMeaningfulComplaintDraft({
      title: latestComplaintDraftRef.current.formData.title,
      description: latestComplaintDraftRef.current.formData.description,
      address: latestComplaintDraftRef.current.formData.address,
      customWard: latestComplaintDraftRef.current.customWard,
      photoUrlInput: latestComplaintDraftRef.current.photoUrlInput,
    });
    if (currentHasTyped) return;

    const saved = readDraft<CivicComplaintDraft>(complaintDraftKey);
    if (hasMeaningfulComplaintDraft(saved) && saved) {
      hasRestoredWardRef.current = true;
      skipNextComplaintDraftSaveRef.current = true;
      setFormData({
        title: saved.title || '',
        category: (saved.category || 'सड़क एवं गड्ढे') as GrievanceCategory,
        wardLocality: saved.wardLocality || currentUser?.wardLocality || BADNAGAR_COMPLAINT_WARDS[0],
        address: saved.address || '',
        description: saved.description || '',
        userName: saved.userName || currentUser?.fullName || '',
        userMobile: saved.userMobile || currentUser?.mobile || '',
      });
      setCustomWard(saved.customWard || '');
      setPhotoUrlInput(saved.photoUrlInput || '');
      setHasLocation(Boolean(saved.hasLocation));
      setComplaintDraftSavedAt(saved.savedAt || null);
      setComplaintDraftRestored(true);
    }
  }, [complaintDraftKey, currentUser]);

  React.useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        userName: prev.userName || currentUser.fullName,
        userMobile: prev.userMobile || currentUser.mobile,
        wardLocality: hasRestoredWardRef.current
          ? prev.wardLocality
          : currentUser.wardLocality || prev.wardLocality,
      }));
    }
  }, [currentUser]);

  const hasActiveComplaintDraft = hasMeaningfulComplaintDraft({
    title: formData.title,
    description: formData.description,
    address: formData.address,
    customWard,
    photoUrlInput,
  });

  // Auto-save civic complaint draft (debounced 350ms)
  React.useEffect(() => {
    latestComplaintDraftRef.current = {
      key: complaintDraftKey,
      formData,
      customWard,
      photoUrlInput,
      hasLocation,
    };

    if (skipNextComplaintDraftSaveRef.current) {
      skipNextComplaintDraftSaveRef.current = false;
      return;
    }

    if (!hasActiveComplaintDraft) {
      clearDraft(complaintDraftKey);
      if (currentUser?.id) clearDraft(getCivicComplaintDraftKey(null));
      setComplaintDraftSavedAt(null);
      setComplaintDraftRestored(false);
      setIsSavingComplaintDraft(false);
      return;
    }

    setIsSavingComplaintDraft(true);
    const timer = window.setTimeout(() => {
      const nowIso = new Date().toISOString();
      const ok = writeDraft<CivicComplaintDraft>(complaintDraftKey, {
        title: formData.title,
        category: formData.category,
        wardLocality: formData.wardLocality,
        customWard,
        address: formData.address,
        description: formData.description,
        userName: formData.userName,
        userMobile: formData.userMobile,
        photoUrlInput,
        hasLocation,
        savedAt: nowIso,
      });
      if (ok) {
        setComplaintDraftSavedAt(nowIso);
        setComplaintDraftRestored(false);
      }
      setIsSavingComplaintDraft(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    formData,
    customWard,
    photoUrlInput,
    hasLocation,
    hasActiveComplaintDraft,
    complaintDraftKey,
    currentUser?.id,
  ]);

  // Flush complaint draft immediately on page reload / tab close / background
  React.useEffect(() => {
    const flushComplaintDraft = () => {
      const cur = latestComplaintDraftRef.current;
      if (
        hasMeaningfulComplaintDraft({
          title: cur.formData.title,
          description: cur.formData.description,
          address: cur.formData.address,
          customWard: cur.customWard,
          photoUrlInput: cur.photoUrlInput,
        })
      ) {
        writeDraft<CivicComplaintDraft>(cur.key, {
          title: cur.formData.title,
          category: cur.formData.category,
          wardLocality: cur.formData.wardLocality,
          customWard: cur.customWard,
          address: cur.formData.address,
          description: cur.formData.description,
          userName: cur.formData.userName,
          userMobile: cur.formData.userMobile,
          photoUrlInput: cur.photoUrlInput,
          hasLocation: cur.hasLocation,
          savedAt: new Date().toISOString(),
        });
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushComplaintDraft();
    };
    window.addEventListener('beforeunload', flushComplaintDraft);
    window.addEventListener('pagehide', flushComplaintDraft);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flushComplaintDraft);
      window.removeEventListener('pagehide', flushComplaintDraft);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleClearComplaintDraft = () => {
    hasRestoredWardRef.current = false;
    setFormData({
      title: '',
      category: 'सड़क एवं गड्ढे',
      wardLocality: currentUser?.wardLocality || BADNAGAR_COMPLAINT_WARDS[0],
      address: '',
      description: '',
      userName: currentUser ? currentUser.fullName : '',
      userMobile: currentUser ? currentUser.mobile : '',
    });
    setCustomWard('');
    setUploadedPhotos([]);
    setPhotoUrlInput('');
    setHasLocation(false);
    setComplaintDraftSavedAt(null);
    setComplaintDraftRestored(false);
    setIsSavingComplaintDraft(false);
    clearDraft(complaintDraftKey);
    clearDraft(getCivicComplaintDraftKey(null));
  };

  // Keep selectedComplaint in sync when complaints prop updates
  React.useEffect(() => {
    if (selectedComplaint) {
      const latest = complaints.find((c) => c.id === selectedComplaint.id || c.ticketNumber === selectedComplaint.ticketNumber);
      if (latest) {
        setSelectedComplaint(latest);
      } else {
        setSelectedComplaint(null);
      }
    }
  }, [complaints]);

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

  const getComplaintDirectUrl = (ticketOrId: string): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/complaints/${encodeURIComponent(ticketOrId)}`;
  };

  const buildComplaintShareText = (
    item: {
      ticketNumber: string;
      title?: string;
      wardLocality?: string;
      category?: string;
      status?: string;
    },
    includeUrl = true
  ): string => {
    const url = getComplaintDirectUrl(item.ticketNumber);
    return [
      `🚨 जनसमस्या — हम बड़नगर वाले`,
      `🎫 टिकट क्र.: ${item.ticketNumber}`,
      item.title ? `📌 समस्या: ${item.title}` : '',
      item.category ? `🏷️ श्रेणी: ${item.category}` : '',
      item.wardLocality ? `📍 स्थान / वार्ड: ${item.wardLocality}` : '',
      includeUrl ? `🔗 पूरा विवरण व स्थिति देखें: ${url}` : `🔗 पूरा विवरण व स्थिति देखें:`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyComplaintLink = async (
    ticketOrId: string,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    const url = getComplaintDirectUrl(ticketOrId);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedComplaintKey(ticketOrId);
    setTimeout(() => setCopiedComplaintKey(null), 2500);
  };

  const handleShareComplaint = async (
    item: {
      ticketNumber: string;
      title?: string;
      wardLocality?: string;
      category?: string;
      status?: string;
    },
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    const url = getComplaintDirectUrl(item.ticketNumber);
    const shareBody = buildComplaintShareText(item, false);
    const shareText = buildComplaintShareText(item, true);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: item.title
            ? `जनसमस्या (${item.ticketNumber}): ${item.title}`
            : `जनसमस्या — ${item.ticketNumber}`,
          text: shareBody,
          url,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedComplaintKey(item.ticketNumber);
    setTimeout(() => setCopiedComplaintKey(null), 2500);
  };

  const focusedTrackedComplaint = initialTrackTicket
    ? complaints.find(
        (c) =>
          c.ticketNumber.toLowerCase() === initialTrackTicket.toLowerCase() ||
          c.id === initialTrackTicket
      )
    : undefined;

  const isFocusedDirectComplaint = Boolean(initialTrackTicket);

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const cached = localStorage.getItem('bn_complaint_categories_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [...DEFAULT_GRIEVANCE_CATEGORIES];
  });
  const [savedAddresses, setSavedAddresses] = useState<string[]>(() => {
    try {
      const cached = localStorage.getItem('bn_complaint_addresses_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [...BADNAGAR_COMPLAINT_WARDS];
  });
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [showAdminCategoryManage, setShowAdminCategoryManage] = useState(false);
  const [categoryFeedback, setCategoryFeedback] = useState<string | null>(null);
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const addressBoxRef = React.useRef<HTMLDivElement | null>(null);

  // Sync dynamic complaint categories and saved address options from server
  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/complaints/options')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
          try {
            localStorage.setItem('bn_complaint_categories_v1', JSON.stringify(data.categories));
          } catch {}
        }
        if (Array.isArray(data.addresses) && data.addresses.length > 0) {
          setSavedAddresses(data.addresses);
          try {
            localStorage.setItem('bn_complaint_addresses_v1', JSON.stringify(data.addresses));
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Close address suggestions dropdown on outside click
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (addressBoxRef.current && !addressBoxRef.current.contains(e.target as Node)) {
        setAddressDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Merge any unique addresses already present on complaints into selectable suggestions
  const allAddressOptions = React.useMemo(() => {
    const seen = new Set<string>();
    const merged: string[] = [];
    const pushUnique = (val?: string) => {
      const clean = String(val || '').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    };
    savedAddresses.forEach(pushUnique);
    complaints.forEach((c) => pushUnique(c.wardLocality));
    return merged;
  }, [savedAddresses, complaints]);

  const filteredAddressOptions = React.useMemo(() => {
    const q = formData.wardLocality.trim().toLowerCase();
    if (!q) return allAddressOptions;
    // If current value is already an exact match of a saved option (including initial default),
    // show ALL saved options so the user can immediately see and pick any other old option.
    const isExactSaved = allAddressOptions.some((addr) => addr.toLowerCase() === q);
    if (isExactSaved) return allAddressOptions;
    const matches = allAddressOptions.filter((addr) => addr.toLowerCase().includes(q));
    return matches.length > 0 ? matches : allAddressOptions;
  }, [allAddressOptions, formData.wardLocality]);

  const handleAddNewCategory = async () => {
    const clean = newCategoryInput.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return;
    setAddingCategory(true);
    setCategoryFeedback(null);
    try {
      const res = await fetch('/api/complaints/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: clean }),
      });
      const data = await res.json().catch(() => null);
      const nextList: string[] =
        Array.isArray(data?.categories) && data.categories.length > 0
          ? data.categories
          : categories.some((c) => c.toLowerCase() === clean.toLowerCase())
          ? categories
          : [...categories, clean];
      const selectedName = data?.category || clean;
      setCategories(nextList);
      try {
        localStorage.setItem('bn_complaint_categories_v1', JSON.stringify(nextList));
      } catch {}
      setFormData((prev) => ({ ...prev, category: selectedName }));
      setNewCategoryInput('');
      setCategoryFeedback(`✅ "${selectedName}" श्रेणी लिस्ट में नीचे जुड़ गई और चुन ली गई है।`);
      window.setTimeout(() => setCategoryFeedback(null), 3500);
    } catch {
      const nextList = categories.some((c) => c.toLowerCase() === clean.toLowerCase())
        ? categories
        : [...categories, clean];
      setCategories(nextList);
      setFormData((prev) => ({ ...prev, category: clean }));
      setNewCategoryInput('');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleDeleteCategoryAdmin = async (catToDelete: string) => {
    if (!isSuperAdmin) return;
    try {
      const res = await fetch('/api/complaints/categories', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-action': 'true',
        },
        body: JSON.stringify({ category: catToDelete, isAdmin: true }),
      });
      const data = await res.json().catch(() => null);
      const nextList: string[] =
        Array.isArray(data?.categories) && data.categories.length > 0
          ? data.categories
          : categories.filter((c) => c.toLowerCase() !== catToDelete.toLowerCase());
      setCategories(nextList);
      try {
        localStorage.setItem('bn_complaint_categories_v1', JSON.stringify(nextList));
      } catch {}
      if (formData.category.toLowerCase() === catToDelete.toLowerCase() && nextList[0]) {
        setFormData((prev) => ({ ...prev, category: nextList[0] }));
      }
      if (selectedCategory.toLowerCase() === catToDelete.toLowerCase()) {
        setSelectedCategory('ALL');
      }
    } catch {
      // ignore
    }
  };

  const saveAddressOptionToServer = async (rawAddr: string) => {
    const clean = rawAddr.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return;
    if (!savedAddresses.some((a) => a.toLowerCase() === clean.toLowerCase())) {
      const optimistic = [...savedAddresses, clean];
      setSavedAddresses(optimistic);
      try {
        localStorage.setItem('bn_complaint_addresses_v1', JSON.stringify(optimistic));
      } catch {}
    }
    try {
      const res = await fetch('/api/complaints/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: clean }),
      });
      const data = await res.json().catch(() => null);
      if (Array.isArray(data?.addresses) && data.addresses.length > 0) {
        setSavedAddresses(data.addresses);
        try {
          localStorage.setItem('bn_complaint_addresses_v1', JSON.stringify(data.addresses));
        } catch {}
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteAddressAdmin = async (addrToDelete: string) => {
    if (!isSuperAdmin) return;
    try {
      const res = await fetch('/api/complaints/addresses', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-action': 'true',
        },
        body: JSON.stringify({ address: addrToDelete, isAdmin: true }),
      });
      const data = await res.json().catch(() => null);
      if (Array.isArray(data?.addresses)) {
        setSavedAddresses(data.addresses);
        try {
          localStorage.setItem('bn_complaint_addresses_v1', JSON.stringify(data.addresses));
        } catch {}
      }
    } catch {
      // ignore
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    if (searchTicket.trim()) {
      const match =
        c.ticketNumber.toLowerCase().includes(searchTicket.trim().toLowerCase()) ||
        c.title.toLowerCase().includes(searchTicket.trim().toLowerCase());
      if (!match) return false;
    }
    if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
    if (selectedWard !== 'ALL' && c.wardLocality !== selectedWard) return false;
    return true;
  });

  const complaintPagination = useListPagination(filteredComplaints, {
    initialCount: 10,
    step: 10,
    resetKey: `${searchTicket}|${selectedCategory}|${selectedWard}`,
  });

  const handleComplaintPhotosSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const results: string[] = [];
      for (const file of files) {
        const compressed = await compressComplaintImage(file);
        results.push(compressed);
      }
      setUploadedPhotos((prev) => [...prev, ...results]);
    } catch {
      // ignore error
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleResolutionPhotosSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingResolutionPhotos(true);
    try {
      const results: string[] = [];
      for (const file of files) {
        const compressed = await compressComplaintImage(file);
        results.push(compressed);
      }
      setAdminResolutionPhotos((prev) => [...prev, ...results]);
    } catch {
      // ignore
    } finally {
      setUploadingResolutionPhotos(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const typedAddress = formData.wardLocality.trim().replace(/\s+/g, ' ');
    if (!formData.title.trim() || !formData.description.trim() || !typedAddress) return;
    setSubmitting(true);
    try {
      const baseWard =
        typedAddress === 'अन्य (Other)' && customWard.trim()
          ? customWard.trim()
          : typedAddress;
      const finalWard = formData.address.trim()
        ? `${baseWard} - ${formData.address.trim()}`
        : baseWard;

      // Save newly written address option so it appears in selectable suggestions for future users
      if (baseWard && baseWard !== 'अन्य (Other)') {
        void saveAddressOptionToServer(baseWard);
      }

      const submittedTitle = formData.title.trim();
      const submittedCategory = formData.category.trim() || categories[0] || 'सड़क एवं गड्ढे';
      const ticketNum = await onSubmitComplaint({
        title: submittedTitle,
        category: submittedCategory,
        ward_locality: finalWard,
        description: formData.description.trim(),
        userName: formData.userName || 'बड़नगर नागरिक',
        userMobile: formData.userMobile || '98260XXXXX',
        mediaUrls: uploadedPhotos,
      });
      setCreatedTicket(ticketNum);
      setCreatedComplaintMeta({
        ticketNumber: ticketNum,
        title: submittedTitle,
        wardLocality: finalWard,
        category: submittedCategory,
      });
      hasRestoredWardRef.current = false;
      setFormData({
        title: '',
        category: categories[0] || 'सड़क एवं गड्ढे',
        wardLocality: currentUser?.wardLocality || allAddressOptions[0] || BADNAGAR_COMPLAINT_WARDS[0],
        address: '',
        description: '',
        userName: currentUser ? currentUser.fullName : '',
        userMobile: currentUser ? currentUser.mobile : '',
      });
      setCustomWard('');
      setAddressDropdownOpen(false);
      setUploadedPhotos([]);
      setPhotoUrlInput('');
      setHasLocation(false);
      setComplaintDraftSavedAt(null);
      setComplaintDraftRestored(false);
      setIsSavingComplaintDraft(false);
      clearDraft(complaintDraftKey);
      clearDraft(getCivicComplaintDraftKey(null));
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuperAdminResolutionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin || !selectedComplaint || !onUpdateComplaintStatus || !adminNote.trim()) return;
    setSavingAdminResolution(true);
    try {
      await onUpdateComplaintStatus(
        selectedComplaint.id,
        adminStatus,
        adminNote.trim(),
        adminDeptRef.trim() || undefined,
        adminResolutionPhotos.length > 0 ? adminResolutionPhotos : undefined
      );
      setAdminNote('');
      setAdminDeptRef('');
      setAdminResolutionPhotos([]);
    } finally {
      setSavingAdminResolution(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-[11px] font-bold">निवारित (Resolved)</span>;
      case 'IN_PROGRESS':
        return <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-[11px] font-bold">कार्य प्रगति पर (In Progress)</span>;
      case 'FORWARDED_TO_AUTHORITY':
        return <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-[11px] font-bold">विभाग को प्रेषित</span>;
      case 'UNDER_REVIEW':
        return <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[11px] font-bold">समीक्षा में</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">प्राप्त (Submitted)</span>;
    }
  };

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('complaints', {
    title: 'जनसमस्या समाधान पोर्टल',
    subtitle:
      'बड़नगर नगर पालिका क्षेत्र की समस्याओं का फोटो सहित पंजीकरण, ट्रैकिंग व स्थायी निराकरण रिकॉर्ड',
    badgeText: 'स्थायी रिकॉर्ड (कभी डिलीट नहीं होता)',
  });

  return (
    <div className="space-y-6">
      {/* Focused Single-Complaint View (Opened via shared /complaints/:ticket link — shows ONLY this complaint) */}
      {isFocusedDirectComplaint && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setSelectedComplaint(null);
                setSearchTicket('');
                onClearTrackTicket?.();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold shadow-2xs transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#1e3a8a]" />
              <span>सभी जनसमस्याएँ देखें</span>
            </button>
            <span className="text-[11px] font-bold text-orange-800 bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg">
              🚨 {headerTitle}
            </span>
          </div>

          {focusedTrackedComplaint ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
              {/* Top Meta & Share Bar */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-black text-[#1e3a8a] bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                      {focusedTrackedComplaint.ticketNumber}
                    </span>
                    {getStatusBadge(focusedTrackedComplaint.status)}
                    <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                      {focusedTrackedComplaint.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>{focusedTrackedComplaint.wardLocality}</span>
                    <span>•</span>
                    <span>शिकायतकर्ता: {focusedTrackedComplaint.userName}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleShareComplaint(focusedTrackedComplaint)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>शेयर करें</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyComplaintLink(focusedTrackedComplaint.ticketNumber)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedComplaintKey === focusedTrackedComplaint.ticketNumber ? (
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
                  {isSuperAdmin && onUpdateComplaint && (
                    <button
                      type="button"
                      onClick={() => openEditComplaintModal(focusedTrackedComplaint)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>एडिट</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                  {focusedTrackedComplaint.title}
                </h1>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100 whitespace-pre-line">
                  {focusedTrackedComplaint.description}
                </p>
              </div>

              {/* Attached Photos */}
              {focusedTrackedComplaint.mediaUrls && focusedTrackedComplaint.mediaUrls.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-blue-600" />
                    <span>जनसमस्या के संलग्न फोटो ({focusedTrackedComplaint.mediaUrls.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {focusedTrackedComplaint.mediaUrls.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        onClick={() => setPreviewPhotoUrl(imgUrl)}
                        className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer group"
                      >
                        <img
                          src={imgUrl}
                          alt={`जनसमस्या फोटो ${idx + 1}`}
                          className="w-full max-h-80 object-cover group-hover:scale-[1.02] transition-transform"
                        />
                        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                          बड़ा करके देखें
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Department Referral Details */}
              {focusedTrackedComplaint.isOfficialForwarded && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 text-xs text-purple-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Building className="w-4 h-4" />
                    <span>संबद्ध शासकीय विभाग को प्रेषित</span>
                  </div>
                  <div className="text-[11px] space-y-0.5 text-purple-800">
                    <p>
                      विभाग संदर्भ क्र:{' '}
                      <strong>{focusedTrackedComplaint.officialDepartmentRef || 'NPB/GRIEV/2026'}</strong>
                    </p>
                    {focusedTrackedComplaint.assignedAdminName && (
                      <p>नोडल अधिकारी: {focusedTrackedComplaint.assignedAdminName}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Chronological Action & Resolution Timeline */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span>कार्रवाई एवं निराकरण इतिहास (Timeline)</span>
                  </h4>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    स्थायी निराकरण रिकॉर्ड
                  </span>
                </div>
                <div className="relative pl-5 border-l-2 border-slate-200 space-y-3 ml-2">
                  {focusedTrackedComplaint.updates.map((upd, idx) => (
                    <div
                      key={upd.id}
                      className="relative space-y-1.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200/80"
                    >
                      <div className="absolute -left-[27px] top-3 w-3 h-3 rounded-full bg-blue-600 border-2 border-white ring-2 ring-blue-100" />
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-900">{upd.status}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">
                            {new Date(upd.createdAt).toLocaleDateString('hi-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isSuperAdmin && onDeleteComplaintUpdate && idx > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteComplaintUpdate(focusedTrackedComplaint.id, upd.id)
                              }
                              className="p-1 rounded bg-red-50 hover:bg-red-600 text-red-600 hover:text-white transition cursor-pointer"
                              title="निराकरण प्रविष्टि हटाएं"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">{upd.note}</p>
                      {upd.mediaUrls && upd.mediaUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {upd.mediaUrls.map((rImg, rIdx) => (
                            <img
                              key={rIdx}
                              src={rImg}
                              alt="निराकरण फोटो"
                              onClick={() => setPreviewPhotoUrl(rImg)}
                              className="w-16 h-16 rounded-lg object-cover border border-emerald-300 cursor-pointer hover:opacity-90"
                            />
                          ))}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 flex items-center gap-1">
                        <User className="w-2.5 h-2.5" />
                        <span>द्वारा: {upd.authorName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Super Admin Resolution Form inside Focused View */}
              {isSuperAdmin && onUpdateComplaintStatus && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!adminNote.trim()) return;
                    setSavingAdminResolution(true);
                    try {
                      await onUpdateComplaintStatus(
                        focusedTrackedComplaint.id,
                        adminStatus,
                        adminNote.trim(),
                        adminDeptRef.trim() || undefined,
                        adminResolutionPhotos.length > 0 ? adminResolutionPhotos : undefined
                      );
                      setAdminNote('');
                      setAdminDeptRef('');
                      setAdminResolutionPhotos([]);
                    } finally {
                      setSavingAdminResolution(false);
                    }
                  }}
                  className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      <span>सुपर एडमिन निराकरण / स्थिति अपडेट पैनल</span>
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={adminStatus}
                      onChange={(e) => setAdminStatus(e.target.value as GrievanceStatus)}
                      className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white font-semibold"
                    >
                      <option value="RESOLVED">समस्या निवारित (Resolved)</option>
                      <option value="IN_PROGRESS">कार्य प्रगति पर (In Progress)</option>
                      <option value="FORWARDED_TO_AUTHORITY">विभाग को प्रेषित (Forwarded)</option>
                      <option value="UNDER_REVIEW">समीक्षा में (Under Review)</option>
                      <option value="REJECTED">अस्वीकृत (Rejected)</option>
                    </select>
                    <input
                      type="text"
                      value={adminDeptRef}
                      onChange={(e) => setAdminDeptRef(e.target.value)}
                      placeholder="विभाग संदर्भ क्रमांक (वैकल्पिक)"
                      className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="जनसमस्या के निराकरण का विवरण लिखें..."
                    className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-400 text-amber-900 text-xs font-bold cursor-pointer hover:bg-amber-100 transition">
                      <Camera className="w-3.5 h-3.5 text-amber-700" />
                      <span>
                        {uploadingResolutionPhotos
                          ? 'फोटो जुड़ रही है...'
                          : `निराकरण फोटो (${adminResolutionPhotos.length})`}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleResolutionPhotosSelect}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingAdminResolution || !adminNote.trim()}
                      className="px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      {savingAdminResolution ? 'सहेजा जा रहा है...' : 'निराकरण सहेजें'}
                    </button>
                  </div>
                </form>
              )}

              {/* Citizen Like & Comments Section */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-pink-600" />
                    <span>नागरिक समर्थन एवं टिप्पणियाँ ({focusedTrackedComplaint.comments?.length || 0})</span>
                  </h4>
                  {onLikeComplaint && (
                    <button
                      type="button"
                      onClick={() => onLikeComplaint(focusedTrackedComplaint.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-pink-500" />
                      <span>समर्थन करें ({focusedTrackedComplaint.likes || 0})</span>
                    </button>
                  )}
                </div>

                {focusedTrackedComplaint.comments && focusedTrackedComplaint.comments.length > 0 && (
                  <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {focusedTrackedComplaint.comments.map((cm) => (
                      <div key={cm.id} className="bg-white p-2.5 rounded-lg border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-[11px]">{cm.authorName}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(cm.createdAt).toLocaleDateString('hi-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-0.5">{cm.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {onCommentComplaint && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!complaintCommentInput.trim()) return;
                      setSubmittingComplaintComment(true);
                      try {
                        await onCommentComplaint(
                          focusedTrackedComplaint.id,
                          complaintCommentInput.trim()
                        );
                        setComplaintCommentInput('');
                      } finally {
                        setSubmittingComplaintComment(false);
                      }
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={complaintCommentInput}
                      onChange={(e) => setComplaintCommentInput(e.target.value)}
                      placeholder="इस समस्या पर अपनी टिप्पणी लिखें..."
                      className="flex-1 text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={submittingComplaintComment || !complaintCommentInput.trim()}
                      className="px-3.5 py-2 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      कमेंट करें
                    </button>
                  </form>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-2xs">
              <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-black text-slate-800">
                यह जनसमस्या उपलब्ध नहीं है या हटा दी गई है ({initialTrackTicket})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSearchTicket('');
                  onClearTrackTicket?.();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>सभी जनसमस्याएँ देखें</span>
              </button>
            </div>
          )}
        </div>
      )}

      {!isFocusedDirectComplaint && (
        <>
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <AlertTriangle className="w-6 h-6 text-orange-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
              {headerBadge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  <span>{headerBadge}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {isSuperAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="light"
              />
            )}
            <button
              onClick={() => {
                setActiveTab(activeTab === 'NEW' ? 'LIST' : 'NEW');
                setCreatedTicket(null);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
            >
              {activeTab === 'NEW' ? (
                <>
                  <ArrowRight className="w-4 h-4" />
                  <span>दर्ज शिकायतें देखें</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>नई समस्या (फोटो सहित) दर्ज करें</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isSuperAdmin && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            initialBadgeText={headerBadge}
            hasBadge={true}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}
      </div>

      {activeTab === 'NEW' ? (
        <div className="max-w-2xl mx-auto">
          {createdTicket ? (
            <div className="bg-white border-2 border-green-500 rounded-2xl p-6 text-center space-y-4 shadow-sm">
              <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">आपकी शिकायत सफलतापूर्वक स्थायी रूप से दर्ज कर ली गई है</h2>
                <p className="text-xs text-slate-600">
                  भविष्य में स्थिति जानने के लिए आपका विशिष्ट शिकायत क्रमांक (Ticket ID):
                </p>
              </div>

              <div className="bg-slate-100 py-3 px-6 rounded-xl font-mono text-lg font-black text-[#1e3a8a] select-all inline-block border border-slate-200">
                {createdTicket}
              </div>

              {/* Generated Shareable Direct Link Box for Newly Submitted Complaint */}
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 text-left space-y-3">
                <div className="flex items-center gap-2 text-emerald-950 font-black text-xs sm:text-sm">
                  <Link2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>इस समस्या की सीधी शेयर लिंक जनरेट हो गई है!</span>
                </div>
                <div className="bg-white border border-emerald-200 rounded-xl px-3 py-2 font-mono text-[11px] sm:text-xs font-bold text-blue-900 break-all select-all">
                  {getComplaintDirectUrl(createdTicket)}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyComplaintLink(createdTicket)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      copiedComplaintKey === createdTicket
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    {copiedComplaintKey === createdTicket ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>लिंक कॉपी हो गई!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>लिंक कॉपी करें</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleShareComplaint(
                        createdComplaintMeta || { ticketNumber: createdTicket }
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-2xs transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp / अन्य ऐप पर शेयर करें</span>
                  </button>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl text-left text-xs text-blue-900 space-y-1">
                <p className="font-semibold">प्रशासनिक कार्रवाई व स्थायी सुरक्षा विवरण:</p>
                <p className="text-[11px] text-blue-800">
                  • आपकी जनसमस्या और इस पर होने वाला निराकरण पोर्टल पर स्थायी रूप से सुरक्षित रहेगा और कभी स्वतः डिलीट नहीं होगा।
                </p>
                <p className="text-[11px] text-blue-800">
                  • निवारण होने पर सुपर एडमिन द्वारा पोर्टल पर पूर्ण विवरण व फोटोग्राफ सहित अद्यतन किया जाएगा।
                </p>
              </div>

              <div className="flex flex-wrap gap-2 justify-center pt-2">
                <button
                  onClick={() => {
                    const t = createdTicket;
                    setCreatedTicket(null);
                    setCreatedComplaintMeta(null);
                    setActiveTab('LIST');
                    if (onSelectTrackTicket) {
                      onSelectTrackTicket(t);
                    } else {
                      setSearchTicket(t);
                    }
                  }}
                  className="px-4 py-2 bg-[#1e3a8a] text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  समस्या खोलकर देखें / ट्रैक करें
                </button>
                <button
                  onClick={() => {
                    setCreatedTicket(null);
                    setCreatedComplaintMeta(null);
                  }}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  अन्य शिकायत दर्ज करें
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              {/* Auto-Save Draft Status Bar */}
              {hasActiveComplaintDraft ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <div className="flex items-center gap-1.5 font-semibold min-w-0">
                    <Save className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {isSavingComplaintDraft
                        ? 'ड्राफ्ट ऑटो-सेव हो रहा है...'
                        : complaintDraftRestored
                          ? `पिछला अधूरा शिकायत ड्राफ्ट पुनः लोड किया गया${complaintDraftSavedAt ? ` (${formatDraftSavedTime(complaintDraftSavedAt)})` : ''}`
                          : `ऑटो-सेव ड्राफ्ट सुरक्षित${complaintDraftSavedAt ? ` (${formatDraftSavedTime(complaintDraftSavedAt)})` : ''}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearComplaintDraft}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-[11px] transition cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>ड्राफ्ट हटाएं</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 font-medium">
                  <Save className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>ऑटो-सेव ड्राफ्ट चालू है — ऐप रिफ्रेश होने पर भी आपका लिखा हुआ विवरण सुरक्षित रहेगा।</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">समस्या का संक्षेप शीर्षक *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. स्टेशन रोड मुख्य तिराहे पर गहरा गड्ढा"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Dynamic Problem Category with Add New (User & Admin) + Remove (Admin Only) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-slate-800">समस्या की श्रेणी *</label>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowAdminCategoryManage((prev) => !prev)}
                        className="text-[10px] font-extrabold text-red-700 hover:text-red-800 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg cursor-pointer"
                      >
                        {showAdminCategoryManage ? 'प्रबंधन बंद करें' : 'श्रेणी हटाएं (एडमिन)'}
                      </button>
                    )}
                  </div>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as GrievanceCategory })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  {/* Anyone (User or Admin) can add a new category which appends to the bottom */}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddNewCategory();
                        }
                      }}
                      placeholder="नई समस्या श्रेणी जोड़ें (लिस्ट में नीचे जुड़ेगी)..."
                      className="flex-1 text-[11px] px-2.5 py-2 rounded-xl border border-blue-200 bg-blue-50/40 focus:outline-none focus:border-blue-600 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddNewCategory}
                      disabled={addingCategory || newCategoryInput.trim().length < 2}
                      className="px-3 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>जोड़ें</span>
                    </button>
                  </div>

                  {categoryFeedback && (
                    <p className="text-[11px] font-semibold text-emerald-700">{categoryFeedback}</p>
                  )}

                  {isSuperAdmin && showAdminCategoryManage && (
                    <div className="p-2.5 rounded-xl bg-red-50/70 border border-red-200 space-y-1.5">
                      <p className="text-[10px] font-extrabold text-red-900">
                        एडमिन श्रेणी प्रबंधन (हटाने हेतु ✕ पर क्लिक करें):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-red-200 text-[11px] font-semibold text-slate-800"
                          >
                            <span>{cat}</span>
                            {categories.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCategoryAdmin(cat)}
                                title={`"${cat}" श्रेणी हटाएं`}
                                className="text-red-600 hover:text-red-800 p-0.5 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Renamed from 'वार्ड चुनें' -> 'पता लिखें' with typing + selectable saved options + auto-append */}
                <div ref={addressBoxRef} className="relative space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-slate-800">पता लिखें *</label>
                    <span className="text-[10px] font-semibold text-blue-700">
                      लिखें या पुराने ऑप्शन चुनें ({allAddressOptions.length})
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formData.wardLocality}
                      onFocus={() => setAddressDropdownOpen(true)}
                      onClick={() => setAddressDropdownOpen(true)}
                      onChange={(e) => {
                        setFormData({ ...formData, wardLocality: e.target.value });
                        setAddressDropdownOpen(true);
                      }}
                      placeholder="पता लिखें या नीचे पुराने ऑप्शन से चुनें..."
                      className="w-full text-xs pl-3 pr-16 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white font-medium text-slate-900"
                    />
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                      {formData.wardLocality.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, wardLocality: '' });
                            setAddressDropdownOpen(true);
                          }}
                          aria-label="पता साफ़ करें"
                          title="साफ़ करके नया पता लिखें"
                          className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAddressDropdownOpen((prev) => !prev)}
                        aria-label="पुराने पते देखें"
                        title="पुराने पते की लिस्ट खोलें/बंद करें"
                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${addressDropdownOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {addressDropdownOpen && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-blue-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                      {formData.wardLocality.trim().length >= 2 &&
                        !allAddressOptions.some(
                          (a) => a.toLowerCase() === formData.wardLocality.trim().toLowerCase()
                        ) && (
                          <button
                            type="button"
                            onClick={() => {
                              const typed = formData.wardLocality.trim();
                              void saveAddressOptionToServer(typed);
                              setFormData({ ...formData, wardLocality: typed });
                              setAddressDropdownOpen(false);
                            }}
                            className="w-full text-left px-3 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span className="truncate">
                              “{formData.wardLocality.trim()}” नया पता जोड़ें व चुनें
                            </span>
                          </button>
                        )}
                      <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-500 flex items-center justify-between">
                        <span>पुराने / सहेजे गए पते (चुनने के लिए क्लिक करें):</span>
                        <span className="text-blue-700">{filteredAddressOptions.length} ऑप्शन</span>
                      </div>
                      {filteredAddressOptions.map((addr) => {
                        const isSelected =
                          addr.toLowerCase() === formData.wardLocality.trim().toLowerCase();
                        return (
                          <div
                            key={addr}
                            className={`flex items-center justify-between gap-2 px-3 py-2 transition ${
                              isSelected ? 'bg-blue-50/90' : 'hover:bg-blue-50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, wardLocality: addr });
                                setAddressDropdownOpen(false);
                              }}
                              className="flex-1 text-left text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer min-w-0"
                            >
                              {isSelected ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              )}
                              <span className="truncate">{addr}</span>
                            </button>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDeleteAddressAdmin(addr);
                                }}
                                title="एडमिन: यह पता ऑप्शन हटाएं"
                                className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[10px] text-slate-500">
                    ऊपर क्लिक करके पुराना पता चुनें या नया पता लिखें — नया लिखा पता स्वतः लिस्ट में जुड़ता जाएगा।
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  अतिरिक्त स्थान / लैंडमार्क / गली नंबर (वैकल्पिक)
                </label>
                <input
                  type="text"
                  placeholder="उदा. मंदिर के पास, गली नंबर 2, मुख्य तिराहा (वैकल्पिक)"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">विस्तृत विवरण *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="समस्या का स्पष्ट ब्योरा लिखें — स्थान, कितने दिनों से समस्या है, आदि..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 leading-relaxed"
                />
              </div>

              {/* Photo Upload Section for Complaint */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-blue-700" />
                    <span>समस्या की फोटो अपलोड करें (एक या अधिक फोटो जोड़ें)</span>
                  </label>
                  <span className="text-[11px] font-bold text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full">
                    {uploadedPhotos.length} फोटो चयनित
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="py-2.5 px-3 rounded-xl border-2 border-dashed border-blue-400 bg-white hover:bg-blue-50 text-blue-900 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>
                      {uploadingPhotos
                        ? 'फोटो अपलोड हो रही है...'
                        : 'कैमरा / गैलरी से फोटो चुनें'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleComplaintPhotosSelect}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setHasLocation(!hasLocation)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      hasLocation
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{hasLocation ? 'लोकेशन संलग्नित (GPS)' : 'जीपीएस लोकेशन जोड़ें'}</span>
                  </button>
                </div>

                {/* Optional Photo URL Input */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="अथवा फोटो लिंक (URL) पेस्ट करें (https://...)"
                    className="flex-1 text-xs p-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!photoUrlInput.trim()) return;
                      setUploadedPhotos((prev) => [...prev, photoUrlInput.trim()]);
                      setPhotoUrlInput('');
                    }}
                    className="px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + फोटो जोड़ें
                  </button>
                </div>

                {/* Preview of Uploaded Complaint Photos */}
                {uploadedPhotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                    {uploadedPhotos.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-xl overflow-hidden border border-blue-300 bg-white h-20 group"
                      >
                        <img
                          src={imgUrl}
                          alt={`समस्या फोटो ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 bg-slate-900/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          फोटो {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setUploadedPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-bold shadow-xs cursor-pointer"
                          title="फोटो हटाएं"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">आपका नाम (वैकल्पिक)</label>
                  <input
                    type="text"
                    placeholder="उदा. राधेश्याम शर्मा"
                    value={formData.userName}
                    onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">मोबाइल नंबर (स्थिति सूचना हेतु)</label>
                  <input
                    type="tel"
                    placeholder="10 अंकों का नंबर"
                    value={formData.userMobile}
                    onChange={(e) => setFormData({ ...formData, userMobile: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingPhotos}
                className="w-full py-3 bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Clock className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>शिकायत (फोटो सहित) स्थायी रूप से दर्ज करें</span>
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Resume Saved Draft Banner (visible after refresh when user is on LIST tab) */}
          {hasActiveComplaintDraft && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Save className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-amber-950">
                    आपका अधूरा जनसमस्या ड्राफ्ट सुरक्षित है
                    {complaintDraftSavedAt ? ` (${formatDraftSavedTime(complaintDraftSavedAt)})` : ''}
                  </p>
                  <p className="text-[11px] text-amber-800 truncate mt-0.5">
                    {formData.title.trim()
                      ? `शीर्षक: "${formData.title.trim()}"`
                      : formData.description.trim()
                        ? `विवरण: "${formData.description.trim().slice(0, 70)}..."`
                        : 'आपने पहले इस फॉर्म में विवरण लिखा था।'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedTicket(null);
                    setActiveTab('NEW');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer"
                >
                  ड्राफ्ट जारी रखें
                </button>
                <button
                  type="button"
                  onClick={handleClearComplaintDraft}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>हटाएं</span>
                </button>
              </div>
            </div>
          )}

          {/* Search & Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="टिकट क्रमांक अथवा शीर्षक से खोजें (उदा. BNG-2026-4821)"
                value={searchTicket}
                onChange={(e) => setSearchTicket(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none"
                >
                  <option value="ALL">सभी श्रेणियाँ</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedWard}
                  onChange={(e) => setSelectedWard(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none"
                >
                  <option value="ALL">सभी पते (बड़नगर)</option>
                  {allAddressOptions.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Add Category (User & Admin) + Admin Remove Category right in List view */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  🏷️ समस्या श्रेणियाँ ({categories.length}): नई श्रेणी नीचे जुड़ती रहेगी
                </span>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAdminCategoryManage((prev) => !prev)}
                    className="text-[10px] font-extrabold text-red-700 hover:text-red-800 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    {showAdminCategoryManage ? 'श्रेणी प्रबंधन बंद करें' : 'श्रेणी हटाएं (एडमिन)'}
                  </button>
                )}
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddNewCategory();
                    }
                  }}
                  placeholder="नई समस्या श्रेणी लिखें (व्यक्ति या एडमिन कोई भी जोड़ सकते हैं)..."
                  className="flex-1 text-[11px] px-2.5 py-2 rounded-xl border border-blue-200 bg-blue-50/40 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddNewCategory}
                  disabled={addingCategory || newCategoryInput.trim().length < 2}
                  className="px-3 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>नई श्रेणी जोड़ें</span>
                </button>
              </div>

              {categoryFeedback && (
                <p className="text-[11px] font-semibold text-emerald-700">{categoryFeedback}</p>
              )}

              {isSuperAdmin && showAdminCategoryManage && (
                <div className="p-2.5 rounded-xl bg-red-50/70 border border-red-200 space-y-1.5">
                  <p className="text-[10px] font-extrabold text-red-900">
                    एडमिन: किसी भी समस्या श्रेणी को हटाने के लिए ✕ पर क्लिक करें:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-red-200 text-[11px] font-semibold text-slate-800"
                      >
                        <span>{cat}</span>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategoryAdmin(cat)}
                            title={`"${cat}" श्रेणी हटाएं`}
                            className="text-red-600 hover:text-red-800 p-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Complaints Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {complaintPagination.visibleItems.map((c) => {
              const hasLiked = currentUser && c.likedBy?.includes(currentUser.mobile);
              const photos = c.mediaUrls || [];
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedComplaint(c)}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:border-blue-400 transition cursor-pointer space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded">
                          {c.ticketNumber}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {c.wardLocality.split('(')[0]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {getStatusBadge(c.status)}
                        {isSuperAdmin && onUpdateComplaint && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditComplaintModal(c);
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 transition cursor-pointer"
                            title="जनसमस्या एडिट करें (एडमिन)"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(() => {
                          const normMob = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
                          const cleanUMob = normMob(currentUser?.mobile);
                          const isComplaintOwner = Boolean(
                            currentUser &&
                              ((c.userId && currentUser.id && c.userId === currentUser.id) ||
                                (cleanUMob.length === 10 && normMob(c.userMobile) === cleanUMob))
                          );
                          if ((!isSuperAdmin && !isComplaintOwner) || !onDeleteComplaint) return null;
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteComplaint(c.id);
                              }}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 transition cursor-pointer"
                              title="जनसमस्या डिलीट करें"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          );
                        })()}
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                      {c.title}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>

                    {/* Attached Complaint Photos Preview on Card */}
                    {photos.length > 0 && (
                      <div className="flex items-center gap-2 pt-1 overflow-x-auto">
                        {photos.slice(0, 3).map((imgUrl, idx) => (
                          <div
                            key={idx}
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewPhotoUrl(imgUrl);
                            }}
                            className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 hover:opacity-90"
                          >
                            <img
                              src={imgUrl}
                              alt={`समस्या फोटो ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                        {photos.length > 3 && (
                          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1.5 rounded-xl border border-blue-200 shrink-0">
                            +{photos.length - 3} और फोटो
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onLikeComplaint) onLikeComplaint(c.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold transition cursor-pointer ${
                          hasLiked
                            ? 'text-pink-600 bg-pink-50 border border-pink-200'
                            : 'text-slate-600 hover:text-pink-600 hover:bg-slate-50'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                        <span>{c.likes || 0}</span>
                      </button>

                      <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                        <MessageCircle className="w-3.5 h-3.5 text-blue-600" />
                        <span>{(c.comments?.length || 0) + (c.updates?.length || 0)}</span>
                      </span>

                      {photos.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <Images className="w-3.5 h-3.5" />
                          <span>{photos.length}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleCopyComplaintLink(c.ticketNumber, e)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-bold transition cursor-pointer ${
                          copiedComplaintKey === c.ticketNumber
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200'
                        }`}
                        title="इस समस्या की सीधी लिंक कॉपी करें"
                      >
                        {copiedComplaintKey === c.ticketNumber ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>कॉपी!</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3 h-3 text-blue-600" />
                            <span>लिंक</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleShareComplaint(c, e)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold transition cursor-pointer"
                        title="इस समस्या को शेयर करें"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>शेयर</span>
                      </button>
                    </div>

                    <span className="text-blue-600 font-semibold flex items-center gap-0.5 shrink-0">
                      विवरण <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <ListSeeMoreBar
            totalCount={complaintPagination.totalCount}
            visibleCount={complaintPagination.visibleCount}
            remainingCount={complaintPagination.remainingCount}
            hasMore={complaintPagination.hasMore}
            canCollapse={complaintPagination.canCollapse}
            step={complaintPagination.step}
            itemLabel="जनसमस्याएं"
            onShowMore={complaintPagination.showMore}
            onShowAll={complaintPagination.showAll}
            onShowLess={complaintPagination.showLess}
          />

          {filteredComplaints.length === 0 && (
            <div className="text-center py-12 px-6 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="w-14 h-14 bg-blue-50 text-[#1e3a8a] rounded-2xl flex items-center justify-center mx-auto border border-blue-100 shadow-2xs">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  {complaints.length === 0
                    ? 'वर्तमान में कोई जनसमस्या दर्ज नहीं है'
                    : 'खोज के अनुसार कोई जनसमस्या नहीं मिली'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {complaints.length === 0
                    ? 'बड़नगर शहर अथवा अपने वार्ड में किसी भी सार्वजनिक समस्या (नाली, सड़क, स्ट्रीट लाइट, कचरा, पेयजल) के त्वरित निवारण हेतु नागरिक सीधे फोटो सहित नई शिकायत दर्ज कर सकते हैं।'
                    : 'कृपया फ़िल्टर रीसेट करें या दूसरा टिकट क्रमांक खोजें।'}
                </p>
              </div>
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => setActiveTab('NEW')}
                  className="px-5 py-2.5 bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>नई जनसमस्या दर्ज करें</span>
                </button>
                {complaints.length > 0 && (
                  <button
                    onClick={() => {
                      setSearchTicket('');
                      setSelectedCategory('ALL');
                      setSelectedWard('ALL');
                    }}
                    className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                  >
                    सभी शिकायतें देखें
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* Complaint Detail & Chronological Lifecycle Timeline Modal */}
      {!isFocusedDirectComplaint && selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start border-b pb-3 gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm font-black text-[#1e3a8a]">
                    {selectedComplaint.ticketNumber}
                  </span>
                  {getStatusBadge(selectedComplaint.status)}
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {selectedComplaint.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedComplaint.wardLocality} • शिकायतकर्ता: {selectedComplaint.userName}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {isSuperAdmin && onUpdateComplaint && (
                  <button
                    type="button"
                    onClick={() => openEditComplaintModal(selectedComplaint)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition cursor-pointer"
                    title="जनसमस्या एडिट करें (एडमिन)"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>एडिट करें</span>
                  </button>
                )}
                {(() => {
                  const normMob = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
                  const cleanUMob = normMob(currentUser?.mobile);
                  const isComplaintOwner = Boolean(
                    currentUser &&
                      ((selectedComplaint.userId &&
                        currentUser.id &&
                        selectedComplaint.userId === currentUser.id) ||
                        (cleanUMob.length === 10 &&
                          normMob(selectedComplaint.userMobile) === cleanUMob))
                  );
                  if ((!isSuperAdmin && !isComplaintOwner) || !onDeleteComplaint) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteComplaint(selectedComplaint.id);
                        setSelectedComplaint(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition cursor-pointer"
                      title="जनसमस्या हटाएं"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>डिलीट करें</span>
                    </button>
                  );
                })()}
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="text-slate-400 hover:text-slate-600 text-sm p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Direct Shareable Link Bar inside Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <span className="text-[11px] font-mono font-bold text-blue-900 truncate max-w-[260px] sm:max-w-[320px]">
                  {getComplaintDirectUrl(selectedComplaint.ticketNumber)}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyComplaintLink(selectedComplaint.ticketNumber)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                      copiedComplaintKey === selectedComplaint.ticketNumber
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white hover:bg-blue-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    {copiedComplaintKey === selectedComplaint.ticketNumber ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>कॉपी हुई!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-blue-600" />
                        <span>लिंक कॉपी</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareComplaint(selectedComplaint)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>शेयर करें</span>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedComplaint.title}</h3>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedComplaint.description}
                </p>
              </div>

              {/* Attached Complaint Photos Gallery */}
              {selectedComplaint.mediaUrls && selectedComplaint.mediaUrls.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5 text-blue-600" />
                    <span>जनसमस्या के संलग्न फोटो ({selectedComplaint.mediaUrls.length})</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {selectedComplaint.mediaUrls.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        onClick={() => setPreviewPhotoUrl(imgUrl)}
                        className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-28 cursor-pointer group"
                      >
                        <img
                          src={imgUrl}
                          alt={`जनसमस्या फोटो ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          बड़ा देखें
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Department Referral Details */}
              {selectedComplaint.isOfficialForwarded && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-xs text-purple-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Building className="w-3.5 h-3.5" />
                    <span>संबद्ध शासकीय विभाग को प्रेषित</span>
                  </div>
                  <div className="text-[11px] space-y-0.5 text-purple-800">
                    <p>विभाग संदर्भ क्र: <strong>{selectedComplaint.officialDepartmentRef || 'NPB/GRIEV/2026'}</strong></p>
                    {selectedComplaint.assignedAdminName && (
                      <p>नोडल अधिकारी: {selectedComplaint.assignedAdminName}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Chronological Action & Resolution (निराकरण) Timeline */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>कार्रवाई एवं निराकरण इतिहास (Timeline)</span>
                  </h4>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    स्थायी निराकरण रिकॉर्ड
                  </span>
                </div>

                <div className="relative pl-5 border-l-2 border-slate-200 space-y-3 ml-2">
                  {selectedComplaint.updates.map((upd, idx) => (
                    <div key={upd.id} className="relative space-y-1.5 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/80">
                      <div className="absolute -left-[27px] top-3 w-3 h-3 rounded-full bg-blue-600 border-2 border-white ring-2 ring-blue-100" />
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-900">{upd.status}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">
                            {new Date(upd.createdAt).toLocaleDateString('hi-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isSuperAdmin && onDeleteComplaintUpdate && idx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteComplaintUpdate(selectedComplaint.id, upd.id);
                              }}
                              className="p-1 rounded bg-red-50 hover:bg-red-600 text-red-600 hover:text-white transition cursor-pointer"
                              title="निराकरण प्रविष्टि हटाएं (केवल सुपर एडमिन)"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">{upd.note}</p>

                      {upd.mediaUrls && upd.mediaUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {upd.mediaUrls.map((rImg, rIdx) => (
                            <img
                              key={rIdx}
                              src={rImg}
                              alt="निराकरण फोटो"
                              onClick={() => setPreviewPhotoUrl(rImg)}
                              className="w-16 h-16 rounded-lg object-cover border border-emerald-300 cursor-pointer hover:opacity-90"
                            />
                          ))}
                        </div>
                      )}

                      <div className="text-[10px] text-slate-500 flex items-center gap-1">
                        <User className="w-2.5 h-2.5" />
                        <span>द्वारा: {upd.authorName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Super Admin Exclusive Resolution (निराकरण) Form inside Complaint Modal */}
              {isSuperAdmin && onUpdateComplaintStatus && (
                <form
                  onSubmit={handleSuperAdminResolutionSubmit}
                  className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      <span>सुपर एडमिन निराकरण / स्थिति अपडेट पैनल</span>
                    </h4>
                    <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full">
                      केवल सुपर एडमिन
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">नई स्थिति चुनें *</label>
                      <select
                        value={adminStatus}
                        onChange={(e) => setAdminStatus(e.target.value as GrievanceStatus)}
                        className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white font-semibold"
                      >
                        <option value="RESOLVED">समस्या निवारित (Resolved)</option>
                        <option value="IN_PROGRESS">कार्य प्रगति पर (In Progress)</option>
                        <option value="FORWARDED_TO_AUTHORITY">विभाग को प्रेषित (Forwarded)</option>
                        <option value="UNDER_REVIEW">समीक्षा में (Under Review)</option>
                        <option value="REJECTED">अस्वीकृत (Rejected)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">विभाग संदर्भ क्रमांक (वैकल्पिक)</label>
                      <input
                        type="text"
                        value={adminDeptRef}
                        onChange={(e) => setAdminDeptRef(e.target.value)}
                        placeholder="उदा. NPB/2026/108"
                        className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-800 mb-1">
                      निराकरण / कार्रवाई का विवरण लिखें *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="जनसमस्या के निराकरण का विवरण लिखें..."
                      className="w-full text-xs p-2 rounded-xl border border-amber-300 bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-400 text-amber-900 text-xs font-bold cursor-pointer hover:bg-amber-100 transition">
                      <Camera className="w-3.5 h-3.5 text-amber-700" />
                      <span>
                        {uploadingResolutionPhotos
                          ? 'फोटो जुड़ रही है...'
                          : `निराकरण की फोटो जोड़ें (${adminResolutionPhotos.length})`}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleResolutionPhotosSelect}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={savingAdminResolution || !adminNote.trim()}
                      className="px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      {savingAdminResolution ? 'सहेजा जा रहा है...' : 'निराकरण स्थायी रूप से सहेजें'}
                    </button>
                  </div>

                  {adminResolutionPhotos.length > 0 && (
                    <div className="flex gap-2 pt-1 overflow-x-auto">
                      {adminResolutionPhotos.map((img, i) => (
                        <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border border-amber-400 shrink-0">
                          <img src={img} alt="निराकरण" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setAdminResolutionPhotos((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] flex items-center justify-center"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              )}

              {/* Citizen Like & Comments Section on Complaint */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-pink-600" />
                    <span>नागरिक समर्थन एवं टिप्पणियाँ ({selectedComplaint.comments?.length || 0})</span>
                  </h4>
                  {onLikeComplaint && (
                    <button
                      type="button"
                      onClick={() => {
                        onLikeComplaint(selectedComplaint.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-pink-500" />
                      <span>समर्थन करें ({selectedComplaint.likes || 0})</span>
                    </button>
                  )}
                </div>

                {selectedComplaint.comments && selectedComplaint.comments.length > 0 && (
                  <div className="space-y-2 max-h-40 overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {selectedComplaint.comments.map((cm) => (
                      <div key={cm.id} className="bg-white p-2 rounded-lg border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 text-[11px]">{cm.authorName}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(cm.createdAt).toLocaleDateString('hi-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-0.5">{cm.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {onCommentComplaint && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!complaintCommentInput.trim()) return;
                      setSubmittingComplaintComment(true);
                      try {
                        await onCommentComplaint(selectedComplaint.id, complaintCommentInput.trim());
                        setComplaintCommentInput('');
                      } finally {
                        setSubmittingComplaintComment(false);
                      }
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={complaintCommentInput}
                      onChange={(e) => setComplaintCommentInput(e.target.value)}
                      placeholder="इस समस्या पर अपनी टिप्पणी लिखें (शिकायतकर्ता को नोटिफिकेशन जाएगा)..."
                      className="flex-1 text-xs p-2 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={submittingComplaintComment || !complaintCommentInput.trim()}
                      className="px-3.5 py-2 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      कमेंट करें
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="pt-2 border-t flex justify-end">
              <button
                onClick={() => setSelectedComplaint(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                बंद करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal for Viewing Complaint / Resolution Photo */}
      {previewPhotoUrl && (
        <div
          onClick={() => setPreviewPhotoUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative max-w-3xl w-full flex flex-col items-center">
            <button
              type="button"
              onClick={() => setPreviewPhotoUrl(null)}
              className="self-end mb-2 px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold flex items-center gap-1 shadow-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>बंद करें</span>
            </button>
            <img
              src={previewPhotoUrl}
              alt="जनसमस्या फोटो"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] w-auto rounded-2xl object-contain border-2 border-white/20 shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Admin Edit Complaint Modal */}
      {editingComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <span>जनसमस्या एडिट करें ({editingComplaint.ticketNumber})</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingComplaint(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveComplaintEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">शीर्षक *</label>
                <input
                  type="text"
                  required
                  value={editComplaintForm.title}
                  onChange={(e) => setEditComplaintForm({ ...editComplaintForm, title: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">श्रेणी *</label>
                  <select
                    value={editComplaintForm.category}
                    onChange={(e) => setEditComplaintForm({ ...editComplaintForm, category: e.target.value as GrievanceCategory })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पता लिखें *</label>
                  <input
                    type="text"
                    required
                    value={editComplaintForm.wardLocality}
                    onChange={(e) => setEditComplaintForm({ ...editComplaintForm, wardLocality: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विवरण *</label>
                <textarea
                  rows={3}
                  required
                  value={editComplaintForm.description}
                  onChange={(e) => setEditComplaintForm({ ...editComplaintForm, description: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingComplaint(null)}
                  className="flex-1 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingComplaintEdit}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  {savingComplaintEdit ? 'सहेज रहे हैं...' : 'बदलाव सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
