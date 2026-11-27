import React, { useState, useRef, useEffect } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import { OptimizedWebPImage } from './OptimizedWebPImage';
import { compressFileToWebP } from '../utils/webpImage';
import {
  Store,
  Search,
  Filter,
  Phone,
  Clock,
  MapPin,
  Plus,
  BadgeCheck,
  Edit3,
  Trash2,
  Share2,
  Check,
  Camera,
  Sparkles,
  Star,
  MessageSquarePlus,
  User as UserIcon,
  Settings,
  X,
  ShoppingBag,
  Package,
  Crown,
  LogIn,
  Tag,
  Eye,
  EyeOff,
  ChevronRight,
  Link2,
  Copy,
  MessageCircle,
  Navigation,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { BusinessListing, BusinessProduct, ItemFeedbackReview, User } from '../types';
import { sanitizeImageSrc } from '../utils/security';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  BusinessLocationSetupModal,
  BusinessLocationSetupResult,
} from './BusinessLocationSetupModal';
import {
  saveAbandonedFormDraft,
  clearAbandonedFormDraft,
} from '../utils/abandonedDraftTracker';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

export const DIRECTORY_DEFAULT_CATEGORIES: string[] = [
  'किराना एवं दैनिक सामग्री',
  'कपड़ा एवं रेडीमेड परिधान',
  'हार्डवेयर एवं बिल्डिंग मटेरियल',
  'डॉक्टर एवं क्लिनिक',
  'सीए / वकील (CA & Advocate)',
  'मैकेनिक एवं रिपेयरिंग',
  'मेडिकल एवं फार्मेसी',
  'मिठाई एवं नमकीन',
  'इलेक्ट्रॉनिक्स एवं मोबाइल',
  'ऑटोमोबाइल एवं कृषि उपकरण',
  'होटल एवं खानपान',
  'अन्य सेवा एवं व्यापार',
];

export interface SelfListingDraftInput {
  businessName: string;
  ownerName: string;
  proprietorPhotoUrl?: string;
  category: string;
  description: string;
  address: string;
  contactNumber: string;
  openingHours: string;
  mapUrl?: string;
  locationLat?: number;
  locationLng?: number;
  imageUrl?: string;
}

interface DirectoryViewProps {
  businesses: BusinessListing[];
  categories?: string[];
  onUpdateCategories?: (payload: {
    categories: string[];
    renamed?: { oldName: string; newName: string };
    deletedCategory?: string;
  }) => Promise<void> | void;
  currentUser?: User | null;
  onAddBusiness: (businessData: Omit<BusinessListing, 'id' | 'isVerified' | 'isFeatured'>) => Promise<void>;
  onUpdateBusiness?: (id: string, businessData: Partial<BusinessListing>) => Promise<void>;
  onDeleteBusiness?: (id: string) => Promise<void>;
  onStartSelfListing?: (draftData: SelfListingDraftInput) => Promise<void>;
  onApproveBusiness?: (id: string) => Promise<void>;
  onRejectBusiness?: (id: string) => Promise<void>;
  onSubmitBusinessReview?: (
    businessId: string,
    reviews: ItemFeedbackReview[],
    latestReview?: ItemFeedbackReview
  ) => Promise<void>;
  isAdmin?: boolean;
  selectedBusinessId?: string;
  onSelectBusiness?: (id: string | null) => void;
  selectedProductId?: string;
  onSelectProduct?: (productId: string | null) => void;
  onOpenAuthModal?: () => void;
  onShareBusinessToPost?: (biz: BusinessListing) => Promise<void> | void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({
  businesses,
  categories: propCategories,
  onUpdateCategories,
  currentUser,
  onAddBusiness,
  onUpdateBusiness,
  onDeleteBusiness,
  onStartSelfListing,
  onApproveBusiness,
  onRejectBusiness,
  onSubmitBusinessReview,
  isAdmin = false,
  selectedBusinessId,
  onSelectBusiness,
  selectedProductId,
  onSelectProduct,
  onOpenAuthModal,
  onShareBusinessToPost,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const [sharedToPostId, setSharedToPostId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBizId, setEditingBizId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);
  const [copiedSection, setCopiedSection] = useState(false);
  const [confirmDeleteBizId, setConfirmDeleteBizId] = useState<string | null>(null);

  // Admin Category Management State (श्रेणी जोड़, एडिट व घटाएं)
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [editingCategoryOldName, setEditingCategoryOldName] = useState<string | null>(null);
  const [editingCategoryNewName, setEditingCategoryNewName] = useState('');
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<string | null>(null);
  const [categoryFeedbackMsg, setCategoryFeedbackMsg] = useState<string | null>(null);
  const [customCategoryInModal, setCustomCategoryInModal] = useState('');

  // Shop Star Rating & Feedback State
  const [openFeedbackBizId, setOpenFeedbackBizId] = useState<string | null>(null);
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [commentInput, setCommentInput] = useState<string>('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  const categories =
    Array.isArray(propCategories) && propCategories.length > 0
      ? Array.from(
          new Set(
            [
              ...propCategories,
              'किराना एवं दैनिक सामग्री',
              'कपड़ा एवं रेडीमेड परिधान',
              'हार्डवेयर एवं बिल्डिंग मटेरियल',
              'डॉक्टर एवं क्लिनिक',
              'सीए / वकील (CA & Advocate)',
              'मैकेनिक एवं रिपेयरिंग',
            ]
              .map((c) => String(c || '').trim())
              .filter(Boolean)
          )
        )
      : DIRECTORY_DEFAULT_CATEGORIES;

  const [adminVisibilityFilter, setAdminVisibilityFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN'>('ALL');

  // Self-Listing Form Modal State ("अपना व्यापार जोड़ें" - Step 1 -> Business Membership Step 2 -> Admin Approval)
  const [showSelfListingModal, setShowSelfListingModal] = useState(false);
  const [selfListingForm, setSelfListingForm] = useState({
    businessName: '',
    ownerName: currentUser?.fullName || '',
    proprietorPhotoUrl: '',
    category: categories[0] || 'किराना एवं दैनिक सामग्री',
    contactNumber: currentUser?.mobile
      ? String(currentUser.mobile).replace(/\D/g, '').slice(-10)
      : '',
    address: '',
    openingHours: 'प्रातः 9:00 से रात्रि 8:30 बजे तक',
    mapUrl: '',
    locationLat: undefined as number | undefined,
    locationLng: undefined as number | undefined,
    imageUrl: '',
    description: '',
  });
  const [submittingSelfListing, setSubmittingSelfListing] = useState(false);
  const [selfListingError, setSelfListingError] = useState<string | null>(null);
  const selfShopFileRef = useRef<HTMLInputElement | null>(null);
  const selfProprietorFileRef = useRef<HTMLInputElement | null>(null);
  const [processingApprovalBizId, setProcessingApprovalBizId] = useState<string | null>(null);
  const [locationSetupTarget, setLocationSetupTarget] = useState<'MAIN_FORM' | 'SELF_LISTING' | null>(null);

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    proprietorPhotoUrl: '',
    category: categories[0] || 'किराना एवं दैनिक सामग्री',
    description: '',
    address: '',
    contactNumber: '',
    contactNumbers: [''] as string[],
    openingHours: 'प्रातः 9:00 से रात्रि 8:30 बजे तक',
    mapUrl: '',
    locationLat: undefined as number | undefined,
    locationLng: undefined as number | undefined,
    imageUrl: '',
    ownerMobile: '',
    ownerUsername: '',
    isOwnerPromoted: false,
    isHidden: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const proprietorFileInputRef = useRef<HTMLInputElement | null>(null);
  const productFileInputRef = useRef<HTMLInputElement | null>(null);
  const [proprietorPhotoLightbox, setProprietorPhotoLightbox] = useState<{
    url: string;
    ownerName: string;
    businessName: string;
  } | null>(null);

  // Full Establishment Detail & Products View Modal State (opens when clicking an establishment card)
  const [detailBizId, setDetailBizId] = useState<string | null>(selectedBusinessId || null);

  // Admin Promotion Modal State (प्रतिष्ठान संचालक प्रमोशन)
  const [promotingBiz, setPromotingBiz] = useState<BusinessListing | null>(null);
  const [promoteForm, setPromoteForm] = useState({
    isOwnerPromoted: true,
    ownerMobile: '',
    ownerUsername: '',
  });
  const [savingPromotion, setSavingPromotion] = useState(false);
  const [actionBannerMsg, setActionBannerMsg] = useState<string | null>(null);

  // Product Photo & Info Modal State (प्रोडक्ट फोटो व जानकारी प्रबंधन)
  const [productModalBiz, setProductModalBiz] = useState<BusinessListing | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    price: '',
    description: '',
    imageUrl: '',
    images: [] as string[],
    inStock: true,
    isHidden: false,
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteProductKey, setConfirmDeleteProductKey] = useState<string | null>(null);

  // Lightbox Modal for Enlarged Product Photo & Full Info Preview
  const [previewProductState, setPreviewProductState] = useState<{
    biz: BusinessListing;
    product: BusinessProduct;
    photoIdx: number;
  } | null>(null);

  // Sync deep-linked establishment and product from URL so opening a shared product link directly opens the product details
  useEffect(() => {
    if (selectedBusinessId) {
      setDetailBizId(selectedBusinessId);
    }
    if (selectedProductId && businesses.length > 0) {
      let targetBiz = selectedBusinessId
        ? businesses.find((b) => b.id === selectedBusinessId)
        : undefined;
      let targetProd = targetBiz?.products?.find((p) => p.id === selectedProductId);

      if (!targetProd) {
        for (const b of businesses) {
          const found = (b.products || []).find((p) => p.id === selectedProductId);
          if (found) {
            targetBiz = b;
            targetProd = found;
            break;
          }
        }
      }

      if (
        targetBiz &&
        targetProd &&
        !(targetBiz.deletedProductIds || []).includes(targetProd.id) &&
        (!targetProd.isHidden || canManageShopProducts(targetBiz))
      ) {
        setDetailBizId(targetBiz.id);
        setPreviewProductState({
          biz: targetBiz,
          product: targetProd,
          photoIdx: 0,
        });
      }
    }
  }, [selectedBusinessId, selectedProductId, businesses]);

  // Extract all mobile/contact numbers of an establishment as a clean array
  const getBizMobileNumbers = (biz: BusinessListing): string[] => {
    const rawList: string[] = [];
    if (Array.isArray(biz.contactNumbers)) {
      for (const n of biz.contactNumbers) {
        if (n && String(n).trim()) rawList.push(String(n).trim());
      }
    }
    if (biz.contactNumber) {
      const parts = String(biz.contactNumber)
        .split(/[,/;|]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const p of parts) {
        if (!rawList.includes(p)) rawList.push(p);
      }
    }
    return rawList.length > 0 ? rawList : [biz.contactNumber || ''].filter(Boolean);
  };

  const showTempActionBanner = (msg: string) => {
    setActionBannerMsg(msg);
    setTimeout(() => setActionBannerMsg(null), 3500);
  };

  // Compress uploaded photo into lightweight WebP format (max 720px, q=0.72) for instant 4G loading
  const compressPhotoFile = (file: File, maxDim = 720): Promise<string> => {
    return compressFileToWebP(file, { maxDim, quality: 0.72 });
  };

  // Check if logged-in user matches the owner of an establishment (supports multiple owner mobile numbers)
  const isUserOwnerOfBiz = (biz: BusinessListing): boolean => {
    if (!currentUser) return false;
    const userMobile10 = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    const userUsername = String(currentUser.username || '').trim().replace(/^@+/, '').toLowerCase();
    const bizOwnerMobile10 = String(biz.ownerMobile || '').replace(/\D/g, '').slice(-10);
    const bizOwnerUsername = String(biz.ownerUsername || '').trim().replace(/^@+/, '').toLowerCase();

    const allBizMobiles10 = getBizMobileNumbers(biz)
      .map((n) => String(n || '').replace(/\D/g, '').slice(-10))
      .filter((n) => n.length === 10);

    if (biz.ownerUserId && currentUser.id && biz.ownerUserId === currentUser.id) return true;
    if (
      userMobile10.length === 10 &&
      (userMobile10 === bizOwnerMobile10 || allBizMobiles10.includes(userMobile10))
    ) {
      return true;
    }
    if (userUsername && bizOwnerUsername && userUsername === bizOwnerUsername) {
      return true;
    }
    return false;
  };

  // Check if logged-in user is the Admin-promoted owner of this establishment
  const isPromotedOwnerOfBiz = (biz: BusinessListing): boolean => {
    if (!currentUser) return false;
    const isOwner = isUserOwnerOfBiz(biz);
    if (!isOwner) return false;
    return Boolean(biz.isOwnerPromoted || currentUser.promotion?.isPromoted);
  };

  // Check if current user is Admin or Promoted User who can add/edit/hide/delete establishments & products
  const canManageShopProducts = (biz: BusinessListing): boolean => {
    if (isAdmin) return true;
    if (isPromotedOwnerOfBiz(biz)) return true;
    if (currentUser?.promotion?.isPromoted) {
      const dirPerm = currentUser.promotion.sectionPermissions?.find(
        (sp) => sp.sectionId === 'directory'
      );
      if (
        !dirPerm ||
        dirPerm.enabled ||
        dirPerm.canAdd ||
        dirPerm.canEdit ||
        dirPerm.canDelete ||
        dirPerm.canVerifyOrStatus
      ) {
        return true;
      }
    }
    return false;
  };

  const myPromotedBusinesses = businesses.filter((b) => isPromotedOwnerOfBiz(b));
  const hasAnyPromotedAccess = isAdmin || myPromotedBusinesses.length > 0 || Boolean(currentUser?.promotion?.isPromoted);

  const showTempCategoryFeedback = (msg: string) => {
    setCategoryFeedbackMsg(msg);
    setTimeout(() => setCategoryFeedbackMsg(null), 3000);
  };

  const handleAddCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (categories.includes(trimmed)) {
      showTempCategoryFeedback('यह श्रेणी पहले से मौजूद है।');
      return;
    }
    const nextCats = [...categories, trimmed];
    if (onUpdateCategories) {
      await onUpdateCategories({ categories: nextCats });
    }
    setNewCategoryInput('');
    showTempCategoryFeedback(`नई श्रेणी "${trimmed}" जोड़ दी गई!`);
  };

  const handleSaveCategoryEdit = async (oldName: string) => {
    const newTrimmed = editingCategoryNewName.trim();
    if (!newTrimmed || newTrimmed === oldName) {
      setEditingCategoryOldName(null);
      setEditingCategoryNewName('');
      return;
    }
    const nextCats = Array.from(
      new Set(categories.map((c) => (c === oldName ? newTrimmed : c)))
    );
    if (onUpdateCategories) {
      await onUpdateCategories({
        categories: nextCats,
        renamed: { oldName, newName: newTrimmed },
      });
    }
    if (selectedCategory === oldName) {
      setSelectedCategory(newTrimmed);
    }
    setEditingCategoryOldName(null);
    setEditingCategoryNewName('');
    showTempCategoryFeedback(`श्रेणी "${oldName}" को "${newTrimmed}" में अपडेट किया गया!`);
  };

  const handleDeleteCategoryItem = async (catToDelete: string) => {
    const nextCats = categories.filter((c) => c !== catToDelete);
    if (onUpdateCategories) {
      await onUpdateCategories({
        categories: nextCats,
        deletedCategory: catToDelete,
      });
    }
    if (selectedCategory === catToDelete) {
      setSelectedCategory('ALL');
    }
    setConfirmDeleteCategory(null);
    showTempCategoryFeedback(`श्रेणी "${catToDelete}" हटा दी गई।`);
  };

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const sectionShareUrl = `${PUBLIC_SITE_ORIGIN}/directory`;

  // Pending self-listed businesses waiting for Admin approval after completing Business Membership
  const pendingApprovalBusinesses = businesses.filter(
    (b) => b.approvalStatus === 'PENDING_APPROVAL'
  );
  const isUnapprovedSelfListing = (b: BusinessListing): boolean =>
    b.approvalStatus === 'PENDING_PAYMENT' ||
    b.approvalStatus === 'PENDING_APPROVAL' ||
    b.approvalStatus === 'REJECTED';

  // Regular citizens/guests NEVER see unapproved or hidden listings; live directory shows approved establishments
  const visibleBusinesses = businesses.filter(
    (b) => !isUnapprovedSelfListing(b) && (!b.isHidden || canManageShopProducts(b))
  );
  const hiddenBizCount = visibleBusinesses.filter((b) => Boolean(b.isHidden)).length;
  const activeBizCount = visibleBusinesses.filter((b) => !b.isHidden).length;

  // Sort: Selected business always first if active
  const selectedBiz = selectedBusinessId
    ? visibleBusinesses.find((b) => b.id === selectedBusinessId)
    : undefined;

  const filteredBusinesses = (selectedBiz ? [selectedBiz] : visibleBusinesses)
    .filter((b) => {
      if (selectedBiz) return b.id === selectedBiz.id;
      if (hasAnyPromotedAccess) {
        if (adminVisibilityFilter === 'VISIBLE' && b.isHidden) return false;
        if (adminVisibilityFilter === 'HIDDEN' && !b.isHidden) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          b.businessName.toLowerCase().includes(q) ||
          b.ownerName.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.contactNumber.toLowerCase().includes(q) ||
          (Array.isArray(b.contactNumbers) &&
            b.contactNumbers.some((n) => String(n || '').toLowerCase().includes(q))) ||
          (Array.isArray(b.products) &&
            b.products.some(
              (p) =>
                String(p.name || '').toLowerCase().includes(q) ||
                String(p.description || '').toLowerCase().includes(q) ||
                String(p.price || '').toLowerCase().includes(q)
            ));
        if (!match) return false;
      }
      if (selectedCategory !== 'ALL' && b.category !== selectedCategory) return false;
      return true;
    })
    .sort((a, b) => {
      if (selectedBusinessId) {
        if (a.id === selectedBusinessId) return -1;
        if (b.id === selectedBusinessId) return 1;
      }
      return 0;
    });

  const businessPagination = useListPagination(filteredBusinesses, {
    initialCount: 12,
    step: 12,
    resetKey: `${searchQuery}|${selectedCategory}|${adminVisibilityFilter}|${selectedBusinessId || ''}`,
  });

  const getBizRatingStats = (biz: BusinessListing) => {
    const revs = biz.reviews || [];
    if (revs.length === 0) return { avg: 0, count: 0 };
    const sum = revs.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return {
      avg: Number((sum / revs.length).toFixed(1)),
      count: revs.length,
    };
  };

  const handleToggleFeedbackPanel = (biz: BusinessListing) => {
    if (openFeedbackBizId === biz.id) {
      setOpenFeedbackBizId(null);
      setEditingReviewId(null);
      return;
    }
    setOpenFeedbackBizId(biz.id);
    setEditingReviewId(null);

    if (currentUser) {
      const existing = (biz.reviews || []).find(
        (r) =>
          (r.userId && r.userId === currentUser.id) ||
          (r.username &&
            currentUser.username &&
            r.username.toLowerCase() === currentUser.username.toLowerCase()) ||
          (r.userMobile && currentUser.mobile && r.userMobile === currentUser.mobile)
      );
      if (existing) {
        setRatingInput(existing.rating || 5);
        setCommentInput(existing.comment || '');
        setEditingReviewId(existing.id);
        return;
      }
    }
    setRatingInput(5);
    setCommentInput('');
  };

  const handleSaveBizReviews = async (
    biz: BusinessListing,
    nextReviews: ItemFeedbackReview[],
    latestReview?: ItemFeedbackReview
  ) => {
    if (onSubmitBusinessReview) {
      await onSubmitBusinessReview(biz.id, nextReviews, latestReview);
    } else if (onUpdateBusiness) {
      await onUpdateBusiness(biz.id, { reviews: nextReviews } as any);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent, biz: BusinessListing) => {
    e.preventDefault();
    if (!currentUser) return;

    const currentReviews = [...(biz.reviews || [])];
    const cleanRating = Math.min(5, Math.max(1, Number(ratingInput) || 5));
    const cleanComment = commentInput.trim();

    setSubmittingReview(true);
    try {
      let nextReviews: ItemFeedbackReview[];
      let submittedReviewObj: ItemFeedbackReview | undefined;

      if (editingReviewId) {
        const targetIdx = currentReviews.findIndex((r) => r.id === editingReviewId);
        if (targetIdx >= 0) {
          const orig = currentReviews[targetIdx];
          submittedReviewObj = {
            ...orig,
            rating: cleanRating,
            comment: cleanComment,
            updatedAt: new Date().toISOString(),
          };
          currentReviews[targetIdx] = submittedReviewObj;
          nextReviews = currentReviews;
        } else {
          nextReviews = currentReviews;
        }
      } else {
        const existingIdx = currentReviews.findIndex(
          (r) =>
            (r.userId && r.userId === currentUser.id) ||
            (r.username &&
              currentUser.username &&
              r.username.toLowerCase() === currentUser.username.toLowerCase()) ||
            (r.userMobile && currentUser.mobile && r.userMobile === currentUser.mobile)
        );

        const newReviewObj: ItemFeedbackReview = {
          id: existingIdx >= 0 ? currentReviews[existingIdx].id : `bizrev-${Date.now()}`,
          userId: currentUser.id,
          username: currentUser.username,
          userName: currentUser.fullName,
          userMobile: currentUser.mobile,
          rating: cleanRating,
          comment: cleanComment,
          createdAt:
            existingIdx >= 0
              ? currentReviews[existingIdx].createdAt
              : new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        submittedReviewObj = newReviewObj;

        if (existingIdx >= 0) {
          currentReviews[existingIdx] = newReviewObj;
          nextReviews = currentReviews;
        } else {
          nextReviews = [newReviewObj, ...currentReviews];
        }
      }

      await handleSaveBizReviews(biz, nextReviews, submittedReviewObj);
      setEditingReviewId(null);
      setCommentInput('');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (biz: BusinessListing, reviewId: string) => {
    const nextReviews = (biz.reviews || []).filter((r) => r.id !== reviewId);
    await handleSaveBizReviews(biz, nextReviews);
    if (editingReviewId === reviewId) {
      setEditingReviewId(null);
      setCommentInput('');
      setRatingInput(5);
    }
  };

  const handleCopySectionLink = async () => {
    const text = `हम बड़नगर वाले — स्थानीय बाजार व व्यापार निर्देशिका\n${sectionShareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSection(true);
      setTimeout(() => setCopiedSection(false), 2500);
    } catch {
      const input = document.createElement('textarea');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedSection(true);
      setTimeout(() => setCopiedSection(false), 2500);
    }
  };

  const handleShareBusinessItem = async (biz: BusinessListing) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    const directUrl = `${origin}/directory/${encodeURIComponent(biz.id)}`;
    const stats = getBizRatingStats(biz);
    const ratingLine = stats.count > 0 ? `\nरेटिंग: ⭐ ${stats.avg}/5 (${stats.count} फीडबैक)` : '';
    const mobileDisplay = getBizMobileNumbers(biz).join(', ');
    const shareBody = `हम बड़नगर वाले — ${biz.businessName} (${biz.category})\nसंचालक: ${biz.ownerName}${ratingLine}\nस्थान: ${biz.address}\nमोबाइल: ${mobileDisplay}\nसीधी लिंक:`;
    const shareText = `${shareBody} ${directUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `हम बड़नगर वाले — ${biz.businessName}`,
          text: shareBody,
          url: directUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(biz.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      const input = document.createElement('textarea');
      input.value = shareText;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedId(biz.id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  // Build direct shareable link for a specific establishment product
  const getProductDirectUrl = (biz: BusinessListing, prod: BusinessProduct): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/directory/${encodeURIComponent(biz.id)}/product/${encodeURIComponent(prod.id)}`;
  };

  // Format mobile number for WhatsApp (defaulting 10-digit Indian mobile numbers to 91 prefix)
  const formatWhatsAppPhone = (rawPhone: string): string => {
    const digitsOnly = String(rawPhone || '').replace(/\D/g, '');
    if (digitsOnly.length === 10) return `91${digitsOnly}`;
    if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) return `91${digitsOnly.slice(1)}`;
    return digitsOnly;
  };

  // Build WhatsApp URL for contacting an establishment owner directly about their shop/establishment
  const buildBizWhatsAppUrl = (biz: BusinessListing, customNumber?: string): string => {
    const numbers = getBizMobileNumbers(biz);
    const chosenNumber = customNumber || numbers[0] || biz.contactNumber || '';
    const waPhone = formatWhatsAppPhone(chosenNumber);
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    const directUrl = `${origin}/directory/${encodeURIComponent(biz.id)}`;
    const message = `नमस्ते ${biz.ownerName || ''} जी, मैंने बड़नगर डिजिटल डायरेक्टरी पर आपके प्रतिष्ठान "${biz.businessName}" (${biz.category}) की जानकारी देखी। मुझे इसके संबंध में जानकारी चाहिए।\n📍 पता: ${biz.address}\n🔗 प्रतिष्ठान लिंक: ${directUrl}`;
    const encodedText = encodeURIComponent(message);
    return waPhone
      ? `https://wa.me/${waPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;
  };

  // Build safe Call Now tel: URI
  const buildBizTelUrl = (biz: BusinessListing, customNumber?: string): string => {
    const numbers = getBizMobileNumbers(biz);
    const chosenNumber = customNumber || numbers[0] || biz.contactNumber || '';
    const digitsOnly = String(chosenNumber || '').replace(/\D/g, '');
    if (digitsOnly.length === 10) return `tel:+91${digitsOnly}`;
    if (digitsOnly.length > 0) return `tel:+${digitsOnly}`;
    return 'tel:';
  };

  // Build safe Google Maps Location URL (uses sanitized custom http(s) mapUrl or auto-generated Badnagar search link)
  const buildBizGoogleMapsUrl = (biz: BusinessListing): string => {
    const raw = String(biz.mapUrl || '').trim();
    if (raw) {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return parsed.toString();
        }
      } catch {
        // Fallback to query-based Google Maps search
      }
    }
    const queryText = [biz.businessName, biz.address || 'Badnagar', 'Badnagar', 'Madhya Pradesh']
      .filter(Boolean)
      .join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
  };

  const persistDirectoryHalfFilledDraft = (useBeacon = false) => {
    if (!currentUser) return;
    saveAbandonedFormDraft({
      currentUser,
      module: 'directory',
      stage: 'HALF_FILLED_FORM',
      formData: {
        'दुकान/व्यापार का नाम': selfListingForm.businessName,
        'संचालक का नाम': selfListingForm.ownerName,
        'श्रेणी': selfListingForm.category,
        'मोबाइल नंबर': selfListingForm.contactNumber,
        'पूरा पता': selfListingForm.address,
        'खुलने का समय': selfListingForm.openingHours,
        'Google Maps लिंक': selfListingForm.mapUrl,
        'व्यापार विवरण': selfListingForm.description,
        'दुकान फोटो': selfListingForm.imageUrl,
        'संचालक फोटो': selfListingForm.proprietorPhotoUrl,
      },
      ignoreKeysForMeaningfulness: [
        'संचालक का नाम',
        'श्रेणी',
        'मोबाइल नंबर',
        'खुलने का समय',
      ],
      useBeacon,
    });
  };

  useEffect(() => {
    if (!showSelfListingModal || !currentUser) return;
    const timer = setTimeout(() => {
      persistDirectoryHalfFilledDraft(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [showSelfListingModal, currentUser, selfListingForm]);

  useEffect(() => {
    if (!showSelfListingModal || !currentUser) return;
    const handleUnload = () => persistDirectoryHalfFilledDraft(true);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [showSelfListingModal, currentUser, selfListingForm]);

  const closeSelfListingModal = () => {
    persistDirectoryHalfFilledDraft(false);
    setShowSelfListingModal(false);
  };

  const openSelfListingModal = () => {
    if (!currentUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setSelfListingError(null);
    setSelfListingForm({
      businessName: '',
      ownerName: currentUser?.fullName || '',
      proprietorPhotoUrl: '',
      category:
        selectedCategory !== 'ALL' && categories.includes(selectedCategory)
          ? selectedCategory
          : categories[0] || 'किराना एवं दैनिक सामग्री',
      contactNumber: currentUser?.mobile
        ? String(currentUser.mobile).replace(/\D/g, '').slice(-10)
        : '',
      address: '',
      openingHours: 'प्रातः 9:00 से रात्रि 8:30 बजे तक',
      mapUrl: '',
      locationLat: undefined,
      locationLng: undefined,
      imageUrl: '',
      description: '',
    });
    setShowSelfListingModal(true);
  };

  const handleSelfShopPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 15 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressPhotoFile(file);
      setSelfListingForm((prev) => ({ ...prev, imageUrl: compressed }));
    } catch {}
    e.target.value = '';
  };

  const handleSelfProprietorPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 15 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressPhotoFile(file);
      setSelfListingForm((prev) => ({ ...prev, proprietorPhotoUrl: compressed }));
    } catch {}
    e.target.value = '';
  };

  const handleSubmitSelfListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelfListingError(null);
    if (!currentUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    const cleanMobile10 = String(selfListingForm.contactNumber || '').replace(/\D/g, '').slice(-10);
    if (!selfListingForm.businessName.trim() || !selfListingForm.ownerName.trim()) {
      setSelfListingError('कृपया दुकान/व्यापार का नाम और संचालक का नाम दर्ज करें।');
      return;
    }
    if (cleanMobile10.length !== 10) {
      setSelfListingError('कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।');
      return;
    }
    if (!selfListingForm.address.trim()) {
      setSelfListingError('कृपया दुकान / प्रतिष्ठान का पूरा पता दर्ज करें।');
      return;
    }
    if (selfListingForm.mapUrl.trim()) {
      try {
        const parsed = new URL(selfListingForm.mapUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setSelfListingError('कृपया वैध Google Maps लिंक (https://...) दर्ज करें या खाली छोड़ दें।');
          return;
        }
      } catch {
        setSelfListingError('कृपया वैध Google Maps लिंक (https://...) दर्ज करें या खाली छोड़ दें।');
        return;
      }
    }

    if (!onStartSelfListing) return;
    setSubmittingSelfListing(true);
    try {
      await onStartSelfListing({
        businessName: selfListingForm.businessName.trim(),
        ownerName: selfListingForm.ownerName.trim(),
        proprietorPhotoUrl: selfListingForm.proprietorPhotoUrl.trim() || undefined,
        category: selfListingForm.category || categories[0] || 'किराना एवं दैनिक सामग्री',
        contactNumber: cleanMobile10,
        address: selfListingForm.address.trim(),
        openingHours: selfListingForm.openingHours.trim() || 'प्रातः 9:00 से रात्रि 8:30 बजे तक',
        mapUrl: selfListingForm.mapUrl.trim() || undefined,
        locationLat: selfListingForm.locationLat,
        locationLng: selfListingForm.locationLng,
        imageUrl: selfListingForm.imageUrl.trim() || undefined,
        description: selfListingForm.description.trim(),
      });
      clearAbandonedFormDraft({
        currentUser,
        module: 'directory',
        stage: 'HALF_FILLED_FORM',
      });
      setShowSelfListingModal(false);
    } catch (err: any) {
      setSelfListingError(err?.message || 'विवरण सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmittingSelfListing(false);
    }
  };

  // Build WhatsApp URL for inquiring about a specific product so complete product info reaches the establishment owner
  const buildProductWhatsAppOwnerUrl = (
    biz: BusinessListing,
    prod: BusinessProduct,
    customNumber?: string
  ): string => {
    const numbers = getBizMobileNumbers(biz);
    const chosenNumber = customNumber || numbers[0] || biz.contactNumber || '';
    const waPhone = formatWhatsAppPhone(chosenNumber);
    const directProductUrl = getProductDirectUrl(biz, prod);
    const pricePart = prod.price ? `\n💰 कीमत / दर: ${prod.price}` : '';
    const descPart = prod.description ? `\n📝 प्रोडक्ट विवरण: ${prod.description}` : '';
    const message = `नमस्ते ${biz.ownerName || ''} जी, मुझे आपके प्रतिष्ठान "${biz.businessName}" के इस प्रोडक्ट के बारे में जानकारी चाहिए:\n\n🛍️ प्रोडक्ट का नाम: ${prod.name}${pricePart}${descPart}\n🏪 प्रतिष्ठान: ${biz.businessName} (${biz.category})\n📍 पता: ${biz.address}\n🔗 प्रोडक्ट की सीधी लिंक: ${directProductUrl}`;
    const encodedText = encodeURIComponent(message);
    return waPhone
      ? `https://wa.me/${waPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;
  };

  const buildProductShareMessage = (
    biz: BusinessListing,
    prod: BusinessProduct,
    includeUrl = true
  ): string => {
    const directProductUrl = getProductDirectUrl(biz, prod);
    const mobileDisplay = getBizMobileNumbers(biz).join(', ');
    const pricePart = prod.price ? `\n💰 कीमत / दर: ${prod.price}` : '';
    const linkLine = includeUrl
      ? `\n🔗 प्रोडक्ट की सीधी लिंक: ${directProductUrl}`
      : `\n🔗 प्रोडक्ट की सीधी लिंक:`;
    return `🛍️ प्रोडक्ट: ${prod.name}${pricePart}\n📝 जानकारी: ${prod.description}\n🏪 प्रतिष्ठान: ${biz.businessName} (संचालक: ${biz.ownerName})\n📍 पता: ${biz.address}\n💬 WhatsApp नंबर: ${mobileDisplay}${linkLine}`;
  };

  const handleCopyProductLink = async (biz: BusinessListing, prod: BusinessProduct) => {
    const shareText = buildProductShareMessage(biz, prod, true);
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const input = document.createElement('textarea');
      input.value = shareText;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedProductId(prod.id);
    setTimeout(() => setCopiedProductId(null), 2500);
    showTempActionBanner(
      `🔗 प्रोडक्ट "${prod.name}" की लिंक कॉपी हो गई है! अब आप इसे WhatsApp या मैसेज में भेजकर प्रोडक्ट की जानकारी दे सकते हैं।`
    );
  };

  const handleShareProductLink = async (biz: BusinessListing, prod: BusinessProduct) => {
    const directProductUrl = getProductDirectUrl(biz, prod);
    const shareBody = buildProductShareMessage(biz, prod, false);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${prod.name} — ${biz.businessName}`,
          text: shareBody,
          url: directProductUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    await handleCopyProductLink(biz, prod);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressPhotoFile(file);
      setForm((prev) => ({ ...prev, imageUrl: compressed }));
    } catch {}
    e.target.value = '';
  };

  const handleProprietorPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    try {
      const compressed = await compressPhotoFile(file);
      setForm((prev) => ({ ...prev, proprietorPhotoUrl: compressed }));
    } catch {}
    e.target.value = '';
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const uploadedUrls: string[] = [];
    for (const file of files.slice(0, 6)) {
      if (file.size <= 15 * 1024 * 1024) {
        try {
          const dataUrl = await compressPhotoFile(file);
          if (dataUrl) uploadedUrls.push(dataUrl);
        } catch {}
      }
    }
    if (uploadedUrls.length > 0) {
      setProductForm((prev) => {
        const nextImages = Array.from(
          new Set([...(prev.images || []), ...(prev.imageUrl ? [prev.imageUrl] : []), ...uploadedUrls])
        );
        return {
          ...prev,
          imageUrl: nextImages[0] || '',
          images: nextImages,
        };
      });
    }
    e.target.value = '';
  };

  const openPromoteOwnerModal = (biz: BusinessListing) => {
    const defaultMobile = String(biz.ownerMobile || biz.contactNumber || '')
      .replace(/\D/g, '')
      .slice(-10);
    setPromotingBiz(biz);
    setPromoteForm({
      isOwnerPromoted: true,
      ownerMobile: defaultMobile,
      ownerUsername: biz.ownerUsername || '',
    });
  };

  const handleSaveOwnerPromotion = async (e: React.FormEvent, overridePromoted?: boolean) => {
    e.preventDefault();
    if (!promotingBiz || !onUpdateBusiness) return;
    const nextPromoted =
      overridePromoted !== undefined ? overridePromoted : promoteForm.isOwnerPromoted;
    const cleanMobile = String(
      promoteForm.ownerMobile || promotingBiz.contactNumber || ''
    )
      .replace(/\D/g, '')
      .slice(-10);
    const cleanUsername = String(promoteForm.ownerUsername || '')
      .trim()
      .replace(/^@+/, '')
      .toLowerCase();

    setSavingPromotion(true);
    try {
      await onUpdateBusiness(promotingBiz.id, {
        isOwnerPromoted: nextPromoted,
        ownerMobile: cleanMobile,
        ownerUsername: cleanUsername,
        promotedAt: nextPromoted ? new Date().toISOString() : undefined,
        promotedBy: nextPromoted ? currentUser?.fullName || 'सुपर एडमिन' : undefined,
      });
      setPromotingBiz(null);
      showTempActionBanner(
        nextPromoted
          ? `✅ "${promotingBiz.businessName}" के संचालक (${promotingBiz.ownerName}) को प्रमोट कर दिया गया है! अब वे अपने प्रोडक्ट की फोटो व जानकारी जोड़ सकते हैं।`
          : `ℹ️ "${promotingBiz.businessName}" के संचालक का प्रोडक्ट अपलोड प्रमोशन हटाया गया।`
      );
    } finally {
      setSavingPromotion(false);
    }
  };

  const openAddProductModal = (biz: BusinessListing) => {
    if (!canManageShopProducts(biz)) return;
    setProductModalBiz(biz);
    setEditingProductId(null);
    setProductForm({
      name: '',
      price: '',
      description: '',
      imageUrl: '',
      images: [],
      inStock: true,
      isHidden: false,
    });
  };

  const openEditProductModal = (biz: BusinessListing, product: BusinessProduct) => {
    if (!canManageShopProducts(biz)) return;
    const imgs = Array.from(
      new Set([
        ...(product.imageUrl ? [product.imageUrl] : []),
        ...(Array.isArray(product.images) ? product.images : []),
      ].filter(Boolean))
    );
    setProductModalBiz(biz);
    setEditingProductId(product.id);
    setProductForm({
      name: product.name || '',
      price: product.price || '',
      description: product.description || '',
      imageUrl: imgs[0] || '',
      images: imgs,
      inStock: product.inStock !== false,
      isHidden: Boolean(product.isHidden),
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productModalBiz || !onUpdateBusiness) return;
    if (!canManageShopProducts(productModalBiz)) return;
    if (!productForm.name.trim() || !productForm.description.trim()) return;

    const currentBiz = businesses.find((b) => b.id === productModalBiz.id) || productModalBiz;
    const existingProducts = Array.isArray(currentBiz.products) ? [...currentBiz.products] : [];

    const combinedImages = Array.from(
      new Set(
        [
          ...(productForm.imageUrl.trim() ? [productForm.imageUrl.trim()] : []),
          ...(productForm.images || []).map((u) => u.trim()),
        ].filter(Boolean)
      )
    );

    const primaryImage = combinedImages[0] || undefined;
    const nowIso = new Date().toISOString();

    setSavingProduct(true);
    try {
      let nextProducts: BusinessProduct[];
      let targetSavedId = editingProductId || '';
      if (editingProductId) {
        nextProducts = existingProducts.map((p) =>
          p.id === editingProductId
            ? {
                ...p,
                name: productForm.name.trim(),
                price: productForm.price.trim() || undefined,
                description: productForm.description.trim(),
                imageUrl: primaryImage,
                images: combinedImages,
                inStock: productForm.inStock,
                isHidden: Boolean(productForm.isHidden),
                lockedPermanent: true,
                updatedAt: nowIso,
              }
            : p
        );
      } else {
        targetSavedId = `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const newProd: BusinessProduct = {
          id: targetSavedId,
          name: productForm.name.trim(),
          price: productForm.price.trim() || undefined,
          description: productForm.description.trim(),
          imageUrl: primaryImage,
          images: combinedImages,
          inStock: productForm.inStock,
          isHidden: Boolean(productForm.isHidden),
          addedBy: currentUser?.fullName || 'संचालक / एडमिन',
          lockedPermanent: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextProducts = [newProd, ...existingProducts];
      }

      const nextDeletedProductIds = (currentBiz.deletedProductIds || []).filter(
        (pid) => pid !== targetSavedId
      );

      await onUpdateBusiness(currentBiz.id, {
        products: nextProducts,
        deletedProductIds: nextDeletedProductIds,
      });
      const savedProd = nextProducts.find((p) => p.id === targetSavedId) || nextProducts[0];
      setProductModalBiz(null);
      setEditingProductId(null);
      setDetailBizId(currentBiz.id);
      if (onSelectBusiness) onSelectBusiness(currentBiz.id);
      if (savedProd && onSelectProduct) onSelectProduct(savedProd.id);
      showTempActionBanner(
        editingProductId
          ? `✅ प्रोडक्ट "${productForm.name.trim()}" स्थायी रूप से अपडेट हो गया! इसे केवल एडमिन और प्रमोटेड यूजर ही हाइड या हटा सकते हैं।`
          : `✅ नया प्रोडक्ट "${productForm.name.trim()}" स्थायी रूप से जोड़ दिया गया और इसकी सीधी लिंक बन गई है! इसे केवल एडमिन और प्रमोटेड यूजर ही हाइड या हटा सकते हैं।`
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleHideProduct = async (biz: BusinessListing, product: BusinessProduct) => {
    if (!canManageShopProducts(biz) || !onUpdateBusiness) return;
    const nextHidden = !product.isHidden;
    const nowIso = new Date().toISOString();
    const nextProducts = (biz.products || []).map((p) =>
      p.id === product.id
        ? { ...p, isHidden: nextHidden, lockedPermanent: true, updatedAt: nowIso }
        : p
    );
    await onUpdateBusiness(biz.id, { products: nextProducts });
    if (previewProductState && previewProductState.product.id === product.id) {
      setPreviewProductState({
        ...previewProductState,
        product: { ...product, isHidden: nextHidden, updatedAt: nowIso },
      });
    }
    showTempActionBanner(
      nextHidden
        ? `👁️‍🗨️ प्रोडक्ट "${product.name}" को हाइड (छुपा) कर दिया गया है। अब यह केवल एडमिन और प्रमोटेड यूजर को दिखेगा।`
        : `👁️ प्रोडक्ट "${product.name}" को अनहाइड (सार्वजनिक) कर दिया गया है। अब यह सभी नागरिकों को दिखेगा।`
    );
  };

  const handleDeleteProduct = async (biz: BusinessListing, productId: string) => {
    if (!canManageShopProducts(biz) || !onUpdateBusiness) return;
    const nextProducts = (biz.products || []).filter((p) => p.id !== productId);
    const nextDeletedProductIds = Array.from(
      new Set([...(biz.deletedProductIds || []), productId])
    );
    await onUpdateBusiness(biz.id, {
      products: nextProducts,
      deletedProductIds: nextDeletedProductIds,
    });
    setConfirmDeleteProductKey(null);
    if (previewProductState && previewProductState.product.id === productId) {
      setPreviewProductState(null);
    }
    showTempActionBanner('🗑️ प्रोडक्ट को स्थायी रूप से हटा दिया गया है।');
  };

  const handleToggleHideBusiness = async (biz: BusinessListing) => {
    if (!canManageShopProducts(biz) || !onUpdateBusiness) return;
    const nextHidden = !biz.isHidden;
    await onUpdateBusiness(biz.id, { isHidden: nextHidden });
    showTempActionBanner(
      nextHidden
        ? `👁️‍🗨️ "${biz.businessName}" को हाइड (छुपा) कर दिया गया है। अब यह केवल एडमिन और प्रमोटेड यूजर को दिखेगा।`
        : `👁️ "${biz.businessName}" को अनहाइड (सार्वजनिक) कर दिया गया है। अब यह सभी नागरिकों को दिखेगा।`
    );
  };

  const openAddModal = () => {
    // Only Admin or Promoted User can add a new establishment
    if (!hasAnyPromotedAccess) return;
    setEditingBizId(null);
    setCustomCategoryInModal('');
    const defaultMobile = currentUser?.mobile
      ? String(currentUser.mobile).replace(/\D/g, '').slice(-10)
      : '';
    setForm({
      businessName: '',
      ownerName: '',
      proprietorPhotoUrl: '',
      category:
        selectedCategory !== 'ALL' && categories.includes(selectedCategory)
          ? selectedCategory
          : categories[0] || 'किराना एवं दैनिक सामग्री',
      description: '',
      address: '',
      contactNumber: defaultMobile,
      contactNumbers: [defaultMobile || ''],
      openingHours: 'प्रातः 9:00 से रात्रि 8:30 बजे तक',
      mapUrl: '',
      locationLat: undefined,
      locationLng: undefined,
      imageUrl: '',
      ownerMobile: defaultMobile,
      ownerUsername: currentUser?.username || '',
      isOwnerPromoted: false,
      isHidden: false,
    });
    setShowAddModal(true);
  };

  const openEditModal = (biz: BusinessListing) => {
    setEditingBizId(biz.id);
    setCustomCategoryInModal('');
    const existingMobiles = getBizMobileNumbers(biz);
    setForm({
      businessName: biz.businessName,
      ownerName: biz.ownerName,
      proprietorPhotoUrl: biz.proprietorPhotoUrl || '',
      category: biz.category,
      description: biz.description,
      address: biz.address,
      contactNumber: existingMobiles.join(', '),
      contactNumbers: existingMobiles.length > 0 ? existingMobiles : [''],
      openingHours: biz.openingHours,
      mapUrl: biz.mapUrl || '',
      locationLat: biz.locationLat,
      locationLng: biz.locationLng,
      imageUrl: biz.imageUrl || '',
      ownerMobile:
        biz.ownerMobile ||
        String(existingMobiles[0] || biz.contactNumber || '')
          .replace(/\D/g, '')
          .slice(-10),
      ownerUsername: biz.ownerUsername || '',
      isOwnerPromoted: Boolean(biz.isOwnerPromoted),
      isHidden: Boolean(biz.isHidden),
    });
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Only Admin can add a new establishment
    if (!editingBizId && !isAdmin) return;

    const cleanedNumbers = (form.contactNumbers || [])
      .map((n) => String(n || '').trim())
      .filter(Boolean);
    const primaryContact = cleanedNumbers.join(', ') || form.contactNumber.trim();

    if (!form.businessName.trim() || !primaryContact) return;
    const finalCategory =
      form.category === '__CUSTOM__'
        ? customCategoryInModal.trim() || categories[0] || 'अन्य व्यापार / प्रतिष्ठान'
        : form.category;

    if (finalCategory && !categories.includes(finalCategory) && onUpdateCategories) {
      await onUpdateCategories({ categories: [...categories, finalCategory] });
    }

    const cleanOwnerMob = String(
      form.ownerMobile || cleanedNumbers[0] || primaryContact || ''
    )
      .replace(/\D/g, '')
      .slice(-10);

    const payload: any = {
      ...form,
      businessName: form.businessName.trim(),
      ownerName: form.ownerName.trim() || 'संचालक',
      proprietorPhotoUrl: form.proprietorPhotoUrl.trim(),
      address: form.address.trim() || 'बड़नगर',
      wardLocality: '',
      category: finalCategory,
      contactNumber: primaryContact,
      contactNumbers: cleanedNumbers.length > 0 ? cleanedNumbers : [primaryContact],
      ownerMobile: cleanOwnerMob,
      ownerUsername: String(form.ownerUsername || currentUser?.username || '')
        .trim()
        .replace(/^@+/, '')
        .toLowerCase(),
      ownerUserId: !editingBizId && currentUser?.id ? currentUser.id : undefined,
      addedByAdmin: Boolean(isAdmin),
      lockedByAdmin: true,
      isHidden: Boolean(form.isHidden),
      isOwnerPromoted: isAdmin ? Boolean(form.isOwnerPromoted) : undefined,
      promotedAt:
        isAdmin && form.isOwnerPromoted ? new Date().toISOString() : undefined,
      promotedBy:
        isAdmin && form.isOwnerPromoted ? currentUser?.fullName || 'सुपर एडमिन' : undefined,
    };
    if (!isAdmin) {
      delete payload.isOwnerPromoted;
      delete payload.promotedAt;
      delete payload.promotedBy;
    }

    setSubmitting(true);
    try {
      if (editingBizId && onUpdateBusiness) {
        await onUpdateBusiness(editingBizId, payload);
        showTempActionBanner(
          '✅ प्रतिष्ठान का विवरण स्थायी रूप से अपडेट कर दिया गया है! इसे केवल एडमिन और प्रमोटेड यूजर ही हाइड या हटा सकते हैं।'
        );
      } else if (hasAnyPromotedAccess) {
        await onAddBusiness(payload);
        showTempActionBanner(
          '✅ प्रतिष्ठान स्थायी रूप से जोड़ दिया गया है! इसे केवल एडमिन और प्रमोटेड यूजर ही हाइड या डिलीट कर सकते हैं।'
        );
      }
      setShowAddModal(false);
      setEditingBizId(null);
      setCustomCategoryInModal('');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('directory', {
    title: 'स्थानीय बाजार व व्यापार निर्देशिका',
    subtitle:
      'बड़नगर के विश्वसनीय व्यापारी, दुकानदार एवं आवश्यक सेवाओं की सत्यापित सूची। हर प्रतिष्ठान को ⭐ स्टार रेटिंग और फीडबैक दें।',
    badgeText: 'बड़नगर व्यापार संघ एवं स्थानीय बाजार',
  });

  return (
    <div className="space-y-6">
      {/* Top Banner Header with Share Link */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-5 sm:p-6 shadow-sm border border-indigo-700/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{headerBadge}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <Store className="w-6 h-6 text-amber-300 shrink-0" />
              <span>{headerTitle}</span>
            </h1>
            <p className="text-xs text-indigo-100 max-w-xl leading-relaxed">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="dark"
              />
            )}
            <button
              type="button"
              onClick={handleCopySectionLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition cursor-pointer"
            >
              {copiedSection ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">सेक्शन लिंक कॉपी हो गया!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>बाजार सेक्शन लिंक शेयर करें</span>
                </>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCategoryManager((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition border cursor-pointer ${
                  showCategoryManager
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-indigo-600/80 hover:bg-indigo-500 text-white border-indigo-400/50'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>श्रेणी जोड़ें / एडिट / घटाएं (Admin)</span>
              </button>
            )}

            {onStartSelfListing && (
              <button
                type="button"
                onClick={openSelfListingModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{currentUser ? 'अपना व्यापार जोड़ें' : 'लॉगिन कर व्यापार जोड़ें'}</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ प्रतिष्ठान जोड़ें (Admin)</span>
              </button>
            )}
          </div>
        </div>
        {isAdmin && isEditingHeader && (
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

      {/* Action Feedback Banner */}
      {actionBannerMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs font-extrabold flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{actionBannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-black px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Admin-Only Pending Self-Listing Approvals Banner */}
      {isAdmin && pendingApprovalBusinesses.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-950">
                  एडमिन अप्रूवल हेतु लंबित व्यापार ({pendingApprovalBusinesses.length})
                </h3>
                <p className="text-[11px] text-amber-800 font-semibold">
                  व्यापारियों ने व्यवसायिक सहयोग फॉर्म पूरा कर दिया है — अप्रूव करते ही प्रतिष्ठान लाइव हो जाएगा।
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingApprovalBusinesses.map((pb) => (
              <div
                key={pb.id}
                className="bg-white rounded-xl border border-amber-200 p-3 flex flex-col justify-between gap-2.5 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  {pb.imageUrl ? (
                    <OptimizedWebPImage
                      src={pb.imageUrl}
                      alt={pb.businessName}
                      width={160}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shrink-0">
                      <Store className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-100">
                      {pb.category}
                    </span>
                    <h4 className="text-sm font-black text-slate-900 truncate">{pb.businessName}</h4>
                    <p className="text-xs font-bold text-slate-700">संचालक: {pb.ownerName}</p>
                    <p className="text-[11px] text-slate-600">मोबाइल: {pb.contactNumber} • पता: {pb.address}</p>
                    {(pb.membershipReceiptNumber || pb.membershipUtrNumber) && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pb.membershipReceiptNumber && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                            रसीद: {pb.membershipReceiptNumber}
                          </span>
                        )}
                        {pb.membershipUtrNumber && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                            UTR: {pb.membershipUtrNumber}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {pb.description && (
                  <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {pb.description}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-1">
                  {onApproveBusiness && (
                    <button
                      type="button"
                      disabled={processingApprovalBizId === pb.id}
                      onClick={async () => {
                        setProcessingApprovalBizId(pb.id);
                        try {
                          await onApproveBusiness(pb.id);
                          showTempActionBanner(
                            `✅ "${pb.businessName}" अप्रूव होकर स्थानीय बाजार में लाइव हो गया है!`
                          );
                        } finally {
                          setProcessingApprovalBizId(null);
                        }
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {processingApprovalBizId === pb.id ? 'प्रोसेसिंग...' : 'अप्रूव व लाइव करें'}
                      </span>
                    </button>
                  )}
                  {onRejectBusiness && (
                    <button
                      type="button"
                      disabled={processingApprovalBizId === pb.id}
                      onClick={async () => {
                        setProcessingApprovalBizId(pb.id);
                        try {
                          await onRejectBusiness(pb.id);
                          showTempActionBanner(`❌ "${pb.businessName}" का अनुरोध अस्वीकार किया गया।`);
                        } finally {
                          setProcessingApprovalBizId(null);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>अस्वीकार</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Public Guest Access Info Banner (When viewing without login) */}
      {!currentUser && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border-2 border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px] font-black">
                <span>🔓 बिना लॉगिन बाजार एवं व्यापार सेक्शन खुला है</span>
              </div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                बड़नगर के सभी प्रतिष्ठान और उनके प्रोडक्ट्स की फोटो व जानकारी बिना लॉगिन देखें
              </h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                यदि आप प्रतिष्ठान संचालक हैं (जिन्हें एडमिन ने प्रमोट किया है) और अपने प्रोडक्ट की फोटो व जानकारी डालना चाहते हैं, तो कृपया लॉगिन करें।
              </p>
            </div>
          </div>
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer transition"
            >
              <LogIn className="w-4 h-4" />
              <span>लॉगिन / साइन अप करें</span>
            </button>
          )}
        </div>
      )}

      {/* Promoted Establishment Owner Banner (For Shop Owners Promoted by Admin) */}
      {currentUser && myPromotedBusinesses.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-4 border-2 border-emerald-400/60 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-black shadow-xs">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black mb-1">
                  👑 एडमिन द्वारा प्रमोटेड प्रतिष्ठान संचालक
                </span>
                <h3 className="text-sm font-black text-white">
                  स्वागत है, {currentUser.fullName}! आपको अपने प्रतिष्ठान के प्रोडक्ट फोटो व जानकारी जोड़ने की अनुमति प्राप्त है।
                </h3>
                <p className="text-[11px] text-emerald-100 mt-0.5">
                  नीचे अपने प्रतिष्ठान पर क्लिक कर नए प्रोडक्ट की फोटो, कीमत और जानकारी कभी भी अपलोड या अपडेट करें:
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {myPromotedBusinesses.map((mb) => (
              <div
                key={mb.id}
                className="flex flex-wrap items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-2"
              >
                <span className="text-xs font-extrabold text-amber-300">{mb.businessName}</span>
                <button
                  type="button"
                  onClick={() => openAddProductModal(mb)}
                  className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>+ प्रोडक्ट फोटो व जानकारी जोड़ें</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(mb)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>प्रतिष्ठान विवरण एडिट</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Category Management Panel (श्रेणी जोड़ें / एडिट / घटाएं) */}
      {isAdmin && showCategoryManager && (
        <div className="bg-indigo-50/90 border-2 border-indigo-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-700 text-white flex items-center justify-center">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-indigo-950">
                  व्यापार श्रेणी प्रबंधन पैनल (Admin Category Control)
                </h3>
                <p className="text-[11px] text-indigo-700 font-medium">
                  यहाँ से नई व्यापार श्रेणी जोड़ें, किसी भी श्रेणी का नाम एडिट करें या श्रेणी हटाएं ({categories.length} श्रेणियाँ सक्रिय)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCategoryManager(false)}
              className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-slate-600 hover:text-slate-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>बंद करें</span>
            </button>
          </div>

          {categoryFeedbackMsg && (
            <div className="px-3 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{categoryFeedbackMsg}</span>
            </div>
          )}

          {/* Add New Category Form */}
          <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newCategoryInput}
              onChange={(e) => setNewCategoryInput(e.target.value)}
              placeholder="नई व्यापार श्रेणी का नाम लिखें (उदा. ज्वेलर्स एवं सर्राफा, स्टेशनरी एवं बुक डिपो)..."
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-indigo-300 bg-white focus:outline-none focus:border-indigo-600 font-semibold text-slate-900"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>+ नई श्रेणी जोड़ें</span>
            </button>
          </form>

          {/* Existing Categories List with Edit & Delete */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const count = businesses.filter((b) => b.category === cat).length;
              const isEditingThis = editingCategoryOldName === cat;
              const isConfirmingDelete = confirmDeleteCategory === cat;

              return (
                <div
                  key={cat}
                  className="bg-white rounded-xl border border-indigo-200 p-2.5 flex flex-col justify-between gap-2 shadow-2xs"
                >
                  {isEditingThis ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingCategoryNewName}
                        onChange={(e) => setEditingCategoryNewName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-indigo-400 focus:outline-none font-bold text-slate-900"
                        autoFocus
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSaveCategoryEdit(cat)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                        >
                          सेव करें
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryOldName(null);
                            setEditingCategoryNewName('');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          रद्द
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate" title={cat}>
                          {cat}
                        </p>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {count} प्रतिष्ठान सूचीबद्ध
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryOldName(cat);
                            setEditingCategoryNewName(cat);
                            setConfirmDeleteCategory(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          title="श्रेणी का नाम एडिट करें"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>एडिट</span>
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-lg">
                            <button
                              type="button"
                              onClick={() => handleDeleteCategoryItem(cat)}
                              className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-black cursor-pointer"
                            >
                              हटाएं
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCategory(null)}
                              className="px-1 text-[10px] font-bold text-slate-600 cursor-pointer"
                            >
                              रद्द
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteCategory(cat);
                              setEditingCategoryOldName(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title="श्रेणी हटाएं"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>हटाएं</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Business Highlight Banner (When opened via direct link /directory/:id) */}
      {selectedBiz && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/90 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase">
                <Sparkles className="w-3 h-3 text-amber-800" />
                <span>सीधी लिंक से चुना हुआ प्रतिष्ठान</span>
              </div>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">
                {selectedBiz.businessName} — {selectedBiz.category}
              </h3>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-600">
                {selectedBiz.proprietorPhotoUrl && sanitizeImageSrc(selectedBiz.proprietorPhotoUrl) && (
                  <OptimizedWebPImage
                    src={selectedBiz.proprietorPhotoUrl}
                    alt={selectedBiz.ownerName}
                    width={96}
                    className="w-6 h-6 rounded-full object-cover border border-amber-400 shrink-0"
                  />
                )}
                <p>
                  प्रोपाइटर / संचालक: <strong>{selectedBiz.ownerName}</strong> | मोबाइल: {getBizMobileNumbers(selectedBiz).join(', ')}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDetailBizId(selectedBiz.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>पूरी जानकारी व प्रोडक्ट्स देखें</span>
            </button>
            {onSelectBusiness && (
              <button
                type="button"
                onClick={() => {
                  onSelectBusiness(null);
                  setDetailBizId(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 text-slate-800 text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
              >
                <span>सभी प्रतिष्ठान देखें</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="प्रतिष्ठान का नाम, प्रोडक्ट, संचालक का नाम अथवा मोबाइल नंबर से खोजें..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-2 flex-1">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none font-semibold text-slate-800"
            >
              <option value="ALL">सभी व्यापार श्रेणियाँ ({visibleBusinesses.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c} ({visibleBusinesses.filter((b) => b.category === c).length})
                </option>
              ))}
            </select>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowCategoryManager((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold cursor-pointer shrink-0 transition"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-600" />
              <span>{showCategoryManager ? 'श्रेणी पैनल बंद करें' : '⚙️ श्रेणी जोड़ें / एडिट / घटाएं'}</span>
            </button>
          )}
        </div>

        {/* Admin & Promoted User Visibility Filter Bar (सभी / सक्रिय / हाइड किए गए प्रतिष्ठान) */}
        {hasAnyPromotedAccess && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <span className="text-[11px] font-black text-slate-600 mr-1">
                दृश्यता फ़िल्टर (एडमिन / प्रमोटेड यूजर):
              </span>
              <button
                type="button"
                onClick={() => setAdminVisibilityFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition cursor-pointer ${
                  adminVisibilityFilter === 'ALL'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                सभी प्रतिष्ठान ({visibleBusinesses.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminVisibilityFilter('VISIBLE')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition cursor-pointer flex items-center gap-1 ${
                  adminVisibilityFilter === 'VISIBLE'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>सक्रिय / सार्वजनिक ({activeBizCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminVisibilityFilter('HIDDEN')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition cursor-pointer flex items-center gap-1 ${
                  adminVisibilityFilter === 'HIDDEN'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <EyeOff className="w-3 h-3" />
                <span>हाइड किए गए ({hiddenBizCount})</span>
              </button>
            </div>
            <span className="text-[11px] font-bold text-indigo-800">
              🔒 प्रतिष्ठान और प्रोडक्ट केवल एडमिन व प्रमोटेड यूजर ही हाइड या डिलीट कर सकते हैं
            </span>
          </div>
        )}

        {/* Quick Category Pills Bar */}
        {(() => {
          const orderedCatItems = orderSubSectionItems(
            categories.map((c) => ({ id: `dir_cat:${c}`, name: c, label: c })),
            subSectionOrder
          );
          const visibleCatItems = orderedCatItems.filter(
            (item) => !hiddenSubSections.includes(item.id)
          );
          const hiddenDirCatCount = orderedCatItems.filter((item) =>
            hiddenSubSections.includes(item.id)
          ).length;

          return (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('ALL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border shrink-0 ${
                      selectedCategory === 'ALL'
                        ? 'bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    सभी ({visibleBusinesses.length})
                  </button>
                  {visibleCatItems.map((item) => {
                    const c = item.name;
                    const count = visibleBusinesses.filter((b) => b.category === c).length;
                    const active = selectedCategory === c;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedCategory(c)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border shrink-0 ${
                          active
                            ? 'bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {c} ({count})
                      </button>
                    );
                  })}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowCategoryManager(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>नई श्रेणी जोड़ें</span>
                    </button>
                  )}
                </div>
                {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                  <InlineSubSectionBarTrigger
                    hiddenCount={hiddenDirCatCount}
                    isOpen={showSubBarControls}
                    onClick={() => setShowSubBarControls((prev) => !prev)}
                  />
                )}
              </div>
              {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                <InlineSubSectionBarControls
                  title="व्यापार व बाजार — श्रेणी लाइन आगे-पीछे व हाइड (Admin)"
                  items={orderedCatItems.map((it) => ({ id: it.id, label: it.label }))}
                  hiddenSubSections={hiddenSubSections}
                  onToggleHidden={(subId) => {
                    if (
                      selectedCategory !== 'ALL' &&
                      `dir_cat:${selectedCategory}` === subId &&
                      !hiddenSubSections.includes(subId)
                    ) {
                      setSelectedCategory('ALL');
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

        {/* Inline Quick Edit / Delete Bar when Admin selects a specific category */}
        {isAdmin && selectedCategory !== 'ALL' && categories.includes(selectedCategory) && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-indigo-50/60 px-3 py-2 rounded-xl">
            <span className="text-xs font-bold text-indigo-950">
              चयनित श्रेणी: <strong className="text-indigo-700">{selectedCategory}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCategoryManager(true);
                  setEditingCategoryOldName(selectedCategory);
                  setEditingCategoryNewName(selectedCategory);
                }}
                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>श्रेणी नाम एडिट करें</span>
              </button>
              {confirmDeleteCategory === selectedCategory ? (
                <div className="flex items-center gap-1 bg-red-100 border border-red-300 px-2 py-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleDeleteCategoryItem(selectedCategory)}
                    className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-black cursor-pointer"
                  >
                    पक्का हटाएं
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCategory(null)}
                    className="px-1.5 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    रद्द
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCategory(selectedCategory)}
                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>श्रेणी हटाएं</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Helper Notice: Click any establishment card for full info & product photos */}
      <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-indigo-950">
        <div className="flex items-center gap-2 font-bold">
          <Eye className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            नीचे किसी भी प्रतिष्ठान कार्ड पर क्लिक करने पर उसकी <strong>पूरी जानकारी एवं प्रोडक्ट्स के फोटो व विवरण</strong> खुलेंगे।
          </span>
        </div>
      </div>

      {/* Business Listings Summary Grid (Shows Establishment Photo, Establishment Name, Owner Name, and Mobile Numbers; Click opens Full Info & Products) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {businessPagination.visibleItems.map((biz) => {
          const isSelected = selectedBusinessId === biz.id;
          const ratingStats = getBizRatingStats(biz);
          const canManageProducts = canManageShopProducts(biz);
          const isPromotedOwner = isPromotedOwnerOfBiz(biz);
          const deletedProdSet = new Set(biz.deletedProductIds || []);
          const allBizProducts = Array.isArray(biz.products)
            ? biz.products.filter((p) => p && p.id && !deletedProdSet.has(p.id))
            : [];
          const bizProducts = canManageProducts
            ? allBizProducts
            : allBizProducts.filter((p) => !p.isHidden);
          const mobileNumbers = getBizMobileNumbers(biz);

          return (
            <div
              key={biz.id}
              id={`biz-${biz.id}`}
              onClick={() => setDetailBizId(biz.id)}
              className={`group bg-white rounded-2xl border transition-all duration-200 shadow-2xs hover:shadow-md flex flex-col justify-between overflow-hidden cursor-pointer ${
                isSelected
                  ? 'border-2 border-amber-500 ring-2 ring-amber-300/40 bg-amber-50/10'
                  : biz.isOwnerPromoted
                  ? 'border-2 border-indigo-200 hover:border-indigo-500'
                  : 'border-slate-200 hover:border-indigo-400'
              }`}
            >
              {/* 1. प्रतिष्ठान का फोटो (Establishment Photo) */}
              <div className="w-full h-48 bg-slate-100 overflow-hidden relative border-b border-slate-100">
                {biz.imageUrl ? (
                  <OptimizedWebPImage
                    src={biz.imageUrl}
                    alt={biz.businessName}
                    width={480}
                    quality={70}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 flex flex-col items-center justify-center text-white p-4 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center mb-2 shadow-inner">
                      <Store className="w-7 h-7 text-amber-300" />
                    </div>
                    <p className="text-sm font-black text-white line-clamp-1">{biz.businessName}</p>
                    <p className="text-[11px] text-indigo-200 mt-0.5">{biz.category}</p>
                  </div>
                )}

                {/* Top Badges over Photo */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-xs text-white text-[10px] font-bold">
                      {biz.category}
                    </span>
                    {biz.isOwnerPromoted && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center gap-1 shadow-xs">
                        <Crown className="w-3 h-3" />
                        <span>प्रमोटेड</span>
                      </span>
                    )}
                    {canManageProducts && biz.isHidden && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center gap-1 shadow-xs">
                        <EyeOff className="w-3 h-3" />
                        <span>हाइड (छुपा हुआ)</span>
                      </span>
                    )}
                  </div>

                  {ratingStats.count > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[10px] font-black flex items-center gap-0.5 shadow-xs shrink-0">
                      <Star className="w-2.5 h-2.5 fill-slate-950 text-slate-950" />
                      <span>{ratingStats.avg}</span>
                    </span>
                  )}
                </div>

                {/* Product Count Badge at Bottom of Photo */}
                <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-xs text-white text-[11px] font-bold flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3 text-amber-300" />
                    <span>
                      {bizProducts.length > 0
                        ? `${bizProducts.length} प्रोडक्ट फोटो उपलब्ध`
                        : 'पूरी जानकारी देखें'}
                    </span>
                  </span>
                </div>
              </div>

              {/* 2. प्रतिष्ठान का नाम, संचालक का नाम और मोबाइल नंबर */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700 transition leading-snug">
                          {biz.businessName}
                        </h3>
                        {biz.isVerified && (
                          <span title="सत्यापित प्रतिष्ठान" className="inline-flex items-center">
                            <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" />
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick Admin & Promoted User Controls (Edit, Hide/Unhide, Delete) */}
                    {(isAdmin || isPromotedOwner || canManageProducts) && (
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(biz)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition cursor-pointer"
                          title="प्रतिष्ठान विवरण एडिट करें"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {onUpdateBusiness && (
                          <button
                            type="button"
                            onClick={() => handleToggleHideBusiness(biz)}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-black flex items-center gap-1 transition cursor-pointer ${
                              biz.isHidden
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                            title={
                              biz.isHidden
                                ? 'प्रतिष्ठान अनहाइड करें (सभी को दिखाएं)'
                                : 'प्रतिष्ठान हाइड करें (केवल एडमिन व प्रमोटेड यूजर को दिखेगा)'
                            }
                          >
                            {biz.isHidden ? (
                              <>
                                <Eye className="w-3 h-3" />
                                <span>दिखाएं</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>हाइड</span>
                              </>
                            )}
                          </button>
                        )}
                        {onDeleteBusiness && (
                          <>
                            {confirmDeleteBizId === biz.id ? (
                              <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-lg">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteBusiness(biz.id);
                                    setConfirmDeleteBizId(null);
                                  }}
                                  className="text-[10px] font-black text-white bg-red-600 px-1.5 py-0.5 rounded cursor-pointer"
                                >
                                  हटाएं
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBizId(null)}
                                  className="text-[10px] font-bold text-slate-600 px-1 cursor-pointer"
                                >
                                  रद्द
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBizId(biz.id)}
                                className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition cursor-pointer"
                                title="प्रतिष्ठान हटाएं (एडमिन / प्रमोटेड यूजर)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* प्रोपाइटर / संचालक का नाम व वैकल्पिक फोटो (Proprietor Name & Optional Photo) */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    {biz.proprietorPhotoUrl && sanitizeImageSrc(biz.proprietorPhotoUrl) ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProprietorPhotoLightbox({
                            url: sanitizeImageSrc(biz.proprietorPhotoUrl || ''),
                            ownerName: biz.ownerName,
                            businessName: biz.businessName,
                          });
                        }}
                        className="w-10 h-10 rounded-full overflow-hidden border-2 border-indigo-200 shadow-2xs shrink-0 cursor-pointer hover:ring-2 hover:ring-indigo-400 transition"
                        title="प्रोपाइटर का फोटो बड़ा देखें"
                      >
                        <OptimizedWebPImage
                          src={biz.proprietorPhotoUrl}
                          alt={biz.ownerName}
                          width={120}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">प्रोपाइटर / संचालक का नाम</p>
                      <p className="text-xs font-black text-slate-900 break-words whitespace-normal leading-snug">{biz.ownerName}</p>
                    </div>
                  </div>

                  {/* सीधे एक्शन बटन: Call Now, WhatsApp Chat, Google Maps Location */}
                  <div
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      <a
                        href={buildBizTelUrl(biz, mobileNumbers[0])}
                        className="inline-flex flex-col sm:flex-row items-center justify-center gap-1 px-2 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black transition shadow-2xs text-center"
                        title={`${mobileNumbers[0] || biz.contactNumber} पर कॉल करें`}
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>Call Now</span>
                      </a>
                      <a
                        href={buildBizWhatsAppUrl(biz, mobileNumbers[0])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-col sm:flex-row items-center justify-center gap-1 px-2 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-[11px] font-black transition shadow-2xs text-center"
                        title={`${mobileNumbers[0] || biz.contactNumber} पर WhatsApp चैट करें`}
                      >
                        <MessageCircle className="w-3.5 h-3.5 fill-slate-950/15 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={buildBizGoogleMapsUrl(biz)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-col sm:flex-row items-center justify-center gap-1 px-2 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black transition shadow-2xs text-center"
                        title="Google Maps पर लोकेशन देखें"
                      >
                        <Navigation className="w-3.5 h-3.5 shrink-0" />
                        <span>Location</span>
                      </a>
                    </div>
                    {mobileNumbers.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600 px-0.5">
                        <span className="font-bold text-slate-700">
                          📞 {mobileNumbers[0]}
                        </span>
                        {mobileNumbers.length > 1 && (
                          <div className="flex flex-wrap gap-1">
                            {mobileNumbers.slice(1).map((num, idx) => (
                              <a
                                key={idx}
                                href={buildBizTelUrl(biz, num)}
                                className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold hover:bg-blue-100"
                              >
                                📞 {num}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Bottom CTA: Click to view full details & product photos + Share to Feed Post for ALL users */}
                <div className="pt-2.5 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailBizId(biz.id);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-indigo-600 group-hover:bg-indigo-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>पूरी जानकारी व प्रोडक्ट्स देखें</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {canManageProducts && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openAddProductModal(biz);
                        }}
                        className="px-2.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-black shrink-0 flex items-center gap-1 cursor-pointer"
                        title="नया प्रोडक्ट फोटो व जानकारी जोड़ें"
                      >
                        <Camera className="w-3.5 h-3.5 text-amber-800" />
                        <span>+ प्रोडक्ट</span>
                      </button>
                    )}
                  </div>

                  {onShareBusinessToPost && (
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await onShareBusinessToPost(biz);
                        setSharedToPostId(biz.id);
                        setTimeout(() => setSharedToPostId(null), 3500);
                      }}
                      className={`w-full py-1.5 px-3 rounded-xl text-[11px] font-extrabold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        sharedToPostId === biz.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                      }`}
                      title="इस प्रतिष्ठान को होम फीड पोस्ट में सभी नागरिकों के साथ शेयर करें"
                    >
                      {sharedToPostId === biz.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>होम पोस्ट में शेयर किया गया!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5 text-emerald-700" />
                          <span>📢 पोस्ट में शेयर करें (सभी यूजर के लिए)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ListSeeMoreBar
        totalCount={businessPagination.totalCount}
        visibleCount={businessPagination.visibleCount}
        remainingCount={businessPagination.remainingCount}
        hasMore={businessPagination.hasMore}
        canCollapse={businessPagination.canCollapse}
        step={businessPagination.step}
        itemLabel="प्रतिष्ठान"
        onShowMore={businessPagination.showMore}
        onShowAll={businessPagination.showAll}
        onShowLess={businessPagination.showLess}
      />

      {filteredBusinesses.length === 0 && (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
          <Store className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">कोई व्यापारिक प्रतिष्ठान नहीं मिला।</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
            }}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            सभी प्रतिष्ठान देखें
          </button>
        </div>
      )}

      {/* 🏪 Modal: Full Establishment Details + Product Photos & Info (Opens when clicking any Establishment Card) */}
      {(() => {
        const activeDetailId = detailBizId || null;
        const detailBiz = activeDetailId
          ? visibleBusinesses.find((b) => b.id === activeDetailId)
          : null;
        if (!detailBiz) return null;

        const ratingStats = getBizRatingStats(detailBiz);
        const bizReviews = detailBiz.reviews || [];
        const canManageProducts = canManageShopProducts(detailBiz);
        const isPromotedOwner = isPromotedOwnerOfBiz(detailBiz);
        const deletedProdSet = new Set(detailBiz.deletedProductIds || []);
        const allDetailProducts = Array.isArray(detailBiz.products)
          ? detailBiz.products.filter((p) => p && p.id && !deletedProdSet.has(p.id))
          : [];
        const bizProducts = canManageProducts
          ? allDetailProducts
          : allDetailProducts.filter((p) => !p.isHidden);
        const mobileNumbers = getBizMobileNumbers(detailBiz);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
            onClick={() => setDetailBizId(null)}
          >
            <div
              className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Sticky Header */}
              <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white border-b border-indigo-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                      {detailBiz.category}
                    </span>
                    {detailBiz.isOwnerPromoted && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        <span>प्रमोटेड प्रतिष्ठान</span>
                      </span>
                    )}
                    {canManageProducts && detailBiz.isHidden && (
                      <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center gap-1">
                        <EyeOff className="w-3 h-3" />
                        <span>हाइड (छुपा हुआ)</span>
                      </span>
                    )}
                  </div>
                  <h2 className="text-base sm:text-lg font-black truncate mt-0.5 flex items-center gap-1.5">
                    <span>{detailBiz.businessName}</span>
                    {detailBiz.isVerified && (
                      <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />
                    )}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailBizId(null)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                  <span>बंद करें</span>
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                {/* Establishment Photo + Full Information Card */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  {/* Photo Column */}
                  <div className="md:col-span-5">
                    {detailBiz.imageUrl ? (
                      <div className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs">
                        <OptimizedWebPImage
                          src={detailBiz.imageUrl}
                          alt={detailBiz.businessName}
                          width={720}
                          priority
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-56 sm:h-64 rounded-xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white flex flex-col items-center justify-center p-4 text-center">
                        <Store className="w-12 h-12 text-amber-300 mb-2" />
                        <p className="text-sm font-black">{detailBiz.businessName}</p>
                        <p className="text-xs text-indigo-200 mt-1">{detailBiz.category}</p>
                      </div>
                    )}
                  </div>

                  {/* Full Establishment Details Column */}
                  <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200">
                            {detailBiz.category}
                          </span>
                          <h3 className="text-lg font-black text-slate-900 mt-1">
                            {detailBiz.businessName}
                          </h3>
                        </div>

                        {/* Admin & Promoted User Controls inside Detail Modal */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(isAdmin || isPromotedOwner || canManageProducts) && (
                            <button
                              type="button"
                              onClick={() => openEditModal(detailBiz)}
                              className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>प्रतिष्ठान एडिट करें</span>
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => openPromoteOwnerModal(detailBiz)}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                            >
                              <Crown className="w-3.5 h-3.5" />
                              <span>
                                {detailBiz.isOwnerPromoted ? 'प्रमोशन सेटिंग्स' : 'संचालक प्रमोट करें'}
                              </span>
                            </button>
                          )}
                          {(isAdmin || isPromotedOwner || canManageProducts) && (
                            <>
                              {onUpdateBusiness && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleHideBusiness(detailBiz)}
                                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border ${
                                    detailBiz.isHidden
                                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                  }`}
                                >
                                  {detailBiz.isHidden ? (
                                    <>
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>अनहाइड करें</span>
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" />
                                      <span>हाइड करें</span>
                                    </>
                                  )}
                                </button>
                              )}
                              {onDeleteBusiness && (
                                <>
                                  {confirmDeleteBizId === detailBiz.id ? (
                                    <div className="flex items-center gap-1 bg-red-50 border border-red-300 px-2 py-1 rounded-xl">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteBusiness(detailBiz.id);
                                          setConfirmDeleteBizId(null);
                                          setDetailBizId(null);
                                        }}
                                        className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-black cursor-pointer"
                                      >
                                        पक्का हटाएं
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteBizId(null)}
                                        className="px-1.5 text-[11px] font-bold text-slate-600 cursor-pointer"
                                      >
                                        रद्द
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteBizId(detailBiz.id)}
                                      className="px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                      title="प्रतिष्ठान हटाएं (एडमिन / प्रमोटेड यूजर)"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>हटाएं</span>
                                    </button>
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* प्रोपाइटर / संचालक का नाम व वैकल्पिक फोटो */}
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center gap-3">
                        {detailBiz.proprietorPhotoUrl && sanitizeImageSrc(detailBiz.proprietorPhotoUrl) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setProprietorPhotoLightbox({
                                url: sanitizeImageSrc(detailBiz.proprietorPhotoUrl || ''),
                                ownerName: detailBiz.ownerName,
                                businessName: detailBiz.businessName,
                              })
                            }
                            className="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-200 shadow-xs shrink-0 cursor-pointer hover:ring-2 hover:ring-indigo-400 transition"
                            title="प्रोपाइटर का फोटो बड़ा देखें"
                          >
                            <OptimizedWebPImage
                              src={detailBiz.proprietorPhotoUrl}
                              alt={detailBiz.ownerName}
                              width={140}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                            <UserIcon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="text-xs min-w-0">
                          <span className="text-[10px] font-bold text-slate-500 block">प्रोपाइटर / संचालक का नाम</span>
                          <div className="flex items-center flex-wrap gap-1.5">
                            <strong className="text-sm text-slate-900 font-black">{detailBiz.ownerName}</strong>
                            {isAdmin && detailBiz.ownerUsername && (
                              <span className="text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-bold">
                                @{detailBiz.ownerUsername}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* सीधे एक्शन बटन: Call Now, WhatsApp Chat, Google Maps Location */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <p className="text-[11px] font-black text-slate-700">
                          सीधे संपर्क व लोकेशन:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <a
                            href={buildBizTelUrl(detailBiz, mobileNumbers[0])}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-2xs transition"
                            title={`${mobileNumbers[0] || detailBiz.contactNumber} पर कॉल करें`}
                          >
                            <Phone className="w-4 h-4 shrink-0" />
                            <span>Call Now</span>
                          </a>
                          <a
                            href={buildBizWhatsAppUrl(detailBiz, mobileNumbers[0])}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-black shadow-2xs transition"
                            title={`${mobileNumbers[0] || detailBiz.contactNumber} पर WhatsApp चैट करें`}
                          >
                            <MessageCircle className="w-4 h-4 fill-slate-950/15 shrink-0" />
                            <span>WhatsApp Chat</span>
                          </a>
                          <a
                            href={buildBizGoogleMapsUrl(detailBiz)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-2xs transition"
                            title="Google Maps पर लोकेशन देखें"
                          >
                            <Navigation className="w-4 h-4 shrink-0" />
                            <span>Google Maps</span>
                          </a>
                        </div>
                        {mobileNumbers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/80">
                            {mobileNumbers.map((num, idx) => (
                              <div
                                key={idx}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-800"
                              >
                                <a
                                  href={buildBizTelUrl(detailBiz, num)}
                                  className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>{num}</span>
                                </a>
                                <span className="text-slate-300">|</span>
                                <a
                                  href={buildBizWhatsAppUrl(detailBiz, num)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WA</span>
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* पता और समय */}
                      <div className="space-y-1.5 text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-900">पता: </span>
                            <span>{detailBiz.address}</span>
                          </div>
                        </div>
                        {detailBiz.openingHours && (
                          <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                            <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                            <div>
                              <span className="font-bold text-slate-900">खुलने का समय: </span>
                              <span>{detailBiz.openingHours}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* विवरण */}
                      {detailBiz.description && (
                        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                          <p className="text-[11px] font-bold text-slate-500">
                            प्रतिष्ठान एवं उपलब्ध सेवाओं की जानकारी:
                          </p>
                          <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                            {detailBiz.description}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Share Link Row + Share to Feed Post Button */}
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleShareBusinessItem(detailBiz)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 text-xs font-bold border border-slate-300 transition cursor-pointer"
                      >
                        {copiedId === detailBiz.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">लिंक कॉपी हो गई!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                            <span>प्रतिष्ठान लिंक शेयर / कॉपी करें</span>
                          </>
                        )}
                      </button>

                      {onShareBusinessToPost && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onShareBusinessToPost(detailBiz);
                            setSharedToPostId(detailBiz.id);
                            setTimeout(() => setSharedToPostId(null), 3500);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-2xs transition cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>
                            {sharedToPostId === detailBiz.id
                              ? '✓ पोस्ट में शेयर हो गया!'
                              : '📢 पोस्ट में शेयर करें'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 🛍️ प्रोडक्ट के फोटो और जानकारी (Products Photo & Information Section inside Full Details) */}
                <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <span>प्रोडक्ट के फोटो और जानकारी</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black">
                            {bizProducts.length} प्रोडक्ट
                          </span>
                        </h4>
                        <p className="text-xs text-slate-600">
                          इस प्रतिष्ठान में उपलब्ध प्रोडक्ट्स के फोटो, कीमत एवं विस्तृत जानकारी
                        </p>
                      </div>
                    </div>

                    {canManageProducts && (
                      <button
                        type="button"
                        onClick={() => openAddProductModal(detailBiz)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>+ प्रोडक्ट फोटो व जानकारी जोड़ें</span>
                      </button>
                    )}
                  </div>

                  {bizProducts.length === 0 ? (
                    <div className="p-6 rounded-xl bg-white border border-dashed border-indigo-200 text-center space-y-2">
                      <Package className="w-8 h-8 text-indigo-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-600">
                        अभी इस प्रतिष्ठान में कोई प्रोडक्ट फोटो व जानकारी नहीं जोड़ी गई है।
                      </p>
                      {canManageProducts && (
                        <button
                          type="button"
                          onClick={() => openAddProductModal(detailBiz)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>पहला प्रोडक्ट फोटो व जानकारी अभी जोड़ें</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                      {bizProducts.map((prod) => {
                        const prodPhotos = Array.from(
                          new Set(
                            [
                              ...(prod.imageUrl ? [prod.imageUrl] : []),
                              ...(Array.isArray(prod.images) ? prod.images : []),
                            ].filter(Boolean)
                          )
                        );
                        const coverPhoto = prodPhotos[0];
                        const deleteKey = `${detailBiz.id}__${prod.id}`;

                        return (
                          <div
                            key={prod.id}
                            className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 overflow-hidden shadow-2xs flex flex-col justify-between transition"
                          >
                            {coverPhoto ? (
                              <div
                                onClick={() =>
                                  setPreviewProductState({
                                    biz: detailBiz,
                                    product: prod,
                                    photoIdx: 0,
                                  })
                                }
                                className="w-full h-44 bg-slate-100 relative overflow-hidden cursor-pointer group border-b border-slate-100"
                              >
                                <OptimizedWebPImage
                                  src={coverPhoto}
                                  alt={prod.name}
                                  width={440}
                                  quality={70}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                                  <span className="opacity-0 group-hover:opacity-100 transition px-2.5 py-1 rounded-full bg-black/75 text-white text-[10px] font-bold flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    <span>बड़ी फोटो देखें</span>
                                  </span>
                                </div>
                                {prodPhotos.length > 1 && (
                                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold">
                                    +{prodPhotos.length} फोटो
                                  </span>
                                )}
                                {prod.inStock === false && (
                                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black">
                                    स्टॉक समाप्त / ऑर्डर पर
                                  </span>
                                )}
                                {canManageProducts && prod.isHidden && (
                                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5 shadow-xs">
                                    <EyeOff className="w-2.5 h-2.5" />
                                    <span>हाइड (छुपा हुआ)</span>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="w-full h-28 bg-indigo-50 flex items-center justify-center border-b border-indigo-100 relative">
                                <ShoppingBag className="w-8 h-8 text-indigo-300" />
                                {canManageProducts && prod.isHidden && (
                                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5 shadow-xs">
                                    <EyeOff className="w-2.5 h-2.5" />
                                    <span>हाइड (छुपा हुआ)</span>
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                              <div className="space-y-1">
                                <div className="flex items-start justify-between gap-1.5">
                                  <h5
                                    onClick={() =>
                                      setPreviewProductState({
                                        biz: detailBiz,
                                        product: prod,
                                        photoIdx: 0,
                                      })
                                    }
                                    className="text-xs font-black text-slate-900 hover:text-indigo-700 cursor-pointer leading-snug"
                                  >
                                    {prod.name}
                                  </h5>
                                  {prod.price && (
                                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-black shrink-0">
                                      <Tag className="w-2.5 h-2.5" />
                                      <span>{prod.price}</span>
                                    </span>
                                  )}
                                </div>

                                {prod.description && (
                                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                                    {prod.description}
                                  </p>
                                )}
                              </div>

                              <div className="pt-2 border-t border-slate-100 space-y-2">
                                {/* Direct WhatsApp Product Inquiry Button - Sends full product info to establishment owner */}
                                <a
                                  href={buildProductWhatsAppOwnerUrl(detailBiz, prod)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-full py-2 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-2xs transition"
                                  title="इस प्रोडक्ट की पूरी जानकारी सीधे संचालक के WhatsApp पर भेजकर पूछताछ करें"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 fill-slate-950/15 shrink-0" />
                                  <span>WhatsApp पर प्रोडक्ट की जानकारी लें</span>
                                </a>

                                {/* Direct Shareable Product Link Box & Buttons */}
                                <div className="p-2 rounded-lg bg-indigo-50/80 border border-indigo-200/80 space-y-1.5">
                                  <div className="flex items-center gap-1 text-[10px] font-black text-indigo-950">
                                    <Link2 className="w-3 h-3 text-indigo-600 shrink-0" />
                                    <span className="truncate">प्रोडक्ट की सीधी लिंक:</span>
                                  </div>
                                  <div className="text-[10px] font-mono text-indigo-800 bg-white px-2 py-1 rounded border border-indigo-100 truncate">
                                    {getProductDirectUrl(detailBiz, prod)}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyProductLink(detailBiz, prod)}
                                      className="flex-1 py-1.5 px-2 rounded-lg bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-300 text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer"
                                    >
                                      {copiedProductId === prod.id ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span className="text-emerald-700">लिंक कॉपी हुई!</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3 text-indigo-600" />
                                          <span>लिंक कॉपी करें</span>
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleShareProductLink(detailBiz, prod)}
                                      className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs"
                                    >
                                      <Share2 className="w-3 h-3" />
                                      <span>प्रोडक्ट लिंक भेजें</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewProductState({
                                        biz: detailBiz,
                                        product: prod,
                                        photoIdx: 0,
                                      });
                                      if (onSelectBusiness) onSelectBusiness(detailBiz.id);
                                      if (onSelectProduct) onSelectProduct(prod.id);
                                    }}
                                    className="text-[11px] font-bold text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>बड़ा देखें</span>
                                  </button>

                                  {canManageProducts && (
                                    <div className="flex flex-wrap items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => openEditProductModal(detailBiz, prod)}
                                        className="px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                      >
                                        <Edit3 className="w-2.5 h-2.5" />
                                        <span>एडिट</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleHideProduct(detailBiz, prod)}
                                        className={`px-2 py-0.5 rounded border text-[10px] font-black flex items-center gap-0.5 cursor-pointer ${
                                          prod.isHidden
                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                            : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                        }`}
                                        title={
                                          prod.isHidden
                                            ? 'प्रोडक्ट अनहाइड करें (सभी को दिखाएं)'
                                            : 'प्रोडक्ट हाइड करें (केवल एडमिन व प्रमोटेड यूजर को दिखेगा)'
                                        }
                                      >
                                        {prod.isHidden ? (
                                          <>
                                            <Eye className="w-2.5 h-2.5" />
                                            <span>दिखाएं</span>
                                          </>
                                        ) : (
                                          <>
                                            <EyeOff className="w-2.5 h-2.5" />
                                            <span>हाइड</span>
                                          </>
                                        )}
                                      </button>
                                      {confirmDeleteProductKey === deleteKey ? (
                                        <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-1 py-0.5 rounded">
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteProduct(detailBiz, prod.id)}
                                            className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black cursor-pointer"
                                          >
                                            हटाएं
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteProductKey(null)}
                                            className="text-[9px] font-bold text-slate-600 px-0.5 cursor-pointer"
                                          >
                                            रद्द
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteProductKey(deleteKey)}
                                          className="px-2 py-0.5 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                          title="प्रोडक्ट हटाएं (एडमिन / प्रमोटेड यूजर)"
                                        >
                                          <Trash2 className="w-2.5 h-2.5" />
                                          <span>हटाएं</span>
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* ⭐ Star Rating & Feedback Section inside Full Details Modal */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <Star
                            key={st}
                            className={`w-4 h-4 ${
                              st <= Math.round(ratingStats.avg || 5)
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-extrabold text-slate-900">
                        {ratingStats.count > 0
                          ? `${ratingStats.avg} / 5 (${ratingStats.count} नागरिक फीडबैक)`
                          : 'प्रतिष्ठान को पहला स्टार व फीडबैक दें'}
                      </span>
                    </div>
                  </div>

                  {currentUser ? (
                    <form
                      onSubmit={(e) => handleReviewSubmit(e, detailBiz)}
                      className="bg-white rounded-xl p-3 border border-amber-200 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">
                          स्टार रेटिंग चुनें:
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((starVal) => (
                            <button
                              key={starVal}
                              type="button"
                              onClick={() => setRatingInput(starVal)}
                              className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center gap-0.5 text-xs font-black ${
                                ratingInput >= starVal
                                  ? 'bg-amber-100 border-amber-400 text-amber-800'
                                  : 'bg-slate-50 border-slate-200 text-slate-400'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  ratingInput >= starVal
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-300'
                                }`}
                              />
                              <span>{starVal}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        required
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder={`${detailBiz.businessName} की सेवा व गुणवत्ता के बारे में अपना फीडबैक लिखें...`}
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {submittingReview
                            ? 'सुरक्षित हो रहा है...'
                            : editingReviewId
                            ? 'फीडबैक अपडेट करें'
                            : '⭐ फीडबैक दर्ज करें'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-600 font-semibold">
                      दुकान को फीडबैक देने के लिए कृपया अपनी नागरिक ID से लॉगिन करें।
                    </div>
                  )}

                  {bizReviews.length > 0 && (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {bizReviews.map((rev) => {
                        const isOwnReview = Boolean(
                          currentUser &&
                            ((rev.userId && rev.userId === currentUser.id) ||
                              (rev.username &&
                                currentUser.username &&
                                rev.username.toLowerCase() ===
                                  currentUser.username.toLowerCase()) ||
                              (rev.userMobile &&
                                currentUser.mobile &&
                                rev.userMobile === currentUser.mobile))
                        );
                        const canModifyReview = isAdmin || isOwnReview;

                        return (
                          <div
                            key={rev.id}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900">{rev.userName}</span>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-black text-[10px]">
                                  <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                  {rev.rating}/5
                                </span>
                              </div>
                              {canModifyReview && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteReview(detailBiz, rev.id)}
                                    className="p-1 rounded bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                                    title="फीडबैक हटाएं"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                            {rev.comment && (
                              <p className="text-slate-700 leading-relaxed">{rev.comment}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Add / Edit Business Listing (Ward removed + Multiple Owner Mobile Numbers supported) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-indigo-600" />
                {editingBizId ? 'प्रतिष्ठान विवरण संपादित करें' : 'नया प्रतिष्ठान / दुकान जोड़ें'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">दुकान / प्रतिष्ठान का नाम *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. श्रीनाथ किराना स्टोर्स"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रोपाइटर / संचालक का नाम *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. घनश्याम पोरवाल"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">व्यापार श्रेणी *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="__CUSTOM__">+ नई श्रेणी जोड़ें (Custom Category)</option>
                  </select>
                  {form.category === '__CUSTOM__' && (
                    <input
                      type="text"
                      required
                      value={customCategoryInModal}
                      onChange={(e) => setCustomCategoryInModal(e.target.value)}
                      placeholder="नई व्यापार श्रेणी का नाम लिखें..."
                      className="mt-2 w-full text-xs p-2.5 rounded-xl border border-indigo-400 bg-indigo-50/40 focus:outline-none focus:border-indigo-600 font-bold"
                    />
                  )}
                </div>
              </div>

              {/* Optional Proprietor Photo Upload (प्रोपाइटर का फोटो — वैकल्पिक / अनिवार्य नहीं) */}
              <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block text-xs font-bold text-indigo-950">
                    प्रोपाइटर / संचालक का फोटो{' '}
                    <span className="text-[10px] font-semibold text-slate-500">(वैकल्पिक — अनिवार्य नहीं)</span>
                  </label>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  {form.proprietorPhotoUrl && sanitizeImageSrc(form.proprietorPhotoUrl) ? (
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-indigo-300 bg-white shrink-0 shadow-2xs">
                      <OptimizedWebPImage
                        src={form.proprietorPhotoUrl}
                        alt="प्रोपाइटर फोटो प्रीव्यू"
                        width={160}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-white border border-indigo-200 text-indigo-400 flex items-center justify-center shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <button
                      type="button"
                      onClick={() => proprietorFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{form.proprietorPhotoUrl ? 'प्रोपाइटर फोटो बदलें' : 'प्रोपाइटर फोटो लगाएं (वैकल्पिक)'}</span>
                    </button>
                    <input
                      ref={proprietorFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProprietorPhotoUpload}
                      className="hidden"
                    />
                    {form.proprietorPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, proprietorPhotoUrl: '' }))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>फोटो हटाएं</span>
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="या प्रोपाइटर फोटो का लिंक (URL) डालें — खाली छोड़ सकते हैं"
                  value={form.proprietorPhotoUrl.startsWith('data:') ? '' : form.proprietorPhotoUrl}
                  onChange={(e) => setForm({ ...form, proprietorPhotoUrl: e.target.value })}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
                <p className="text-[10px] text-slate-500">
                  यह फोटो लगाना अनिवार्य नहीं है — आप इसे बिना फोटो लगाए भी दुकान की जानकारी सेव कर सकते हैं।
                </p>
              </div>

              {/* Photo Upload / Camera Option for Establishment */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  प्रतिष्ठान का फोटो (दुकान / शोरूम / ऑफिस का फोटो)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>कैमरा / गैलरी से प्रतिष्ठान फोटो चुनें</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />

                  {form.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>फोटो हटाएं</span>
                    </button>
                  )}
                </div>

                <div className="text-[11px] text-slate-500">
                  या फोटो का URL सीधे यहाँ डालें:
                </div>
                <input
                  type="url"
                  placeholder="https://example.com/shop-photo.jpg"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />

                {form.imageUrl && (
                  <div className="mt-2 w-28 h-20 rounded-lg overflow-hidden border border-slate-300 bg-white">
                    <OptimizedWebPImage
                      src={form.imageUrl}
                      alt="Preview"
                      width={240}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* संचालक के मोबाइल नंबर (1 से अधिक मोबाइल नंबर जोड़ने का विकल्प) */}
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-black text-indigo-950">
                    📱 संचालक के मोबाइल नंबर * (1 से अधिक नंबर जोड़ सकते हैं)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        contactNumbers: [...(prev.contactNumbers || ['']), ''],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ एक और मोबाइल नंबर जोड़ें</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(form.contactNumbers && form.contactNumbers.length > 0
                    ? form.contactNumbers
                    : ['']
                  ).map((numVal, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required={idx === 0}
                          placeholder={`मोबाइल नंबर ${idx + 1} (उदा. 98260XXXXX)`}
                          value={numVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const list =
                                prev.contactNumbers && prev.contactNumbers.length > 0
                                  ? [...prev.contactNumbers]
                                  : [''];
                              list[idx] = val;
                              return {
                                ...prev,
                                contactNumbers: list,
                                contactNumber: list.filter(Boolean).join(', '),
                              };
                            });
                          }}
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600 font-semibold"
                        />
                      </div>
                      {(form.contactNumbers?.length || 0) > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => {
                              const next = prev.contactNumbers.filter((_, i) => i !== idx);
                              const safeNext = next.length > 0 ? next : [''];
                              return {
                                ...prev,
                                contactNumbers: safeNext,
                                contactNumber: safeNext.filter(Boolean).join(', '),
                              };
                            })
                          }
                          className="px-2.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer shrink-0"
                          title="यह मोबाइल नंबर हटाएं"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Address & Opening Hours (Ward option removed as requested) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान / प्रतिष्ठान का पूरा पता *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. गांधी चौक, मुख्य बाजार, बड़नगर"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान खुलने का समय</label>
                  <input
                    type="text"
                    placeholder="उदा. प्रातः 8:00 से रात्रि 9:00 बजे तक"
                    value={form.openingHours}
                    onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  📍 फर्म की लोकेशन (Google Maps लोकेशन — क्लिक करके यहीं से सेटअप करें)
                </label>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setLocationSetupTarget('MAIN_FORM')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLocationSetupTarget('MAIN_FORM');
                    }
                  }}
                  className={`w-full p-3 rounded-xl border-2 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    form.mapUrl
                      ? 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-500'
                      : 'bg-indigo-50/60 border-dashed border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        form.mapUrl
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900">
                        {form.mapUrl
                          ? '✅ लोकेशन सेटअप हो चुकी है'
                          : 'लोकेशन डालने के लिए यहाँ क्लिक करें (पॉपअप सेटअप)'}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">
                        {form.mapUrl
                          ? typeof form.locationLat === 'number' && typeof form.locationLng === 'number'
                            ? `GPS पिन: ${form.locationLat.toFixed(5)}, ${form.locationLng.toFixed(5)} — बदलने के लिए क्लिक करें`
                            : form.mapUrl
                          : 'GPS लाइव लोकेशन, मैप पिन ड्रॉप, स्थान खोजें या लिंक पेस्ट करें'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-3 py-1.5 rounded-lg bg-indigo-700 text-white text-[11px] font-black inline-flex items-center gap-1">
                      <Navigation className="w-3 h-3" />
                      <span>{form.mapUrl ? 'लोकेशन बदलें' : 'लोकेशन सेट करें'}</span>
                    </span>
                    {form.mapUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setForm((prev) => ({
                            ...prev,
                            mapUrl: '',
                            locationLat: undefined,
                            locationLng: undefined,
                          }));
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-bold cursor-pointer"
                      >
                        हटाएं
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">उपलब्ध सामग्री एवं सेवाएं (पूरी जानकारी)</label>
                <textarea
                  rows={3}
                  placeholder="दुकान पर उपलब्ध प्रमुख सामग्री, ब्रांड या विशेष सुविधाओं का विवरण..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                />
              </div>

              {/* Admin Option: Promote Establishment Owner for Product Photo & Info Upload */}
              {isAdmin && (
                <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="promoteOwnerInModal"
                      checked={form.isOwnerPromoted}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isOwnerPromoted: e.target.checked,
                          ownerMobile:
                            prev.ownerMobile ||
                            String(prev.contactNumbers?.[0] || prev.contactNumber || '')
                              .replace(/\D/g, '')
                              .slice(-10),
                        }))
                      }
                      className="h-4 w-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                    />
                    <label
                      htmlFor="promoteOwnerInModal"
                      className="text-xs font-black text-amber-950 flex items-center gap-1 cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-600" />
                      <span>
                        प्रतिष्ठान संचालक को प्रमोट करें (प्रोडक्ट की फोटो व जानकारी डालने की अनुमति दें)
                      </span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        संचालक का लॉगिन मोबाइल नंबर (10 अंक)
                      </label>
                      <input
                        type="tel"
                        placeholder="उदा. 98260XXXXX"
                        value={form.ownerMobile}
                        onChange={(e) => setForm({ ...form, ownerMobile: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg border border-amber-300 bg-white focus:outline-none focus:border-amber-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        संचालक की यूजर ID (@username - वैकल्पिक)
                      </label>
                      <input
                        type="text"
                        placeholder="उदा. ramesh_bng"
                        value={form.ownerUsername}
                        onChange={(e) => setForm({ ...form, ownerUsername: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg border border-amber-300 bg-white focus:outline-none focus:border-amber-600"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-amber-200">
                    <input
                      type="checkbox"
                      id="hideBizInModal"
                      checked={Boolean(form.isHidden)}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isHidden: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-amber-400 text-red-600 focus:ring-red-500"
                    />
                    <label
                      htmlFor="hideBizInModal"
                      className="text-xs font-black text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5 text-red-600" />
                      <span>
                        इस प्रतिष्ठान को हाइड रखें (केवल एडमिन को दिखेगा, अन्य यूजर को नहीं दिखेगा)
                      </span>
                    </label>
                  </div>
                </div>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  {submitting ? 'सहेजा जा रहा है...' : editingBizId ? 'बदलाव सहेजें' : 'प्रतिष्ठान जोड़ें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Admin Promote Establishment Owner (प्रमोट प्रतिष्ठान संचालक मोडल) */}
      {promotingBiz && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl border-2 border-amber-400">
            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>प्रतिष्ठान संचालक प्रमोशन (Admin)</span>
              </h3>
              <button
                type="button"
                onClick={() => setPromotingBiz(null)}
                className="text-slate-400 hover:text-slate-700 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <p className="text-xs font-black text-slate-900">{promotingBiz.businessName}</p>
              <p className="text-[11px] text-slate-600">
                संचालक: <strong>{promotingBiz.ownerName}</strong> • मोबाइल: {getBizMobileNumbers(promotingBiz).join(', ')}
              </p>
            </div>

            <form onSubmit={(e) => handleSaveOwnerPromotion(e, true)} className="space-y-3.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                इस प्रतिष्ठान के संचालक को प्रमोट करने पर जब वे नीचे दिए गए मोबाइल नंबर या यूजर ID से लॉगिन करेंगे, तो वे अपने प्रतिष्ठान में <strong>प्रोडक्ट्स की फोटो और जानकारी</strong> स्वयं जोड़ व संपादित कर सकेंगे।
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  संचालक का लॉगिन मोबाइल नंबर (10 अंक) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="10 अंकों का मोबाइल नंबर"
                  value={promoteForm.ownerMobile}
                  onChange={(e) =>
                    setPromoteForm((prev) => ({ ...prev, ownerMobile: e.target.value }))
                  }
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  संचालक की यूजर ID (@username - वैकल्पिक)
                </label>
                <input
                  type="text"
                  placeholder="उदा. shrinath_kirana"
                  value={promoteForm.ownerUsername}
                  onChange={(e) =>
                    setPromoteForm((prev) => ({ ...prev, ownerUsername: e.target.value }))
                  }
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                />
              </div>

              {/* Quick Registered Citizen Picker for Admin Convenience */}
              {(() => {
                try {
                  const regUsers: User[] = JSON.parse(
                    localStorage.getItem('bn_registered_users') || '[]'
                  );
                  if (Array.isArray(regUsers) && regUsers.length > 0) {
                    return (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          अथवा पंजीकृत नागरिक सूची से संचालक चुनें (वैकल्पिक):
                        </label>
                        <select
                          value=""
                          onChange={(e) => {
                            const chosen = regUsers.find((u) => u.mobile === e.target.value);
                            if (chosen) {
                              setPromoteForm((prev) => ({
                                ...prev,
                                ownerMobile: String(chosen.mobile || '')
                                  .replace(/\D/g, '')
                                  .slice(-10),
                                ownerUsername: chosen.username || prev.ownerUsername,
                              }));
                            }
                          }}
                          className="w-full text-xs p-2 rounded-xl border border-slate-300 bg-slate-50"
                        >
                          <option value="">-- पंजीकृत यूजर चुनें --</option>
                          {regUsers.map((u) => (
                            <option key={u.id || u.mobile} value={u.mobile}>
                              {u.fullName} ({u.mobile}{u.username ? ` • @${u.username}` : ''})
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                } catch {}
                return null;
              })()}

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={savingPromotion}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  <span>
                    {savingPromotion
                      ? 'सहेजा जा रहा है...'
                      : '✅ संचालक को प्रमोट करें (प्रोडक्ट अपलोड अनुमति दें)'}
                  </span>
                </button>

                {promotingBiz.isOwnerPromoted && (
                  <button
                    type="button"
                    disabled={savingPromotion}
                    onClick={(e) => handleSaveOwnerPromotion(e as any, false)}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                  >
                    🚫 प्रमोशन हटाएं (प्रोडक्ट अपलोड अनुमति बंद करें)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPromotingBiz(null)}
                  className="w-full py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  रद्द करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Product Photo & Info (प्रोडक्ट की फोटो व जानकारी जोड़ें / संपादित करें) */}
      {productModalBiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-2xl border-2 border-indigo-200">
            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-indigo-600" />
                  <span>
                    {editingProductId
                      ? 'प्रोडक्ट की फोटो व जानकारी संपादित करें'
                      : 'नए प्रोडक्ट की फोटो व जानकारी जोड़ें'}
                  </span>
                </h3>
                <p className="text-[11px] text-indigo-700 font-bold mt-0.5">
                  प्रतिष्ठान: {productModalBiz.businessName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProductModalBiz(null);
                  setEditingProductId(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    प्रोडक्ट / सामग्री का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. शुद्ध देसी घी / स्पेशल साड़ी / सेव"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    कीमत / दर / ऑफर (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    placeholder="उदा. ₹550 / किलो अथवा 10% छूट"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Product Photo Upload (Camera / Gallery / Multi-Photo + URL) */}
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
                <label className="block text-xs font-black text-indigo-950">
                  📸 प्रोडक्ट की फोटो अपलोड करें (कैमरा / मोबाइल गैलरी से चुनें)
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => productFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition cursor-pointer shadow-2xs"
                  >
                    <Camera className="w-4 h-4" />
                    <span>कैमरा / गैलरी से प्रोडक्ट फोटो चुनें</span>
                  </button>
                  <input
                    ref={productFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleProductPhotoUpload}
                    className="hidden"
                  />
                  {productForm.images.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm((prev) => ({ ...prev, imageUrl: '', images: [] }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>सभी फोटो हटाएं</span>
                    </button>
                  )}
                </div>

                <div className="text-[11px] text-slate-600">
                  अथवा प्रोडक्ट फोटो का URL यहाँ डालें:
                </div>
                <input
                  type="url"
                  placeholder="https://example.com/product-photo.jpg"
                  value={productForm.imageUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProductForm((prev) => ({
                      ...prev,
                      imageUrl: val,
                      images: val.trim()
                        ? Array.from(new Set([val.trim(), ...prev.images]))
                        : prev.images,
                    }));
                  }}
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />

                {productForm.images.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-bold text-indigo-900 mb-1.5">
                      अपलोड किए गए प्रोडक्ट फोटो ({productForm.images.length}):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {productForm.images.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-indigo-300 bg-white shadow-2xs"
                        >
                          <OptimizedWebPImage
                            src={imgUrl}
                            alt={`Product ${idx + 1}`}
                            width={180}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm((prev) => {
                                const next = prev.images.filter((_, i) => i !== idx);
                                return {
                                  ...prev,
                                  images: next,
                                  imageUrl: next[0] || '',
                                };
                              })
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center cursor-pointer shadow-xs"
                            title="यह फोटो हटाएं"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  प्रोडक्ट के बारे में विस्तृत जानकारी / विवरण *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="इस प्रोडक्ट की विशेषताएं, गुणवत्ता, वजन/साइज, ब्रांड, गारंटी या होम डिलीवरी आदि के बारे में जानकारी लिखें..."
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="prodInStockCheck"
                    checked={productForm.inStock}
                    onChange={(e) =>
                      setProductForm({ ...productForm, inStock: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="prodInStockCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                    यह प्रोडक्ट वर्तमान में दुकान पर उपलब्ध है (In Stock)
                  </label>
                </div>
                <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200">
                  <input
                    type="checkbox"
                    id="prodHiddenCheck"
                    checked={Boolean(productForm.isHidden)}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isHidden: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-amber-400 text-red-600 focus:ring-red-500"
                  />
                  <label htmlFor="prodHiddenCheck" className="text-xs font-black text-slate-800 flex items-center gap-1 cursor-pointer">
                    <EyeOff className="w-3.5 h-3.5 text-red-600" />
                    <span>इस प्रोडक्ट को हाइड रखें (केवल एडमिन व प्रमोटेड यूजर को दिखेगा)</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProductModalBiz(null);
                    setEditingProductId(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer shadow-xs"
                >
                  {savingProduct
                    ? 'सहेजा जा रहा है...'
                    : editingProductId
                    ? 'प्रोडक्ट अपडेट करें'
                    : 'प्रोडक्ट जोड़ें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal: Full Product Photo & Details View (Available for all visitors without login) */}
      {previewProductState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          onClick={() => setPreviewProductState(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const { biz, product, photoIdx } = previewProductState;
              const photos = Array.from(
                new Set(
                  [
                    ...(product.imageUrl ? [product.imageUrl] : []),
                    ...(Array.isArray(product.images) ? product.images : []),
                  ].filter(Boolean)
                )
              );
              const activePhoto = photos[photoIdx] || photos[0];
              const bizMobiles = getBizMobileNumbers(biz);

              return (
                <>
                  <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-amber-300 uppercase truncate">
                        🏪 {biz.businessName} ({biz.category})
                      </p>
                      <h3 className="text-sm font-black truncate">{product.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewProductState(null)}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      ✕
                    </button>
                  </div>

                  {activePhoto && (
                    <div className="bg-slate-950 relative">
                      <OptimizedWebPImage
                        src={activePhoto}
                        alt={product.name}
                        width={840}
                        priority
                        className="w-full max-h-80 object-contain mx-auto"
                      />
                      {photos.length > 1 && (
                        <div className="flex items-center justify-center gap-2 p-2.5 bg-slate-900/90 overflow-x-auto">
                          {photos.map((ph, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setPreviewProductState((prev) =>
                                  prev ? { ...prev, photoIdx: idx } : null
                                )
                              }
                              className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                idx === photoIdx
                                  ? 'border-amber-400 scale-105'
                                  : 'border-white/30 opacity-70'
                              }`}
                            >
                              <OptimizedWebPImage src={ph} alt="" width={120} className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-black text-slate-900">{product.name}</h4>
                      {product.price && (
                        <span className="px-3 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-black">
                          कीमत: {product.price}
                        </span>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <p className="text-[11px] font-bold text-slate-500">
                        प्रोडक्ट के बारे में जानकारी:
                      </p>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                        {product.description}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs space-y-1">
                      <p className="font-black text-indigo-950">
                        प्रतिष्ठान: {biz.businessName} (संचालक: {biz.ownerName})
                      </p>
                      <p className="text-[11px] text-slate-600">
                        पता: {biz.address}
                      </p>
                    </div>

                    {/* Direct Product Shareable Link Box inside Product Preview Modal */}
                    <div className="p-3 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                          <Link2 className="w-4 h-4 text-amber-700 shrink-0" />
                          <span>इस प्रोडक्ट की सीधी लिंक (ग्राहकों को भेजें):</span>
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white border border-amber-200 text-[11px] font-mono text-slate-800 break-all">
                        {getProductDirectUrl(biz, product)}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyProductLink(biz, product)}
                          className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-400 text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          {copiedProductId === product.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">प्रोडक्ट लिंक कॉपी हो गई!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-amber-700" />
                              <span>प्रोडक्ट लिंक कॉपी करें</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareProductLink(biz, product)}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>प्रोडक्ट लिंक शेयर करें</span>
                        </button>
                      </div>
                    </div>

                    {canManageShopProducts(biz) && (
                      <div className="p-3 rounded-xl bg-slate-100 border border-slate-300 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800">
                          🔒 एडमिन / प्रमोटेड यूजर नियंत्रण:
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleHideProduct(biz, product)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border ${
                              product.isHidden
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                          >
                            {product.isHidden ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>प्रोडक्ट अनहाइड करें</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>प्रोडक्ट हाइड करें</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(biz, product.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>प्रोडक्ट हटाएं</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5 flex-1">
                        {bizMobiles.map((num, idx) => (
                          <a
                            key={idx}
                            href={buildProductWhatsAppOwnerUrl(biz, product, num)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 min-w-[180px] py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition"
                            title="इस प्रोडक्ट की पूरी जानकारी सीधे संचालक के WhatsApp पर भेजें"
                          >
                            <MessageCircle className="w-4 h-4 fill-slate-950/15 shrink-0" />
                            <span>WhatsApp पर प्रोडक्ट की जानकारी लें ({num})</span>
                          </a>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewProductState(null);
                          if (onSelectProduct) onSelectProduct(null);
                        }}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        बंद करें
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Lightbox Preview for Proprietor Photo */}
      {proprietorPhotoLightbox && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setProprietorPhotoLightbox(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-indigo-700 uppercase">प्रोपाइटर / संचालक</p>
                <h4 className="text-sm font-black text-slate-900 break-words whitespace-normal leading-snug">{proprietorPhotoLightbox.ownerName}</h4>
                <p className="text-[11px] text-slate-500 break-words whitespace-normal leading-snug">{proprietorPhotoLightbox.businessName}</p>
              </div>
              <button
                type="button"
                onClick={() => setProprietorPhotoLightbox(null)}
                className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-900 flex items-center justify-center">
              <OptimizedWebPImage
                src={proprietorPhotoLightbox.url}
                alt={proprietorPhotoLightbox.ownerName}
                width={640}
                priority
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Self-Listing Modal: "अपना व्यापार जोड़ें" (Step 1 -> Business Membership Form Step 2 -> Admin Approval) */}
      {showSelfListingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
          onClick={closeSelfListingModal}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl border-2 border-emerald-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-gradient-to-r from-emerald-800 via-teal-800 to-indigo-900 text-white px-5 py-4 flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-black mb-1">
                  चरण 1 / 2 • स्व-व्यापार पंजीकरण (Self-Listing)
                </span>
                <h3 className="text-base font-black flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-emerald-300" />
                  <span>अपना व्यापार / सेवा जोड़ें</span>
                </h3>
                <p className="text-[11px] text-emerald-100 mt-0.5">
                  अपनी दुकान या सेवा का विवरण भरें — इसके बाद व्यवसायिक सहयोग फॉर्म पूरा कर एडमिन अप्रूवल प्राप्त करें।
                </p>
              </div>
              <button
                type="button"
                onClick={closeSelfListingModal}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSelfListing} className="p-5 space-y-3.5">
              {selfListingError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {selfListingError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    दुकान / व्यापार / सेवा का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. श्री गणेश किराना / डॉ. शर्मा क्लिनिक"
                    value={selfListingForm.businessName}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({ ...prev, businessName: e.target.value }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    संचालक / प्रोपाइटर का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="आपका पूरा नाम"
                    value={selfListingForm.ownerName}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({ ...prev, ownerName: e.target.value }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    व्यापार / सेवा की श्रेणी चुनें *
                  </label>
                  <select
                    required
                    value={selfListingForm.category}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-emerald-600 font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    मोबाइल / WhatsApp नंबर (10 अंक) *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="98XXXXXXXX"
                    value={selfListingForm.contactNumber}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({
                        ...prev,
                        contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10),
                      }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    दुकान / ऑफिस का पूरा पता *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. गांधी चौक, मुख्य बाजार, बड़नगर"
                    value={selfListingForm.address}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    खुलने का समय
                  </label>
                  <input
                    type="text"
                    placeholder="प्रातः 9:00 से रात्रि 8:30 बजे तक"
                    value={selfListingForm.openingHours}
                    onChange={(e) =>
                      setSelfListingForm((prev) => ({ ...prev, openingHours: e.target.value }))
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  📍 फर्म की लोकेशन (क्लिक करके यहीं से लोकेशन सेटअप करें)
                </label>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setLocationSetupTarget('SELF_LISTING')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLocationSetupTarget('SELF_LISTING');
                    }
                  }}
                  className={`w-full p-3 rounded-xl border-2 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    selfListingForm.mapUrl
                      ? 'bg-emerald-50 border-emerald-400 hover:border-emerald-600'
                      : 'bg-emerald-50/50 border-dashed border-emerald-300 hover:border-emerald-500 hover:bg-emerald-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900">
                        {selfListingForm.mapUrl
                          ? '✅ दुकान की लोकेशन सेट हो चुकी है'
                          : 'लोकेशन सेट करने के लिए यहाँ क्लिक करें (पॉपअप खुलेगा)'}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">
                        {selfListingForm.mapUrl
                          ? typeof selfListingForm.locationLat === 'number' &&
                            typeof selfListingForm.locationLng === 'number'
                            ? `GPS पिन: ${selfListingForm.locationLat.toFixed(5)}, ${selfListingForm.locationLng.toFixed(5)}`
                            : selfListingForm.mapUrl
                          : '1-क्लिक वर्तमान GPS लोकेशन लें, मैप पर पिन चुनें या स्थान खोजें'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1">
                      <Navigation className="w-3 h-3" />
                      <span>{selfListingForm.mapUrl ? 'बदलें' : 'लोकेशन सेटअप'}</span>
                    </span>
                    {selfListingForm.mapUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelfListingForm((prev) => ({
                            ...prev,
                            mapUrl: '',
                            locationLat: undefined,
                            locationLng: undefined,
                          }));
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-bold cursor-pointer"
                      >
                        हटाएं
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Shop Photo & Optional Proprietor Photo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <label className="block text-xs font-black text-emerald-950">
                    📸 दुकान / सेवा का फोटो
                  </label>
                  <input
                    ref={selfShopFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSelfShopPhotoUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selfShopFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{selfListingForm.imageUrl ? 'फोटो बदलें' : 'फोटो अपलोड करें'}</span>
                    </button>
                    {selfListingForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSelfListingForm((prev) => ({ ...prev, imageUrl: '' }))}
                        className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        हटाएं
                      </button>
                    )}
                  </div>
                  {selfListingForm.imageUrl && (
                    <OptimizedWebPImage
                      src={selfListingForm.imageUrl}
                      alt="दुकान फोटो पूर्वावलोकन"
                      width={360}
                      className="w-full h-24 object-cover rounded-lg border border-emerald-200"
                    />
                  )}
                </div>

                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <label className="block text-xs font-black text-indigo-950">
                    👤 संचालक फोटो (वैकल्पिक)
                  </label>
                  <input
                    ref={selfProprietorFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSelfProprietorPhotoUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selfProprietorFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{selfListingForm.proprietorPhotoUrl ? 'बदलें' : 'फोटो चुनें'}</span>
                    </button>
                    {selfListingForm.proprietorPhotoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelfListingForm((prev) => ({ ...prev, proprietorPhotoUrl: '' }))
                        }
                        className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        हटाएं
                      </button>
                    )}
                  </div>
                  {selfListingForm.proprietorPhotoUrl && (
                    <OptimizedWebPImage
                      src={selfListingForm.proprietorPhotoUrl}
                      alt="संचालक फोटो पूर्वावलोकन"
                      width={160}
                      className="w-16 h-16 object-cover rounded-full border-2 border-indigo-300"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  व्यापार / सेवाओं का विवरण *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="अपनी दुकान पर मिलने वाली मुख्य सामग्री, ब्रांड या सेवाओं की जानकारी लिखें..."
                  value={selfListingForm.description}
                  onChange={(e) =>
                    setSelfListingForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-950 leading-relaxed space-y-1">
                <p className="font-black">📋 अगली प्रक्रिया (2 आसान चरण):</p>
                <p>
                  1. यह फॉर्म सबमिट करते ही आप सीधे <strong>व्यवसायिक सहयोग फॉर्म</strong> पर पहुंच जाएंगे।
                </p>
                <p>
                  2. व्यवसायिक सहयोग फॉर्म पूरा करते ही आपका व्यापार <strong>एडमिन के अप्रूवल डेस्क</strong> में पहुंच जाएगा और एडमिन की स्वीकृति के बाद लाइव हो जाएगा।
                </p>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeSelfListingModal}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submittingSelfListing}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {submittingSelfListing
                      ? 'सहेजा जा रहा है...'
                      : 'सबमिट करें और व्यवसायिक सहयोग फॉर्म पर जाएं'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Business Location Setup Popup (opens directly on clicking Location inside firm form) */}
      <BusinessLocationSetupModal
        isOpen={Boolean(locationSetupTarget)}
        initialMapUrl={
          locationSetupTarget === 'SELF_LISTING' ? selfListingForm.mapUrl : form.mapUrl
        }
        initialLat={
          locationSetupTarget === 'SELF_LISTING'
            ? selfListingForm.locationLat
            : form.locationLat
        }
        initialLng={
          locationSetupTarget === 'SELF_LISTING'
            ? selfListingForm.locationLng
            : form.locationLng
        }
        initialAddress={
          locationSetupTarget === 'SELF_LISTING' ? selfListingForm.address : form.address
        }
        businessName={
          locationSetupTarget === 'SELF_LISTING'
            ? selfListingForm.businessName
            : form.businessName
        }
        onClose={() => setLocationSetupTarget(null)}
        onSave={(result: BusinessLocationSetupResult) => {
          if (locationSetupTarget === 'SELF_LISTING') {
            setSelfListingForm((prev) => ({
              ...prev,
              mapUrl: result.mapUrl,
              locationLat: result.lat,
              locationLng: result.lng,
              address: result.resolvedAddress ? result.resolvedAddress : prev.address,
            }));
          } else if (locationSetupTarget === 'MAIN_FORM') {
            setForm((prev) => ({
              ...prev,
              mapUrl: result.mapUrl,
              locationLat: result.lat,
              locationLng: result.lng,
              address: result.resolvedAddress ? result.resolvedAddress : prev.address,
            }));
          }
        }}
      />
    </div>
  );
};
