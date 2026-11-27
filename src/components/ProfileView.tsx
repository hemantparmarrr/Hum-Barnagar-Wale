import React, { useState, useEffect } from 'react';
import { formatHindiDate, formatSocialPostDate } from '../utils/hindiDateFormatter';
import {
  User,
  Phone,
  MapPin,
  Mail,
  Droplet,
  AlertCircle,
  HeartHandshake,
  Receipt,
  LogOut,
  Edit3,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Save,
  Camera,
  Image as ImageIcon,
  Bookmark,
  Pin,
  Trash2,
  ExternalLink,
  Award,
  FileText,
  Download,
  Languages,
  Check,
  Loader2,
  X,
  Users,
  Search,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  User as UserType,
  CivicComplaint,
  DonationTransaction,
  BloodDonor,
  BloodRequest,
  BloodGroup,
  UserGender,
  SocialPost,
  AppLanguageCode,
  FriendshipState,
  BusinessListing,
  HospitalListing,
  AvashyaktaWorkerProfile,
  DevDarshanEntry,
  JobListing,
  LostFoundItem,
  CitizenOpinion,
  NewsArticle,
  VolunteerRegistration,
  SocialAssistanceRequest,
  SansthaMember,
  RentalItem,
} from '../types';
import { BADNAGAR_WARDS } from '../data/seedData';
import { DonationCertificateModal } from './DonationCertificateModal';
import {
  DonationCertificateInput,
  transactionToCertificateInput,
  downloadDonationCertificatePdf,
  downloadDonationCertificateImage,
} from '../utils/donationCertificate';
import { SUPPORTED_APP_LANGUAGES, getLanguageOption } from '../utils/appTranslator';

interface ProfileViewProps {
  currentUser: UserType;
  complaints: CivicComplaint[];
  transactions: DonationTransaction[];
  bloodDonors: BloodDonor[];
  socialPosts?: SocialPost[];
  savedPostIds?: string[];
  onToggleSavePost?: (postId: string) => void;
  onTogglePinPost?: (
    postId: string,
    options?: { durationHours?: number | null; durationLabel?: string; unpin?: boolean }
  ) => void;
  isAdmin?: boolean;
  isSuperOrMainAdmin?: boolean;
  onOpenSavedPost?: (postId: string) => void;
  onLogout: () => void;
  onUpdateProfile: (updated: Partial<UserType>) => Promise<void>;
  onTrackTicket: (ticketNumber: string) => void;
  appLanguage?: AppLanguageCode;
  onChangeAppLanguage?: (lang: AppLanguageCode) => Promise<void> | void;
  isTranslating?: boolean;
  translationError?: string | null;
  friendshipState?: FriendshipState;
  onOpenFriendsModal?: (tab?: 'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT') => void;
  businesses?: BusinessListing[];
  hospitals?: HospitalListing[];
  avashyaktaList?: AvashyaktaWorkerProfile[];
  devDarshanItems?: DevDarshanEntry[];
  jobs?: JobListing[];
  lostFoundItems?: LostFoundItem[];
  bloodRequests?: BloodRequest[];
  opinions?: CitizenOpinion[];
  news?: NewsArticle[];
  volunteers?: VolunteerRegistration[];
  assistanceRequests?: SocialAssistanceRequest[];
  sansthaMembers?: SansthaMember[];
  onNavigateActivity?: (target: {
    section: string;
    itemId?: string;
    subTab?: string;
  }) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  complaints,
  transactions,
  bloodDonors,
  socialPosts = [],
  savedPostIds = [],
  onToggleSavePost,
  onTogglePinPost,
  isAdmin = false,
  isSuperOrMainAdmin = false,
  onOpenSavedPost,
  onLogout,
  onUpdateProfile,
  onTrackTicket,
  appLanguage = 'hi',
  onChangeAppLanguage,
  isTranslating = false,
  translationError = null,
  friendshipState = { friends: [], incomingRequests: [], outgoingRequests: [] },
  onOpenFriendsModal,
  businesses = [],
  hospitals = [],
  avashyaktaList = [],
  devDarshanItems = [],
  jobs = [],
  lostFoundItems = [],
  bloodRequests = [],
  opinions = [],
  news = [],
  volunteers = [],
  assistanceRequests = [],
  sansthaMembers = [],
  onNavigateActivity,
}) => {
  const [activeTab, setActiveTab] = useState<
    'ALL_ACTIVITY' | 'MY_POSTS' | 'PINNED' | 'SAVED' | 'COMPLAINTS' | 'DONATIONS' | 'BLOOD'
  >('ALL_ACTIVITY');
  const [activityCategoryFilter, setActivityCategoryFilter] = useState<string>('ALL');
  const [rentalItems, setRentalItems] = useState<RentalItem[]>(() => {
    try {
      const saved = localStorage.getItem('barnagar_permanent_rental_items_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    let active = true;
    fetch('/api/rentals')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list = Array.isArray(data.items)
          ? data.items
          : Array.isArray(data.rentals)
            ? data.rentals
            : [];
        if (list.length > 0) setRentalItems(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [isLanguageGridExpanded, setIsLanguageGridExpanded] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<DonationTransaction | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<DonationCertificateInput | null>(null);
  const [downloadingCertKey, setDownloadingCertKey] = useState<string | null>(null);

  // Edit form state
  const [editName, setEditName] = useState(currentUser.fullName);
  const [editMobile, setEditMobile] = useState(currentUser.mobile || '');
  const [editUsername, setEditUsername] = useState(currentUser.username || '');
  const [editPassword, setEditPassword] = useState(currentUser.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [editWard, setEditWard] = useState(currentUser.wardLocality || 'बड़नगर');
  const [editEmail, setEditEmail] = useState(currentUser.email || '');
  const [editGender, setEditGender] = useState<UserGender | ''>(currentUser.gender || '');
  const [savingQuickGender, setSavingQuickGender] = useState<UserGender | null>(null);
  const [editBloodGroup, setEditBloodGroup] = useState<BloodGroup>(currentUser.bloodGroup || 'O+');
  const [editHideMobile, setEditHideMobile] = useState<boolean>(Boolean(currentUser.hideMobile));
  const [togglingHideMobile, setTogglingHideMobile] = useState<boolean>(false);
  const [editAvatarUrl, setEditAvatarUrl] = useState<string>(currentUser.avatarUrl || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setEditName(currentUser.fullName);
    setEditMobile(currentUser.mobile || '');
    setEditUsername(currentUser.username || '');
    setEditPassword(currentUser.password || '');
    setEditWard(currentUser.wardLocality || 'बड़नगर');
    setEditEmail(currentUser.email || '');
    setEditGender(currentUser.gender || '');
    setEditAvatarUrl(currentUser.avatarUrl || '');
    setEditHideMobile(Boolean(currentUser.hideMobile));
    if (currentUser.bloodGroup) setEditBloodGroup(currentUser.bloodGroup);
  }, [currentUser]);

  const compressProfilePhotoFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('फोटो पढ़ने में त्रुटि हुई।'));
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (!dataUrl) {
          reject(new Error('फोटो लोड नहीं हो सकी।'));
          return;
        }
        if (file.size <= 1.5 * 1024 * 1024 && /^data:image\/(png|jpe?g|webp|gif|avif);base64,/i.test(dataUrl)) {
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(dataUrl);
        img.onload = () => {
          try {
            const maxDim = 600;
            let width = img.naturalWidth || img.width;
            let height = img.naturalHeight || img.height;
            if (!width || !height) {
              resolve(dataUrl);
              return;
            }
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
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
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.85) || dataUrl);
          } catch {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleProfilePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setSaveMessage(null);
    try {
      const compressed = await compressProfilePhotoFile(file);
      setEditAvatarUrl(compressed);
      await onUpdateProfile({ avatarUrl: compressed });
      setSaveMessage({
        type: 'success',
        text: 'आपकी प्रोफाइल फोटो सफलतापूर्वक अपडेट कर दी गई है!',
      });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch {
      setSaveMessage({
        type: 'error',
        text: 'प्रोफाइल फोटो अपडेट करने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  // Filter items belonging to this user
  const userSavedKey = currentUser.id || currentUser.mobile || currentUser.fullName;
  const mySavedPosts = socialPosts.filter(
    (p) =>
      savedPostIds.includes(p.id) ||
      (Array.isArray(p.savedBy) &&
        (p.savedBy.includes(userSavedKey) ||
          p.savedBy.includes(currentUser.id) ||
          p.savedBy.includes(currentUser.mobile)))
  );

  const isSuperOrMainAdminViewer = Boolean(
    isSuperOrMainAdmin ||
      currentUser.role === 'SUPER_ADMIN' ||
      currentUser.role === 'MAIN_ADMIN' ||
      String(currentUser.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com' ||
      currentUser.username?.toLowerCase() === 'humbarnagarwale' ||
      currentUser.username?.toLowerCase() === 'admin_badnagar' ||
      currentUser.username?.toLowerCase() === 'hemantparmar1804' ||
      currentUser.username?.toLowerCase() === 'hemantparmarrr' ||
      currentUser.mobile === '9999900001' ||
      currentUser.mobile === '9999999999'
  );

  const pinnedPosts = socialPosts.filter((p) => {
    if (!p.isPinned) return false;
    if (p.pinnedUntil) {
      const exp = new Date(p.pinnedUntil).getTime();
      if (Number.isFinite(exp) && Date.now() > exp) return false;
    }
    if (p.visibility === 'PRIVATE' && !isSuperOrMainAdminViewer) {
      const isSelf =
        (p.authorUserId && p.authorUserId === currentUser.id) ||
        (p.authorMobile && p.authorMobile === currentUser.mobile) ||
        (p.authorUsername &&
          currentUser.username &&
          p.authorUsername.toLowerCase() === currentUser.username.toLowerCase());
      if (!isSelf) {
        const isFriend = (friendshipState?.friends || []).some(
          (f) =>
            (p.authorUserId && f.userId === p.authorUserId) ||
            (p.authorMobile && f.mobile && f.mobile === p.authorMobile) ||
            (p.authorUsername &&
              f.username &&
              f.username.toLowerCase() === p.authorUsername.toLowerCase())
        );
        if (!isFriend) return false;
      }
    }
    return true;
  });

  const normalizePhone10 = (v?: string) => String(v || '').replace(/\D/g, '').slice(-10);
  const myPhone10 = normalizePhone10(currentUser.mobile);
  const myUsernameLower = String(currentUser.username || '').trim().toLowerCase();
  const myNameLower = String(currentUser.fullName || '').trim().toLowerCase();

  const matchesCurrentUser = (opts: {
    userId?: string;
    mobile?: string;
    username?: string;
    name?: string;
    allowNameMatch?: boolean;
  }): boolean => {
    if (opts.userId && currentUser.id && opts.userId === currentUser.id) return true;
    const targetPhone = normalizePhone10(opts.mobile);
    if (myPhone10.length === 10 && targetPhone.length === 10 && targetPhone === myPhone10) {
      return true;
    }
    if (
      myUsernameLower &&
      opts.username &&
      String(opts.username).trim().toLowerCase() === myUsernameLower
    ) {
      return true;
    }
    if (
      opts.allowNameMatch &&
      myNameLower &&
      opts.name &&
      String(opts.name).trim().toLowerCase() === myNameLower
    ) {
      return true;
    }
    return false;
  };

  const myOwnPosts = socialPosts.filter((p) =>
    matchesCurrentUser({
      userId: p.authorUserId,
      mobile: p.authorMobile,
      username: p.authorUsername,
      name: p.authorName,
      allowNameMatch: !p.authorUserId && !p.authorMobile && !p.authorUsername,
    })
  );

  const myComplaints = complaints.filter((c) =>
    matchesCurrentUser({
      mobile: c.userMobile,
      name: c.userName,
      allowNameMatch: true,
    })
  );

  const myTransactions = transactions.filter((t) =>
    matchesCurrentUser({
      mobile: t.donorMobile,
      name: t.donorName,
      allowNameMatch: true,
    })
  );

  const myDonorRecord = bloodDonors.find((d) =>
    matchesCurrentUser({ mobile: d.mobile })
  );

  const myBloodRequests = bloodRequests.filter((r) =>
    matchesCurrentUser({
      mobile: r.contactNumber,
      name: r.requesterName,
      allowNameMatch: false,
    })
  );

  const myDevDarshan = devDarshanItems.filter((d) =>
    matchesCurrentUser({
      userId: d.uploadedByUserId,
      mobile: d.uploadedByMobile,
      username: d.uploadedByUsername,
      name: d.uploadedByName,
      allowNameMatch: !d.uploadedByUserId && !d.uploadedByMobile && !d.uploadedByUsername,
    })
  );

  const myBusinesses = businesses.filter((b) =>
    matchesCurrentUser({
      userId: b.ownerUserId,
      mobile: b.ownerMobile || b.contactNumber,
      username: b.ownerUsername,
    })
  );

  const myHospitals = hospitals.filter((h) =>
    matchesCurrentUser({
      userId: h.submittedByUserId || h.promoterUserId,
      mobile: h.submittedByMobile || h.promoterMobile || h.phoneNumber,
      username: h.submittedByUsername || h.promoterUsername,
    })
  );

  const myAvashyakta = avashyaktaList.filter((w) =>
    matchesCurrentUser({
      userId: w.ownerUserId || w.submittedByUserId,
      mobile: w.ownerMobile || w.submittedByMobile || w.mobile,
      username: w.ownerUsername || w.submittedByUsername,
    })
  );

  const myRentals = rentalItems.filter((r) =>
    matchesCurrentUser({
      userId: r.submittedByUserId || r.addedByUserId,
      mobile: r.submittedByMobile || r.addedByMobile || r.contactNumber,
      username: r.submittedByUsername || r.addedByUsername,
    })
  );

  const myJobs = jobs.filter((j) =>
    matchesCurrentUser({
      userId: j.authorUserId,
      mobile: j.authorMobile || j.contactNumber,
      username: j.authorUsername,
    })
  );

  const myLostFound = lostFoundItems.filter((lf) =>
    matchesCurrentUser({
      userId: lf.authorUserId,
      mobile: lf.authorMobile || lf.contactNumber,
      username: lf.authorUsername,
    })
  );

  const myAssistance = assistanceRequests.filter((a) =>
    matchesCurrentUser({
      userId: a.authorUserId,
      mobile: a.authorMobile || a.contactNumber,
      username: a.authorUsername,
    })
  );

  const myOpinions = opinions.filter((o) =>
    matchesCurrentUser({
      userId: o.authorUserId,
      mobile: o.mobile,
      username: o.authorUsername,
    })
  );

  const myVolunteers = volunteers.filter((v) =>
    matchesCurrentUser({
      userId: v.authorUserId,
      mobile: v.authorMobile || v.mobile,
      username: v.authorUsername,
    })
  );

  const myNews = news.filter((n) =>
    matchesCurrentUser({
      name: n.authorName,
      allowNameMatch: true,
    })
  );

  const myMemberships = sansthaMembers.filter((m) =>
    matchesCurrentUser({
      userId: m.userId,
      mobile: m.mobile,
      username: m.username,
    })
  );

  type UnifiedActivityItem = {
    id: string;
    categoryKey: string;
    badgeLabel: string;
    badgeClass: string;
    title: string;
    subtitle: string;
    statusLabel?: string;
    imageUrl?: string;
    createdAt: string;
    onOpen: () => void;
  };

  const approvalStatusLabel = (status?: string) => {
    if (status === 'PENDING_APPROVAL') return 'एडमिन स्वीकृति लंबित';
    if (status === 'PENDING_PAYMENT') return 'सहयोग प्रक्रिया लंबित';
    if (status === 'REJECTED') return 'अस्वीकृत';
    if (status === 'APPROVED') return 'स्वीकृत व लाइव';
    return undefined;
  };

  const formatFullActivityPreview = (raw?: string, maxChars = 260) => {
    const text = String(raw || '').trim();
    if (!text) return 'फोटो / वीडियो पोस्ट';
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const joined = lines.slice(0, 4).join('\n');
    if (joined.length <= maxChars) return joined;
    const sliced = joined.slice(0, maxChars);
    const lastBreak = Math.max(sliced.lastIndexOf('\n'), sliced.lastIndexOf(' '));
    return `${(lastBreak > maxChars * 0.6 ? sliced.slice(0, lastBreak) : sliced).trim()}…`;
  };

  const allUserActivities: UnifiedActivityItem[] = [
    ...myOwnPosts.map((p) => ({
      id: `post:${p.id}`,
      categoryKey: 'POSTS',
      badgeLabel: '📝 सामाजिक पोस्ट',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      title: formatFullActivityPreview(p.content, 260),
      subtitle: `${p.wardLocality || 'बड़नगर'} • ${p.likes || 0} लाइक • ${(p.comments || []).length} कमेंट`,
      imageUrl: p.mediaType !== 'VIDEO' ? p.mediaUrls?.[0] || p.mediaUrl : undefined,
      createdAt: p.createdAt || '',
      onOpen: () => {
        if (onOpenSavedPost) onOpenSavedPost(p.id);
        else onNavigateActivity?.({ section: 'home', itemId: p.id });
      },
    })),
    ...myDevDarshan.map((d) => ({
      id: `darshan:${d.id}`,
      categoryKey: 'DEV_DARSHAN',
      badgeLabel: '🛕 मंदिर देव दर्शन',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
      title: d.templeName,
      subtitle: `${d.templeAddress}${d.caption ? ` — ${d.caption.slice(0, 80)}` : ''}`,
      statusLabel: d.darshanDateLabel,
      imageUrl: d.photoUrls?.[0] || d.photoUrl,
      createdAt: d.createdAt || d.darshanDateIso || '',
      onOpen: () =>
        onNavigateActivity?.({ section: 'news', itemId: d.id, subTab: 'DEV_DARSHAN' }),
    })),
    ...myBusinesses.map((b) => ({
      id: `biz:${b.id}`,
      categoryKey: 'DIRECTORY',
      badgeLabel: '🏪 व्यापार व बाजार',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      title: b.businessName,
      subtitle: `${b.category} • ${b.address}`,
      statusLabel: approvalStatusLabel(b.approvalStatus) || (b.isVerified ? 'सत्यापित प्रतिष्ठान' : undefined),
      imageUrl: b.imageUrl || b.images?.[0],
      createdAt: b.createdAt || b.updatedAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'directory', itemId: b.id }),
    })),
    ...myHospitals.map((h) => ({
      id: `hosp:${h.id}`,
      categoryKey: 'HOSPITALS',
      badgeLabel: '🏥 अस्पताल व क्लिनिक',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      title: h.name,
      subtitle: `${h.hospitalType} • ${h.address}`,
      statusLabel: approvalStatusLabel(h.approvalStatus),
      imageUrl: h.photoUrl,
      createdAt: h.createdAt || h.updatedAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'hospitals', itemId: h.id }),
    })),
    ...myAvashyakta.map((w) => ({
      id: `avk:${w.id}`,
      categoryKey: 'AVASHYAKTA',
      badgeLabel: '🔧 आवश्यकता सेवा',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
      title: `${w.name} (${w.category})`,
      subtitle: `${w.address}${w.experience ? ` • अनुभव: ${w.experience}` : ''}`,
      statusLabel: approvalStatusLabel(w.approvalStatus),
      imageUrl: w.imageUrl,
      createdAt: w.createdAt || w.updatedAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'avashyakta', itemId: w.id }),
    })),
    ...myRentals.map((r) => ({
      id: `rent:${r.id}`,
      categoryKey: 'RENTALS',
      badgeLabel: '🏠 किराए पर उपलब्ध',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      title: r.title,
      subtitle: `${r.rentPrice} ${r.rentUnit || ''} • ${r.locationOrWard}`,
      statusLabel: approvalStatusLabel(r.approvalStatus) || (r.isAvailable ? 'उपलब्ध' : 'बुक हो गया'),
      imageUrl: r.images?.[0] || r.imageUrl,
      createdAt: r.createdAt || r.updatedAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'rentals', itemId: r.id }),
    })),
    ...myJobs.map((j) => ({
      id: `job:${j.id}`,
      categoryKey: 'JOBS',
      badgeLabel: j.entryType === 'JOB_SEEKER' ? '💼 कार्य चाहिए (स्वरोजगार)' : '💼 कार्य जोड़ा (स्वरोजगार)',
      badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-200',
      title: j.title,
      subtitle: `${j.businessOrEmployer} • ${j.location} • ${j.salaryRange || 'परस्पर सहमति'}`,
      imageUrl: j.imageUrl,
      createdAt: j.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'jobs', itemId: j.id }),
    })),
    ...myComplaints.map((c) => ({
      id: `comp:${c.id}`,
      categoryKey: 'COMPLAINTS',
      badgeLabel: '🚨 जनसमस्या',
      badgeClass: 'bg-red-100 text-red-800 border-red-200',
      title: `${c.ticketNumber}: ${c.title}`,
      subtitle: `${c.category} • ${c.wardLocality}`,
      statusLabel: c.status,
      imageUrl: c.mediaUrls?.[0],
      createdAt: c.createdAt || '',
      onOpen: () => onTrackTicket(c.ticketNumber),
    })),
    ...myLostFound.map((lf) => ({
      id: `lf:${lf.id}`,
      categoryKey: 'LOST_FOUND',
      badgeLabel: lf.type === 'FOUND' ? '🔎 पाया गया (खोया-पाया)' : '🔎 खोया हुआ (खोया-पाया)',
      badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-200',
      title: lf.title,
      subtitle: `${lf.category} • ${lf.locality}`,
      statusLabel: lf.status === 'RESOLVED' ? 'मिल गया' : 'सक्रिय',
      imageUrl: lf.imageUrl,
      createdAt: lf.createdAt || lf.date || '',
      onOpen: () => onNavigateActivity?.({ section: 'lost-found', itemId: lf.id }),
    })),
    ...myBloodRequests.map((br) => ({
      id: `br:${br.id}`,
      categoryKey: 'BLOOD',
      badgeLabel: `🩸 रक्त आवश्यकता (${br.bloodGroup})`,
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      title: `मरीज: ${br.patientName} (${br.unitsRequired} यूनिट)`,
      subtitle: `${br.hospitalName}, ${br.hospitalLocality}`,
      statusLabel: br.status === 'FULFILLED' ? 'पूर्ण' : br.urgencyLevel,
      createdAt: br.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'blood' }),
    })),
    ...(myDonorRecord
      ? [
          {
            id: `donor:${myDonorRecord.id}`,
            categoryKey: 'BLOOD',
            badgeLabel: `🩸 रक्तदाता पंजीकरण (${myDonorRecord.bloodGroup})`,
            badgeClass: 'bg-red-100 text-red-800 border-red-200',
            title: `${myDonorRecord.fullName} — रक्तदाता प्रोफाइल`,
            subtitle: `${myDonorRecord.wardLocality} • रक्तदान संख्या: ${myDonorRecord.donationCount || 0}`,
            statusLabel: myDonorRecord.isAvailable ? 'उपलब्ध' : 'विराम पर',
            createdAt: myDonorRecord.lastDonatedDate || '',
            onOpen: () => onNavigateActivity?.({ section: 'blood' }),
          },
        ]
      : []),
    ...myOpinions.map((o) => ({
      id: `op:${o.id}`,
      categoryKey: 'OPINIONS',
      badgeLabel: '💬 जनता की राय',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      title: o.topic,
      subtitle: o.opinion.slice(0, 120),
      createdAt: o.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'polls', subTab: 'OPINIONS' }),
    })),
    ...myAssistance.map((a) => ({
      id: `ast:${a.id}`,
      categoryKey: 'ASSISTANCE',
      badgeLabel: '🤝 सहायता अनुरोध',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
      title: `${a.assistanceType} — ${a.requesterName}`,
      subtitle: `${a.wardLocality} • ${a.description.slice(0, 90)}`,
      statusLabel: a.status,
      imageUrl: a.imageUrl,
      createdAt: a.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'more', subTab: 'assistance' }),
    })),
    ...myVolunteers.map((v) => ({
      id: `vol:${v.id}`,
      categoryKey: 'ASSISTANCE',
      badgeLabel: '🙋 स्वयंसेवक पंजीकरण',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      title: `${v.fullName} — स्वयंसेवक`,
      subtitle: `${v.wardLocality} • ${(v.preferredSeva || []).join(', ')}`,
      createdAt: v.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'more', subTab: 'volunteers' }),
    })),
    ...myNews.map((n) => ({
      id: `news:${n.id}`,
      categoryKey: 'NEWS',
      badgeLabel: `📰 ${n.category}`,
      badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
      title: n.title,
      subtitle: (n.content || '').slice(0, 100),
      imageUrl: n.imageUrl,
      createdAt: n.publishedAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'news', itemId: n.id }),
    })),
    ...myMemberships.map((m) => ({
      id: `mem:${m.id}`,
      categoryKey: 'DONATIONS',
      badgeLabel: '🏅 संस्था सदस्यता',
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      title: `${m.fullName} (${m.membershipNumber})`,
      subtitle: `${m.shopName ? `${m.shopName} • ` : ''}${m.wardLocality}${m.amountPaid ? ` • ₹${m.amountPaid}` : ''}`,
      createdAt: m.createdAt || '',
      onOpen: () => onNavigateActivity?.({ section: 'membership' }),
    })),
    ...myTransactions.map((t) => ({
      id: `tx:${t.id}`,
      categoryKey: 'DONATIONS',
      badgeLabel: '💚 जनसहयोग रसीद',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      title: `₹${t.amount.toLocaleString('en-IN')} — ${t.campaignTitle}`,
      subtitle: `रसीद क्र.: ${t.receiptNumber}`,
      statusLabel: t.status === 'SUCCESS' ? 'सफल' : t.status,
      createdAt: t.createdAt || '',
      onOpen: () => setSelectedReceipt(t),
    })),
  ].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
  });

  const activityCategoryDefs = [
    { key: 'ALL', label: 'सभी' },
    { key: 'POSTS', label: 'पोस्ट' },
    { key: 'DEV_DARSHAN', label: 'देव दर्शन' },
    { key: 'DIRECTORY', label: 'व्यापार/बाजार' },
    { key: 'HOSPITALS', label: 'अस्पताल' },
    { key: 'AVASHYAKTA', label: 'आवश्यकता' },
    { key: 'RENTALS', label: 'किराए पर' },
    { key: 'JOBS', label: 'स्वरोजगार' },
    { key: 'COMPLAINTS', label: 'जनसमस्या' },
    { key: 'BLOOD', label: 'रक्तदान' },
    { key: 'LOST_FOUND', label: 'खोया-पाया' },
    { key: 'OPINIONS', label: 'जनता की राय' },
    { key: 'ASSISTANCE', label: 'सहायता/सेवा' },
    { key: 'NEWS', label: 'समाचार' },
    { key: 'DONATIONS', label: 'सहयोग/सदस्यता' },
  ];

  const filteredActivities =
    activityCategoryFilter === 'ALL'
      ? allUserActivities
      : allUserActivities.filter((a) => a.categoryKey === activityCategoryFilter);

  const totalDonated = myTransactions.reduce((acc, t) => acc + t.amount, 0);

  useEffect(() => {
    if (!showEditProfileModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        setShowEditProfileModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showEditProfileModal, saving]);

  const handleQuickToggleHideMobile = async () => {
    if (togglingHideMobile) return;
    const nextHidden = !Boolean(currentUser.hideMobile);
    setTogglingHideMobile(true);
    setSaveMessage(null);
    try {
      await onUpdateProfile({ hideMobile: nextHidden });
      setEditHideMobile(nextHidden);
      setSaveMessage({
        type: 'success',
        text: nextHidden
          ? 'आपका मोबाइल नंबर अब अन्य लोगों से हाइड कर दिया गया है (मोबाइल से सर्च करने पर आपकी प्रोफाइल फिर भी दिखाई देगी)।'
          : 'आपका मोबाइल नंबर अब आपकी प्रोफाइल व खोज परिणाम में दिखाई देगा।',
      });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (err: any) {
      setSaveMessage({
        type: 'error',
        text: err?.message || 'मोबाइल नंबर गोपनीयता बदलने में त्रुटि हुई।',
      });
    } finally {
      setTogglingHideMobile(false);
    }
  };

  const handleQuickSetGender = async (selectedGender: UserGender) => {
    if (savingQuickGender) return;
    setSavingQuickGender(selectedGender);
    setSaveMessage(null);
    try {
      await onUpdateProfile({
        gender: selectedGender,
        ...(selectedGender === 'FEMALE' ? { bloodGroup: undefined } : {}),
      });
      setEditGender(selectedGender);
      setSaveMessage({
        type: 'success',
        text:
          selectedGender === 'FEMALE'
            ? 'लिंग "महिला (Female)" सफलतापूर्वक सहेजा गया। आपकी निजता हेतु रक्त विवरण सार्वजनिक सूची से सुरक्षित रखा गया है।'
            : selectedGender === 'OTHER'
            ? 'लिंग "अन्य (Other)" सफलतापूर्वक सहेजा गया!'
            : 'लिंग "पुरुष (Male)" सफलतापूर्वक सहेजा गया!',
      });
      setTimeout(() => {
        setSaveMessage(null);
      }, 5000);
    } catch (err: any) {
      setSaveMessage({
        type: 'error',
        text: err?.message || 'लिंग अपडेट करने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setSavingQuickGender(null);
    }
  };

  const openEditProfileModal = () => {
    setEditName(currentUser.fullName || '');
    setEditMobile(currentUser.mobile || '');
    setEditUsername(currentUser.username || '');
    setEditPassword(currentUser.password || '');
    setEditWard(currentUser.wardLocality || 'बड़नगर');
    setEditEmail(currentUser.email || '');
    setEditGender(currentUser.gender || '');
    setEditBloodGroup((currentUser.bloodGroup as BloodGroup) || 'O+');
    setEditHideMobile(Boolean(currentUser.hideMobile));
    setEditAvatarUrl(currentUser.avatarUrl || '');
    setSaveMessage(null);
    setShowEditProfileModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMobile = editMobile.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(cleanedMobile)) {
      setSaveMessage({
        type: 'error',
        text: 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
      });
      return;
    }
    const cleanedUsername = editUsername.trim().replace(/^@+/, '').toLowerCase();
    if (cleanedUsername && !/^[a-zA-Z0-9_]{3,25}$/.test(cleanedUsername)) {
      setSaveMessage({
        type: 'error',
        text: 'यूजर ID (@username) में केवल 3 से 25 अंग्रेजी अक्षर (a-z), अंक (0-9) या अंडरस्कोर (_) होने चाहिए।',
      });
      return;
    }
    if (editPassword.trim() && editPassword.trim().length < 4) {
      setSaveMessage({
        type: 'error',
        text: 'पासवर्ड कम से कम 4 अक्षरों या अंकों का होना अनिवार्य है।',
      });
      return;
    }
    if (!editGender) {
      setSaveMessage({
        type: 'error',
        text: 'कृपया लिंग (पुरुष / महिला / अन्य) का चयन करें।',
      });
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      await onUpdateProfile({
        fullName: editName.trim(),
        mobile: cleanedMobile,
        username: cleanedUsername || currentUser.username,
        password: editPassword.trim() || undefined,
        wardLocality: editWard.trim() || 'बड़नगर',
        email: editEmail,
        gender: editGender,
        hideMobile: editHideMobile,
        bloodGroup: editGender === 'FEMALE' ? undefined : editBloodGroup,
        avatarUrl: editAvatarUrl || undefined,
      });
      setShowEditProfileModal(false);
      setSaveMessage({
        type: 'success',
        text: 'आपकी प्रोफाइल जानकारी सफलतापूर्वक अपडेट हो गई है!',
      });
      setTimeout(() => {
        setSaveMessage(null);
      }, 6000);
    } catch (err: any) {
      setSaveMessage({
        type: 'error',
        text: err?.message || 'प्रोफाइल सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-[10px] font-bold">निवारित</span>;
      case 'IN_PROGRESS':
        return <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-[10px] font-bold">कार्य जारी</span>;
      case 'FORWARDED_TO_AUTHORITY':
        return <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-[10px] font-bold">शाखा को प्रेषित</span>;
      case 'UNDER_REVIEW':
        return <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">समीक्षा में</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">दर्ज (Submitted)</span>;
    }
  };

  return (
    <div className="space-y-6">
      {saveMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shadow-2xs ${
            saveMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {saveMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{saveMessage.text}</span>
        </div>
      )}
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 md:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="relative shrink-0">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-600 shadow-sm"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#1e3a8a] to-blue-600 text-white flex items-center justify-center font-black text-2xl shadow-sm">
                  {currentUser.fullName.charAt(0) || 'न'}
                </div>
              )}
              <label
                title="गैलरी या कैमरे से प्रोफाइल फोटो बदलें"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white border-2 border-white flex items-center justify-center shadow-sm cursor-pointer transition"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePhotoSelect}
                  className="hidden"
                />
              </label>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg md:text-xl font-black text-slate-900">{currentUser.fullName}</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  सत्यापित नागरिक
                </span>
                {currentUser.gender === 'MALE' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                    👨 पुरुष (Male)
                  </span>
                )}
                {currentUser.gender === 'FEMALE' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 text-pink-800 border border-pink-200">
                    👩 महिला (Female)
                  </span>
                )}
                {currentUser.gender === 'OTHER' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                    🧑 अन्य (Other)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  @{currentUser.username || currentUser.id}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">(व्यक्तिगत यूजर पहचान)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-0.5">
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {currentUser.mobile}
                </span>
                <button
                  type="button"
                  disabled={togglingHideMobile}
                  onClick={handleQuickToggleHideMobile}
                  title="तय करें कि आपका मोबाइल नंबर अन्य नागरिकों को दिखे या हाइड रहे"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer disabled:opacity-60 ${
                    currentUser.hideMobile
                      ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {currentUser.hideMobile ? (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>नंबर हाइड है • दिखाएं</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>नंबर दिख रहा है • हाइड करें</span>
                    </>
                  )}
                </button>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {currentUser.wardLocality.split('(')[0]}
                </span>
              </div>
              {/* Camera & Gallery Profile Photo Update Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow-2xs transition">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'अपडेट हो रहा...' : 'कैमरा से फोटो लें'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    disabled={uploadingPhoto}
                    onChange={handleProfilePhotoSelect}
                    className="hidden"
                  />
                </label>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold transition">
                  <ImageIcon className="w-3.5 h-3.5 text-indigo-700" />
                  <span>{uploadingPhoto ? 'अपडेट हो रहा...' : 'फोटो गैलरी से चुनें'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    onChange={handleProfilePhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {onOpenFriendsModal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenFriendsModal('SEARCH')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-indigo-900 transition cursor-pointer shadow-2xs"
                >
                  <Search className="w-3.5 h-3.5 text-indigo-700" />
                  <span>मोबाइल से खोजें</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenFriendsModal(
                      friendshipState.incomingRequests.length > 0 ? 'REQUESTS' : 'FRIENDS'
                    )
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-xs font-bold text-white transition cursor-pointer shadow-xs"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>मित्र ({friendshipState.friends.length})</span>
                  {friendshipState.incomingRequests.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black">
                      +{friendshipState.incomingRequests.length}
                    </span>
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={openEditProfileModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold text-[#1e3a8a] transition cursor-pointer shadow-2xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>प्रोफाइल सुधारें</span>
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>लॉगआउट</span>
            </button>
          </div>
        </div>

        {/* Inline 1-tap Male / Female / Other selector for accounts where gender is not yet set */}
        {!currentUser.gender && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-pink-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-black text-slate-900">
                लिंग (Male / Female / Other) अभी चयनित नहीं है
              </div>
              <p className="text-[11px] text-slate-600">
                कृपया अपनी प्रोफाइल के लिए पुरुष (Male), महिला (Female) या अन्य (Other) चुनें — आप इसे &ldquo;प्रोफाइल सुधारें&rdquo; में भी कभी भी बदल सकते हैं।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={savingQuickGender !== null}
                onClick={() => handleQuickSetGender('MALE')}
                className="px-3 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {savingQuickGender === 'MALE' ? 'सहेजा जा रहा...' : '👨 पुरुष (Male)'}
              </button>
              <button
                type="button"
                disabled={savingQuickGender !== null}
                onClick={() => handleQuickSetGender('FEMALE')}
                className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {savingQuickGender === 'FEMALE' ? 'सहेजा जा रहा...' : '👩 महिला (Female)'}
              </button>
              <button
                type="button"
                disabled={savingQuickGender !== null}
                onClick={() => handleQuickSetGender('OTHER')}
                className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {savingQuickGender === 'OTHER' ? 'सहेजा जा रहा...' : '🧑 अन्य (Other)'}
              </button>
            </div>
          </div>
        )}

        {/* 6 Metric Pills (All Activities, My Posts, Pinned, Saved, Complaints, Donations, Blood) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
          <div
            onClick={() => setActiveTab('ALL_ACTIVITY')}
            className="bg-indigo-50/80 hover:bg-indigo-100/80 p-3 rounded-2xl border border-indigo-200 text-center cursor-pointer transition"
          >
            <span className="text-[11px] text-indigo-900 font-bold block">✨ सभी गतिविधियाँ</span>
            <span className="text-lg font-black text-indigo-700 tabular-nums">{allUserActivities.length}</span>
          </div>

          <div
            onClick={() => setActiveTab('MY_POSTS')}
            className="bg-orange-50/80 hover:bg-orange-100/80 p-3 rounded-2xl border border-orange-200 text-center cursor-pointer transition"
          >
            <span className="text-[11px] text-orange-900 font-bold block">📝 मेरी पोस्ट</span>
            <span className="text-lg font-black text-orange-700 tabular-nums">{myOwnPosts.length}</span>
          </div>

          <div
            onClick={() => setActiveTab('PINNED')}
            className="bg-blue-50/70 hover:bg-blue-100/70 p-3 rounded-2xl border border-blue-200 text-center cursor-pointer transition"
          >
            <span className="text-[11px] text-blue-900 font-bold block">📌 पिन की गई पोस्ट</span>
            <span className="text-lg font-black text-blue-700 tabular-nums">{pinnedPosts.length}</span>
          </div>

          <div
            onClick={() => setActiveTab('SAVED')}
            className="bg-amber-50/70 hover:bg-amber-100/70 p-3 rounded-2xl border border-amber-200 text-center cursor-pointer transition"
          >
            <span className="text-[11px] text-amber-800 font-bold block">🔖 सेव पोस्ट</span>
            <span className="text-lg font-black text-amber-700 tabular-nums">{mySavedPosts.length}</span>
          </div>

          <div
            onClick={() => setActiveTab('COMPLAINTS')}
            className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center cursor-pointer"
          >
            <span className="text-[11px] text-slate-500 block">दर्ज जनसमस्याएं</span>
            <span className="text-lg font-black text-[#1e3a8a] tabular-nums">{myComplaints.length}</span>
          </div>

          <div
            onClick={() => setActiveTab('DONATIONS')}
            className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center cursor-pointer"
          >
            <span className="text-[11px] text-slate-500 block">कुल जनसहयोग</span>
            <span className="text-lg font-black text-emerald-700 tabular-nums">₹{totalDonated.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* App Language Selector Card (ऐप की भाषा चुनें) */}
      {onChangeAppLanguage && (
        <div className="bg-white rounded-3xl border border-indigo-200/80 p-4 md:p-5 shadow-2xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Languages className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-black text-slate-900">ऐप की भाषा बदलें</h2>
                  <span
                    data-no-translate="true"
                    className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    {isTranslating && <Loader2 className="w-3 h-3 animate-spin" />}
                    {getLanguageOption(appLanguage).nativeName}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  यहाँ चुनी गई भाषा में पूरी ऐप के साथ-साथ किसी भी भाषा में डाली गई पोस्ट और जानकारी अपने आप बदल जाएगी।
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsLanguageGridExpanded((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold transition cursor-pointer shrink-0"
            >
              {isLanguageGridExpanded ? 'कम भाषाएँ दिखाएँ' : 'सभी 11 भाषाएँ देखें'}
            </button>
          </div>

          {translationError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{translationError}</span>
            </div>
          )}

          <div
            data-no-translate="true"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2"
          >
            {(isLanguageGridExpanded
              ? SUPPORTED_APP_LANGUAGES
              : SUPPORTED_APP_LANGUAGES.slice(0, 6)
            ).map((lang) => {
              const isSelected = appLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    void onChangeAppLanguage(lang.code);
                    setSaveMessage({
                      type: 'success',
                      text: `ऐप की भाषा बदलकर ${lang.nativeName} (${lang.englishName}) कर दी गई है। अब पूरी ऐप और सभी पोस्ट इसी भाषा में दिखेंगी।`,
                    });
                    setTimeout(() => {
                      setSaveMessage(null);
                    }, 5000);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                      : 'bg-slate-50 hover:bg-indigo-50/70 text-slate-800 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">{lang.nativeName}</div>
                    <div
                      className={`text-[10px] font-semibold truncate ${
                        isSelected ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {lang.englishName}
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Profile Section Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('ALL_ACTIVITY')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'ALL_ACTIVITY'
              ? 'bg-[#1e3a8a] text-white shadow-xs'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          <span>✨ मेरी सभी गतिविधियाँ ({allUserActivities.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('MY_POSTS')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'MY_POSTS'
              ? 'bg-white text-orange-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📝 मेरी पोस्ट ({myOwnPosts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('PINNED')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'PINNED' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
          <span>पिन पोस्ट ({pinnedPosts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('SAVED')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'SAVED' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5 fill-current" />
          <span>सेव पोस्ट ({mySavedPosts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('COMPLAINTS')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'COMPLAINTS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          जनसमस्याएं ({myComplaints.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('DONATIONS')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'DONATIONS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          जनसहयोग ({myTransactions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('BLOOD')}
          className={`py-2 px-3 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'BLOOD' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          रक्तदाता प्रोफाइल
        </button>
      </div>

      {/* TAB: ALL USER ACTIVITIES ACROSS ALL PORTAL SECTIONS */}
      {activeTab === 'ALL_ACTIVITY' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-black text-slate-900">
                पोर्टल के सभी सेक्शन में आपकी पोस्ट और गतिविधियाँ ({allUserActivities.length})
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                पोस्ट, देव दर्शन, व्यापार, अस्पताल, किराया, स्वरोजगार, आवश्यकता, शिकायत व अन्य
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {activityCategoryDefs.map((cat) => {
                const count =
                  cat.key === 'ALL'
                    ? allUserActivities.length
                    : allUserActivities.filter((a) => a.categoryKey === cat.key).length;
                if (cat.key !== 'ALL' && count === 0) return null;
                const active = activityCategoryFilter === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActivityCategoryFilter(cat.key)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                      active
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {cat.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <div className="text-sm font-black text-slate-800">
                अभी तक इस श्रेणी में कोई गतिविधि दर्ज नहीं है
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                जब भी आप किसी भी सेक्शन में पोस्ट, देव दर्शन, दुकान, अस्पताल, किराया, स्वरोजगार, आवश्यकता, जनसमस्या, रक्तदान, खोया-पाया या राय जोड़ेंगे, वह अपने आप यहाँ आपकी प्रोफाइल में दिखाई देगी।
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredActivities.map((act) => (
                <div
                  key={act.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 p-3.5 shadow-2xs transition flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {act.imageUrl && (
                      <img
                        src={act.imageUrl}
                        alt={act.title}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-black ${act.badgeClass}`}
                        >
                          {act.badgeLabel}
                        </span>
                        {act.statusLabel && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                            {act.statusLabel}
                          </span>
                        )}
                        {act.createdAt && (
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {formatHindiDate(act.createdAt)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 whitespace-pre-line break-words leading-snug">
                        {act.title}
                      </h3>
                      {act.subtitle && (
                        <p className="text-[11px] text-slate-600 break-words leading-snug">{act.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={act.onOpen}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-[#1e3a8a] text-[#1e3a8a] hover:text-white border border-blue-200 text-[11px] font-black transition inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>देखें</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY OWN POSTS (मेरी पोस्ट) */}
      {activeTab === 'MY_POSTS' && (
        <div className="space-y-3">
          {myOwnPosts.map((post) => {
            const images: string[] =
              post.mediaType !== 'VIDEO'
                ? Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
                  ? post.mediaUrls
                  : post.mediaUrl
                    ? [post.mediaUrl]
                    : []
                : [];
            return (
              <div
                key={post.id}
                className="bg-white rounded-2xl border border-orange-200 p-4 shadow-2xs space-y-2.5 hover:border-orange-400 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-black text-slate-900">{post.authorName}</span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold">
                        मेरी पोस्ट
                      </span>
                      {post.visibility === 'PRIVATE' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          प्राइवेट
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {post.wardLocality} • {formatSocialPostDate(post.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSavedPost) onOpenSavedPost(post.id);
                      else onNavigateActivity?.({ section: 'home', itemId: post.id });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-600 text-orange-800 hover:text-white border border-orange-200 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition shrink-0"
                  >
                    <span>पोस्ट खोलें</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                {post.content && (
                  <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line break-words leading-relaxed">
                    {post.content}
                  </p>
                )}
                {images.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {images.slice(0, 4).map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt={`post-${i}`}
                        className="h-24 w-28 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ))}
                  </div>
                )}
                <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-3 pt-1 border-t border-slate-100">
                  <span>👍 {post.likes || 0} लाइक</span>
                  <span>💬 {(post.comments || []).length} कमेंट</span>
                </div>
              </div>
            );
          })}
          {myOwnPosts.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <div className="text-sm font-black text-slate-800">आपने अभी कोई पोस्ट नहीं डाली है</div>
              <p className="text-xs text-slate-500">
                होम या बड़नगर उपयोगी सेक्शन में कोई भी पोस्ट डालने पर वह तुरंत यहाँ दिखाई देगी।
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB: PINNED POSTS (पिन की गई पोस्ट) */}
      {activeTab === 'PINNED' && (
        <div className="space-y-3">
          {pinnedPosts.map((post) => {
            const images: string[] =
              post.mediaType !== 'VIDEO'
                ? Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
                  ? post.mediaUrls
                  : post.mediaUrl
                  ? [post.mediaUrl]
                  : []
                : [];
            const canUnpin =
              isAdmin ||
              post.authorMobile === currentUser.mobile ||
              post.authorUserId === currentUser.id ||
              (post.authorUsername &&
                currentUser.username &&
                post.authorUsername.toLowerCase() === currentUser.username.toLowerCase());
            return (
              <div
                key={post.id}
                className="bg-white rounded-2xl border border-blue-200 p-4 shadow-2xs space-y-3 hover:border-blue-400 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {post.authorAvatar ? (
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-black text-sm flex items-center justify-center shrink-0">
                        {(post.authorName || 'ब').charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-xs font-black text-slate-900">{post.authorName}</h3>
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center gap-1">
                          <Pin className="w-2.5 h-2.5" />
                          <span>पिन की गई पोस्ट {post.pinnedDurationLabel ? `(${post.pinnedDurationLabel})` : ''}</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {post.wardLocality} • {formatSocialPostDate(post.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onOpenSavedPost && (
                      <button
                        type="button"
                        onClick={() => onOpenSavedPost(post.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>पोस्ट खोलें</span>
                      </button>
                    )}
                    {onTogglePinPost && canUnpin && (
                      <button
                        type="button"
                        onClick={() => onTogglePinPost(post.id, { unpin: true })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
                        title="पिन से हटाएं"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>पिन हटाएं</span>
                      </button>
                    )}
                  </div>
                </div>

                {post.content && (
                  <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    {post.content}
                  </p>
                )}

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {images.slice(0, 3).map((imgUrl: string, idx: number) => (
                      <img
                        key={idx}
                        src={imgUrl}
                        alt={post.authorName}
                        className="w-full h-36 object-cover rounded-xl border border-slate-200"
                      />
                    ))}
                  </div>
                )}

                {post.mediaType === 'VIDEO' && post.mediaUrl && (
                  <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                    <video
                      src={post.mediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-60 object-contain"
                    />
                  </div>
                )}
              </div>
            );
          })}

          {pinnedPosts.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Pin className="w-10 h-10 text-blue-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                अभी कोई पोस्ट पिन नहीं की गई है।
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                होम फीड में किसी भी पोस्ट के 3-डॉट (•••) मेनू में जाकर पिन की गई पोस्ट यहाँ दिखाई देगी।
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 0: SAVED POSTS (सेव पोस्ट) */}
      {activeTab === 'SAVED' && (
        <div className="space-y-3">
          {mySavedPosts.map((post) => {
            const images: string[] =
              post.mediaType !== 'VIDEO'
                ? Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
                  ? post.mediaUrls
                  : post.mediaUrl
                  ? [post.mediaUrl]
                  : []
                : [];
            return (
              <div
                key={post.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 hover:border-amber-300 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {post.authorAvatar ? (
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-black text-sm flex items-center justify-center shrink-0">
                        {(post.authorName || 'ब').charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-xs font-black text-slate-900">{post.authorName}</h3>
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1">
                          <Bookmark className="w-2.5 h-2.5 fill-current" />
                          <span>सहेजी गई पोस्ट</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {post.wardLocality} • {formatSocialPostDate(post.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onOpenSavedPost && (
                      <button
                        type="button"
                        onClick={() => onOpenSavedPost(post.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>पोस्ट खोलें</span>
                      </button>
                    )}
                    {onToggleSavePost && (
                      <button
                        type="button"
                        onClick={() => onToggleSavePost(post.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
                        title="सहेजी गई सूची से हटाएं"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>हटाएं</span>
                      </button>
                    )}
                  </div>
                </div>

                {post.content && (
                  <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    {post.content}
                  </p>
                )}

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {images.slice(0, 3).map((imgUrl: string, idx: number) => (
                      <img
                        key={idx}
                        src={imgUrl}
                        alt={post.authorName}
                        className="w-full h-36 object-cover rounded-xl border border-slate-200"
                      />
                    ))}
                  </div>
                )}

                {post.mediaType === 'VIDEO' && post.mediaUrl && (
                  <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                    <video
                      src={post.mediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-60 object-contain"
                    />
                  </div>
                )}
              </div>
            );
          })}

          {mySavedPosts.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Bookmark className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                आपने अभी तक कोई पोस्ट सेव (बुकमार्क) नहीं की है।
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                होम फीड में किसी भी पोस्ट के ऊपर दाईं ओर 3-डॉट (•••) मेनू या बुकमार्क बटन पर क्लिक करके अपनी पसंदीदा पोस्ट यहाँ सुरक्षित रखें।
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: MY COMPLAINTS */}
      {activeTab === 'COMPLAINTS' && (
        <div className="space-y-3">
          {myComplaints.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded">
                      {c.ticketNumber}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs font-semibold text-slate-600">{c.category}</span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 pt-1">{c.title}</h3>
                </div>
                {getStatusBadge(c.status)}
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {c.description}
              </p>

              {/* Latest update note */}
              {c.updates.length > 0 && (
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                  <span className="font-bold text-slate-800">ताजा अपडेट:</span>
                  <p>{c.updates[c.updates.length - 1].note}</p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  दर्ज दिनांक: {new Date(c.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                <button
                  onClick={() => onTrackTicket(c.ticketNumber)}
                  className="font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <span>विस्तृत स्थिति ट्रैक करें</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {myComplaints.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
              <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">आपके द्वारा अभी कोई शिकायत दर्ज नहीं की गई है।</p>
              <p className="text-[11px] text-slate-400">
                जब भी आप जनसमस्या समाधान पोर्टल पर समस्या दर्ज करेंगे, वह यहाँ सुरक्षित रहेगी।
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY DONATIONS & DIGITAL RECEIPTS */}
      {activeTab === 'DONATIONS' && (
        <div className="space-y-3">
          {myTransactions.map((tx) => {
            const isSuccessful = tx.status === 'SUCCESS' || !tx.status;
            const certInput = transactionToCertificateInput(tx);
            return (
              <div
                key={tx.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span className="font-mono text-xs font-bold text-slate-800">{tx.receiptNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isSuccessful
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isSuccessful ? 'सफल (Verified)' : tx.status}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">{tx.campaignTitle}</h3>
                  <p className="text-[11px] text-slate-400">
                    दिनांक:{' '}
                    {new Date(tx.createdAt).toLocaleDateString('hi-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="flex flex-col items-stretch sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-2 sm:pt-0">
                  <span className="text-base font-black text-emerald-700 tabular-nums">
                    ₹{tx.amount.toLocaleString('en-IN')}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isSuccessful && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedCertificate(certInput)}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-[11px] font-black shadow-xs flex items-center gap-1 cursor-pointer transition"
                          title="दान प्रमाण-पत्र प्रीव्यू एवं डाउनलोड करें"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>प्रमाण-पत्र</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingCertKey === `${tx.id}-pdf`}
                          onClick={async () => {
                            setDownloadingCertKey(`${tx.id}-pdf`);
                            try {
                              await downloadDonationCertificatePdf(certInput);
                            } finally {
                              setDownloadingCertKey(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 cursor-pointer transition disabled:opacity-60"
                          title="PDF प्रमाण-पत्र डाउनलोड करें"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{downloadingCertKey === `${tx.id}-pdf` ? '...' : 'PDF'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingCertKey === `${tx.id}-png`}
                          onClick={async () => {
                            setDownloadingCertKey(`${tx.id}-png`);
                            try {
                              await downloadDonationCertificateImage(certInput);
                            } finally {
                              setDownloadingCertKey(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 cursor-pointer transition disabled:opacity-60"
                          title="PNG इमेज प्रमाण-पत्र डाउनलोड करें"
                        >
                          <Download className="w-3 h-3" />
                          <span>{downloadingCertKey === `${tx.id}-png` ? '...' : 'PNG'}</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(tx)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold shadow-xs cursor-pointer transition"
                    >
                      डिजिटल पावती
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {myTransactions.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
              <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">आपके द्वारा अभी कोई जनसहयोग नहीं किया गया है।</p>
              <p className="text-[11px] text-slate-400">
                ऑनलाइन जनसहयोग द्वारा दिया गया प्रत्येक योगदान यहाँ आधिकारिक रसीद के साथ सुरक्षित रहेगा।
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BLOOD & VOLUNTEERING PROFILE */}
      {activeTab === 'BLOOD' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">रक्तदाता स्थिति एवं स्वास्थ्य विवरण</h2>
              <p className="text-xs text-slate-500">आपातकाल में बड़नगरवासियों के जीवनरक्षक बनें</p>
            </div>
            <Droplet className="w-6 h-6 text-red-600 fill-current" />
          </div>

          {currentUser.gender === 'FEMALE' ? (
            <div className="bg-pink-50 border border-pink-200 rounded-2xl p-4 text-center space-y-1.5">
              <p className="text-xs font-black text-pink-900">
                महिला सदस्य निजता सुरक्षा सक्रिय है
              </p>
              <p className="text-xs text-pink-800 max-w-md mx-auto leading-relaxed">
                महिला सदस्यों की निजता व सुरक्षा हेतु आपकी रक्त संबंधी जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाती है।
              </p>
            </div>
          ) : myDonorRecord ? (
            <div className="space-y-3">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <span className="text-xs text-red-900 font-bold block">आप बड़नगर के पंजीकृत रक्तदाता हैं</span>
                  <span className="text-xs text-red-700">रक्त समूह: {myDonorRecord.bloodGroup}</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center">
                  {myDonorRecord.bloodGroup}
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p>• कुल रक्तदान: <strong>{myDonorRecord.donationCount} बार</strong></p>
                <p>• संपर्क प्रकटीकरण: <strong>{myDonorRecord.consentPublicContact ? 'सार्वजनिक संपर्क मान्य' : 'गोपनीय'}</strong></p>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-2">
              <Droplet className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">आप अभी रक्तदाता के रूप में पंजीकृत नहीं हैं।</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                रक्तदान महादान है। यदि आप स्वस्थ हैं, तो रक्तदान विभाग में अपना नाम जोड़ें।
              </p>
            </div>
          )}
        </div>
      )}

      {/* EDIT PROFILE POPUP MODAL */}
      {showEditProfileModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowEditProfileModal(false);
            }
          }}
        >
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Sticky Popup Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-[#1e3a8a] to-blue-700 text-white px-5 py-3.5 flex items-center justify-between gap-3 rounded-t-3xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Edit3 className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black truncate">
                    नागरिक प्रोफाइल सुधारें
                  </h2>
                  <p className="text-[11px] text-blue-100 truncate">
                    नाम, फोटो, मोबाइल नंबर, यूजर ID, लिंग और पता अपडेट करें
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowEditProfileModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
              {saveMessage && saveMessage.type === 'error' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{saveMessage.text}</span>
                </div>
              )}

              {/* Profile Photo Update Section inside Popup */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {editAvatarUrl ? (
                    <img
                      src={editAvatarUrl}
                      alt={editName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-600 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-[#1e3a8a] text-white flex items-center justify-center font-black text-xl shrink-0">
                      {editName.charAt(0) || 'न'}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900">प्रोफाइल फोटो अपडेट करें</div>
                    <p className="text-[11px] text-slate-500">
                      कैमरा खोलें या फोटो गैलरी से अपनी फोटो चुनें
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'अपलोड...' : 'कैमरा खोलें'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      disabled={uploadingPhoto}
                      onChange={handleProfilePhotoSelect}
                      className="hidden"
                    />
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold transition">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>फोटो गैलरी</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={handleProfilePhotoSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पूरा नाम (Full Name) *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    नाम बदलने पर आपकी सभी पोस्ट व कमेंट में नाम स्वतः अपडेट हो जाएगा।
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर (Mobile Number) *</label>
                  <div className="relative flex items-center">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 absolute left-3" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={editMobile}
                      onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10 अंकों का मोबाइल नंबर"
                      className="w-full text-xs pl-8 pr-2.5 py-2.5 rounded-xl border border-slate-300 font-mono focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    नया 10 अंकों का मोबाइल नंबर लॉगिन व प्रोफाइल में तुरंत अपडेट होगा।
                  </p>
                </div>
              </div>

              {/* Mobile Number Visibility Toggle (Hide / Show) */}
              <div
                className={`p-3.5 rounded-2xl border transition flex items-start justify-between gap-3 ${
                  editHideMobile
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                    {editHideMobile ? (
                      <EyeOff className="w-4 h-4 text-amber-700 shrink-0" />
                    ) : (
                      <Eye className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span>
                      प्रोफाइल में मोबाइल नंबर {editHideMobile ? 'हाइड (छुपा हुआ)' : 'दिखाएं (पब्लिक)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {editHideMobile
                      ? 'आपका मोबाइल नंबर अन्य नागरिकों को नहीं दिखेगा, लेकिन मोबाइल नंबर से प्रोफाइल सर्च करने पर आपकी प्रोफाइल दिखाई देगी।'
                      : 'अन्य नागरिक आपकी प्रोफाइल व खोज परिणाम में आपका मोबाइल नंबर देख पाएंगे। हाइड करने के लिए बटन चालू करें।'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={editHideMobile}
                  onClick={() => setEditHideMobile((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-0.5 ${
                    editHideMobile ? 'bg-amber-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      editHideMobile ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">यूजर ID (@username) *</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-black text-blue-600 font-mono">@</span>
                    <input
                      type="text"
                      required
                      value={editUsername.replace(/^@+/, '')}
                      onChange={(e) => setEditUsername(e.target.value.replace(/^@+/, '').toLowerCase())}
                      placeholder="humbarnagarwale"
                      className="w-full text-xs pl-7 pr-2.5 py-2.5 rounded-xl border border-slate-300 font-mono focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    अंग्रेजी अक्षर, अंक व अंडरस्कोर (3-25 वर्ण)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">लॉगिन पासवर्ड (Password)</label>
                  <div className="relative flex items-center">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="नया पासवर्ड (कम से कम 4 अक्षर/अंक)"
                      className="w-full text-xs p-2.5 pr-16 rounded-xl border border-slate-300 font-mono focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer"
                    >
                      {showPassword ? 'छुपाएं' : 'दिखाएं'}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    पासवर्ड बदलने पर सर्वर में तुरंत अपडेट होगा
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पता / क्षेत्र (Address / Locality) *</label>
                <input
                  type="text"
                  required
                  value={editWard}
                  onChange={(e) => setEditWard(e.target.value)}
                  placeholder="उदा. गांधी चौक, स्टेशन रोड, बड़नगर"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                />
              </div>

              {/* Gender Selection (Male / Female / Other) inside Edit Profile */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  लिंग चुनें (Male / Female / Other) *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditGender('MALE')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-1 ${
                      editGender === 'MALE'
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                    }`}
                  >
                    <span>👨 पुरुष (Male)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditGender('FEMALE')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-1 ${
                      editGender === 'FEMALE'
                        ? 'bg-pink-600 text-white border-pink-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-pink-50'
                    }`}
                  >
                    <span>👩 महिला (Female)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditGender('OTHER')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-1 ${
                      editGender === 'OTHER'
                        ? 'bg-purple-600 text-white border-purple-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-purple-50'
                    }`}
                  >
                    <span>🧑 अन्य (Other)</span>
                  </button>
                </div>
                {editGender === 'FEMALE' && (
                  <p className="mt-1.5 text-[11px] font-semibold text-pink-800 bg-pink-50 border border-pink-200 rounded-xl px-3 py-2 leading-relaxed">
                    महिला सदस्यों की निजता व सुरक्षा हेतु रक्त की जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाती है।
                  </p>
                )}
              </div>

              <div className={`grid gap-2.5 ${editGender === 'FEMALE' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {editGender !== 'FEMALE' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">रक्त समूह</label>
                    <select
                      value={editBloodGroup}
                      onChange={(e) => setEditBloodGroup(e.target.value as BloodGroup)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ईमेल</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2.5 sticky bottom-0 bg-white border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowEditProfileModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="flex-[1.6] py-2.5 bg-[#1e3a8a] hover:bg-blue-900 disabled:opacity-60 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'सहेजा जा रहा है...' : 'परिवर्तन सहेजें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-slate-900 border border-slate-100">
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-200">
              <span className="text-[10px] uppercase tracking-wider font-bold text-orange-600 block">
                बड़नगर सेवा न्यास • जनसहयोग डिजिटल पावती
              </span>
              <h3 className="text-sm font-black text-slate-900">Hum Barnagar Wale</h3>
              <p className="text-[11px] text-slate-500 font-mono">रसीद संख्या: {selectedReceipt.receiptNumber}</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">सहयोगी नागरिक:</span>
                <span className="font-bold text-slate-800">{selectedReceipt.donorName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">अभियान:</span>
                <span className="font-bold text-slate-800 truncate max-w-[180px]">{selectedReceipt.campaignTitle}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">भुगतान माध्यम:</span>
                <span className="font-mono text-slate-700">UPI / RAZORPAY</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">दिनांक:</span>
                <span className="text-slate-700">
                  {new Date(selectedReceipt.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <div className="flex justify-between py-2 bg-emerald-50 px-3 rounded-xl border border-emerald-200 text-emerald-900 font-bold">
                <span>सहयोग राशि:</span>
                <span className="font-black text-sm">₹{selectedReceipt.amount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-400 leading-tight">
              * यह कंप्यूटर जनरेटेड वैध रसीद है। आपका यह सहयोग शत-प्रतिशत पारदर्शिता के साथ बड़नगर के जरूरतमंदों तक पहुँच रहा है।
            </div>

            {(selectedReceipt.status === 'SUCCESS' || !selectedReceipt.status) && (
              <button
                type="button"
                onClick={() => {
                  const cert = transactionToCertificateInput(selectedReceipt);
                  setSelectedReceipt(null);
                  setSelectedCertificate(cert);
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition"
              >
                <Award className="w-4 h-4" />
                <span>सम्मान प्रमाण-पत्र डाउनलोड करें (PDF / PNG)</span>
              </button>
            )}

            <button
              onClick={() => setSelectedReceipt(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              बंद करें
            </button>
          </div>
        </div>
      )}

      {/* Downloadable Donation Certificate Preview & Export Modal */}
      <DonationCertificateModal
        certificate={selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
      />
    </div>
  );
};
