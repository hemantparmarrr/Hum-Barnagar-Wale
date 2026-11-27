import React, { useState, useEffect } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import { formatSocialPostDate } from '../utils/hindiDateFormatter';
import {
  saveAbandonedFormDraft,
  clearAbandonedFormDraft,
} from '../utils/abandonedDraftTracker';
import {
  Wrench,
  Search,
  PhoneCall,
  MessageCircle,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  Plus,
  Edit3,
  Trash2,
  Share2,
  Check,
  X,
  Upload,
  IndianRupee,
  Award,
  Sparkles,
  UserCheck,
  Filter,
  Star,
  MessageSquarePlus,
  User as UserIcon,
  Link2,
  Copy,
  Camera,
  Images,
  FileText,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  AvashyaktaWorkerProfile,
  AvashyaktaCustomField,
  AvashyaktaProfilePost,
  ItemFeedbackReview,
  User,
} from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

export const AVASHYAKTA_DEFAULT_CATEGORIES = [
  'पलम्बर (Plumber)',
  'इलेक्ट्रिशियन (Electrician)',
  'ड्राइवर (Driver)',
  'कारपेंटर / बढ़ई (Carpenter)',
  'पेंटर (Painter)',
  'राजमिस्त्री / कारीगर (Mason)',
  'AC / फ्रिज / RO मैकेनिक',
  'वाहन मैकेनिक (Auto Mechanic)',
  'वेल्डिंग / फैब्रिकेशन (Welder)',
  'रसोईया / केटरिंग / सहायक',
  'अन्य सेवा (Other)',
];

function compressWorkerImage(file: File, maxDimension = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('फोटो पढ़ने में त्रुटि हुई।'));
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) {
        reject(new Error('फोटो लोड नहीं हो सकी।'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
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
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

interface AvashyaktaViewProps {
  workers: AvashyaktaWorkerProfile[];
  categories?: string[];
  onUpdateCategories?: (payload: {
    categories: string[];
    renamed?: { oldName: string; newName: string };
    deletedCategory?: string;
  }) => Promise<void> | void;
  currentUser?: User | null;
  isAdmin?: boolean;
  onAddWorker?: (
    worker: Omit<AvashyaktaWorkerProfile, 'id' | 'createdAt'>
  ) => Promise<AvashyaktaWorkerProfile | void> | AvashyaktaWorkerProfile | void;
  onUpdateWorker?: (
    id: string,
    worker: Partial<AvashyaktaWorkerProfile>
  ) => Promise<void> | void;
  onUpdateWorkerContent?: (
    id: string,
    patch: Pick<AvashyaktaWorkerProfile, 'profilePosts' | 'galleryImages'>
  ) => Promise<void> | void;
  onDeleteWorker?: (id: string) => Promise<void> | void;
  onReorderWorkers?: (payload: {
    orderedIds?: string[];
    resetToRating?: boolean;
  }) => Promise<void> | void;
  onStartSelfListing?: (
    worker: Omit<AvashyaktaWorkerProfile, 'id' | 'createdAt'>
  ) => Promise<void>;
  onOpenAuthModal?: () => void;
  onSubmitReview?: (
    workerId: string,
    reviews: ItemFeedbackReview[]
  ) => Promise<void> | void;
  selectedWorkerId?: string;
  onSelectWorker?: (id: string | null) => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export const AvashyaktaView: React.FC<AvashyaktaViewProps> = ({
  workers,
  categories,
  onUpdateCategories,
  currentUser,
  isAdmin = false,
  onAddWorker,
  onUpdateWorker,
  onUpdateWorkerContent,
  onDeleteWorker,
  onReorderWorkers,
  onStartSelfListing,
  onOpenAuthModal,
  onSubmitReview,
  selectedWorkerId,
  onSelectWorker,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedDirectUrlId, setCopiedDirectUrlId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [justCreatedWorkerId, setJustCreatedWorkerId] = useState<string | null>(null);

  // Profile Related Info & Photos Posts State (प्रोफाइल बनने के बाद जानकारी व फोटो जोड़ने हेतु)
  const [postFormWorkerId, setPostFormWorkerId] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState<string>('');
  const [postRate, setPostRate] = useState<string>('');
  const [postDescription, setPostDescription] = useState<string>('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postImageUrlInput, setPostImageUrlInput] = useState<string>('');
  const [uploadingPostImages, setUploadingPostImages] = useState<boolean>(false);
  const [savingPost, setSavingPost] = useState<boolean>(false);
  const [postFormError, setPostFormError] = useState<string | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Quick Profile Gallery Upload State
  const [uploadingGalleryWorkerId, setUploadingGalleryWorkerId] = useState<string | null>(null);

  // Photo Lightbox Viewer State
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
    caption?: string;
  } | null>(null);

  // Admin Service Category Management State (सेवा जोड़ें, एडिट करें, घटाएं)
  const [showServiceManager, setShowServiceManager] = useState<boolean>(false);
  const [newServiceInput, setNewServiceInput] = useState<string>('');
  const [editingServiceName, setEditingServiceName] = useState<string | null>(null);
  const [editingServiceValue, setEditingServiceValue] = useState<string>('');
  const [confirmDeleteService, setConfirmDeleteService] = useState<string | null>(null);
  const [serviceStatusMsg, setServiceStatusMsg] = useState<string | null>(null);

  // Star Rating & Feedback State per Worker
  const [openFeedbackWorkerId, setOpenFeedbackWorkerId] = useState<string | null>(null);
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [commentInput, setCommentInput] = useState<string>('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  // Admin Add / Edit Modal State
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<string>(AVASHYAKTA_DEFAULT_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState<string>('');
  const [experience, setExperience] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [whatsapp, setWhatsapp] = useState<string>('');
  const [visitingCharge, setVisitingCharge] = useState<string>('');
  const [availability, setAvailability] = useState<string>('सुबह 8:00 बजे से रात 8:00 बजे तक');
  const [skills, setSkills] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isVerified, setIsVerified] = useState<boolean>(true);
  const [customFields, setCustomFields] = useState<AvashyaktaCustomField[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const allCategories =
    Array.isArray(categories) && categories.length > 0
      ? Array.from(new Set(categories.map((c) => String(c || '').trim()).filter(Boolean)))
      : AVASHYAKTA_DEFAULT_CATEGORIES;

  const showTempServiceMessage = (msg: string) => {
    setServiceStatusMsg(msg);
    setTimeout(() => setServiceStatusMsg(null), 3500);
  };

  const handleAddServiceCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newServiceInput.trim();
    if (!trimmed) return;
    if (allCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showTempServiceMessage('यह सेवा पहले से ही सूची में मौजूद है।');
      return;
    }
    const nextCats = [...allCategories, trimmed];
    if (onUpdateCategories) {
      await onUpdateCategories({ categories: nextCats });
    }
    setNewServiceInput('');
    setSelectedCategory(trimmed);
    showTempServiceMessage(`✓ नई सेवा "${trimmed}" सफलतापूर्वक जोड़ दी गई है!`);
  };

  const handleSaveEditServiceCategory = async (oldName: string) => {
    const newTrimmed = editingServiceValue.trim();
    if (!newTrimmed || newTrimmed === oldName) {
      setEditingServiceName(null);
      return;
    }
    const nextCats = Array.from(
      new Set(allCategories.map((c) => (c === oldName ? newTrimmed : c)))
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
    setEditingServiceName(null);
    setEditingServiceValue('');
    showTempServiceMessage(`✓ सेवा "${oldName}" को अपडेट कर "${newTrimmed}" कर दिया गया है!`);
  };

  const handleDeleteServiceCategory = async (catToDelete: string) => {
    const nextCats = allCategories.filter((c) => c !== catToDelete);
    if (onUpdateCategories) {
      await onUpdateCategories({
        categories: nextCats,
        deletedCategory: catToDelete,
      });
    }
    if (selectedCategory === catToDelete) {
      setSelectedCategory('ALL');
    }
    setConfirmDeleteService(null);
    showTempServiceMessage(`✓ सेवा "${catToDelete}" को सूची से हटा दिया गया है।`);
  };

  const getWorkerRatingStats = (worker: AvashyaktaWorkerProfile) => {
    const revs = worker.reviews || [];
    if (revs.length === 0) return { avg: 0, count: 0 };
    const total = revs.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return {
      avg: Number((total / revs.length).toFixed(1)),
      count: revs.length,
    };
  };

  const compareWorkersByRatingAndManualOrder = (
    a: AvashyaktaWorkerProfile,
    b: AvashyaktaWorkerProfile
  ) => {
    const aHasCustom = typeof a.displayOrder === 'number' && Number.isFinite(a.displayOrder);
    const bHasCustom = typeof b.displayOrder === 'number' && Number.isFinite(b.displayOrder);

    if (aHasCustom && bHasCustom) {
      if ((a.displayOrder as number) !== (b.displayOrder as number)) {
        return (a.displayOrder as number) - (b.displayOrder as number);
      }
    } else if (aHasCustom) {
      return -1;
    } else if (bHasCustom) {
      return 1;
    }

    const statsA = getWorkerRatingStats(a);
    const statsB = getWorkerRatingStats(b);
    if (statsB.avg !== statsA.avg) return statsB.avg - statsA.avg;
    if (statsB.count !== statsA.count) return statsB.count - statsA.count;

    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0);
  };

  const selectedWorkerObj = selectedWorkerId
    ? workers.find((w) => w.id === selectedWorkerId)
    : undefined;

  const publicWorkers = workers
    .filter((w) => !w.isHidden && (!w.approvalStatus || w.approvalStatus === 'APPROVED'))
    .sort(compareWorkersByRatingAndManualOrder);

  const hasCustomAdminWorkerOrder = publicWorkers.some(
    (w) => typeof w.displayOrder === 'number' && Number.isFinite(w.displayOrder)
  );

  const filteredWorkers = publicWorkers.filter((w) => {
    if (selectedWorkerId && w.id === selectedWorkerId) return true;
    if (selectedWorkerId && selectedWorkerObj) return false;

    const matchesCat = selectedCategory === 'ALL' || w.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q) ||
      (w.skills && w.skills.toLowerCase().includes(q)) ||
      (w.address && w.address.toLowerCase().includes(q)) ||
      (w.description && w.description.toLowerCase().includes(q));

    return matchesCat && matchesSearch;
  });

  const handleMoveWorkerOrder = async (workerId: string, direction: 'UP' | 'DOWN') => {
    if (!onReorderWorkers) return;
    const visibleIdx = filteredWorkers.findIndex((w) => w.id === workerId);
    if (visibleIdx === -1) return;
    const neighborIdx = direction === 'UP' ? visibleIdx - 1 : visibleIdx + 1;
    if (neighborIdx < 0 || neighborIdx >= filteredWorkers.length) return;

    const neighborId = filteredWorkers[neighborIdx].id;
    const orderedIds = publicWorkers.map((w) => w.id);
    const fullIdxA = orderedIds.indexOf(workerId);
    const fullIdxB = orderedIds.indexOf(neighborId);
    if (fullIdxA === -1 || fullIdxB === -1) return;

    const nextOrderedIds = [...orderedIds];
    nextOrderedIds[fullIdxA] = neighborId;
    nextOrderedIds[fullIdxB] = workerId;

    await onReorderWorkers({ orderedIds: nextOrderedIds });
  };

  const handleResetWorkersToRatingOrder = async () => {
    if (!onReorderWorkers) return;
    await onReorderWorkers({ resetToRating: true });
    showTempServiceMessage('⭐ सभी प्रोफाइल को रेटिंग के अनुसार क्रमबद्ध कर दिया गया है।');
  };

  const workerPagination = useListPagination(filteredWorkers, {
    initialCount: 12,
    step: 12,
    resetKey: `${selectedCategory}|${searchQuery}|${selectedWorkerId || ''}`,
  });

  const handleToggleFeedbackPanel = (worker: AvashyaktaWorkerProfile) => {
    if (openFeedbackWorkerId === worker.id) {
      setOpenFeedbackWorkerId(null);
      setEditingReviewId(null);
      return;
    }
    setOpenFeedbackWorkerId(worker.id);
    setEditingReviewId(null);

    // Pre-fill if currentUser already left a review
    if (currentUser) {
      const existing = (worker.reviews || []).find(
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

  const handleSaveWorkerReviews = async (
    worker: AvashyaktaWorkerProfile,
    nextReviews: ItemFeedbackReview[]
  ) => {
    if (onSubmitReview) {
      await onSubmitReview(worker.id, nextReviews);
    } else if (onUpdateWorker) {
      await onUpdateWorker(worker.id, { reviews: nextReviews });
    }
  };

  const handleReviewSubmit = async (
    e: React.FormEvent,
    worker: AvashyaktaWorkerProfile
  ) => {
    e.preventDefault();
    if (!currentUser) return;

    const currentReviews = [...(worker.reviews || [])];
    const cleanRating = Math.min(5, Math.max(1, Number(ratingInput) || 5));
    const cleanComment = commentInput.trim();

    setSubmittingReview(true);
    try {
      let nextReviews: ItemFeedbackReview[];

      if (editingReviewId) {
        const targetIdx = currentReviews.findIndex((r) => r.id === editingReviewId);
        if (targetIdx >= 0) {
          // If admin is editing another user's review, preserve that user's identity
          const orig = currentReviews[targetIdx];
          currentReviews[targetIdx] = {
            ...orig,
            rating: cleanRating,
            comment: cleanComment,
            updatedAt: new Date().toISOString(),
          };
          nextReviews = currentReviews;
        } else {
          nextReviews = currentReviews;
        }
      } else {
        // Check if current logged-in user already has a review on this worker
        const existingIdx = currentReviews.findIndex(
          (r) =>
            (r.userId && r.userId === currentUser.id) ||
            (r.username &&
              currentUser.username &&
              r.username.toLowerCase() === currentUser.username.toLowerCase()) ||
            (r.userMobile && currentUser.mobile && r.userMobile === currentUser.mobile)
        );

        const newReviewObj: ItemFeedbackReview = {
          id: existingIdx >= 0 ? currentReviews[existingIdx].id : `rev-${Date.now()}`,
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

        if (existingIdx >= 0) {
          currentReviews[existingIdx] = newReviewObj;
          nextReviews = currentReviews;
        } else {
          nextReviews = [newReviewObj, ...currentReviews];
        }
      }

      await handleSaveWorkerReviews(worker, nextReviews);
      setEditingReviewId(null);
      setCommentInput('');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (
    worker: AvashyaktaWorkerProfile,
    reviewId: string
  ) => {
    const nextReviews = (worker.reviews || []).filter((r) => r.id !== reviewId);
    await handleSaveWorkerReviews(worker, nextReviews);
    if (editingReviewId === reviewId) {
      setEditingReviewId(null);
      setCommentInput('');
      setRatingInput(5);
    }
  };

  const getWorkerDirectUrl = (workerId?: string): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return workerId
      ? `${origin}/avashyakta/${encodeURIComponent(workerId)}`
      : `${origin}/avashyakta`;
  };

  const isWorkerOwner = (worker: AvashyaktaWorkerProfile): boolean => {
    if (!currentUser) return false;
    const cleanUserMob = (currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    const cleanWorkerMob = (worker.mobile || '').replace(/\D/g, '').slice(-10);
    const cleanOwnerMob = (worker.ownerMobile || '').replace(/\D/g, '').slice(-10);
    return Boolean(
      (worker.ownerUserId && currentUser.id && worker.ownerUserId === currentUser.id) ||
        (cleanUserMob.length === 10 &&
          (cleanUserMob === cleanWorkerMob || cleanUserMob === cleanOwnerMob)) ||
        (worker.ownerUsername &&
          currentUser.username &&
          worker.ownerUsername.toLowerCase() === currentUser.username.toLowerCase())
    );
  };

  const canManageWorkerContent = (worker: AvashyaktaWorkerProfile): boolean => {
    if (isAdmin && (onUpdateWorker || onUpdateWorkerContent)) return true;
    if (onUpdateWorker) return true;
    if (isWorkerOwner(worker) && onUpdateWorkerContent) return true;
    return false;
  };

  const persistWorkerContentPatch = async (
    workerId: string,
    patch: Pick<AvashyaktaWorkerProfile, 'profilePosts' | 'galleryImages'>
  ) => {
    if (onUpdateWorker) {
      await onUpdateWorker(workerId, patch);
    } else if (onUpdateWorkerContent) {
      await onUpdateWorkerContent(workerId, patch);
    }
  };

  const openAddPostForm = (workerId: string) => {
    setPostFormWorkerId(workerId);
    setEditingPostId(null);
    setPostTitle('');
    setPostRate('');
    setPostDescription('');
    setPostImages([]);
    setPostImageUrlInput('');
    setPostFormError(null);
  };

  const openEditPostForm = (workerId: string, post: AvashyaktaProfilePost) => {
    setPostFormWorkerId(workerId);
    setEditingPostId(post.id);
    setPostTitle(post.title || '');
    setPostRate(post.priceOrRate || '');
    setPostDescription(post.description || '');
    setPostImages(Array.isArray(post.images) ? [...post.images] : []);
    setPostImageUrlInput('');
    setPostFormError(null);
  };

  const handlePostPhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPostImages(true);
    setPostFormError(null);
    try {
      const remainingSlots = Math.max(0, 12 - postImages.length);
      const selectedFiles = files.slice(0, remainingSlots);
      const uploaded: string[] = [];
      for (const file of selectedFiles) {
        const compressed = await compressWorkerImage(file, 1000, 0.8);
        if (compressed) uploaded.push(compressed);
      }
      if (uploaded.length > 0) {
        setPostImages((prev) => Array.from(new Set([...prev, ...uploaded])).slice(0, 12));
      }
    } catch {
      setPostFormError('कुछ फोटो प्रोसेस नहीं हो सके। कृपया पुनः प्रयास करें।');
    } finally {
      setUploadingPostImages(false);
      e.target.value = '';
    }
  };

  const handleAddPostImageUrl = () => {
    const trimmed = postImageUrlInput.trim();
    if (!trimmed) return;
    setPostImages((prev) => Array.from(new Set([...prev, trimmed])).slice(0, 12));
    setPostImageUrlInput('');
  };

  const handleSaveProfilePost = async (
    e: React.FormEvent,
    worker: AvashyaktaWorkerProfile
  ) => {
    e.preventDefault();
    setPostFormError(null);

    const cleanTitle = postTitle.trim();
    const cleanDesc = postDescription.trim();
    if (!cleanTitle && !cleanDesc && postImages.length === 0) {
      setPostFormError('कृपया कम से कम शीर्षक, जानकारी या फोटो दर्ज करें।');
      return;
    }

    setSavingPost(true);
    try {
      const existingPosts = Array.isArray(worker.profilePosts) ? [...worker.profilePosts] : [];
      const nowIso = new Date().toISOString();
      let nextPosts: AvashyaktaProfilePost[];

      if (editingPostId) {
        nextPosts = existingPosts.map((p) =>
          p.id === editingPostId
            ? {
                ...p,
                title: cleanTitle || p.title || 'कार्य जानकारी व फोटो',
                description: cleanDesc,
                priceOrRate: postRate.trim() || undefined,
                images: postImages,
                updatedAt: nowIso,
              }
            : p
        );
      } else {
        const newPost: AvashyaktaProfilePost = {
          id: `avk-post-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          title: cleanTitle || 'कार्य जानकारी व फोटो',
          description: cleanDesc,
          priceOrRate: postRate.trim() || undefined,
          images: postImages,
          createdAt: nowIso,
        };
        nextPosts = [newPost, ...existingPosts];
      }

      await persistWorkerContentPatch(worker.id, { profilePosts: nextPosts });
      setPostFormWorkerId(null);
      setEditingPostId(null);
      setPostTitle('');
      setPostRate('');
      setPostDescription('');
      setPostImages([]);
      setPostImageUrlInput('');
    } catch {
      setPostFormError('जानकारी सुरक्षित करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeleteProfilePost = async (
    worker: AvashyaktaWorkerProfile,
    postId: string
  ) => {
    const nextPosts = (worker.profilePosts || []).filter((p) => p.id !== postId);
    await persistWorkerContentPatch(worker.id, { profilePosts: nextPosts });
    setConfirmDeletePostId(null);
  };

  const handleQuickGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    worker: AvashyaktaWorkerProfile
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGalleryWorkerId(worker.id);
    try {
      const existingGallery = Array.isArray(worker.galleryImages) ? worker.galleryImages : [];
      const remainingSlots = Math.max(0, 24 - existingGallery.length);
      const selectedFiles = files.slice(0, remainingSlots);
      const uploaded: string[] = [];
      for (const file of selectedFiles) {
        const compressed = await compressWorkerImage(file, 1000, 0.8);
        if (compressed) uploaded.push(compressed);
      }
      if (uploaded.length > 0) {
        const nextGallery = Array.from(new Set([...uploaded, ...existingGallery])).slice(0, 24);
        await persistWorkerContentPatch(worker.id, { galleryImages: nextGallery });
      }
    } finally {
      setUploadingGalleryWorkerId(null);
      e.target.value = '';
    }
  };

  const handleRemoveGalleryPhoto = async (
    worker: AvashyaktaWorkerProfile,
    imgToRemove: string
  ) => {
    const nextGallery = (worker.galleryImages || []).filter((img) => img !== imgToRemove);
    await persistWorkerContentPatch(worker.id, { galleryImages: nextGallery });
  };

  const copyTextToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const handleCopyDirectUrlOnly = async (worker: AvashyaktaWorkerProfile) => {
    const directUrl = getWorkerDirectUrl(worker.id);
    await copyTextToClipboard(directUrl);
    setCopiedDirectUrlId(worker.id);
    setTimeout(() => setCopiedDirectUrlId(null), 2500);
  };

  const handleShareWorker = async (worker?: AvashyaktaWorkerProfile) => {
    const fullUrl = getWorkerDirectUrl(worker?.id);
    const stats = worker ? getWorkerRatingStats(worker) : { avg: 0, count: 0 };
    const ratingLine =
      worker && stats.count > 0 ? `\nरेटिंग: ⭐ ${stats.avg}/5 (${stats.count} फीडबैक)` : '';
    const shareTitle = worker
      ? `हम बड़नगर वाले — ${worker.name} (${worker.category}) | आवश्यकता सेवा प्रोफाइल`
      : 'हम बड़नगर वाले — आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर सेवाएं)';
    const shareBody = worker
      ? `${shareTitle}\nअनुभव: ${worker.experience || 'अनुभवी'}${ratingLine}\nपता: ${worker.address}\nसंपर्क: +91 ${worker.mobile}\nप्रोफाइल लिंक:`
      : shareTitle;
    const shareText = worker ? `${shareBody} ${fullUrl}` : `${shareTitle}\n${fullUrl}`;

    const targetCopyKey = worker ? worker.id : 'SECTION_MAIN';
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareBody,
          url: fullUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    await copyTextToClipboard(shareText);
    setCopiedId(targetCopyKey);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const persistAvashyaktaHalfFilledDraft = (useBeacon = false) => {
    if (editingId || isAdmin || !currentUser) return;
    const finalCat =
      category === '__CUSTOM_NEW_SERVICE__' ? customCategory.trim() : category;
    saveAbandonedFormDraft({
      currentUser,
      module: 'avashyakta',
      stage: 'HALF_FILLED_FORM',
      formData: {
        'नाम': name,
        'सेवा श्रेणी': finalCat,
        'अनुभव': experience,
        'पता / मोहल्ला': address,
        'मोबाइल नंबर': mobile,
        'WhatsApp नंबर': whatsapp,
        'विजिटिंग चार्ज': visitingCharge,
        'उपलब्धता समय': availability,
        'कौशल / कार्य': skills,
        'विवरण': description,
        'फोटो': imageUrl,
      },
      ignoreKeysForMeaningfulness: [
        'सेवा श्रेणी',
        'अनुभव',
        'विजिटिंग चार्ज',
        'उपलब्धता समय',
      ],
      useBeacon,
    });
  };

  useEffect(() => {
    if (!showModal || editingId || isAdmin || !currentUser) return;
    const timer = setTimeout(() => {
      persistAvashyaktaHalfFilledDraft(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [
    showModal,
    editingId,
    isAdmin,
    currentUser,
    name,
    category,
    customCategory,
    experience,
    address,
    mobile,
    whatsapp,
    visitingCharge,
    availability,
    skills,
    description,
    imageUrl,
  ]);

  useEffect(() => {
    if (!showModal || editingId || isAdmin || !currentUser) return;
    const handleUnload = () => persistAvashyaktaHalfFilledDraft(true);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [
    showModal,
    editingId,
    isAdmin,
    currentUser,
    name,
    category,
    customCategory,
    experience,
    address,
    mobile,
    whatsapp,
    visitingCharge,
    availability,
    skills,
    description,
    imageUrl,
  ]);

  const closeWorkerModal = () => {
    persistAvashyaktaHalfFilledDraft(false);
    setShowModal(false);
  };

  const openAddModal = () => {
    if (!isAdmin && !currentUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setEditingId(null);
    setName(!isAdmin && currentUser?.fullName ? currentUser.fullName : '');
    setCategory(
      selectedCategory !== 'ALL' && allCategories.includes(selectedCategory)
        ? selectedCategory
        : allCategories[0] || AVASHYAKTA_DEFAULT_CATEGORIES[0]
    );
    setCustomCategory('');
    setExperience('5 वर्ष का अनुभव');
    setAddress(!isAdmin && currentUser?.wardLocality ? currentUser.wardLocality : '');
    setMobile(
      !isAdmin && currentUser?.mobile
        ? String(currentUser.mobile).replace(/\D/g, '').slice(-10)
        : ''
    );
    setWhatsapp('');
    setVisitingCharge('कार्य अनुसार उचित दर');
    setAvailability('सुबह 8:00 बजे से रात 8:00 बजे तक');
    setSkills('');
    setDescription('');
    setImageUrl('');
    setIsVerified(isAdmin);
    setCustomFields([]);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (worker: AvashyaktaWorkerProfile) => {
    setEditingId(worker.id);
    setName(worker.name || '');
    if (allCategories.includes(worker.category)) {
      setCategory(worker.category);
      setCustomCategory('');
    } else {
      setCategory('__CUSTOM_NEW_SERVICE__');
      setCustomCategory(worker.category || '');
    }
    setExperience(worker.experience || '');
    setAddress(worker.address || '');
    setMobile(worker.mobile || '');
    setWhatsapp(worker.whatsapp || '');
    setVisitingCharge(worker.visitingCharge || '');
    setAvailability(worker.availability || '');
    setSkills(worker.skills || '');
    setDescription(worker.description || '');
    setImageUrl(worker.imageUrl || '');
    setIsVerified(worker.isVerified ?? true);
    setCustomFields(worker.customFields ? [...worker.customFields] : []);
    setFormError(null);
    setShowModal(true);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormError(null);
    try {
      const compressed = await compressWorkerImage(file);
      setImageUrl(compressed);
    } catch {
      setFormError('फोटो प्रोसेस करने में त्रुटि हुई।');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      { id: `cf-${Date.now()}-${prev.length}`, label: '', value: '' },
    ]);
  };

  const handleUpdateCustomField = (
    idx: number,
    key: 'label' | 'value',
    val: string
  ) => {
    setCustomFields((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    );
  };

  const handleRemoveCustomField = (idx: number) => {
    setCustomFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const finalCategory =
      (category === 'अन्य सेवा (Other)' || category === '__CUSTOM_NEW_SERVICE__') &&
      customCategory.trim()
        ? customCategory.trim()
        : category === '__CUSTOM_NEW_SERVICE__'
        ? 'अन्य सेवा (Other)'
        : category;

    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    if (!name.trim()) {
      setFormError('कृपया कारीगर / सेवा प्रदाता का नाम लिखें।');
      return;
    }
    if (cleanMobile.length !== 10) {
      setFormError('कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।');
      return;
    }
    if (!address.trim()) {
      setFormError('कृपया पता / मोहल्ला दर्ज करें।');
      return;
    }

    const cleanedCustomFields = customFields
      .map((cf) => ({
        id: cf.id || `cf-${Date.now()}`,
        label: cf.label.trim(),
        value: cf.value.trim(),
      }))
      .filter((cf) => cf.label && cf.value);

    const payload: Omit<AvashyaktaWorkerProfile, 'id' | 'createdAt'> = {
      name: name.trim(),
      category: finalCategory,
      experience: experience.trim() || 'अनुभवी',
      address: address.trim(),
      mobile: cleanMobile,
      whatsapp: whatsapp.replace(/\D/g, '').slice(-10) || cleanMobile,
      visitingCharge: visitingCharge.trim() || 'कार्य अनुसार उचित दर',
      availability: availability.trim() || 'सुबह 8 बजे से रात 8 बजे तक',
      skills: skills.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim() || undefined,
      ownerUserId: !editingId && currentUser?.id ? currentUser.id : undefined,
      ownerMobile: !editingId ? cleanMobile : undefined,
      ownerUsername: !editingId && currentUser?.username ? currentUser.username : undefined,
      isVerified,
      customFields: cleanedCustomFields,
    };

    setSubmitting(true);
    try {
      if (editingId && onUpdateWorker) {
        await onUpdateWorker(editingId, payload);
        setShowModal(false);
        setEditingId(null);
      } else if (isAdmin && onAddWorker) {
        const created = await onAddWorker(payload);
        setShowModal(false);
        setEditingId(null);
        if (created && created.id) {
          setJustCreatedWorkerId(created.id);
          if (onSelectWorker) {
            onSelectWorker(created.id);
          }
          openAddPostForm(created.id);
        }
      } else if (onStartSelfListing) {
        if (!currentUser) {
          if (onOpenAuthModal) onOpenAuthModal();
          return;
        }
        await onStartSelfListing(payload);
        clearAbandonedFormDraft({
          currentUser,
          module: 'avashyakta',
          stage: 'HALF_FILLED_FORM',
        });
        setShowModal(false);
        setEditingId(null);
      }
    } catch (err: any) {
      setFormError(err?.message || 'प्रोफाइल सुरक्षित करने में त्रुटि हुई।');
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
    getSubSectionTitle,
  } = usePermanentSectionHeader('avashyakta', {
    title: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर)',
    subtitle:
      'बड़नगर में घरेलू व व्यवसायिक कार्यों हेतु सत्यापित पलम्बर, इलेक्ट्रिशियन, ड्राइवर, कारपेंटर, पेंटर, मैकेनिक एवं अन्य कारीगरों की सीधी प्रोफाइल, संपर्क सूत्र एवं नागरिक स्टार फीडबैक।',
    badgeText: 'दैनिक आवश्यकता एवं कुशल कारीगर सेवा केंद्र',
  });

  return (
    <div className="space-y-5">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-900 to-indigo-950 rounded-2xl p-4 sm:p-6 text-white shadow-md border border-blue-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-200 text-[11px] font-bold">
              <Wrench className="w-3.5 h-3.5 text-orange-300" />
              <span>{headerBadge}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 flex-wrap">
              <span>{headerTitle}</span>
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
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
              onClick={() => handleShareWorker(undefined)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                copiedId === 'SECTION_MAIN'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
              }`}
            >
              {copiedId === 'SECTION_MAIN' ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>सेक्शन लिंक कॉपी हुई!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>सेक्शन लिंक शेयर करें</span>
                </>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowServiceManager((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                  showServiceManager
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                    : 'bg-white/15 hover:bg-white/25 text-amber-200 border-amber-300/40'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>
                  {showServiceManager
                    ? '✕ सेवा प्रबंधन पैनल बंद करें'
                    : '⚙️ सेवा जोड़ें / एडिट / घटाएं (Admin)'}
                </span>
              </button>
            )}

            {(isAdmin ? onAddWorker || onUpdateWorker : onStartSelfListing) && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {isAdmin
                    ? '+ नई कारीगर प्रोफाइल जोड़ें (Admin)'
                    : currentUser
                    ? '+ अपनी सेवा / जानकारी जोड़ें'
                    : 'लॉगिन कर अपनी सेवा जोड़ें'}
                </span>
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

        {/* Admin & Feedback Note Strip */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-200">
          <span className="flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              आप अपनी लॉगिन ID से किसी भी कारीगर के कार्य पर ⭐ स्टार रेटिंग और फीडबैक दे सकते हैं।
            </span>
          </span>
          {isAdmin ? (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
              ✓ एडमिन मोड सक्रिय: आप सेवा (श्रेणी), कारीगर प्रोफाइल व फीडबैक जोड़, एडिट और घटा सकते हैं
            </span>
          ) : (
            <span className="text-blue-200/90">
              प्रत्येक कारीगर प्रोफाइल की अलग लिंक उपलब्ध है।
            </span>
          )}
        </div>
      </div>

      {/* Admin Service Categories Management Panel (सेवा जोड़ें, एडिट करें, घटाएं) */}
      {isAdmin && showServiceManager && (
        <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-orange-600" />
                <span>आवश्यकता सेवा प्रबंधन (सेवा जोड़ें, एडिट करें और घटाएं — Admin)</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                यहाँ से आप आवश्यकता सेक्शन में कोई भी नई सेवा जोड़ सकते हैं, मौजूदा सेवा का नाम एडिट कर सकते हैं अथवा किसी सेवा को हटा (घटा) सकते हैं।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowServiceManager(false)}
              className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>बंद करें</span>
            </button>
          </div>

          {serviceStatusMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold">
              {serviceStatusMsg}
            </div>
          )}

          {/* Add New Service Form */}
          <form
            onSubmit={handleAddServiceCategory}
            className="bg-white p-3 rounded-xl border border-amber-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex-1">
              <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                + नई सेवा का नाम लिखें (Add New Service):
              </label>
              <input
                type="text"
                value={newServiceInput}
                onChange={(e) => setNewServiceInput(e.target.value)}
                placeholder="उदा. CCTV व सोलर इंस्टॉलेशन / टाइल्स मिस्त्री / कंप्यूटर रिपेयर..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1e3a8a]"
              />
            </div>
            <button
              type="submit"
              className="sm:mt-5 px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>नई सेवा जोड़ें</span>
            </button>
          </form>

          {/* Existing Services List with Edit & Delete */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-slate-800 block">
              मौजूदा सेवाएं ({allCategories.length}) — किसी भी सेवा को एडिट या डिलीट (घटाएं) करें:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {allCategories.map((cat) => {
                const count = workers.filter((w) => w.category === cat).length;
                const isEditingThis = editingServiceName === cat;
                const isConfirmingDelete = confirmDeleteService === cat;

                return (
                  <div
                    key={cat}
                    className="bg-white rounded-xl p-3 border border-amber-200 flex flex-col justify-between gap-2 shadow-2xs"
                  >
                    {isEditingThis ? (
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold text-blue-800">
                          सेवा का नया नाम:
                        </label>
                        <input
                          type="text"
                          value={editingServiceValue}
                          onChange={(e) => setEditingServiceValue(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-blue-400 focus:outline-none"
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingServiceName(null);
                              setEditingServiceValue('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-600 cursor-pointer"
                          >
                            रद्द करें
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditServiceCategory(cat)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>सेव करें</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-900 truncate flex items-center gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                            <span className="truncate">{cat}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 font-semibold">
                            {count} कारीगर प्रोफाइल जुड़ी हैं
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingServiceName(cat);
                              setEditingServiceValue(cat);
                              setConfirmDeleteService(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title="सेवा का नाम एडिट करें"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>एडिट</span>
                          </button>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                              <button
                                type="button"
                                onClick={() => handleDeleteServiceCategory(cat)}
                                className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black cursor-pointer"
                              >
                                हाँ, हटाएं
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteService(null)}
                                className="px-1.5 py-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
                              >
                                रद्द
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteService(cat);
                                setEditingServiceName(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              title="यह सेवा घटाएं / हटाएं"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>घटाएं</span>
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
        </div>
      )}

      {/* Direct Profile Link Highlight & Unique URL Card */}
      {selectedWorkerObj && (() => {
        const directUrl = getWorkerDirectUrl(selectedWorkerObj.id);
        const isUrlCopied = copiedDirectUrlId === selectedWorkerObj.id;
        const isShareCopied = copiedId === selectedWorkerObj.id;
        const canManage = canManageWorkerContent(selectedWorkerObj);
        const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
          `हम बड़नगर वाले — ${selectedWorkerObj.name} (${selectedWorkerObj.category})\nपता: ${selectedWorkerObj.address}\nसंपर्क: +91 ${selectedWorkerObj.mobile}\nप्रोफाइल लिंक: ${directUrl}`
        )}`;

        return (
          <div className="bg-white border-2 border-[#1e3a8a]/25 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
            {justCreatedWorkerId === selectedWorkerObj.id && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    प्रोफाइल सफलतापूर्वक बन गई है! अब आप नीचे इससे संबंधित जानकारी व कार्य फोटो जोड़ सकते हैं और इसकी अलग लिंक शेयर कर सकते हैं।
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setJustCreatedWorkerId(null)}
                  className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
                  aria-label="सूचना बंद करें"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#1e3a8a]">
                  <Link2 className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span>व्यक्तिगत प्रोफाइल पेज (अलग प्रोफाइल लिंक सक्रिय)</span>
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {selectedWorkerObj.name} — {selectedWorkerObj.category}
                </h2>
                <p className="text-xs text-slate-600">
                  पता: {selectedWorkerObj.address} • अनुभव: {selectedWorkerObj.experience}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => openAddPostForm(selectedWorkerObj.id)}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>जानकारी व फोटो जोड़ें</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setJustCreatedWorkerId(null);
                    setPostFormWorkerId(null);
                    if (onSelectWorker) onSelectWorker(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>सभी प्रोफाइल ({workers.length})</span>
                </button>
              </div>
            </div>

            {/* Dedicated Unique Profile URL Strip */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1 space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  इस प्रोफाइल की अलग डायरेक्ट लिंक (Unique Profile Link)
                </span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Link2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  <a
                    href={directUrl}
                    onClick={(e) => e.preventDefault()}
                    className="text-xs font-mono font-semibold text-[#1e3a8a] truncate select-all"
                    title={directUrl}
                  >
                    {directUrl}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyDirectUrlOnly(selectedWorkerObj)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                    isUrlCopied
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white hover:bg-blue-50 text-[#1e3a8a] border-slate-300'
                  }`}
                >
                  {isUrlCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>लिंक कॉपी हुई!</span>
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
                  onClick={() => handleShareWorker(selectedWorkerObj)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    isShareCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#1e3a8a] hover:bg-blue-900 text-white'
                  }`}
                >
                  {isShareCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>विवरण कॉपी हुआ!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>प्रोफाइल शेयर करें</span>
                    </>
                  )}
                </button>

                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp पर भेजें</span>
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Category Filter Pills & Full-Width Search */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#1e3a8a]" />
            <span>
              {getSubSectionTitle(
                'avashyakta_categories',
                'कार्य / सेवा श्रेणी चुनें (पलम्बर, इलेक्ट्रिशियन, ड्राइवर आदि):'
              )}
            </span>
          </span>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowServiceManager((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-black cursor-pointer transition"
              >
                <Edit3 className="w-3 h-3 text-orange-700" />
                <span>सेवा जोड़ें / एडिट / घटाएं</span>
              </button>
            )}
            <span className="text-[11px] font-bold text-slate-500">
              कुल {filteredWorkers.length} प्रोफाइल उपलब्ध
            </span>
          </div>
        </div>

        {(() => {
          const orderedAvkCats = orderSubSectionItems(
            allCategories.map((cat) => ({ id: `avk_cat:${cat}`, name: cat, label: cat })),
            subSectionOrder
          );
          const visibleAvkCats = orderedAvkCats.filter(
            (it) => !hiddenSubSections.includes(it.id)
          );
          const hiddenAvkCount = orderedAvkCats.filter((it) =>
            hiddenSubSections.includes(it.id)
          ).length;

          return (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('ALL');
                      if (onSelectWorker) onSelectWorker(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                      selectedCategory === 'ALL' && !selectedWorkerObj
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    सभी सेवाएं ({workers.length})
                  </button>

                  {visibleAvkCats.map((item) => {
                    const cat = item.name;
                    const count = publicWorkers.filter((w) => w.category === cat).length;
                    const isSelected = selectedCategory === cat && !selectedWorkerObj;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          if (onSelectWorker) onSelectWorker(null);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                          isSelected
                            ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                            : 'bg-slate-50 hover:bg-orange-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {cat} {count > 0 ? `(${count})` : ''}
                      </button>
                    );
                  })}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowServiceManager(true)}
                      className="px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap border border-dashed border-orange-400 bg-orange-50 hover:bg-orange-100 text-orange-800 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ नई सेवा जोड़ें</span>
                    </button>
                  )}
                </div>
                {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                  <InlineSubSectionBarTrigger
                    hiddenCount={hiddenAvkCount}
                    isOpen={showSubBarControls}
                    onClick={() => setShowSubBarControls((prev) => !prev)}
                  />
                )}
              </div>

              {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                <InlineSubSectionBarControls
                  title="आवश्यकता सेवाएं — लेफ्ट-राइट लाइन आगे-पीछे व हाइड (Admin)"
                  items={orderedAvkCats.map((it) => ({ id: it.id, label: it.label }))}
                  hiddenSubSections={hiddenSubSections}
                  onToggleHidden={(subId) => {
                    if (
                      selectedCategory !== 'ALL' &&
                      `avk_cat:${selectedCategory}` === subId &&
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

        {/* Quick Admin Controls when a Specific Service Category is Selected */}
        {isAdmin && selectedCategory !== 'ALL' && !selectedWorkerObj && (
          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-orange-600" />
              <span>
                चुनी गई सेवा: <strong className="text-[#1e3a8a]">{selectedCategory}</strong>
              </span>
            </span>

            {editingServiceName === selectedCategory ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  value={editingServiceValue}
                  onChange={(e) => setEditingServiceValue(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-blue-400 bg-white focus:outline-none"
                  placeholder="सेवा का नया नाम..."
                />
                <button
                  type="button"
                  onClick={() => handleSaveEditServiceCategory(selectedCategory)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  सेव करें
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingServiceName(null);
                    setEditingServiceValue('');
                  }}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-600 cursor-pointer"
                >
                  रद्द
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingServiceName(selectedCategory);
                    setEditingServiceValue(selectedCategory);
                    setConfirmDeleteService(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>इस सेवा का नाम एडिट करें</span>
                </button>

                {confirmDeleteService === selectedCategory ? (
                  <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleDeleteServiceCategory(selectedCategory)}
                      className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black cursor-pointer"
                    >
                      हाँ, यह सेवा हटाएं
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteService(null)}
                      className="px-1.5 py-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
                    >
                      रद्द
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteService(selectedCategory);
                      setEditingServiceName(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>यह सेवा घटाएं (हटाएं)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Full-Width Search Input (Ward Option Removed as requested) */}
        <div className="pt-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (selectedWorkerId && onSelectWorker) onSelectWorker(null);
              }}
              placeholder="कारीगर का नाम, कार्य (पलम्बर, इलेक्ट्रिशियन, ड्राइवर), पता या मोहल्ला खोजें..."
              className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1e3a8a]"
            />
          </div>
        </div>
      </div>

      {/* Worker Profiles Grid */}
      {filteredWorkers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">
              इस श्रेणी में अभी कोई प्रोफाइल उपलब्ध नहीं है
            </h3>
            <p className="text-xs text-slate-500">
              कृपया अन्य श्रेणी चुनें अथवा सर्च फ़िल्टर रीसेट करें।
            </p>
          </div>
          {isAdmin && onAddWorker && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1e3a8a] text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>पहली कारीगर प्रोफाइल जोड़ें</span>
            </button>
          )}
        </div>
      ) : (
        <>
        {/* Rating / Admin Order Info Bar */}
        {!selectedWorkerObj && filteredWorkers.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[11px]">
            <span className="font-bold text-amber-950 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
              <span>
                {hasCustomAdminWorkerOrder
                  ? 'प्रोफाइल क्रम: एडमिन द्वारा सेट किया गया क्रम लागू (बाकी रेटिंग अनुसार)'
                  : 'सभी प्रोफाइल उच्चतम रेटिंग के अनुसार ऊपर से नीचे क्रमबद्ध हैं'}
              </span>
            </span>
            {isAdmin && onReorderWorkers && hasCustomAdminWorkerOrder && (
              <button
                type="button"
                onClick={handleResetWorkersToRatingOrder}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-extrabold transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>रेटिंग अनुसार रीसेट करें</span>
              </button>
            )}
          </div>
        )}

        <div
          className={`grid gap-4 ${
            selectedWorkerObj ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {workerPagination.visibleItems.map((worker, visibleIdx) => {
            const isHighlighted = selectedWorkerId === worker.id;
            const isCopied = copiedId === worker.id;
            const isUrlCopied = copiedDirectUrlId === worker.id;
            const cleanWa = (worker.whatsapp || worker.mobile || '').replace(/\D/g, '').slice(-10);
            const ratingStats = getWorkerRatingStats(worker);
            const workerReviews = worker.reviews || [];
            const workerPosts = Array.isArray(worker.profilePosts) ? worker.profilePosts : [];
            const workerGallery = Array.isArray(worker.galleryImages) ? worker.galleryImages : [];
            const allPreviewPhotos = Array.from(
              new Set([
                ...workerGallery,
                ...workerPosts.flatMap((p) => (Array.isArray(p.images) ? p.images : [])),
              ])
            );
            const canManageContent = canManageWorkerContent(worker);
            const isPostFormOpen = postFormWorkerId === worker.id;
            const isFeedbackOpen = openFeedbackWorkerId === worker.id || isHighlighted;
            const directProfileUrl = getWorkerDirectUrl(worker.id);

            return (
              <div
                key={worker.id}
                id={`worker-${worker.id}`}
                className={`bg-white rounded-2xl border transition overflow-hidden flex flex-col justify-between ${
                  isHighlighted
                    ? 'border-2 border-orange-500 ring-4 ring-orange-100 shadow-lg'
                    : 'border-slate-200 hover:border-blue-300 shadow-xs'
                }`}
              >
                <div className="p-4 sm:p-5 space-y-4">
                  {/* Top Profile Row: Photo + Name + Category + Experience + Star Rating */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className="relative shrink-0 cursor-pointer"
                      onClick={() => {
                        if (isHighlighted && worker.imageUrl) {
                          setLightboxState({
                            images: [worker.imageUrl],
                            index: 0,
                            caption: `${worker.name} — ${worker.category}`,
                          });
                        } else if (onSelectWorker) {
                          onSelectWorker(worker.id);
                        }
                      }}
                      title={isHighlighted ? 'फोटो बड़ा करके देखें' : 'प्रोफाइल पेज खोलें'}
                    >
                      {worker.imageUrl ? (
                        <img
                          src={worker.imageUrl}
                          alt={worker.name}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-blue-100 shadow-xs bg-slate-100"
                        />
                      ) : (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-800 text-white flex flex-col items-center justify-center font-black text-2xl border-2 border-blue-100 shadow-xs">
                          <span>{worker.name.charAt(0)}</span>
                          <span className="text-[9px] font-semibold text-blue-200 mt-0.5">
                            कारीगर
                          </span>
                        </div>
                      )}
                      {worker.isVerified !== false && (
                        <span
                          title="सत्यापित प्रोफाइल"
                          className="absolute -bottom-1.5 -right-1.5 bg-emerald-600 text-white p-1 rounded-full shadow-xs border-2 border-white"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold bg-orange-100 text-orange-900 border border-orange-200">
                          <Wrench className="w-3 h-3 text-orange-600" />
                          {worker.category}
                        </span>
                        {worker.experience && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-blue-50 text-[#1e3a8a] border border-blue-200">
                            <Award className="w-3 h-3 text-blue-700" />
                            {worker.experience}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleFeedbackPanel(worker)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 cursor-pointer transition"
                        >
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>
                            {ratingStats.count > 0
                              ? `${ratingStats.avg} (${ratingStats.count} फीडबैक)`
                              : 'रेटिंग दें'}
                          </span>
                        </button>
                      </div>

                      <h3
                        onClick={() => onSelectWorker && onSelectWorker(worker.id)}
                        className="text-base sm:text-lg font-black text-slate-900 hover:text-[#1e3a8a] leading-snug break-words cursor-pointer transition"
                      >
                        {worker.name}
                      </h3>

                      <div className="flex items-start gap-1.5 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                        <span className="font-medium">{worker.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Key Info Badges: Availability & Visiting Charge */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                    {worker.availability && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Clock className="w-4 h-4 text-blue-700 shrink-0" />
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 block">
                            उपलब्धता समय
                          </span>
                          <span className="font-bold text-slate-800">{worker.availability}</span>
                        </div>
                      </div>
                    )}
                    {worker.visitingCharge && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <IndianRupee className="w-4 h-4 text-emerald-700 shrink-0" />
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 block">
                            अनुमानित शुल्क / विजिट चार्ज
                          </span>
                          <span className="font-bold text-emerald-800">
                            {worker.visitingCharge}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Skills & Specializations */}
                  {worker.skills && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-[#1e3a8a]" />
                        <span>मुख्य कार्य एवं विशेषज्ञता:</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {worker.skills
                          .split(/[,،|•\n]+/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-blue-50/80 border border-blue-200 text-[#1e3a8a] text-[11px] font-bold"
                            >
                              ✓ {skill}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Full Description */}
                  {worker.description && (
                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/60 p-2.5 rounded-xl border border-slate-100 whitespace-pre-line">
                      {worker.description}
                    </p>
                  )}

                  {/* Admin Custom Fields */}
                  {worker.customFields && worker.customFields.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {worker.customFields.map((cf) => (
                        <div
                          key={cf.id}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs"
                        >
                          <span className="text-[10px] font-bold text-amber-800 block">
                            {cf.label}:
                          </span>
                          <span className="font-bold text-slate-900">{cf.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Related Profile Information & Photos Workspace */}
                  {isHighlighted ? (
                    <div className="space-y-4 pt-2 border-t border-slate-200">
                      {/* Section A: Related Info & Work Photos Posts */}
                      <div className="rounded-2xl border border-blue-200 bg-blue-50/35 p-3.5 sm:p-4 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-[#1e3a8a]" />
                              <span>प्रोफाइल से संबंधित जानकारी एवं कार्य फोटो ({workerPosts.length})</span>
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              कार्य के विवरण, दरें, उपलब्ध सेवाएं एवं काम के वास्तविक फोटो यहाँ देखें व जोड़ें
                            </p>
                          </div>

                          {canManageContent && !isPostFormOpen && (
                            <button
                              type="button"
                              onClick={() => openAddPostForm(worker.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold shadow-2xs cursor-pointer transition"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>नई जानकारी व फोटो जोड़ें</span>
                            </button>
                          )}
                        </div>

                        {/* Inline Add / Edit Info & Photos Form */}
                        {canManageContent && isPostFormOpen && (
                          <form
                            onSubmit={(e) => handleSaveProfilePost(e, worker)}
                            className="bg-white rounded-xl border border-blue-200 p-3.5 sm:p-4 space-y-3 shadow-2xs"
                          >
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                              <span className="text-xs font-black text-[#1e3a8a] flex items-center gap-1.5">
                                <Camera className="w-3.5 h-3.5 text-orange-600" />
                                <span>
                                  {editingPostId
                                    ? 'संबंधित जानकारी व फोटो संपादित करें'
                                    : 'प्रोफाइल में नई जानकारी एवं फोटो जोड़ें'}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setPostFormWorkerId(null);
                                  setEditingPostId(null);
                                  setPostFormError(null);
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            {postFormError && (
                              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                                {postFormError}
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  जानकारी / कार्य का शीर्षक *
                                </label>
                                <input
                                  type="text"
                                  value={postTitle}
                                  onChange={(e) => setPostTitle(e.target.value)}
                                  placeholder="उदा. हाउस वायरिंग, पाइपलाइन कार्य, वाहन बुकिंग"
                                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1e3a8a]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  अनुमानित दर / विशेष नोट (वैकल्पिक)
                                </label>
                                <input
                                  type="text"
                                  value={postRate}
                                  onChange={(e) => setPostRate(e.target.value)}
                                  placeholder="उदा. ₹200 से शुरू / 24 घंटे उपलब्ध"
                                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1e3a8a]"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">
                                संबंधित विस्तृत जानकारी
                              </label>
                              <textarea
                                rows={3}
                                value={postDescription}
                                onChange={(e) => setPostDescription(e.target.value)}
                                placeholder="कार्य से जुड़ी पूरी जानकारी, सुविधाएं, सामग्री, समय या सेवा क्षेत्र लिखें..."
                                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1e3a8a]"
                              />
                            </div>

                            {/* Multi-Photo Upload + URL Input */}
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-800">
                                  संबंधित फोटो जोड़ें ({postImages.length}/12)
                                </span>
                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>
                                    {uploadingPostImages
                                      ? 'फोटो अपलोड हो रहे हैं...'
                                      : 'गैलरी से फोटो चुनें (एक या अधिक)'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handlePostPhotosUpload}
                                    className="hidden"
                                  />
                                </label>
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={postImageUrlInput}
                                  onChange={(e) => setPostImageUrlInput(e.target.value)}
                                  placeholder="अथवा फोटो का डायरेक्ट URL पेस्ट करें..."
                                  className="flex-1 p-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#1e3a8a]"
                                />
                                <button
                                  type="button"
                                  onClick={handleAddPostImageUrl}
                                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer shrink-0"
                                >
                                  URL जोड़ें
                                </button>
                              </div>

                              {postImages.length > 0 && (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-1">
                                  {postImages.map((img, idx) => (
                                    <div
                                      key={idx}
                                      className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white group"
                                    >
                                      <img
                                        src={img}
                                        alt={`फोटो ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPostImages((prev) => prev.filter((_, i) => i !== idx))
                                        }
                                        className="absolute top-1 right-1 p-1 rounded-full bg-red-600 text-white shadow-xs hover:bg-red-700 cursor-pointer"
                                        title="फोटो हटाएं"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setPostFormWorkerId(null);
                                  setEditingPostId(null);
                                  setPostFormError(null);
                                }}
                                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                रद्द करें
                              </button>
                              <button
                                type="submit"
                                disabled={savingPost || uploadingPostImages}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                              >
                                {savingPost
                                  ? 'सुरक्षित हो रहा है...'
                                  : editingPostId
                                  ? 'बदलाव सहेजें'
                                  : 'जानकारी व फोटो सहेजें'}
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Saved Profile Info & Photos Posts */}
                        {workerPosts.length === 0 ? (
                          <div className="bg-white/90 rounded-xl border border-dashed border-blue-200 p-5 text-center space-y-2">
                            <Camera className="w-7 h-7 text-slate-300 mx-auto" />
                            <p className="text-xs font-semibold text-slate-600">
                              इस प्रोफाइल में अभी अतिरिक्त कार्य जानकारी या फोटो पोस्ट नहीं जोड़ी गई हैं।
                            </p>
                            {canManageContent && !isPostFormOpen && (
                              <button
                                type="button"
                                onClick={() => openAddPostForm(worker.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>पहली जानकारी व फोटो जोड़ें</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {workerPosts.map((post) => {
                              const imgs = Array.isArray(post.images) ? post.images : [];
                              return (
                                <div
                                  key={post.id}
                                  className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 space-y-2.5 shadow-2xs"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <h5 className="text-sm font-black text-slate-900">
                                          {post.title}
                                        </h5>
                                        {post.priceOrRate && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                                            <IndianRupee className="w-3 h-3" />
                                            <span>{post.priceOrRate}</span>
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] text-slate-400 block">
                                        {formatSocialPostDate(post.createdAt)}
                                      </span>
                                    </div>

                                    {canManageContent && (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => openEditPostForm(worker.id, post)}
                                          className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                          <span>एडिट</span>
                                        </button>
                                        {confirmDeletePostId === post.id ? (
                                          <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteProfilePost(worker, post.id)}
                                              className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black cursor-pointer"
                                            >
                                              हटाएं
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeletePostId(null)}
                                              className="text-[10px] font-bold text-slate-600 px-1 cursor-pointer"
                                            >
                                              रद्द
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeletePostId(post.id)}
                                            className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>हटाएं</span>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {post.description && (
                                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                                      {post.description}
                                    </p>
                                  )}

                                  {imgs.length > 0 && (
                                    <div
                                      className={`grid gap-2 pt-1 ${
                                        imgs.length === 1
                                          ? 'grid-cols-1 max-w-md'
                                          : imgs.length === 2
                                          ? 'grid-cols-2'
                                          : 'grid-cols-2 sm:grid-cols-3'
                                      }`}
                                    >
                                      {imgs.map((imgUrl, idx) => (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() =>
                                            setLightboxState({
                                              images: imgs,
                                              index: idx,
                                              caption: `${worker.name} — ${post.title}`,
                                            })
                                          }
                                          className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-95 transition cursor-pointer group"
                                        >
                                          <img
                                            src={imgUrl}
                                            alt={`${post.title} - फोटो ${idx + 1}`}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Section B: Quick Profile Photo Gallery */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                            <Images className="w-4 h-4 text-orange-600" />
                            <span>प्रोफाइल फोटो गैलरी ({workerGallery.length})</span>
                          </h4>

                          {canManageContent && (
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-[#1e3a8a] border border-slate-300 text-xs font-bold cursor-pointer transition">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingGalleryWorkerId === worker.id
                                  ? 'अपलोड हो रहा है...'
                                  : '+ गैलरी में फोटो जोड़ें'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => handleQuickGalleryUpload(e, worker)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>

                        {workerGallery.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            {canManageContent
                              ? 'अपने कार्य, उपकरण, दुकान या वाहन के अतिरिक्त फोटो सीधे यहाँ गैलरी में जोड़ सकते हैं।'
                              : 'इस प्रोफाइल की फोटो गैलरी में अभी कोई अतिरिक्त फोटो नहीं है।'}
                          </p>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                            {workerGallery.map((imgUrl, idx) => (
                              <div
                                key={idx}
                                className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white group"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`${worker.name} गैलरी ${idx + 1}`}
                                  onClick={() =>
                                    setLightboxState({
                                      images: workerGallery,
                                      index: idx,
                                      caption: `${worker.name} — फोटो गैलरी`,
                                    })
                                  }
                                  className="w-full h-full object-cover cursor-pointer hover:scale-[1.02] transition-transform"
                                  loading="lazy"
                                />
                                {canManageContent && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveGalleryPhoto(worker, imgUrl)}
                                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600/90 hover:bg-red-700 text-white shadow-xs cursor-pointer"
                                    title="गैलरी से फोटो हटाएं"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Compact Summary Preview on Grid Card + Open Profile & Add Info/Photos Actions */
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-slate-800 flex items-center gap-1.5">
                          <Images className="w-3.5 h-3.5 text-[#1e3a8a]" />
                          <span>
                            संबंधित जानकारी व फोटो ({workerPosts.length} पोस्ट · {allPreviewPhotos.length} फोटो)
                          </span>
                        </span>

                        <div className="flex items-center gap-1.5">
                          {canManageContent && (
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectWorker) onSelectWorker(worker.id);
                                openAddPostForm(worker.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer transition"
                            >
                              <Plus className="w-3 h-3" />
                              <span>जानकारी व फोटो जोड़ें</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectWorker && onSelectWorker(worker.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-[#1e3a8a] border border-blue-200 text-[11px] font-bold cursor-pointer transition"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>प्रोफाइल खोलें</span>
                          </button>
                        </div>
                      </div>

                      {workerPosts.length > 0 && (
                        <div className="text-[11px] text-slate-700 bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80 truncate">
                          <strong className="text-slate-900">{workerPosts[0].title}</strong>
                          {workerPosts[0].description ? ` — ${workerPosts[0].description}` : ''}
                        </div>
                      )}

                      {allPreviewPhotos.length > 0 && (
                        <div className="grid grid-cols-4 gap-1.5">
                          {allPreviewPhotos.slice(0, 4).map((photo, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  images: allPreviewPhotos,
                                  index: idx,
                                  caption: `${worker.name} — ${worker.category}`,
                                })
                              }
                              className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer"
                            >
                              <img
                                src={photo}
                                alt={`${worker.name} फोटो ${idx + 1}`}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                              {idx === 3 && allPreviewPhotos.length > 4 && (
                                <div className="absolute inset-0 bg-slate-900/65 text-white flex items-center justify-center text-xs font-black">
                                  +{allPreviewPhotos.length - 4}
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Star Rating & Logged-In ID Feedback Section */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((st) => (
                            <Star
                              key={st}
                              className={`w-3.5 h-3.5 ${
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
                            : 'अभी कोई फीडबैक नहीं — पहला स्टार दें'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFeedbackPanel(worker)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer transition shadow-2xs"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>
                          {isFeedbackOpen ? 'फीडबैक पैनल बंद करें' : '⭐ स्टार व फीडबैक दें'}
                        </span>
                      </button>
                    </div>

                    {isFeedbackOpen && (
                      <div className="pt-2 border-t border-amber-200/80 space-y-3">
                        {currentUser ? (
                          <form
                            onSubmit={(e) => handleReviewSubmit(e, worker)}
                            className="bg-white rounded-xl p-3 border border-amber-200 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2 bg-blue-50/80 border border-blue-200 rounded-lg px-2.5 py-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1e3a8a]">
                                <UserIcon className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                                <span>
                                  लॉगिन ID: {currentUser.fullName}{' '}
                                  {currentUser.username ? `(@${currentUser.username})` : ''}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                सत्यापित ID
                              </span>
                            </div>

                            {/* Interactive 1-5 Star Selector */}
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
                                      className={`w-4 h-4 ${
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

                            <div>
                              <textarea
                                rows={2}
                                required
                                value={commentInput}
                                onChange={(e) => setCommentInput(e.target.value)}
                                placeholder={`${worker.name} के कार्य व व्यवहार के बारे में अपना फीडबैक लिखें...`}
                                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div className="flex items-center justify-end gap-2">
                              {editingReviewId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingReviewId(null);
                                    setCommentInput('');
                                    setRatingInput(5);
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-600 cursor-pointer"
                                >
                                  रद्द करें
                                </button>
                              )}
                              <button
                                type="submit"
                                disabled={submittingReview}
                                className="px-3.5 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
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
                            पब्लिक व्यू में केवल देख सकते हैं — फीडबैक देने व पूरी वेबसाइट देखने के लिए साइन अप करें।
                          </div>
                        )}

                        {/* Existing Reviews List */}
                        {workerReviews.length > 0 && (
                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {workerReviews.map((rev) => {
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
                                      <span className="font-bold text-slate-900">
                                        {rev.userName}
                                      </span>
                                      {rev.username && (
                                        <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                          @{rev.username}
                                        </span>
                                      )}
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-black text-[10px]">
                                        <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                        {rev.rating}/5
                                      </span>
                                    </div>

                                    {canModifyReview && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenFeedbackWorkerId(worker.id);
                                            setEditingReviewId(rev.id);
                                            setRatingInput(rev.rating || 5);
                                            setCommentInput(rev.comment || '');
                                          }}
                                          className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                                          title="फीडबैक एडिट करें"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteReview(worker, rev.id)}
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
                                  <span className="text-[10px] text-slate-400 block">
                                    {new Date(rev.createdAt).toLocaleDateString('hi-IN')}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Footer: Call, WhatsApp, Direct Profile Link Share & Admin Controls */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`tel:${worker.mobile}`}
                      className="py-2.5 px-3 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition"
                    >
                      <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                      <span>कॉल करें ({worker.mobile})</span>
                    </a>

                    <a
                      href={`https://wa.me/91${cleanWa}?text=${encodeURIComponent(
                        `नमस्ते ${worker.name} जी, मैंने 'हम बड़नगर वाले' ऐप के आवश्यकता सेक्शन में आपकी (${worker.category}) प्रोफाइल देखी है। मुझे कार्य के संबंध में बात करनी है।`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp करें</span>
                    </a>
                  </div>

                  {/* Direct Profile Link Row: Unique URL + Copy Link + Share */}
                  <div className="space-y-2 pt-1.5 border-t border-slate-200/80">
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Link2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span
                          className="font-mono text-slate-600 truncate select-all"
                          title={directProfileUrl}
                        >
                          /avashyakta/{worker.id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyDirectUrlOnly(worker)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold shrink-0 flex items-center gap-1 transition cursor-pointer ${
                          isUrlCopied
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-50 hover:bg-blue-100 text-[#1e3a8a]'
                        }`}
                      >
                        {isUrlCopied ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>कॉपी हुई</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>लिंक कॉपी</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleShareWorker(worker)}
                        className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white hover:bg-blue-50 text-[#1e3a8a] border-slate-300'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>प्रोफाइल लिंक शेयर/कॉपी हुई!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 shrink-0" />
                            <span>प्रोफाइल लिंक शेयर करें</span>
                          </>
                        )}
                      </button>

                    {/* Admin Reorder (Up/Down), Edit & Delete Buttons */}
                    {isAdmin && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!selectedWorkerObj && onReorderWorkers && filteredWorkers.length > 1 && (
                          <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 rounded-xl p-1">
                            <span className="px-1.5 text-[10px] font-black text-amber-900 tabular-nums">
                              #{visibleIdx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={visibleIdx === 0}
                              onClick={() => handleMoveWorkerOrder(worker.id, 'UP')}
                              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-extrabold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              title="प्रोफाइल को ऊपर ले जाएं"
                            >
                              <ArrowUp className="w-3 h-3" />
                              <span>ऊपर</span>
                            </button>
                            <button
                              type="button"
                              disabled={visibleIdx >= filteredWorkers.length - 1}
                              onClick={() => handleMoveWorkerOrder(worker.id, 'DOWN')}
                              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-extrabold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              title="प्रोफाइल को नीचे ले जाएं"
                            >
                              <ArrowDown className="w-3 h-3" />
                              <span>नीचे</span>
                            </button>
                          </div>
                        )}
                        {onUpdateWorker && (
                          <button
                            type="button"
                            onClick={() => openEditModal(worker)}
                            className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="प्रोफाइल एडिट करें"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>एडिट</span>
                          </button>
                        )}
                        {onDeleteWorker && (
                          <>
                            {confirmDeleteId === worker.id ? (
                              <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-xl">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteWorker(worker.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="text-[11px] font-extrabold text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded-lg cursor-pointer"
                                >
                                  हाँ, हटाएं
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] font-bold text-slate-600 px-1.5 py-1 cursor-pointer"
                                >
                                  रद्द
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(worker.id)}
                                className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                title="प्रोफाइल हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>हटाएं</span>
                              </button>
                            )}
                          </>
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
        <ListSeeMoreBar
          totalCount={workerPagination.totalCount}
          visibleCount={workerPagination.visibleCount}
          remainingCount={workerPagination.remainingCount}
          hasMore={workerPagination.hasMore}
          canCollapse={workerPagination.canCollapse}
          step={workerPagination.step}
          itemLabel="प्रोफाइल"
          onShowMore={workerPagination.showMore}
          onShowAll={workerPagination.showAll}
          onShowLess={workerPagination.showLess}
        />
        </>
      )}

      {/* Admin Modal: Add / Edit Worker Profile (Ward Option Removed) */}
      {showModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-xl p-4 sm:p-6 space-y-4 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-orange-600" />
                  <span>
                    {editingId
                      ? 'कारीगर / सेवा प्रोफाइल एडिट करें'
                      : 'नई कारीगर / सेवा प्रोफाइल जोड़ें (Admin)'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  पलम्बर, इलेक्ट्रिशियन, ड्राइवर आदि की फोटो, अनुभव, पता और संपर्क जानकारी दर्ज करें
                </p>
              </div>
              <button
                type="button"
                onClick={closeWorkerModal}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              {/* Photo Upload + Preview */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block text-xs font-bold text-slate-800">
                  प्रोफाइल फोटो (गैलरी से चुनें या फोटो URL डालें)
                </label>
                <div className="flex items-center gap-3">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-300 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold shrink-0">
                      फोटो
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingPhoto ? 'अपलोड हो रहा है...' : 'फोटो अपलोड करें'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoFileChange}
                          className="hidden"
                        />
                      </label>
                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => setImageUrl('')}
                          className="px-2.5 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                        >
                          फोटो हटाएं
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="अथवा फोटो का डायरेक्ट URL यहाँ पेस्ट करें"
                      className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    कारीगर / व्यक्ति का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="उदा. रमेश कुमावत"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    कार्य / सेवा की श्रेणी (Service Category) *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600 font-semibold"
                  >
                    {allCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__CUSTOM_NEW_SERVICE__">+ नई सेवा श्रेणी जोड़ें (Add New Service)</option>
                  </select>
                </div>
              </div>

              {(category === 'अन्य सेवा (Other)' || category === '__CUSTOM_NEW_SERVICE__') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    नई / अन्य सेवा श्रेणी का नाम लिखें *
                  </label>
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="उदा. CCTV टेक्नीशियन / सोलर पैनल इंस्टॉलर"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              )}

              {/* Experience & Visiting Charge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अनुभव (Experience) *
                  </label>
                  <input
                    type="text"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="उदा. 8 वर्ष का अनुभव"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अनुमानित शुल्क / विजिट चार्ज
                  </label>
                  <input
                    type="text"
                    value={visitingCharge}
                    onChange={(e) => setVisitingCharge(e.target.value)}
                    placeholder="उदा. ₹100 विजिट चार्ज / कार्य अनुसार"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Full Address (Ward Option Removed) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पूरा पता / मोहल्ला *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="उदा. नयापुरा, मेन रोड बड़नगर"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* Mobile & WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मोबाइल नंबर (10 अंक) *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp नंबर (वैकल्पिक)
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="खाली छोड़ने पर मोबाइल नंबर उपयोग होगा"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Availability & Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    उपलब्धता समय (Availability)
                  </label>
                  <input
                    type="text"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    placeholder="उदा. सुबह 8 से रात 8 बजे तक"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मुख्य कार्य / विशेषज्ञता (कॉमा से अलग करें)
                  </label>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="उदा. नल फिटिंग, मोटर रिपेयर, पानी टंकी फिटिंग"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Full Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  कार्य एवं अनुभव का पूरा विवरण
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="कारीगर के कार्य, अनुभव, वाहन/मशीनरी या अन्य महत्वपूर्ण जानकारी यहाँ लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* Custom Admin Fields (जोड़ने और घटाने का विकल्प) */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>अतिरिक्त प्रोफाइल ऑप्शन (आवश्यकतानुसार जोड़ें / घटाएं)</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomField}
                    className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    + नया ऑप्शन जोड़ें
                  </button>
                </div>

                {customFields.map((cf, index) => (
                  <div key={cf.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cf.label}
                      onChange={(e) => handleUpdateCustomField(index, 'label', e.target.value)}
                      placeholder="शीर्षक (उदा. लाइसेंस / वाहन)"
                      className="w-2/5 p-2 text-xs rounded-lg border border-amber-300 bg-white"
                    />
                    <input
                      type="text"
                      value={cf.value}
                      onChange={(e) => handleUpdateCustomField(index, 'value', e.target.value)}
                      placeholder="जानकारी (उदा. कमर्शियल हैवी लाइसेंस)"
                      className="flex-1 p-2 text-xs rounded-lg border border-amber-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomField(index)}
                      className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 cursor-pointer"
                      title="यह ऑप्शन हटाएं"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="workerVerified"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <label htmlFor="workerVerified" className="text-xs font-bold text-slate-700">
                  सत्यापित कारीगर प्रोफाइल बैज दिखाएं (Verified Badge)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={closeWorkerModal}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'सुरक्षित हो रहा है...'
                    : editingId
                    ? 'प्रोफाइल अपडेट करें'
                    : isAdmin
                    ? 'प्रोफाइल प्रकाशित करें'
                    : 'आगे बढ़ें → व्यक्तिगत सहयोग फॉर्म'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Photo Lightbox Viewer */}
      {lightboxState && lightboxState.images.length > 0 && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxState(null)}
        >
          <div
            className="relative w-full max-w-4xl flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white text-xs font-bold px-1">
              <span className="truncate">
                {lightboxState.caption || 'प्रोफाइल फोटो'} (
                {lightboxState.index + 1} / {lightboxState.images.length})
              </span>
              <button
                type="button"
                onClick={() => setLightboxState(null)}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="बंद करें"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {lightboxState.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.images.length) % prev.images.length,
                          }
                        : null
                    )
                  }
                  className="absolute left-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 cursor-pointer"
                  aria-label="पिछला फोटो"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={lightboxState.images[lightboxState.index]}
                alt={lightboxState.caption || 'फोटो'}
                className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl bg-black/40"
              />

              {lightboxState.images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.images.length,
                          }
                        : null
                    )
                  }
                  className="absolute right-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 cursor-pointer"
                  aria-label="अगला फोटो"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
