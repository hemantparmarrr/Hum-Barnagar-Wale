import React, { useState, useEffect } from 'react';
import { ListSeeMoreBar } from './ListSeeMoreBar';
import { AdminPlayStoreReleasePanel } from './AdminPlayStoreReleasePanel';
import { AdminBloodCallAuditCard } from './AdminBloodCallAuditCard';
import { AdminUnifiedApprovalDesk } from './AdminUnifiedApprovalDesk';
import {
  ShieldCheck,
  AlertCircle,
  Droplet,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  FileText,
  Filter,
  History,
  Lock,
  ArrowRight,
  Send,
  Building,
  FileSpreadsheet,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Download,
  Sparkles,
  Wheat,
  UtensilsCrossed,
  Trash2,
  Plus,
  MapPin,
  Clock,
  Phone,
  Tag,
  ImagePlus,
  Images,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  SlidersHorizontal,
  RotateCcw,
  Newspaper,
  FolderOpen,
  Upload,
  Loader2,
  Ban,
  Search,
  X,
  Smartphone,
  Monitor,
  Tablet,
  Menu,
  MessageCircle,
  Star,
  Store,
  Eye,
  EyeOff,
  Globe,
} from 'lucide-react';
import {
  BloodDonor,
  UserPostPrivacyMode,
  BusinessListing,
  CivicComplaint,
  BloodRequest,
  DonationCampaign,
  DonationTransaction,
  AuditLog,
  AppRole,
  GrievanceStatus,
  FamousTemple,
  FamousFoodShop,
  BarnagarGaurav,
  MandiBhavItem,
  JobListing,
  VolunteerRegistration,
  DeletedItemBackup,
  ImportantContact,
  User,
  UserPromotion,
  SectionPermission,
  SansthaMember,
  FooterSocialConfig,
  BarnagarNewspaperSection,
  BarnagarNewspaperEdition,
  AdBannersConfig,
  UserModerationConfig,
  AppInstallSummary,
  HomeSearchBarConfig,
  RightMenuBlockId,
  RightMenuDrawerConfig,
  HospitalListing,
  AvashyaktaWorkerProfile,
} from '../types';
import { BarnagarGauravView } from './BarnagarGauravView';
import { downloadMembersExcelCsv, formatDobDisplay } from './MembershipView';
import { AdminSocialLinksEditor, DEFAULT_FOOTER_SOCIAL_CONFIG } from './SocialFollowFooter';
import { ALL_FAVORITABLE_SECTIONS, DEFAULT_RIGHT_MENU_CONFIG } from '../utils/rightMenuConfig';
import { DEFAULT_HOME_SEARCH_BAR_CONFIG } from './HomeGlobalSearchBar';
import { AdminAdBannersManager, DEFAULT_AD_BANNERS_CONFIG } from './AdBannerZones';
import { NewspapersView } from './NewspapersView';
import { downloadAppInstallsExcelCsv } from '../utils/appInstallTracker';
import { downloadAdminCsv } from '../utils/adminExport';
import { sanitizeImageSrc } from '../utils/security';
import {
  isFirebaseSuperAdminSignedIn,
  loadAllAdminSettingsFromFirestore,
  saveAdminSettingToFirestore,
} from '../firebase';

interface AdminPortalViewProps {
  bloodDonors?: BloodDonor[];
  complaints: CivicComplaint[];
  bloodRequests: BloodRequest[];
  campaigns: DonationCampaign[];
  transactions?: DonationTransaction[];
  auditLogs: AuditLog[];
  onUpdateComplaintStatus: (
    complaintId: string,
    status: GrievanceStatus,
    note: string,
    departmentRef?: string,
    mediaUrls?: string[]
  ) => Promise<void>;
  onDeleteComplaint?: (complaintId: string) => Promise<void>;
  onDeleteComplaintUpdate?: (complaintId: string, updateId: string) => Promise<void>;
  onExitAdmin: () => void;
  onNavigateCulture?: () => void;
  temples?: FamousTemple[];
  foodShops?: FamousFoodShop[];
  gauravList?: BarnagarGaurav[];
  onAddTemple?: (data: Omit<FamousTemple, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteTemple?: (id: string) => Promise<void>;
  onAddFoodShop?: (data: Omit<FamousFoodShop, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteFoodShop?: (id: string) => Promise<void>;
  onAddGaurav?: (data: Omit<BarnagarGaurav, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateGaurav?: (id: string, data: Partial<BarnagarGaurav>) => Promise<void>;
  onDeleteGaurav?: (id: string) => Promise<void>;
  mandiBhav?: MandiBhavItem[];
  mandiNotice?: string;
  onUpdateMandiNotice?: (notice: string) => Promise<void>;
  onUpdateMandiRate?: (rateData: Partial<MandiBhavItem>) => Promise<void>;
  onAutoRefreshMandi?: () => Promise<void>;
  lastMandiSync?: string;
  homeSectionOrder?: string[];
  serviceCardsOrder?: string[];
  headerNavOrder?: string[];
  disabledSections?: string[];
  hiddenHeaderNavIds?: string[];
  onToggleHeaderNavHidden?: (sectionId: string) => void;
  searchBarConfig?: HomeSearchBarConfig;
  rightMenuConfig?: RightMenuDrawerConfig;
  initialAdminTab?: 'OVERVIEW' | 'SECTIONS' | 'PLAYSTORE_RELEASE';
  onUpdateLayoutOrder?: (payload: {
    homeSectionOrder?: string[];
    serviceCardsOrder?: string[];
    headerNavOrder?: string[];
    disabledSections?: string[];
    searchBarConfig?: HomeSearchBarConfig;
    rightMenuConfig?: RightMenuDrawerConfig;
    reset?: boolean;
  }) => Promise<void>;
  jobs?: JobListing[];
  volunteers?: VolunteerRegistration[];
  onDeleteJob?: (id: string) => Promise<void> | void;
  onDeleteVolunteer?: (id: string) => Promise<void> | void;
  contacts?: ImportantContact[];
  onAddContact?: (data: Omit<ImportantContact, 'id' | 'lastVerifiedAt'>) => Promise<void>;
  onDeleteContact?: (id: string) => Promise<void>;
  onRestoreItem?: (id: string) => Promise<{ success: boolean; message: string }>;
  currentUser?: User | null;
  isSuperAdmin?: boolean;
  onUserPromoted?: (updatedUser: User, allUsers: User[]) => void;
  onUserModerationUpdated?: (moderation: UserModerationConfig) => void;
  onUserPostPrivacyUpdated?: (payload: { mode: UserPostPrivacyMode; user?: any; posts?: any[] }) => void;
  sansthaMembers?: SansthaMember[];
  onDeleteMember?: (id: string) => Promise<void> | void;
  footerSocialConfig?: FooterSocialConfig;
  onUpdateFooterSocialConfig?: (newConfig: FooterSocialConfig) => Promise<void> | void;
  adBannersConfig?: AdBannersConfig;
  onUpdateAdBannersConfig?: (newConfig: AdBannersConfig) => Promise<void> | void;
  newspapers?: BarnagarNewspaperSection[];
  onAddNewspaperSection?: (data: {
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
  onUpdateNewspaperSection?: (
    id: string,
    data: Partial<BarnagarNewspaperSection>
  ) => Promise<void>;
  onDeleteNewspaperSection?: (id: string) => Promise<void>;
  onReorderNewspaperSections?: (orderedIds: string[]) => Promise<void>;
  onAddNewspaperEdition?: (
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
  onUpdateNewspaperEdition?: (
    newspaperId: string,
    editionId: string,
    edition: Partial<BarnagarNewspaperEdition>
  ) => Promise<void>;
  onDeleteNewspaperEdition?: (newspaperId: string, editionId: string) => Promise<void>;
  onCreateSocialPost?: (postData: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
    mediaUrl?: string;
    mediaUrls?: string[];
  }) => Promise<any>;
  businesses?: BusinessListing[];
  onApproveBusiness?: (id: string) => Promise<void>;
  onRejectBusiness?: (id: string) => Promise<void>;
  hospitals?: HospitalListing[];
  avashyaktaList?: AvashyaktaWorkerProfile[];
  onApproveHospital?: (id: string) => Promise<void>;
  onRejectHospital?: (id: string) => Promise<void>;
  onApproveAvashyakta?: (id: string) => Promise<void>;
  onRejectAvashyakta?: (id: string) => Promise<void>;
  onApproveRental?: (id: string) => Promise<void>;
  onRejectRental?: (id: string) => Promise<void>;
}

export const PROMOTABLE_SECTIONS: {
  id: string;
  label: string;
  desc: string;
  badge: string;
}[] = [
  { id: 'home', label: '🏠 होम पेज व सोशल संवाद', desc: 'नागरिक पोस्ट, स्टोरी व मुख्य पृष्ठ प्रबंधन', badge: 'मुख्य पृष्ठ' },
  { id: 'about-sanstha', label: '🏛️ संस्था के बारे में जानकारी', desc: 'बड़नगर वाले सामाजिक संस्था का परिचय एवं सोशल मीडिया विवरण एडिट करना', badge: 'संस्था परिचय' },
  { id: 'membership', label: '🪪 संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग)', desc: 'व्यक्तिगत सहयोग व व्यावसायिक सहयोग नियम लिखना एवं सदस्य प्रबंधन', badge: 'संस्था सदस्यता' },
  { id: 'newspapers', label: '🗞️ बड़नगर अखबार (लंबी लाइन सेक्शन)', desc: 'बड़नगर के अखबारों की लंबी लाइनें बढ़ाना, घटाना, नाम बदलना व कटिंग जोड़ना', badge: 'बड़नगर अखबार' },
  { id: 'blood', label: '🩸 रक्तदान एवं आपातकालीन सेवा', desc: 'रक्तदाता सूची व आपातकालीन रक्त अनुरोध सत्यापन', badge: 'रक्तदान' },
  { id: 'complaints', label: '📢 जनसमस्या निवारण पोर्टल', desc: 'शिकायतों की स्थिति बदलना, आधिकारिक नोट व निराकरण', badge: 'जनसमस्या' },
  { id: 'sahyog', label: '🤝 जनसहयोग (Donation) अभियान', desc: 'दान अभियान, रसीद व UTR सत्यापन', badge: 'जनसहयोग' },
  { id: 'famous', label: '✨ बड़नगर प्रसिद्ध (मंदिर, खान-पान एवं गौरव)', desc: 'बड़नगर प्रसिद्ध सेक्शन के अंतर्गत मंदिर, खान-पान व बड़नगर के गौरव का प्रबंधन', badge: 'बड़नगर प्रसिद्ध' },
  { id: 'gaurav', label: '🏆 बड़नगर के गौरव (अंदरूनी सेक्शन)', desc: 'बड़नगर के गौरव में व्यक्ति जोड़ना, घटाना, फोटो व पूरी जानकारी एडिट करना', badge: 'बड़नगर के गौरव' },
  { id: 'temples', label: '🏛️ बड़नगर प्रसिद्ध मंदिर (अंदरूनी सेक्शन)', desc: 'मंदिरों के फोटो, इतिहास व आरती समय जोड़ना/एडिट करना', badge: 'मंदिर/संस्कृति' },
  { id: 'food', label: '🍽️ प्रसिद्ध खान-पान व फूड (अंदरूनी सेक्शन)', desc: 'प्रसिद्ध व्यंजन व दुकानों की जानकारी जोड़ना/एडिट करना', badge: 'खान-पान' },
  { id: 'avashyakta', label: '🔧 आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर प्रोफाइल)', desc: 'कारीगर प्रोफाइल (फोटो, नाम, अनुभव, पता) जोड़ना, घटाना व एडिट करना', badge: 'आवश्यकता सेवाएं' },
  { id: 'directory', label: '🏪 स्थानीय बाजार व व्यापार निर्देशिका', desc: 'दुकानें, व्यापार व सेवाएं जोड़ना, सुधारना व हटाना', badge: 'बाजार निर्देशिका' },
  { id: 'contacts', label: '📞 अस्पताल व आपातकालीन संपर्क', desc: 'महत्वपूर्ण दूरभाष व अधिकारी नंबर जोड़ना व अपडेट करना', badge: 'आपातकालीन संपर्क' },
  { id: 'news', label: '📰 बड़नगर अपडेट (देव दर्शन, मंडी भाव व सूचनाएं)', desc: 'बड़नगर देव दर्शन, दैनिक कृषि मंडी भाव व स्थानीय अपडेट प्रबंधन', badge: 'बड़नगर अपडेट' },
  { id: 'polls', label: '🗳️ जनता की राय व विचार मंच', desc: 'जनमत पोल व नागरिकों की राय का प्रबंधन', badge: 'जनता की राय' },
  { id: 'assistance', label: '🙏 जरूरतमंदों की सहायता', desc: 'सहायता अनुरोधों की समीक्षा व समन्वय', badge: 'सहायता' },
  { id: 'jobs', label: '💼 स्व-रोजगार एवं कार्य (Jobs)', desc: 'रोजगार सूचनाएं जोड़ना व अनुचित पोस्ट हटाना', badge: 'स्व-रोजगार' },
  { id: 'volunteers', label: '🎖️ समाज सेवी सूची (Volunteers)', desc: 'समाज सेवियों का पंजीकरण व सूची प्रबंधन', badge: 'समाज सेवी' },
  { id: 'lost-found', label: '🔍 खोया-पाया केंद्र', desc: 'गुमशुदा व मिली वस्तुओं की सूचना प्रबंधन', badge: 'खोया-पाया' },
];

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  bloodDonors = [],
  complaints,
  bloodRequests,
  campaigns,
  transactions = [],
  auditLogs,
  onUpdateComplaintStatus,
  onDeleteComplaint,
  onDeleteComplaintUpdate,
  onExitAdmin,
  onNavigateCulture,
  temples = [],
  foodShops = [],
  gauravList = [],
  onAddTemple,
  onDeleteTemple,
  onAddFoodShop,
  onDeleteFoodShop,
  onAddGaurav,
  onUpdateGaurav,
  onDeleteGaurav,
  mandiBhav = [],
  mandiNotice = '',
  onUpdateMandiNotice,
  onUpdateMandiRate,
  onAutoRefreshMandi,
  lastMandiSync,
  homeSectionOrder = ['hero', 'stories', 'posts_banner', 'social_feed', 'services_grid'],
  serviceCardsOrder = [
    'membership',
    'newspapers',
    'famous',
    'blood',
    'complaints',
    'sahyog',
    'directory',
    'contacts',
    'news',
    'assistance',
    'jobs',
    'polls',
    'volunteers',
    'lost-found',
  ],
  headerNavOrder = [
    'home',
    'membership',
    'newspapers',
    'famous',
    'complaints',
    'blood',
    'sahyog',
    'directory',
    'news',
    'contacts',
    'polls',
    'more',
  ],
  disabledSections = [],
  hiddenHeaderNavIds = [],
  onToggleHeaderNavHidden,
  searchBarConfig = DEFAULT_HOME_SEARCH_BAR_CONFIG,
  rightMenuConfig = DEFAULT_RIGHT_MENU_CONFIG,
  initialAdminTab,
  onUpdateLayoutOrder,
  jobs = [],
  volunteers = [],
  onDeleteJob,
  onDeleteVolunteer,
  contacts = [],
  onAddContact,
  onDeleteContact,
  onRestoreItem,
  currentUser,
  isSuperAdmin = true,
  onUserPromoted,
  onUserModerationUpdated,
  onUserPostPrivacyUpdated,
  sansthaMembers = [],
  onDeleteMember,
  footerSocialConfig = DEFAULT_FOOTER_SOCIAL_CONFIG,
  onUpdateFooterSocialConfig,
  adBannersConfig = DEFAULT_AD_BANNERS_CONFIG,
  onUpdateAdBannersConfig,
  newspapers = [],
  onAddNewspaperSection,
  onUpdateNewspaperSection,
  onDeleteNewspaperSection,
  onReorderNewspaperSections,
  onAddNewspaperEdition,
  onUpdateNewspaperEdition,
  onDeleteNewspaperEdition,
  onCreateSocialPost,
  businesses = [],
  onApproveBusiness,
  onRejectBusiness,
  hospitals = [],
  avashyaktaList = [],
  onApproveHospital,
  onRejectHospital,
  onApproveAvashyakta,
  onRejectAvashyakta,
  onApproveRental,
  onRejectRental,
}) => {
  const [currentRole, setCurrentRole] = useState<AppRole>('SUPER_ADMIN');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'PLAYSTORE_RELEASE' | 'APP_INSTALLS' | 'AD_BANNERS' | 'NEWSPAPERS' | 'MEMBERSHIP_EXCEL' | 'USER_PROMOTE' | 'SECTIONS' | 'FOOTER_SOCIAL' | 'RECYCLE_BIN' | 'GRIEVANCES' | 'BLOOD' | 'FINANCE' | 'GAURAV' | 'TEMPLES' | 'FOOD' | 'MANDI' | 'VOLUNTEERS' | 'JOBS' | 'GOOGLESHEET' | 'AUDIT'>(
    initialAdminTab || 'OVERVIEW'
  );

  React.useEffect(() => {
    if (initialAdminTab) {
      setActiveTab(initialAdminTab);
    }
  }, [initialAdminTab]);
  const [appInstallSummary, setAppInstallSummary] = useState<AppInstallSummary>(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('bn_admin_app_installs') || 'null');
      if (cached && typeof cached === 'object' && Array.isArray(cached.devices)) {
        return cached as AppInstallSummary;
      }
    } catch {}
    return {
      totalMobileInstalls: 0,
      totalInstalls: 0,
      androidCount: 0,
      iosCount: 0,
      tabletCount: 0,
      desktopCount: 0,
      installedToday: 0,
      activeLast24h: 0,
      activeLast7d: 0,
      devices: [],
    };
  });
  const [loadingAppInstalls, setLoadingAppInstalls] = useState(false);
  const [installDeviceFilter, setInstallDeviceFilter] = useState<'ALL' | 'MOBILE' | 'ANDROID' | 'IOS' | 'DESKTOP'>('ALL');
  const [installSearchQuery, setInstallSearchQuery] = useState('');
  const [deletingInstallId, setDeletingInstallId] = useState<string | null>(null);

  // Admin Newspaper Management Dashboard (AI Cutting Upload -> Automatic Date Folder Save)
  const [adminSelectedNewspaperId, setAdminSelectedNewspaperId] = useState<string>(
    newspapers[0]?.id || ''
  );
  const formatHindiDateForAdmin = (dateStr: string): string => {
    const months = [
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
    if (!dateStr) return 'आज का अखबार';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(day) && monthIdx >= 0 && monthIdx < 12) {
        return `${day} ${months[monthIdx]} ${year}`;
      }
    }
    return dateStr;
  };

  const getDefaultAdminFolderName = (dateStr: string, customSaved?: string): string => {
    const hindiD = formatHindiDateForAdmin(dateStr);
    if (customSaved && customSaved.trim()) {
      const cleaned = customSaved
        .trim()
        .replace(/—\s*.*कटिंग फोल्डर$/i, '— अखबार')
        .replace(/कटिंग फोल्डर$/i, 'अखबार')
        .trim();
      if (cleaned) return cleaned;
    }
    return `${hindiD} — अखबार`;
  };

  const [adminCuttingDate, setAdminCuttingDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [adminCuttingFolderName, setAdminCuttingFolderName] = useState<string>(() =>
    getDefaultAdminFolderName(new Date().toISOString().split('T')[0])
  );
  const [adminAutoSaveOnUpload, setAdminAutoSaveOnUpload] = useState<boolean>(true);
  const [adminAutoPostToFeed, setAdminAutoPostToFeed] = useState<boolean>(true);
  const [adminUploadedCuttings, setAdminUploadedCuttings] = useState<string[]>([]);
  const [adminExtractedHeadings, setAdminExtractedHeadings] = useState<string[]>([]);
  const [adminMainTitle, setAdminMainTitle] = useState<string>('');
  const [adminWrittenSummary, setAdminWrittenSummary] = useState<string>('');
  const [adminProcessingAI, setAdminProcessingAI] = useState<boolean>(false);
  const [adminSavingCutting, setAdminSavingCutting] = useState<boolean>(false);
  const [adminNewspaperBanner, setAdminNewspaperBanner] = useState<{
    type: 'success' | 'error';
    text: string;
    headings?: string[];
    folderName?: string;
    newspaperName?: string;
  } | null>(null);

  React.useEffect(() => {
    if (!adminSelectedNewspaperId && newspapers.length > 0) {
      setAdminSelectedNewspaperId(newspapers[0].id);
    }
  }, [newspapers, adminSelectedNewspaperId]);

  const cleanAdminNewspaperHeading = (rawText: string, newspaperName?: string): string => {
    if (!rawText) return '';
    let text = String(rawText).trim();
    text = text.replace(/^(?:[\d०-९]+[.)]\s*|[•▪▸►\-–—*]+\s*)/, '').trim();
    text = text.replace(/^\[[^\]]+\]\s*/g, '').trim();
    text = text.replace(/📰\s*अखबार\s*:[^|\n]+(?:\|\s*📅\s*दिनांक\s*:[^\n]+)?/gi, '').trim();
    text = text.replace(/📅\s*दिनांक\s*:[^\n|]+/gi, '').trim();
    if (newspaperName && newspaperName.trim()) {
      const escapedNp = newspaperName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text
        .replace(new RegExp(`^${escapedNp}\\s*\\([^)]*\\)\\s*[—–:-]?\\s*`, 'i'), '')
        .replace(new RegExp(`^${escapedNp}\\s*[—–:-]\\s*\\d{1,2}\\s+[^\\s]+\\s+20\\d{2}\\s*की\\s*(?:प्रमुख\\s*)?खबरें\\s*`, 'i'), '')
        .replace(new RegExp(`^${escapedNp}\\s*[—–:-]\\s*20\\d{2}-\\d{2}-\\d{2}\\s*की\\s*(?:प्रमुख\\s*)?खबरें\\s*`, 'i'), '')
        .replace(new RegExp(`^${escapedNp}\\s*[—–:-]\\s*`, 'i'), '')
        .trim();
    }
    text = text
      .replace(/^[^\n—–]{2,50}\(\s*(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[^\s)]+\s+20\d{2})\s*\)\s*[—–:-]\s*/g, '')
      .replace(/^[^\n—–]{2,50}[—–-]\s*(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+[^\s]+\s+20\d{2})\s*की\s*(?:प्रमुख\s*)?खबरें\s*/g, '')
      .replace(/^कटिंग\s*#\s*\d+\s*(?:की\s*(?:प्रमुख|मुख्य)\s*खबर|[:—–-]\s*बड़नगर\s*नगर\s*एवं\s*क्षेत्र\s*की\s*प्रमुख\s*खबर|[:—–-])\s*/gi, '')
      .replace(/^बड़नगर\s*नगर\s*एवं\s*क्षेत्र\s*की\s*प्रमुख\s*खबर$/gi, '')
      .replace(/^📌\s*मुख्य\s*शीर्षक\s*:\s*/gi, '')
      .trim();
    return text;
  };

  const handleAdminNewspaperCuttingUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const targetSec =
      newspapers.find((n) => n.id === adminSelectedNewspaperId) || newspapers[0];
    if (!targetSec) {
      setAdminNewspaperBanner({
        type: 'error',
        text: 'कृपया पहले कोई अखबार सेक्शन चुनें या नया अखबार सेक्शन जोड़ें।',
      });
      return;
    }

    setAdminProcessingAI(true);
    setAdminNewspaperBanner(null);

    try {
      const dKey = adminCuttingDate || new Date().toISOString().split('T')[0];
      const uploadedImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        if (!files[i].type.startsWith('image/')) continue;
        const compressed = await compressAdminImageFile(files[i]);
        if (compressed) {
          uploadedImages.push(compressed);
        }
      }

      if (uploadedImages.length === 0) {
        setAdminProcessingAI(false);
        return;
      }

      setAdminUploadedCuttings(uploadedImages);

      const res = await fetch('/api/newspapers/extract-headings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: uploadedImages,
          newspaperName: targetSec.name,
          date: dKey,
        }),
      });
      const data = await res.json();

      const rawExtractedList: string[] =
        data.success && Array.isArray(data.headings) && data.headings.length > 0
          ? data.headings
          : [];

      const extractedList: string[] = rawExtractedList
        .map((h) => cleanAdminNewspaperHeading(String(h || ''), targetSec.name))
        .filter(Boolean);

      const rawMainTitle = cleanAdminNewspaperHeading(
        String(data.mainTitle || ''),
        targetSec.name
      );
      const computedTitle =
        rawMainTitle ||
        extractedList[0] ||
        cleanAdminNewspaperHeading(adminMainTitle, targetSec.name) ||
        'प्रमुख समाचार';

      const finalHeadingsList =
        extractedList.length > 0 ? extractedList : [computedTitle];

      const computedSummary = finalHeadingsList.join('\n');

      const resolvedFolderName = getDefaultAdminFolderName(
        dKey,
        adminCuttingFolderName.trim() || targetSec.dateFolderNames?.[dKey]
      );

      setAdminExtractedHeadings(finalHeadingsList);
      setAdminMainTitle(computedTitle);
      setAdminWrittenSummary(computedSummary);
      setAdminCuttingFolderName(resolvedFolderName);

      // If auto-save is enabled, immediately save into the newspaper's date folder!
      if (adminAutoSaveOnUpload && onAddNewspaperEdition) {
        setAdminSavingCutting(true);
        if (onUpdateNewspaperSection) {
          const existingMap = targetSec.dateFolderNames || {};
          if (existingMap[dKey] !== resolvedFolderName) {
            await onUpdateNewspaperSection(targetSec.id, {
              dateFolderNames: {
                ...existingMap,
                [dKey]: resolvedFolderName,
              },
            });
          }
        }

        await onAddNewspaperEdition(targetSec.id, {
          title: computedTitle,
          date: dKey,
          folderName: resolvedFolderName,
          journalistName: targetSec.journalistName || currentUser?.fullName || 'हम बड़नगर वाले',
          description: computedSummary,
          extractedHeadings: finalHeadingsList,
          imageUrl: uploadedImages[0],
          images: uploadedImages,
          postedToFeed: adminAutoPostToFeed,
        });

        if (adminAutoPostToFeed && onCreateSocialPost) {
          const origin = typeof window !== 'undefined' ? window.location.origin : '';
          const folderUrl = `${origin}/newspapers?newspaperId=${encodeURIComponent(
            targetSec.id
          )}&date=${encodeURIComponent(dKey)}`;
          const headingsLines = finalHeadingsList
            .map((h) => `• ${h}`)
            .join('\n');
          const postContent = `👉 अखबार पढ़ने के लिए क्लिक करे: ${folderUrl}\n\n${headingsLines}`;
          await onCreateSocialPost({
            content: postContent,
            mediaType: 'TEXT',
            mediaUrl: undefined,
            mediaUrls: undefined,
          });
        }

        setAdminSavingCutting(false);
        setAdminNewspaperBanner({
          type: 'success',
          text: `✅ अखबार कटिंग और उसमें लिखी हेडिंग्स "${resolvedFolderName}" में सफलतापूर्वक जोड़ दी गई हैं!`,
          headings: finalHeadingsList,
          folderName: resolvedFolderName,
          newspaperName: targetSec.name,
        });
      } else {
        setAdminNewspaperBanner({
          type: 'success',
          text: `✨ अखबार में लिखी हेडिंग्स निकाल ली गई हैं। नीचे समीक्षा करके 'डेट फोल्डर में सेव करें' बटन दबाएं।`,
          headings: finalHeadingsList,
          folderName: resolvedFolderName,
          newspaperName: targetSec.name,
        });
      }
    } catch (err: any) {
      setAdminNewspaperBanner({
        type: 'error',
        text: err?.message || 'अखबार की कटिंग से हेडिंग निकालने में त्रुटि हुई।',
      });
    } finally {
      setAdminProcessingAI(false);
      setAdminSavingCutting(false);
      e.target.value = '';
    }
  };

  const handleManualSaveExtractedCutting = async () => {
    const targetSec =
      newspapers.find((n) => n.id === adminSelectedNewspaperId) || newspapers[0];
    if (!targetSec || !onAddNewspaperEdition || adminUploadedCuttings.length === 0) return;

    const dKey = adminCuttingDate || new Date().toISOString().split('T')[0];
    const resolvedFolderName = getDefaultAdminFolderName(
      dKey,
      adminCuttingFolderName.trim() || targetSec.dateFolderNames?.[dKey]
    );
    const cleanHeadings = adminExtractedHeadings
      .map((h) => cleanAdminNewspaperHeading(h, targetSec.name))
      .filter(Boolean);
    const finalTitle =
      cleanAdminNewspaperHeading(adminMainTitle, targetSec.name) ||
      cleanHeadings[0] ||
      'प्रमुख समाचार';
    const finalHeadingsList = cleanHeadings.length > 0 ? cleanHeadings : [finalTitle];

    setAdminSavingCutting(true);
    try {
      if (onUpdateNewspaperSection) {
        const existingMap = targetSec.dateFolderNames || {};
        if (existingMap[dKey] !== resolvedFolderName) {
          await onUpdateNewspaperSection(targetSec.id, {
            dateFolderNames: {
              ...existingMap,
              [dKey]: resolvedFolderName,
            },
          });
        }
      }

      await onAddNewspaperEdition(targetSec.id, {
        title: finalTitle,
        date: dKey,
        folderName: resolvedFolderName,
        journalistName: targetSec.journalistName || currentUser?.fullName || 'हम बड़नगर वाले',
        description: finalHeadingsList.join('\n'),
        extractedHeadings: finalHeadingsList,
        imageUrl: adminUploadedCuttings[0],
        images: adminUploadedCuttings,
        postedToFeed: adminAutoPostToFeed,
      });

      if (adminAutoPostToFeed && onCreateSocialPost) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const folderUrl = `${origin}/newspapers?newspaperId=${encodeURIComponent(
          targetSec.id
        )}&date=${encodeURIComponent(dKey)}`;
        const headingsLines = finalHeadingsList
          .map((h) => `• ${h}`)
          .join('\n');
        const postContent = `👉 अखबार पढ़ने के लिए क्लिक करे: ${folderUrl}\n\n${headingsLines}`;
        await onCreateSocialPost({
          content: postContent,
          mediaType: 'TEXT',
          mediaUrl: undefined,
          mediaUrls: undefined,
        });
      }

      setAdminNewspaperBanner({
        type: 'success',
        text: `✅ "${resolvedFolderName}" में अखबार और हेडिंग्स सफलतापूर्वक जुड़ गई हैं!`,
        headings: finalHeadingsList,
        folderName: resolvedFolderName,
        newspaperName: targetSec.name,
      });
    } finally {
      setAdminSavingCutting(false);
    }
  };
  const [membershipSheetFilter, setMembershipSheetFilter] = useState<'ALL' | 'INDIVIDUAL' | 'BUSINESS'>('ALL');
  const [membershipSearchQuery, setMembershipSearchQuery] = useState<string>('');
  const [googleSheetUrl, setGoogleSheetUrl] = useState<string>(() => {
    return localStorage.getItem('bn_google_sheet_url') || '';
  });
  const [isSheetConfigured, setIsSheetConfigured] = useState<boolean>(false);
  const [sheetLogs, setSheetLogs] = useState<any[]>([]);
  const [testingSheet, setTestingSheet] = useState<boolean>(false);
  const [testingDonorSheet, setTestingDonorSheet] = useState<boolean>(false);
  const [savingSheetUrl, setSavingSheetUrl] = useState<boolean>(false);
  const [sheetStatusMsg, setSheetStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [registeredUsers, setRegisteredUsers] = useState<any[]>([]);
  const [excelRegisterSearch, setExcelRegisterSearch] = useState<string>('');
  const [excelUsersVisibleCount, setExcelUsersVisibleCount] = useState<number>(20);

  useEffect(() => {
    setExcelUsersVisibleCount(20);
  }, [excelRegisterSearch]);

  // Sort sign-up citizens strictly in reverse chronological order (newest date & time on top, oldest at bottom)
  const sortRegisteredUsersNewestFirst = (list: any[]): any[] => {
    const getTimestamp = (u: any): number => {
      const created = u?.createdAt ? Date.parse(String(u.createdAt)) : NaN;
      if (!Number.isNaN(created)) return created;
      const updated = u?.updatedAt ? Date.parse(String(u.updatedAt)) : NaN;
      if (!Number.isNaN(updated)) return updated;
      return 0;
    };
    return [...(Array.isArray(list) ? list : [])]
      .map((u, idx) => ({ u, idx }))
      .sort((a, b) => {
        const diff = getTimestamp(b.u) - getTimestamp(a.u);
        if (diff !== 0) return diff;
        return b.idx - a.idx;
      })
      .map((entry) => entry.u);
  };

  // User Promotion & Granular Section Permissions State
  const [promoteSearchQuery, setPromoteSearchQuery] = useState<string>('');
  const [selectedUserForPromote, setSelectedUserForPromote] = useState<any | null>(null);
  const [promoteUserFullName, setPromoteUserFullName] = useState<string>('');
  const [promoteIsPromoted, setPromoteIsPromoted] = useState<boolean>(true);
  const [promoteTitle, setPromoteTitle] = useState<string>('प्रमोटर / सेक्शन प्रभारी');
  const [promoteRole, setPromoteRole] = useState<AppRole>('MAIN_ADMIN');
  const [promoteCanAccessAdminPanel, setPromoteCanAccessAdminPanel] = useState<boolean>(true);
  const [promoteSectionMap, setPromoteSectionMap] = useState<Record<string, SectionPermission>>({});
  const [savingPromotion, setSavingPromotion] = useState<boolean>(false);
  const [promotionStatusMsg, setPromotionStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // User Ban & Permanent Delete ID Moderation State
  const [userFilterMode, setUserFilterMode] = useState<'ALL' | 'ACTIVE' | 'PROMOTED' | 'BANNED'>('ALL');
  const [moderationActionLoading, setModerationActionLoading] = useState<boolean>(false);
  const [banReasonModalUser, setBanReasonModalUser] = useState<any | null>(null);
  const [banReasonText, setBanReasonText] = useState<string>('');
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<any | null>(null);
  const [userModerationBanner, setUserModerationBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isProtectedAdminRow = (u: any): boolean => {
    if (!u) return false;
    const id = String(u.id || '').trim();
    const mob = String(u.mobile || '').replace(/\D/g, '').slice(-10);
    const uname = String(u.username || '').trim().toLowerCase();
    const mail = String(u.email || '').trim().toLowerCase();
    return (
      id === 'adm-super-1' ||
      id === 'adm-super-hemant' ||
      mob === '9999900001' ||
      mob === '9999900004' ||
      uname === 'humbarnagarwale' ||
      uname === 'admin_badnagar' ||
      mail === 'hemantparmarrr@gmail.com'
    );
  };

  const matchesAdminUserRow = (item: any, target: any): boolean => {
    if (!item || !target) return false;
    const itemId = String(item.id || '').trim();
    const targetId = String(target.id || '').trim();
    if (itemId && targetId && itemId === targetId) return true;
    const itemMob = String(item.mobile || '').replace(/\D/g, '').slice(-10);
    const targetMob = String(target.mobile || '').replace(/\D/g, '').slice(-10);
    if (itemMob.length === 10 && targetMob.length === 10 && itemMob === targetMob) return true;
    const itemUname = String(item.username || '').trim().toLowerCase();
    const targetUname = String(target.username || '').trim().toLowerCase();
    if (itemUname && targetUname && itemUname === targetUname) return true;
    return false;
  };

  const [privacyUpdatingUserId, setPrivacyUpdatingUserId] = useState<string | null>(null);
  const [deletingBackupId, setDeletingBackupId] = useState<string | null>(null);

  const handleSetUserPostPrivacy = async (u: any, mode: UserPostPrivacyMode) => {
    if (!u || isProtectedAdminRow(u)) {
      setUserModerationBanner({
        type: 'error',
        text: 'मुख्य सुपर एडमिन की पोस्ट गोपनीयता लॉक नहीं की जा सकती।',
      });
      return;
    }
    setPrivacyUpdatingUserId(u.id || u.mobile || 'busy');
    setUserModerationBanner(null);
    try {
      const res = await fetch('/api/admin/users/post-privacy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: 'SUPER_ADMIN',
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          targetUserId: u.id,
          targetMobile: u.mobile,
          targetUsername: u.username,
          mode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedList = Array.isArray(data.users)
          ? data.users
          : registeredUsers.map((item) =>
              matchesAdminUserRow(item, u) ? { ...item, postPrivacyMode: mode } : item
            );
        setRegisteredUsers(updatedList);
        try {
          localStorage.setItem('bn_registered_users', JSON.stringify(updatedList));
        } catch {}
        if (selectedUserForPromote && matchesAdminUserRow(selectedUserForPromote, u)) {
          setSelectedUserForPromote(
            data.user || { ...selectedUserForPromote, postPrivacyMode: mode }
          );
        }
        onUserPostPrivacyUpdated?.({ mode, user: data.user, posts: data.posts });
        setUserModerationBanner({
          type: 'success',
          text: data.message || 'यूज़र पोस्ट गोपनीयता मोड अपडेट हो गया।',
        });
      } else {
        setUserModerationBanner({
          type: 'error',
          text: data.message || 'पोस्ट गोपनीयता मोड अपडेट करने में त्रुटि।',
        });
      }
    } catch (err: any) {
      setUserModerationBanner({
        type: 'error',
        text: err?.message || 'सर्वर से संपर्क में त्रुटि।',
      });
    } finally {
      setPrivacyUpdatingUserId(null);
    }
  };

  const handlePermanentDeleteBackup = async (item: DeletedItemBackup) => {
    if (!confirm(`क्या आप "${item.title}" को रीस्टोर बिन से हमेशा के लिए हटाना चाहते हैं?`)) {
      return;
    }
    setDeletingBackupId(item.id);
    try {
      const res = await fetch(`/api/admin/recycle-bin/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setRecycleBinItems((prev) => prev.filter((i) => i.id !== item.id));
      }
    } finally {
      setDeletingBackupId(null);
    }
  };

  const handleBanToggleUser = async (u: any, shouldBan: boolean, reason?: string) => {
    if (!u || isProtectedAdminRow(u)) {
      setUserModerationBanner({
        type: 'error',
        text: 'मुख्य सुपर एडमिन की ID को बैन नहीं किया जा सकता।',
      });
      return;
    }
    setModerationActionLoading(true);
    setUserModerationBanner(null);
    try {
      const res = await fetch('/api/admin/users/ban', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: 'SUPER_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          targetUserId: u.id,
          targetMobile: u.mobile,
          targetUsername: u.username,
          targetEmail: u.email,
          fullName: u.fullName,
          ban: shouldBan,
          reason: (reason || '').trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedList = Array.isArray(data.users)
          ? data.users
          : registeredUsers.map((item) =>
              matchesAdminUserRow(item, u)
                ? {
                    ...item,
                    isBanned: shouldBan,
                    bannedAt: shouldBan ? new Date().toISOString() : undefined,
                    bannedReason: shouldBan ? (reason || '').trim() : undefined,
                  }
                : item
            );
        setRegisteredUsers(updatedList);
        try {
          localStorage.setItem('bn_registered_users', JSON.stringify(updatedList));
        } catch {}
        if (selectedUserForPromote && matchesAdminUserRow(selectedUserForPromote, u)) {
          setSelectedUserForPromote(
            data.user || {
              ...selectedUserForPromote,
              isBanned: shouldBan,
              bannedAt: shouldBan ? new Date().toISOString() : undefined,
              bannedReason: shouldBan ? (reason || '').trim() : undefined,
            }
          );
        }
        if (data.moderation && onUserModerationUpdated) {
          onUserModerationUpdated(data.moderation);
        }
        setUserModerationBanner({
          type: 'success',
          text:
            data.message ||
            (shouldBan
              ? `🚫 ${u.fullName || u.username} की ID सफलतापूर्वक बैन कर दी गई है।`
              : `✅ ${u.fullName || u.username} की ID पुनः सक्रिय (अनबैन) कर दी गई है।`),
        });
        setBanReasonModalUser(null);
        setBanReasonText('');
      } else {
        setUserModerationBanner({
          type: 'error',
          text: data.message || 'यूजर स्थिति अपडेट करने में समस्या आई।',
        });
      }
    } catch (err: any) {
      setUserModerationBanner({
        type: 'error',
        text: err?.message || 'सर्वर संपर्क में त्रुटि हुई।',
      });
    } finally {
      setModerationActionLoading(false);
    }
  };

  const handleDeleteUserAccount = async (u: any) => {
    if (!u || isProtectedAdminRow(u)) {
      setUserModerationBanner({
        type: 'error',
        text: 'मुख्य सुपर एडमिन की ID को डिलीट नहीं किया जा सकता।',
      });
      return;
    }
    setModerationActionLoading(true);
    setUserModerationBanner(null);
    try {
      const res = await fetch('/api/admin/users/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: 'SUPER_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          targetUserId: u.id,
          targetMobile: u.mobile,
          targetUsername: u.username,
          targetEmail: u.email,
          fullName: u.fullName,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedList = Array.isArray(data.users)
          ? data.users
          : registeredUsers.filter((item) => !matchesAdminUserRow(item, u));
        setRegisteredUsers(updatedList);
        try {
          localStorage.setItem('bn_registered_users', JSON.stringify(updatedList));
        } catch {}
        if (selectedUserForPromote && matchesAdminUserRow(selectedUserForPromote, u)) {
          setSelectedUserForPromote(null);
        }
        if (data.moderation && onUserModerationUpdated) {
          onUserModerationUpdated(data.moderation);
        }
        setUserModerationBanner({
          type: 'success',
          text:
            data.message ||
            `🗑️ ${u.fullName || u.username} की ID स्थायी रूप से डिलीट कर दी गई है।`,
        });
        setDeleteConfirmUser(null);
      } else {
        setUserModerationBanner({
          type: 'error',
          text: data.message || 'यूजर ID डिलीट करने में समस्या आई।',
        });
      }
    } catch (err: any) {
      setUserModerationBanner({
        type: 'error',
        text: err?.message || 'सर्वर संपर्क में त्रुटि हुई।',
      });
    } finally {
      setModerationActionLoading(false);
    }
  };

  const buildDefaultSectionMap = (existingPerms?: SectionPermission[]): Record<string, SectionPermission> => {
    const map: Record<string, SectionPermission> = {};
    PROMOTABLE_SECTIONS.forEach((sec) => {
      const found = existingPerms?.find((p) => p.sectionId === sec.id);
      map[sec.id] = found
        ? { ...found }
        : {
            sectionId: sec.id,
            enabled: false,
            canAdd: true,
            canEdit: true,
            canDelete: false,
            canVerifyOrStatus: true,
            canExportData: false,
          };
    });
    return map;
  };

  const handleSelectUserForPromotion = (u: any) => {
    setSelectedUserForPromote(u);
    setPromoteUserFullName(u.fullName || '');
    setPromotionStatusMsg(null);
    const existingPromo: UserPromotion | undefined = u.promotion;
    setPromoteIsPromoted(existingPromo ? Boolean(existingPromo.isPromoted) : true);
    setPromoteTitle(existingPromo?.promotedTitle || 'प्रमोटर / सेक्शन प्रभारी');
    setPromoteRole(
      u.role && u.role !== 'CITIZEN' ? (u.role as AppRole) : 'MAIN_ADMIN'
    );
    setPromoteCanAccessAdminPanel(
      existingPromo?.canAccessAdminPanel !== undefined ? Boolean(existingPromo.canAccessAdminPanel) : true
    );
    setPromoteSectionMap(buildDefaultSectionMap(existingPromo?.sectionPermissions));
    setActiveTab('USER_PROMOTE');
  };

  const handleToggleSectionEnabled = (sectionId: string) => {
    setPromoteSectionMap((prev) => {
      const current = prev[sectionId] || {
        sectionId,
        enabled: false,
        canAdd: true,
        canEdit: true,
        canDelete: false,
        canVerifyOrStatus: true,
        canExportData: false,
      };
      return {
        ...prev,
        [sectionId]: {
          ...current,
          enabled: !current.enabled,
        },
      };
    });
  };

  const handleToggleSectionCapability = (
    sectionId: string,
    key: 'canAdd' | 'canEdit' | 'canDelete' | 'canVerifyOrStatus' | 'canExportData'
  ) => {
    setPromoteSectionMap((prev) => {
      const current = prev[sectionId];
      if (!current) return prev;
      return {
        ...prev,
        [sectionId]: {
          ...current,
          enabled: true,
          [key]: !current[key],
        },
      };
    });
  };

  const handleSetAllCapabilitiesForSection = (sectionId: string, grantAll: boolean) => {
    setPromoteSectionMap((prev) => {
      const current = prev[sectionId];
      if (!current) return prev;
      return {
        ...prev,
        [sectionId]: {
          ...current,
          enabled: true,
          canAdd: grantAll,
          canEdit: grantAll,
          canDelete: grantAll,
          canVerifyOrStatus: grantAll,
          canExportData: grantAll,
        },
      };
    });
  };

  const handleSelectAllSectionsForPromote = (enableAll: boolean, fullPower = false) => {
    setPromoteSectionMap((prev) => {
      const next: Record<string, SectionPermission> = {};
      PROMOTABLE_SECTIONS.forEach((sec) => {
        const cur = prev[sec.id];
        next[sec.id] = {
          sectionId: sec.id,
          enabled: enableAll,
          canAdd: fullPower ? true : cur?.canAdd ?? true,
          canEdit: fullPower ? true : cur?.canEdit ?? true,
          canDelete: fullPower ? true : cur?.canDelete ?? false,
          canVerifyOrStatus: fullPower ? true : cur?.canVerifyOrStatus ?? true,
          canExportData: fullPower ? true : cur?.canExportData ?? false,
        };
      });
      return next;
    });
  };

  const handleSaveUserPromotion = async (overrideIsPromoted?: boolean, targetUserOverride?: any) => {
    const targetU = targetUserOverride || selectedUserForPromote;
    if (!targetU) return;

    const finalIsPromoted =
      overrideIsPromoted !== undefined ? overrideIsPromoted : promoteIsPromoted;

    const sectionPermissionsList: SectionPermission[] = Object.values(promoteSectionMap).map(
      (perm: SectionPermission) => ({
        sectionId: perm.sectionId,
        enabled: finalIsPromoted ? Boolean(perm.enabled) : false,
        canAdd: Boolean(perm.canAdd),
        canEdit: Boolean(perm.canEdit),
        canDelete: Boolean(perm.canDelete),
        canVerifyOrStatus: Boolean(perm.canVerifyOrStatus),
        canExportData: Boolean(perm.canExportData),
      })
    );

    const enabledCount = sectionPermissionsList.filter((p) => p.enabled).length;
    const trimmedFullName = promoteUserFullName.trim() || targetU.fullName;
    const isNameEditedOnly = trimmedFullName !== targetU.fullName && enabledCount === 0;
    if (finalIsPromoted && enabledCount === 0 && !isNameEditedOnly) {
      setPromotionStatusMsg({
        type: 'error',
        text: 'कृपया यूजर को प्रमोट करने के लिए कम से कम 1 सेक्शन चुनें!',
      });
      return;
    }

    const effectivePromoted = isNameEditedOnly ? Boolean(targetU.promotion?.isPromoted) : finalIsPromoted;

    setSavingPromotion(true);
    setPromotionStatusMsg(null);

    const newPromotion: UserPromotion = {
      isPromoted: effectivePromoted,
      promotedTitle: effectivePromoted ? promoteTitle.trim() || 'प्रमोटर / सेक्शन प्रभारी' : '',
      canAccessAdminPanel: effectivePromoted ? promoteCanAccessAdminPanel : false,
      sectionPermissions: effectivePromoted ? sectionPermissionsList : [],
      promotedBy: currentUser?.fullName || 'सुपर एडमिन',
      updatedAt: new Date().toISOString(),
    };

    const finalRole: AppRole = effectivePromoted ? promoteRole : 'CITIZEN';

    try {
      const res = await fetch('/api/admin/users/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: 'SUPER_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          targetUserId: targetU.id,
          targetMobile: targetU.mobile,
          targetUsername: targetU.username,
          fullName: trimmedFullName,
          role: finalRole,
          promotion: newPromotion,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const updatedList = Array.isArray(data.users)
          ? data.users
          : registeredUsers.map((item) =>
              item.mobile === targetU.mobile || item.id === targetU.id
                ? { ...item, fullName: trimmedFullName, role: finalRole, promotion: newPromotion }
                : item
            );
        setRegisteredUsers(updatedList);
        const updatedTarget = data.user || {
          ...targetU,
          fullName: trimmedFullName,
          role: finalRole,
          promotion: newPromotion,
        };
        setSelectedUserForPromote(updatedTarget);
        setPromoteUserFullName(updatedTarget.fullName || trimmedFullName);
        try {
          localStorage.setItem('bn_registered_users', JSON.stringify(updatedList));
        } catch {}
        if (onUserPromoted) {
          onUserPromoted(updatedTarget, updatedList);
        }
        setPromotionStatusMsg({
          type: 'success',
          text:
            data.message ||
            (effectivePromoted
              ? `✅ ${trimmedFullName} को सफलतापूर्वक अपडेट कर सेक्शन अधिकार लागू कर दिए गए हैं!`
              : `ℹ️ ${trimmedFullName} का विवरण अपडेट कर दिया गया है।`),
        });
      } else {
        setPromotionStatusMsg({
          type: 'error',
          text: data.message || 'प्रमोशन सुरक्षित करने में समस्या आई।',
        });
      }
    } catch (err: any) {
      setPromotionStatusMsg({
        type: 'error',
        text: err.message || 'सर्वर संपर्क में त्रुटि हुई।',
      });
    } finally {
      setSavingPromotion(false);
    }
  };

  // Recycle Bin / Backup state
  const [recycleBinItems, setRecycleBinItems] = useState<DeletedItemBackup[]>([]);
  const [loadingRecycleBin, setLoadingRecycleBin] = useState<boolean>(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [recycleFilter, setRecycleFilter] = useState<string>('ALL');
  const [recycleSearchQuery, setRecycleSearchQuery] = useState<string>('');

  const loadRecycleBin = async () => {
    try {
      setLoadingRecycleBin(true);
      const res = await fetch('/api/admin/recycle-bin');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items)) {
          setRecycleBinItems(data.items);
        }
      }
    } catch (err) {
      console.warn('Failed to load recycle bin items', err);
    } finally {
      setLoadingRecycleBin(false);
    }
  };

  const handleRestoreClick = async (item: DeletedItemBackup) => {
    if (!confirm(`क्या आप "${item.title}" (${item.itemTypeLabel}) को पुनः ऐप में रीस्टोर (सक्रिय) करना चाहते हैं?`)) {
      return;
    }
    setRestoringId(item.id);
    try {
      if (onRestoreItem) {
        const res = await onRestoreItem(item.id);
        if (res.success) {
          setRecycleBinItems((prev) => prev.filter((i) => i.id !== item.id));
          alert(`✅ ${res.message || 'सफलतापूर्वक रीस्टोर किया गया!'}`);
        } else {
          alert(`❌ ${res.message || 'रीस्टोर करने में त्रुटि'}`);
        }
      } else {
        const res = await fetch('/api/admin/recycle-bin/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id }),
        });
        const data = await res.json();
        if (data.success) {
          setRecycleBinItems((prev) => prev.filter((i) => i.id !== item.id));
          alert(`✅ ${data.message}`);
        } else {
          alert(`❌ ${data.message || 'त्रुटि'}`);
        }
      }
    } catch (err: any) {
      alert(`❌ त्रुटि: ${err.message || 'सर्वर संपर्क त्रुटि'}`);
    } finally {
      setRestoringId(null);
    }
  };

  const [smtpUser, setSmtpUser] = useState<string>('');
  const [smtpPass, setSmtpPass] = useState<string>('');
  const [hasSmtpPass, setHasSmtpPass] = useState<boolean>(false);

  // Load Google Sheet Webhook configuration & Permanent Registered Sign-Up Users from backend + localStorage
  const loadSheetConfig = async () => {
    try {
      let localCachedUsers: any[] = [];
      try {
        localCachedUsers = JSON.parse(localStorage.getItem('bn_registered_users') || '[]');
      } catch {}

      const [sheetRes, usersRes] = await Promise.all([
        fetch('/api/admin/google-sheet').catch(() => null),
        fetch('/api/users/sync-permanent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: localCachedUsers }),
        }).catch(() => fetch('/api/users').catch(() => null)),
      ]);

      if (sheetRes && sheetRes.ok) {
        const data = await sheetRes.json();
        if (data.url) {
          setGoogleSheetUrl(data.url);
          localStorage.setItem('bn_google_sheet_url', data.url);
        }
        if (data.smtpUser !== undefined) {
          setSmtpUser(data.smtpUser || '');
        }
        setHasSmtpPass(Boolean(data.hasSmtpPass));
        setIsSheetConfigured(Boolean(data.isConfigured || data.url || data.hasSmtpPass));
        if (data.logs) {
          setSheetLogs(data.logs);
        }
      }

      if (usersRes && usersRes.ok) {
        const uData = await usersRes.json();
        if (uData.users) {
          const sortedUsers = sortRegisteredUsersNewestFirst(uData.users);
          setRegisteredUsers(sortedUsers);
          try {
            localStorage.setItem('bn_registered_users', JSON.stringify(sortedUsers));
          } catch {}
        }
      }
    } catch (err) {
      console.warn('Failed to fetch google sheet config', err);
    }
  };

  const loadAppInstalls = async (withCloudSync = true) => {
    setLoadingAppInstalls(true);
    try {
      let cachedDevices: any[] = [];
      try {
        const cached = JSON.parse(localStorage.getItem('bn_admin_app_installs') || 'null');
        if (cached && Array.isArray(cached.devices)) {
          cachedDevices = cached.devices;
        }
      } catch {}

      let cloudDevices: any[] = [];
      if (withCloudSync) {
        try {
          const allCloud = await loadAllAdminSettingsFromFirestore();
          const cloudEntry = allCloud?.appInstalls?.payload;
          if (cloudEntry && Array.isArray(cloudEntry.devices)) {
            cloudDevices = cloudEntry.devices;
          }
        } catch {}
      }

      const seedDevices = [...cloudDevices, ...cachedDevices];
      const res =
        seedDevices.length > 0
          ? await fetch('/api/admin/app-installs/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ devices: seedDevices }),
            })
          : await fetch('/api/admin/app-installs');

      if (res.ok) {
        const data = await res.json();
        if (data?.success && data.summary) {
          const nextSummary: AppInstallSummary = data.summary;
          setAppInstallSummary(nextSummary);
          try {
            localStorage.setItem('bn_admin_app_installs', JSON.stringify(nextSummary));
          } catch {}
          if (withCloudSync && isFirebaseSuperAdminSignedIn() && nextSummary.devices.length > 0) {
            saveAdminSettingToFirestore(
              'appInstalls',
              {
                devices: nextSummary.devices.slice(0, 2000),
                updatedAt: nextSummary.updatedAt || new Date().toISOString(),
              },
              currentUser?.fullName || 'सुपर एडमिन',
              Date.now(),
              true
            );
          }
        }
      }
    } catch (err) {
      console.warn('Failed to load mobile app install stats', err);
    } finally {
      setLoadingAppInstalls(false);
    }
  };

  const handleDeleteAppInstallDevice = async (deviceId: string) => {
    if (!deviceId) return;
    setDeletingInstallId(deviceId);
    try {
      const res = await fetch(`/api/admin/app-installs/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data.summary) {
          setAppInstallSummary(data.summary);
          try {
            localStorage.setItem('bn_admin_app_installs', JSON.stringify(data.summary));
          } catch {}
          if (isFirebaseSuperAdminSignedIn()) {
            saveAdminSettingToFirestore(
              'appInstalls',
              {
                devices: (data.summary.devices || []).slice(0, 2000),
                updatedAt: data.summary.updatedAt || new Date().toISOString(),
              },
              currentUser?.fullName || 'सुपर एडमिन',
              Date.now(),
              true
            );
          }
        }
      }
    } finally {
      setDeletingInstallId(null);
    }
  };

  React.useEffect(() => {
    loadSheetConfig();
    loadRecycleBin();
    loadAppInstalls(true);
  }, []);

  React.useEffect(() => {
    if (activeTab === 'RECYCLE_BIN') {
      loadRecycleBin();
    } else if (activeTab === 'APP_INSTALLS') {
      loadAppInstalls(true);
    }
  }, [activeTab]);

  const handleSaveSheetUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSheetUrl(true);
    setSheetStatusMsg(null);
    try {
      const trimmed = googleSheetUrl.trim();
      const res = await fetch('/api/admin/google-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: trimmed,
          smtpUser: smtpUser.trim(),
          smtpPass: smtpPass.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsSheetConfigured(Boolean(trimmed || data.hasSmtpPass));
        setHasSmtpPass(Boolean(data.hasSmtpPass));
        setSmtpPass('');
        if (trimmed) {
          localStorage.setItem('bn_google_sheet_url', trimmed);
        }
        setSheetStatusMsg({
          type: 'success',
          text: 'गूगल शीट एवं ईमेल OTP इनबॉक्स सेटिंग्स सफलतापूर्वक सुरक्षित की गईं!',
        });
      } else {
        setSheetStatusMsg({ type: 'error', text: data.message || 'सहेजने में त्रुटि हुई।' });
      }
    } catch {
      setSheetStatusMsg({ type: 'error', text: 'सर्वर से संपर्क नहीं हो सका।' });
    } finally {
      setSavingSheetUrl(false);
    }
  };

  const handleTestSheetConnection = async () => {
    setTestingSheet(true);
    setSheetStatusMsg(null);
    try {
      const res = await fetch('/api/admin/google-sheet/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setSheetStatusMsg({ type: 'success', text: data.message });
        loadSheetConfig();
      } else {
        setSheetStatusMsg({ type: 'error', text: data.message || 'Google Sheet टेस्ट असफल रहा।' });
      }
    } catch {
      setSheetStatusMsg({ type: 'error', text: 'परीक्षण अनुरोध भेजने में असमर्थ।' });
    } finally {
      setTestingSheet(false);
    }
  };

  const handleAdminExportBloodDonors = () => {
    downloadAdminCsv(
      '/api/blood/donors/export.csv',
      currentUser,
      `Hum_Barnagar_Wale_Raktdata_${Date.now()}.csv`
    );
  };

  const APPS_SCRIPT_CODE = `function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);
  
  try {
    var data = {};
    if (e && e.postData && e.postData.contents) {
      try { data = JSON.parse(e.postData.contents); } catch (err) { data = e.parameter || {}; }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    // 1. यदि ईमेल सत्यापन OTP का अनुरोध है, तो सीधे नागरिक के मेल इनबॉक्स (Mail Inbox) में OTP भेजें
    if (data.action === 'SEND_EMAIL_OTP' || data.entryType === 'EMAIL_OTP') {
      if (data.email && data.otp) {
        MailApp.sendEmail({
          to: data.email,
          subject: data.subject || (data.otp + ' - हम बड़नगर वाले ईमेल सत्यापन OTP कोड'),
          htmlBody: data.htmlBody || ('<div style="font-family:sans-serif;padding:24px;border:1px solid #e2e8f0;border-radius:16px;"><h2 style="color:#ea580c;">हम बड़नगर वाले (Hum Barnagar Wale)</h2><p>आपका ईमेल सत्यापन 6-अंकीय OTP कोड है:</p><div style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#1e3a8a;padding:12px 20px;background:#f8fafc;border:2px dashed #93c5fd;border-radius:10px;display:inline-block;">' + data.otp + '</div><p style="color:#64748b;font-size:12px;margin-top:16px;">यह कोड 10 मिनट के लिए मान्य है।</p></div>')
        });
      }
      return ContentService.createTextOutput(JSON.stringify({
        status: 'success',
        emailSent: true,
        message: 'OTP ईमेल इनबॉक्स में सफलतापूर्वक भेज दिया गया है।'
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('नागरिक_पंजीकरण') || ss.getActiveSheet();
    
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'पंजीकरण दिनांक व समय (Timestamp)',
        'नागरिक का पूरा नाम (Full Name)',
        'यूजर ID (@username)',
        'पासवर्ड (Password)',
        'मोबाइल नंबर (Mobile)',
        'वार्ड / मोहल्ला (Ward / Locality)',
        'रक्त समूह (Blood Group)',
        'ईमेल आईडी (Email)',
        'सिस्टम पहचान (System ID)',
        'पंजीकरण स्रोत (Source)',
        'स्थिति (Status)'
      ]);
      var headerRange = sheet.getRange(1, 1, 1, 11);
      headerRange.setBackground('#1e3a8a');
      headerRange.setFontColor('#ffffff');
      headerRange.setFontWeight('bold');
      headerRange.setHorizontalAlignment('center');
      sheet.setRowHeight(1, 35);
      sheet.setFrozenRows(1);
    }
    
    var timestamp = new Date();
    var formattedDate = Utilities.formatDate(timestamp, 'Asia/Kolkata', 'dd-MM-yyyy HH:mm:ss');
    var fullName = data.fullName || data.name || 'नागरिक';
    var username = data.username ? '@' + data.username.toString().replace(/^@+/, '') : '-';
    var rawPassword = (data.password || '').toString().trim();
    var password = rawPassword ? "'" + rawPassword : '-';
    var rawMobile = (data.mobile || '').toString().trim();
    var mobile = rawMobile ? "'" + rawMobile : '-';
    var wardLocality = data.wardLocality || data.ward || 'बड़नगर';
    var bloodGroup = data.bloodGroup || 'O+';
    var email = data.email || '-';
    var userId = data.id || data.userId || ('u-' + timestamp.getTime());
    var source = data.source || 'Hum Barnagar Wale App';
    
    sheet.appendRow([
      formattedDate,
      fullName,
      username,
      password,
      mobile,
      wardLocality,
      bloodGroup,
      email,
      userId,
      source,
      'सत्यापित (Active)'
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({
      status: 'success',
      message: 'नागरिक का डेटा सफलतापूर्वक गूगल शीट में सुरक्षित कर लिया गया है।',
      rowNumber: sheet.getLastRow(),
      timestamp: formattedDate
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: 'online',
    app: 'Hum Barnagar Wale (हम बड़नगर वाले)',
    message: 'वेबहुक सक्रिय है! ऐप से साइन-अप डेटा प्राप्त करने हेतु तैयार है।'
  })).setMimeType(ContentService.MimeType.JSON);
}`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 3000);
  };
  const [selectedComplaint, setSelectedComplaint] = useState<CivicComplaint | null>(null);
  const [actionStatus, setActionStatus] = useState<GrievanceStatus>('FORWARDED_TO_AUTHORITY');
  const [actionNote, setActionNote] = useState('');
  const [deptRef, setDeptRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin Temples Management state
  const [templeForm, setTempleForm] = useState({
    name: '',
    deity: '',
    historyAndSignificance: '',
    timing: 'प्रातः 06:00 से रात्रि 09:30',
    address: '',
    specialFestivals: '',
    imageUrl: '',
    images: [] as string[],
    mapLocation: '',
  });
  const [templeUrlInput, setTempleUrlInput] = useState('');
  const [uploadingTemplePhotos, setUploadingTemplePhotos] = useState(false);
  const [submittingTemple, setSubmittingTemple] = useState(false);

  // Admin Food Shop Management state
  const [foodForm, setFoodForm] = useState({
    shopName: '',
    famousItem: '',
    category: 'नाश्ता व स्नैक्स' as any,
    description: '',
    priceRange: '',
    timing: 'सुबह 07:00 से रात्रि 10:00',
    address: '',
    contactNumber: '',
    imageUrl: '',
    images: [] as string[],
  });
  const [foodUrlInput, setFoodUrlInput] = useState('');
  const [uploadingFoodPhotos, setUploadingFoodPhotos] = useState(false);
  const [submittingFood, setSubmittingFood] = useState(false);

  const compressAdminImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_DIM = 1000;
          let width = img.width;
          let height = img.height;
          if (width > height && width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          } else {
            resolve(String(e.target?.result || ''));
          }
        };
        img.onerror = () => resolve(String(e.target?.result || ''));
        img.src = String(e.target?.result || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleTempleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingTemplePhotos(true);
    try {
      const added: string[] = [];
      for (let i = 0; i < files.length; i++) {
        if (!files[i].type.startsWith('image/')) continue;
        const dataUrl = await compressAdminImageFile(files[i]);
        if (dataUrl) added.push(dataUrl);
      }
      if (added.length > 0) {
        setTempleForm((prev) => {
          const updated = [...prev.images, ...added];
          return { ...prev, images: updated, imageUrl: updated[0] || '' };
        });
      }
    } finally {
      setUploadingTemplePhotos(false);
      e.target.value = '';
    }
  };

  const handleFoodFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingFoodPhotos(true);
    try {
      const added: string[] = [];
      for (let i = 0; i < files.length; i++) {
        if (!files[i].type.startsWith('image/')) continue;
        const dataUrl = await compressAdminImageFile(files[i]);
        if (dataUrl) added.push(dataUrl);
      }
      if (added.length > 0) {
        setFoodForm((prev) => {
          const updated = [...prev.images, ...added];
          return { ...prev, images: updated, imageUrl: updated[0] || '' };
        });
      }
    } finally {
      setUploadingFoodPhotos(false);
      e.target.value = '';
    }
  };

  // Admin Mandi Management state
  const [mandiNoticeInput, setMandiNoticeInput] = useState(mandiNotice || '');
  const [submittingNotice, setSubmittingNotice] = useState(false);
  const [rateForm, setRateForm] = useState({
    commodity: '',
    variety: 'देसी / मालवी',
    minPrice: 2000,
    modalPrice: 2200,
    maxPrice: 2400,
    unit: 'प्रति क्विंटल (₹/Qtl)',
    arrivals: 'सामान्य आवक',
    trend: 'STABLE' as 'UP' | 'DOWN' | 'STABLE',
  });
  const [submittingRate, setSubmittingRate] = useState(false);
  const [refreshingMandi, setRefreshingMandi] = useState(false);

  React.useEffect(() => {
    if (mandiNotice) {
      setMandiNoticeInput(mandiNotice);
    }
  }, [mandiNotice]);

  const handleCreateTemple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddTemple || !templeForm.name || !templeForm.deity || !templeForm.address) return;
    setSubmittingTemple(true);
    try {
      const finalImages = [...templeForm.images];
      if (templeUrlInput.trim()) finalImages.push(templeUrlInput.trim());
      await onAddTemple({
        ...templeForm,
        images: finalImages,
        imageUrl: finalImages[0] || templeForm.imageUrl || '',
      });
      setTempleForm({
        name: '',
        deity: '',
        historyAndSignificance: '',
        timing: 'प्रातः 06:00 से रात्रि 09:30',
        address: '',
        specialFestivals: '',
        imageUrl: '',
        images: [],
        mapLocation: '',
      });
      setTempleUrlInput('');
      alert('नया मंदिर सफलतापूर्वक जोड़ा गया!');
    } catch {
      alert('मंदिर जोड़ने में त्रुटि हुई।');
    } finally {
      setSubmittingTemple(false);
    }
  };

  const handleCreateFoodShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddFoodShop || !foodForm.shopName || !foodForm.famousItem || !foodForm.address) return;
    setSubmittingFood(true);
    try {
      const finalImages = [...foodForm.images];
      if (foodUrlInput.trim()) finalImages.push(foodUrlInput.trim());
      await onAddFoodShop({
        ...foodForm,
        images: finalImages,
        imageUrl: finalImages[0] || foodForm.imageUrl || '',
      });
      setFoodForm({
        shopName: '',
        famousItem: '',
        category: 'नाश्ता व स्नैक्स',
        description: '',
        priceRange: '',
        timing: 'सुबह 07:00 से रात्रि 10:00',
        address: '',
        contactNumber: '',
        imageUrl: '',
        images: [],
      });
      setFoodUrlInput('');
      alert('नई फूड शॉप सफलतापूर्वक जोड़ी गई!');
    } catch {
      alert('फूड शॉप जोड़ने में त्रुटि हुई।');
    } finally {
      setSubmittingFood(false);
    }
  };

  const handleSaveMandiNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiNotice) return;
    setSubmittingNotice(true);
    try {
      await onUpdateMandiNotice(mandiNoticeInput);
      alert('मंडी बुलेटिन संदेश सुरक्षित किया गया!');
    } catch {
      alert('संदेश सुरक्षित करने में त्रुटि हुई।');
    } finally {
      setSubmittingNotice(false);
    }
  };

  const handleSaveCommodityRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMandiRate || !rateForm.commodity || !rateForm.modalPrice) return;
    setSubmittingRate(true);
    try {
      await onUpdateMandiRate(rateForm);
      alert(`${rateForm.commodity} का भाव सुरक्षित किया गया!`);
    } catch {
      alert('भाव सुरक्षित करने में त्रुटि हुई।');
    } finally {
      setSubmittingRate(false);
    }
  };

  const handleTriggerAutoRefresh = async () => {
    if (!onAutoRefreshMandi) return;
    setRefreshingMandi(true);
    try {
      await onAutoRefreshMandi();
      alert('मंडी भाव स्वतः रीफ्रेश हो गए!');
    } catch {
      alert('रीफ्रेश करने में त्रुटि हुई।');
    } finally {
      setRefreshingMandi(false);
    }
  };

  // Compute live metrics
  const totalFunds = campaigns.reduce((acc, c) => acc + c.collectedAmount, 0);
  const pendingComplaints = complaints.filter(
    (c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW' || c.status === 'IN_PROGRESS'
  );
  const activeBloodReqs = bloodRequests.filter((b) => b.status === 'OPEN');

  const stats = [
    {
      label: 'मोबाइल में ऐप इंस्टॉल',
      value: String(appInstallSummary.totalMobileInstalls),
      subLabel: `Android: ${appInstallSummary.androidCount} • iOS: ${appInstallSummary.iosCount}`,
      icon: Smartphone,
      color: 'text-indigo-700 bg-indigo-50',
      onClick: () => setActiveTab('APP_INSTALLS'),
      highlight: true,
    },
    {
      label: 'कुल पंजीकृत नागरिक',
      value: String(registeredUsers.length || 0),
      subLabel: 'साइन-अप नागरिक रजिस्टर',
      icon: Users,
      color: 'text-blue-600 bg-blue-50',
      onClick: () => setActiveTab('GOOGLESHEET'),
    },
    {
      label: 'सक्रिय जनसमस्या टिकट',
      value: String(pendingComplaints.length),
      subLabel: `कुल ${complaints.length} शिकायतें`,
      icon: AlertCircle,
      color: 'text-orange-600 bg-orange-50',
      onClick: () => setActiveTab('GRIEVANCES'),
    },
    {
      label: 'सक्रिय रक्त आवश्यकता',
      value: String(activeBloodReqs.length),
      subLabel: 'आपातकालीन रक्त अनुरोध',
      icon: Droplet,
      color: 'text-red-600 bg-red-50',
      onClick: () => setActiveTab('BLOOD'),
    },
    {
      label: 'एकत्रित जनसहयोग निधि',
      value: `₹${totalFunds.toLocaleString('en-IN')}`,
      subLabel: 'पारदर्शी जनसहयोग',
      icon: TrendingUp,
      color: 'text-emerald-600 bg-emerald-50',
      onClick: () => setActiveTab('FINANCE'),
    },
  ];

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSubmitting(true);
    try {
      await onUpdateComplaintStatus(
        selectedComplaint.id,
        actionStatus,
        actionNote || `स्थिति बदलकर '${actionStatus}' की गई।`,
        deptRef || undefined
      );
      setSelectedComplaint(null);
      setActionNote('');
      setDeptRef('');
      alert('स्थिति सफलतापूर्वक अद्यतन की गई एवं ऑडिट लॉग में दर्ज की गई।');
    } catch {
      alert('अपडेट में त्रुटि हुई।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Authority Bar */}
      <div className="bg-[#0f172a] text-white rounded-2xl p-4 md:p-6 shadow-sm border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                प्रशासनिक नियंत्रण कक्ष (Admin Console)
              </span>
              <span className="text-xs text-slate-400">Hum Barnagar Wale Platform</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight">
              बड़नगर नागरिक कल्याण एवं लोक शिकायत प्रबंधन
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* RBAC Role Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700">
              <Lock className="w-3.5 h-3.5 text-orange-400 ml-1.5" />
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as AppRole)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none pr-2 cursor-pointer"
              >
                <option value="SUPER_ADMIN" className="bg-slate-900">सुपर एडमिन (Super Admin)</option>
                <option value="PUBLIC_GRIEVANCE_ADMIN" className="bg-slate-900">लोक शिकायत एडमिन</option>
                <option value="BLOOD_DONATION_ADMIN" className="bg-slate-900">रक्तदान एडमिन</option>
                <option value="DONATION_CAMPAIGN_ADMIN" className="bg-slate-900">जनसहयोग एडमिन</option>
              </select>
            </div>

            {onNavigateCulture && (
              <button
                onClick={onNavigateCulture}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>प्रसिद्ध मंदिर, फूड व गौरव (जोड़ें / हटाएं)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('NEWSPAPERS')}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-xs font-black text-white transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>🗞️ अखबार प्रबंधन (AI कटिंग अपलोड)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('MEMBERSHIP_EXCEL')}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>संस्था व व्यवसायिक सदस्य Excel ({sansthaMembers.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('APP_INSTALLS')}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-black text-white transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>📱 मोबाइल इंस्टॉल ({appInstallSummary.totalMobileInstalls})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PLAYSTORE_RELEASE')}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-black text-slate-950 transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>🤖 Play Store (.AAB / .APK)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('GOOGLESHEET')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white transition whitespace-nowrap flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>साइन-अप नागरिक एक्सेल रजिस्टर ({registeredUsers.length})</span>
            </button>

            <button
              onClick={onExitAdmin}
              className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white transition whitespace-nowrap"
            >
              नागरिक पोर्टल (ऐप में एडिट करें)
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-slate-800">
          {[
            { id: 'OVERVIEW', label: 'अवलोकन (Overview)' },
            { id: 'PLAYSTORE_RELEASE', label: '🤖 Play Store (.AAB / .APK)' },
            { id: 'APP_INSTALLS', label: `📱 मोबाइल ऐप इंस्टॉल (${appInstallSummary.totalMobileInstalls})` },
            { id: 'NEWSPAPERS', label: `🗞️ अखबार प्रबंधन (${newspapers.length})` },
            { id: 'MEMBERSHIP_EXCEL', label: `📊 संस्था व व्यवसायिक सदस्य Excel (${sansthaMembers.length})` },
            { id: 'USER_PROMOTE', label: '👑 यूजर प्रमोट व सेक्शन अधिकार' },
            { id: 'RECYCLE_BIN', label: `♻️ बैकअप व रीस्टोर केंद्र (${recycleBinItems.length})` },
            { id: 'SECTIONS', label: '🔀 सेक्शन क्रम व सक्रिय/निष्क्रिय स्थिति' },
            { id: 'AD_BANNERS', label: `📢 एड इमेज स्लॉट्स (${adBannersConfig?.items?.length || 0})` },
            { id: 'FOOTER_SOCIAL', label: '🌐 फुटर सोशल मीडिया सेटिंग्स' },
            { id: 'GOOGLESHEET', label: `📊 साइन-अप नागरिक एक्सेल रजिस्टर (${registeredUsers.length})` },
            { id: 'GRIEVANCES', label: `जनसमस्या डेस्क (${pendingComplaints.length})` },
            { id: 'BLOOD', label: `रक्तदान सत्यापन (${activeBloodReqs.length})` },
            { id: 'GAURAV', label: `🏆 बड़नगर के गौरव (${gauravList.length})` },
            { id: 'TEMPLES', label: `🏛️ प्रसिद्ध मंदिर (${temples.length})` },
            { id: 'FOOD', label: `🍽️ प्रसिद्ध खान-पान (${foodShops.length})` },
            { id: 'VOLUNTEERS', label: `🤝 समाज सेवी सूची (${volunteers.length})` },
            { id: 'JOBS', label: `💼 स्व-रोजगार सूची (${jobs.length})` },
            { id: 'FINANCE', label: 'जनसहयोग ऑडिट' },
            { id: 'AUDIT', label: 'सिस्टम ऑडिट लॉग' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab: Admin-Only Google Play Store .AAB / .APK Release Center */}
      {activeTab === 'PLAYSTORE_RELEASE' && (
        <AdminPlayStoreReleasePanel currentUser={currentUser} />
      )}

      {/* Tab: Mobile App Installations Tracker (कितने मोबाइल में ऐप इंस्टॉल है) */}
      {activeTab === 'APP_INSTALLS' && (() => {
        const filteredDevices = (appInstallSummary.devices || []).filter((d) => {
          if (installDeviceFilter === 'MOBILE' && d.deviceType !== 'MOBILE' && d.deviceType !== 'TABLET') {
            return false;
          }
          if (installDeviceFilter === 'ANDROID' && d.os !== 'ANDROID') return false;
          if (installDeviceFilter === 'IOS' && d.os !== 'IOS') return false;
          if (installDeviceFilter === 'DESKTOP' && d.deviceType !== 'DESKTOP') return false;
          if (!installSearchQuery.trim()) return true;
          const q = installSearchQuery.toLowerCase();
          return (
            (d.userName && d.userName.toLowerCase().includes(q)) ||
            (d.userMobile && d.userMobile.includes(q)) ||
            (d.wardLocality && d.wardLocality.toLowerCase().includes(q)) ||
            (d.deviceLabel && d.deviceLabel.toLowerCase().includes(q)) ||
            (d.os && d.os.toLowerCase().includes(q)) ||
            (d.browser && d.browser.toLowerCase().includes(q))
          );
        });

        const formatIstDate = (iso?: string) => {
          if (!iso) return '-';
          try {
            return new Date(iso).toLocaleString('hi-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
          } catch {
            return iso;
          }
        };

        return (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 space-y-5">
            {/* Hero Summary Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-[#1e3a8a] via-indigo-900 to-slate-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-400/20 border border-indigo-300/30 text-indigo-100 text-[11px] font-bold">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>लाइव मोबाइल ऐप इंस्टॉल रिपोर्ट (Unique Devices)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-baseline gap-2 flex-wrap">
                  <span>कुल {appInstallSummary.totalMobileInstalls} मोबाइल में ऐप इंस्टॉल है</span>
                  {appInstallSummary.desktopCount > 0 && (
                    <span className="text-xs font-bold text-indigo-200">
                      (+ {appInstallSummary.desktopCount} डेस्कटॉप / कुल {appInstallSummary.totalInstalls} डिवाइस)
                    </span>
                  )}
                </h2>
                <p className="text-xs text-blue-100/90 max-w-2xl">
                  जब भी कोई नागरिक अपने मोबाइल (Android / iPhone) में ऐप इंस्टॉल करता है या इंस्टॉल की गई ऐप खोलता है, तो उसका यूनीक डिवाइस अपने आप यहाँ जुड़ जाता है (एक ही फोन दोबारा नहीं गिना जाता)।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => loadAppInstalls(true)}
                  disabled={loadingAppInstalls}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAppInstalls ? 'animate-spin' : ''}`} />
                  <span>{loadingAppInstalls ? 'अपडेट हो रहा...' : 'रीफ्रेश करें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadAppInstallsExcelCsv(filteredDevices)}
                  disabled={filteredDevices.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>एक्सेल डाउनलोड ({filteredDevices.length})</span>
                </button>
              </div>
            </div>

            {/* Breakdown Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-[11px] font-bold text-indigo-700">📱 कुल मोबाइल</p>
                <p className="text-2xl font-black text-indigo-950 tabular-nums mt-0.5">
                  {appInstallSummary.totalMobileInstalls}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-[11px] font-bold text-emerald-700">🤖 Android फोन</p>
                <p className="text-2xl font-black text-emerald-950 tabular-nums mt-0.5">
                  {appInstallSummary.androidCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <p className="text-[11px] font-bold text-sky-700">🍎 iPhone / iOS</p>
                <p className="text-2xl font-black text-sky-950 tabular-nums mt-0.5">
                  {appInstallSummary.iosCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-[11px] font-bold text-amber-800">🆕 आज नए इंस्टॉल</p>
                <p className="text-2xl font-black text-amber-950 tabular-nums mt-0.5">
                  {appInstallSummary.installedToday}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200">
                <p className="text-[11px] font-bold text-teal-800">⚡ 24 घंटे में सक्रिय</p>
                <p className="text-2xl font-black text-teal-950 tabular-nums mt-0.5">
                  {appInstallSummary.activeLast24h}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold text-slate-600">💻 डेस्कटॉप / PC</p>
                <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                  {appInstallSummary.desktopCount}
                </p>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `सभी (${appInstallSummary.totalInstalls})` },
                  { id: 'MOBILE', label: `📱 केवल मोबाइल (${appInstallSummary.totalMobileInstalls})` },
                  { id: 'ANDROID', label: `🤖 Android (${appInstallSummary.androidCount})` },
                  { id: 'IOS', label: `🍎 iOS (${appInstallSummary.iosCount})` },
                  { id: 'DESKTOP', label: `💻 डेस्कटॉप (${appInstallSummary.desktopCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInstallDeviceFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      installDeviceFilter === f.id
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={installSearchQuery}
                  onChange={(e) => setInstallSearchQuery(e.target.value)}
                  placeholder="नाम, मोबाइल नं., वार्ड या मॉडल खोजें..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Devices Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">क्र.</th>
                    <th className="py-2.5 px-3">डिवाइस / मॉडल</th>
                    <th className="py-2.5 px-3">नागरिक (लॉगिन विवरण)</th>
                    <th className="py-2.5 px-3">इंस्टॉल दिनांक</th>
                    <th className="py-2.5 px-3">अंतिम सक्रिय</th>
                    <th className="py-2.5 px-3 text-center">बार खोला</th>
                    <th className="py-2.5 px-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDevices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-2">
                          <Smartphone className="w-8 h-8 text-slate-300" />
                          <p className="font-bold text-slate-700">
                            {appInstallSummary.totalInstalls === 0
                              ? 'अभी तक कोई इंस्टॉल डिवाइस रिकॉर्ड नहीं हुआ है।'
                              : 'इस फ़िल्टर / खोज में कोई डिवाइस नहीं मिला।'}
                          </p>
                          <p className="text-[11px] text-slate-500 max-w-md">
                            जैसे ही कोई नागरिक मोबाइल पर &quot;ऐप डाउनलोड / Install App&quot; करेगा या होम स्क्रीन आइकन से ऐप खोलेगा, उसकी गिनती यहाँ तुरंत दिखने लगेगी।
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredDevices.map((d, idx) => (
                      <tr key={d.deviceId} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`p-1.5 rounded-lg shrink-0 ${
                                d.deviceType === 'DESKTOP'
                                  ? 'bg-slate-100 text-slate-700'
                                  : d.os === 'IOS'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {d.deviceType === 'DESKTOP' ? (
                                <Monitor className="w-3.5 h-3.5" />
                              ) : d.deviceType === 'TABLET' ? (
                                <Tablet className="w-3.5 h-3.5" />
                              ) : (
                                <Smartphone className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <div>
                              <p className="font-bold text-slate-900">{d.deviceLabel}</p>
                              <p className="text-[10px] text-slate-500">
                                {d.os} • {d.browser}
                                {d.screenSize ? ` • ${d.screenSize}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          {d.userName || d.userMobile ? (
                            <div>
                              <p className="font-bold text-slate-900">{d.userName || 'पंजीकृत नागरिक'}</p>
                              <p className="text-[11px] text-slate-600">
                                {[d.userMobile ? `📞 ${d.userMobile}` : '', d.wardLocality || '']
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">
                              अतिथि यूजर (बिना लॉगिन)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-700 whitespace-nowrap">
                          {formatIstDate(d.installedAt)}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-700 whitespace-nowrap">
                          {formatIstDate(d.lastActiveAt)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 font-black tabular-nums text-[11px]">
                            {d.openCount || 1}×
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteAppInstallDevice(d.deviceId)}
                            disabled={deletingInstallId === d.deviceId}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                            title="यह डिवाइस रिकॉर्ड हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Tab: Sanstha Sadasya (Individual) & Vyavsayik Sadasya (Business) Admin Excel Register */}
      {activeTab === 'MEMBERSHIP_EXCEL' && (() => {
        const indCount = sansthaMembers.filter((m) => m.type === 'INDIVIDUAL').length;
        const bizCount = sansthaMembers.filter((m) => m.type === 'BUSINESS').length;
        const filteredAdminMembers = sansthaMembers.filter((m) => {
          if (membershipSheetFilter !== 'ALL' && m.type !== membershipSheetFilter) return false;
          if (!membershipSearchQuery.trim()) return true;
          const q = membershipSearchQuery.toLowerCase();
          return (
            (m.fullName && m.fullName.toLowerCase().includes(q)) ||
            (m.work && m.work.toLowerCase().includes(q)) ||
            (m.shopName && m.shopName.toLowerCase().includes(q)) ||
            (m.ownerName && m.ownerName.toLowerCase().includes(q)) ||
            (m.shopAddress && m.shopAddress.toLowerCase().includes(q)) ||
            (m.wardLocality && m.wardLocality.toLowerCase().includes(q)) ||
            (m.mobile && m.mobile.includes(q)) ||
            (m.membershipNumber && m.membershipNumber.toLowerCase().includes(q)) ||
            (m.username && m.username.toLowerCase().includes(q))
          );
        });
        const indFiltered = filteredAdminMembers.filter((m) => m.type === 'INDIVIDUAL');
        const bizFiltered = filteredAdminMembers.filter((m) => m.type === 'BUSINESS');

        return (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 p-5 space-y-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-emerald-100">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-emerald-600 text-white shrink-0 shadow-xs">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    📊 संस्था सदस्य और व्यवसायिक सदस्य — एडमिन एक्सेल रजिस्टर ({sansthaMembers.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    संस्था सदस्य (व्यक्तिगत सदस्य: <strong>{indCount}</strong>) तथा व्यवसायिक सदस्य (दुकान/प्रतिष्ठान:{' '}
                    <strong>{bizCount}</strong>) की अलग-अलग व संयुक्त एक्सेल शीट। किसी भी बटन पर क्लिक कर सीधे Excel (.CSV) फाइल डाउनलोड करें।
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadMembersExcelCsv(sansthaMembers, 'INDIVIDUAL')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>संस्था सदस्य Excel डाउनलोड ({indCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadMembersExcelCsv(sansthaMembers, 'BUSINESS')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>व्यवसायिक सदस्य Excel डाउनलोड ({bizCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadMembersExcelCsv(sansthaMembers, 'ALL')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>संपूर्ण सदस्य Excel डाउनलोड ({sansthaMembers.length})</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMembershipSheetFilter('ALL')}
                  className={`px-3 py-2 rounded-xl transition cursor-pointer ${
                    membershipSheetFilter === 'ALL'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  दोनों एक्सेल शीट एक साथ ({sansthaMembers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMembershipSheetFilter('INDIVIDUAL')}
                  className={`px-3 py-2 rounded-xl transition cursor-pointer ${
                    membershipSheetFilter === 'INDIVIDUAL'
                      ? 'bg-[#1e3a8a] text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  शीट 1: संस्था सदस्य (व्यक्तिगत) ({indCount})
                </button>
                <button
                  type="button"
                  onClick={() => setMembershipSheetFilter('BUSINESS')}
                  className={`px-3 py-2 rounded-xl transition cursor-pointer ${
                    membershipSheetFilter === 'BUSINESS'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  शीट 2: व्यवसायिक सदस्य ({bizCount})
                </button>
              </div>

              <input
                type="text"
                value={membershipSearchQuery}
                onChange={(e) => setMembershipSearchQuery(e.target.value)}
                placeholder="🔍 नाम, दुकान, मोबाइल या सदस्यता क्र. खोजें..."
                className="w-full md:w-72 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* SHEET 1: SANSTHA SADASYA (INDIVIDUAL) */}
            {(membershipSheetFilter === 'ALL' || membershipSheetFilter === 'INDIVIDUAL') && (
              <div className="rounded-2xl border-2 border-blue-200 overflow-hidden bg-white shadow-2xs">
                <div className="bg-gradient-to-r from-[#1e3a8a] to-blue-800 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-amber-300 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-black">
                      शीट 1: संस्था सदस्य (व्यक्तिगत सदस्य) की एक्सेल लिस्ट ({indFiltered.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadMembersExcelCsv(sansthaMembers, 'INDIVIDUAL')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>संस्था सदस्य Excel डाउनलोड</span>
                  </button>
                </div>

                {indFiltered.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    कोई संस्था सदस्य (व्यक्तिगत) सूचीबद्ध नहीं है।
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-blue-50 text-blue-950 font-black border-b-2 border-blue-200 whitespace-nowrap">
                          <th className="py-2.5 px-3 border-r border-blue-200 text-center">क्र.</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">सदस्यता क्र.</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">संस्था सदस्य का नाम</th>
                          <th className="py-2.5 px-3 border-r border-blue-200 bg-amber-50/70">जन्मदिनांक (DOB)</th>
                          <th className="py-2.5 px-3 border-r border-blue-200 bg-blue-100/60">कार्य (Work)</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">मोबाइल नंबर</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">पता / वार्ड</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">यूज़र ID</th>
                          <th className="py-2.5 px-3 border-r border-blue-200 text-center">रक्त समूह</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">ईमेल</th>
                          <th className="py-2.5 px-3 border-r border-blue-200 text-right">शुल्क (₹)</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">UPI / UTR नं.</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">पावती रसीद क्र.</th>
                          <th className="py-2.5 px-3 border-r border-blue-200">पंजीकरण दिनांक</th>
                          {onDeleteMember && <th className="py-2.5 px-3 text-center">कार्रवाई</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {indFiltered.map((m, idx) => (
                          <tr key={m.id} className="hover:bg-blue-50/40 odd:bg-white even:bg-slate-50/60">
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-center text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-black text-[#1e3a8a] whitespace-nowrap">
                              {m.membershipNumber}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap">
                              {m.fullName}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-amber-900 bg-amber-50/40 whitespace-nowrap">
                              {m.dob ? formatDobDisplay(m.dob) : '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-semibold text-blue-950 whitespace-nowrap">
                              {m.work || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-900 whitespace-nowrap">
                              {m.mobile}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 text-slate-700 min-w-[140px]">
                              {m.wardLocality || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-blue-700 font-bold whitespace-nowrap">
                              {m.username ? `@${m.username}` : '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 text-center whitespace-nowrap">
                              {m.bloodGroup || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                              {m.email || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-black text-emerald-700 text-right whitespace-nowrap tabular-nums">
                              ₹{(m.amountPaid || 1100).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-indigo-900 font-bold whitespace-nowrap">
                              {m.utrNumber || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                              {m.receiptNumber || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 text-slate-500 whitespace-nowrap">
                              {m.createdAt ? new Date(m.createdAt).toLocaleDateString('hi-IN') : '-'}
                            </td>
                            {onDeleteMember && (
                              <td className="py-2 px-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onDeleteMember(m.id)}
                                  className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                                >
                                  🗑️ हटाएं
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SHEET 2: VYAVSAYIK SADASYA (BUSINESS) */}
            {(membershipSheetFilter === 'ALL' || membershipSheetFilter === 'BUSINESS') && (
              <div className="rounded-2xl border-2 border-emerald-300 overflow-hidden bg-white shadow-2xs">
                <div className="bg-gradient-to-r from-emerald-800 to-emerald-700 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-amber-300 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-black">
                      शीट 2: व्यवसायिक सदस्य (दुकान / प्रतिष्ठान) की एक्सेल लिस्ट ({bizFiltered.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadMembersExcelCsv(sansthaMembers, 'BUSINESS')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>व्यवसायिक सदस्य Excel डाउनलोड</span>
                  </button>
                </div>

                {bizFiltered.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    कोई व्यवसायिक सदस्य सूचीबद्ध नहीं है।
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-emerald-50 text-emerald-950 font-black border-b-2 border-emerald-200 whitespace-nowrap">
                          <th className="py-2.5 px-3 border-r border-emerald-200 text-center">क्र.</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">सदस्यता क्र.</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">दुकान / प्रतिष्ठान का नाम</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">दुकान मालिक का नाम</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200 bg-amber-50/70">जन्मदिनांक (DOB)</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">दुकान का पता</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">मोबाइल नंबर</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">यूज़र ID</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200 text-right">शुल्क (₹)</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">UPI / UTR नं.</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">पावती रसीद क्र.</th>
                          <th className="py-2.5 px-3 border-r border-emerald-200">पंजीकरण दिनांक</th>
                          {onDeleteMember && <th className="py-2.5 px-3 text-center">कार्रवाई</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {bizFiltered.map((m, idx) => (
                          <tr key={m.id} className="hover:bg-emerald-50/40 odd:bg-white even:bg-slate-50/60">
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-center text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-black text-emerald-800 whitespace-nowrap">
                              {m.membershipNumber}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap">
                              {m.shopName || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-bold text-emerald-950 whitespace-nowrap">
                              {m.ownerName || m.fullName || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-amber-900 bg-amber-50/40 whitespace-nowrap">
                              {m.dob ? formatDobDisplay(m.dob) : '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 text-slate-700 min-w-[150px]">
                              {m.shopAddress || m.wardLocality || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-900 whitespace-nowrap">
                              {m.mobile}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-blue-700 font-bold whitespace-nowrap">
                              {m.username ? `@${m.username}` : '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-black text-emerald-700 text-right whitespace-nowrap tabular-nums">
                              ₹{(m.amountPaid || 6000).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-indigo-900 font-bold whitespace-nowrap">
                              {m.utrNumber || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                              {m.receiptNumber || '-'}
                            </td>
                            <td className="py-2 px-3 border-r border-slate-200 text-slate-500 whitespace-nowrap">
                              {m.createdAt ? new Date(m.createdAt).toLocaleDateString('hi-IN') : '-'}
                            </td>
                            {onDeleteMember && (
                              <td className="py-2 px-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onDeleteMember(m.id)}
                                  className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                                >
                                  🗑️ हटाएं
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Tab: User Promotion & Granular Section Permission Configurator (एडमिन द्वारा किसी भी यूजर को किसी भी सेक्शन के लिए प्रमोट व अधिकार नियंत्रण) */}
      {activeTab === 'USER_PROMOTE' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-indigo-950 via-blue-900 to-slate-900 text-white rounded-2xl p-5 border border-indigo-700 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>सुपर एडमिन विशेषाधिकार नियंत्रण (User Promotion & Granular Permissions)</span>
                </div>
                <h2 className="text-lg font-black tracking-tight">
                  👑 किसी भी यूजर को किसी भी सेक्शन के लिए प्रमोट करें एवं उसके अधिकार तय करें
                </h2>
                <p className="text-xs text-blue-200 leading-relaxed max-w-3xl">
                  यहाँ से एडमिन किसी भी पंजीकृत नागरिक को चुनकर एक या अधिक सेक्शन सौंप सकते हैं और यह तय कर सकते हैं कि प्रमोट किया गया यूजर उस सेक्शन में क्या-क्या कर सकता है — जैसे <strong>➕ नया जोड़ना (Add)</strong>, <strong>✏️ एडिट करना (Edit)</strong>, <strong>🗑️ डिलीट करना (Delete)</strong>, <strong>✅ सत्यापन / स्टेटस बदलना (Verify/Status)</strong> या <strong>📥 रिपोर्ट डाउनलोड करना</strong>।
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={loadSheetConfig}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>यूजर सूची रिफ्रेश करें ({registeredUsers.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Moderation Action Status Banner (Ban / Unban / Delete ID) */}
          {userModerationBanner && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between gap-3 border ${
                userModerationBanner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {userModerationBanner.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{userModerationBanner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setUserModerationBanner(null)}
                className="px-2 py-0.5 rounded-lg bg-white/80 text-[11px] font-bold hover:bg-white cursor-pointer"
              >
                बंद करें
              </button>
            </div>
          )}

          {/* Currently Promoted Users Quick Summary */}
          {registeredUsers.some((u) => u.promotion?.isPromoted) && (
            <div className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-2">
                  <span>🎖️ वर्तमान में प्रमोट किए गए सक्रिय यूजर्स ({registeredUsers.filter((u) => u.promotion?.isPromoted).length})</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {registeredUsers
                  .filter((u) => u.promotion?.isPromoted)
                  .map((u) => {
                    const activeSecs = (u.promotion?.sectionPermissions || []).filter(
                      (s: SectionPermission) => s.enabled
                    );
                    return (
                      <div
                        key={u.id || u.mobile}
                        className="bg-white rounded-xl p-3.5 border border-amber-200 shadow-2xs flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-slate-900">{u.fullName}</p>
                              <p className="text-[11px] font-mono text-blue-700 font-bold">
                                @{u.username || u.id} • {u.mobile}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black">
                              {u.promotion?.promotedTitle || 'सेक्शन प्रभारी'}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {activeSecs.map((sp: SectionPermission) => {
                              const secMeta = PROMOTABLE_SECTIONS.find((s) => s.id === sp.sectionId);
                              const actions = [
                                sp.canAdd && '➕जोड़ना',
                                sp.canEdit && '✏️एडिट',
                                sp.canDelete && '🗑️डिलीट',
                                sp.canVerifyOrStatus && '✅स्टेटस',
                                sp.canExportData && '📥रिपोर्ट',
                              ].filter(Boolean);
                              return (
                                <span
                                  key={sp.sectionId}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-900 text-[10px] font-bold"
                                  title={actions.join(', ')}
                                >
                                  {secMeta?.badge || sp.sectionId} ({actions.length} अधिकार)
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-semibold text-slate-500">
                            {u.promotion?.canAccessAdminPanel
                              ? '🔓 एडमिन पैनल एक्सेस चालू'
                              : '🔒 केवल सेक्शन पेज एक्सेस'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSelectUserForPromotion(u)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer"
                          >
                            अधिकार बदलें
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Main 2-Column Layout: Left = Select User, Right = Configure Section & Action Permissions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: User Picker */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col max-h-[760px]">
              <h3 className="text-sm font-black text-slate-900 mb-1 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>1. प्रमोट करने के लिए यूजर चुनें</span>
              </h3>
              <p className="text-[11px] text-slate-500 mb-3">
                नाम, @यूजर_ID, मोबाइल नंबर या वार्ड से खोजें और क्लिक करें:
              </p>

              <input
                type="text"
                value={promoteSearchQuery}
                onChange={(e) => setPromoteSearchQuery(e.target.value)}
                placeholder="🔍 नाम, @username या मोबाइल नंबर लिखें..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600 mb-2"
              />

              {/* Filter Pills: All / Active / Promoted / Banned */}
              <div className="flex flex-wrap gap-1 mb-3">
                {[
                  { id: 'ALL' as const, label: `सभी (${registeredUsers.length})` },
                  {
                    id: 'ACTIVE' as const,
                    label: `सक्रिय (${registeredUsers.filter((u) => !u.isBanned).length})`,
                  },
                  {
                    id: 'PROMOTED' as const,
                    label: `👑 प्रमोटेड (${registeredUsers.filter((u) => u.promotion?.isPromoted).length})`,
                  },
                  {
                    id: 'BANNED' as const,
                    label: `🚫 बैन (${registeredUsers.filter((u) => Boolean(u.isBanned)).length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setUserFilterMode(f.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                      userFilterMode === f.id
                        ? f.id === 'BANNED'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {registeredUsers
                  .filter((u) => {
                    if (userFilterMode === 'ACTIVE' && u.isBanned) return false;
                    if (userFilterMode === 'PROMOTED' && !u.promotion?.isPromoted) return false;
                    if (userFilterMode === 'BANNED' && !u.isBanned) return false;
                    if (!promoteSearchQuery.trim()) return true;
                    const q = promoteSearchQuery.toLowerCase();
                    return (
                      (u.fullName || '').toLowerCase().includes(q) ||
                      (u.username || '').toLowerCase().includes(q) ||
                      (u.mobile || '').toLowerCase().includes(q) ||
                      (u.wardLocality || '').toLowerCase().includes(q)
                    );
                  })
                  .map((u, idx) => {
                    const isSelected =
                      selectedUserForPromote &&
                      (selectedUserForPromote.id === u.id ||
                        selectedUserForPromote.mobile === u.mobile);
                    const isCurrentlyPromoted = Boolean(u.promotion?.isPromoted);
                    const isUserBanned = Boolean(u.isBanned);
                    const activeSecCount = (u.promotion?.sectionPermissions || []).filter(
                      (p: SectionPermission) => p.enabled
                    ).length;
                    return (
                      <button
                        key={u.id || idx}
                        type="button"
                        onClick={() => handleSelectUserForPromotion(u)}
                        className={`w-full text-left p-3 transition flex items-start justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 border-l-4 border-l-indigo-600'
                            : isUserBanned
                              ? 'bg-rose-50/70 hover:bg-rose-50'
                              : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-slate-900 truncate">
                              {u.fullName}
                            </span>
                            {isUserBanned && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 text-[9px] font-black">
                                🚫 बैन
                              </span>
                            )}
                            {isCurrentlyPromoted && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black">
                                👑 प्रमोटेड ({activeSecCount} सेक्शन)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-blue-700 font-bold mt-0.5">
                            @{u.username || u.id} • {u.mobile}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            📍 {u.wardLocality || 'बड़नगर'}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : isUserBanned
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isSelected ? 'चयनित ✓' : 'चुनें'}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Right Column: Granular Section & Capability Configurator */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              {!selectedUserForPromote ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-black text-slate-800">
                    बाईं ओर की सूची से किसी भी यूजर को चुनें
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    जिस यूजर को आप किसी सेक्शन के लिए प्रमोट करना चाहते हैं या उसके अधिकार (Add, Edit, Delete, Verify/Status) तय करना चाहते हैं, उसके नाम पर क्लिक करें।
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Selected User Info Header */}
                  <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-black">{selectedUserForPromote.fullName}</span>
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 border border-blue-400/30 text-blue-300 font-mono text-xs font-bold">
                          @{selectedUserForPromote.username || selectedUserForPromote.id}
                        </span>
                        <span className="text-xs text-slate-300 font-mono">
                          📞 {selectedUserForPromote.mobile}
                        </span>
                        {selectedUserForPromote.isBanned && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black">
                            🚫 बैन किया हुआ
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        पता/वार्ड: {selectedUserForPromote.wardLocality || 'बड़नगर'} • वर्तमान भूमिका:{' '}
                        <strong className="text-amber-300">
                          {selectedUserForPromote.promotion?.isPromoted
                            ? `${selectedUserForPromote.promotion.promotedTitle || 'प्रमोटेड'} (${selectedUserForPromote.role})`
                            : 'सामान्य नागरिक (CITIZEN)'}
                        </strong>
                      </p>
                      {selectedUserForPromote.isBanned && selectedUserForPromote.bannedReason && (
                        <p className="text-[11px] text-rose-300 font-bold mt-1">
                          बैन कारण: {selectedUserForPromote.bannedReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={promoteIsPromoted}
                          onChange={(e) => setPromoteIsPromoted(e.target.checked)}
                          className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                        />
                        <span className="text-xs font-bold text-amber-300">
                          प्रमोशन सक्रिय (Active)
                        </span>
                      </label>
                      {!isProtectedAdminRow(selectedUserForPromote) && (
                        <>
                          {selectedUserForPromote.isBanned ? (
                            <button
                              type="button"
                              disabled={moderationActionLoading}
                              onClick={() => handleBanToggleUser(selectedUserForPromote, false)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                            >
                              ✅ अनबैन करें
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={moderationActionLoading}
                              onClick={() => {
                                setBanReasonText('');
                                setBanReasonModalUser(selectedUserForPromote);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>ID बैन करें</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={moderationActionLoading}
                            onClick={() => setDeleteConfirmUser(selectedUserForPromote)}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ID डिलीट करें</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Admin Post Privacy Mode Control (पब्लिक / प्राइवेट / हमेशा प्राइवेट) */}
                  {!isProtectedAdminRow(selectedUserForPromote) && (
                    <div className="p-4 rounded-2xl bg-indigo-50/80 border-2 border-indigo-200 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-black text-indigo-950 flex items-center gap-1.5">
                            <Lock className="w-4 h-4 text-indigo-700 shrink-0" />
                            <span>पोस्ट गोपनीयता नियंत्रण (Post Privacy Mode)</span>
                          </div>
                          <p className="text-[11px] text-indigo-800 mt-0.5">
                            प्राइवेट करने पर यूज़र की पोस्ट केवल उससे जुड़े हुए मित्र व एडमिन देख सकेंगे। "हमेशा प्राइवेट" करने पर यूज़र कभी पब्लिक पोस्ट नहीं कर सकेगा।
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-[11px] font-black text-indigo-900">
                          वर्तमान:{' '}
                          {(selectedUserForPromote.postPrivacyMode || 'PUBLIC') === 'ALWAYS_PRIVATE'
                            ? '🔐 हमेशा प्राइवेट'
                            : (selectedUserForPromote.postPrivacyMode || 'PUBLIC') === 'PRIVATE'
                            ? '🔒 प्राइवेट मोड'
                            : '🌐 पब्लिक (सामान्य)'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            {
                              mode: 'PUBLIC' as const,
                              label: '🌐 पब्लिक (सामान्य)',
                              desc: 'यूज़र पब्लिक व प्राइवेट दोनों पोस्ट कर सकता है',
                              activeCls: 'bg-emerald-600 text-white border-emerald-700',
                            },
                            {
                              mode: 'PRIVATE' as const,
                              label: '🔒 प्राइवेट मोड',
                              desc: 'एडमिन के पब्लिक करने तक सभी पोस्ट प्राइवेट रहेंगी',
                              activeCls: 'bg-indigo-700 text-white border-indigo-800',
                            },
                            {
                              mode: 'ALWAYS_PRIVATE' as const,
                              label: '🔐 हमेशा प्राइवेट (लॉक)',
                              desc: 'यूज़र कभी भी पब्लिक पोस्ट नहीं कर सकेगा',
                              activeCls: 'bg-rose-700 text-white border-rose-800',
                            },
                          ]
                        ).map((opt) => {
                          const currentMode = selectedUserForPromote.postPrivacyMode || 'PUBLIC';
                          const isSelected = currentMode === opt.mode;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              disabled={Boolean(privacyUpdatingUserId)}
                              onClick={() => handleSetUserPostPrivacy(selectedUserForPromote, opt.mode)}
                              className={`p-2.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-50 ${
                                isSelected
                                  ? `${opt.activeCls} shadow-xs`
                                  : 'bg-white hover:bg-indigo-50 text-slate-800 border-slate-300'
                              }`}
                            >
                              <div className="text-xs font-black">{opt.label}</div>
                              <div
                                className={`text-[10px] mt-0.5 ${
                                  isSelected ? 'text-white/90' : 'text-slate-500'
                                }`}
                              >
                                {opt.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 2: User Name Edit, Role Title & Admin Console Access */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-black text-slate-800 mb-1">
                        1. प्रोफाइल नाम (बदलने पर इस प्रोफाइल से जुड़ी सभी पोस्ट, कमेंट व फीडबैक में नाम स्वतः बदलेगा)
                      </label>
                      <input
                        type="text"
                        value={promoteUserFullName}
                        onChange={(e) => setPromoteUserFullName(e.target.value)}
                        placeholder="नागरिक का पूरा नाम..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-800 mb-1">
                        2. प्रमोशन पदनाम / बैज (Promoted Title)
                      </label>
                      <input
                        type="text"
                        value={promoteTitle}
                        onChange={(e) => setPromoteTitle(e.target.value)}
                        placeholder="जैसे: जनसमस्या प्रभारी, रक्तदान समन्वयक, समाचार संपादक..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {[
                          'सेक्शन प्रभारी',
                          'जनसमस्या समन्वयक',
                          'रक्तदान प्रभारी',
                          'समाचार संपादक',
                          'मंडी भाव प्रभारी',
                          'संस्कृति व मंदिर प्रभारी',
                          'व्यापार निर्देशिका प्रभारी',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setPromoteTitle(preset)}
                            className="px-2 py-0.5 rounded-md bg-white hover:bg-indigo-50 border border-slate-300 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-xs font-black text-slate-800">
                        3. एडमिन कंट्रोल रूम व भूमिका सेटिंग
                      </label>
                      <select
                        value={promoteRole}
                        onChange={(e) => setPromoteRole(e.target.value as AppRole)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                      >
                        <option value="MAIN_ADMIN">सेक्शन एडमिन / प्रमोटर (MAIN_ADMIN)</option>
                        <option value="PUBLIC_GRIEVANCE_ADMIN">लोक शिकायत एडमिन (PUBLIC_GRIEVANCE_ADMIN)</option>
                        <option value="BLOOD_DONATION_ADMIN">रक्तदान एडमिन (BLOOD_DONATION_ADMIN)</option>
                        <option value="DONATION_CAMPAIGN_ADMIN">जनसहयोग एडमिन (DONATION_CAMPAIGN_ADMIN)</option>
                        <option value="SUPER_ADMIN">पूर्ण सुपर एडमिन (SUPER_ADMIN)</option>
                      </select>

                      <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={promoteCanAccessAdminPanel}
                          onChange={(e) => setPromoteCanAccessAdminPanel(e.target.checked)}
                          className="w-4 h-4 mt-0.5 accent-indigo-600 rounded cursor-pointer"
                        />
                        <div className="text-[11px] leading-snug">
                          <span className="font-black text-slate-900 block">
                            🛡️ एडमिन कंट्रोल पैनल (Admin Console) खोलने की अनुमति दें
                          </span>
                          <span className="text-slate-500">
                            चालू करने पर यूजर ऊपर दिए गए शील्ड बटन से एडमिन पैनल भी खोल सकेगा। बंद रखने पर यूजर सीधे संबंधित सेक्शन पेज पर जाकर ही अपने अधिकारों का उपयोग करेगा।
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Step 4: Section-by-Section Granular Permission Matrix */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                          4. सेक्शन चुनें और तय करें कि यूजर उस सेक्शन में क्या-क्या कर सकता है:
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          जिस सेक्शन के लिए प्रमोट करना है उस पर टिक लगाएं और उसके अंदर के अधिकार (Add / Edit / Delete / Verify / Export) चुनें:
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSelectAllSectionsForPromote(true, false)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold cursor-pointer"
                        >
                          ✓ सभी 15 सेक्शन चुनें
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectAllSectionsForPromote(true, true)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold cursor-pointer"
                        >
                          ⚡ सभी सेक्शन + पूर्ण अधिकार
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectAllSectionsForPromote(false, false)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          ✕ सभी अनचेक करें
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 max-h-[480px] overflow-y-auto pr-1">
                      {PROMOTABLE_SECTIONS.map((sec) => {
                        const perm = promoteSectionMap[sec.id] || {
                          sectionId: sec.id,
                          enabled: false,
                          canAdd: true,
                          canEdit: true,
                          canDelete: false,
                          canVerifyOrStatus: true,
                          canExportData: false,
                        };
                        return (
                          <div
                            key={sec.id}
                            className={`rounded-xl border p-3.5 transition ${
                              perm.enabled
                                ? 'bg-indigo-50/40 border-indigo-400 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200 opacity-80'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={perm.enabled}
                                  onChange={() => handleToggleSectionEnabled(sec.id)}
                                  className="w-4 h-4 mt-0.5 accent-indigo-600 rounded cursor-pointer"
                                />
                                <div>
                                  <span className="text-xs font-black text-slate-900">
                                    {sec.label}
                                  </span>
                                  <p className="text-[11px] text-slate-500">{sec.desc}</p>
                                </div>
                              </label>

                              {perm.enabled && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleSetAllCapabilitiesForSection(sec.id, true)}
                                    className="px-2 py-0.5 rounded bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[10px] font-bold cursor-pointer"
                                  >
                                    सभी अधिकार दें
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSetAllCapabilitiesForSection(sec.id, false)}
                                    className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer"
                                  >
                                    केवल देखें
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Granular Capabilities Checkboxes */}
                            {perm.enabled && (
                              <div className="mt-3 pt-2.5 border-t border-indigo-200/70 grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {[
                                  {
                                    key: 'canAdd' as const,
                                    label: '➕ नया जोड़ना (Add)',
                                    sub: 'नई पोस्ट/जानकारी जोड़ सके',
                                    color: 'emerald',
                                  },
                                  {
                                    key: 'canEdit' as const,
                                    label: '✏️ एडिट/सुधार (Edit)',
                                    sub: 'मौजूदा डेटा अपडेट कर सके',
                                    color: 'blue',
                                  },
                                  {
                                    key: 'canVerifyOrStatus' as const,
                                    label: '✅ स्टेटस/सत्यापन',
                                    sub: 'शिकायत/रक्त/मंडी स्टेटस बदले',
                                    color: 'amber',
                                  },
                                  {
                                    key: 'canDelete' as const,
                                    label: '🗑️ डिलीट (Delete)',
                                    sub: 'पोस्ट या एंट्री हटा सके',
                                    color: 'red',
                                  },
                                  {
                                    key: 'canExportData' as const,
                                    label: '📥 रिपोर्ट/Excel',
                                    sub: 'डेटा सूची देख व डाउनलोड करे',
                                    color: 'purple',
                                  },
                                ].map((cap) => {
                                  const active = Boolean(perm[cap.key]);
                                  return (
                                    <label
                                      key={cap.key}
                                      className={`flex items-start gap-2 p-2 rounded-lg border text-left cursor-pointer transition ${
                                        active
                                          ? 'bg-white border-indigo-500 shadow-2xs'
                                          : 'bg-white/50 border-slate-200 text-slate-400'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={active}
                                        onChange={() =>
                                          handleToggleSectionCapability(sec.id, cap.key)
                                        }
                                        className="w-3.5 h-3.5 mt-0.5 accent-indigo-600 rounded cursor-pointer"
                                      />
                                      <div className="leading-tight">
                                        <span
                                          className={`text-[11px] font-black block ${
                                            active ? 'text-slate-900' : 'text-slate-500'
                                          }`}
                                        >
                                          {cap.label}
                                        </span>
                                        <span className="text-[9px] text-slate-500 block mt-0.5">
                                          {cap.sub}
                                        </span>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Status Feedback Message */}
                  {promotionStatusMsg && (
                    <div
                      className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        promotionStatusMsg.type === 'success'
                          ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
                          : 'bg-red-50 border border-red-300 text-red-900'
                      }`}
                    >
                      {promotionStatusMsg.type === 'success' ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                      <span>{promotionStatusMsg.text}</span>
                    </div>
                  )}

                  {/* Save, Revoke, Ban & Delete ID Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedUserForPromote.promotion?.isPromoted && (
                        <button
                          type="button"
                          disabled={savingPromotion}
                          onClick={() => handleSaveUserPromotion(false)}
                          className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          प्रमोशन वापस लें (Demote)
                        </button>
                      )}
                      {!isProtectedAdminRow(selectedUserForPromote) && (
                        <>
                          {selectedUserForPromote.isBanned ? (
                            <button
                              type="button"
                              disabled={moderationActionLoading}
                              onClick={() => handleBanToggleUser(selectedUserForPromote, false)}
                              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                            >
                              ✅ अनबैन करें
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={moderationActionLoading}
                              onClick={() => {
                                setBanReasonText('');
                                setBanReasonModalUser(selectedUserForPromote);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>ID बैन करें</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={moderationActionLoading}
                            onClick={() => setDeleteConfirmUser(selectedUserForPromote)}
                            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ID स्थायी डिलीट करें</span>
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={savingPromotion}
                      onClick={() => handleSaveUserPromotion(promoteIsPromoted)}
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {savingPromotion
                          ? 'अधिकार सुरक्षित हो रहे हैं...'
                          : `👑 ${selectedUserForPromote.fullName} के प्रमोशन व सेक्शन अधिकार लागू करें`}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Super Admin Section Reordering (ऊपर-नीचे / आगे-पीछे) एवं सक्रिय / निष्क्रिय स्थिति */}
      {activeTab === 'SECTIONS' && (
        <div className="bg-white rounded-2xl border-2 border-amber-400 p-5 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-orange-600" />
                <span>सुपर एडमिन सेक्शन नियंत्रण: क्रम (Order) एवं सक्रिय / निष्क्रिय स्थिति (Visibility)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                यहाँ से आप किसी भी सेक्शन को सार्वजनिक रूप से 🟢 सक्रिय (दिखेगा) अथवा 🔴 निष्क्रिय (छुपा हुआ) कर सकते हैं, तथा आगे-पीछे व ऊपर-नीचे क्रम व्यवस्थित कर सकते हैं।
              </p>
            </div>
            {onUpdateLayoutOrder && (
              <button
                type="button"
                onClick={() => onUpdateLayoutOrder({ reset: true })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>डिफ़ॉल्ट क्रम रीसेट करें</span>
              </button>
            )}
          </div>

          {/* 0. Right-Side 3-Line Menu Drawer, Search, Messenger & Favorites Admin Adjuster */}
          {(() => {
            const rm = rightMenuConfig || DEFAULT_RIGHT_MENU_CONFIG;
            const sb = searchBarConfig || DEFAULT_HOME_SEARCH_BAR_CONFIG;
            const patchRightMenu = (partial: Partial<RightMenuDrawerConfig>) => {
              if (!onUpdateLayoutOrder) return;
              void onUpdateLayoutOrder({
                rightMenuConfig: {
                  ...rm,
                  ...partial,
                  updatedAt: new Date().toISOString(),
                },
              });
            };
            const patchSearchBar = (partial: Partial<HomeSearchBarConfig>) => {
              if (!onUpdateLayoutOrder) return;
              void onUpdateLayoutOrder({
                searchBarConfig: {
                  ...sb,
                  ...partial,
                  updatedAt: new Date().toISOString(),
                },
              });
            };
            const blockMeta: Record<
              RightMenuBlockId,
              {
                defaultLabel: string;
                showKey: keyof RightMenuDrawerConfig;
                titleKey: keyof RightMenuDrawerConfig;
                badge: string;
              }
            > = {
              search: {
                defaultLabel: '🔍 संपूर्ण ऐप सर्च बार',
                showKey: 'showSearch',
                titleKey: 'searchTitle',
                badge: 'सर्च',
              },
              profile: {
                defaultLabel: '👤 मेरी प्रोफाइल कार्ड',
                showKey: 'showProfile',
                titleKey: 'profileTitle',
                badge: 'प्रोफाइल',
              },
              view_mode: {
                defaultLabel: '📱/💻 मोबाइल व डेस्कटॉप वर्जन स्विच',
                showKey: 'showViewMode',
                titleKey: 'viewModeTitle',
                badge: 'व्यू मोड',
              },
              messenger: {
                defaultLabel: '💬 मैसेंजर (किसी भी प्रोफाइल से चैट)',
                showKey: 'showMessenger',
                titleKey: 'messengerTitle',
                badge: 'मैसेंजर',
              },
              ai_hub: {
                defaultLabel: '✨ बड़नगर AI हब (चैट, लाइव वॉइस, सर्च व मैप्स)',
                showKey: 'showAiHub',
                titleKey: 'aiHubTitle',
                badge: 'AI हब',
              },
              favorites: {
                defaultLabel: '⭐ फेवरेट सेक्शन बॉक्स',
                showKey: 'showFavorites',
                titleKey: 'favoritesTitle',
                badge: 'फेवरेट',
              },
            };

            return (
              <div className="bg-indigo-50/60 rounded-2xl p-4 sm:p-5 border-2 border-indigo-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-indigo-200/80">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#1e3a8a] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Menu className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        ☰ तीन लकीर मेनू (प्रोफाइल, डेस्कटॉप/मोबाइल, मैसेंजर, AI हब, सर्च व फेवरेट) एडमिन सेटिंग्स
                      </h3>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        दाईं ओर ऊपर तीन लकीर मेनू के सभी विकल्पों (बड़नगर AI हब सहित) का क्रम, नाम, सक्रियता और फेवरेट सेक्शन यहाँ से नियंत्रित करें।
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => patchRightMenu({ enabled: !rm.enabled })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                        rm.enabled
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                    >
                      {rm.enabled ? '🟢 तीन लकीर मेनू चालू' : '🔴 तीन लकीर मेनू बंद'}
                    </button>
                    <button
                      type="button"
                      onClick={() => patchRightMenu({ ...DEFAULT_RIGHT_MENU_CONFIG })}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>मेनू रीसेट</span>
                    </button>
                  </div>
                </div>

                {/* Drawer Title + Search Placeholder */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-white rounded-xl p-3 border border-indigo-100 space-y-1.5">
                    <label className="text-[11px] font-black text-slate-700 block">
                      तीन लकीर मेनू का शीर्षक (Drawer Title)
                    </label>
                    <input
                      type="text"
                      value={rm.menuTitle}
                      onChange={(e) => patchRightMenu({ menuTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
                      placeholder="मेनू एवं त्वरित विकल्प"
                    />
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-indigo-100 space-y-1.5">
                    <label className="text-[11px] font-black text-slate-700 block">
                      मेनू सर्च बार प्लेसहोल्डर (Search Hint Text)
                    </label>
                    <input
                      type="text"
                      value={sb.placeholder}
                      onChange={(e) => patchSearchBar({ placeholder: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
                      placeholder="पूरी ऐप में कुछ भी खोजें..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Block Ordering & Visibility */}
                  <div className="bg-white rounded-2xl p-3.5 border border-indigo-100 space-y-2.5">
                    <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                      <span>मेनू विकल्पों का क्रम (⬆️/⬇️), नाम एवं सक्रियता</span>
                    </h4>
                    <div className="space-y-2">
                      {rm.itemOrder.map((blockId, idx) => {
                        const meta = blockMeta[blockId];
                        if (!meta) return null;
                        const isVisible = Boolean(rm[meta.showKey]);
                        const customTitle = String(rm[meta.titleKey] || '');
                        return (
                          <div
                            key={blockId}
                            className={`p-2.5 rounded-xl border space-y-2 ${
                              isVisible ? 'bg-slate-50 border-slate-200' : 'bg-rose-50/60 border-rose-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-900 text-[11px] font-black flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="text-xs font-black text-slate-900 truncate">
                                  {meta.defaultLabel}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchRightMenu({ [meta.showKey]: !isVisible } as Partial<RightMenuDrawerConfig>)
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold text-white cursor-pointer ${
                                    isVisible
                                      ? 'bg-emerald-600 hover:bg-emerald-700'
                                      : 'bg-rose-600 hover:bg-rose-700'
                                  }`}
                                >
                                  {isVisible ? '🟢 चालू' : '🔴 छुपा'}
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => {
                                    if (idx === 0) return;
                                    const next = [...rm.itemOrder];
                                    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                    patchRightMenu({ itemOrder: next });
                                  }}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-600 hover:text-white disabled:opacity-30 cursor-pointer"
                                  title="ऊपर करें"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === rm.itemOrder.length - 1}
                                  onClick={() => {
                                    if (idx === rm.itemOrder.length - 1) return;
                                    const next = [...rm.itemOrder];
                                    [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                    patchRightMenu({ itemOrder: next });
                                  }}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-600 hover:text-white disabled:opacity-30 cursor-pointer"
                                  title="नीचे करें"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={customTitle}
                              onChange={(e) =>
                                patchRightMenu({
                                  [meta.titleKey]: e.target.value,
                                } as Partial<RightMenuDrawerConfig>)
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] focus:outline-none focus:border-indigo-500"
                              placeholder={`${meta.badge} का कस्टम नाम...`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Favorites Admin Control */}
                  <div className="bg-white rounded-2xl p-3.5 border border-amber-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                        <span>फेवरेट सेक्शन नियंत्रण (डिफ़ॉल्ट सूची व यूजर अनुमति)</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          patchRightMenu({
                            allowUserCustomFavorites: !rm.allowUserCustomFavorites,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                          rm.allowUserCustomFavorites
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {rm.allowUserCustomFavorites
                          ? '✅ यूजर स्वयं फेवरेट बदल सकते हैं'
                          : '🔒 केवल एडमिन फेवरेट दिखेंगे'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-amber-50/70 px-3 py-2 rounded-xl border border-amber-200 text-[11px]">
                      <span className="font-bold text-slate-700">अधिकतम फेवरेट स्लॉट्स (Max Limit):</span>
                      <div className="flex items-center gap-1.5">
                        {[4, 6, 8, 10, 12].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => patchRightMenu({ maxFavorites: num })}
                            className={`w-7 h-7 rounded-lg text-xs font-black cursor-pointer transition ${
                              rm.maxFavorites === num
                                ? 'bg-amber-600 text-white shadow-2xs'
                                : 'bg-white border border-amber-200 text-slate-700 hover:bg-amber-100'
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Selected Default Favorites Order */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-600">
                        चुने गए डिफ़ॉल्ट फेवरेट सेक्शन ({rm.defaultFavoriteSections.length}) — क्रम बदलें:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rm.defaultFavoriteSections.map((secId, idx) => {
                          const info = ALL_FAVORITABLE_SECTIONS.find((s) => s.id === secId);
                          return (
                            <div
                              key={secId}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-100 border border-amber-300 text-[11px] font-bold text-amber-950"
                            >
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  if (idx === 0) return;
                                  const next = [...rm.defaultFavoriteSections];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  patchRightMenu({ defaultFavoriteSections: next });
                                }}
                                className="hover:text-blue-700 disabled:opacity-30 cursor-pointer"
                                title="बाएँ करें"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <span>
                                {info ? `${info.emoji} ${info.label}` : secId}
                              </span>
                              <button
                                type="button"
                                disabled={idx === rm.defaultFavoriteSections.length - 1}
                                onClick={() => {
                                  if (idx === rm.defaultFavoriteSections.length - 1) return;
                                  const next = [...rm.defaultFavoriteSections];
                                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                  patchRightMenu({ defaultFavoriteSections: next });
                                }}
                                className="hover:text-blue-700 disabled:opacity-30 cursor-pointer"
                                title="दाएँ करें"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  patchRightMenu({
                                    defaultFavoriteSections: rm.defaultFavoriteSections.filter(
                                      (id) => id !== secId
                                    ),
                                  })
                                }
                                className="text-rose-700 hover:text-rose-900 cursor-pointer ml-0.5"
                                title="हटाएँ"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* All Available Sections to Toggle into Default Favorites */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-600">
                        सभी सेक्शन (फेवरेट में जोड़ने या हटाने के लिए क्लिक करें):
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                        {ALL_FAVORITABLE_SECTIONS.map((sec) => {
                          const isFav = rm.defaultFavoriteSections.includes(sec.id);
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => {
                                const next = isFav
                                  ? rm.defaultFavoriteSections.filter((id) => id !== sec.id)
                                  : [...rm.defaultFavoriteSections, sec.id];
                                patchRightMenu({ defaultFavoriteSections: next });
                              }}
                              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-left text-[11px] font-bold transition cursor-pointer ${
                                isFav
                                  ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-amber-50 text-slate-800 border-slate-200'
                              }`}
                            >
                              <span className="truncate">
                                {sec.emoji} {sec.label}
                              </span>
                              {isFav ? (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 1. Home Page Vertical Sections */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                1. होम पेज के मुख्य सेक्शन (ऊपर ⬆️ / नीचे ⬇️ एवं सक्रिय/निष्क्रिय करें)
              </h3>
              <div className="space-y-2">
                {(() => {
                  const visibleHomeSections = homeSectionOrder.filter(
                    (id) => id !== 'global_search' && id !== 'citizen_strip' && id !== 'social_feed'
                  );
                  const hiddenHomeSections = homeSectionOrder.filter(
                    (id) => !visibleHomeSections.includes(id)
                  );
                  const labels: Record<string, string> = {
                    hero: 'मुख्य स्वागत बैनर (अपना बड़नगर, अपना परिवार)',
                    stories: 'नागरिक फोटो स्टोरी सेक्शन (Stories)',
                    posts_banner: 'बड़नगर उपयोगी (मुख्य नागरिक सेवाएँ) बैनर',
                    social_feed: 'सोशल हलचल (होम पेज लाइव पोस्ट फीड)',
                    services_grid: 'मुख्य नागरिक सेवाएँ (बड़नगर उपयोगी कार्ड्स)',
                  };
                  return visibleHomeSections.map((secId, idx) => {
                    const isSecDisabled = (disabledSections || []).includes(secId);
                    return (
                      <div
                        key={secId}
                        className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border text-xs shadow-2xs ${
                          isSecDisabled ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="inline-block w-6 h-6 rounded-lg bg-blue-100 text-blue-900 text-center font-mono text-xs leading-6">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{labels[secId] || secId}</p>
                            <p className="text-[11px] text-slate-500">
                              {isSecDisabled ? '🔴 जनता के लिए छुपा हुआ (निष्क्रिय)' : '🟢 जनता के लिए दृश्यमान (सक्रिय)'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!onUpdateLayoutOrder) return;
                              const next = isSecDisabled
                                ? (disabledSections || []).filter((id) => id !== secId)
                                : [...(disabledSections || []), secId];
                              onUpdateLayoutOrder({ disabledSections: next });
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                              isSecDisabled
                                ? 'bg-rose-600 text-white hover:bg-rose-700'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {isSecDisabled ? '🔴 निष्क्रिय' : '🟢 सक्रिय'}
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              if (!onUpdateLayoutOrder || idx === 0) return;
                              const nextVisible = [...visibleHomeSections];
                              [nextVisible[idx - 1], nextVisible[idx]] = [nextVisible[idx], nextVisible[idx - 1]];
                              onUpdateLayoutOrder({
                                homeSectionOrder: [...nextVisible, ...hiddenHomeSections],
                              });
                            }}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-800 font-bold text-xs disabled:opacity-30 cursor-pointer flex items-center gap-1"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === visibleHomeSections.length - 1}
                            onClick={() => {
                              if (!onUpdateLayoutOrder || idx === visibleHomeSections.length - 1) return;
                              const nextVisible = [...visibleHomeSections];
                              [nextVisible[idx + 1], nextVisible[idx]] = [nextVisible[idx], nextVisible[idx + 1]];
                              onUpdateLayoutOrder({
                                homeSectionOrder: [...nextVisible, ...hiddenHomeSections],
                              });
                            }}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-800 font-bold text-xs disabled:opacity-30 cursor-pointer flex items-center gap-1"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* 2. Top Nav & 15 Services */}
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    2. टॉप मेनू बार (लेफ्ट-राइट लाइन) के सेक्शन — क्रम बदलें व नाम हाइड/दिखाएं
                  </h3>
                  {hiddenHeaderNavIds.length > 0 && (
                    <span className="text-[11px] font-bold text-rose-700 tabular-nums">
                      {hiddenHeaderNavIds.length} सेक्शन नाम हाइड हैं
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {headerNavOrder.map((tabId, idx) => {
                    const navLabels: Record<string, string> = {
                      home: 'होम',
                      posts: 'बड़नगर उपयोगी',
                      notifications: 'सूचनाएं',
                      membership: 'संस्था सदस्यता',
                      newspapers: 'बड़नगर अखबार',
                      famous: 'बड़नगर प्रसिद्ध (मंदिर व खान-पान)',
                      transport: 'बस व ट्रेन समय सारणी',
                      avashyakta: 'आवश्यकता (कारीगर व सेवाएँ)',
                      'about-sanstha': 'संस्था के बारे में',
                      complaints: 'जनसमस्या',
                      blood: 'रक्तदान',
                      sahyog: 'जनसहयोग (Donation)',
                      directory: 'बाजार',
                      news: 'बड़नगर अपडेट',
                      hospitals: 'अस्पताल और क्लिनिक',
                      contacts: 'जरूरी संपर्क',
                      polls: 'पोल',
                      more: 'अन्य सेवाएँ',
                    };
                    const isHiddenInLine = hiddenHeaderNavIds.includes(tabId);
                    return (
                      <div
                        key={tabId}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs shadow-2xs transition ${
                          isHiddenInLine
                            ? 'bg-rose-50/90 border-rose-300'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            if (!onUpdateLayoutOrder || idx === 0) return;
                            const next = [...headerNavOrder];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            onUpdateLayoutOrder({ headerNavOrder: next });
                          }}
                          className="p-1 rounded bg-slate-100 hover:bg-blue-600 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="बाएं करें"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className={`font-bold ${
                            isHiddenInLine ? 'text-rose-800 line-through' : 'text-slate-900'
                          }`}
                        >
                          {idx + 1}. {navLabels[tabId] || tabId}
                        </span>
                        <button
                          type="button"
                          disabled={idx === headerNavOrder.length - 1}
                          onClick={() => {
                            if (!onUpdateLayoutOrder || idx === headerNavOrder.length - 1) return;
                            const next = [...headerNavOrder];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            onUpdateLayoutOrder({ headerNavOrder: next });
                          }}
                          className="p-1 rounded bg-slate-100 hover:bg-blue-600 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="दाएं करें"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        {onToggleHeaderNavHidden && (
                          <button
                            type="button"
                            onClick={() => onToggleHeaderNavHidden(tabId)}
                            className={`ml-0.5 px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                              isHiddenInLine
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : 'bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800'
                            }`}
                            title={
                              isHiddenInLine
                                ? 'लेफ्ट-राइट लाइन में वापस दिखाएं'
                                : 'लेफ्ट-राइट लाइन से इस सेक्शन नाम को हाइड करें'
                            }
                          >
                            {isHiddenInLine ? (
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
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    3. सभी 15 नागरिक सेवा सेक्शन (सक्रिय / निष्क्रिय एवं क्रम नियंत्रण)
                  </h3>
                  <span className="text-[11px] text-slate-500 font-bold">
                    कुल {serviceCardsOrder.length} सेक्शन
                  </span>
                </div>
                <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                  {serviceCardsOrder.map((svcId, idx) => {
                    const svcLabels: Record<string, string> = {
                      posts: 'बड़नगर उपयोगी (मुख्य नागरिक सेवाएँ)',
                      rentals: 'किराया व प्रॉपर्टी',
                      membership: 'संस्था सदस्यता',
                      newspapers: 'बड़नगर अखबार',
                      famous: 'बड़नगर प्रसिद्ध (मंदिर व खान-पान)',
                      transport: 'बस व ट्रेन समय सारणी',
                      avashyakta: 'आवश्यकता (कारीगर व सेवाएँ)',
                      'about-sanstha': 'संस्था के बारे में',
                      blood: 'रक्तदान एवं आपातकालीन',
                      complaints: 'जनसमस्या समाधान',
                      sahyog: 'जनसहयोग (Donation)',
                      directory: 'स्थानीय बाजार व व्यापार',
                      hospitals: 'बड़नगर अस्पताल व डॉक्टर',
                      contacts: 'जरूरी संपर्क एवं हेल्पलाइन',
                      news: 'बड़नगर अपडेट (मंडी भाव सहित)',
                      assistance: 'जरूरतमंदों की सहायता',
                      jobs: 'स्व-रोजगार एवं कार्य',
                      polls: 'जनता की राय व पोल',
                      volunteers: 'समाज सेवी बनें',
                      notifications: 'सूचनाएं व अलर्ट',
                    };
                    const isCardDisabled = (disabledSections || []).includes(svcId);
                    return (
                      <div
                        key={svcId}
                        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs shadow-2xs transition ${
                          isCardDisabled ? 'bg-rose-50/80 border-rose-200' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {idx + 1}. {svcLabels[svcId] || svcId}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Active / Inactive Toggle Button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (!onUpdateLayoutOrder) return;
                              const next = isCardDisabled
                                ? (disabledSections || []).filter((id) => id !== svcId)
                                : [...(disabledSections || []), svcId];
                              onUpdateLayoutOrder({ disabledSections: next });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                              isCardDisabled
                                ? 'bg-rose-600 text-white hover:bg-rose-700'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                            title={isCardDisabled ? 'जनता को दिखाने के लिए सक्रिय करें' : 'जनता से छुपाने के लिए निष्क्रिय करें'}
                          >
                            {isCardDisabled ? '🔴 निष्क्रिय (Hidden)' : '🟢 सक्रिय (Active)'}
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              if (!onUpdateLayoutOrder || idx === 0) return;
                              const next = [...serviceCardsOrder];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              onUpdateLayoutOrder({ serviceCardsOrder: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-orange-600 hover:text-white text-slate-800 font-bold text-[11px] disabled:opacity-30 cursor-pointer"
                          >
                            ⬅️ आगे
                          </button>
                          <button
                            type="button"
                            disabled={idx === serviceCardsOrder.length - 1}
                            onClick={() => {
                              if (!onUpdateLayoutOrder || idx === serviceCardsOrder.length - 1) return;
                              const next = [...serviceCardsOrder];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              onUpdateLayoutOrder({ serviceCardsOrder: next });
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-orange-600 hover:text-white text-slate-800 font-bold text-[11px] disabled:opacity-30 cursor-pointer"
                          >
                            पीछे ➡️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Footer Social Media Follow Settings inside Sections Settings */}
          {onUpdateFooterSocialConfig && (
            <div className="pt-4 border-t border-slate-200">
              <AdminSocialLinksEditor
                config={footerSocialConfig}
                onSaveConfig={onUpdateFooterSocialConfig}
              />
            </div>
          )}
        </div>
      )}

      {/* Tab: Dedicated Ad Image Banners Manager */}
      {activeTab === 'AD_BANNERS' && onUpdateAdBannersConfig && (
        <AdminAdBannersManager
          config={adBannersConfig}
          onUpdateConfig={onUpdateAdBannersConfig}
        />
      )}

      {/* Tab: Dedicated Footer Social Media Follow Settings */}
      {activeTab === 'FOOTER_SOCIAL' && onUpdateFooterSocialConfig && (
        <AdminSocialLinksEditor
          config={footerSocialConfig}
          onSaveConfig={onUpdateFooterSocialConfig}
        />
      )}

      {/* Tab: Deleted Data Backup & Restore Center (डिलीटेड डेटा बैकअप व रीस्टोर केंद्र) */}
      {activeTab === 'RECYCLE_BIN' && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-5 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span className="p-1.5 bg-emerald-100 text-emerald-800 rounded-xl">♻️</span>
                <span>डिलीटेड डेटा बैकअप व रीस्टोर केंद्र (Permanent Recycle Bin)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                एडमिन द्वारा किसी भी सेक्शन से हटाई गई प्रत्येक प्रविष्टि (पोस्ट, स्टोरी, समाचार, देव दर्शन, अस्पताल, वाहन समय सारणी, रक्तदान, जनसहयोग, पोल, राय, रोजगार, दुकान, किराया, अखबार, यूज़र खाता, कस्टम सेक्शन आदि) यहाँ स्थायी रूप से सुरक्षित रहती है। एडमिन कभी भी 'रीस्टोर करें' दबाकर उसे वापस ला सकते हैं।
              </p>
            </div>
            <button
              type="button"
              onClick={loadRecycleBin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRecycleBin ? 'animate-spin' : ''}`} />
              <span>रिफ्रेश करें</span>
            </button>
          </div>

          {/* Search & Dynamic Filter Bar (Covers ALL 34 Deleted Entity Types) */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex-1 min-w-[220px]">
              <input
                type="text"
                placeholder="शीर्षक, विवरण या सेक्शन के नाम से खोजें..."
                value={recycleSearchQuery}
                onChange={(e) => setRecycleSearchQuery(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(() => {
                const countByType = new Map<string, { label: string; count: number }>();
                for (const it of recycleBinItems) {
                  const key = it.itemType || 'OTHER';
                  const prev = countByType.get(key);
                  countByType.set(key, {
                    label: prev?.label || it.itemTypeLabel || key,
                    count: (prev?.count || 0) + 1,
                  });
                }
                const filterButtons: Array<{ id: string; label: string }> = [
                  { id: 'ALL', label: `सभी (${recycleBinItems.length})` },
                ];
                countByType.forEach((info, key) => {
                  filterButtons.push({ id: key, label: `${info.label} (${info.count})` });
                });
                return filterButtons.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRecycleFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition text-[11px] cursor-pointer ${
                      recycleFilter === f.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ));
              })()}
            </div>
          </div>

          {/* Items List */}
          {loadingRecycleBin ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-600 mb-2" />
              <span>डिलीटेड डेटा बैकअप लोड हो रहा है...</span>
            </div>
          ) : recycleBinItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-6 space-y-2">
              <span className="text-3xl">🎉</span>
              <p className="text-sm font-bold text-slate-700">रीसायकल बिन खाली है</p>
              <p className="text-xs text-slate-400">
                वर्तमान में कोई भी हटाया गया डेटा नहीं है। जब भी एडमिन किसी भी सेक्शन से कोई प्रविष्टि हटाएंगे, उसका बैकअप यहाँ स्वतः सुरक्षित हो जाएगा।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recycleBinItems
                .filter((item) => {
                  if (recycleFilter !== 'ALL' && item.itemType !== recycleFilter) return false;
                  if (recycleSearchQuery.trim()) {
                    const q = recycleSearchQuery.toLowerCase();
                    const matchTitle = (item.title || '').toLowerCase().includes(q);
                    const matchSub = (item.subtitle || '').toLowerCase().includes(q);
                    const matchType = (item.itemTypeLabel || '').toLowerCase().includes(q);
                    return matchTitle || matchSub || matchType;
                  }
                  return true;
                })
                .map((item) => {
                  const typeColors: Record<string, string> = {
                    COMPLAINT: 'bg-amber-100 text-amber-800 border-amber-300',
                    NEWS: 'bg-blue-100 text-blue-800 border-blue-300',
                    DEV_DARSHAN: 'bg-amber-100 text-amber-900 border-amber-300',
                    JOB: 'bg-purple-100 text-purple-800 border-purple-300',
                    VOLUNTEER: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                    TEMPLE: 'bg-orange-100 text-orange-800 border-orange-300',
                    FOOD: 'bg-red-100 text-red-800 border-red-300',
                    GAURAV: 'bg-indigo-100 text-indigo-800 border-indigo-300',
                    DIRECTORY: 'bg-indigo-100 text-indigo-800 border-indigo-300',
                    HOSPITAL: 'bg-teal-100 text-teal-800 border-teal-300',
                    CONTACT: 'bg-cyan-100 text-cyan-800 border-cyan-300',
                    SOCIAL_POST: 'bg-pink-100 text-pink-800 border-pink-300',
                    SOCIAL_STORY: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
                    TRANSPORT: 'bg-sky-100 text-sky-800 border-sky-300',
                    BLOOD_DONOR: 'bg-rose-100 text-rose-800 border-rose-300',
                    BLOOD_REQUEST: 'bg-rose-100 text-rose-900 border-rose-300',
                    USER_ACCOUNT: 'bg-slate-200 text-slate-900 border-slate-400',
                  };
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 transition shadow-2xs space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
                                typeColors[item.itemType] || 'bg-slate-100 text-slate-800 border-slate-300'
                              }`}
                            >
                              {item.itemTypeLabel || item.itemType}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              ID: {item.id}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                          {item.subtitle && (
                            <p className="text-xs text-slate-600 font-medium">{item.subtitle}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={restoringId === item.id || deletingBackupId === item.id}
                            onClick={() => handleRestoreClick(item)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className={`w-3.5 h-3.5 ${restoringId === item.id ? 'animate-spin' : ''}`} />
                            <span>{restoringId === item.id ? 'रीस्टोर हो रहा है...' : '🔄 रीस्टोर करें'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingBackupId === item.id || restoringId === item.id}
                            onClick={() => handlePermanentDeleteBackup(item)}
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-bold text-xs transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="रीस्टोर बिन से स्थायी हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>स्थायी हटाएं</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        <span>
                          हटाया गया: <strong>{new Date(item.deletedAt).toLocaleString('hi-IN')}</strong> (द्वारा: {item.deletedBy || 'सुपर एडमिन'})
                        </span>
                        <span className="font-mono text-emerald-700 font-semibold">
                          स्थिति: बैकअप में सुरक्षित
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Newspaper Management Dashboard (अखबार प्रबंधन डैशबोर्ड — AI कटिंग अपलोडर व डेट फोल्डर) */}
      {activeTab === 'NEWSPAPERS' && (
        <div className="space-y-6">
          {/* AI Cutting Uploader & Automatic Date Folder Studio */}
          <div className="bg-white rounded-2xl border-2 border-indigo-500 p-5 sm:p-6 shadow-md space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-indigo-100">
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#1e3a8a] to-indigo-700 text-amber-300 shrink-0 shadow-sm">
                  <Newspaper className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 text-[10px] font-black border border-indigo-200">
                    <Sparkles className="w-3 h-3 text-indigo-700" />
                    <span>AI स्मार्ट अखबार कटिंग स्कैनर एवं ऑटोमैटिक डेट फोल्डर</span>
                  </div>
                  <h2 className="text-base sm:text-xl font-black text-slate-900">
                    🗞️ अखबार प्रबंधन डैशबोर्ड (प्रशासनिक नियंत्रण कक्ष)
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    यहाँ से किसी भी अखबार की कटिंग की इमेज अपलोड करें — एआई (Gemini AI) स्वतः कटिंग से सभी हिंदी हेडिंग्स निकालकर चुने गए अखबार सेक्शन में उस दिनांक के फोल्डर (Date Folder) के अंदर ऑटोमैटिक जोड़ देगा।
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-950">
                  कुल अखबार सेक्शन: <span className="font-black">{newspapers.length}</span> • कुल कटिंग्स:{' '}
                  <span className="font-black">
                    {newspapers.reduce((sum, n) => sum + (n.editions?.length || 0), 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Step 1: Select Newspaper, Date Folder & Auto-Save Options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5">
                  1. अखबार सेक्शन चुनें *
                </label>
                <select
                  value={adminSelectedNewspaperId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAdminSelectedNewspaperId(nextId);
                    const sec = newspapers.find((n) => n.id === nextId);
                    const existingFolder = sec?.dateFolderNames?.[adminCuttingDate];
                    setAdminCuttingFolderName(
                      getDefaultAdminFolderName(adminCuttingDate, existingFolder)
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-indigo-200 text-xs sm:text-sm font-black text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  {newspapers.map((sec, idx) => (
                    <option key={sec.id} value={sec.id}>
                      {idx + 1}. {sec.name}{' '}
                      {sec.journalistName ? `(${sec.journalistName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5">
                  2. अखबार कटिंग की दिनांक (Date Folder) *
                </label>
                <input
                  type="date"
                  value={adminCuttingDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setAdminCuttingDate(nextDate);
                    const sec = newspapers.find((n) => n.id === adminSelectedNewspaperId);
                    const existingFolder = sec?.dateFolderNames?.[nextDate];
                    setAdminCuttingFolderName(
                      getDefaultAdminFolderName(nextDate, existingFolder)
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-indigo-200 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5">
                  3. डेट फोल्डर का नाम (दिनांक + अखबार)
                </label>
                <input
                  type="text"
                  value={adminCuttingFolderName}
                  onChange={(e) => setAdminCuttingFolderName(e.target.value)}
                  placeholder={`${formatHindiDateForAdmin(adminCuttingDate)} — अखबार`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-indigo-200 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            {/* Auto-Save & Auto-Post Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/70 p-3.5 rounded-xl border border-indigo-200">
              <label className="flex items-center gap-2.5 text-xs font-black text-indigo-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminAutoSaveOnUpload}
                  onChange={(e) => setAdminAutoSaveOnUpload(e.target.checked)}
                  className="w-4 h-4 accent-indigo-700 rounded cursor-pointer"
                />
                <span>
                  ⚡ इमेज अपलोड करते ही AI से हेडिंग निकालकर सीधे अखबार के डेट फोल्डर में ऑटोमैटिक जोड़ें (Auto-Save)
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adminAutoPostToFeed}
                  onChange={(e) => setAdminAutoPostToFeed(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
                <span>📢 होम पेज (सोशल फीड) पर भी ऑटोमैटिक टेक्स्ट पोस्ट करें</span>
              </label>
            </div>

            {/* Upload Dropzone */}
            <div className="border-2 border-dashed border-indigo-400 bg-gradient-to-br from-indigo-50/70 via-white to-amber-50/40 rounded-2xl p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
                {adminProcessingAI || adminSavingCutting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  {adminProcessingAI
                    ? '🤖 एआई (Gemini AI) अखबार की कटिंग से सभी हिंदी हेडिंग्स पढ़ रहा है...'
                    : adminSavingCutting
                      ? '📁 डेट फोल्डर में कटिंग और हेडिंग्स ऑटोमैटिक जोड़ी जा रही हैं...'
                      : '📸 अखबार की कटिंग की इमेज यहाँ अपलोड करें (1 या एक से अधिक फोटो)'}
                </h3>
                <p className="text-xs text-slate-600 max-w-xl mx-auto">
                  जैसे ही आप कटिंग की फोटो चुनेंगे, एआई सभी खबरों की हेडिंग लिखित हिंदी में निकाल लेगा और{' '}
                  <strong>
                    {newspapers.find((n) => n.id === adminSelectedNewspaperId)?.name || 'चयनित अखबार'}
                  </strong>{' '}
                  के{' '}
                  <strong>
                    📁{' '}
                    {getDefaultAdminFolderName(
                      adminCuttingDate,
                      adminCuttingFolderName.trim()
                    )}
                  </strong>{' '}
                  में जोड़ देगा।
                </p>
              </div>

              <div>
                <label className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-indigo-700 hover:from-blue-950 hover:to-indigo-800 text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-amber-300" />
                  <span>
                    {adminProcessingAI
                      ? 'एआई स्कैनिंग जारी है...'
                      : 'अखबार कटिंग इमेज चुनें और ऑटोमैटिक जोड़ें'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={adminProcessingAI || adminSavingCutting}
                    onChange={handleAdminNewspaperCuttingUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Status / Confirmation Banner */}
            {adminNewspaperBanner && (
              <div
                className={`p-4 rounded-2xl border-2 space-y-2.5 ${
                  adminNewspaperBanner.type === 'success'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : 'bg-rose-50 border-rose-400 text-rose-950'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-black">{adminNewspaperBanner.text}</p>
                  <button
                    type="button"
                    onClick={() => setAdminNewspaperBanner(null)}
                    className="text-xs font-bold underline shrink-0 cursor-pointer"
                  >
                    बंद करें
                  </button>
                </div>

                {adminNewspaperBanner.headings && adminNewspaperBanner.headings.length > 0 && (
                  <div className="bg-white/90 rounded-xl p-3 border border-emerald-200 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black text-indigo-950">
                      <span>
                        📰 अखबार: {adminNewspaperBanner.newspaperName} • 📁 फोल्डर:{' '}
                        {adminNewspaperBanner.folderName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        कुल {adminNewspaperBanner.headings.length} हेडिंग्स
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs font-bold text-slate-800 list-decimal list-inside">
                      {adminNewspaperBanner.headings.map((h, idx) => (
                        <li key={idx} className="leading-snug">
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Preview & Editable Extracted Headings Box (if admin wants to edit or manually save) */}
            {adminUploadedCuttings.length > 0 && (
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>
                      एआई द्वारा निकाली गई लिखित हेडिंग्स ({adminExtractedHeadings.length}) एवं कटिंग प्रीव्यू
                    </span>
                  </h4>
                  {!adminAutoSaveOnUpload && (
                    <button
                      type="button"
                      disabled={adminSavingCutting}
                      onClick={handleManualSaveExtractedCutting}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                    >
                      {adminSavingCutting
                        ? 'सेव हो रहा है...'
                        : '✅ अब डेट फोल्डर में सेव करें'}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {adminUploadedCuttings.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl overflow-hidden border-2 border-indigo-200 bg-white p-2 shadow-2xs"
                    >
                      <img
                        src={imgUrl}
                        alt={`अखबार ${idx + 1}`}
                        className="w-full max-h-80 object-contain rounded-lg"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    मुख्य शीर्षक (Main Headline):
                  </label>
                  <input
                    type="text"
                    value={adminMainTitle}
                    onChange={(e) => setAdminMainTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900"
                  />
                </div>

                {adminExtractedHeadings.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      सभी लिखित हेडिंग्स:
                    </label>
                    <div className="space-y-1.5">
                      {adminExtractedHeadings.map((heading, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="px-2 py-1 rounded bg-indigo-100 text-indigo-900 text-[11px] font-black shrink-0">
                            #{idx + 1}
                          </span>
                          <input
                            type="text"
                            value={heading}
                            onChange={(e) => {
                              const val = e.target.value;
                              setAdminExtractedHeadings((prev) =>
                                prev.map((item, i) => (i === idx ? val : item))
                              );
                            }}
                            className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-900"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Embedded Full Newspaper Sections & Date Folders Management View */}
          {onAddNewspaperSection &&
            onUpdateNewspaperSection &&
            onDeleteNewspaperSection &&
            onReorderNewspaperSections &&
            onAddNewspaperEdition &&
            onDeleteNewspaperEdition && (
              <NewspapersView
                newspapers={newspapers}
                isAdmin={true}
                currentUser={currentUser}
                canAdd={true}
                canEdit={true}
                canDelete={true}
                onAddNewspaperSection={onAddNewspaperSection}
                onUpdateNewspaperSection={onUpdateNewspaperSection}
                onDeleteNewspaperSection={onDeleteNewspaperSection}
                onReorderNewspaperSections={onReorderNewspaperSections}
                onAddEdition={onAddNewspaperEdition}
                onUpdateEdition={onUpdateNewspaperEdition}
                onDeleteEdition={onDeleteNewspaperEdition}
                onCreateSocialPost={onCreateSocialPost}
              />
            )}
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={s.onClick}
              className={`text-left bg-white p-4 rounded-2xl border shadow-2xs space-y-1 transition hover:shadow-md cursor-pointer ${
                s.highlight
                  ? 'border-indigo-300 ring-1 ring-indigo-100 bg-gradient-to-br from-white to-indigo-50/40'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs text-slate-600 font-bold leading-snug">{s.label}</span>
                <span className={`p-2 rounded-xl shrink-0 ${s.color}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {s.value}
              </p>
              {s.subLabel && (
                <p className="text-[10px] font-semibold text-slate-500 truncate">{s.subLabel}</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Quick Launch Card in Overview for Newspaper Management Dashboard */}
      {activeTab === 'OVERVIEW' && (
        <div className="bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-slate-900 text-white rounded-2xl p-4 sm:p-5 border-2 border-amber-400 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
              <Sparkles className="w-3 h-3" />
              <span>प्रशासनिक अखबार प्रबंधन एवं AI कटिंग स्कैनर</span>
            </div>
            <h2 className="text-sm sm:text-base font-black text-white">
              🗞️ अखबार की कटिंग अपलोड करें — AI से हेडिंग निकालकर सीधे डेट फोल्डर में ऑटोमैटिक जोड़ें
            </h2>
            <p className="text-xs text-blue-100">
              अखबार सेक्शन और फोल्डर के नाम एडिट करें, नई कटिंग अपलोड करें और लिखित हेडिंग्स के साथ डेट के हिसाब से फोल्डर में सहेजें।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('NEWSPAPERS')}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition shrink-0 flex items-center gap-2 cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            <span>अखबार प्रबंधन डैशबोर्ड खोलें ({newspapers.length})</span>
          </button>
        </div>
      )}

      {/* Unified 4-Section Self-Listing Approval & Abandoned Form Monitoring Desk */}
      {activeTab === 'OVERVIEW' && (
        <AdminUnifiedApprovalDesk
          currentUser={currentUser}
          businesses={businesses}
          hospitals={hospitals}
          avashyaktaList={avashyaktaList}
          onApproveBusiness={onApproveBusiness}
          onRejectBusiness={onRejectBusiness}
          onApproveHospital={onApproveHospital}
          onRejectHospital={onRejectHospital}
          onApproveAvashyakta={onApproveAvashyakta}
          onRejectAvashyakta={onRejectAvashyakta}
          onApproveRental={onApproveRental}
          onRejectRental={onRejectRental}
        />
      )}

      {/* Tab: Overview or Grievances */}
      {(activeTab === 'OVERVIEW' || activeTab === 'GRIEVANCES') && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-800">
                नागरिक शिकायतें — समीक्षा एवं आधिकारिक कार्रवाई डेस्क
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">कुल {complaints.length} शिकायतें दर्ज</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                <tr>
                  <th className="p-3">टिकट क्रमांक</th>
                  <th className="p-3">समस्या विवरण</th>
                  <th className="p-3">वार्ड / मोहल्ला</th>
                  <th className="p-3">नागरिक</th>
                  <th className="p-3">वर्तमान स्थिति</th>
                  <th className="p-3 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition">
                    <td className="p-3 font-mono font-bold text-blue-900">{c.ticketNumber}</td>
                    <td className="p-3 text-slate-800 max-w-xs">
                      <div className="truncate font-bold">{c.title}</div>
                      {c.mediaUrls && c.mediaUrls.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded mt-0.5">
                          <Images className="w-3 h-3" />
                          <span>{c.mediaUrls.length} फोटो संलग्न</span>
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">{c.wardLocality.split('(')[0]}</td>
                    <td className="p-3 text-slate-500">{c.userName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        {c.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedComplaint(c);
                            setActionStatus(c.status);
                          }}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
                        >
                          समीक्षा / निराकरण
                        </button>
                        {onDeleteComplaint && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteComplaint(c.id);
                            }}
                            className="p-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg border border-red-200 transition cursor-pointer"
                            title="जनसमस्या स्थायी रूप से हटाएं (केवल सुपर एडमिन)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Blood Requests Desk */}
      {activeTab === 'BLOOD' && (
        <div className="space-y-4">
          {/* Blood Donor Directory & Excel Export Desk */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>रक्तदाता डायरेक्टरी एवं एक्सेल एक्सपोर्ट</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  कुल पंजीकृत रक्तदाता: <strong className="text-slate-800">{bloodDonors.length}</strong> (सभी रक्त समूह)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleAdminExportBloodDonors}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>एक्सल (Excel) डाउनलोड</span>
                </button>
              </div>
            </div>

            {/* Blood group quick counter */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => {
                const count = bloodDonors.filter((d) => d.bloodGroup === bg).length;
                return (
                  <div key={bg} className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <span className="text-xs font-black text-red-600 block">{bg}</span>
                    <span className="text-sm font-bold text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Donors list preview */}
            {bloodDonors.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                वर्तमान में कोई रक्तदाता पंजीकृत नहीं है। नागरिक रक्तदाता पोर्टल से पंजीकरण कर सकते हैं।
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {bloodDonors.slice(0, 10).map((d) => (
                  <div key={d.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-red-100 text-red-700 font-bold flex items-center justify-center text-xs">
                        {d.bloodGroup}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900">{d.fullName}</span>
                        <span className="text-slate-400 text-[11px] block">{d.wardLocality} · {d.mobile}</span>
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      {d.isAvailable ? 'उपलब्ध' : 'अनुपलब्ध'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin-Only Blood Donor Click-to-Call Audit & Per-User Call Counter */}
          <AdminBloodCallAuditCard currentAdminUser={currentUser} />

          {/* Emergency Blood Requests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-sm font-bold text-slate-900">रक्तदान आपातकालीन अनुरोध समीक्षा</h2>
              <span className="text-xs text-red-600 font-bold">{activeBloodReqs.length} सक्रिय अनुरोध</span>
            </div>

          <div className="space-y-3">
            {bloodRequests.map((req) => (
              <div key={req.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex justify-between items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-600 text-white">{req.bloodGroup}</span>
                    <span className="font-bold text-slate-900">{req.patientName}</span>
                    <span className="text-xs text-slate-500">· {req.unitsRequired} यूनिट</span>
                  </div>
                  <p className="text-xs text-slate-600">{req.hospitalName}</p>
                  <p className="text-xs font-mono text-slate-500">अनुरोधकर्ता: {req.requesterName} ({req.contactNumber})</p>
                </div>
                <div className="flex gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-green-100 text-green-800 text-xs font-bold">
                    सत्यापित
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      )}

      {/* Tab: Finance & Audit */}
      {activeTab === 'FINANCE' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">जनसहयोग अभियान एवं वित्तीय लेजर नियंत्रण</h2>
            {campaigns.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                वर्तमान में कोई जनसहयोग अभियान सक्रिय नहीं है।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {campaigns.map((camp) => (
                  <div key={camp.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                    <h3 className="text-xs font-bold text-slate-900">{camp.title}</h3>
                    <div className="flex justify-between text-xs text-slate-600 font-semibold">
                      <span>लक्ष्य: ₹{camp.targetAmount.toLocaleString('en-IN')}</span>
                      <span className="text-emerald-700 font-bold">प्राप्त: ₹{camp.collectedAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      सत्यापित व्यय वाउचर: {camp.expenses.length} बिल
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Permanent Donation Receipt & Donor List (Only visible to Admin, Never Deleted) */}
          <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <span>जनसहयोग (Donation) पावती रसीद एवं दानदाता सूची</span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                    स्थायी रिकॉर्ड (कभी डिलीट नहीं होता)
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  यह सूची केवल एडमिन के लिए दृश्य है। नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadAdminCsv(
                      '/api/sahyog/transactions/export.csv',
                      currentUser,
                      `Hum_Barnagar_Wale_Donations_${Date.now()}.csv`
                    )
                  }
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>दानदाता सूची Excel (.CSV) डाउनलोड</span>
                </button>
              </div>
            </div>

            {transactions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                वर्तमान में कोई जनसहयोग (Donation) पावती रसीद दर्ज नहीं है।
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-bold">पावती रसीद क्र.</th>
                      <th className="py-2.5 px-3 font-bold">दानदाता का नाम</th>
                      <th className="py-2.5 px-3 font-bold">मोबाइल</th>
                      <th className="py-2.5 px-3 font-bold">राशि (₹)</th>
                      <th className="py-2.5 px-3 font-bold">ट्रांजेक्शन नंबर (UTR)</th>
                      <th className="py-2.5 px-3 font-bold">दिनांक</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => {
                      const hasValidUtr = Boolean(
                        tx.gatewayPaymentId && !String(tx.gatewayPaymentId).startsWith('upi_')
                      );
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-900">{tx.receiptNumber}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{tx.donorName}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{tx.donorMobile || '-'}</td>
                          <td className="py-2.5 px-3 font-black text-emerald-700">
                            ₹{tx.amount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 font-mono">
                            {hasValidUtr ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                {tx.gatewayPaymentId}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-bold">
                                बिना ट्रांजेक्शन नं. (अमान्य)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {new Date(tx.createdAt).toLocaleDateString('hi-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Google Sheets Integration & Sign-Up Excel Export */}
      {activeTab === 'GOOGLESHEET' && (
        <div className="space-y-6">
          {/* Direct 1-Click Excel Download & Live Sign-Up Citizen Register */}
          <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-emerald-600 text-white shrink-0 shadow-xs">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                    साइन-अप नागरिक एक्सेल रजिस्टर (Direct Excel .CSV Download)
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {registeredUsers.length} कुल खाते
                    </span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    सभी साइन-अप करने वाले नागरिकों की संपूर्ण जानकारी (पूरा नाम, @यूजर_ID, पासवर्ड, मोबाइल नंबर, पता/क्षेत्र, ईमेल आईडी, रक्त समूह, भूमिका व प्रथम साइन-अप दिनांक व समय) नीचे तालिका में उपलब्ध है। प्रोफाइल में किए गए नाम, @ID व पासवर्ड के सुधार यहाँ एवं Excel (.CSV) फाइल में स्वतः अपडेट रहते हैं।
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadAdminCsv(
                      '/api/users/export.csv',
                      currentUser,
                      `Hum_Barnagar_Wale_SignUp_Citizens_${Date.now()}.csv`
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>साइन-अप डेटा (सभी विवरण व पासवर्ड सहित) Excel में डाउनलोड करें (.CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={loadSheetConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>रिफ्रेश</span>
                </button>
              </div>
            </div>

            {/* Moderation Action Status Banner */}
            {userModerationBanner && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center justify-between gap-3 border ${
                  userModerationBanner.type === 'success'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  {userModerationBanner.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{userModerationBanner.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUserModerationBanner(null)}
                  className="px-2 py-0.5 rounded bg-white/80 text-[11px] font-bold hover:bg-white cursor-pointer"
                >
                  बंद करें
                </button>
              </div>
            )}

            {/* Search Bar for Sign-Up Citizen Excel Register */}
            {(() => {
              const sortedAllExcelUsers = sortRegisteredUsersNewestFirst(registeredUsers);
              const qRaw = excelRegisterSearch.trim().toLowerCase();
              const qNoAt = qRaw.replace(/^@+/, '');
              const qDigits = qRaw.replace(/\D/g, '');
              const filteredExcelUsers = !qRaw
                ? sortedAllExcelUsers
                : sortedAllExcelUsers.filter((u) => {
                    const name = String(u.fullName || '').toLowerCase();
                    const uname = String(u.username || '').replace(/^@+/, '').toLowerCase();
                    const uid = String(u.id || '').toLowerCase();
                    const mob = String(u.mobile || '').toLowerCase();
                    const mobDigits = mob.replace(/\D/g, '');
                    const loc = String(u.wardLocality || '').toLowerCase();
                    const email = String(u.email || '').toLowerCase();
                    const bg = String(u.bloodGroup || '').toLowerCase();
                    const role = String(u.role || '').toLowerCase();
                    const dateText = u.createdAt
                      ? new Date(u.createdAt).toLocaleString('hi-IN').toLowerCase()
                      : '';
                    return (
                      name.includes(qRaw) ||
                      uname.includes(qNoAt) ||
                      (`@${uname}`).includes(qRaw) ||
                      uid.includes(qRaw) ||
                      mob.includes(qRaw) ||
                      (qDigits.length > 0 && mobDigits.includes(qDigits)) ||
                      loc.includes(qRaw) ||
                      email.includes(qRaw) ||
                      bg.includes(qRaw) ||
                      role.includes(qRaw) ||
                      dateText.includes(qRaw)
                    );
                  });

              return (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={excelRegisterSearch}
                        onChange={(e) => setExcelRegisterSearch(e.target.value)}
                        placeholder="नाम, @यूजर_ID, मोबाइल नंबर, पता/क्षेत्र, ईमेल या रक्त समूह से किसी भी नागरिक को सर्च करें..."
                        className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-emerald-300 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      {excelRegisterSearch && (
                        <button
                          type="button"
                          onClick={() => setExcelRegisterSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          title="सर्च साफ़ करें"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                      <span className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-900">
                        {excelRegisterSearch.trim()
                          ? `${filteredExcelUsers.length} / ${sortedAllExcelUsers.length} खाते मिले`
                          : `कुल ${sortedAllExcelUsers.length} खाते (नया ऊपर)`}
                      </span>
                      {excelRegisterSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => setExcelRegisterSearch('')}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition cursor-pointer"
                        >
                          सर्च हटाएं
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Sign-Up Citizens Table (All Details + Password + Ban/Delete ID Controls) */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 whitespace-nowrap">
                        <tr>
                          <th className="p-3">#</th>
                          <th className="p-3">पूरा नाम</th>
                          <th className="p-3">यूजर ID (@username)</th>
                          <th className="p-3 bg-indigo-50 text-indigo-900 border-x border-indigo-200">👑 प्रमोट / सेक्शन अधिकार</th>
                          <th className="p-3 bg-rose-50 text-rose-900 border-x border-rose-200">🚫 बैन / 🗑️ डिलीट ID</th>
                          <th className="p-3 bg-amber-50 text-amber-900 border-x border-amber-200">पासवर्ड (Password)</th>
                          <th className="p-3">मोबाइल नंबर</th>
                          <th className="p-3">पता / क्षेत्र</th>
                          <th className="p-3">ईमेल आईडी (Mail ID)</th>
                          <th className="p-3">लिंग (Gender)</th>
                          <th className="p-3">रक्त समूह</th>
                          <th className="p-3">भूमिका (Role)</th>
                          <th className="p-3">ईमेल / Google सत्यापित</th>
                          <th className="p-3">
                            प्रथम साइन-अप दिनांक व समय
                            <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              ↓ नया ऊपर
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredExcelUsers.length === 0 ? (
                          <tr>
                            <td colSpan={14} className="p-8 text-center text-slate-500 font-semibold">
                              &ldquo;{excelRegisterSearch}&rdquo; से कोई भी साइन-अप नागरिक नहीं मिला।
                            </td>
                          </tr>
                        ) : (
                          filteredExcelUsers.slice(0, excelUsersVisibleCount).map((u, i) => {
                    const activePromoSecs = (u.promotion?.sectionPermissions || []).filter(
                      (s: SectionPermission) => s.enabled
                    );
                    const isProtectedAdmin = isProtectedAdminRow(u);
                    const isRowBanned = Boolean(u.isBanned);
                    const cleanLocality = String(u.wardLocality || 'बड़नगर')
                      .replace(/^वार्ड\s*\d+\s*[-–—]?\s*/i, '')
                      .replace(/^वार्ड\s*\d+\s*\(([^)]+)\)/i, '$1')
                      .trim() || 'बड़नगर';
                    const formattedSignupDateTime = u.createdAt
                      ? new Date(u.createdAt).toLocaleString('hi-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })
                      : '-';
                    return (
                      <tr
                        key={u.id || i}
                        className={`transition ${
                          isRowBanned ? 'bg-rose-50/70 hover:bg-rose-50' : 'hover:bg-emerald-50/40'
                        }`}
                      >
                        <td className="p-3 font-mono text-slate-500">{i + 1}</td>
                        <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{u.fullName}</span>
                            {isRowBanned && (
                              <span
                                className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black"
                                title={u.bannedReason ? `कारण: ${u.bannedReason}` : 'बैन ID'}
                              >
                                🚫 बैन
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-700 whitespace-nowrap">@{u.username || u.id}</td>
                        <td className="p-3 bg-indigo-50/40 border-x border-indigo-100 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectUserForPromotion(u)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition cursor-pointer shadow-2xs"
                            >
                              {u.promotion?.isPromoted
                                ? `👑 अधिकार बदलें (${activePromoSecs.length} सेक्शन)`
                                : '👑 प्रमोट करें'}
                            </button>
                            {u.promotion?.isPromoted && u.promotion?.promotedTitle && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                                {u.promotion.promotedTitle}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 bg-rose-50/30 border-x border-rose-100 whitespace-nowrap">
                          {isProtectedAdmin ? (
                            <span className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-black inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              मुख्य एडमिन (सुरक्षित)
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {isRowBanned ? (
                                <button
                                  type="button"
                                  disabled={moderationActionLoading}
                                  onClick={() => handleBanToggleUser(u, false)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                >
                                  ✅ अनबैन करें
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={moderationActionLoading}
                                  onClick={() => {
                                    setBanReasonText('');
                                    setBanReasonModalUser(u);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                                >
                                  <Ban className="w-3 h-3" />
                                  <span>बैन करें</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={moderationActionLoading}
                                onClick={() => setDeleteConfirmUser(u)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>डिलीट ID</span>
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono font-black text-amber-900 bg-amber-50/60 border-x border-amber-100 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-950 select-all">
                            {u.password || String(u.mobile || '').slice(-4) || '-'}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-800 whitespace-nowrap">{u.mobile}</td>
                        <td className="p-3 text-slate-600 min-w-[140px]">{cleanLocality}</td>
                        <td className="p-3 font-mono text-slate-700 whitespace-nowrap">{u.email || '-'}</td>
                        <td className="p-3 whitespace-nowrap">
                          {u.gender === 'MALE' ? (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold border border-blue-200 text-[11px]">
                              👨 पुरुष
                            </span>
                          ) : u.gender === 'FEMALE' ? (
                            <span className="px-2 py-0.5 rounded bg-pink-50 text-pink-800 font-bold border border-pink-200 text-[11px]">
                              👩 महिला
                            </span>
                          ) : u.gender === 'OTHER' ? (
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-bold border border-purple-200 text-[11px]">
                              🧑 अन्य
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold text-[10px]">
                              चयनित नहीं
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {u.gender === 'FEMALE' ? (
                            <span className="px-2 py-0.5 rounded bg-pink-50 text-pink-700 font-semibold border border-pink-200 text-[10px]">
                              निजी (महिला)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold border border-red-200">
                              {u.bloodGroup || 'O+'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                            {u.role || 'CITIZEN'}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            ✓ सत्यापित
                          </span>
                        </td>
                        <td className="p-3 text-slate-700 font-semibold whitespace-nowrap">
                          {formattedSignupDateTime}
                        </td>
                      </tr>
                    );
                  })
                        )}
                      </tbody>
                    </table>
                  </div>
                  <ListSeeMoreBar
                    visibleCount={Math.min(excelUsersVisibleCount, filteredExcelUsers.length)}
                    totalCount={filteredExcelUsers.length}
                    hasMore={excelUsersVisibleCount < filteredExcelUsers.length}
                    canCollapse={excelUsersVisibleCount > 20 && filteredExcelUsers.length > 20}
                    remainingCount={Math.max(0, filteredExcelUsers.length - excelUsersVisibleCount)}
                    step={20}
                    itemLabel="नागरिक"
                    onShowMore={() => setExcelUsersVisibleCount((c) => c + 20)}
                    onShowAll={() => setExcelUsersVisibleCount(filteredExcelUsers.length)}
                    onShowLess={() => setExcelUsersVisibleCount(20)}
                  />
                </>
              );
            })()}
          </div>

          {/* Status & Intro Card for Live Google Sheet Webhook */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                    नागरिक साइन-अप गूगल शीट ऑटो-सिंक्रनाइज़ेशन
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                      isSheetConfigured
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      {isSheetConfigured ? 'सक्रिय (Connected)' : 'सेटअप आवश्यक (Pending)'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    जब भी कोई नागरिक ऐप के साइन-अप फॉर्म (Sign Up) में अपना नाम, मोबाइल, वार्ड व रक्त समूह दर्ज करेगा, उसका विवरण सीधे आपकी Google Sheet में स्वतः एक पंक्ति के रूप में सुरक्षित हो जाएगा।
                  </p>
                </div>
              </div>
            </div>

            {/* URL & Email OTP Inbox Configuration Form */}
            <form onSubmit={handleSaveSheetUrl} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  1. Google Apps Script Web App URL (गूगल शीट सिंक एवं MailApp ईमेल OTP हेतु)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={googleSheetUrl}
                    onChange={(e) => setGoogleSheetUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                    className="flex-1 text-xs font-mono p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-slate-50 text-slate-900"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingSheetUrl}
                      className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                    >
                      {savingSheetUrl ? 'सहेजा जा रहा है...' : 'सेटिंग्स सुरक्षित करें'}
                    </button>
                    <button
                      type="button"
                      disabled={testingSheet || !googleSheetUrl}
                      onClick={handleTestSheetConnection}
                      className="px-4 py-2.5 bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                    >
                      {testingSheet ? (
                        <span>परीक्षण जारी...</span>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>परीक्षण पंक्ति भेजें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  नीचे दिया गया नया Apps Script कोड लगाने पर यह URL नागरिकों के मेल इनबॉक्स (Mail Inbox) में सीधे 6-अंकीय OTP भी भेजता है और Google Sheet में डेटा भी सेव करता है।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950">
                    2. डायरेक्ट Gmail इनबॉक्स OTP सेटिंग्स (वैकल्पिक — सीधे SMTP से मेल इनबॉक्स में OTP भेजने हेतु)
                  </span>
                  {hasSmtpPass && (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                      ✓ Gmail App Password सक्रिय
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      प्रेषक Gmail आईडी (Sender Gmail ID)
                    </label>
                    <input
                      type="email"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      placeholder="उदा. humbarnagarwale@gmail.com"
                      className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Gmail App Password (16-अक्षरों का ऐप पासवर्ड)
                    </label>
                    <input
                      type="password"
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                      placeholder={hasSmtpPass ? '•••••••••••••••• (पहले से सुरक्षित)' : '16-अक्षरों का Google App Password'}
                      className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {sheetStatusMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    sheetStatusMsg.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border border-red-200 text-red-800'
                  }`}
                >
                  {sheetStatusMsg.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{sheetStatusMsg.text}</span>
                </div>
              )}
            </form>
          </div>

          {/* Setup Guide & Script Code Card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Step-by-Step Instructions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-xs">
                  1
                </span>
                <h3 className="text-sm font-bold text-slate-900">
                  Google Sheet सेटअप निर्देश (3 मिनट में शुरू करें)
                </h3>
              </div>

              <ol className="space-y-3 text-xs text-slate-700 list-decimal pl-4 leading-relaxed">
                <li>
                  <strong className="text-slate-900">नई Google Sheet बनाएं:</strong> अपने Google Drive (e.g. hemantparmarrr@gmail.com) में जाकर एक नई स्प्रेडशीट बनाएं और नाम दें:{' '}
                  <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-blue-900 font-bold">
                    Hum Barnagar Wale - Citizen Registrations
                  </span>
                </li>
                <li>
                  <strong className="text-slate-900">Apps Script खोलें:</strong> शीट के ऊपर मेनू बार में{' '}
                  <span className="font-semibold text-slate-900">Extensions (एक्सटेंशन)</span> &gt;{' '}
                  <span className="font-semibold text-slate-900">Apps Script</span> पर क्लिक करें।
                </li>
                <li>
                  <strong className="text-slate-900">कोड पेस्ट करें:</strong> दाएँ बॉक्स से कोड कॉपी करें और Apps Script में जो पहले से लिखा हो उसे हटाकर यह पूरा कोड पेस्ट कर दें।
                </li>
                <li>
                  <strong className="text-slate-900">Web App डिप्लॉय करें:</strong> ऊपर दाएँ कोने में{' '}
                  <span className="font-semibold text-blue-800">Deploy &gt; New deployment</span> दबाएं:
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-600">
                    <li>Select type (गियर आइकन) में <strong className="text-slate-800">Web app</strong> चुनें</li>
                    <li>Execute as में <strong className="text-slate-800">Me (आपकी ईमेल)</strong> चुनें</li>
                    <li>
                      Who has access में{' '}
                      <strong className="text-amber-700 underline">Anyone (कोई भी)</strong> चुनें{' '}
                      <em>(यह अनिवार्य है ताकि नागरिक फॉर्म सबमिट कर सके)</em>
                    </li>
                  </ul>
                </li>
                <li>
                  <strong className="text-slate-900">URL कॉपी व लिंक करें:</strong> डिप्लॉय होने के बाद प्राप्त{' '}
                  <span className="font-mono text-emerald-800 font-bold">Web app URL (/exec)</span> को कॉपी करके ऊपर दिए गए बॉक्स में पेस्ट करें व &apos;URL सुरक्षित करें&apos; दबाएं।
                </li>
              </ol>

              <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl text-[11px] text-blue-900 flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  <strong>स्वतः हेडर निर्माण:</strong> पहली बार डेटा आते ही Google Sheet में सुंदर नेवी-ब्लू रंग में सभी 9 हेडर कॉलम स्वतः बन जाएंगे (दिनांक, नाम, मोबाइल, वार्ड, रक्त समूह, ईमेल, यूजर ID, आदि)।
                </span>
              </div>
            </div>

            {/* Google Apps Script Code with Copy Button */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 shadow-2xs space-y-3 flex flex-col justify-between text-white">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-amber-400">Code.gs (Apps Script)</span>
                  <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">Ready to paste</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    copiedScript
                      ? 'bg-emerald-600 text-white'
                      : 'bg-orange-500 hover:bg-orange-600 text-white'
                  }`}
                >
                  {copiedScript ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>कोड कॉपी हो गया!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>पूरा कोड कॉपी करें</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 overflow-x-auto max-h-72 text-[11px] font-mono text-slate-300 leading-relaxed">
                <pre>{APPS_SCRIPT_CODE}</pre>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span>फाइल: google-apps-script-code.gs</span>
                <span>LockService व IST समय समर्थित</span>
              </div>
            </div>
          </div>

          {/* Live Sync Logs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-bold text-slate-800">
                  नागरिक साइन-अप सिंक इतिहास (Realtime Webhook Sync Logs)
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                कुल रिकॉर्ड: {sheetLogs.length}
              </span>
            </div>

            {sheetLogs.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-medium">
                  अभी कोई सिंक लॉग उपलब्ध नहीं है। ऊपर दिए गए बटन से परीक्षण पंक्ति भेजें या किसी नए नागरिक को साइन अप करवाएं।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                    <tr>
                      <th className="p-3">दिनांक व समय</th>
                      <th className="p-3">नागरिक का नाम</th>
                      <th className="p-3">मोबाइल नंबर</th>
                      <th className="p-3">स्थिति (Status)</th>
                      <th className="p-3">विस्तृत विवरण</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {sheetLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleDateString('hi-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </td>
                        <td className="p-3 font-semibold text-slate-900">{log.citizenName}</td>
                        <td className="p-3 text-slate-600 font-mono">{log.mobile}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : log.status === 'SKIPPED'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {log.status === 'SUCCESS' ? 'सफल (Sent)' : log.status === 'SKIPPED' ? 'छोड़ा गया (Skipped)' : 'विफल (Failed)'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 max-w-sm">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Immutable Audit Logs */}
      {activeTab === 'AUDIT' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <History className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-bold text-slate-800">
              अपरिवर्तनीय प्रशासनिक ऑडिट लॉग (Immutable Activity Logs)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                <tr>
                  <th className="p-3">समय / दिनांक</th>
                  <th className="p-3">प्रशासक</th>
                  <th className="p-3">कार्रवाई (Action)</th>
                  <th className="p-3">लक्षित इकाई</th>
                  <th className="p-3">विस्तृत विवरण</th>
                  <th className="p-3">आईपी पता</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="p-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleDateString('hi-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="p-3 font-semibold text-slate-900">{log.adminName}</td>
                    <td className="p-3 font-mono font-bold text-blue-700 text-[11px]">{log.action}</td>
                    <td className="p-3 text-slate-600 font-mono">{log.targetId}</td>
                    <td className="p-3 text-slate-700 max-w-sm">{log.details}</td>
                    <td className="p-3 font-mono text-[11px] text-slate-400">{log.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Temples Management */}
      {activeTab === 'TEMPLES' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>बड़नगर के प्रसिद्ध मंदिर — नया मंदिर जोड़ें</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  यहाँ जोड़ा गया मंदिर नागरिकों को 'प्रसिद्ध मंदिर' सेक्शन में फोटो और विवरण सहित प्रदर्शित होगा।
                </p>
              </div>
              <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                कुल मंदिर: {temples.length}
              </span>
            </div>

            <form onSubmit={handleCreateTemple} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मंदिर का नाम *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.name}
                    onChange={(e) => setTempleForm({ ...templeForm, name: e.target.value })}
                    placeholder="उदा. श्री अर्धनारीश्वर महादेव मंदिर"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रमुख देवता / आराध्य *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.deity}
                    onChange={(e) => setTempleForm({ ...templeForm, deity: e.target.value })}
                    placeholder="उदा. भगवान शिव व माता पार्वती"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">स्थान / पता *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.address}
                    onChange={(e) => setTempleForm({ ...templeForm, address: e.target.value })}
                    placeholder="उदा. पुराना बस स्टैंड रोड, बड़नगर"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दर्शन / आरती समय</label>
                  <input
                    type="text"
                    value={templeForm.timing}
                    onChange={(e) => setTempleForm({ ...templeForm, timing: e.target.value })}
                    placeholder="प्रातः 06:00 से रात्रि 09:30"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विशेष पर्व / उत्सव</label>
                <input
                  type="text"
                  value={templeForm.specialFestivals}
                  onChange={(e) => setTempleForm({ ...templeForm, specialFestivals: e.target.value })}
                  placeholder="उदा. महाशिवरात्रि, सावन सोमवार मेला"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-amber-700" />
                    <span>मंदिर की फोटो गैलरी (एक से अधिक फोटो जोड़ें)</span>
                  </label>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                    {templeForm.images.length} फोटो चयनित
                  </span>
                </div>

                <label className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-amber-400 bg-white hover:bg-amber-50 text-amber-900 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-amber-700" />
                  <span>
                    {uploadingTemplePhotos
                      ? 'फोटो प्रोसेस हो रहे हैं...'
                      : 'गैलरी / डिवाइस से कई फोटो चुनें (Multiple Photos)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleTempleFilesChange}
                    className="hidden"
                  />
                </label>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={templeUrlInput}
                    onChange={(e) => setTempleUrlInput(e.target.value)}
                    placeholder="अथवा फोटो URL पेस्ट करें (https://...)"
                    className="flex-1 text-xs p-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!templeUrlInput.trim()) return;
                      setTempleForm((prev) => {
                        const updated = [...prev.images, templeUrlInput.trim()];
                        return { ...prev, images: updated, imageUrl: updated[0] || '' };
                      });
                      setTempleUrlInput('');
                    }}
                    className="px-3 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + फोटो जोड़ें
                  </button>
                </div>

                {templeForm.images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                    {templeForm.images.map((img, idx) => (
                      <div key={idx} className="relative rounded-xl overflow-hidden border border-amber-300 bg-white h-20">
                        <img src={img} alt={`फोटो ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-amber-800/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            मुख्य फोटो
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setTempleForm((prev) => {
                              const updated = prev.images.filter((_, i) => i !== idx);
                              return { ...prev, images: updated, imageUrl: updated[0] || '' };
                            })
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">इतिहास एवं धार्मिक महत्ता</label>
                <textarea
                  rows={3}
                  value={templeForm.historyAndSignificance}
                  onChange={(e) => setTempleForm({ ...templeForm, historyAndSignificance: e.target.value })}
                  placeholder="मंदिर की ऐतिहासिक एवं पौराणिक जानकारी लिखें..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingTemple}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{submittingTemple ? 'जोड़ा जा रहा है...' : 'नया मंदिर सुरक्षित करें'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Temples List */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-800">पंजीकृत मंदिर सूची ({temples.length})</h3>
            </div>
            {temples.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-semibold text-slate-700">वर्तमान में कोई मंदिर प्रविष्टि नहीं है</p>
                <p className="text-[11px] text-slate-400">ऊपर दिए गए फॉर्म से बड़नगर का प्रसिद्ध मंदिर जोड़ें।</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {temples.map((t) => (
                  <div key={t.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{t.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200">
                          {t.deity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{t.address}</span>
                        <span className="mx-1">·</span>
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{t.timing}</span>
                      </p>
                    </div>
                    {onDeleteTemple && (
                      <button
                        onClick={() => {
                          if (confirm(`क्या आप '${t.name}' को सूची से हटाना चाहते हैं?`)) {
                            onDeleteTemple(t.id);
                          }
                        }}
                        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                        title="मंदिर हटाएं"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Food Shops Management */}
      {activeTab === 'FOOD' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-orange-600" />
                  <span>प्रसिद्ध खान-पान व बेस्ट फूड शॉप — नई दुकान जोड़ें</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  बड़नगर के लोकप्रिय नाश्ता, मिठाई एवं भोजन प्रतिष्ठान यहाँ से जोड़ें।
                </p>
              </div>
              <span className="text-xs font-bold text-orange-800 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200">
                कुल दुकानें: {foodShops.length}
              </span>
            </div>

            <form onSubmit={handleCreateFoodShop} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान / रेस्टोरेंट का नाम *</label>
                  <input
                    type="text"
                    required
                    value={foodForm.shopName}
                    onChange={(e) => setFoodForm({ ...foodForm, shopName: e.target.value })}
                    placeholder="उदा. श्री राम नमकीन एवं पोहा भंडार"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रसिद्ध व्यंजन / खासियत *</label>
                  <input
                    type="text"
                    required
                    value={foodForm.famousItem}
                    onChange={(e) => setFoodForm({ ...foodForm, famousItem: e.target.value })}
                    placeholder="उदा. पोहा-जलेबी, रतलामी सेव, मावा बाटी"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">श्रेणी</label>
                  <select
                    value={foodForm.category}
                    onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                  >
                    <option value="नाश्ता व स्नैक्स">नाश्ता व स्नैक्स</option>
                    <option value="पारंपरिक मिठाई">पारंपरिक मिठाई</option>
                    <option value="भोजनालय एवं ढाबा">भोजनालय एवं ढाबा</option>
                    <option value="चाट व स्ट्रीट फूड">चाट व स्ट्रीट फूड</option>
                    <option value="डेयरी व मिष्ठान">डेयरी व मिष्ठान</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">स्थान / पता *</label>
                  <input
                    type="text"
                    required
                    value={foodForm.address}
                    onChange={(e) => setFoodForm({ ...foodForm, address: e.target.value })}
                    placeholder="उदा. सराफा बाजार, बड़नगर"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">संपर्क नंबर</label>
                  <input
                    type="tel"
                    value={foodForm.contactNumber}
                    onChange={(e) => setFoodForm({ ...foodForm, contactNumber: e.target.value })}
                    placeholder="उदा. 98270XXXXX"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान का समय</label>
                  <input
                    type="text"
                    value={foodForm.timing}
                    onChange={(e) => setFoodForm({ ...foodForm, timing: e.target.value })}
                    placeholder="सुबह 07:00 से रात्रि 10:00"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मूल्य सीमा / औसत खर्च</label>
                <input
                  type="text"
                  value={foodForm.priceRange}
                  onChange={(e) => setFoodForm({ ...foodForm, priceRange: e.target.value })}
                  placeholder="उदा. ₹20 - ₹100 प्रति व्यक्ति"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-orange-700" />
                    <span>दुकान व व्यंजन की फोटो गैलरी (एक से अधिक फोटो जोड़ें)</span>
                  </label>
                  <span className="text-[11px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-full">
                    {foodForm.images.length} फोटो चयनित
                  </span>
                </div>

                <label className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-orange-400 bg-white hover:bg-orange-50 text-orange-900 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-orange-700" />
                  <span>
                    {uploadingFoodPhotos
                      ? 'फोटो प्रोसेस हो रहे हैं...'
                      : 'गैलरी / डिवाइस से कई फोटो चुनें (Multiple Photos)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFoodFilesChange}
                    className="hidden"
                  />
                </label>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={foodUrlInput}
                    onChange={(e) => setFoodUrlInput(e.target.value)}
                    placeholder="अथवा फोटो URL पेस्ट करें (https://...)"
                    className="flex-1 text-xs p-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!foodUrlInput.trim()) return;
                      setFoodForm((prev) => {
                        const updated = [...prev.images, foodUrlInput.trim()];
                        return { ...prev, images: updated, imageUrl: updated[0] || '' };
                      });
                      setFoodUrlInput('');
                    }}
                    className="px-3 py-2 bg-orange-700 hover:bg-orange-800 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + फोटो जोड़ें
                  </button>
                </div>

                {foodForm.images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                    {foodForm.images.map((img, idx) => (
                      <div key={idx} className="relative rounded-xl overflow-hidden border border-orange-300 bg-white h-20">
                        <img src={img} alt={`फोटो ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-orange-700/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            मुख्य फोटो
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setFoodForm((prev) => {
                              const updated = prev.images.filter((_, i) => i !== idx);
                              return { ...prev, images: updated, imageUrl: updated[0] || '' };
                            })
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विवरण</label>
                <textarea
                  rows={2}
                  value={foodForm.description}
                  onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
                  placeholder="स्वाद और विशिष्टता का संक्षिप्त विवरण..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingFood}
                  className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{submittingFood ? 'जोड़ा जा रहा है...' : 'नई फूड शॉप सुरक्षित करें'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Food Shops List */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-800">पंजीकृत फूड शॉप सूची ({foodShops.length})</h3>
            </div>
            {foodShops.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-1">
                <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-semibold text-slate-700">वर्तमान में कोई फूड शॉप प्रविष्टि नहीं है</p>
                <p className="text-[11px] text-slate-400">ऊपर दिए गए फॉर्म से बड़नगर का प्रसिद्ध व्यंजन प्रतिष्ठान जोड़ें।</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {foodShops.map((f) => (
                  <div key={f.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{f.shopName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-orange-50 text-orange-800 font-semibold border border-orange-200">
                          {f.famousItem}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">({f.category})</span>
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{f.address}</span>
                        {f.contactNumber && (
                          <>
                            <span className="mx-1">·</span>
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{f.contactNumber}</span>
                          </>
                        )}
                      </p>
                    </div>
                    {onDeleteFoodShop && (
                      <button
                        onClick={() => {
                          if (confirm(`क्या आप '${f.shopName}' को सूची से हटाना चाहते हैं?`)) {
                            onDeleteFoodShop(f.id);
                          }
                        }}
                        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                        title="दुकान हटाएं"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Barnagar Ke Gaurav Management (बड़नगर के गौरव — जोड़ें, घटाएं और एडिट करें) */}
      {activeTab === 'GAURAV' && (
        <BarnagarGauravView
          gauravList={gauravList}
          isAdmin={true}
          onAddGaurav={onAddGaurav || (async () => {})}
          onUpdateGaurav={onUpdateGaurav}
          onDeleteGaurav={onDeleteGaurav || (async () => {})}
        />
      )}

      {/* Tab: Krishi Upaj Mandi Bhav & Notice Management */}
      {activeTab === 'MANDI' && (
        <div className="space-y-6">
          {/* Mandi Bulletin Notice Edit */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Wheat className="w-4 h-4 text-emerald-600" />
                  <span>कृषि उपज मंडी बुलेटिन एवं कृषक सूचना संदेश</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  यह संदेश होम पेज पर मंडी कार्ड तथा समाचार सेक्शन में सभी नागरिकों और किसानों को सबसे ऊपर दिखाई देता है।
                </p>
              </div>
              {onAutoRefreshMandi && (
                <button
                  type="button"
                  onClick={handleTriggerAutoRefresh}
                  disabled={refreshingMandi}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingMandi ? 'animate-spin' : ''}`} />
                  <span>{refreshingMandi ? 'रीफ्रेश जारी...' : 'ऑटो-अपडेट / लाइव रीफ्रेश'}</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSaveMandiNotice} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मंडी सूचना पाठ (Notice Text) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={mandiNoticeInput}
                  onChange={(e) => setMandiNoticeInput(e.target.value)}
                  placeholder="उदा. बड़नगर मंडी में कल अवकाश रहेगा अथवा लहसुन व सोयाबीन की नीलामी 10:30 बजे से शुरू होगी..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[11px] text-slate-500">
                  {lastMandiSync && `अंतिम सिंक समय: ${new Date(lastMandiSync).toLocaleTimeString('hi-IN')}`}
                </span>
                <button
                  type="submit"
                  disabled={submittingNotice}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
                >
                  {submittingNotice ? 'सहेजा जा रहा है...' : 'सूचना संदेश प्रकाशित करें'}
                </button>
              </div>
            </form>
          </div>

          {/* Add / Update Commodity Price */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="border-b pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>जिंस भाव अद्यतन / नई फसल जोड़ें</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                फसल का नाम लिखें। यदि वह फसल पहले से है तो उसका भाव अपडेट हो जाएगा, अन्यथा नई फसल जुड़ जाएगी।
              </p>
            </div>

            <form onSubmit={handleSaveCommodityRate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">फसल / जिंस का नाम *</label>
                  <input
                    type="text"
                    required
                    value={rateForm.commodity}
                    onChange={(e) => setRateForm({ ...rateForm, commodity: e.target.value })}
                    placeholder="उदा. सोयाबीन, गेहूं, चना, लहसुन"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">किस्म (Variety)</label>
                  <input
                    type="text"
                    value={rateForm.variety}
                    onChange={(e) => setRateForm({ ...rateForm, variety: e.target.value })}
                    placeholder="देसी / मालवी / लोकवान"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">न्यूनतम भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.minPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, minPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मॉडल भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.modalPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, modalPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अधिकतम भाव (₹) *</label>
                  <input
                    type="number"
                    required
                    value={rateForm.maxPrice || ''}
                    onChange={(e) => setRateForm({ ...rateForm, maxPrice: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">आवक विवरण</label>
                  <input
                    type="text"
                    value={rateForm.arrivals}
                    onChange={(e) => setRateForm({ ...rateForm, arrivals: e.target.value })}
                    placeholder="उदा. 400 बोरी, सामान्य आवक"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">रुझान (Trend)</label>
                  <select
                    value={rateForm.trend}
                    onChange={(e) => setRateForm({ ...rateForm, trend: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="UP">तेजी (UP)</option>
                    <option value="DOWN">मंदी (DOWN)</option>
                    <option value="STABLE">स्थिर (STABLE)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingRate}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
                >
                  {submittingRate ? 'सहेजा जा रहा है...' : 'जिंस भाव सुरक्षित करें'}
                </button>
              </div>
            </form>
          </div>

          {/* Current Rates Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-800">वर्तमान सक्रिय जिंस भाव सूची ({mandiBhav.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                  <tr>
                    <th className="p-3">जिंस</th>
                    <th className="p-3">किस्म</th>
                    <th className="p-3 text-right">न्यूनतम</th>
                    <th className="p-3 text-right">मॉडल</th>
                    <th className="p-3 text-right">अधिकतम</th>
                    <th className="p-3 text-center">आवक</th>
                    <th className="p-3 text-right">त्वरित भरें</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {mandiBhav.map((mb, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{mb.commodity}</td>
                      <td className="p-3 text-slate-500">{mb.variety}</td>
                      <td className="p-3 text-right text-slate-600 tabular-nums">₹{mb.minPrice}</td>
                      <td className="p-3 text-right font-black text-emerald-700 tabular-nums">₹{mb.modalPrice}</td>
                      <td className="p-3 text-right text-slate-800 tabular-nums">₹{mb.maxPrice}</td>
                      <td className="p-3 text-center text-slate-500 text-[11px]">{mb.arrivals || '-'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setRateForm({
                              commodity: mb.commodity,
                              variety: mb.variety,
                              minPrice: mb.minPrice,
                              modalPrice: mb.modalPrice,
                              maxPrice: mb.maxPrice,
                              unit: mb.unit || 'प्रति क्विंटल (₹/Qtl)',
                              arrivals: mb.arrivals || 'सामान्य आवक',
                              trend: mb.trend || 'STABLE',
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition"
                        >
                          फॉर्म में भरें
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Volunteers Management (समाज सेवी सूची) */}
      {activeTab === 'VOLUNTEERS' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-amber-50">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                बड़नगर समाज सेवी दल सूची — एडमिन नियंत्रण कक्ष
              </h2>
              <p className="text-xs text-slate-500">
                यहाँ से एडमिन किसी भी समाज सेवी को सूची से स्थायी रूप से हटा (Delete) सकते हैं
              </p>
            </div>
            <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-lg">
              कुल समाज सेवी: {volunteers.length}
            </span>
          </div>
          {volunteers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              वर्तमान में कोई समाज सेवी सूची में दर्ज नहीं है।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                  <tr>
                    <th className="p-3">समाज सेवी का नाम</th>
                    <th className="p-3">मोबाइल नंबर</th>
                    <th className="p-3">वार्ड / मोहल्ला</th>
                    <th className="p-3">सेवा क्षेत्र</th>
                    <th className="p-3">उपलब्धता</th>
                    <th className="p-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {volunteers.map((vol) => (
                    <tr key={vol.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-bold text-slate-900">{vol.fullName}</td>
                      <td className="p-3 font-mono text-slate-700">{vol.mobile}</td>
                      <td className="p-3 text-slate-600">{vol.wardLocality.split('(')[0]}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {vol.preferredSeva.map((s, idx) => (
                            <span key={idx} className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 text-slate-500">{vol.availability}</td>
                      <td className="p-3 text-right">
                        {onDeleteVolunteer && (
                          <button
                            type="button"
                            onClick={() => onDeleteVolunteer(vol.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
                            title="समाज सेवी को सूची से स्थायी रूप से हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>हटाएं</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab: Jobs Management (स्व-रोजगार / रोजगार सूची) */}
      {activeTab === 'JOBS' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-blue-50">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                बड़नगर स्व-रोजगार एवं कार्य अवसर सूची — एडमिन नियंत्रण कक्ष
              </h2>
              <p className="text-xs text-slate-500">
                यहाँ से एडमिन रोजगार अथवा कार्य प्रार्थी (रिज्यूम) की किसी भी प्रविष्टि को स्थायी रूप से हटा (Delete) सकते हैं
              </p>
            </div>
            <span className="text-xs font-bold text-blue-800 bg-blue-100 px-3 py-1 rounded-lg">
              कुल रोजगार प्रविष्टियां: {jobs.length}
            </span>
          </div>
          {jobs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              वर्तमान में कोई रोजगार प्रविष्टि सूची में दर्ज नहीं है।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px] border-b">
                  <tr>
                    <th className="p-3">प्रकार</th>
                    <th className="p-3">कार्य / पद शीर्षक</th>
                    <th className="p-3">उम्मीदवार / नियोक्ता</th>
                    <th className="p-3 bg-amber-50 text-amber-950 border-x border-amber-200">पोस्टकर्ता यूजर ID</th>
                    <th className="p-3">संपर्क नंबर</th>
                    <th className="p-3">वेतन / मानदेय</th>
                    <th className="p-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {jobs.map((job) => {
                    const isSeeker = job.entryType === 'JOB_SEEKER';
                    const cleanDigits = (v?: string) => String(v || '').replace(/\D/g, '').slice(-10);
                    const matchedUser = registeredUsers.find(
                      (u) =>
                        (job.authorUserId && u.id === job.authorUserId) ||
                        (job.authorUsername &&
                          u.username &&
                          String(u.username).replace(/^@+/, '').toLowerCase() ===
                            String(job.authorUsername).replace(/^@+/, '').toLowerCase()) ||
                        (cleanDigits(job.authorMobile || job.contactNumber).length === 10 &&
                          cleanDigits(u.mobile) ===
                            cleanDigits(job.authorMobile || job.contactNumber))
                    );
                    const posterUsername =
                      String(job.authorUsername || matchedUser?.username || '')
                        .replace(/^@+/, '')
                        .trim();
                    const posterName = job.authorName || matchedUser?.fullName || '';
                    return (
                      <tr key={job.id} className="hover:bg-slate-50 transition">
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isSeeker ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {isSeeker ? 'कार्य प्रार्थी (रिज्यूम)' : 'रोजगार उपलब्ध'}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-slate-900">{job.title}</td>
                        <td className="p-3 text-slate-700">{job.businessOrEmployer}</td>
                        <td className="p-3 bg-amber-50/50 border-x border-amber-100 whitespace-nowrap">
                          {posterUsername ? (
                            <div className="space-y-0.5">
                              <span className="font-mono font-black text-blue-800 bg-white px-2 py-0.5 rounded border border-amber-300 select-all">
                                @{posterUsername}
                              </span>
                              {posterName && (
                                <div className="text-[10px] text-slate-600 font-semibold">
                                  {posterName}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-500">
                              {job.authorUserId || 'अतिथि / उपलब्ध नहीं'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono text-slate-700">{job.contactNumber}</td>
                        <td className="p-3 text-emerald-700 font-bold">{job.salaryRange}</td>
                        <td className="p-3 text-right">
                          {onDeleteJob && (
                            <button
                              type="button"
                              onClick={() => onDeleteJob(job.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
                              title="इस रोजगार प्रविष्टि को स्थायी रूप से हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>हटाएं</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Action Modal for Complaint Review */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  शिकायत समीक्षा व निराकरण: {selectedComplaint.ticketNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedComplaint.wardLocality} • नागरिक: {selectedComplaint.userName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {onDeleteComplaint && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        confirm(
                          `सुपर एडमिन पुष्टि: क्या आप जनसमस्या (${selectedComplaint.ticketNumber}) को स्थायी रूप से हटाना चाहते हैं?`
                        )
                      ) {
                        onDeleteComplaint(selectedComplaint.id);
                        setSelectedComplaint(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>हटाएं</span>
                  </button>
                )}
                <button onClick={() => setSelectedComplaint(null)} className="text-slate-400 hover:text-slate-600 text-sm">
                  ✕
                </button>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-800 block">{selectedComplaint.title}</span>
              <p className="text-slate-600 leading-snug">{selectedComplaint.description}</p>
              {selectedComplaint.mediaUrls && selectedComplaint.mediaUrls.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {selectedComplaint.mediaUrls.map((imgUrl, idx) => (
                    <a
                      key={idx}
                      href={imgUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg overflow-hidden border border-slate-200 h-20 bg-white"
                    >
                      <img src={imgUrl} alt={`फोटो ${idx + 1}`} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Existing Resolution Updates with Super Admin Delete Option */}
            {selectedComplaint.updates && selectedComplaint.updates.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-800">पूर्व निराकरण / स्थिति इतिहास:</div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  {selectedComplaint.updates.map((upd, idx) => (
                    <div key={upd.id} className="flex items-start justify-between gap-2 bg-white p-2 rounded-lg border border-slate-100 text-xs">
                      <div>
                        <span className="font-bold text-blue-900 text-[11px]">{upd.status}: </span>
                        <span className="text-slate-700">{upd.note}</span>
                      </div>
                      {onDeleteComplaintUpdate && idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('क्या आप इस निराकरण प्रविष्टि को हटाना चाहते हैं?')) {
                              onDeleteComplaintUpdate(selectedComplaint.id, upd.id);
                              setSelectedComplaint((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      updates: prev.updates.filter((u) => u.id !== upd.id),
                                    }
                                  : null
                              );
                            }
                          }}
                          className="p-1 text-red-500 hover:bg-red-50 rounded shrink-0 cursor-pointer"
                          title="निराकरण हटाएं"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleStatusSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">नई स्थिति निर्धारित करें *</label>
                <select
                  value={actionStatus}
                  onChange={(e) => setActionStatus(e.target.value as GrievanceStatus)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                >
                  <option value="UNDER_REVIEW">समीक्षा में (Under Review)</option>
                  <option value="FORWARDED_TO_AUTHORITY">संबंधित शाखा को प्रेषित (Forwarded to Authority)</option>
                  <option value="IN_PROGRESS">कार्य जारी (In Progress)</option>
                  <option value="RESOLVED">समस्या निवारित (Resolved)</option>
                  <option value="REJECTED">अमान्य / अस्वीकृत (Rejected)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">शासकीय विभाग पत्र / संदर्भ क्रमांक</label>
                <input
                  type="text"
                  placeholder="उदा. NPB/SANI/2026/892 अथवा PWD/BNG/45"
                  value={deptRef}
                  onChange={(e) => setDeptRef(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">आधिकारिक टिप्पणी (नागरिक को प्रदर्शित होगी) *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="निराकरण अथवा प्रेषण संबंधी स्पष्ट टिप्पणी लिखें..."
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  className="flex-1 py-2 border rounded-xl text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-blue-900 hover:bg-slate-900 text-white rounded-xl text-xs font-bold"
                >
                  {submitting ? 'अद्यतन हो रहा है...' : 'निराकरण स्थायी सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ban User ID Modal */}
      {banReasonModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-2 border-amber-400 max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Ban className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">यूजर ID बैन करें (Ban Account)</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  बैन करने पर यह उपयोगकर्ता तुरंत लॉगआउट हो जाएगा और दोबारा साइन-इन या साइन-अप नहीं कर सकेगा।
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-0.5">
              <p className="font-black text-slate-900">{banReasonModalUser.fullName}</p>
              <p className="font-mono font-bold text-blue-700">
                @{banReasonModalUser.username || banReasonModalUser.id} • {banReasonModalUser.mobile}
              </p>
              {banReasonModalUser.email && (
                <p className="font-mono text-slate-500">{banReasonModalUser.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                बैन करने का कारण (वैकल्पिक — यूजर को दिखेगा)
              </label>
              <input
                type="text"
                value={banReasonText}
                onChange={(e) => setBanReasonText(e.target.value)}
                placeholder="उदा. स्पैम, गलत जानकारी या नियमों का उल्लंघन"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-amber-600"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={moderationActionLoading}
                onClick={() => {
                  setBanReasonModalUser(null);
                  setBanReasonText('');
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={moderationActionLoading}
                onClick={() => handleBanToggleUser(banReasonModalUser, true, banReasonText)}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-50"
              >
                {moderationActionLoading ? 'प्रक्रिया जारी...' : '🚫 यूजर ID बैन करें'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete User ID Confirmation Modal */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-2 border-rose-500 max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-rose-950">यूजर ID स्थायी डिलीट करें?</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  क्या आप वाकई इस उपयोगकर्ता की ID को स्थायी रूप से हटाना चाहते हैं? हटाने के बाद यह यूजर तुरंत लॉगआउट हो जाएगा और इस ID से पुनः साइन-इन नहीं कर सकेगा।
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-0.5">
              <p className="font-black text-rose-950">{deleteConfirmUser.fullName}</p>
              <p className="font-mono font-bold text-rose-800">
                @{deleteConfirmUser.username || deleteConfirmUser.id} • {deleteConfirmUser.mobile}
              </p>
              {deleteConfirmUser.email && (
                <p className="font-mono text-rose-700">{deleteConfirmUser.email}</p>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={moderationActionLoading}
                onClick={() => setDeleteConfirmUser(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={moderationActionLoading}
                onClick={() => handleDeleteUserAccount(deleteConfirmUser)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-50"
              >
                {moderationActionLoading ? 'हटाया जा रहा है...' : '🗑️ स्थायी डिलीट करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
