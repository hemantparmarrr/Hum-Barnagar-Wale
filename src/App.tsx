import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  startTransition,
  Suspense,
  lazy,
} from 'react';
import { Header } from './components/Header';
import {
  startAutoSmoothnessGuard,
  scheduleWhenSmooth,
  shouldDeferBackgroundWork,
  getAdaptiveIntervalMs,
} from './utils/autoSmoothnessGuard';
import { BottomNav } from './components/BottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { MobileAutoInstallPrompt } from './components/MobileAutoInstallPrompt';
import {
  isDeviceMarkedInstalled,
  isRunningAsInstalledApp,
  reportAppInstallation,
} from './utils/appInstallTracker';
import {
  getStoredAppLanguage,
  isValidAppLanguageCode,
  saveStoredAppLanguage,
  useAppLanguageTranslation,
} from './utils/appTranslator';
import { HomeView } from './components/HomeView';
import {
  DEFAULT_HOME_SEARCH_BAR_CONFIG,
  GlobalSearchDataset,
  GlobalSearchResultItem,
} from './components/HomeGlobalSearchBar';
import { RightMenuDrawer } from './components/RightMenuDrawer';
import {
  DEFAULT_RIGHT_MENU_CONFIG,
  sanitizeRightMenuConfig,
} from './utils/rightMenuConfig';
import { WelcomeEntryGate } from './components/WelcomeEntryGate';
import { AuthModal } from './components/AuthModal';
import { FriendsConnectModal } from './components/FriendsConnectModal';
import {
  SectionSubSectionsSuite,
  CustomMainSectionPageView,
  DEFAULT_SECTION_ARCHITECTURE,
} from './components/SectionSubSectionsManager';
import {
  SocialFollowFooter,
  DEFAULT_FOOTER_SOCIAL_CONFIG,
  FOOTER_SOCIAL_SCHEMA_VERSION,
} from './components/SocialFollowFooter';
import { AdBannerZone, DEFAULT_AD_BANNERS_CONFIG } from './components/AdBannerZones';
import {
  DIRECTORY_DEFAULT_CATEGORIES,
  AVASHYAKTA_DEFAULT_CATEGORIES,
  DEFAULT_ABOUT_SANSTHA_DATA,
} from './data/sectionDefaults';
import { DEFAULT_LEGAL_PAGES_CONFIG } from './data/legalPagesDefaults';
import type { AIAssistantTab } from './components/BarnagarAIAssistantHub';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  isFirebaseSuperAdminSignedIn,
  saveAdminSettingToFirestore,
  loadAllAdminSettingsFromFirestore,
} from './firebase';

const BloodDonationView = lazy(() =>
  import('./components/BloodDonationView').then((m) => ({ default: m.BloodDonationView }))
);
const CivicComplaintsView = lazy(() =>
  import('./components/CivicComplaintsView').then((m) => ({ default: m.CivicComplaintsView }))
);
const SahyogView = lazy(() =>
  import('./components/SahyogView').then((m) => ({ default: m.SahyogView }))
);
const DirectoryView = lazy(() =>
  import('./components/DirectoryView').then((m) => ({ default: m.DirectoryView }))
);
const EmergencyContactsView = lazy(() =>
  import('./components/EmergencyContactsView').then((m) => ({ default: m.EmergencyContactsView }))
);
const HospitalsView = lazy(() =>
  import('./components/HospitalsView').then((m) => ({ default: m.HospitalsView }))
);
const NewsView = lazy(() =>
  import('./components/NewsView').then((m) => ({ default: m.NewsView }))
);
const PollsView = lazy(() =>
  import('./components/PollsView').then((m) => ({ default: m.PollsView }))
);
const MoreServicesView = lazy(() =>
  import('./components/MoreServicesView').then((m) => ({ default: m.MoreServicesView }))
);
const AdminPortalView = lazy(() =>
  import('./components/AdminPortalView').then((m) => ({ default: m.AdminPortalView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const FamousCultureView = lazy(() =>
  import('./components/FamousCultureView').then((m) => ({ default: m.FamousCultureView }))
);
const MembershipView = lazy(() =>
  import('./components/MembershipView').then((m) => ({ default: m.MembershipView }))
);
const NewspapersView = lazy(() =>
  import('./components/NewspapersView').then((m) => ({ default: m.NewspapersView }))
);
const AvashyaktaView = lazy(() =>
  import('./components/AvashyaktaView').then((m) => ({ default: m.AvashyaktaView }))
);
const TransportTimetableView = lazy(() =>
  import('./components/TransportTimetableView').then((m) => ({ default: m.TransportTimetableView }))
);
const AboutSansthaView = lazy(() =>
  import('./components/AboutSansthaView').then((m) => ({ default: m.AboutSansthaView }))
);
const LegalPagesView = lazy(() =>
  import('./components/LegalPagesView').then((m) => ({ default: m.LegalPagesView }))
);
const RentalPropertyAndItemsView = lazy(() =>
  import('./components/RentalPropertyAndItemsView').then((m) => ({
    default: m.RentalPropertyAndItemsView,
  }))
);
const NotificationCenterView = lazy(() =>
  import('./components/NotificationCenterView').then((m) => ({
    default: m.NotificationCenterView,
  }))
);
const BarnagarAIAssistantHub = lazy(() =>
  import('./components/BarnagarAIAssistantHub').then((m) => ({
    default: m.BarnagarAIAssistantHub,
  }))
);
const MessengerView = lazy(() =>
  import('./components/MessengerView').then((m) => ({
    default: m.MessengerView,
  }))
);

const forceScrollToHeaderTop = () => {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.scrollTop = 0;
  } catch {
    try {
      window.scrollTo(0, 0);
    } catch {}
  }
};

const SectionMountScrollReset: React.FC<{ viewKey: string }> = ({ viewKey }) => {
  useLayoutEffect(() => {
    forceScrollToHeaderTop();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      forceScrollToHeaderTop();
      raf2 = window.requestAnimationFrame(() => {
        forceScrollToHeaderTop();
      });
    });
    const t = window.setTimeout(() => {
      forceScrollToHeaderTop();
    }, 90);
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(t);
    };
  }, [viewKey]);
  return null;
};

const LazyViewFallback: React.FC = () => {
  useLayoutEffect(() => {
    forceScrollToHeaderTop();
  }, []);
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 p-6 text-slate-600">
      <div className="w-8 h-8 rounded-full border-3 border-[#1e3a8a] border-t-transparent animate-spin" />
      <span className="text-xs font-bold">लोड हो रहा है...</span>
    </div>
  );
};
import {
  INITIAL_COMPLAINTS,
  INITIAL_BLOOD_DONORS,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_CAMPAIGNS,
  INITIAL_TRANSACTIONS,
  INITIAL_BUSINESS_LISTINGS,
  INITIAL_NEWS,
  MANDI_BHAV_DATA,
  INITIAL_MANDI_NOTICE,
  IMPORTANT_CONTACTS,
  INITIAL_POLLS,
  INITIAL_CITIZEN_OPINIONS,
  INITIAL_ASSISTANCE_REQUESTS,
  INITIAL_JOBS,
  INITIAL_VOLUNTEERS,
  INITIAL_LOST_FOUND,
  INITIAL_AUDIT_LOGS,
  INITIAL_FAMOUS_TEMPLES,
  INITIAL_FAMOUS_FOOD_SHOPS,
  INITIAL_BARNAGAR_GAURAV,
  INITIAL_SOCIAL_POSTS,
  INITIAL_TRANSPORT_TIMETABLE,
} from './data/seedData';
import {
  CivicComplaint,
  BloodDonor,
  BloodRequest,
  DonationCampaign,
  DonationTransaction,
  BusinessListing,
  NewsArticle,
  DevDarshanEntry,
  DevDarshanPromoterAssignment,
  ImportantContact,
  HospitalListing,
  CivicPoll,
  CitizenOpinion,
  SocialAssistanceRequest,
  JobListing,
  VolunteerRegistration,
  LostFoundItem,
  AuditLog,
  FamousTemple,
  FamousFoodShop,
  MandiBhavItem,
  MandiDailySnapshot,
  SocialPost,
  PostReactionType,
  SocialStory,
  AppNotification,
  GrievanceStatus,
  User,
  SansthaMember,
  MembershipRules,
  BarnagarNewspaperSection,
  BarnagarNewspaperEdition,
  BarnagarGaurav,
  AvashyaktaWorkerProfile,
  AboutSansthaData,
  LegalPageKey,
  LegalPagesConfig,
  ItemFeedbackReview,
  SectionArchitectureConfig,
  TransportTimetableItem,
  FooterSocialConfig,
  AdBannersConfig,
  UserModerationConfig,
  HomeSearchBarConfig,
  RightMenuDrawerConfig,
  AppLanguageCode,
  FriendshipState,
  PendingListingForSahyog,
  RentalItem,
} from './types';
import {
  HeartHandshake,
  ShieldCheck,
  PhoneCall,
  MapPin,
  Clock,
  ExternalLink,
  X,
  CreditCard,
  Lock,
  User as UserIcon,
  Link2,
  Copy,
  Share2,
  Check,
  Monitor,
  Smartphone,
} from 'lucide-react';

const SECTION_META: Record<string, { label: string; path: string }> = {
  home: { label: 'मुख्य पृष्ठ (होम)', path: '/' },
  posts: { label: 'बड़नगर उपयोगी', path: '/posts' },
  rentals: { label: 'किराए पर उपलब्ध', path: '/rentals' },
  membership: { label: 'संस्था सदस्यता', path: '/membership/business' },
  'membership-business': {
    label: 'व्यावसायिक सहयोग (₹6,000)',
    path: '/membership/business',
  },
  'membership-individual': {
    label: 'व्यक्तिगत सहयोग (₹1,100)',
    path: '/membership/individual',
  },
  newspapers: { label: 'बड़नगर अखबार', path: '/newspapers' },
  famous: { label: 'बड़नगर प्रसिद्ध (मंदिर, खान-पान एवं गौरव)', path: '/famous/temples' },
  'famous-temples': { label: 'बड़नगर प्रसिद्ध — प्रसिद्ध मंदिर', path: '/famous/temples' },
  'famous-food': { label: 'बड़नगर प्रसिद्ध — प्रसिद्ध खान-पान व फूड', path: '/famous/food' },
  'famous-gaurav': { label: 'बड़नगर प्रसिद्ध — बड़नगर के गौरव', path: '/famous/gaurav' },
  transport: { label: 'वाहन समय सारणी (बस, ट्रेन एवं बाहरी बस समय सारणी)', path: '/transport' },
  'transport-bus': { label: 'वाहन समय सारणी — बस समय सारणी', path: '/transport/bus' },
  'transport-train': { label: 'वाहन समय सारणी — ट्रेन समय सारणी', path: '/transport/train' },
  'transport-outstation-bus': { label: 'वाहन समय सारणी — बाहरी बस (अन्य शहरों से बड़नगर के लिए बस)', path: '/transport/outstation-bus' },
  avashyakta: { label: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर सेवाएं)', path: '/avashyakta' },
  'about-sanstha': { label: 'संस्था के बारे में जानकारी (About Us — हम बड़नगर वाले)', path: '/about-us' },
  'privacy-policy': { label: 'गोपनीयता नीति (Privacy Policy)', path: '/privacy-policy' },
  'terms-and-conditions': { label: 'नियम एवं शर्तें (Terms & Conditions)', path: '/terms-and-conditions' },
  disclaimer: { label: 'अस्वीकरण (Disclaimer)', path: '/disclaimer' },
  blood: { label: 'रक्तदान एवं आपातकालीन सेवा', path: '/blood' },
  complaints: { label: 'जनसमस्या निवारण पोर्टल', path: '/complaints' },
  sahyog: { label: 'जनसहयोग (Donation)', path: '/sahyog' },
  temples: { label: 'बड़नगर प्रसिद्ध — मंदिर', path: '/famous/temples' },
  food: { label: 'बड़नगर प्रसिद्ध — खान-पान व फूड', path: '/famous/food' },
  gaurav: { label: 'बड़नगर प्रसिद्ध — बड़नगर के गौरव', path: '/famous/gaurav' },
  directory: { label: 'स्थानीय बाजार व व्यापार निर्देशिका', path: '/directory' },
  hospitals: { label: 'बड़नगर अस्पताल और क्लिनिक निर्देशिका', path: '/hospitals' },
  contacts: { label: 'अस्पताल व आपातकालीन संपर्क निर्देशिका', path: '/contacts' },
  news: { label: 'बड़नगर अपडेट', path: '/news' },
  polls: { label: 'सक्रिय जनमत पोल (Polls)', path: '/polls' },
  opinions: { label: 'जनता की राय व सुझाव मंच', path: '/opinions' },
  assistance: { label: 'जरूरतमंदों की सहायता', path: '/assistance' },
  jobs: { label: 'स्व-रोजगार एवं कार्य', path: '/jobs' },
  volunteers: { label: 'समाज सेवी बनें', path: '/volunteers' },
  'lost-found': { label: 'बड़नगर खोया-पाया केंद्र', path: '/lost-found' },
  notifications: { label: 'नोटिफिकेशन सेंटर (सूचना एवं अलर्ट इतिहास)', path: '/notifications' },
  messenger: { label: 'मैसेंजर (प्रोफाइल चैट)', path: '/messenger' },
  profile: { label: 'मेरी नागरिक प्रोफाइल', path: '/profile' },
  admin: { label: 'प्रशासनिक नियंत्रण कक्ष', path: '/admin' },
  'ai-assistant': { label: 'बड़नगर स्मार्ट AI सहायक (चैट, वॉइस, Google Search व Maps)', path: '/ai-assistant' },
};

function parseRouteFromLocation(): {
  tab: string;
  moreSec: string;
  admin: boolean;
  ticket?: string;
  membershipType: 'INDIVIDUAL' | 'BUSINESS';
  famousSubTab: 'TEMPLES' | 'FOOD' | 'GAURAV';
  famousItemId?: string;
  directoryItemId?: string;
  directoryProductId?: string;
  pollsSubTab: 'OPINIONS' | 'POLLS';
  lostFoundItemId?: string;
  jobItemId?: string;
  avashyaktaItemId?: string;
  hospitalItemId?: string;
  newsItemId?: string;
  devDarshanItemId?: string;
  transportSubTab?: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS';
  subSectionId?: string;
  selectedPostId?: string;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const querySection = (params.get('section') || '').trim().toLowerCase();
    const queryType = (params.get('type') || '').trim().toLowerCase();
    const ticketParam = (params.get('ticket') || '').trim() || undefined;
    const itemParam = (params.get('item') || '').trim() || undefined;
    const darshanParam = (params.get('darshan') || '').trim() || undefined;
    const productParam = (params.get('product') || '').trim() || undefined;
    const postParam = (params.get('post') || '').trim() || undefined;
    const subQueryParam = (params.get('sub') || '').trim() || undefined;
    const hashSection = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
    const rawOriginalParts = window.location.pathname
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .map((p) => decodeURIComponent(p));
    const rawLowerParts = window.location.pathname
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase()
      .split('/')
      .filter(Boolean);

    const subIdx = rawLowerParts.findIndex((p) => p === 'sub');
    const subSectionId =
      subIdx >= 0 && rawOriginalParts[subIdx + 1]
        ? rawOriginalParts[subIdx + 1]
        : subQueryParam;

    const originalPathParts =
      subIdx >= 0 ? rawOriginalParts.slice(0, subIdx) : rawOriginalParts;
    const pathParts = subIdx >= 0 ? rawLowerParts.slice(0, subIdx) : rawLowerParts;

    let membershipType: 'INDIVIDUAL' | 'BUSINESS' =
      queryType === 'individual' || queryType === 'vyaktigat' ? 'INDIVIDUAL' : 'BUSINESS';

    // Handle /post/:postId (opens focused post on Home) or /posts (opens बड़नगर उपयोगी)
    if (pathParts[0] === 'post' || pathParts[0] === 'posts') {
      const targetPostId = originalPathParts[1] || itemParam || postParam;
      return {
        tab: pathParts[0] === 'post' || Boolean(targetPostId) ? 'home' : 'posts',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
        selectedPostId: targetPostId,
      };
    }

    // Handle /rentals or /rental
    if (pathParts[0] === 'rentals' || pathParts[0] === 'rental' || pathParts[0] === 'rent') {
      return {
        tab: 'rentals',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (pathParts[0] === 'membership') {
      if (pathParts[1] === 'individual' || pathParts[1] === 'vyaktigat') {
        membershipType = 'INDIVIDUAL';
      } else {
        membershipType = 'BUSINESS';
      }
      return {
        tab: 'membership',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /directory, /business/:itemId, /shop/:itemId, and /directory/:itemId/product/:productId
    if (
      pathParts[0] === 'directory' ||
      pathParts[0] === 'market' ||
      pathParts[0] === 'bazar' ||
      pathParts[0] === 'business' ||
      pathParts[0] === 'shop'
    ) {
      const parsedProductId =
        pathParts[2] === 'product' && originalPathParts[3]
          ? originalPathParts[3]
          : originalPathParts[2] && pathParts[2] !== 'product'
          ? originalPathParts[2]
          : productParam;
      return {
        tab: 'directory',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        directoryItemId: originalPathParts[1] || itemParam,
        directoryProductId: parsedProductId,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /sahyog, /donation, /jansahyog, /jan-sahyog
    if (
      pathParts[0] === 'sahyog' ||
      pathParts[0] === 'donation' ||
      pathParts[0] === 'jansahyog' ||
      pathParts[0] === 'jan-sahyog'
    ) {
      return {
        tab: 'sahyog',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /transport, /transport/bus, /transport/train, /transport/outstation-bus
    if (
      pathParts[0] === 'transport' ||
      pathParts[0] === 'vahan' ||
      pathParts[0] === 'bus-timetable' ||
      pathParts[0] === 'train-timetable'
    ) {
      const sub = pathParts[1] || '';
      let transportSubTab: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS' = 'BUS';
      if (pathParts[0] === 'train-timetable' || sub === 'train' || queryType === 'train') {
        transportSubTab = 'TRAIN';
      } else if (
        sub === 'outstation-bus' ||
        sub === 'outstation' ||
        queryType === 'outstation-bus' ||
        queryType === 'outstation'
      ) {
        transportSubTab = 'OUTSTATION_BUS';
      } else {
        transportSubTab = 'BUS';
      }
      return {
        tab: 'transport',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        transportSubTab,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /avashyakta and /avashyakta/:itemId
    if (pathParts[0] === 'avashyakta' || pathParts[0] === 'services' || pathParts[0] === 'karigar') {
      return {
        tab: 'avashyakta',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        avashyaktaItemId: originalPathParts[1] || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /hospitals and /hospitals/:hospitalId
    if (pathParts[0] === 'hospitals' || pathParts[0] === 'hospital') {
      return {
        tab: 'hospitals',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        hospitalItemId: originalPathParts[1] || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /dev-darshan/:id or /darshan/:id
    if (pathParts[0] === 'dev-darshan' || pathParts[0] === 'darshan') {
      return {
        tab: 'news',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        devDarshanItemId: originalPathParts[1] || darshanParam || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /news, /news/:newsId, /news/darshan/:id, /samachar/:newsId
    if (pathParts[0] === 'news' || pathParts[0] === 'samachar' || pathParts[0] === 'update') {
      if (pathParts[1] === 'darshan' || pathParts[1] === 'dev-darshan') {
        return {
          tab: 'news',
          moreSec: 'assistance',
          admin: false,
          ticket: ticketParam,
          membershipType,
          famousSubTab: 'TEMPLES',
          devDarshanItemId: originalPathParts[2] || darshanParam || itemParam,
          pollsSubTab: 'OPINIONS',
          subSectionId,
        };
      }
      return {
        tab: 'news',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        newsItemId: originalPathParts[1] || itemParam,
        devDarshanItemId: !originalPathParts[1] ? darshanParam : undefined,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /complaints, /complaints/:ticketOrId, /complaint/:ticketOrId, /grievance/:ticketOrId
    if (
      pathParts[0] === 'complaints' ||
      pathParts[0] === 'complaint' ||
      pathParts[0] === 'grievance'
    ) {
      return {
        tab: 'complaints',
        moreSec: 'assistance',
        admin: false,
        ticket: originalPathParts[1] || ticketParam || itemParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /about-sanstha, /about-us, /about, /sanstha-parichay
    if (
      pathParts[0] === 'about-sanstha' ||
      pathParts[0] === 'about-us' ||
      pathParts[0] === 'about' ||
      pathParts[0] === 'sanstha-parichay'
    ) {
      return {
        tab: 'about-sanstha',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle mandatory legal pages: /privacy-policy, /terms-and-conditions, /disclaimer
    if (pathParts[0] === 'privacy-policy' || pathParts[0] === 'privacy') {
      return {
        tab: 'privacy-policy',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (pathParts[0] === 'terms-and-conditions' || pathParts[0] === 'terms') {
      return {
        tab: 'terms-and-conditions',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (pathParts[0] === 'disclaimer') {
      return {
        tab: 'disclaimer',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    // Handle /opinions, /polls, /polls/opinions, /polls/vote
    if (pathParts[0] === 'opinions' || pathParts[0] === 'rai') {
      return {
        tab: 'polls',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (pathParts[0] === 'polls') {
      const sub = pathParts[1] || '';
      const pollsSubTab: 'OPINIONS' | 'POLLS' =
        sub === 'opinions' || sub === 'rai' ? 'OPINIONS' : 'POLLS';
      return {
        tab: 'polls',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab,
        subSectionId,
      };
    }

    // Handle /lost-found and /lost-found/:itemId
    if (pathParts[0] === 'lost-found' || (pathParts[0] === 'more' && pathParts[1] === 'lost-found')) {
      const lfId = pathParts[0] === 'lost-found' ? originalPathParts[1] : originalPathParts[2];
      return {
        tab: 'more',
        moreSec: 'lost-found',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        lostFoundItemId: lfId || itemParam,
        subSectionId,
      };
    }

    // Handle /jobs, /jobs/:itemId, /job/:itemId, /more/jobs/:itemId
    if (
      pathParts[0] === 'jobs' ||
      pathParts[0] === 'job' ||
      (pathParts[0] === 'more' && (pathParts[1] === 'jobs' || pathParts[1] === 'job'))
    ) {
      const jId =
        pathParts[0] === 'jobs' || pathParts[0] === 'job'
          ? originalPathParts[1]
          : originalPathParts[2];
      return {
        tab: 'more',
        moreSec: 'jobs',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        jobItemId: jId || itemParam,
        subSectionId,
      };
    }

    // Handle /famous, /famous/temples, /famous/food, /famous/gaurav, and /famous/:sub/:itemId
    if (pathParts[0] === 'famous' || pathParts[0] === 'culture') {
      const sub = pathParts[1] || '';
      let famousSubTab: 'TEMPLES' | 'FOOD' | 'GAURAV' = 'TEMPLES';
      let famousItemId = itemParam;
      if (sub === 'food' || sub === 'khanpan') {
        famousSubTab = 'FOOD';
        if (originalPathParts[2]) famousItemId = originalPathParts[2];
      } else if (sub === 'gaurav' || sub === 'barnagar-gaurav') {
        famousSubTab = 'GAURAV';
        if (originalPathParts[2]) famousItemId = originalPathParts[2];
      } else if (sub === 'temples' || sub === 'mandir') {
        famousSubTab = 'TEMPLES';
        if (originalPathParts[2]) famousItemId = originalPathParts[2];
      }
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab,
        famousItemId,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (pathParts[0] === 'temples' || pathParts[0] === 'mandir') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        famousItemId: originalPathParts[1] || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (pathParts[0] === 'food' || pathParts[0] === 'khanpan') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'FOOD',
        famousItemId: originalPathParts[1] || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (pathParts[0] === 'gaurav' || pathParts[0] === 'barnagar-gaurav') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'GAURAV',
        famousItemId: originalPathParts[1] || itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    const candidate =
      querySection ||
      hashSection ||
      (pathParts[0] === 'more' && pathParts[1] ? pathParts[1] : pathParts[0]) ||
      'home';

    if (
      candidate === 'membership-business' ||
      candidate === 'membership/business' ||
      candidate === 'vyavsayik-sadasyata'
    ) {
      return {
        tab: 'membership',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType: 'BUSINESS',
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (
      candidate === 'membership-individual' ||
      candidate === 'membership/individual' ||
      candidate === 'vyaktigat-sadasyata'
    ) {
      return {
        tab: 'membership',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType: 'INDIVIDUAL',
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }

    if (candidate === 'admin') {
      return {
        tab: 'home',
        moreSec: 'assistance',
        admin: true,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (['assistance', 'jobs', 'volunteers', 'lost-found'].includes(candidate)) {
      return {
        tab: 'more',
        moreSec: candidate,
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        lostFoundItemId: candidate === 'lost-found' ? itemParam : undefined,
        jobItemId: candidate === 'jobs' ? itemParam : undefined,
        subSectionId,
      };
    }
    if (candidate === 'more') {
      return {
        tab: 'more',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'mandi') {
      return {
        tab: 'news',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'famous' || candidate === 'culture' || candidate === 'temples' || candidate === 'famous/temples') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        famousItemId: itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'food' || candidate === 'famous/food') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'FOOD',
        famousItemId: itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'gaurav' || candidate === 'barnagar-gaurav' || candidate === 'famous/gaurav') {
      return {
        tab: 'famous',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'GAURAV',
        famousItemId: itemParam,
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'opinions') {
      return {
        tab: 'polls',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (candidate === 'donation' || candidate === 'jansahyog' || candidate === 'jan-sahyog') {
      return {
        tab: 'sahyog',
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        pollsSubTab: 'OPINIONS',
        subSectionId,
      };
    }
    if (
      candidate.startsWith('custom-') ||
      [
        'home',
        'membership',
        'newspapers',
        'famous',
        'transport',
        'avashyakta',
        'about-sanstha',
        'privacy-policy',
        'terms-and-conditions',
        'disclaimer',
        'blood',
        'complaints',
        'sahyog',
        'directory',
        'hospitals',
        'contacts',
        'news',
        'polls',
        'notifications',
        'messenger',
        'profile',
      ].includes(candidate)
    ) {
      return {
        tab: candidate,
        moreSec: 'assistance',
        admin: false,
        ticket: ticketParam,
        membershipType,
        famousSubTab: 'TEMPLES',
        directoryItemId: candidate === 'directory' ? itemParam : undefined,
        directoryProductId: candidate === 'directory' ? productParam : undefined,
        avashyaktaItemId: candidate === 'avashyakta' ? itemParam : undefined,
        pollsSubTab: candidate === 'polls' ? 'POLLS' : 'OPINIONS',
        subSectionId,
        selectedPostId: candidate === 'home' ? postParam || itemParam : undefined,
      };
    }
  } catch {}
  return {
    tab: 'home',
    moreSec: 'assistance',
    admin: false,
    membershipType: 'BUSINESS',
    famousSubTab: 'TEMPLES',
    pollsSubTab: 'OPINIONS',
  };
}

function usePersistAfterMount(effect: () => void, deps: React.DependencyList) {
  const hasMountedRef = useRef(false);
  const effectRef = useRef(effect);
  effectRef.current = effect;
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    return scheduleWhenSmooth(() => {
      effectRef.current();
    }, getAdaptiveIntervalMs(450));
  }, deps);
}

// Fast structural signature comparison to skip redundant React re-renders & localStorage writes when server data hasn't changed
function areCollectionArraysEqual<T extends Record<string, any>>(
  prev: T[],
  next: T[]
): boolean {
  if (prev === next) return true;
  if (!Array.isArray(prev) || !Array.isArray(next)) return false;
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i++) {
    const a = prev[i];
    const b = next[i];
    if (a === b) continue;
    if (!a || !b) return false;
    if (
      a.id !== b.id ||
      a.updatedAt !== b.updatedAt ||
      a.createdAt !== b.createdAt ||
      a.sortOrder !== b.sortOrder ||
      a.isHidden !== b.isHidden ||
      a.status !== b.status ||
      a.likes !== b.likes ||
      a.title !== b.title ||
      a.name !== b.name ||
      a.vehicleName !== b.vehicleName ||
      a.businessName !== b.businessName ||
      a.departureTime !== b.departureTime ||
      a.barnagarArrivalTime !== b.barnagarArrivalTime ||
      (Array.isArray(a.comments) ? a.comments.length : -1) !==
        (Array.isArray(b.comments) ? b.comments.length : -1) ||
      (Array.isArray(a.editions) ? a.editions.length : -1) !==
        (Array.isArray(b.editions) ? b.editions.length : -1) ||
      (Array.isArray(a.updates) ? a.updates.length : -1) !==
        (Array.isArray(b.updates) ? b.updates.length : -1) ||
      (Array.isArray(a.galleryPhotos) ? a.galleryPhotos.length : -1) !==
        (Array.isArray(b.galleryPhotos) ? b.galleryPhotos.length : -1) ||
      (Array.isArray(a.options) ? a.options.length : -1) !==
        (Array.isArray(b.options) ? b.options.length : -1)
    ) {
      return false;
    }
  }
  return true;
}

export default function App() {
  const initialRoute = parseRouteFromLocation();
  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [moreSection, setMoreSection] = useState<string>(initialRoute.moreSec);
  const [isAdminMode, setIsAdminMode] = useState<boolean>(initialRoute.admin);
  const [trackedTicket, setTrackedTicket] = useState<string | undefined>(initialRoute.ticket);
  const [membershipType, setMembershipType] = useState<'INDIVIDUAL' | 'BUSINESS'>(
    initialRoute.membershipType
  );
  const [famousSubTab, setFamousSubTab] = useState<'TEMPLES' | 'FOOD' | 'GAURAV'>(
    initialRoute.famousSubTab
  );
  const [famousItemId, setFamousItemId] = useState<string | undefined>(
    initialRoute.famousItemId
  );
  const [directoryItemId, setDirectoryItemId] = useState<string | undefined>(
    initialRoute.directoryItemId
  );
  const [directoryProductId, setDirectoryProductId] = useState<string | undefined>(
    initialRoute.directoryProductId
  );
  const [avashyaktaItemId, setAvashyaktaItemId] = useState<string | undefined>(
    initialRoute.avashyaktaItemId
  );
  const [hospitalItemId, setHospitalItemId] = useState<string | undefined>(
    initialRoute.hospitalItemId
  );
  const [newsItemId, setNewsItemId] = useState<string | undefined>(
    initialRoute.newsItemId
  );
  const [devDarshanItemId, setDevDarshanItemId] = useState<string | undefined>(
    initialRoute.devDarshanItemId
  );
  const [friendshipState, setFriendshipState] = useState<FriendshipState>({
    friends: [],
    incomingRequests: [],
    outgoingRequests: [],
  });
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [friendsModalInitialTab, setFriendsModalInitialTab] = useState<
    'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT'
  >('SEARCH');
  const [transportSubTab, setTransportSubTab] = useState<'BUS' | 'TRAIN' | 'OUTSTATION_BUS'>(
    initialRoute.transportSubTab || 'BUS'
  );
  const [pollsSubTab, setPollsSubTab] = useState<'OPINIONS' | 'POLLS'>(
    initialRoute.pollsSubTab
  );
  const [lostFoundItemId, setLostFoundItemId] = useState<string | undefined>(
    initialRoute.lostFoundItemId
  );
  const [jobItemId, setJobItemId] = useState<string | undefined>(
    initialRoute.jobItemId
  );
  const [activeSubSectionId, setActiveSubSectionId] = useState<string | undefined>(
    initialRoute.subSectionId
  );
  const [selectedPostId, setSelectedPostId] = useState<string | undefined>(
    initialRoute.selectedPostId
  );
  const [selectedNewspaperFolder, setSelectedNewspaperFolder] = useState<{
    newspaperId?: string;
    dateKey?: string;
  } | null>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const npId = p.get('newspaperId') || undefined;
      const dt = p.get('date') || undefined;
      if (npId || dt) return { newspaperId: npId, dateKey: dt };
    }
    return null;
  });
  const [showMoreSheet, setShowMoreSheet] = useState<boolean>(false);
  const [copiedSectionLink, setCopiedSectionLink] = useState<boolean>(false);
  const detectDesktopScreen = (): boolean => {
    if (typeof window === 'undefined') return true;
    try {
      const isMobileUa = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent || ''
      );
      return window.innerWidth >= 900 && !isMobileUa;
    } catch {
      return false;
    }
  };

  const [siteViewMode, setSiteViewMode] = useState<'mobile' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    try {
      const qView = new URLSearchParams(window.location.search).get('view');
      if (qView === 'desktop' || qView === 'mobile') return qView;
      const isStandaloneApp =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        (window.navigator as any)?.standalone === true;
      const isDesktop = detectDesktopScreen();
      if (isStandaloneApp && !isDesktop) return 'mobile';
      // Honor explicit manual user choice only (ignore legacy auto-saved 'mobile' values)
      const manualChoice = localStorage.getItem('bn_site_view_mode_manual');
      if (manualChoice === 'desktop' || manualChoice === 'mobile') return manualChoice;
      return isDesktop ? 'desktop' : 'mobile';
    } catch {}
    return 'desktop';
  });

  useLayoutEffect(() => {
    try {
      document.documentElement.setAttribute('data-view-mode', siteViewMode);
      const viewportMeta = document.querySelector('meta[name="viewport"]');
      if (viewportMeta) {
        const isNarrowHardwareScreen = window.screen && window.screen.width < 900;
        if (siteViewMode === 'desktop' && isNarrowHardwareScreen) {
          viewportMeta.setAttribute(
            'content',
            'width=1100, initial-scale=0.35, minimum-scale=0.25, maximum-scale=3.0, user-scalable=yes, viewport-fit=cover'
          );
        } else {
          viewportMeta.setAttribute(
            'content',
            'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
          );
        }
      }
    } catch {}
  }, [siteViewMode]);

  useEffect(() => {
    const onResize = () => {
      try {
        const manualChoice = localStorage.getItem('bn_site_view_mode_manual');
        if (manualChoice === 'desktop' || manualChoice === 'mobile') return;
        const qView = new URLSearchParams(window.location.search).get('view');
        if (qView === 'desktop' || qView === 'mobile') return;
        setSiteViewMode(detectDesktopScreen() ? 'desktop' : 'mobile');
      } catch {}
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleToggleSiteViewMode = () => {
    setSiteViewMode((prev) => {
      const next = prev === 'mobile' ? 'desktop' : 'mobile';
      try {
        localStorage.setItem('bn_site_view_mode_manual', next);
      } catch {}
      return next;
    });
  };

  // User Profile & Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('bn_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // App-wide Language Preference (synced with Profile + localStorage)
  const [appLanguage, setAppLanguage] = useState<AppLanguageCode>(() => {
    try {
      const savedUserRaw = localStorage.getItem('bn_current_user');
      if (savedUserRaw) {
        const parsedUser = JSON.parse(savedUserRaw);
        if (isValidAppLanguageCode(parsedUser?.preferredLanguage)) {
          return parsedUser.preferredLanguage;
        }
      }
    } catch {}
    return getStoredAppLanguage('hi');
  });

  useEffect(() => {
    if (currentUser?.preferredLanguage && isValidAppLanguageCode(currentUser.preferredLanguage)) {
      setAppLanguage(currentUser.preferredLanguage);
      saveStoredAppLanguage(currentUser.preferredLanguage);
    }
  }, [currentUser?.id, currentUser?.preferredLanguage]);

  const { isTranslating, translationError, clearTranslationError } =
    useAppLanguageTranslation(appLanguage);

  // Right 3-Line Menu Drawer & Real-Time Messenger Unread Badge State
  const [isRightMenuOpen, setIsRightMenuOpen] = useState(false);
  const [messengerUnreadCount, setMessengerUnreadCount] = useState(0);
  const [initialMessengerPeerId, setInitialMessengerPeerId] = useState<string | null>(null);
  const [adminPortalInitialTab, setAdminPortalInitialTab] = useState<'OVERVIEW' | 'SECTIONS' | undefined>(undefined);

  useEffect(() => {
    if (!currentUser?.id) {
      setMessengerUnreadCount(0);
      return;
    }
    let cancelled = false;
    const syncUnread = async () => {
      try {
        const res = await fetch(
          `/api/messenger/conversations?userId=${encodeURIComponent(currentUser.id)}`
        );
        const data = await res.json().catch(() => ({}));
        if (!cancelled && data?.success) {
          setMessengerUnreadCount(Number(data.totalUnread || 0));
        }
      } catch {}
    };
    void syncUnread();
    const timer = window.setInterval(() => {
      if (!document.hidden) void syncUnread();
    }, 25000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [currentUser?.id]);

  // Track unique mobile/PWA installations automatically so Admin can view exact installed device count
  useEffect(() => {
    const userPayload = currentUser
      ? {
          id: currentUser.id,
          fullName: currentUser.fullName,
          mobile: currentUser.mobile,
          wardLocality: currentUser.wardLocality,
        }
      : null;

    if (isRunningAsInstalledApp() || isDeviceMarkedInstalled()) {
      reportAppInstallation({
        installSource: isRunningAsInstalledApp() ? 'STANDALONE_LAUNCH' : 'PWA_PROMPT',
        user: userPayload,
      });
    }

    const onInstalledEvent = () => {
      reportAppInstallation({
        installSource: 'PWA_PROMPT',
        force: true,
        user: userPayload,
      });
    };
    window.addEventListener('appinstalled', onInstalledEvent);
    window.addEventListener('pwa-installed', onInstalledEvent);
    return () => {
      window.removeEventListener('appinstalled', onInstalledEvent);
      window.removeEventListener('pwa-installed', onInstalledEvent);
    };
  }, [currentUser?.id, currentUser?.mobile, currentUser?.fullName, currentUser?.wardLocality]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'SIGNIN' | 'SIGNUP'>('SIGNUP');
  const isSuperAdminEmailClient = (email?: string | null) =>
    String(email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com';

  const isSuperAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'SUPER_ADMIN' ||
        currentUser.role === 'MAIN_ADMIN' ||
        isSuperAdminEmailClient(currentUser.email) ||
        currentUser.username?.toLowerCase() === 'humbarnagarwale' ||
        currentUser.username?.toLowerCase() === 'admin_badnagar' ||
        currentUser.username?.toLowerCase() === 'hemantparmar1804' ||
        currentUser.username?.toLowerCase() === 'hemantparmarrr' ||
        currentUser.mobile === '9999900001' ||
        currentUser.mobile === '9999999999')
  );

  // Ensure Super Admin account always displays "हम बड़नगर वाले" and "@humbarnagarwale" with SUPER_ADMIN role
  // and auto-upgrade designated Super Admin email accounts (hemantparmarrr@gmail.com)
  useEffect(() => {
    if (!currentUser) return;
    const isPrimarySuperAdmin =
      currentUser.id === 'adm-super-1' ||
      currentUser.mobile === '9999900001' ||
      currentUser.username?.toLowerCase() === 'admin_badnagar' ||
      currentUser.username?.toLowerCase() === 'humbarnagarwale' ||
      (currentUser.role === 'SUPER_ADMIN' &&
        (currentUser.fullName?.includes('मुख्य प्रशासक') ||
          currentUser.fullName === 'हम बड़नगर वाले'));
    if (
      isPrimarySuperAdmin &&
      (currentUser.fullName !== 'हम बड़नगर वाले' ||
        currentUser.username !== 'HumBarnagarWale' ||
        currentUser.role !== 'SUPER_ADMIN')
    ) {
      const migratedAdmin: User = {
        ...currentUser,
        fullName: 'हम बड़नगर वाले',
        username: 'HumBarnagarWale',
        role: 'SUPER_ADMIN',
        wardLocality:
          currentUser.wardLocality?.replace(/^वार्ड\s*\d+\s*[-–—]?\s*/i, '').trim() || 'बड़नगर',
      };
      setCurrentUser(migratedAdmin);
      try {
        localStorage.setItem('bn_current_user', JSON.stringify(migratedAdmin));
      } catch {}
      return;
    }

    if (isSuperAdminEmailClient(currentUser.email) && currentUser.role !== 'SUPER_ADMIN') {
      const upgradedUser: User = {
        ...currentUser,
        role: 'SUPER_ADMIN',
      };
      setCurrentUser(upgradedUser);
      try {
        localStorage.setItem('bn_current_user', JSON.stringify(upgradedUser));
        const regList: User[] = JSON.parse(localStorage.getItem('bn_registered_users') || '[]');
        if (Array.isArray(regList)) {
          const nextReg = regList.map((u) =>
            String(u.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
              ? { ...u, role: 'SUPER_ADMIN' as const }
              : u
          );
          localStorage.setItem('bn_registered_users', JSON.stringify(nextReg));
          fetch('/api/users/sync-permanent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ users: nextReg }),
          }).catch(() => {});
        }
      } catch {}
    }
  }, [currentUser]);

  // Disable automatic browser scroll restoration & start continuous silent auto-smoothness guard
  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {}
    forceScrollToHeaderTop();
    const stopSmoothGuard = startAutoSmoothnessGuard();
    const onPageShow = () => forceScrollToHeaderTop();
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      stopSmoothGuard();
    };
  }, []);

  const activeViewScrollKey = [
    currentTab,
    moreSection,
    famousSubTab,
    transportSubTab,
    pollsSubTab,
    isAdminMode ? 'admin' : 'user',
    membershipType,
    activeSubSectionId || '',
    selectedPostId || '',
    newsItemId || '',
    devDarshanItemId || '',
    hospitalItemId || '',
    trackedTicket || '',
    jobItemId || '',
    directoryItemId || '',
    avashyaktaItemId || '',
    famousItemId || '',
    lostFoundItemId || '',
    currentUser ? 'auth' : 'guest',
  ].join('|');

  // Scroll immediately to the very top (Header) whenever the app opens or any section/sub-section changes
  useLayoutEffect(() => {
    forceScrollToHeaderTop();
    const raf = window.requestAnimationFrame(() => {
      forceScrollToHeaderTop();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeViewScrollKey]);

  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [aiAssistantTab, setAiAssistantTab] = useState<AIAssistantTab>('CHAT');
  const [dismissedGenderBanner, setDismissedGenderBanner] = useState(false);
  const [savingQuickGender, setSavingQuickGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onMapsQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onMapsQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onMapsQuota);
  }, []);

  const canAccessAdminConsole = Boolean(
    isSuperAdmin ||
      (currentUser?.promotion?.isPromoted && currentUser?.promotion?.canAccessAdminPanel)
  );
  const isSuperAdminRef = React.useRef(isSuperAdmin);
  isSuperAdminRef.current = isSuperAdmin;
  const canAccessAdminConsoleRef = React.useRef(canAccessAdminConsole);
  canAccessAdminConsoleRef.current = canAccessAdminConsole;

  const getSectionPerms = (sectionId: string) => {
    if (isSuperAdmin) {
      return {
        enabled: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
        canVerifyOrStatus: true,
        canExportData: true,
      };
    }
    if (currentUser?.promotion?.isPromoted && Array.isArray(currentUser.promotion.sectionPermissions)) {
      const relatedAliases: Record<string, string[]> = {
        famous: ['famous', 'temples', 'food', 'gaurav'],
        temples: ['temples', 'famous'],
        food: ['food', 'famous'],
        gaurav: ['gaurav', 'famous', 'temples'],
        news: ['news', 'newspapers', 'mandi'],
        newspapers: ['newspapers', 'news'],
        mandi: ['mandi', 'news'],
        polls: ['polls', 'opinions'],
        opinions: ['opinions', 'polls'],
      };
      const matchIds = relatedAliases[sectionId] || [sectionId];
      const found = currentUser.promotion.sectionPermissions.find(
        (p) => matchIds.includes(p.sectionId) && (p.enabled || p.canAdd || p.canEdit || p.canDelete)
      );
      if (found) {
        return {
          enabled: true,
          canAdd: Boolean(found.canAdd || found.enabled),
          canEdit: Boolean(found.canEdit || found.enabled),
          canDelete: Boolean(found.canDelete || found.enabled),
          canVerifyOrStatus: Boolean(found.canVerifyOrStatus || found.enabled),
          canExportData: Boolean(found.canExportData),
        };
      }
    }
    return {
      enabled: false,
      canAdd: false,
      canEdit: false,
      canDelete: false,
      canVerifyOrStatus: false,
      canExportData: false,
    };
  };

  useEffect(() => {
    if (!canAccessAdminConsole && isAdminMode) {
      setIsAdminMode(false);
    }
  }, [canAccessAdminConsole, isAdminMode]);

  // Listen to browser Back/Forward navigation (popstate)
  useEffect(() => {
    const handlePopState = () => {
      forceScrollToHeaderTop();
      const parsed = parseRouteFromLocation();
      setIsAdminMode(parsed.admin);
      setCurrentTab(parsed.tab);
      setMoreSection(parsed.moreSec);
      setMembershipType(parsed.membershipType);
      setFamousSubTab(parsed.famousSubTab);
      setFamousItemId(parsed.famousItemId);
      setDirectoryItemId(parsed.directoryItemId);
      setDirectoryProductId(parsed.directoryProductId);
      setAvashyaktaItemId(parsed.avashyaktaItemId);
      setHospitalItemId(parsed.hospitalItemId);
      setNewsItemId(parsed.newsItemId);
      setDevDarshanItemId(parsed.devDarshanItemId);
      setTransportSubTab(parsed.transportSubTab || 'BUS');
      setPollsSubTab(parsed.pollsSubTab);
      setLostFoundItemId(parsed.lostFoundItemId);
      setJobItemId(parsed.jobItemId);
      setActiveSubSectionId(parsed.subSectionId);
      setSelectedPostId(parsed.selectedPostId);
      setTrackedTicket(parsed.ticket);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Dynamic Section Ordering State (Admin Controlled & Permanently Persisted)
  const DEFAULT_HOME_SECTION_ORDER = [
    'hero',
    'stories',
    'posts_banner',
    'social_feed',
    'services_grid',
  ];
  const DEFAULT_SERVICE_CARDS_ORDER = [
    'posts',
    'rentals',
    'membership',
    'newspapers',
    'famous',
    'transport',
    'avashyakta',
    'about-sanstha',
    'blood',
    'complaints',
    'sahyog',
    'directory',
    'hospitals',
    'contacts',
    'news',
    'assistance',
    'jobs',
    'polls',
    'volunteers',
    'notifications',
  ];
  const DEFAULT_HEADER_NAV_ORDER = [
    'home',
    'posts',
    'notifications',
    'membership',
    'newspapers',
    'famous',
    'transport',
    'avashyakta',
    'about-sanstha',
    'complaints',
    'blood',
    'sahyog',
    'directory',
    'news',
    'hospitals',
    'contacts',
    'polls',
    'more',
  ];

  const normalizeLayoutArray = (input: unknown, defaults: string[]): string[] => {
    if (!Array.isArray(input) || input.length === 0) return [...defaults];
    const seen = new Set<string>();
    const result: string[] = [];
    const isServiceOrder = defaults.includes('posts') && defaults.includes('rentals');
    if (isServiceOrder) {
      const rawIds = input.map((x) => String(x || '').trim());
      if (!rawIds.includes('posts')) {
        seen.add('posts');
        result.push('posts');
      }
      if (!rawIds.includes('rentals')) {
        seen.add('rentals');
        result.push('rentals');
      }
    }
    for (const item of input) {
      let id = String(item || '').trim();
      if (id === 'mandi') continue;
      if (id === 'temples' || id === 'food') {
        id = 'famous';
      }
      if (id && !seen.has(id) && (defaults.includes(id) || id.startsWith('custom-'))) {
        seen.add(id);
        result.push(id);
      }
    }
    for (const defId of defaults) {
      if (!seen.has(defId)) {
        seen.add(defId);
        if (defId === 'posts_banner') {
          const gridIdx = result.indexOf('services_grid');
          if (gridIdx !== -1) {
            result.splice(gridIdx, 0, defId);
            continue;
          }
        }
        result.push(defId);
      }
    }
    return result;
  };

  const [homeSectionOrder, setHomeSectionOrder] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (Array.isArray(saved.homeSectionOrder) && saved.homeSectionOrder.length > 0) {
        return normalizeLayoutArray(saved.homeSectionOrder, DEFAULT_HOME_SECTION_ORDER);
      }
    } catch {}
    return DEFAULT_HOME_SECTION_ORDER;
  });

  const [serviceCardsOrder, setServiceCardsOrder] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (Array.isArray(saved.serviceCardsOrder) && saved.serviceCardsOrder.length > 0) {
        return normalizeLayoutArray(saved.serviceCardsOrder, DEFAULT_SERVICE_CARDS_ORDER);
      }
    } catch {}
    return DEFAULT_SERVICE_CARDS_ORDER;
  });

  const [headerNavOrder, setHeaderNavOrder] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (Array.isArray(saved.headerNavOrder) && saved.headerNavOrder.length > 0) {
        return normalizeLayoutArray(saved.headerNavOrder, DEFAULT_HEADER_NAV_ORDER);
      }
    } catch {}
    return DEFAULT_HEADER_NAV_ORDER;
  });

  const [disabledSections, setDisabledSections] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (Array.isArray(saved.disabledSections)) {
        return saved.disabledSections;
      }
    } catch {}
    return [];
  });

  const [homeSearchBarConfig, setHomeSearchBarConfig] = useState<HomeSearchBarConfig>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (saved?.searchBarConfig && typeof saved.searchBarConfig === 'object') {
        return { ...DEFAULT_HOME_SEARCH_BAR_CONFIG, ...saved.searchBarConfig };
      }
    } catch {}
    return { ...DEFAULT_HOME_SEARCH_BAR_CONFIG };
  });

  const [rightMenuConfig, setRightMenuConfig] = useState<RightMenuDrawerConfig>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      if (saved?.rightMenuConfig && typeof saved.rightMenuConfig === 'object') {
        return sanitizeRightMenuConfig(saved.rightMenuConfig);
      }
    } catch {}
    return sanitizeRightMenuConfig(DEFAULT_RIGHT_MENU_CONFIG);
  });

  const layoutOrderRef = React.useRef({
    homeSectionOrder,
    serviceCardsOrder,
    headerNavOrder,
    disabledSections,
    searchBarConfig: homeSearchBarConfig,
    rightMenuConfig,
  });
  layoutOrderRef.current = {
    homeSectionOrder,
    serviceCardsOrder,
    headerNavOrder,
    disabledSections,
    searchBarConfig: homeSearchBarConfig,
    rightMenuConfig,
  };
  const layoutOrderMetaRef = React.useRef<{ isCustomized: boolean; updatedAt: string }>((() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bn_layout_order') || '{}');
      return {
        isCustomized: Boolean(saved?.isCustomized),
        updatedAt: typeof saved?.updatedAt === 'string' ? saved.updatedAt : '2026-01-01T00:00:00.000Z',
      };
    } catch {
      return { isCustomized: false, updatedAt: '2026-01-01T00:00:00.000Z' };
    }
  })());
  const hasLocalLayoutEditsRef = React.useRef(false);
  const lastLocalLayoutEditAtRef = React.useRef<number>(0);
  const layoutSaveInFlightCountRef = React.useRef<number>(0);
  const layoutSaveSeqRef = React.useRef<number>(0);
  const lastLocalSectionArchEditAtRef = React.useRef<number>(0);
  const sectionArchSaveInFlightCountRef = React.useRef<number>(0);

  const handleUpdateLayoutOrder = async (newOrder: {
    homeSectionOrder?: string[];
    serviceCardsOrder?: string[];
    headerNavOrder?: string[];
    disabledSections?: string[];
    searchBarConfig?: HomeSearchBarConfig;
    rightMenuConfig?: RightMenuDrawerConfig;
    reset?: boolean;
  }) => {
    hasLocalLayoutEditsRef.current = true;
    const editSeq = ++layoutSaveSeqRef.current;
    layoutSaveInFlightCountRef.current += 1;
    lastLocalLayoutEditAtRef.current = Date.now();

    const prevLockTs = Number(getLocalAdminLocks().layoutOrder || 0);
    const clientLockTs = Math.max(Date.now(), prevLockTs + 1);
    const nowIso = new Date(clientLockTs).toISOString();

    const persistLayoutLockTs = (ts: number) => {
      try {
        const cur = getLocalAdminLocks();
        cur.layoutOrder = Math.max(ts, Number(cur.layoutOrder || 0));
        localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(cur));
      } catch {}
    };

    try {
      if (newOrder.reset) {
        const resetState = {
          homeSectionOrder: [...DEFAULT_HOME_SECTION_ORDER],
          serviceCardsOrder: [...DEFAULT_SERVICE_CARDS_ORDER],
          headerNavOrder: [...DEFAULT_HEADER_NAV_ORDER],
          disabledSections: [] as string[],
          searchBarConfig: { ...DEFAULT_HOME_SEARCH_BAR_CONFIG, updatedAt: nowIso },
          rightMenuConfig: sanitizeRightMenuConfig({ ...DEFAULT_RIGHT_MENU_CONFIG, updatedAt: nowIso }),
        };
        layoutOrderRef.current = resetState;
        layoutOrderMetaRef.current = { isCustomized: true, updatedAt: nowIso };
        setHomeSectionOrder(resetState.homeSectionOrder);
        setServiceCardsOrder(resetState.serviceCardsOrder);
        setHeaderNavOrder(resetState.headerNavOrder);
        setDisabledSections(resetState.disabledSections);
        setHomeSearchBarConfig(resetState.searchBarConfig);
        setRightMenuConfig(resetState.rightMenuConfig);
        const resetPayload = { ...resetState, isCustomized: true, updatedAt: nowIso };
        try {
          localStorage.setItem('bn_layout_order', JSON.stringify(resetPayload));
          persistLayoutLockTs(clientLockTs);
        } catch {}
        saveAdminSettingToFirestore(
          'layoutOrder',
          resetPayload,
          currentUser?.fullName || 'सुपर एडमिन',
          clientLockTs,
          true
        );
        const res = await fetch('/api/settings/layout-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...resetPayload, clientLockTs, reset: true }),
        });
        const json = await res.json().catch(() => null);
        if (editSeq === layoutSaveSeqRef.current && json?.success) {
          if (typeof json.liveSyncVersion === 'number' && json.liveSyncVersion > lastLiveSyncVersionRef.current) {
            lastLiveSyncVersionRef.current = json.liveSyncVersion;
          }
          if (typeof json.lockTs === 'number') {
            persistLayoutLockTs(json.lockTs);
          }
        }
        return;
      }

      const current = layoutOrderRef.current;
      const nextHome = newOrder.homeSectionOrder
        ? normalizeLayoutArray(newOrder.homeSectionOrder, DEFAULT_HOME_SECTION_ORDER)
        : current.homeSectionOrder;
      const nextServices = newOrder.serviceCardsOrder
        ? normalizeLayoutArray(newOrder.serviceCardsOrder, DEFAULT_SERVICE_CARDS_ORDER)
        : current.serviceCardsOrder;
      const nextHeader = newOrder.headerNavOrder
        ? normalizeLayoutArray(newOrder.headerNavOrder, DEFAULT_HEADER_NAV_ORDER)
        : current.headerNavOrder;
      const nextDisabled =
        newOrder.disabledSections !== undefined ? newOrder.disabledSections : current.disabledSections;
      const updatedAt = nowIso;
      const nextSearchBarConfig: HomeSearchBarConfig = newOrder.searchBarConfig
        ? { ...DEFAULT_HOME_SEARCH_BAR_CONFIG, ...newOrder.searchBarConfig, updatedAt }
        : current.searchBarConfig || { ...DEFAULT_HOME_SEARCH_BAR_CONFIG };
      const nextRightMenuConfig: RightMenuDrawerConfig = newOrder.rightMenuConfig
        ? sanitizeRightMenuConfig({ ...newOrder.rightMenuConfig, updatedAt })
        : current.rightMenuConfig || sanitizeRightMenuConfig(DEFAULT_RIGHT_MENU_CONFIG);

      layoutOrderRef.current = {
        homeSectionOrder: nextHome,
        serviceCardsOrder: nextServices,
        headerNavOrder: nextHeader,
        disabledSections: nextDisabled,
        searchBarConfig: nextSearchBarConfig,
        rightMenuConfig: nextRightMenuConfig,
      };
      layoutOrderMetaRef.current = { isCustomized: true, updatedAt };

      setHomeSectionOrder(nextHome);
      setServiceCardsOrder(nextServices);
      setHeaderNavOrder(nextHeader);
      setDisabledSections(nextDisabled);
      setHomeSearchBarConfig(nextSearchBarConfig);
      setRightMenuConfig(nextRightMenuConfig);

      const fullPayload = {
        homeSectionOrder: nextHome,
        serviceCardsOrder: nextServices,
        headerNavOrder: nextHeader,
        disabledSections: nextDisabled,
        searchBarConfig: nextSearchBarConfig,
        rightMenuConfig: nextRightMenuConfig,
        isCustomized: true,
        updatedAt,
      };

      try {
        localStorage.setItem('bn_layout_order', JSON.stringify(fullPayload));
        persistLayoutLockTs(clientLockTs);
      } catch {}

      saveAdminSettingToFirestore(
        'layoutOrder',
        fullPayload,
        currentUser?.fullName || 'सुपर एडमिन',
        clientLockTs,
        true
      );

      const res = await fetch('/api/settings/layout-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fullPayload, clientLockTs }),
      });
      const json = await res.json().catch(() => null);
      if (editSeq === layoutSaveSeqRef.current && json?.success && json.layoutOrder) {
        const confirmedUpdatedAt = json.layoutOrder.updatedAt || updatedAt;
        const confirmedLockTs = Math.max(clientLockTs, Number(json.lockTs || 0));
        if (typeof json.liveSyncVersion === 'number' && json.liveSyncVersion > lastLiveSyncVersionRef.current) {
          lastLiveSyncVersionRef.current = json.liveSyncVersion;
        }
        layoutOrderMetaRef.current = { isCustomized: true, updatedAt: confirmedUpdatedAt };
        const confirmedPayload = {
          ...layoutOrderRef.current,
          isCustomized: true,
          updatedAt: confirmedUpdatedAt,
        };
        try {
          localStorage.setItem('bn_layout_order', JSON.stringify(confirmedPayload));
          persistLayoutLockTs(confirmedLockTs);
        } catch {}
        saveAdminSettingToFirestore(
          'layoutOrder',
          confirmedPayload,
          currentUser?.fullName || 'सुपर एडमिन',
          confirmedLockTs,
          true
        );
      }
    } catch {
      // Local state and localStorage already retain Admin's latest edit
    } finally {
      layoutSaveInFlightCountRef.current = Math.max(0, layoutSaveInFlightCountRef.current - 1);
      lastLocalLayoutEditAtRef.current = Date.now();
    }
  };

  // Permanent Tombstone Registry for Super Admin Deleted Posts (Never Reappear)
  const [deletedPostIds, setDeletedPostIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bn_deleted_post_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {}
    return [];
  });
  const deletedPostIdsRef = React.useRef<string[]>(deletedPostIds);
  deletedPostIdsRef.current = deletedPostIds;

  const isIdDeleted = (id?: string, secondaryId?: string) => {
    const active = deletedPostIdsRef.current;
    if (id && active.includes(String(id))) return true;
    if (secondaryId && active.includes(String(secondaryId))) return true;
    return false;
  };

  const markIdsPermanentlyDeleted = (...ids: (string | undefined)[]) => {
    const clean = ids.filter(Boolean).map(String);
    if (clean.length === 0) return;
    setDeletedPostIds((prev) => {
      const merged = Array.from(new Set([...prev, ...clean]));
      deletedPostIdsRef.current = merged;
      try {
        localStorage.setItem('bn_deleted_post_ids', JSON.stringify(merged));
      } catch {}
      saveAdminSettingToFirestore(
        'deletedIds',
        merged,
        currentUser?.fullName || 'सुपर एडमिन',
        Date.now(),
        true
      );
      fetch('/api/deleted-ids/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deletedIds: merged }),
      }).catch(() => {});
      return merged;
    });
  };

  // Permanent Admin Lock Timestamp Registry (Ensures Admin changes never revert automatically)
  const getLocalAdminLocks = (): Record<string, number> => {
    try {
      const raw = localStorage.getItem('bn_admin_lock_timestamps');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  };

  const markLocalAdminLock = (...keys: string[]) => {
    try {
      const current = getLocalAdminLocks();
      const now = Date.now();
      for (const k of keys) {
        if (k) {
          const prev = Number(current[k] || 0);
          current[k] = Math.max(now, prev + 1);
        }
      }
      localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(current));
    } catch {}
  };

  const getDeletedSetFromStorage = (): Set<string> => {
    try {
      const delSaved = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
      if (Array.isArray(delSaved)) return new Set(delSaved.map(String));
    } catch {}
    return new Set<string>();
  };

  // Core Data States (All backed by permanent localStorage + Server disk)
  const [complaints, setComplaints] = useState<CivicComplaint[]>(() => {
    let deletedSet = new Set<string>();
    try {
      const delSaved = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
      if (Array.isArray(delSaved)) deletedSet = new Set(delSaved.map(String));
    } catch {}
    try {
      const saved = localStorage.getItem('bn_permanent_complaints');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (c: CivicComplaint) => !deletedSet.has(c.id) && !deletedSet.has(c.ticketNumber)
          );
        }
      }
    } catch {}
    return INITIAL_COMPLAINTS.filter(
      (c) => !deletedSet.has(c.id) && !deletedSet.has(c.ticketNumber)
    );
  });
  const [bloodDonors, setBloodDonors] = useState<BloodDonor[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_blood_donors');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const byId = new Map<string, BloodDonor>();
          for (const d of parsed) {
            if (d && d.id && !delSet.has(d.id)) {
              byId.set(d.id, d);
            }
          }
          for (const seedD of INITIAL_BLOOD_DONORS) {
            if (!delSet.has(seedD.id) && !byId.has(seedD.id)) {
              byId.set(seedD.id, seedD);
            }
          }
          return Array.from(byId.values());
        }
      }
    } catch {}
    return INITIAL_BLOOD_DONORS.filter((d) => !delSet.has(d.id));
  });
  const [bloodRequests, setBloodRequests] = useState<BloodRequest[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_blood_requests');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((r: BloodRequest) => !delSet.has(r.id));
      }
    } catch {}
    return INITIAL_BLOOD_REQUESTS.filter((r) => !delSet.has(r.id));
  });
  const [campaigns, setCampaigns] = useState<DonationCampaign[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_campaigns');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((c: DonationCampaign) => !delSet.has(c.id));
      }
    } catch {}
    return INITIAL_CAMPAIGNS.filter((c) => !delSet.has(c.id));
  });
  const [transactions, setTransactions] = useState<DonationTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_donations');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_TRANSACTIONS;
  });
  const [businesses, setBusinesses] = useState<BusinessListing[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_directory');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((b: BusinessListing) => b && b.id && !delSet.has(b.id));
      }
    } catch {}
    return INITIAL_BUSINESS_LISTINGS.filter((b) => !delSet.has(b.id));
  });
  const businessesRef = React.useRef<BusinessListing[]>(businesses);
  const isDirectoryHydratedRef = React.useRef<boolean>(false);
  useEffect(() => {
    businessesRef.current = businesses;
  }, [businesses]);

  // Merge products by product ID so no added product ever disappears unless explicitly deleted by Admin or Promoted User
  const mergeBusinessProductsClient = (
    existingProducts: BusinessListing['products'],
    incomingProducts: BusinessListing['products'],
    deletedProductIds: string[] = [],
    globalDeletedSet?: Set<string>
  ): NonNullable<BusinessListing['products']> => {
    const delSet = new Set(deletedProductIds.filter(Boolean));
    const byId = new Map<string, NonNullable<BusinessListing['products']>[number]>();

    const listA = Array.isArray(existingProducts) ? existingProducts : [];
    const listB = Array.isArray(incomingProducts) ? incomingProducts : [];

    for (const p of listA) {
      if (p && p.id && !delSet.has(p.id) && !globalDeletedSet?.has(p.id)) {
        byId.set(p.id, {
          ...p,
          isHidden: Boolean(p.isHidden),
          lockedPermanent: true,
        });
      }
    }

    for (const p of listB) {
      if (p && p.id && !delSet.has(p.id) && !globalDeletedSet?.has(p.id)) {
        const prev = byId.get(p.id);
        if (!prev) {
          byId.set(p.id, {
            ...p,
            isHidden: Boolean(p.isHidden),
            lockedPermanent: true,
          });
        } else {
          const pTime = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
          const nTime = p.updatedAt ? new Date(p.updatedAt).getTime() : 0;
          const preferNext = nTime > 0 && nTime > pTime;
          const baseProd = preferNext ? { ...prev, ...p } : { ...p, ...prev };
          const mergedImgs =
            Array.isArray(baseProd.images) && baseProd.images.filter(Boolean).length > 0
              ? baseProd.images.filter(Boolean)
              : Array.isArray(p.images) && p.images.filter(Boolean).length > 0
              ? p.images.filter(Boolean)
              : Array.isArray(prev.images) && prev.images.filter(Boolean).length > 0
              ? prev.images.filter(Boolean)
              : [];
          const mergedImgUrl =
            baseProd.imageUrl || p.imageUrl || prev.imageUrl || mergedImgs[0] || undefined;

          byId.set(p.id, {
            ...baseProd,
            id: prev.id,
            imageUrl: mergedImgUrl,
            images: mergedImgs.length > 0 ? mergedImgs : mergedImgUrl ? [mergedImgUrl] : [],
            isHidden: Boolean(
              preferNext ? (p.isHidden ?? prev.isHidden) : (prev.isHidden ?? p.isHidden)
            ),
            lockedPermanent: true,
          });
        }
      }
    }

    return Array.from(byId.values()).sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA;
    });
  };

  const mergeBusinessListingClient = (
    existing: BusinessListing,
    incoming: Partial<BusinessListing>,
    globalDeletedSet?: Set<string>
  ): BusinessListing => {
    const eTime = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
    const iTime = incoming.updatedAt ? new Date(incoming.updatedAt).getTime() : 0;
    const preferIncoming = iTime > 0 && iTime > eTime;
    const base = (preferIncoming ? { ...existing, ...incoming } : { ...incoming, ...existing }) as BusinessListing;

    const mergedDeletedProdIds = Array.from(
      new Set(
        [
          ...(Array.isArray(existing.deletedProductIds) ? existing.deletedProductIds : []),
          ...(Array.isArray(incoming.deletedProductIds) ? incoming.deletedProductIds : []),
        ].filter(Boolean)
      )
    );

    const mergedProducts = mergeBusinessProductsClient(
      existing.products,
      incoming.products,
      mergedDeletedProdIds,
      globalDeletedSet
    );

    const mergedImages =
      Array.isArray(base.images) && base.images.filter(Boolean).length > 0
        ? base.images.filter(Boolean)
        : Array.isArray(incoming.images) && incoming.images.filter(Boolean).length > 0
        ? incoming.images.filter(Boolean)
        : Array.isArray(existing.images) && existing.images.filter(Boolean).length > 0
        ? existing.images.filter(Boolean)
        : undefined;

    const mergedImageUrl =
      (preferIncoming && incoming.imageUrl) ||
      existing.imageUrl ||
      incoming.imageUrl ||
      (mergedImages && mergedImages[0]) ||
      undefined;

    const mergedProprietorPhotoUrl =
      preferIncoming && 'proprietorPhotoUrl' in incoming
        ? incoming.proprietorPhotoUrl && String(incoming.proprietorPhotoUrl).trim()
          ? String(incoming.proprietorPhotoUrl).trim()
          : undefined
        : existing.proprietorPhotoUrl || incoming.proprietorPhotoUrl || undefined;

    const mergedMapUrl =
      preferIncoming && 'mapUrl' in incoming
        ? incoming.mapUrl && String(incoming.mapUrl).trim()
          ? String(incoming.mapUrl).trim()
          : undefined
        : existing.mapUrl || incoming.mapUrl || undefined;

    const mergedApprovalStatus = base.approvalStatus ?? existing.approvalStatus;
    const isPendingOrRejected =
      mergedApprovalStatus === 'PENDING_PAYMENT' ||
      mergedApprovalStatus === 'PENDING_APPROVAL' ||
      mergedApprovalStatus === 'REJECTED';

    return {
      ...base,
      id: existing.id,
      imageUrl: mergedImageUrl,
      images: mergedImages || (mergedImageUrl ? [mergedImageUrl] : undefined),
      proprietorPhotoUrl: mergedProprietorPhotoUrl,
      mapUrl: mergedMapUrl,
      products: mergedProducts,
      deletedProductIds: mergedDeletedProdIds,
      isVerified: isPendingOrRejected ? false : Boolean(base.isVerified ?? existing.isVerified ?? true),
      isHidden: isPendingOrRejected
        ? true
        : Boolean(
            preferIncoming
              ? incoming.isHidden ?? existing.isHidden
              : existing.isHidden ?? incoming.isHidden
          ),
      isOwnerPromoted: Boolean(base.isOwnerPromoted ?? existing.isOwnerPromoted),
      selfListed: Boolean(base.selfListed ?? existing.selfListed),
      approvalStatus: mergedApprovalStatus,
      membershipId: base.membershipId || existing.membershipId,
      membershipReceiptNumber: base.membershipReceiptNumber || existing.membershipReceiptNumber,
      membershipUtrNumber: base.membershipUtrNumber || existing.membershipUtrNumber,
      approvedAt: base.approvedAt || existing.approvedAt,
      approvedBy: base.approvedBy || existing.approvedBy,
      addedByAdmin: Boolean(existing.addedByAdmin || incoming.addedByAdmin || !base.selfListed),
      lockedByAdmin: true,
    };
  };

  const mergeDirectoryBusinessesClient = (
    lists: BusinessListing[][],
    deletedSet: Set<string>
  ): BusinessListing[] => {
    const byId = new Map<string, BusinessListing>();
    for (const list of lists) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item || !item.id || !item.businessName || deletedSet.has(item.id)) continue;
        const prev = byId.get(item.id);
        if (!prev) {
          const cleanDelProdIds = Array.isArray(item.deletedProductIds)
            ? item.deletedProductIds.filter(Boolean)
            : [];
          byId.set(item.id, {
            ...item,
            products: mergeBusinessProductsClient([], item.products, cleanDelProdIds, deletedSet),
            deletedProductIds: cleanDelProdIds,
            lockedByAdmin: true,
          });
        } else {
          byId.set(item.id, mergeBusinessListingClient(prev, item, deletedSet));
        }
      }
    }
    return Array.from(byId.values());
  };

  // Permanent IndexedDB + localStorage dual store for Establishments & Products (supports large establishment & product photos without quota loss)
  const savePermanentDirectoryClient = (list: BusinessListing[]) => {
    try {
      localStorage.setItem('bn_permanent_directory', JSON.stringify(list));
    } catch {
      try {
        // Tier 2 fallback: keep first photo per product & establishment
        const compact = list.map((b) => ({
          ...b,
          images: b.imageUrl ? [b.imageUrl] : undefined,
          products: Array.isArray(b.products)
            ? b.products.map((p) => ({
                ...p,
                images: p.imageUrl ? [p.imageUrl] : undefined,
              }))
            : [],
        }));
        localStorage.setItem('bn_permanent_directory', JSON.stringify(compact));
      } catch {
        try {
          // Tier 3 fallback: preserve 100% of establishment & product records in localStorage, while full base64 photos remain in IndexedDB & Server Disk
          const metadataComplete = list.map((b) => ({
            ...b,
            imageUrl:
              b.imageUrl && b.imageUrl.length < 2000 ? b.imageUrl : undefined,
            images: undefined,
            products: Array.isArray(b.products)
              ? b.products.map((p) => ({
                  ...p,
                  imageUrl:
                    p.imageUrl && p.imageUrl.length < 2000 ? p.imageUrl : undefined,
                  images: undefined,
                }))
              : [],
          }));
          localStorage.setItem('bn_permanent_directory', JSON.stringify(metadataComplete));
        } catch {}
      }
    }
    try {
      if (typeof window !== 'undefined' && 'indexedDB' in window) {
        const req = window.indexedDB.open('bn_permanent_db_v1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('collections')) {
            db.createObjectStore('collections');
          }
        };
        req.onsuccess = () => {
          try {
            const db = req.result;
            const tx = db.transaction('collections', 'readwrite');
            tx.objectStore('collections').put(list, 'directory');
          } catch {}
        };
      }
    } catch {}
  };

  const loadPermanentDirectoryFromIDB = (): Promise<BusinessListing[]> => {
    return new Promise((resolve) => {
      try {
        if (typeof window === 'undefined' || !('indexedDB' in window)) {
          resolve([]);
          return;
        }
        const req = window.indexedDB.open('bn_permanent_db_v1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('collections')) {
            db.createObjectStore('collections');
          }
        };
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          try {
            const db = req.result;
            const tx = db.transaction('collections', 'readonly');
            const getReq = tx.objectStore('collections').get('directory');
            getReq.onsuccess = () => {
              resolve(Array.isArray(getReq.result) ? getReq.result : []);
            };
            getReq.onerror = () => resolve([]);
          } catch {
            resolve([]);
          }
        };
      } catch {
        resolve([]);
      }
    });
  };

  const [directoryCategories, setDirectoryCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_directory_categories');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((c: any) => String(c || '').trim()).filter(Boolean);
        }
      }
    } catch {}
    return [...DIRECTORY_DEFAULT_CATEGORIES];
  });
  const directoryCategoriesRef = React.useRef<string[]>(directoryCategories);
  directoryCategoriesRef.current = directoryCategories;

  const [pendingBusinessDraft, setPendingBusinessDraft] = useState<BusinessListing | null>(() => {
    try {
      const saved = localStorage.getItem('bn_pending_self_listing_biz_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id && parsed.businessName) return parsed;
      }
    } catch {}
    return null;
  });
  const [pendingSahyogListing, setPendingSahyogListing] =
    useState<PendingListingForSahyog | null>(() => {
      try {
        const saved = localStorage.getItem('bn_pending_sahyog_listing_v2');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.itemId && parsed.module && parsed.requiredMembershipType) {
            return parsed as PendingListingForSahyog;
          }
        }
      } catch {}
      return null;
    });
  const [news, setNews] = useState<NewsArticle[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_news');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((n: NewsArticle) => !delSet.has(n.id));
      }
    } catch {}
    return INITIAL_NEWS.filter((n) => !delSet.has(n.id));
  });
  const [mandiBhav, setMandiBhav] = useState<MandiBhavItem[]>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_mandi_bhav');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return MANDI_BHAV_DATA;
  });
  const [mandiNotice, setMandiNotice] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_mandi_notice');
      if (saved !== null && saved.trim()) return saved;
    } catch {}
    return INITIAL_MANDI_NOTICE;
  });
  const [mandiLastSync, setMandiLastSync] = useState<string>(new Date().toISOString());
  const [mandiHistoryByDate, setMandiHistoryByDate] = useState<Record<string, MandiDailySnapshot>>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_mandi_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  });
  const [newsInitialCategory, setNewsInitialCategory] = useState<string | undefined>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sub = (params.get('sub') || '').toLowerCase();
      const path = window.location.pathname.toLowerCase();
      if (sub === 'mandi' || path === '/mandi') return 'मंडी भाव';
    } catch {}
    return undefined;
  });
  const [newsInitialMandiDate, setNewsInitialMandiDate] = useState<string | undefined>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const dt = params.get('date') || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dt)) return dt;
    } catch {}
    return undefined;
  });
  const [activeNewsCategory, setActiveNewsCategory] = useState<string>(
    newsInitialCategory || 'ALL'
  );
  const [contacts, setContacts] = useState<ImportantContact[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_contacts');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((c: ImportantContact) => !delSet.has(c.id));
      }
    } catch {}
    return IMPORTANT_CONTACTS.filter((c) => !delSet.has(c.id));
  });
  const [hospitals, setHospitals] = useState<HospitalListing[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_hospitals');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((h: HospitalListing) => !delSet.has(h.id));
      }
    } catch {}
    return [];
  });
  const [devDarshanItems, setDevDarshanItems] = useState<DevDarshanEntry[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_dev_darshan');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((d: DevDarshanEntry) => !delSet.has(d.id));
      }
    } catch {}
    return [];
  });
  const [devDarshanPromoters, setDevDarshanPromoters] = useState<DevDarshanPromoterAssignment[]>([]);
  const [polls, setPolls] = useState<CivicPoll[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_polls');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((p: CivicPoll) => !delSet.has(p.id));
      }
    } catch {}
    return INITIAL_POLLS.filter((p) => !delSet.has(p.id));
  });
  const [opinions, setOpinions] = useState<CitizenOpinion[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_opinions');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((o: CitizenOpinion) => !delSet.has(o.id));
      }
    } catch {}
    return INITIAL_CITIZEN_OPINIONS.filter((o) => !delSet.has(o.id));
  });
  const [temples, setTemples] = useState<FamousTemple[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_temples');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validSaved = parsed.filter((t: FamousTemple) => t && t.id && !delSet.has(t.id));
          const existingIds = new Set(validSaved.map((t: FamousTemple) => t.id));
          const missingSeeds = INITIAL_FAMOUS_TEMPLES.filter(
            (t) => !delSet.has(t.id) && !existingIds.has(t.id)
          );
          return [...validSaved, ...missingSeeds];
        }
      }
    } catch {}
    return INITIAL_FAMOUS_TEMPLES.filter((t) => !delSet.has(t.id));
  });
  const [foodShops, setFoodShops] = useState<FamousFoodShop[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_food_shops');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validSaved = parsed.filter((f: FamousFoodShop) => f && f.id && !delSet.has(f.id));
          const existingIds = new Set(validSaved.map((f: FamousFoodShop) => f.id));
          const missingSeeds = INITIAL_FAMOUS_FOOD_SHOPS.filter(
            (f) => !delSet.has(f.id) && !existingIds.has(f.id)
          );
          return [...validSaved, ...missingSeeds];
        }
      }
    } catch {}
    return INITIAL_FAMOUS_FOOD_SHOPS.filter((f) => !delSet.has(f.id));
  });
  const [gauravList, setGauravList] = useState<BarnagarGaurav[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_gaurav');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validSaved = parsed.filter((g: BarnagarGaurav) => g && g.id && !delSet.has(g.id));
          const existingIds = new Set(validSaved.map((g: BarnagarGaurav) => g.id));
          const missingSeeds = INITIAL_BARNAGAR_GAURAV.filter(
            (g) => !delSet.has(g.id) && !existingIds.has(g.id)
          );
          return [...validSaved, ...missingSeeds];
        }
      }
    } catch {}
    return INITIAL_BARNAGAR_GAURAV.filter((g) => !delSet.has(g.id));
  });

  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_lost_found');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((lf: LostFoundItem) => !delSet.has(lf.id));
      }
    } catch {}
    return INITIAL_LOST_FOUND.filter((lf) => !delSet.has(lf.id));
  });
  const [avashyaktaList, setAvashyaktaList] = useState<AvashyaktaWorkerProfile[]>(() => {
    const delSaved = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_avashyakta');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((w: AvashyaktaWorkerProfile) => !delSaved.has(w.id));
        }
      }
    } catch {}
    return [
      {
        id: 'avk-plumber-1',
        name: 'रमेशचन्द्र कुमावत (मास्टर पलम्बर)',
        category: 'पलम्बर (Plumber)',
        experience: '12 वर्ष का अनुभव',
        ward: 'वार्ड 05',
        address: 'नयापुरा मेन रोड, बड़नगर',
        mobile: '9826055101',
        whatsapp: '9826055101',
        visitingCharge: '₹100 विजिट चार्ज / कार्य अनुसार',
        availability: 'सुबह 8:00 बजे से रात 8:00 बजे तक',
        skills: 'नल फिटिंग, पानी की टंकी फिटिंग, मोटर पाइपलाइन, बाथरूम सेनेटरी रिपेयर',
        description:
          'बड़नगर नगर में घरेलू एवं व्यावसायिक नल फिटिंग, अंडरग्राउंड पाइपलाइन, मोटर फिटिंग एवं लीकेज रिपेयर का त्वरित एवं विश्वसनीय कार्य।',
        imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
        isVerified: true,
        customFields: [{ id: 'cf-1', label: 'सेवा क्षेत्र', value: 'संपूर्ण बड़नगर नगर एवं आसपास' }],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'avk-electrician-1',
        name: 'महेश शर्मा (सीनियर इलेक्ट्रिशियन)',
        category: 'इलेक्ट्रिशियन (Electrician)',
        experience: '10 वर्ष का अनुभव',
        ward: 'वार्ड 08',
        address: 'गांधी चौक के पास, बड़नगर',
        mobile: '9826055102',
        whatsapp: '9826055102',
        visitingCharge: '₹100 विजिट चार्ज / कार्य अनुसार',
        availability: 'सुबह 8:00 से रात 9:00 बजे (आपातकालीन सेवा उपलब्ध)',
        skills: 'हाउस वायरिंग, इन्वर्टर/बैटरी फिटिंग, पंखा/कूलर/मोटर रिपेयर, थ्री-फेज लाइन कार्य',
        description:
          'मकान व दुकान की संपूर्ण लाइट फिटिंग, फॉल्ट सुधार, एमसीबी बॉक्स, इन्वर्टर कनेक्शन और घरेलू उपकरणों की रिपेयरिंग।',
        imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80',
        isVerified: true,
        customFields: [{ id: 'cf-2', label: 'आपातकालीन फॉल्ट सेवा', value: 'उपलब्ध' }],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'avk-driver-1',
        name: 'राजेन्द्र सिंह राठौर (अनुभवी ड्राइवर)',
        category: 'ड्राइवर (Driver)',
        experience: '15 वर्ष का अनुभव',
        ward: 'वार्ड 11',
        address: 'बस स्टैंड रोड, बड़नगर',
        mobile: '9826055103',
        whatsapp: '9826055103',
        visitingCharge: 'दैनिक / टूर अनुसार उचित भत्ता',
        availability: '24x7 (आउटस्टेशन एवं लोकल बुकिंग हेतु उपलब्ध)',
        skills: 'सभी फोर-व्हीलर कार, SUV, इनोवा, बोलेरो एवं कमर्शियल वाहन संचालन',
        description:
          'उज्जैन, इंदौर, रतलाम, भोपाल एवं संपूर्ण भारत के लिए पारिवारिक यात्रा, अस्पताल आपातकाल एवं मांगलिक कार्यों हेतु अनुभवी व सुरक्षित ड्राइवर सेवा।',
        imageUrl: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=600&q=80',
        isVerified: true,
        customFields: [{ id: 'cf-3', label: 'लाइसेंस श्रेणी', value: 'LMV / कमर्शियल बैज लाइसेंस' }],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'avk-carpenter-1',
        name: 'दिनेश विश्वकर्मा (कारपेंटर एवं फर्नीचर कारीगर)',
        category: 'कारपेंटर / बढ़ई (Carpenter)',
        experience: '14 वर्ष का अनुभव',
        ward: 'वार्ड 03',
        address: 'स्टेशन रोड, बड़नगर',
        mobile: '9826055104',
        whatsapp: '9826055104',
        visitingCharge: 'कार्य अनुसार उचित दर',
        availability: 'सुबह 9:00 से शाम 7:00 बजे तक',
        skills: 'दरवाजे-खिड़की फिटिंग, मॉड्यूलर किचन, अलमारी, पलंग एवं फर्नीचर रिपेयर',
        description:
          'नए फर्नीचर निर्माण, दरवाजे-चौखट फिटिंग, लॉक रिपेयर एवं दुकान काउंटर निर्माण का कुशल कार्य।',
        imageUrl: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=600&q=80',
        isVerified: true,
        customFields: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
  });

  const [avashyaktaCategories, setAvashyaktaCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_avashyakta_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((c: any) => String(c || '').trim()).filter(Boolean);
        }
      }
    } catch {}
    return [...AVASHYAKTA_DEFAULT_CATEGORIES];
  });
  const avashyaktaCategoriesRef = React.useRef<string[]>(avashyaktaCategories);
  avashyaktaCategoriesRef.current = avashyaktaCategories;

  const officialBadnagarTrainIds = React.useMemo(
    () =>
      new Set(
        INITIAL_TRANSPORT_TIMETABLE.filter((t) => t.mode === 'TRAIN').map((t) => t.id)
      ),
    []
  );

  const sanitizeTransportList = React.useCallback(
    (list: TransportTimetableItem[], delSet: Set<string>): TransportTimetableItem[] => {
      const defaultById = new Map(INITIAL_TRANSPORT_TIMETABLE.map((t) => [t.id, t]));
      const cleaned = list
        .filter((t: TransportTimetableItem) => {
          if (!t || !t.id || delSet.has(t.id)) return false;
          if (t.mode === 'TRAIN') {
            return (
              officialBadnagarTrainIds.has(t.id) ||
              String(t.id).startsWith('tr-custom-train-')
            );
          }
          return true;
        })
        .map((t: TransportTimetableItem) => {
          const seedItem = defaultById.get(t.id);
          if (seedItem && seedItem.mode === 'TRAIN') {
            return {
              ...seedItem,
              ...t,
              trainNumber: seedItem.trainNumber,
              direction: seedItem.direction,
              barnagarArrivalTime: t.barnagarArrivalTime || seedItem.barnagarArrivalTime,
              barnagarTime: t.barnagarTime || seedItem.barnagarTime,
              departureTime: t.departureTime || seedItem.departureTime,
              runningDays: t.runningDays || seedItem.runningDays,
              sortOrder: typeof t.sortOrder === 'number' ? t.sortOrder : seedItem.sortOrder,
              isHidden: Boolean(t.isHidden),
            };
          }
          return t;
        });
      const existingIds = new Set(cleaned.map((t: TransportTimetableItem) => t.id));
      const missingDefaults = INITIAL_TRANSPORT_TIMETABLE.filter(
        (t) => !delSet.has(t.id) && !existingIds.has(t.id)
      );
      return [...cleaned, ...missingDefaults];
    },
    [officialBadnagarTrainIds]
  );

  const [transportItems, setTransportItems] = useState<TransportTimetableItem[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_transport_timetable');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeTransportList(parsed, delSet);
        }
      }
    } catch {}
    return INITIAL_TRANSPORT_TIMETABLE.filter((t) => !delSet.has(t.id));
  });
  const transportItemsRef = React.useRef<TransportTimetableItem[]>(transportItems);
  transportItemsRef.current = transportItems;

  const persistTransportItemsBackup = React.useCallback(
    (nextList: TransportTimetableItem[], syncCloud = true) => {
      try {
        localStorage.setItem('bn_permanent_transport_timetable', JSON.stringify(nextList));
      } catch {}
      if (syncCloud && (isSuperAdminRef.current || canAccessAdminConsoleRef.current)) {
        saveAdminSettingToFirestore(
          'transportItems',
          nextList,
          currentUser?.fullName || 'सुपर एडमिन',
          Date.now(),
          true
        );
      }
    },
    [currentUser?.fullName]
  );

  const [aboutSansthaData, setAboutSansthaData] = useState<AboutSansthaData>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_about_sanstha');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === 'object' &&
          (typeof parsed.organizationName === 'string' ||
            typeof parsed.tagline === 'string' ||
            typeof parsed.introParagraph === 'string')
        ) {
          return { ...DEFAULT_ABOUT_SANSTHA_DATA, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_ABOUT_SANSTHA_DATA;
  });
  const aboutSansthaRef = React.useRef<AboutSansthaData>(aboutSansthaData);
  aboutSansthaRef.current = aboutSansthaData;
  const hasLocalAboutSansthaEditRef = React.useRef<boolean>(false);

  const [sectionArchitecture, setSectionArchitecture] = useState<SectionArchitectureConfig>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_section_architecture');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_SECTION_ARCHITECTURE,
            ...parsed,
            sectionOverrides:
              parsed.sectionOverrides && typeof parsed.sectionOverrides === 'object'
                ? parsed.sectionOverrides
                : {},
            hiddenSubSections: Array.isArray(parsed.hiddenSubSections)
              ? parsed.hiddenSubSections
              : [],
            hiddenHeaderNavIds: Array.isArray(parsed.hiddenHeaderNavIds)
              ? parsed.hiddenHeaderNavIds
              : [],
            subSectionTitles:
              parsed.subSectionTitles && typeof parsed.subSectionTitles === 'object'
                ? parsed.subSectionTitles
                : {},
            customSubSections: Array.isArray(parsed.customSubSections)
              ? parsed.customSubSections
              : [],
            customMainSections: Array.isArray(parsed.customMainSections)
              ? parsed.customMainSections
              : [],
          };
        }
      }
    } catch {}
    return DEFAULT_SECTION_ARCHITECTURE;
  });
  const sectionArchitectureRef = React.useRef<SectionArchitectureConfig>(sectionArchitecture);
  sectionArchitectureRef.current = sectionArchitecture;
  const hasLocalSectionArchEditRef = React.useRef<boolean>(false);

  // Generic ID-based merger so any item added or edited by Admin or a Promoted User in any section never disappears
  const mergeItemsById = <T extends { id: string; updatedAt?: string; createdAt?: string }>(
    localItems: T[],
    serverItems: T[],
    deletedSet: Set<string>,
    preferLocal: boolean
  ): T[] => {
    const byId = new Map<string, T>();
    const primaryList = preferLocal ? localItems : serverItems;
    const secondaryList = preferLocal ? serverItems : localItems;

    if (Array.isArray(primaryList)) {
      for (const item of primaryList) {
        if (item && item.id && !deletedSet.has(String(item.id))) {
          byId.set(String(item.id), item);
        }
      }
    }
    if (Array.isArray(secondaryList)) {
      for (const item of secondaryList) {
        if (item && item.id && !deletedSet.has(String(item.id))) {
          const prev = byId.get(String(item.id));
          if (!prev) {
            byId.set(String(item.id), item);
          } else {
            const pTime = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
            const sTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
            const useSecondary = sTime > 0 && sTime > pTime;
            const mergedObj: any = useSecondary
              ? { ...prev, ...item }
              : { ...item, ...prev };

            // Deep-merge newspaper editions & dateFolderNames so cuttings are never lost across users
            const prevAny = prev as any;
            const itemAny = item as any;
            if (Array.isArray(prevAny.editions) || Array.isArray(itemAny.editions)) {
              const edMap = new Map<string, any>();
              const firstEdList = useSecondary
                ? itemAny.editions || []
                : prevAny.editions || [];
              const secondEdList = useSecondary
                ? prevAny.editions || []
                : itemAny.editions || [];
              for (const ed of firstEdList) {
                if (ed && ed.id && !deletedSet.has(String(ed.id))) {
                  edMap.set(String(ed.id), ed);
                }
              }
              for (const ed of secondEdList) {
                if (ed && ed.id && !deletedSet.has(String(ed.id))) {
                  const existingEd = edMap.get(String(ed.id));
                  if (existingEd) {
                    const combinedEd = { ...ed, ...existingEd };
                    if (
                      (!Array.isArray(combinedEd.images) || combinedEd.images.length === 0) &&
                      Array.isArray(ed.images) &&
                      ed.images.length > 0
                    ) {
                      combinedEd.images = ed.images;
                    }
                    if (!combinedEd.imageUrl && ed.imageUrl) {
                      combinedEd.imageUrl = ed.imageUrl;
                    }
                    edMap.set(String(ed.id), combinedEd);
                  } else {
                    edMap.set(String(ed.id), ed);
                  }
                }
              }
              mergedObj.editions = Array.from(edMap.values());
            }
            if (prevAny.dateFolderNames || itemAny.dateFolderNames) {
              mergedObj.dateFolderNames = useSecondary
                ? { ...(prevAny.dateFolderNames || {}), ...(itemAny.dateFolderNames || {}) }
                : { ...(itemAny.dateFolderNames || {}), ...(prevAny.dateFolderNames || {}) };
            }

            byId.set(String(item.id), mergedObj as T);
          }
        }
      }
    }
    return Array.from(byId.values());
  };

  const mergeSectionArchitectureClient = (
    localArch: SectionArchitectureConfig,
    serverArch: SectionArchitectureConfig,
    deletedSet: Set<string>,
    preferLocal: boolean
  ): SectionArchitectureConfig => {
    const mergedMainSections = mergeItemsById(
      localArch.customMainSections || [],
      serverArch.customMainSections || [],
      deletedSet,
      preferLocal
    );

    const subMap = new Map<string, NonNullable<SectionArchitectureConfig['customSubSections']>[number]>();
    const primarySubs = preferLocal
      ? localArch.customSubSections || []
      : serverArch.customSubSections || [];
    const secondarySubs = preferLocal
      ? serverArch.customSubSections || []
      : localArch.customSubSections || [];

    for (const ss of primarySubs) {
      if (ss && ss.id && !deletedSet.has(String(ss.id))) {
        subMap.set(ss.id, {
          ...ss,
          items: (ss.items || []).filter((it) => it && it.id && !deletedSet.has(String(it.id))),
        });
      }
    }
    for (const ss of secondarySubs) {
      if (ss && ss.id && !deletedSet.has(String(ss.id))) {
        const prev = subMap.get(ss.id);
        if (!prev) {
          subMap.set(ss.id, {
            ...ss,
            items: (ss.items || []).filter((it) => it && it.id && !deletedSet.has(String(it.id))),
          });
        } else {
          const pTime = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
          const sTime = ss.updatedAt ? new Date(ss.updatedAt).getTime() : 0;
          const secondaryIsNewer = sTime > 0 && pTime > 0 && sTime > pTime;
          const mergedItems = mergeItemsById(
            prev.items || [],
            ss.items || [],
            deletedSet,
            !secondaryIsNewer
          );
          subMap.set(ss.id, {
            ...(secondaryIsNewer ? { ...prev, ...ss } : { ...ss, ...prev }),
            id: prev.id,
            items: mergedItems,
          });
        }
      }
    }

    const baseArch = preferLocal
      ? { ...DEFAULT_SECTION_ARCHITECTURE, ...serverArch, ...localArch }
      : { ...DEFAULT_SECTION_ARCHITECTURE, ...localArch, ...serverArch };

    const mergedOverrides = preferLocal
      ? { ...(serverArch.sectionOverrides || {}), ...(localArch.sectionOverrides || {}) }
      : { ...(localArch.sectionOverrides || {}), ...(serverArch.sectionOverrides || {}) };

    return {
      ...baseArch,
      sectionOverrides: mergedOverrides,
      subSectionTitles: preferLocal
        ? { ...(serverArch.subSectionTitles || {}), ...(localArch.subSectionTitles || {}) }
        : { ...(localArch.subSectionTitles || {}), ...(serverArch.subSectionTitles || {}) },
      subSectionOrder: preferLocal
        ? { ...(serverArch.subSectionOrder || {}), ...(localArch.subSectionOrder || {}) }
        : { ...(localArch.subSectionOrder || {}), ...(serverArch.subSectionOrder || {}) },
      hiddenSubSections: preferLocal
        ? Array.isArray(localArch.hiddenSubSections)
          ? localArch.hiddenSubSections
          : serverArch.hiddenSubSections || []
        : Array.isArray(serverArch.hiddenSubSections)
        ? serverArch.hiddenSubSections
        : localArch.hiddenSubSections || [],
      hiddenHeaderNavIds: preferLocal
        ? Array.isArray(localArch.hiddenHeaderNavIds)
          ? localArch.hiddenHeaderNavIds
          : serverArch.hiddenHeaderNavIds || []
        : Array.isArray(serverArch.hiddenHeaderNavIds)
        ? serverArch.hiddenHeaderNavIds
        : localArch.hiddenHeaderNavIds || [],
      customMainSections: mergedMainSections,
      customSubSections: Array.from(subMap.values()),
      isCustomized: Boolean(localArch.isCustomized || serverArch.isCustomized),
      updatedAt:
        (preferLocal ? localArch.updatedAt : serverArch.updatedAt) ||
        localArch.updatedAt ||
        serverArch.updatedAt ||
        new Date().toISOString(),
    };
  };

  const isLegacyClearedPostClient = (p: any): boolean => {
    if (!p || !p.id) return true;
    if (p.id === 'post-1' || p.id === 'post-2') return true;
    return false;
  };

  const recoverPostMediaFallbackClient = (p: SocialPost): SocialPost => {
    if (!p || !p.id) return p;
    const validUrls = Array.isArray(p.mediaUrls)
      ? p.mediaUrls.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : [];
    const primaryUrl =
      typeof p.mediaUrl === 'string' && p.mediaUrl.trim().length > 0
        ? p.mediaUrl.trim()
        : validUrls[0] || undefined;

    if (primaryUrl) {
      return {
        ...p,
        mediaUrl: primaryUrl,
        mediaUrls: validUrls.length > 0 ? validUrls : [primaryUrl],
        mediaType: p.mediaType || (primaryUrl.startsWith('data:video/') ? 'VIDEO' : 'IMAGE'),
      };
    }

    // If a post had mediaType === 'IMAGE' (or train/photo keywords) and its mediaUrl was previously lost due to localStorage 5MB quota fallback:
    const textLower = `${p.content || ''}`.toLowerCase();
    if (
      p.mediaType === 'IMAGE' ||
      textLower.includes('समय सारणी') ||
      textLower.includes('ट्रेन') ||
      textLower.includes('रेलवे')
    ) {
      let recoveredImg = '/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png';
      if (
        textLower.includes('ट्रेन') ||
        textLower.includes('रेलवे') ||
        textLower.includes('समय सारणी') ||
        textLower.includes('train')
      ) {
        recoveredImg = '/assets/aistudio/IMG-20261112-WA0025_7a1a74ff.jpg';
      } else if (textLower.includes('दान') || textLower.includes('सहयोग') || textLower.includes('qr')) {
        recoveredImg = '/assets/aistudio/2026-09-20-19-45-27-978_2eb0d6db.jpg';
      }
      return {
        ...p,
        mediaType: 'IMAGE',
        mediaUrl: recoveredImg,
        mediaUrls: [recoveredImg],
      };
    }
    return p;
  };

  const isSocialPostsHydratedRef = React.useRef<boolean>(false);

  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(() => {
    let delSaved = new Set<string>();
    try {
      const parsedDel = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
      if (Array.isArray(parsedDel)) delSaved = new Set(parsedDel.map(String));
    } catch {}
    try {
      const savedV2 = localStorage.getItem('bn_permanent_social_posts_v2');
      const savedV1 = localStorage.getItem('bn_permanent_social_posts');
      const listV2 = savedV2 ? JSON.parse(savedV2) : [];
      const listV1 = savedV1 ? JSON.parse(savedV1) : [];
      const combined = [
        ...(Array.isArray(listV2) ? listV2 : []),
        ...(Array.isArray(listV1) ? listV1 : []),
      ];
      if (combined.length > 0) {
        const byId = new Map<string, SocialPost>();
        for (const raw of combined) {
          if (!raw || !raw.id || delSaved.has(raw.id) || isLegacyClearedPostClient(raw)) continue;
          const prev = byId.get(raw.id);
          if (!prev) {
            byId.set(raw.id, raw);
          } else {
            byId.set(raw.id, {
              ...prev,
              ...raw,
              mediaUrl: prev.mediaUrl || raw.mediaUrl,
              mediaUrls:
                (prev.mediaUrls?.length || 0) >= (raw.mediaUrls?.length || 0)
                  ? prev.mediaUrls
                  : raw.mediaUrls,
            });
          }
        }
        return Array.from(byId.values()).map(recoverPostMediaFallbackClient);
      }
    } catch {}
    return INITIAL_SOCIAL_POSTS.filter(
      (p) => !delSaved.has(p.id) && !isLegacyClearedPostClient(p)
    ).map(recoverPostMediaFallbackClient);
  });
  const socialPostsRef = React.useRef<SocialPost[]>(socialPosts);
  useEffect(() => {
    socialPostsRef.current = socialPosts;
  }, [socialPosts]);

  // Compute active section key, label, and shareable URL
  const activeSectionKey =
    isAdminMode && canAccessAdminConsole
      ? 'admin'
      : currentTab === 'more'
      ? moreSection || 'assistance'
      : currentTab;
  const routeMetaKey =
    activeSectionKey === 'membership'
      ? membershipType === 'BUSINESS'
        ? 'membership-business'
        : 'membership-individual'
      : activeSectionKey === 'famous' || activeSectionKey === 'temples' || activeSectionKey === 'food'
      ? famousSubTab === 'FOOD'
        ? 'famous-food'
        : famousSubTab === 'GAURAV'
        ? 'famous-gaurav'
        : 'famous-temples'
      : activeSectionKey === 'transport'
      ? transportSubTab === 'TRAIN'
        ? 'transport-train'
        : transportSubTab === 'OUTSTATION_BUS'
        ? 'transport-outstation-bus'
        : 'transport-bus'
      : activeSectionKey === 'polls'
      ? pollsSubTab === 'OPINIONS'
        ? 'opinions'
        : 'polls'
      : activeSectionKey;
  const customMainMeta = (sectionArchitecture.customMainSections || []).find(
    (m) => m.id === activeSectionKey
  );
  const activeSectionInfo = customMainMeta
    ? {
        label: customMainMeta.title,
        path: `/${customMainMeta.id}`,
      }
    : SECTION_META[routeMetaKey] || SECTION_META.home;
  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const currentSectionPath = activeSubSectionId
    ? `/${encodeURIComponent(activeSectionKey === 'home' ? 'home' : activeSectionKey)}/sub/${encodeURIComponent(activeSubSectionId)}`
    : (activeSectionKey === 'home' || activeSectionKey === 'posts') && selectedPostId
    ? `/post/${encodeURIComponent(selectedPostId)}`
    : activeSectionKey === 'news' && devDarshanItemId
    ? `/dev-darshan/${encodeURIComponent(devDarshanItemId)}`
    : activeSectionKey === 'news' && newsItemId
    ? `/news/${encodeURIComponent(newsItemId)}`
    : activeSectionKey === 'hospitals' && hospitalItemId
    ? `/hospitals/${encodeURIComponent(hospitalItemId)}`
    : activeSectionKey === 'complaints' && trackedTicket
    ? `/complaints/${encodeURIComponent(trackedTicket)}`
    : (activeSectionKey === 'famous' || activeSectionKey === 'temples' || activeSectionKey === 'food') &&
      famousItemId
    ? `${activeSectionInfo.path}/${encodeURIComponent(famousItemId)}`
    : activeSectionKey === 'directory' && directoryItemId && directoryProductId
    ? `/directory/${encodeURIComponent(directoryItemId)}/product/${encodeURIComponent(directoryProductId)}`
    : activeSectionKey === 'directory' && directoryItemId
    ? `/directory/${encodeURIComponent(directoryItemId)}`
    : activeSectionKey === 'avashyakta' && avashyaktaItemId
    ? `/avashyakta/${encodeURIComponent(avashyaktaItemId)}`
    : activeSectionKey === 'lost-found' && lostFoundItemId
    ? `/lost-found/${encodeURIComponent(lostFoundItemId)}`
    : activeSectionKey === 'jobs' && jobItemId
    ? `/jobs/${encodeURIComponent(jobItemId)}`
    : activeSectionInfo.path;
  const currentSectionFullUrl =
    currentSectionPath === '/'
      ? PUBLIC_SITE_ORIGIN
      : `${PUBLIC_SITE_ORIGIN}${currentSectionPath}`;
  const activeSelectedPost =
    (activeSectionKey === 'home' || activeSectionKey === 'posts') && selectedPostId
      ? socialPosts.find((p) => p.id === selectedPostId)
      : undefined;
  const activeSelectedNews =
    activeSectionKey === 'news' && newsItemId
      ? news.find((n) => n.id === newsItemId)
      : undefined;
  const activeSelectedDarshan =
    activeSectionKey === 'news' && devDarshanItemId
      ? devDarshanItems.find((d) => d.id === devDarshanItemId)
      : undefined;
  const activeTrackedComplaint =
    activeSectionKey === 'complaints' && trackedTicket
      ? complaints.find(
          (c) =>
            c.ticketNumber.toLowerCase() === trackedTicket.toLowerCase() ||
            c.id === trackedTicket
        )
      : undefined;

  const [assistanceRequests, setAssistanceRequests] = useState<SocialAssistanceRequest[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_assistance');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((a: SocialAssistanceRequest) => !delSet.has(a.id));
      }
    } catch {}
    return INITIAL_ASSISTANCE_REQUESTS.filter((a) => !delSet.has(a.id));
  });
  const [jobs, setJobs] = useState<JobListing[]>(() => {
    const delSaved = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_jobs');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((j: JobListing) => !delSaved.has(j.id));
      }
    } catch {}
    return INITIAL_JOBS.filter((j) => !delSaved.has(j.id));
  });
  const [volunteers, setVolunteers] = useState<VolunteerRegistration[]>(() => {
    const delSaved = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_volunteers');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((v: VolunteerRegistration) => !delSaved.has(v.id));
      }
    } catch {}
    return INITIAL_VOLUNTEERS.filter((v) => !delSaved.has(v.id));
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);

  const selectedFamousItemTitle = activeSubSectionId
    ? (sectionArchitecture.customSubSections || []).find((s) => s.id === activeSubSectionId)?.title
    : activeSelectedPost
    ? (activeSelectedPost.content || '').trim().slice(0, 80) || undefined
    : activeSelectedDarshan
    ? `बड़नगर देव दर्शन — ${activeSelectedDarshan.templeName}`
    : activeSelectedNews
    ? activeSelectedNews.title
    : activeTrackedComplaint
    ? `${activeTrackedComplaint.title} (${activeTrackedComplaint.ticketNumber})`
    : activeSectionKey === 'hospitals' && hospitalItemId
    ? hospitals.find((h) => h.id === hospitalItemId)?.name
    : (activeSectionKey === 'famous' || activeSectionKey === 'temples' || activeSectionKey === 'food') &&
      famousItemId
    ? famousSubTab === 'FOOD'
      ? foodShops.find((s) => s.id === famousItemId)?.shopName
      : famousSubTab === 'GAURAV'
      ? gauravList.find((g) => g.id === famousItemId)?.name
      : temples.find((t) => t.id === famousItemId)?.name
    : activeSectionKey === 'directory' && directoryItemId
    ? (() => {
        const foundBiz = businesses.find((b) => b.id === directoryItemId);
        if (!foundBiz) return undefined;
        if (directoryProductId) {
          const foundProd = (foundBiz.products || []).find((p) => p.id === directoryProductId);
          if (foundProd) return `${foundProd.name} — ${foundBiz.businessName}`;
        }
        return foundBiz.businessName;
      })()
    : activeSectionKey === 'avashyakta' && avashyaktaItemId
    ? avashyaktaList.find((w) => w.id === avashyaktaItemId)?.name
    : activeSectionKey === 'lost-found' && lostFoundItemId
    ? lostFoundItems.find((lf) => lf.id === lostFoundItemId)?.title
    : activeSectionKey === 'jobs' && jobItemId
    ? (() => {
        const foundJ = jobs.find((j) => j.id === jobItemId);
        return foundJ ? `${foundJ.title} — ${foundJ.businessOrEmployer}` : undefined;
      })()
    : undefined;
  const currentSectionShareHeader = activeSelectedPost
    ? (activeSelectedPost.content || '').trim()
    : activeSelectedNews
    ? activeSelectedNews.title
    : activeSelectedDarshan
    ? `बड़नगर देव दर्शन — ${activeSelectedDarshan.templeName}`
    : activeTrackedComplaint
    ? `🚨 जनसमस्या (${activeTrackedComplaint.ticketNumber}): ${activeTrackedComplaint.title}`
    : selectedFamousItemTitle
    ? `हम बड़नगर वाले — ${selectedFamousItemTitle} (${activeSectionInfo.label})`
    : `हम बड़नगर वाले — ${activeSectionInfo.label}`;

  // Keep browser address bar URL, document title, description, canonical URL, and OpenGraph meta tags synced with the open section or item
  useEffect(() => {
    try {
      const currentBrowserUrl = `${window.location.pathname}${window.location.search}`;
      if (currentBrowserUrl !== currentSectionPath) {
        window.history.pushState({ section: activeSectionKey }, '', currentSectionPath);
      }

      const origin = window.location.origin;
      const toAbs = (urlPath: string) =>
        /^https?:\/\//i.test(urlPath)
          ? urlPath
          : `${origin}${urlPath.startsWith('/') ? urlPath : `/${urlPath}`}`;

      const defaultOgImg =
        activeSectionKey && activeSectionKey !== 'home'
          ? toAbs(`/api/og-card?type=section&key=${encodeURIComponent(activeSectionKey)}`)
          : toAbs('/og-share-banner.jpg');
      let pageTitle = currentSectionShareHeader || 'हम बड़नगर वाले';
      let pageDesc =
        'बड़नगर (जिला उज्जैन, म.प्र.) का डिजिटल नागरिक पोर्टल — दुकानें, अस्पताल, ताज़ा समाचार, मंडी भाव, बस-ट्रेन समय, रक्तदान व जनसेवाएं।';
      let targetOgImg = defaultOgImg;

      if (activeSelectedPost) {
        const txt = (activeSelectedPost.content || '').trim();
        pageTitle = txt ? `${txt.slice(0, 85)} — हम बड़नगर वाले` : 'बड़नगर पोस्ट — हम बड़नगर वाले';
        pageDesc = txt || pageDesc;
        if (activeSelectedPost.mediaUrl && activeSelectedPost.mediaType !== 'VIDEO') {
          targetOgImg = toAbs(`/api/social/posts/${encodeURIComponent(activeSelectedPost.id)}/og-image`);
        }
      } else if (activeSelectedNews) {
        pageTitle = `${activeSelectedNews.title} — बड़नगर समाचार | हम बड़नगर वाले`;
        pageDesc = (activeSelectedNews.content || '').trim().slice(0, 220) || pageDesc;
        if (activeSelectedNews.imageUrl) {
          targetOgImg = toAbs(`/api/news/${encodeURIComponent(activeSelectedNews.id)}/og-image`);
        }
      } else if (activeSelectedDarshan) {
        pageTitle = `🛕 ${activeSelectedDarshan.templeName} — बड़नगर देव दर्शन | हम बड़नगर वाले`;
        pageDesc = `${activeSelectedDarshan.templeName}, ${activeSelectedDarshan.templeAddress} (${activeSelectedDarshan.darshanDateLabel})${activeSelectedDarshan.caption ? ` — ${activeSelectedDarshan.caption}` : ''}`;
        if (activeSelectedDarshan.photoUrl) {
          targetOgImg = toAbs(`/api/dev-darshan/${encodeURIComponent(activeSelectedDarshan.id)}/og-image`);
        }
      } else if (activeTrackedComplaint) {
        pageTitle = `🚨 जनसमस्या (${activeTrackedComplaint.ticketNumber}): ${activeTrackedComplaint.title} — हम बड़नगर वाले`;
        pageDesc = `${activeTrackedComplaint.category} | ${activeTrackedComplaint.wardLocality} — ${activeTrackedComplaint.description}`;
        if (activeTrackedComplaint.mediaUrls?.[0]) {
          targetOgImg = toAbs(`/api/complaints/${encodeURIComponent(activeTrackedComplaint.id)}/og-image`);
        }
      } else if (activeSectionKey === 'directory' && directoryItemId) {
        const foundBiz = businesses.find((b) => b.id === directoryItemId);
        if (foundBiz) {
          const foundProd = directoryProductId
            ? (foundBiz.products || []).find((p) => p.id === directoryProductId)
            : undefined;
          if (foundProd) {
            pageTitle = `${foundProd.name} — ${foundBiz.businessName} | बड़नगर स्थानीय बाजार`;
            pageDesc = `${foundProd.name}${foundProd.price ? ` (₹${foundProd.price})` : ''} | दुकान: ${foundBiz.businessName} (${foundBiz.category}) | पता: ${foundBiz.address} | संपर्क: ${foundBiz.contactNumber}`;
            targetOgImg = toAbs(
              `/api/directory/${encodeURIComponent(foundBiz.id)}/product/${encodeURIComponent(foundProd.id)}/og-image`
            );
          } else {
            pageTitle = `${foundBiz.businessName} (${foundBiz.category}) — बड़नगर स्थानीय बाजार | हम बड़नगर वाले`;
            pageDesc = `${foundBiz.businessName} — ${foundBiz.category}${foundBiz.ownerName ? ` | संचालक: ${foundBiz.ownerName}` : ''} | पता: ${foundBiz.address} | संपर्क: ${foundBiz.contactNumber}${foundBiz.description ? ` | ${foundBiz.description.slice(0, 140)}` : ''}`;
            targetOgImg = toAbs(`/api/directory/${encodeURIComponent(foundBiz.id)}/og-image`);
          }
        }
      } else if (activeSectionKey === 'hospitals' && hospitalItemId) {
        const foundHosp = hospitals.find((h) => h.id === hospitalItemId);
        if (foundHosp) {
          pageTitle = `${foundHosp.name} (${foundHosp.hospitalType}) — बड़नगर अस्पताल व क्लिनिक | हम बड़नगर वाले`;
          pageDesc = `${foundHosp.name}, बड़नगर (${foundHosp.address})${foundHosp.chiefDoctor ? ` | डॉक्टर: ${foundHosp.chiefDoctor}` : ''} | संपर्क: ${foundHosp.phoneNumber}`;
          if (foundHosp.photoUrl) {
            targetOgImg = toAbs(`/api/hospitals/${encodeURIComponent(foundHosp.id)}/og-image`);
          }
        }
      } else if (
        (activeSectionKey === 'famous' || activeSectionKey === 'temples' || activeSectionKey === 'food') &&
        famousItemId
      ) {
        if (famousSubTab === 'FOOD') {
          const f = foodShops.find((s) => s.id === famousItemId);
          if (f) {
            pageTitle = `${f.shopName} (${f.famousItem}) — बड़नगर प्रसिद्ध खान-पान | हम बड़नगर वाले`;
            pageDesc = `${f.shopName} — प्रसिद्ध: ${f.famousItem} | पता: ${f.address}${f.description ? ` | ${f.description.slice(0, 140)}` : ''}`;
            targetOgImg = toAbs(`/api/famous/food/${encodeURIComponent(f.id)}/og-image`);
          }
        } else if (famousSubTab === 'GAURAV') {
          const g = gauravList.find((item) => item.id === famousItemId);
          if (g) {
            pageTitle = `${g.name} — बड़नगर के गौरव | हम बड़नगर वाले`;
            pageDesc = `${g.name} — ${g.titleOrAchievement}${g.biographyAndContribution ? ` | ${g.biographyAndContribution.slice(0, 140)}` : ''}`;
            targetOgImg = toAbs(`/api/famous/gaurav/${encodeURIComponent(g.id)}/og-image`);
          }
        } else {
          const t = temples.find((item) => item.id === famousItemId);
          if (t) {
            pageTitle = `🛕 ${t.name} — बड़नगर प्रसिद्ध मंदिर | हम बड़नगर वाले`;
            pageDesc = `${t.name} (${t.deity}) | समय: ${t.timing} | पता: ${t.address}`;
            targetOgImg = toAbs(`/api/famous/temples/${encodeURIComponent(t.id)}/og-image`);
          }
        }
      } else if (activeSectionKey === 'avashyakta' && avashyaktaItemId) {
        const w = avashyaktaList.find((item) => item.id === avashyaktaItemId);
        if (w) {
          pageTitle = `${w.name} (${w.category}) — बड़नगर आवश्यकता सेवा | हम बड़नगर वाले`;
          pageDesc = `${w.name} — ${w.category} | पता: ${w.address} | संपर्क: +91 ${w.mobile}`;
          targetOgImg = toAbs(`/api/avashyakta/${encodeURIComponent(w.id)}/og-image`);
        }
      } else if (activeSectionKey === 'jobs' && jobItemId) {
        const j = jobs.find((item) => item.id === jobItemId);
        if (j) {
          pageTitle = `${j.title} — ${j.businessOrEmployer} | बड़नगर रोजगार`;
          pageDesc = `${j.title} | नियोक्ता: ${j.businessOrEmployer} | वेतन: ${j.salaryRange || 'योग्यतानुसार'} | संपर्क: ${j.contactNumber}`;
          if (j.imageUrl) {
            targetOgImg = toAbs(`/api/jobs/${encodeURIComponent(j.id)}/og-image`);
          }
        }
      } else if (activeSectionKey === 'lost-found' && lostFoundItemId) {
        const lf = lostFoundItems.find((item) => item.id === lostFoundItemId);
        if (lf) {
          const badge = lf.type === 'FOUND' ? 'पाया गया' : 'खोया हुआ';
          pageTitle = `${badge}: ${lf.title} — बड़नगर खोया-पाया केंद्र | हम बड़नगर वाले`;
          pageDesc = `${badge}: ${lf.title} | स्थान: ${lf.locality} | संपर्क: ${lf.contactName} (${lf.contactNumber})`;
          if (lf.imageUrl) {
            targetOgImg = toAbs(`/api/lost-found/${encodeURIComponent(lf.id)}/og-image`);
          }
        }
      } else {
        pageDesc = `${activeSectionInfo.label} — हम बड़नगर वाले (बड़नगर, जिला उज्जैन, म.प्र.) डिजिटल नागरिक एवं स्थानीय सेवा पोर्टल।`;
      }

      document.title = pageTitle;

      const setMeta = (selector: string, content: string) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute('content', content);
      };
      setMeta('meta[name="description"]', pageDesc);
      setMeta('meta[property="og:title"]', pageTitle);
      setMeta('meta[property="og:description"]', pageDesc);
      setMeta('meta[property="og:url"]', currentSectionFullUrl);
      setMeta('meta[property="og:image"]', targetOgImg);
      setMeta('meta[property="og:image:alt"]', pageTitle);
      setMeta('meta[name="twitter:title"]', pageTitle);
      setMeta('meta[name="twitter:description"]', pageDesc);
      setMeta('meta[name="twitter:image"]', targetOgImg);

      const canonicalEl = document.querySelector('link[rel="canonical"]');
      if (canonicalEl) {
        canonicalEl.setAttribute('href', currentSectionFullUrl);
      }
    } catch {}
  }, [
    activeSectionKey,
    activeSectionInfo,
    currentSectionPath,
    currentSectionShareHeader,
    currentSectionFullUrl,
    activeSelectedPost,
    activeSelectedNews,
    activeSelectedDarshan,
    activeTrackedComplaint,
    directoryItemId,
    directoryProductId,
    businesses,
    hospitalItemId,
    hospitals,
    famousItemId,
    famousSubTab,
    temples,
    foodShops,
    gauravList,
    avashyaktaItemId,
    avashyaktaList,
    jobItemId,
    jobs,
    lostFoundItemId,
    lostFoundItems,
  ]);

  const buildTaggedShareUrl = (rawUrl: string): string => {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      if (!parsed.searchParams.has('shared')) {
        parsed.searchParams.set('shared', '1');
      }
      return parsed.toString();
    } catch {
      return rawUrl;
    }
  };

  const handleCopySectionUrl = async () => {
    const taggedShareUrl = buildTaggedShareUrl(currentSectionFullUrl);
    const cleanHeader = (currentSectionShareHeader || '')
      .replace(currentSectionFullUrl, '')
      .trim();
    const sharePayload = cleanHeader
      ? `${cleanHeader}\n\n${taggedShareUrl}`
      : taggedShareUrl;
    try {
      await navigator.clipboard.writeText(sharePayload);
      setCopiedSectionLink(true);
      setTimeout(() => setCopiedSectionLink(false), 2500);
    } catch {
      const input = document.createElement('textarea');
      input.value = sharePayload;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedSectionLink(true);
      setTimeout(() => setCopiedSectionLink(false), 2500);
    }
  };

  const handleShareSectionUrl = async () => {
    const taggedShareUrl = buildTaggedShareUrl(currentSectionFullUrl);
    const cleanHeader = (currentSectionShareHeader || '')
      .replace(currentSectionFullUrl, '')
      .trim();
    if (navigator.share) {
      try {
        await navigator.share({
          title: cleanHeader || 'हम बड़नगर वाले',
          ...(cleanHeader ? { text: cleanHeader } : {}),
          url: taggedShareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopySectionUrl();
  };

  // Permanent IndexedDB + localStorage dual store for Social Posts (supports large photo & video posts without quota loss)
  const savePermanentSocialPostsClient = (list: SocialPost[]) => {
    const cleanList = (list || [])
      .filter((p) => p && p.id && !isLegacyClearedPostClient(p))
      .map(recoverPostMediaFallbackClient);
    try {
      localStorage.setItem('bn_permanent_social_posts_v2', JSON.stringify(cleanList));
    } catch {
      try {
        // Fallback if localStorage 5MB quota is exceeded by a large video/photo; full media stays in IndexedDB & Server Disk
        // Use server media URL instead of undefined so localStorage never has empty mediaUrl!
        const lite = cleanList.map((p) => ({
          ...p,
          mediaUrl:
            p.mediaUrl && p.mediaUrl.length > 250000
              ? `/api/social/posts/${encodeURIComponent(p.id)}/media/0`
              : p.mediaUrl,
          mediaUrls: Array.isArray(p.mediaUrls)
            ? p.mediaUrls.map((u, idx) =>
                typeof u === 'string' && u.length > 250000
                  ? `/api/social/posts/${encodeURIComponent(p.id)}/media/${idx}`
                  : u
              )
            : undefined,
        }));
        localStorage.setItem('bn_permanent_social_posts_v2', JSON.stringify(lite));
      } catch {}
    }
    try {
      if (typeof window !== 'undefined' && 'indexedDB' in window) {
        const req = window.indexedDB.open('bn_permanent_db_v1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('collections')) {
            db.createObjectStore('collections');
          }
        };
        req.onsuccess = () => {
          try {
            const db = req.result;
            const tx = db.transaction('collections', 'readwrite');
            const store = tx.objectStore('collections');
            const vaultReq = store.get('social_posts_media_vault');
            vaultReq.onsuccess = () => {
              const vault: Record<
                string,
                { mediaUrl?: string; mediaUrls?: string[]; mediaType?: 'IMAGE' | 'VIDEO' | 'TEXT' }
              > =
                vaultReq.result && typeof vaultReq.result === 'object' ? vaultReq.result : {};

              const enrichedList = cleanList.map((p) => {
                const validUrls = Array.isArray(p.mediaUrls)
                  ? p.mediaUrls.filter(
                      (u) =>
                        typeof u === 'string' &&
                        u.trim().length > 0 &&
                        !u.startsWith('/api/social/posts/')
                    )
                  : [];
                const realPrimary =
                  typeof p.mediaUrl === 'string' &&
                  p.mediaUrl.trim().length > 0 &&
                  !p.mediaUrl.startsWith('/api/social/posts/')
                    ? p.mediaUrl.trim()
                    : validUrls[0];

                if (realPrimary) {
                  vault[p.id] = {
                    mediaUrl: realPrimary,
                    mediaUrls: validUrls.length > 0 ? validUrls : [realPrimary],
                    mediaType: p.mediaType,
                  };
                  return {
                    ...p,
                    mediaUrl: realPrimary,
                    mediaUrls: validUrls.length > 0 ? validUrls : [realPrimary],
                  };
                } else if (vault[p.id]?.mediaUrl) {
                  return {
                    ...p,
                    mediaUrl: vault[p.id].mediaUrl,
                    mediaUrls: vault[p.id].mediaUrls || [vault[p.id].mediaUrl!],
                    mediaType:
                      p.mediaType && p.mediaType !== 'TEXT'
                        ? p.mediaType
                        : vault[p.id].mediaType || 'IMAGE',
                  };
                }
                return p;
              });

              store.put(vault, 'social_posts_media_vault');
              store.put(enrichedList, 'social_posts_v2');
            };
          } catch {}
        };
      }
    } catch {}
  };

  // Permanent Firestore Cloud Archive for Social Posts (chunked so EVERY new user always sees ALL old posts even after server restarts)
  const syncSocialPostsArchiveToFirestore = (postsList: SocialPost[], actorName = 'सुपर एडमिन') => {
    try {
      const clean = (postsList || [])
        .filter((p) => p && p.id && !isLegacyClearedPostClient(p))
        .map((p) => {
          const compactUrls = Array.isArray(p.mediaUrls)
            ? p.mediaUrls.map((u, idx) =>
                typeof u === 'string' && u.startsWith('data:') && u.length > 48000
                  ? `/api/social/posts/${encodeURIComponent(p.id)}/media/${idx}`
                  : u
              )
            : p.mediaUrls;
          const compactUrl =
            typeof p.mediaUrl === 'string' && p.mediaUrl.startsWith('data:') && p.mediaUrl.length > 48000
              ? `/api/social/posts/${encodeURIComponent(p.id)}/media/0`
              : p.mediaUrl;
          return {
            ...p,
            mediaUrl: compactUrl,
            mediaUrls: compactUrls,
          };
        });
      const chunks: SocialPost[][] = [];
      let currentChunk: SocialPost[] = [];
      let currentSize = 2;
      for (const item of clean) {
        const serializedItem = JSON.stringify(item);
        if (serializedItem.length > 500000) continue;
        if (currentSize + serializedItem.length + 2 > 600000 && currentChunk.length > 0) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentSize = 2;
          if (chunks.length >= 10) break;
        }
        currentChunk.push(item);
        currentSize += serializedItem.length + 2;
      }
      if (currentChunk.length > 0 && chunks.length < 10) {
        chunks.push(currentChunk);
      }
      const ts = Date.now();
      chunks.forEach((chunk, idx) => {
        void saveAdminSettingToFirestore(
          `social_posts_archive_${idx}`,
          chunk,
          actorName,
          ts,
          true
        );
      });
    } catch {}
  };

  const loadPermanentSocialPostsFromIDB = (): Promise<SocialPost[]> => {
    return new Promise((resolve) => {
      try {
        if (typeof window === 'undefined' || !('indexedDB' in window)) {
          resolve([]);
          return;
        }
        const req = window.indexedDB.open('bn_permanent_db_v1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('collections')) {
            db.createObjectStore('collections');
          }
        };
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          try {
            const db = req.result;
            const tx = db.transaction('collections', 'readonly');
            const store = tx.objectStore('collections');
            const getReq = store.get('social_posts_v2');
            const vaultReq = store.get('social_posts_media_vault');
            getReq.onsuccess = () => {
              const rawPosts: SocialPost[] = Array.isArray(getReq.result) ? getReq.result : [];
              vaultReq.onsuccess = () => {
                const vault =
                  vaultReq.result && typeof vaultReq.result === 'object' ? vaultReq.result : {};
                const hydrated = rawPosts.map((p) => {
                  if (!p || !p.id) return p;
                  const vEntry = vault[p.id];
                  if (
                    vEntry?.mediaUrl &&
                    (!p.mediaUrl || p.mediaUrl.startsWith('/api/social/posts/'))
                  ) {
                    return recoverPostMediaFallbackClient({
                      ...p,
                      mediaUrl: vEntry.mediaUrl,
                      mediaUrls: vEntry.mediaUrls || [vEntry.mediaUrl],
                      mediaType:
                        p.mediaType && p.mediaType !== 'TEXT'
                          ? p.mediaType
                          : vEntry.mediaType || 'IMAGE',
                    });
                  }
                  return recoverPostMediaFallbackClient(p);
                });
                resolve(hydrated);
              };
              vaultReq.onerror = () => resolve(rawPosts.map(recoverPostMediaFallbackClient));
            };
            getReq.onerror = () => resolve([]);
          } catch {
            resolve([]);
          }
        };
      } catch {
        resolve([]);
      }
    });
  };

  const mergeSocialPostsClientList = (
    lists: SocialPost[][],
    delSet: Set<string>
  ): SocialPost[] => {
    const byId = new Map<string, SocialPost>();
    const pickBestMediaUrl = (a?: string, b?: string): string | undefined => {
      const aValid = typeof a === 'string' && a.trim().length > 0 ? a.trim() : '';
      const bValid = typeof b === 'string' && b.trim().length > 0 ? b.trim() : '';
      if (aValid && bValid) {
        const aIsData = aValid.startsWith('data:');
        const bIsData = bValid.startsWith('data:');
        if (aIsData && !bIsData) return aValid;
        if (bIsData && !aIsData) return bValid;
        return aValid.length >= bValid.length ? aValid : bValid;
      }
      return aValid || bValid || undefined;
    };

    for (const arr of lists) {
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (!item || !item.id || delSet.has(item.id) || isLegacyClearedPostClient(item)) {
          continue;
        }
        const existing = byId.get(item.id);
        if (!existing) {
          byId.set(item.id, recoverPostMediaFallbackClient(item));
        } else {
          const mergedComments =
            (item.comments?.length || 0) >= (existing.comments?.length || 0)
              ? item.comments || existing.comments
              : existing.comments;
          const mergedLikes = Math.max(item.likes || 0, existing.likes || 0);
          const mergedLikedBy = Array.from(
            new Set([...(existing.likedBy || []), ...(item.likedBy || [])])
          );
          const existingTime = (existing as any).updatedAt
            ? new Date((existing as any).updatedAt).getTime()
            : 0;
          const itemTime = (item as any).updatedAt
            ? new Date((item as any).updatedAt).getTime()
            : 0;
          const preferItem = itemTime > 0 && itemTime > existingTime;
          const authoritative = preferItem ? item : existing;
          const fallback = preferItem ? existing : item;

          const authUrls = Array.isArray(authoritative.mediaUrls)
            ? authoritative.mediaUrls.filter((u) => typeof u === 'string' && u.trim().length > 0)
            : [];
          const fallbackUrls = Array.isArray(fallback.mediaUrls)
            ? fallback.mediaUrls.filter((u) => typeof u === 'string' && u.trim().length > 0)
            : [];

          // If the authoritative (newer updatedAt or server-first) post was explicitly edited,
          // honor its mediaType/mediaUrl/mediaUrls strictly (including media removal -> TEXT)
          const hasExplicitTimestamp = existingTime > 0 || itemTime > 0;
          let finalMediaType = authoritative.mediaType || fallback.mediaType;
          let finalMediaUrls: string[] | undefined;
          let finalPrimaryUrl: string | undefined;

          if (hasExplicitTimestamp) {
            if (authoritative.mediaType === 'TEXT') {
              finalMediaType = 'TEXT';
              finalMediaUrls = undefined;
              finalPrimaryUrl = undefined;
            } else {
              finalMediaUrls =
                authUrls.length > 0
                  ? authUrls
                  : authoritative.mediaUrl
                    ? [authoritative.mediaUrl]
                    : undefined;
              finalPrimaryUrl = authoritative.mediaUrl || finalMediaUrls?.[0] || undefined;
            }
          } else {
            const authHasData = authUrls.some((u) => u.startsWith('data:'));
            const fallbackHasData = fallbackUrls.some((u) => u.startsWith('data:'));
            finalMediaUrls =
              authHasData && !fallbackHasData
                ? authUrls
                : fallbackHasData && !authHasData
                  ? fallbackUrls
                  : authUrls.length > 0
                    ? authUrls
                    : fallbackUrls.length > 0
                      ? fallbackUrls
                      : undefined;
            finalPrimaryUrl =
              pickBestMediaUrl(authoritative.mediaUrl, fallback.mediaUrl) ||
              finalMediaUrls?.[0] ||
              undefined;
            finalMediaType =
              authoritative.mediaType && authoritative.mediaType !== 'TEXT'
                ? authoritative.mediaType
                : fallback.mediaType;
          }

          const basePost = preferItem ? { ...existing, ...item } : { ...item, ...existing };

          byId.set(
            item.id,
            recoverPostMediaFallbackClient({
              ...basePost,
              content:
                authoritative.content !== undefined && authoritative.content !== ''
                  ? authoritative.content
                  : fallback.content,
              mediaUrl: finalPrimaryUrl,
              mediaUrls:
                finalMediaUrls && finalMediaUrls.length > 0
                  ? finalMediaUrls
                  : finalPrimaryUrl
                    ? [finalPrimaryUrl]
                    : undefined,
              authorAvatar: existing.authorAvatar || item.authorAvatar,
              mediaType: finalMediaType,
              visibility:
                authoritative.visibility !== undefined
                  ? authoritative.visibility
                  : fallback.visibility || 'PUBLIC',
              isPinned: authoritative.isPinned,
              pinnedAt: authoritative.pinnedAt,
              pinnedUntil: authoritative.pinnedUntil,
              pinnedDurationLabel: (authoritative as any).pinnedDurationLabel,
              pinDurationLabel: (authoritative as any).pinDurationLabel,
              updatedAt: (authoritative as any).updatedAt || (fallback as any).updatedAt,
              likes: mergedLikes,
              likedBy: mergedLikedBy,
              reactions: { ...(existing.reactions || {}), ...(item.reactions || {}) },
              comments: mergedComments || [],
            })
          );
        }
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  };
  const getNotifStorageKeyForUser = (userObj: User | null): string => {
    const scope = userObj?.id
      ? `u_${userObj.id}`
      : userObj?.mobile
      ? `m_${String(userObj.mobile).replace(/\D/g, '').slice(-10)}`
      : 'guest';
    return `bn_permanent_notifications_${scope}`;
  };

  const [stories, setStories] = useState<SocialStory[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(getNotifStorageKeyForUser(currentUser));
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [isRefreshingSocial, setIsRefreshingSocial] = useState<boolean>(false);

  // Sanstha Membership State (Permanent)
  const [sansthaMembers, setSansthaMembers] = useState<SansthaMember[]>(() => {
    let delSaved = new Set<string>();
    try {
      const parsedDel = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
      if (Array.isArray(parsedDel)) delSaved = new Set(parsedDel.map(String));
    } catch {}
    try {
      const saved = localStorage.getItem('bn_permanent_memberships');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((m: SansthaMember) => !delSaved.has(m.id));
        }
      }
    } catch {}
    return [];
  });

  const [membershipRules, setMembershipRules] = useState<MembershipRules>(() => {
    try {
      const saved = localStorage.getItem('bn_membership_rules');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.individualRules === 'string') {
          return parsed;
        }
      }
    } catch {}
    return {
      individualRules:
        '1. सदस्य बड़नगर नगर अथवा क्षेत्र का निवासी होना चाहिए।\n2. संस्था के सामाजिक, रक्तदान एवं जनसेवा कार्यों में सक्रिय सहयोग रहेगा।\n3. व्यक्तिगत सहयोग नि:शुल्क एवं स्वैच्छिक जनसेवा भाव पर आधारित है।\n4. आपकी लॉगिन ID से जानकारी स्वतः ली जाती है जिसे आप आवश्यकतानुसार एडिट कर सकते हैं।',
      businessRules:
        '1. व्यावसायिक सहयोग सदस्य का प्रतिष्ठान/दुकान बड़नगर क्षेत्र में संचालित होना चाहिए।\n2. दुकान का सही नाम, मालिक का नाम, पता एवं चालू मोबाइल नंबर दर्ज करना अनिवार्य है।\n3. व्यापारिक प्रतिष्ठान नगर के स्वच्छता, पारदर्शिता एवं सामाजिक सहयोग अभियानों में सहभागी रहेंगे।\n4. संस्था द्वारा पंजीकृत व्यावसायिक सहयोग सदस्यों को आधिकारिक सदस्यता पहचान प्रदान की जाएगी।',
      isCustomized: false,
      updatedAt: '2026-01-01T00:00:00.000Z',
      updatedBy: 'सुपर एडमिन',
    };
  });
  const membershipRulesRef = React.useRef<MembershipRules>(membershipRules);
  membershipRulesRef.current = membershipRules;
  const hasLocalMembershipRulesEditRef = React.useRef<boolean>(false);

  // Barnagar Newspapers State (बड़नगर अखबार - लंबी लाइन वाले सेक्शन)
  const [newspapers, setNewspapers] = useState<BarnagarNewspaperSection[]>(() => {
    const delSet = getDeletedSetFromStorage();
    try {
      const saved = localStorage.getItem('bn_permanent_newspapers');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((n: BarnagarNewspaperSection) => !delSet.has(n.id));
        }
      }
    } catch {}
    return [
      {
        id: 'np-dainik-bhaskar-bng',
        name: 'दैनिक भास्कर — बड़नगर संस्करण',
        journalistName: 'बड़नगर ब्यूरो प्रमुख / संवाददाता',
        tagline: 'बड़नगर नगर व ग्रामीण क्षेत्र की प्रमुख दैनिक खबरें एवं कटिंग',
        bureauContact: 'बड़नगर ब्यूरो कार्यालय',
        epaperUrl: 'https://www.bhaskar.com/local/mp/ujjain/badnagar/',
        accentColor: 'blue',
        order: 0,
        editions: [
          {
            id: 'ed-db-1',
            title: 'बड़नगर कृषि उपज मंडी में नई आवक व नगर विकास समाचार',
            date: new Date().toISOString().split('T')[0],
            description: 'बड़नगर तहसील एवं आसपास के ग्रामीण अंचल की प्रमुख खबरें।',
            externalUrl: 'https://www.bhaskar.com/local/mp/ujjain/badnagar/',
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'np-patrika-bng',
        name: 'पत्रिका — बड़नगर सिटी',
        journalistName: 'पत्रिका बड़नगर प्रतिनिधि',
        tagline: 'बड़नगर शहर की जनसमस्याएं, सामाजिक आयोजन एवं विशेष कवरेज',
        bureauContact: 'पत्रिका बड़नगर संवाददाता',
        epaperUrl: 'https://www.patrika.com/ujjain-news',
        accentColor: 'crimson',
        order: 1,
        editions: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'np-naidunia-bng',
        name: 'नईदुनिया — बड़नगर जागरण',
        journalistName: 'नईदुनिया बड़नगर संवाददाता',
        tagline: 'बड़नगर-उज्जैन संभाग समाचार, शिक्षा, संस्कृति एवं व्यापार बुलेटिन',
        bureauContact: 'नईदुनिया बड़नगर डेस्क',
        epaperUrl: 'https://www.naidunia.com/madhya-pradesh/ujjain',
        accentColor: 'emerald',
        order: 2,
        editions: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'np-agniban-bng',
        name: 'अग्निबाण — बड़नगर विशेष',
        journalistName: 'अग्निबाण बड़नगर संवाददाता',
        tagline: 'मालवा अंचल एवं बड़नगर का लोकप्रिय सांध्यकालीन व दैनिक समाचार पत्र',
        bureauContact: 'अग्निबाण बड़नगर प्रतिनिधि',
        epaperUrl: '',
        accentColor: 'amber',
        order: 3,
        editions: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'np-local-malwa-bng',
        name: 'बड़नगर स्थानीय साप्ताहिक एवं मालवा दर्पण',
        journalistName: 'स्थानीय पत्रकार मंडल बड़नगर',
        tagline: 'बड़नगर के स्थानीय पत्रकारों, साप्ताहिक बुलेटिन एवं नगर की विशेष खबरों की लाइन',
        bureauContact: 'स्थानीय प्रेस क्लब बड़नगर',
        epaperUrl: '',
        accentColor: 'purple',
        order: 4,
        editions: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
  });

  const knownNotificationIdsRef = useRef<Set<string>>(new Set());
  const isInitialNotifFetchDoneRef = useRef<boolean>(false);
  const lastChimeTimeRef = useRef<number>(0);
  const notificationAudioCtxRef = useRef<AudioContext | null>(null);
  const notificationAudioBufferRef = useRef<AudioBuffer | null>(null);
  const notificationAudioElemRef = useRef<HTMLAudioElement | null>(null);
  const NOTIFICATION_SOUND_URL = '/assets/aistudio/mixkit-correct-answer-reward-952_5e040553.wav';

  const playNotificationChime = () => {
    const nowMs = Date.now();
    if (nowMs - lastChimeTimeRef.current < 600) return;
    lastChimeTimeRef.current = nowMs;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([200, 100, 200]);
      }
    } catch {}

    const playViaWebAudioBuffer = () => {
      try {
        const ctx = notificationAudioCtxRef.current;
        const buffer = notificationAudioBufferRef.current;
        if (ctx && buffer) {
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          const gainNode = ctx.createGain();
          gainNode.gain.value = 1.0;
          source.connect(gainNode);
          gainNode.connect(ctx.destination);
          source.start(0);
          return true;
        }
      } catch {}
      return false;
    };

    try {
      const audio = notificationAudioElemRef.current || new Audio(NOTIFICATION_SOUND_URL);
      notificationAudioElemRef.current = audio;
      audio.volume = 1.0;
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          playViaWebAudioBuffer();
        });
      }
    } catch {
      playViaWebAudioBuffer();
    }
  };

  const showMobileNotificationBanner = async (notif: AppNotification) => {
    try {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {}
      }
      if (Notification.permission !== 'granted') return;

      const title = notif.title || 'हम बड़नगर वाले — नई सूचना';
      const sectionPrefix = notif.sectionName ? `[${notif.sectionName}] ` : '';
      const body = `${sectionPrefix}${notif.message || ''}`.trim();
      const targetUrl =
        notif.referenceTab === 'home' && notif.referenceId
          ? `/post/${encodeURIComponent(notif.referenceId)}`
          : notif.referenceTab
            ? `/${encodeURIComponent(notif.referenceTab)}`
            : '/';

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: `bn-notif-${notif.id}`,
            silent: false,
            data: {
              url: targetUrl,
              referenceTab: notif.referenceTab || '',
              referenceId: notif.referenceId || '',
            },
          });
          return;
        }
      }

      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: `bn-notif-${notif.id}`,
      });
    } catch {}
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const initAndUnlockAudio = async () => {
        try {
          if (!notificationAudioElemRef.current) {
            const preloadAudio = new Audio(NOTIFICATION_SOUND_URL);
            preloadAudio.preload = 'metadata';
            notificationAudioElemRef.current = preloadAudio;
          }
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            if (!notificationAudioCtxRef.current) {
              notificationAudioCtxRef.current = new AudioCtx();
            }
            const ctx = notificationAudioCtxRef.current;
            if (ctx.state === 'suspended') {
              await ctx.resume().catch(() => {});
            }
            if (!notificationAudioBufferRef.current) {
              const res = await fetch(NOTIFICATION_SOUND_URL);
              const arrBuf = await res.arrayBuffer();
              const decoded = await ctx.decodeAudioData(arrBuf);
              notificationAudioBufferRef.current = decoded;
            }
          }
        } catch {}
      };

      const unlockOnGesture = () => {
        initAndUnlockAudio();
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }
        window.removeEventListener('click', unlockOnGesture);
        window.removeEventListener('touchstart', unlockOnGesture);
        window.removeEventListener('keydown', unlockOnGesture);
      };
      window.addEventListener('click', unlockOnGesture, { once: true });
      window.addEventListener('touchstart', unlockOnGesture, { once: true });
      window.addEventListener('keydown', unlockOnGesture, { once: true });
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const onSwMessage = (event: MessageEvent) => {
        const data = event.data;
        if (data && data.type === 'NOTIFICATION_CLICKED') {
          if (data.referenceTab === 'lost-found') {
            if (data.referenceId) setLostFoundItemId(data.referenceId);
            setMoreSection('lost-found');
            setCurrentTab('more');
          } else if (data.referenceTab === 'opinions') {
            setPollsSubTab('OPINIONS');
            setCurrentTab('polls');
          } else if (data.referenceTab === 'polls') {
            setPollsSubTab('POLLS');
            setCurrentTab('polls');
          } else if (data.referenceTab === 'home' && data.referenceId) {
            setSelectedPostId(data.referenceId);
            setCurrentTab('home');
          } else if (data.referenceTab) {
            setCurrentTab(data.referenceTab);
          }
        }
      };
      navigator.serviceWorker.addEventListener('message', onSwMessage);
      return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
    }
  }, []);

  const fetchNotificationsAndStories = async (
    userObj: User | null = currentUser,
    forceLoginAlert = false
  ) => {
    try {
      const delSet = new Set<string>(deletedPostIdsRef.current);
      const adminFlag = Boolean(
        isSuperAdmin ||
          canAccessAdminConsole ||
          (userObj &&
            (userObj.role === 'SUPER_ADMIN' ||
              userObj.role === 'MAIN_ADMIN' ||
              isSuperAdminEmailClient(userObj.email) ||
              userObj.username?.toLowerCase() === 'humbarnagarwale' ||
              userObj.username?.toLowerCase() === 'admin_badnagar' ||
              userObj.username?.toLowerCase() === 'hemantparmar1804' ||
              userObj.username?.toLowerCase() === 'hemantparmarrr' ||
              userObj.mobile === '9999900001' ||
              userObj.mobile === '9999999999'))
      );
      const q = userObj
        ? `?mobile=${encodeURIComponent(userObj.mobile || '')}&username=${encodeURIComponent(
            userObj.username || ''
          )}&userId=${encodeURIComponent(userObj.id || '')}&email=${encodeURIComponent(
            userObj.email || ''
          )}&name=${encodeURIComponent(
            userObj.fullName || ''
          )}&role=${encodeURIComponent(userObj.role || '')}&isAdmin=${adminFlag ? 'true' : 'false'}`
        : `?isAdmin=${adminFlag ? 'true' : 'false'}`;
      const [notifRes, storyRes] = await Promise.allSettled([
        fetch(`/api/notifications${q}`).then((r) => r.json()),
        fetch('/api/social/stories').then((r) => r.json()),
      ]);
      if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value?.notifications)) {
        const incomingNotifs: AppNotification[] = notifRes.value.notifications;
        const readerKey = userObj?.mobile || userObj?.username || 'guest';
        const unreadNotifs = incomingNotifs.filter(
          (n) => !Array.isArray(n.readBy) || !n.readBy.includes(readerKey)
        );

        if (!isInitialNotifFetchDoneRef.current) {
          isInitialNotifFetchDoneRef.current = true;
          try {
            const storedKnown = JSON.parse(localStorage.getItem('bn_known_notif_ids') || '[]');
            if (Array.isArray(storedKnown)) {
              storedKnown.forEach((id) => knownNotificationIdsRef.current.add(String(id)));
            }
          } catch {}
          incomingNotifs.forEach((n) => knownNotificationIdsRef.current.add(n.id));
          try {
            localStorage.setItem(
              'bn_known_notif_ids',
              JSON.stringify(Array.from(knownNotificationIdsRef.current).slice(-600))
            );
          } catch {}
          // Do NOT play sound on initial page load or refresh — only play when a new notification arrives live!
          if (forceLoginAlert && userObj && unreadNotifs.length > 0) {
            showMobileNotificationBanner(unreadNotifs[0]);
          }
        } else {
          const brandNewNotifs = incomingNotifs.filter(
            (n) => !knownNotificationIdsRef.current.has(n.id)
          );
          incomingNotifs.forEach((n) => knownNotificationIdsRef.current.add(n.id));

          if (brandNewNotifs.length > 0) {
            try {
              localStorage.setItem(
                'bn_known_notif_ids',
                JSON.stringify(Array.from(knownNotificationIdsRef.current).slice(-600))
              );
            } catch {}
            playNotificationChime();
            showMobileNotificationBanner(brandNewNotifs[0]);
          }
        }

        // Scope cached notifications strictly per logged-in user so recipient-only notifications NEVER leak across accounts
        const userScopeKey = userObj?.id
          ? `u_${userObj.id}`
          : userObj?.mobile
          ? `m_${String(userObj.mobile).replace(/\D/g, '').slice(-10)}`
          : 'guest';
        const scopedStorageKey = `bn_permanent_notifications_${userScopeKey}`;
        const curMob10 = String(userObj?.mobile || '').replace(/\D/g, '').slice(-10);
        const curUsernameLower = String(userObj?.username || '').replace(/^@+/, '').trim().toLowerCase();
        const curUserId = String(userObj?.id || '').trim();

        const isNotifAllowedForCurrentUser = (item: AppNotification): boolean => {
          if (!item || !item.id || delSet.has(item.id)) return false;
          if (item.targetType === 'ALL') return true;
          const isFriendNotif =
            item.type === 'FRIEND_REQUEST' ||
            item.type === 'FRIEND_REQUEST_ACCEPTED' ||
            item.sectionName === 'मित्र एवं फ्रेंड रिक्वेस्ट';
          if (isFriendNotif) {
            if (!curUserId && curMob10.length !== 10 && !curUsernameLower) return false;
            if (curUserId && item.targetUserId && item.targetUserId === curUserId) return true;
            if (
              curMob10.length === 10 &&
              item.targetMobile &&
              String(item.targetMobile).replace(/\D/g, '').slice(-10) === curMob10
            ) {
              return true;
            }
            if (
              curUsernameLower &&
              item.targetUsername &&
              item.targetUsername.replace(/^@+/, '').toLowerCase() === curUsernameLower
            ) {
              return true;
            }
            return false;
          }
          if (item.targetType === 'ADMIN') return adminFlag;
          if (item.targetType === 'USER') {
            if (adminFlag && item.notifyAdmin === true) return true;
            if (curUserId && item.targetUserId && item.targetUserId === curUserId) return true;
            if (
              curMob10.length === 10 &&
              item.targetMobile &&
              String(item.targetMobile).replace(/\D/g, '').slice(-10) === curMob10
            ) {
              return true;
            }
            if (
              curUsernameLower &&
              item.targetUsername &&
              item.targetUsername.replace(/^@+/, '').toLowerCase() === curUsernameLower
            ) {
              return true;
            }
            return false;
          }
          return true;
        };

        let localNotifs: AppNotification[] = [];
        try {
          const rawSavedNotifs = localStorage.getItem(scopedStorageKey);
          if (rawSavedNotifs) {
            const parsedNotifs = JSON.parse(rawSavedNotifs);
            if (Array.isArray(parsedNotifs)) {
              localNotifs = parsedNotifs.filter(isNotifAllowedForCurrentUser);
            }
          }
        } catch {}

        const notifById = new Map<string, AppNotification>();
        for (const item of [...incomingNotifs, ...localNotifs]) {
          if (!isNotifAllowedForCurrentUser(item)) continue;
          const prev = notifById.get(item.id);
          if (!prev) {
            notifById.set(item.id, item);
          } else {
            notifById.set(item.id, {
              ...prev,
              ...item,
              readBy: Array.from(new Set([...(prev.readBy || []), ...(item.readBy || [])])),
            });
          }
        }
        const mergedNotifs = Array.from(notifById.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        setNotifications(mergedNotifs);
        try {
          localStorage.setItem(scopedStorageKey, JSON.stringify(mergedNotifs));
        } catch {}
      }
      if (storyRes.status === 'fulfilled' && storyRes.value?.stories) {
        const nowMs = Date.now();
        const maxStoryAgeMs = 24 * 60 * 60 * 1000;
        setStories(
          storyRes.value.stories.filter((s: SocialStory) => {
            if (!s || !s.id || delSet.has(s.id)) return false;
            const createdMs = s.createdAt ? new Date(s.createdAt).getTime() : NaN;
            if (Number.isFinite(createdMs)) {
              const hardExp = createdMs + maxStoryAgeMs;
              const declExp = s.expiresAt ? new Date(s.expiresAt).getTime() : NaN;
              return nowMs < (Number.isFinite(declExp) ? Math.min(hardExp, declExp) : hardExp);
            }
            return true;
          })
        );
      }
    } catch {}
  };

  // Quick contribute modal state
  const [contributeModalCampaign, setContributeModalCampaign] = useState<DonationCampaign | null>(null);
  const [quickAmount, setQuickAmount] = useState<number>(251);
  const [quickDonorName, setQuickDonorName] = useState<string>(currentUser ? currentUser.fullName : '');
  const [quickDonorMobile, setQuickDonorMobile] = useState<string>(currentUser ? currentUser.mobile : '');
  const [quickIsAnon, setQuickIsAnon] = useState<boolean>(false);
  const [quickProcessing, setQuickProcessing] = useState<boolean>(false);

  // Sync quick contribute inputs if user logs in
  useEffect(() => {
    if (currentUser) {
      if (!quickDonorName) setQuickDonorName(currentUser.fullName);
      if (!quickDonorMobile) setQuickDonorMobile(currentUser.mobile);
    }
  }, [currentUser]);

  // Persist complaints & resolutions permanently in localStorage (skip redundant initial mount write)
  usePersistAfterMount(() => {
    try {
      if (Array.isArray(complaints)) {
        localStorage.setItem('bn_permanent_complaints', JSON.stringify(complaints));
      }
    } catch {}
  }, [complaints]);

  // Persist donation transactions permanently in localStorage (Never Deleted)
  usePersistAfterMount(() => {
    try {
      if (Array.isArray(transactions) && transactions.length > 0) {
        localStorage.setItem('bn_permanent_donations', JSON.stringify(transactions));
      }
    } catch {}
  }, [transactions]);

  // Persist social posts permanently in localStorage & IndexedDB (Never Deleted except by Admin)
  usePersistAfterMount(() => {
    if (isSocialPostsHydratedRef.current && Array.isArray(socialPosts)) {
      savePermanentSocialPostsClient(socialPosts);
    }
  }, [socialPosts]);

  // Persist notifications permanently per user in localStorage so history never leaks across accounts
  usePersistAfterMount(() => {
    try {
      if (Array.isArray(notifications) && notifications.length > 0) {
        localStorage.setItem(getNotifStorageKeyForUser(currentUser), JSON.stringify(notifications));
      }
    } catch {}
  }, [notifications, currentUser]);

  // Persist Sanstha Memberships & Rules permanently in localStorage
  usePersistAfterMount(() => {
    try {
      if (Array.isArray(sansthaMembers)) {
        localStorage.setItem('bn_permanent_memberships', JSON.stringify(sansthaMembers));
      }
    } catch {}
  }, [sansthaMembers]);

  usePersistAfterMount(() => {
    try {
      if (membershipRules) {
        localStorage.setItem('bn_membership_rules', JSON.stringify(membershipRules));
      }
    } catch {}
  }, [membershipRules]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(newspapers)) {
        localStorage.setItem('bn_permanent_newspapers', JSON.stringify(newspapers));
      }
    } catch {}
  }, [newspapers]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(gauravList)) {
        localStorage.setItem('bn_permanent_gaurav', JSON.stringify(gauravList));
      }
    } catch {}
  }, [gauravList]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(avashyaktaList)) {
        localStorage.setItem('bn_permanent_avashyakta', JSON.stringify(avashyaktaList));
      }
    } catch {}
  }, [avashyaktaList]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(avashyaktaCategories) && avashyaktaCategories.length > 0) {
        localStorage.setItem(
          'bn_permanent_avashyakta_categories',
          JSON.stringify(avashyaktaCategories)
        );
      }
    } catch {}
  }, [avashyaktaCategories]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(transportItems)) {
        localStorage.setItem('bn_permanent_transport_timetable', JSON.stringify(transportItems));
      }
    } catch {}
  }, [transportItems]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(directoryCategories) && directoryCategories.length > 0) {
        localStorage.setItem(
          'bn_permanent_directory_categories',
          JSON.stringify(directoryCategories)
        );
      }
    } catch {}
  }, [directoryCategories]);

  usePersistAfterMount(() => {
    try {
      if (aboutSansthaData) {
        localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(aboutSansthaData));
      }
    } catch {}
  }, [aboutSansthaData]);

  usePersistAfterMount(() => {
    try {
      if (sectionArchitecture) {
        localStorage.setItem(
          'bn_permanent_section_architecture',
          JSON.stringify(sectionArchitecture)
        );
        window.dispatchEvent(
          new CustomEvent('bn-section-architecture-updated', { detail: sectionArchitecture })
        );
      }
    } catch {}
  }, [sectionArchitecture]);

  useEffect(() => {
    const handleInlineSectionArchUpdate = (e: Event) => {
      const customEv = e as CustomEvent<SectionArchitectureConfig>;
      if (customEv.detail && typeof customEv.detail === 'object') {
        const incoming = customEv.detail;
        if (incoming === sectionArchitectureRef.current) return;
        if (
          incoming.updatedAt &&
          incoming.updatedAt === sectionArchitectureRef.current?.updatedAt &&
          JSON.stringify(incoming.sectionOverrides) ===
            JSON.stringify(sectionArchitectureRef.current?.sectionOverrides)
        ) {
          return;
        }
        if (isSuperAdminRef.current || canAccessAdminConsoleRef.current) {
          hasLocalSectionArchEditRef.current = true;
          markLocalAdminLock('sectionArchitecture');
        }
        sectionArchitectureRef.current = incoming;
        setSectionArchitecture(incoming);
      }
    };
    window.addEventListener('bn-section-architecture-updated', handleInlineSectionArchUpdate);
    return () => {
      window.removeEventListener('bn-section-architecture-updated', handleInlineSectionArchUpdate);
    };
  }, []);

  // Persist all remaining Admin-editable collections in localStorage & IndexedDB after mount
  usePersistAfterMount(() => {
    if (isDirectoryHydratedRef.current && Array.isArray(businesses)) {
      savePermanentDirectoryClient(businesses);
    }
  }, [businesses]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(temples)) {
        localStorage.setItem('bn_permanent_temples', JSON.stringify(temples));
      }
    } catch {}
  }, [temples]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(foodShops)) {
        localStorage.setItem('bn_permanent_food_shops', JSON.stringify(foodShops));
      }
    } catch {}
  }, [foodShops]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(news)) {
        localStorage.setItem('bn_permanent_news', JSON.stringify(news));
      }
    } catch {}
  }, [news]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(contacts)) {
        localStorage.setItem('bn_permanent_contacts', JSON.stringify(contacts));
      }
    } catch {}
  }, [contacts]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(hospitals)) {
        localStorage.setItem('bn_permanent_hospitals', JSON.stringify(hospitals));
      }
    } catch {}
  }, [hospitals]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(devDarshanItems)) {
        localStorage.setItem('bn_permanent_dev_darshan', JSON.stringify(devDarshanItems));
      }
    } catch {}
  }, [devDarshanItems]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(polls)) {
        localStorage.setItem('bn_permanent_polls', JSON.stringify(polls));
      }
    } catch {}
  }, [polls]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(opinions)) {
        localStorage.setItem('bn_permanent_opinions', JSON.stringify(opinions));
      }
    } catch {}
  }, [opinions]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(assistanceRequests)) {
        localStorage.setItem('bn_permanent_assistance', JSON.stringify(assistanceRequests));
      }
    } catch {}
  }, [assistanceRequests]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(lostFoundItems)) {
        localStorage.setItem('bn_permanent_lost_found', JSON.stringify(lostFoundItems));
      }
    } catch {}
  }, [lostFoundItems]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(jobs)) {
        localStorage.setItem('bn_permanent_jobs', JSON.stringify(jobs));
      }
    } catch {}
  }, [jobs]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(volunteers)) {
        localStorage.setItem('bn_permanent_volunteers', JSON.stringify(volunteers));
      }
    } catch {}
  }, [volunteers]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(bloodDonors)) {
        localStorage.setItem('bn_permanent_blood_donors', JSON.stringify(bloodDonors));
      }
    } catch {}
  }, [bloodDonors]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(bloodRequests)) {
        localStorage.setItem('bn_permanent_blood_requests', JSON.stringify(bloodRequests));
      }
    } catch {}
  }, [bloodRequests]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(campaigns)) {
        localStorage.setItem('bn_permanent_campaigns', JSON.stringify(campaigns));
      }
    } catch {}
  }, [campaigns]);

  usePersistAfterMount(() => {
    try {
      if (Array.isArray(mandiBhav)) {
        localStorage.setItem('bn_permanent_mandi_bhav', JSON.stringify(mandiBhav));
      }
    } catch {}
  }, [mandiBhav]);

  usePersistAfterMount(() => {
    try {
      if (typeof mandiNotice === 'string') {
        localStorage.setItem('bn_permanent_mandi_notice', mandiNotice);
      }
    } catch {}
  }, [mandiNotice]);

  usePersistAfterMount(() => {
    try {
      if (mandiHistoryByDate && typeof mandiHistoryByDate === 'object') {
        localStorage.setItem('bn_permanent_mandi_history', JSON.stringify(mandiHistoryByDate));
      }
    } catch {}
  }, [mandiHistoryByDate]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/mandi-bhav', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.mandiBhav) && data.mandiBhav.length > 0) {
          setMandiBhav(data.mandiBhav);
        }
        if (typeof data.notice === 'string') {
          setMandiNotice(data.notice);
        }
        if (typeof data.lastSync === 'string' && data.lastSync) {
          setMandiLastSync(data.lastSync);
        }
        if (data.historyByDate && typeof data.historyByDate === 'object') {
          setMandiHistoryByDate(data.historyByDate);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Fast non-blocking startup hydration from IndexedDB; unified server sync runs via syncLiveSnapshotFromServer()
  // and heavy permanent backup reconciliations run deferred in background after initial UI render.
  useEffect(() => {
    let backgroundSyncTimer: number | undefined;
    let cancelled = false;

    async function hydrateLocalAndScheduleBackgroundSync() {
      try {
        let activeDeletedSet = new Set<string>();
        try {
          const localDel = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
          if (Array.isArray(localDel)) localDel.forEach((id) => activeDeletedSet.add(String(id)));
        } catch {}

        // 1. Fast local IndexedDB hydration in parallel (0 network wait, <15ms)
        const [initialIdbDir, initialIdbPosts] = await Promise.all([
          loadPermanentDirectoryFromIDB().catch(() => []),
          loadPermanentSocialPostsFromIDB().catch(() => []),
        ]);

        if (!cancelled && Array.isArray(initialIdbDir) && initialIdbDir.length > 0) {
          const preMerged = mergeDirectoryBusinessesClient(
            [initialIdbDir, businessesRef.current],
            activeDeletedSet
          );
          businessesRef.current = preMerged;
          setBusinesses(preMerged);
        }
        isDirectoryHydratedRef.current = true;

        if (!cancelled && Array.isArray(initialIdbPosts) && initialIdbPosts.length > 0) {
          const preMergedPosts = mergeSocialPostsClientList(
            [initialIdbPosts, socialPostsRef.current],
            activeDeletedSet
          );
          socialPostsRef.current = preMergedPosts;
          setSocialPosts(preMergedPosts);
        }
        isSocialPostsHydratedRef.current = true;

        // 2. Defer heavy permanent backup POST reconciliations until after first paint & interaction
        backgroundSyncTimer = window.setTimeout(async () => {
          if (cancelled) return;
          try {
            const delSyncRes = await fetch('/api/deleted-ids/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ deletedIds: Array.from(activeDeletedSet) }),
            });
            if (delSyncRes.ok) {
              const delData = await delSyncRes.json();
              if (Array.isArray(delData.deletedIds)) {
                delData.deletedIds.forEach((id: string) => activeDeletedSet.add(String(id)));
                const mergedArr = Array.from(activeDeletedSet);
                setDeletedPostIds(mergedArr);
                localStorage.setItem('bn_deleted_post_ids', JSON.stringify(mergedArr));
              }
            }
          } catch {}

          // Push any newer or customized Admin-locked settings (heals server after container restart)
          try {
            const localLocks = getLocalAdminLocks();
            const lockRes = await fetch('/api/admin/state-lock');
            const lockData = lockRes.ok ? await lockRes.json() : null;
            const serverLocks: Record<string, number> =
              lockData?.lockMeta && typeof lockData.lockMeta === 'object'
                ? lockData.lockMeta
                : {};
            const isNewer = (key: string) =>
              Number(localLocks[key] || 0) > Number(serverLocks[key] || 0);
            const isAdminSession = Boolean(
              isSuperAdminRef.current || canAccessAdminConsoleRef.current
            );

            // Hydrate any permanent cloud settings from Firestore first if newer than local
            let cloudTransportTs = 0;
            let cloudTransportCustomized = false;
            try {
              const cloudSettings = await loadAllAdminSettingsFromFirestore();
              const cloudKeys = Object.keys(cloudSettings);
              if (cloudKeys.length > 0 && !cancelled) {
                const cloudDeleted = cloudSettings.deletedIds;
                if (cloudDeleted && Array.isArray(cloudDeleted.payload) && cloudDeleted.payload.length > 0) {
                  cloudDeleted.payload.forEach((id: any) => {
                    if (id) activeDeletedSet.add(String(id));
                  });
                  const mergedDel = Array.from(activeDeletedSet);
                  deletedPostIdsRef.current = mergedDel;
                  setDeletedPostIds(mergedDel);
                  try {
                    localStorage.setItem('bn_deleted_post_ids', JSON.stringify(mergedDel));
                  } catch {}
                }
                const cloudHospitals = cloudSettings.hospitals_directory;
                if (
                  cloudHospitals?.isCustomized &&
                  Array.isArray(cloudHospitals.payload) &&
                  cloudHospitals.updatedAtMs > Number(localLocks.hospitals || 0)
                ) {
                  const validCloudHospitals = (cloudHospitals.payload as HospitalListing[]).filter(
                    (h) => h && h.id && !activeDeletedSet.has(h.id)
                  );
                  setHospitals(validCloudHospitals);
                }
                // Hydrate permanent old Social Posts archive from Firestore so brand-new users ALWAYS see all old posts
                const cloudSocialChunks: SocialPost[][] = [];
                Object.keys(cloudSettings)
                  .filter((k) => k.startsWith('social_posts_archive_'))
                  .sort()
                  .forEach((k) => {
                    const entry = cloudSettings[k];
                    if (entry && Array.isArray(entry.payload)) {
                      cloudSocialChunks.push(entry.payload as SocialPost[]);
                    }
                  });
                if (cloudSocialChunks.length > 0) {
                  const mergedCloudPosts = mergeSocialPostsClientList(
                    [...cloudSocialChunks, socialPostsRef.current],
                    activeDeletedSet
                  );
                  if (mergedCloudPosts.length > 0) {
                    socialPostsRef.current = mergedCloudPosts;
                    setSocialPosts(mergedCloudPosts);
                    savePermanentSocialPostsClient(mergedCloudPosts);
                    fetch('/api/social/posts/sync-permanent', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ posts: mergedCloudPosts }),
                    }).catch(() => {});
                  }
                }
                const cloudLayout = cloudSettings.layoutOrder;
                const isLayoutEditActive =
                  layoutSaveInFlightCountRef.current > 0 ||
                  Date.now() - lastLocalLayoutEditAtRef.current < 8000;
                if (
                  !isLayoutEditActive &&
                  cloudLayout?.isCustomized &&
                  cloudLayout.payload &&
                  cloudLayout.updatedAtMs >
                    Math.max(
                      Number(localLocks.layoutOrder || 0),
                      layoutOrderMetaRef.current.isCustomized
                        ? new Date(layoutOrderMetaRef.current.updatedAt || 0).getTime()
                        : 0
                    )
                ) {
                  const cl = cloudLayout.payload;
                  const nHome = normalizeLayoutArray(cl.homeSectionOrder, DEFAULT_HOME_SECTION_ORDER);
                  const nSvc = normalizeLayoutArray(cl.serviceCardsOrder, DEFAULT_SERVICE_CARDS_ORDER);
                  const nHdr = normalizeLayoutArray(cl.headerNavOrder, DEFAULT_HEADER_NAV_ORDER);
                  const nDis = Array.isArray(cl.disabledSections) ? cl.disabledSections : [];
                  const nSearchCfg: HomeSearchBarConfig =
                    cl.searchBarConfig && typeof cl.searchBarConfig === 'object'
                      ? { ...DEFAULT_HOME_SEARCH_BAR_CONFIG, ...cl.searchBarConfig }
                      : layoutOrderRef.current.searchBarConfig || { ...DEFAULT_HOME_SEARCH_BAR_CONFIG };
                  const nRightMenuCfg: RightMenuDrawerConfig =
                    cl.rightMenuConfig && typeof cl.rightMenuConfig === 'object'
                      ? sanitizeRightMenuConfig(cl.rightMenuConfig)
                      : layoutOrderRef.current.rightMenuConfig || sanitizeRightMenuConfig(DEFAULT_RIGHT_MENU_CONFIG);
                  layoutOrderRef.current = {
                    homeSectionOrder: nHome,
                    serviceCardsOrder: nSvc,
                    headerNavOrder: nHdr,
                    disabledSections: nDis,
                    searchBarConfig: nSearchCfg,
                    rightMenuConfig: nRightMenuCfg,
                  };
                  layoutOrderMetaRef.current = {
                    isCustomized: true,
                    updatedAt: cl.updatedAt || new Date(cloudLayout.updatedAtMs).toISOString(),
                  };
                  setHomeSectionOrder(nHome);
                  setServiceCardsOrder(nSvc);
                  setHeaderNavOrder(nHdr);
                  setDisabledSections(nDis);
                  setHomeSearchBarConfig(nSearchCfg);
                  setRightMenuConfig(nRightMenuCfg);
                  try {
                    localStorage.setItem(
                      'bn_layout_order',
                      JSON.stringify({
                        ...layoutOrderRef.current,
                        ...layoutOrderMetaRef.current,
                      })
                    );
                    localLocks.layoutOrder = cloudLayout.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudArch = cloudSettings.sectionArchitecture;
                if (
                  cloudArch?.isCustomized &&
                  cloudArch.payload &&
                  cloudArch.updatedAtMs > Number(localLocks.sectionArchitecture || 0)
                ) {
                  const cp = cloudArch.payload as SectionArchitectureConfig;
                  const authoritativeCloudArch: SectionArchitectureConfig = {
                    isCustomized: true,
                    updatedAt: cp.updatedAt || new Date(cloudArch.updatedAtMs).toISOString(),
                    updatedBy: cp.updatedBy,
                    sectionOverrides:
                      cp.sectionOverrides && typeof cp.sectionOverrides === 'object'
                        ? cp.sectionOverrides
                        : {},
                    hiddenSubSections: Array.isArray(cp.hiddenSubSections)
                      ? cp.hiddenSubSections
                      : [],
                    hiddenHeaderNavIds: Array.isArray(cp.hiddenHeaderNavIds)
                      ? cp.hiddenHeaderNavIds
                      : [],
                    subSectionTitles:
                      cp.subSectionTitles && typeof cp.subSectionTitles === 'object'
                        ? cp.subSectionTitles
                        : {},
                    subSectionOrder:
                      cp.subSectionOrder && typeof cp.subSectionOrder === 'object'
                        ? cp.subSectionOrder
                        : {},
                    customMainSections: Array.isArray(cp.customMainSections)
                      ? cp.customMainSections.filter(
                          (s) => s && s.id && !activeDeletedSet.has(String(s.id))
                        )
                      : [],
                    customSubSections: Array.isArray(cp.customSubSections)
                      ? cp.customSubSections.filter(
                          (s) => s && s.id && !activeDeletedSet.has(String(s.id))
                        )
                      : [],
                  };
                  sectionArchitectureRef.current = authoritativeCloudArch;
                  setSectionArchitecture(authoritativeCloudArch);
                  try {
                    localStorage.setItem(
                      'bn_permanent_section_architecture',
                      JSON.stringify(authoritativeCloudArch)
                    );
                    localLocks.sectionArchitecture = cloudArch.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudAbout = cloudSettings.aboutSanstha;
                if (
                  cloudAbout?.isCustomized &&
                  cloudAbout.payload &&
                  cloudAbout.updatedAtMs > Number(localLocks.aboutSanstha || 0)
                ) {
                  const nextAbout = {
                    ...DEFAULT_ABOUT_SANSTHA_DATA,
                    ...cloudAbout.payload,
                    isCustomized: true,
                  };
                  aboutSansthaRef.current = nextAbout;
                  setAboutSansthaData(nextAbout);
                  try {
                    localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(nextAbout));
                    localLocks.aboutSanstha = cloudAbout.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudRules = cloudSettings.membershipRules;
                if (
                  cloudRules?.isCustomized &&
                  cloudRules.payload &&
                  cloudRules.updatedAtMs > Number(localLocks.membershipRules || 0)
                ) {
                  const nextRules = {
                    ...membershipRulesRef.current,
                    ...cloudRules.payload,
                    isCustomized: true,
                  };
                  membershipRulesRef.current = nextRules;
                  setMembershipRules(nextRules);
                  try {
                    localStorage.setItem('bn_membership_rules', JSON.stringify(nextRules));
                    localLocks.membershipRules = cloudRules.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudFooter = cloudSettings.footerSocialConfig;
                if (
                  cloudFooter?.isCustomized &&
                  cloudFooter.payload &&
                  Number(cloudFooter.payload.schemaVersion || 0) >= FOOTER_SOCIAL_SCHEMA_VERSION &&
                  Array.isArray(cloudFooter.payload.links) &&
                  cloudFooter.payload.links.length > 0 &&
                  cloudFooter.updatedAtMs > Number(localLocks.footerSocial || 0)
                ) {
                  const nextF = {
                    ...DEFAULT_FOOTER_SOCIAL_CONFIG,
                    ...cloudFooter.payload,
                    schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
                    isCustomized: true,
                  };
                  footerSocialConfigRef.current = nextF;
                  setFooterSocialConfig(nextF);
                  try {
                    localStorage.setItem('bn_footer_social_config', JSON.stringify(nextF));
                    localLocks.footerSocial = cloudFooter.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudLegal = cloudSettings.legalPagesConfig;
                if (
                  cloudLegal?.isCustomized &&
                  cloudLegal.payload &&
                  (cloudLegal.payload.privacy || cloudLegal.payload.terms || cloudLegal.payload.disclaimer) &&
                  cloudLegal.updatedAtMs > Number(localLocks.legalPages || 0)
                ) {
                  const nextLegal: LegalPagesConfig = {
                    ...DEFAULT_LEGAL_PAGES_CONFIG,
                    ...cloudLegal.payload,
                    isCustomized: true,
                  };
                  legalPagesConfigRef.current = nextLegal;
                  setLegalPagesConfig(nextLegal);
                  try {
                    localStorage.setItem('bn_legal_pages_config_v1', JSON.stringify(nextLegal));
                    localLocks.legalPages = cloudLegal.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudAdBanners = cloudSettings.adBanners;
                if (
                  cloudAdBanners?.isCustomized &&
                  cloudAdBanners.payload &&
                  Array.isArray(cloudAdBanners.payload.items) &&
                  cloudAdBanners.updatedAtMs > Number(localLocks.adBanners || 0)
                ) {
                  const nextAds: AdBannersConfig = {
                    ...DEFAULT_AD_BANNERS_CONFIG,
                    ...cloudAdBanners.payload,
                    isCustomized: true,
                  };
                  adBannersConfigRef.current = nextAds;
                  setAdBannersConfig(nextAds);
                  try {
                    localStorage.setItem('bn_permanent_ad_banners_v1', JSON.stringify(nextAds));
                    localLocks.adBanners = cloudAdBanners.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudModeration = cloudSettings.userModeration;
                if (
                  cloudModeration?.isCustomized &&
                  cloudModeration.payload &&
                  cloudModeration.updatedAtMs > Number(localLocks.userModeration || 0)
                ) {
                  const nextUm: UserModerationConfig = {
                    bannedUsers: Array.isArray(cloudModeration.payload.bannedUsers)
                      ? cloudModeration.payload.bannedUsers
                      : [],
                    deletedUsers: Array.isArray(cloudModeration.payload.deletedUsers)
                      ? cloudModeration.payload.deletedUsers
                      : [],
                    isCustomized: true,
                    updatedAt:
                      cloudModeration.payload.updatedAt ||
                      new Date(cloudModeration.updatedAtMs).toISOString(),
                    updatedBy: cloudModeration.payload.updatedBy || 'सुपर एडमिन',
                  };
                  applyNormalizedUserModerationClient(nextUm, cloudModeration.updatedAtMs);
                }
                const cloudDirCats = cloudSettings.directoryCategories;
                if (
                  cloudDirCats?.isCustomized &&
                  Array.isArray(cloudDirCats.payload) &&
                  cloudDirCats.payload.length > 0 &&
                  cloudDirCats.updatedAtMs > Number(localLocks.directoryCategories || 0)
                ) {
                  directoryCategoriesRef.current = cloudDirCats.payload;
                  setDirectoryCategories(cloudDirCats.payload);
                  try {
                    localStorage.setItem(
                      'bn_permanent_directory_categories',
                      JSON.stringify(cloudDirCats.payload)
                    );
                    localLocks.directoryCategories = cloudDirCats.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudAvkCats = cloudSettings.avashyaktaCategories;
                if (
                  cloudAvkCats?.isCustomized &&
                  Array.isArray(cloudAvkCats.payload) &&
                  cloudAvkCats.payload.length > 0 &&
                  cloudAvkCats.updatedAtMs > Number(localLocks.avashyaktaCategories || 0)
                ) {
                  avashyaktaCategoriesRef.current = cloudAvkCats.payload;
                  setAvashyaktaCategories(cloudAvkCats.payload);
                  try {
                    localStorage.setItem(
                      'bn_permanent_avashyakta_categories',
                      JSON.stringify(cloudAvkCats.payload)
                    );
                    localLocks.avashyaktaCategories = cloudAvkCats.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                  } catch {}
                }
                const cloudTransportForm = cloudSettings.transportFormConfig;
                if (
                  cloudTransportForm?.isCustomized &&
                  cloudTransportForm.payload &&
                  cloudTransportForm.updatedAtMs > Number(localLocks.transportFormConfig || 0)
                ) {
                  try {
                    localStorage.setItem(
                      'bn_transport_form_config_v1',
                      JSON.stringify(cloudTransportForm.payload)
                    );
                    localLocks.transportFormConfig = cloudTransportForm.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                    window.dispatchEvent(
                      new CustomEvent('bn-transport-form-config-updated', {
                        detail: cloudTransportForm.payload,
                      })
                    );
                  } catch {}
                }
                const cloudRentals = cloudSettings.rentalCategories;
                if (
                  cloudRentals?.isCustomized &&
                  Array.isArray(cloudRentals.payload) &&
                  cloudRentals.payload.length > 0 &&
                  cloudRentals.updatedAtMs > Number(localLocks.rentals || 0)
                ) {
                  try {
                    const cleanCats = cloudRentals.payload.filter(
                      (c: any) => c && c.id && !activeDeletedSet.has(String(c.id))
                    );
                    localStorage.setItem(
                      'barnagar_permanent_rental_categories_v1',
                      JSON.stringify(cleanCats)
                    );
                    localLocks.rentals = cloudRentals.updatedAtMs;
                    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                    window.dispatchEvent(
                      new CustomEvent('bn-rentals-live-updated', {
                        detail: { categories: cleanCats },
                      })
                    );
                  } catch {}
                }
                const cloudTransport = cloudSettings.transportItems;
                if (
                  cloudTransport?.isCustomized &&
                  Array.isArray(cloudTransport.payload) &&
                  cloudTransport.payload.length > 0
                ) {
                  cloudTransportCustomized = true;
                  cloudTransportTs = Number(cloudTransport.updatedAtMs || 0);
                  const localTransTs = Number(localLocks.transport || 0);
                  const mergedCloudTransport = sanitizeTransportList(
                    mergeItemsById(
                      transportItemsRef.current,
                      cloudTransport.payload,
                      activeDeletedSet,
                      localTransTs > cloudTransportTs
                    ),
                    activeDeletedSet
                  );
                  transportItemsRef.current = mergedCloudTransport;
                  setTransportItems(mergedCloudTransport);
                  try {
                    localStorage.setItem(
                      'bn_permanent_transport_timetable',
                      JSON.stringify(mergedCloudTransport)
                    );
                    if (cloudTransportTs > localTransTs) {
                      localLocks.transport = cloudTransportTs;
                      localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(localLocks));
                    }
                  } catch {}
                }
              }
            } catch {}

            const lockedCollectionsToPush: Record<string, any> = {};
            const cloudRestoredCollections: Record<string, any> = {};

            // If Firestore cloud holds newer customized Admin section settings than a freshly restarted server, restore server from Firestore cloud
            try {
              if (
                layoutOrderMetaRef.current.isCustomized &&
                Number(localLocks.layoutOrder || 0) > Number(serverLocks.layoutOrder || 0)
              ) {
                if (isAdminSession || hasLocalLayoutEditsRef.current) {
                  lockedCollectionsToPush.layoutOrder = {
                    ...layoutOrderRef.current,
                    ...layoutOrderMetaRef.current,
                  };
                } else if (!serverLocks.layoutOrder) {
                  cloudRestoredCollections.layoutOrder = {
                    ...layoutOrderRef.current,
                    ...layoutOrderMetaRef.current,
                  };
                }
              }
              if (
                sectionArchitectureRef.current.isCustomized &&
                Number(localLocks.sectionArchitecture || 0) > Number(serverLocks.sectionArchitecture || 0)
              ) {
                if (isAdminSession || hasLocalSectionArchEditRef.current) {
                  lockedCollectionsToPush.sectionArchitecture = sectionArchitectureRef.current;
                } else if (!serverLocks.sectionArchitecture) {
                  cloudRestoredCollections.sectionArchitecture = sectionArchitectureRef.current;
                }
              }
            } catch {}

            if (isAdminSession) {
              if (
                hasLocalLayoutEditsRef.current ||
                (layoutOrderMetaRef.current.isCustomized && (isNewer('layoutOrder') || !serverLocks.layoutOrder))
              ) {
                lockedCollectionsToPush.layoutOrder = {
                  ...layoutOrderRef.current,
                  ...layoutOrderMetaRef.current,
                };
              }
              if (
                hasLocalAboutSansthaEditRef.current ||
                (aboutSansthaRef.current.isCustomized && (isNewer('aboutSanstha') || !serverLocks.aboutSanstha))
              ) {
                lockedCollectionsToPush.aboutSanstha = aboutSansthaRef.current;
              }
              if (
                hasLocalMembershipRulesEditRef.current ||
                (membershipRulesRef.current.isCustomized &&
                  (isNewer('membershipRules') || !serverLocks.membershipRules))
              ) {
                lockedCollectionsToPush.membershipRules = membershipRulesRef.current;
              }
              if (
                hasLocalSectionArchEditRef.current ||
                (sectionArchitectureRef.current.isCustomized &&
                  (isNewer('sectionArchitecture') || !serverLocks.sectionArchitecture))
              ) {
                lockedCollectionsToPush.sectionArchitecture = sectionArchitectureRef.current;
              }
              if (
                footerSocialConfigRef.current.isCustomized &&
                (isNewer('footerSocial') || !serverLocks.footerSocial)
              ) {
                lockedCollectionsToPush.footerSocialConfig = footerSocialConfigRef.current;
              }
              if (
                adBannersConfigRef.current.isCustomized &&
                (isNewer('adBanners') || !serverLocks.adBanners)
              ) {
                lockedCollectionsToPush.adBanners = adBannersConfigRef.current;
              }
              if (
                userModerationConfigRef.current.isCustomized &&
                (isNewer('userModeration') || !serverLocks.userModeration)
              ) {
                lockedCollectionsToPush.userModeration = userModerationConfigRef.current;
              }
              if (isNewer('directoryCategories')) {
                lockedCollectionsToPush.directoryCategories = directoryCategoriesRef.current;
              }
              if (isNewer('avashyaktaCategories')) {
                lockedCollectionsToPush.avashyaktaCategories = avashyaktaCategoriesRef.current;
              }
              if (isNewer('transportFormConfig')) {
                try {
                  const rawTf = JSON.parse(
                    localStorage.getItem('bn_transport_form_config_v1') || 'null'
                  );
                  if (rawTf && typeof rawTf === 'object') {
                    lockedCollectionsToPush.transportFormConfig = rawTf;
                  }
                } catch {}
              }
              if (isNewer('rentals')) {
                try {
                  const rCats = JSON.parse(
                    localStorage.getItem('barnagar_permanent_rental_categories_v1') || '[]'
                  );
                  const rItems = JSON.parse(
                    localStorage.getItem('barnagar_permanent_rental_items_v1') || '[]'
                  );
                  if (Array.isArray(rCats) && rCats.length > 0) {
                    lockedCollectionsToPush.rentalCategories = rCats;
                  }
                  if (Array.isArray(rItems)) {
                    lockedCollectionsToPush.rentalItems = rItems;
                  }
                } catch {}
              }
              const hasCustomTransport = transportItemsRef.current.some(
                (t) => String(t.id).startsWith('tr-') && !activeDeletedSet.has(String(t.id))
              );
              if (
                isNewer('transport') ||
                ((Number(localLocks.transport || 0) > 0 || hasCustomTransport) && !serverLocks.transport) ||
                (cloudTransportCustomized && cloudTransportTs > Number(serverLocks.transport || 0))
              ) {
                lockedCollectionsToPush.transport = transportItemsRef.current;
              }
            }

            if (Object.keys(lockedCollectionsToPush).length > 0) {
              fetch('/api/admin/sync-locked-state', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  collections: lockedCollectionsToPush,
                  lockTimestamps: localLocks,
                  isAdminHeal: true,
                }),
              }).catch(() => {});
            } else if (Object.keys(cloudRestoredCollections).length > 0) {
              fetch('/api/admin/sync-locked-state', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  collections: cloudRestoredCollections,
                  lockTimestamps: localLocks,
                  source: 'firestore_cloud',
                }),
              }).catch(() => {});
            }
          } catch {}

          // Background permanent backup sync only if local items exist
          try {
            const localUsers = JSON.parse(localStorage.getItem('bn_registered_users') || '[]');
            if (Array.isArray(localUsers) && localUsers.length > 0) {
              const syncRes = await fetch('/api/users/sync-permanent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ users: localUsers }),
              });
              if (syncRes.ok) {
                const syncData = await syncRes.json();
                if (Array.isArray(syncData.users) && syncData.users.length > 0) {
                  localStorage.setItem('bn_registered_users', JSON.stringify(syncData.users));
                }
              }
            }
          } catch {}

          try {
            const idbPosts = await loadPermanentSocialPostsFromIDB();
            const localPosts = JSON.parse(
              localStorage.getItem('bn_permanent_social_posts_v2') || '[]'
            );
            const combinedClientPosts = mergeSocialPostsClientList(
              [
                socialPostsRef.current,
                idbPosts,
                Array.isArray(localPosts) ? localPosts : [],
              ],
              activeDeletedSet
            );
            if (combinedClientPosts.length > 0) {
              const syncPostRes = await fetch('/api/social/posts/sync-permanent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ posts: combinedClientPosts }),
              });
              if (syncPostRes.ok) {
                const syncPostData = await syncPostRes.json();
                if (Array.isArray(syncPostData.posts)) {
                  if (Array.isArray(syncPostData.deletedIds)) {
                    for (const dId of syncPostData.deletedIds) {
                      if (dId) activeDeletedSet.add(String(dId));
                    }
                  }
                  const finalPosts = mergeSocialPostsClientList(
                    [syncPostData.posts, combinedClientPosts],
                    activeDeletedSet
                  );
                  socialPostsRef.current = finalPosts;
                  setSocialPosts(finalPosts);
                  savePermanentSocialPostsClient(finalPosts);
                }
              }
            } else {
              // Brand-new user with empty local cache: explicitly fetch ALL old social posts from server
              const serverPostsRes = await fetch('/api/social/posts', { cache: 'no-store' });
              if (serverPostsRes.ok) {
                const serverPostsData = await serverPostsRes.json();
                if (Array.isArray(serverPostsData.posts) && serverPostsData.posts.length > 0) {
                  if (Array.isArray(serverPostsData.deletedIds)) {
                    for (const dId of serverPostsData.deletedIds) {
                      if (dId) activeDeletedSet.add(String(dId));
                    }
                  }
                  const finalPosts = mergeSocialPostsClientList(
                    [serverPostsData.posts, socialPostsRef.current],
                    activeDeletedSet
                  );
                  socialPostsRef.current = finalPosts;
                  setSocialPosts(finalPosts);
                  savePermanentSocialPostsClient(finalPosts);
                }
              }
            }
          } catch {}
        }, 4500);
      } catch (err) {
        console.warn('Initial local hydration fallback', err);
      }
    }

    hydrateLocalAndScheduleBackgroundSync();
    return () => {
      cancelled = true;
      if (backgroundSyncTimer) window.clearTimeout(backgroundSyncTimer);
    };
  }, []);

  const lastLiveSyncVersionRef = React.useRef<number>(0);
  const lastBuildReleaseIdRef = React.useRef<string>('');
  const isSyncingLiveSnapshotRef = React.useRef<boolean>(false);

  const syncLiveSnapshotFromServer = async (forceFull = false) => {
    if (isSyncingLiveSnapshotRef.current) return;
    isSyncingLiveSnapshotRef.current = true;
    try {
      const sinceQ = !forceFull && lastLiveSyncVersionRef.current > 0
        ? `&sinceVersion=${lastLiveSyncVersionRef.current}`
        : '';
      const res = await fetch(`/api/live-sync/snapshot?_t=${Date.now()}${sinceQ}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.success) return;

      // Instant New Publish / Build Detection: if server buildReleaseId changed while app/website is open, purge SW caches & reload
      if (typeof data.buildReleaseId === 'string' && data.buildReleaseId) {
        if (
          lastBuildReleaseIdRef.current &&
          lastBuildReleaseIdRef.current !== data.buildReleaseId
        ) {
          lastBuildReleaseIdRef.current = data.buildReleaseId;
          try {
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            }
            if ('serviceWorker' in navigator) {
              const regs = await navigator.serviceWorker.getRegistrations();
              await Promise.all(regs.map((r) => r.update()));
            }
          } catch {}
          window.location.reload();
          return;
        }
        lastBuildReleaseIdRef.current = data.buildReleaseId;
      }

      if (data.unchanged === true) {
        return;
      }

      if (typeof data.version === 'number') {
        lastLiveSyncVersionRef.current = data.version;
      }

      const currentDeleted = deletedPostIdsRef.current;
      const activeDeletedSet = new Set<string>(currentDeleted);
      if (Array.isArray(data.deletedIds)) {
        for (const id of data.deletedIds) {
          if (id) activeDeletedSet.add(String(id));
        }
        const mergedDeletedArr = Array.from(activeDeletedSet);
        if (mergedDeletedArr.length !== currentDeleted.length) {
          deletedPostIdsRef.current = mergedDeletedArr;
          setDeletedPostIds(mergedDeletedArr);
          try {
            localStorage.setItem('bn_deleted_post_ids', JSON.stringify(mergedDeletedArr));
          } catch {}
        }
      }

      const localLocksSnapshot = getLocalAdminLocks();
      const serverLockMeta: Record<string, number> =
        data.lockMeta && typeof data.lockMeta === 'object' ? data.lockMeta : {};
      const healPayload: Record<string, any> = {};
      const isCurrentAdminSession = Boolean(
        isSuperAdminRef.current || canAccessAdminConsoleRef.current
      );

      // 1. Sync Layout Order & Disabled Sections (Admin-locked: only Admin can heal/override; never revert active Admin reorder)
      if (data.layoutOrder && typeof data.layoutOrder === 'object') {
        const lo = data.layoutOrder;
        const serverIsCust = Boolean(lo.isCustomized);
        const localIsCust = Boolean(layoutOrderMetaRef.current.isCustomized);
        const serverTime = lo.updatedAt ? new Date(lo.updatedAt).getTime() : 0;
        const localTime = layoutOrderMetaRef.current.updatedAt
          ? new Date(layoutOrderMetaRef.current.updatedAt).getTime()
          : 0;
        const localLockTs = Number(localLocksSnapshot.layoutOrder || 0);
        const serverLockTs = Number(serverLockMeta.layoutOrder || 0);
        const isLocalLayoutEditFresh =
          layoutSaveInFlightCountRef.current > 0 ||
          Date.now() - lastLocalLayoutEditAtRef.current < 8000;

        const localIsAuthoritative =
          (isCurrentAdminSession || hasLocalLayoutEditsRef.current) &&
          (isLocalLayoutEditFresh ||
            (localIsCust && !serverIsCust) ||
            (localIsCust && localTime > serverTime) ||
            (hasLocalLayoutEditsRef.current && localLockTs >= serverLockTs));

        if (isLocalLayoutEditFresh) {
          // Wait for Admin's active layout save to settle before syncing from server snapshot
        } else if (localIsAuthoritative) {
          healPayload.layoutOrder = {
            ...layoutOrderRef.current,
            ...layoutOrderMetaRef.current,
          };
        } else if (serverIsCust || !localIsCust) {
          const normHome = normalizeLayoutArray(lo.homeSectionOrder, DEFAULT_HOME_SECTION_ORDER);
          const normServices = normalizeLayoutArray(
            lo.serviceCardsOrder,
            DEFAULT_SERVICE_CARDS_ORDER
          );
          const normHeader = normalizeLayoutArray(lo.headerNavOrder, DEFAULT_HEADER_NAV_ORDER);
          const normDisabled = Array.isArray(lo.disabledSections) ? lo.disabledSections : [];
          const normSearchCfg: HomeSearchBarConfig =
            lo.searchBarConfig && typeof lo.searchBarConfig === 'object'
              ? { ...DEFAULT_HOME_SEARCH_BAR_CONFIG, ...lo.searchBarConfig }
              : layoutOrderRef.current.searchBarConfig || { ...DEFAULT_HOME_SEARCH_BAR_CONFIG };
          const normRightMenuCfg: RightMenuDrawerConfig =
            lo.rightMenuConfig && typeof lo.rightMenuConfig === 'object'
              ? sanitizeRightMenuConfig(lo.rightMenuConfig)
              : layoutOrderRef.current.rightMenuConfig || sanitizeRightMenuConfig(DEFAULT_RIGHT_MENU_CONFIG);

          const nextLayout = {
            homeSectionOrder: normHome,
            serviceCardsOrder: normServices,
            headerNavOrder: normHeader,
            disabledSections: normDisabled,
            searchBarConfig: normSearchCfg,
            rightMenuConfig: normRightMenuCfg,
          };
          const nextUpdatedAt = lo.updatedAt || new Date().toISOString();
          if (JSON.stringify(nextLayout) !== JSON.stringify(layoutOrderRef.current)) {
            layoutOrderRef.current = nextLayout;
            layoutOrderMetaRef.current = {
              isCustomized: serverIsCust,
              updatedAt: nextUpdatedAt,
            };
            setHomeSectionOrder(normHome);
            setServiceCardsOrder(normServices);
            setHeaderNavOrder(normHeader);
            setDisabledSections(normDisabled);
            setHomeSearchBarConfig(normSearchCfg);
            setRightMenuConfig(normRightMenuCfg);
            try {
              localStorage.setItem(
                'bn_layout_order',
                JSON.stringify({
                  ...nextLayout,
                  isCustomized: serverIsCust,
                  updatedAt: nextUpdatedAt,
                })
              );
            } catch {}
          }
        }
      }

      // 2. Sync Section & Sub-Section Architecture (Admin-locked: exact Admin configuration persists permanently across app & website)
      if (data.sectionArchitecture && typeof data.sectionArchitecture === 'object') {
        const localArch = sectionArchitectureRef.current;
        const serverArch = data.sectionArchitecture as SectionArchitectureConfig;
        const localArchCust = Boolean(localArch.isCustomized);
        const serverArchCust = Boolean(serverArch.isCustomized);
        const localArchTime = localArch.updatedAt ? new Date(localArch.updatedAt).getTime() : 0;
        const serverArchTime = serverArch.updatedAt ? new Date(serverArch.updatedAt).getTime() : 0;
        const localArchLock = Number(localLocksSnapshot.sectionArchitecture || 0);
        const serverArchLock = Number(serverLockMeta.sectionArchitecture || 0);
        const isLocalArchEditFresh =
          sectionArchSaveInFlightCountRef.current > 0 ||
          Date.now() - lastLocalSectionArchEditAtRef.current < 8000;
        const preferLocalArch =
          (isCurrentAdminSession || hasLocalSectionArchEditRef.current) &&
          (isLocalArchEditFresh ||
            (localArchCust && !serverArchCust) ||
            (localArchCust && localArchTime > serverArchTime) ||
            (hasLocalSectionArchEditRef.current && localArchLock >= serverArchLock));

        if (isLocalArchEditFresh) {
          // Wait for Admin's active section architecture save to settle
        } else if (preferLocalArch && localArchCust) {
          healPayload.sectionArchitecture = localArch;
        } else if (serverArchCust || !localArchCust) {
          // Adopt Admin's authoritative server section architecture directly (respecting deleted IDs) so hides, renames, order & deletions stay exact
          const nextArch: SectionArchitectureConfig = {
            ...DEFAULT_SECTION_ARCHITECTURE,
            ...serverArch,
            sectionOverrides: serverArch.sectionOverrides || {},
            subSectionTitles: serverArch.subSectionTitles || {},
            subSectionOrder: serverArch.subSectionOrder || {},
            hiddenSubSections: Array.isArray(serverArch.hiddenSubSections)
              ? serverArch.hiddenSubSections
              : [],
            hiddenHeaderNavIds: Array.isArray(serverArch.hiddenHeaderNavIds)
              ? serverArch.hiddenHeaderNavIds
              : [],
            customMainSections: (serverArch.customMainSections || []).filter(
              (m) => m && m.id && !activeDeletedSet.has(String(m.id))
            ),
            customSubSections: (serverArch.customSubSections || [])
              .filter((s) => s && s.id && !activeDeletedSet.has(String(s.id)))
              .map((s) => ({
                ...s,
                items: (s.items || []).filter(
                  (it) => it && it.id && !activeDeletedSet.has(String(it.id))
                ),
              })),
            isCustomized: serverArchCust,
            updatedAt: serverArch.updatedAt || localArch.updatedAt || new Date().toISOString(),
          };
          if (JSON.stringify(nextArch) !== JSON.stringify(localArch)) {
            sectionArchitectureRef.current = nextArch;
            setSectionArchitecture(nextArch);
            try {
              localStorage.setItem(
                'bn_permanent_section_architecture',
                JSON.stringify(nextArch)
              );
            } catch {}
            window.dispatchEvent(
              new CustomEvent('bn-section-architecture-updated', { detail: nextArch })
            );
          }
        }
      }

      // 3. Sync Transport Form Config (Respect customized local updates & lock timestamps)
      if (
        data.transportFormConfig &&
        typeof data.transportFormConfig === 'object' &&
        Object.keys(data.transportFormConfig).length > 0
      ) {
        let localTf: any = null;
        try {
          localTf = JSON.parse(localStorage.getItem('bn_transport_form_config_v1') || 'null');
        } catch {}
        const serverTf = data.transportFormConfig;
        const localTfCust = Boolean(localTf?.isCustomized);
        const serverTfCust = Boolean(serverTf?.isCustomized);
        const localTfTime = localTf?.updatedAt ? new Date(localTf.updatedAt).getTime() : 0;
        const serverTfTime = serverTf?.updatedAt ? new Date(serverTf.updatedAt).getTime() : 0;
        const localTfLock = Number(localLocksSnapshot.transportFormConfig || 0);
        const serverTfLock = Number(serverLockMeta.transportFormConfig || 0);

        if (
          (localTfCust && !serverTfCust) ||
          (localTfCust && localTfTime > serverTfTime) ||
          (localTfLock > 0 && localTfLock > serverTfLock)
        ) {
          if (localTf) healPayload.transportFormConfig = localTf;
        } else {
          try {
            localStorage.setItem(
              'bn_transport_form_config_v1',
              JSON.stringify(serverTf)
            );
          } catch {}
          window.dispatchEvent(
            new CustomEvent('bn-transport-form-config-updated', {
              detail: serverTf,
            })
          );
        }
      }

      // 4. Sync About Sanstha, Membership Rules & Footer Social Config
      if (data.aboutSanstha && typeof data.aboutSanstha === 'object') {
        const localAb = aboutSansthaRef.current;
        const serverAb = data.aboutSanstha;
        const localAbCust = Boolean(localAb.isCustomized);
        const serverAbCust = Boolean(serverAb.isCustomized);
        const localAbTime = localAb.updatedAt ? new Date(localAb.updatedAt).getTime() : 0;
        const serverAbTime = serverAb.updatedAt ? new Date(serverAb.updatedAt).getTime() : 0;
        const localAbLock = Number(localLocksSnapshot.aboutSanstha || 0);
        const serverAbLock = Number(serverLockMeta.aboutSanstha || 0);
        const preferLocalAb =
          (localAbCust && !serverAbCust) ||
          (localAbCust && localAbTime > serverAbTime) ||
          (localAbLock > 0 && localAbLock > serverAbLock);

        if (preferLocalAb) {
          healPayload.aboutSanstha = localAb;
        } else if (serverAbCust || !localAbCust) {
          const nextAbout: AboutSansthaData = {
            ...DEFAULT_ABOUT_SANSTHA_DATA,
            ...localAb,
            ...serverAb,
          };
          if (JSON.stringify(nextAbout) !== JSON.stringify(localAb)) {
            aboutSansthaRef.current = nextAbout;
            setAboutSansthaData(nextAbout);
            try {
              localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(nextAbout));
            } catch {}
          }
        }
      }
      if (data.membershipRules && typeof data.membershipRules === 'object') {
        const localMr = membershipRulesRef.current;
        const serverMr = data.membershipRules;
        const localMrCust = Boolean(localMr.isCustomized);
        const serverMrCust = Boolean(serverMr.isCustomized);
        const localMrTime = localMr.updatedAt ? new Date(localMr.updatedAt).getTime() : 0;
        const serverMrTime = serverMr.updatedAt ? new Date(serverMr.updatedAt).getTime() : 0;
        const localMrLock = Number(localLocksSnapshot.membershipRules || 0);
        const serverMrLock = Number(serverLockMeta.membershipRules || 0);
        const preferLocalMr =
          (localMrCust && !serverMrCust) ||
          (localMrCust && localMrTime > serverMrTime) ||
          (localMrLock > 0 && localMrLock > serverMrLock);

        if (preferLocalMr) {
          healPayload.membershipRules = localMr;
        } else if (serverMrCust || !localMrCust) {
          const nextRules = {
            ...localMr,
            ...serverMr,
          };
          if (JSON.stringify(nextRules) !== JSON.stringify(localMr)) {
            membershipRulesRef.current = nextRules;
            setMembershipRules(nextRules);
            try {
              localStorage.setItem('bn_membership_rules', JSON.stringify(nextRules));
            } catch {}
          }
        }
      }
      if (data.footerSocialConfig && typeof data.footerSocialConfig === 'object') {
        const localFs = footerSocialConfigRef.current;
        const serverFs = data.footerSocialConfig;
        const localFsVer = Number((localFs as any)?.schemaVersion || 0);
        const serverFsVer = Number(serverFs?.schemaVersion || 0);
        if (serverFsVer >= FOOTER_SOCIAL_SCHEMA_VERSION) {
          const localFsCust =
            localFsVer >= FOOTER_SOCIAL_SCHEMA_VERSION && Boolean((localFs as any).isCustomized);
          const serverFsCust = Boolean(serverFs.isCustomized);
          const localFsTime = localFs.updatedAt ? new Date(localFs.updatedAt).getTime() : 0;
          const serverFsTime = serverFs.updatedAt ? new Date(serverFs.updatedAt).getTime() : 0;
          const localFsLock = Number(localLocksSnapshot.footerSocial || 0);
          const serverFsLock = Number(serverLockMeta.footerSocial || 0);
          const preferLocalFs =
            localFsVer >= FOOTER_SOCIAL_SCHEMA_VERSION &&
            ((localFsCust && !serverFsCust) ||
              (localFsCust && localFsTime > serverFsTime) ||
              (localFsLock > 0 && localFsLock > serverFsLock));

          if (preferLocalFs) {
            healPayload.footerSocialConfig = localFs;
          } else if (
            Array.isArray(serverFs.links) &&
            serverFs.links.length > 0 &&
            (serverFsCust || !localFsCust)
          ) {
            if (JSON.stringify(serverFs) !== JSON.stringify(localFs)) {
              footerSocialConfigRef.current = serverFs;
              setFooterSocialConfig(serverFs);
              try {
                localStorage.setItem('bn_footer_social_config', JSON.stringify(serverFs));
              } catch {}
            }
          }
        }
      }
      if (data.adBanners && typeof data.adBanners === 'object') {
        const localAds = adBannersConfigRef.current;
        const serverAds = data.adBanners as AdBannersConfig;
        const localAdsCust = Boolean(localAds.isCustomized);
        const serverAdsCust = Boolean(serverAds.isCustomized);
        const localAdsTime = localAds.updatedAt ? new Date(localAds.updatedAt).getTime() : 0;
        const serverAdsTime = serverAds.updatedAt ? new Date(serverAds.updatedAt).getTime() : 0;
        const localAdsLock = Number(localLocksSnapshot.adBanners || 0);
        const serverAdsLock = Number(serverLockMeta.adBanners || 0);
        const preferLocalAds =
          (localAdsCust && !serverAdsCust) ||
          (localAdsCust && localAdsTime > serverAdsTime) ||
          (localAdsLock > 0 && localAdsLock > serverAdsLock);

        if (preferLocalAds) {
          healPayload.adBanners = localAds;
        } else if (Array.isArray(serverAds.items) && (serverAdsCust || !localAdsCust)) {
          if (JSON.stringify(serverAds) !== JSON.stringify(localAds)) {
            adBannersConfigRef.current = serverAds;
            setAdBannersConfig(serverAds);
            try {
              localStorage.setItem('bn_permanent_ad_banners_v1', JSON.stringify(serverAds));
            } catch {}
          }
        }
      }
      if (data.userModeration && typeof data.userModeration === 'object') {
        const localUm = userModerationConfigRef.current;
        const serverUm = data.userModeration as UserModerationConfig;
        const localUmCust = Boolean(localUm.isCustomized);
        const serverUmCust = Boolean(serverUm.isCustomized);
        const localUmTime = localUm.updatedAt ? new Date(localUm.updatedAt).getTime() : 0;
        const serverUmTime = serverUm.updatedAt ? new Date(serverUm.updatedAt).getTime() : 0;
        const localUmLock = Number(localLocksSnapshot.userModeration || 0);
        const serverUmLock = Number(serverLockMeta.userModeration || 0);
        const preferLocalUm =
          (localUmCust && !serverUmCust) ||
          (localUmCust && localUmTime > serverUmTime) ||
          (localUmLock > 0 && localUmLock > serverUmLock);

        if (preferLocalUm) {
          healPayload.userModeration = localUm;
        } else if (serverUmCust || !localUmCust) {
          if (JSON.stringify(serverUm) !== JSON.stringify(localUm)) {
            applyNormalizedUserModerationClient(serverUm);
          }
        }
      }

      // 5. Sync All Section Collections (Server Authoritative with Lock Protection & zero-lag equality guards)
      const mergeIfChanged = <T extends { id: string; updatedAt?: string; createdAt?: string }>(
        prev: T[],
        incoming: T[],
        preferLocal = false
      ): T[] => {
        const merged = mergeItemsById(prev, incoming, activeDeletedSet, preferLocal);
        return areCollectionArraysEqual(prev, merged) ? prev : merged;
      };

      if (Array.isArray(data.sansthaMembers)) {
        setSansthaMembers((prev) => mergeIfChanged(prev, data.sansthaMembers));
      }
      if (Array.isArray(data.newspapers)) {
        setNewspapers((prev) => mergeIfChanged(prev, data.newspapers));
      }
      if (Array.isArray(data.transportItems)) {
        const localTransLock = Number(localLocksSnapshot.transport || 0);
        const serverTransLock = Number(serverLockMeta.transport || 0);
        const preferLocalTransport =
          isCurrentAdminSession && localTransLock > 0 && localTransLock > serverTransLock;
        if (preferLocalTransport) {
          healPayload.transport = transportItemsRef.current;
        }
        const mergedTransport = sanitizeTransportList(
          mergeItemsById(
            transportItemsRef.current,
            data.transportItems,
            activeDeletedSet,
            preferLocalTransport
          ),
          activeDeletedSet
        );
        if (!areCollectionArraysEqual(transportItemsRef.current, mergedTransport)) {
          transportItemsRef.current = mergedTransport;
          setTransportItems(mergedTransport);
        }
      }
      if (Array.isArray(data.rentalCategories) || Array.isArray(data.rentalItems)) {
        const localRentLock = Number(localLocksSnapshot.rentals || 0);
        const serverRentLock = Number(serverLockMeta.rentals || 0);
        if (localRentLock > 0 && localRentLock > serverRentLock) {
          try {
            const rCats = JSON.parse(
              localStorage.getItem('barnagar_permanent_rental_categories_v1') || '[]'
            );
            const rItems = JSON.parse(
              localStorage.getItem('barnagar_permanent_rental_items_v1') || '[]'
            );
            if (Array.isArray(rCats) && rCats.length > 0) healPayload.rentalCategories = rCats;
            if (Array.isArray(rItems)) healPayload.rentalItems = rItems;
          } catch {}
        } else {
          try {
            const cleanCats = Array.isArray(data.rentalCategories)
              ? data.rentalCategories.filter(
                  (c: any) => c && c.id && !activeDeletedSet.has(String(c.id))
                )
              : undefined;
            const cleanItems = Array.isArray(data.rentalItems)
              ? data.rentalItems.filter(
                  (it: any) => it && it.id && !activeDeletedSet.has(String(it.id))
                )
              : undefined;
            if (cleanCats && cleanCats.length > 0) {
              localStorage.setItem(
                'barnagar_permanent_rental_categories_v1',
                JSON.stringify(cleanCats)
              );
            }
            if (cleanItems) {
              localStorage.setItem(
                'barnagar_permanent_rental_items_v1',
                JSON.stringify(cleanItems)
              );
            }
            window.dispatchEvent(
              new CustomEvent('bn-rentals-live-updated', {
                detail: {
                  categories: cleanCats,
                  items: cleanItems,
                },
              })
            );
          } catch {}
        }
      }
      if (Array.isArray(data.temples)) {
        setTemples((prev) => mergeIfChanged(prev, data.temples));
      }
      if (Array.isArray(data.foodShops)) {
        setFoodShops((prev) => mergeIfChanged(prev, data.foodShops));
      }
      if (Array.isArray(data.gauravList)) {
        setGauravList((prev) => mergeIfChanged(prev, data.gauravList));
      }
      if (Array.isArray(data.businesses)) {
        const mergedDir = mergeDirectoryBusinessesClient(
          [data.businesses as BusinessListing[], businessesRef.current],
          activeDeletedSet
        );
        if (!areCollectionArraysEqual(businessesRef.current, mergedDir)) {
          businessesRef.current = mergedDir;
          setBusinesses(mergedDir);
          savePermanentDirectoryClient(mergedDir);
        }
      }
      if (Array.isArray(data.directoryCategories) && data.directoryCategories.length > 0) {
        const localDirCatLock = Number(localLocksSnapshot.directoryCategories || 0);
        const serverDirCatLock = Number(serverLockMeta.directoryCategories || 0);
        if (isCurrentAdminSession && localDirCatLock > 0 && localDirCatLock > serverDirCatLock) {
          healPayload.directoryCategories = directoryCategoriesRef.current;
        } else if (
          JSON.stringify(data.directoryCategories) !==
          JSON.stringify(directoryCategoriesRef.current)
        ) {
          directoryCategoriesRef.current = data.directoryCategories;
          setDirectoryCategories(data.directoryCategories);
          try {
            localStorage.setItem(
              'bn_permanent_directory_categories',
              JSON.stringify(data.directoryCategories)
            );
          } catch {}
        }
      }
      if (Array.isArray(data.avashyaktaWorkers)) {
        setAvashyaktaList((prev) => mergeIfChanged(prev, data.avashyaktaWorkers));
      }
      if (Array.isArray(data.avashyaktaCategories) && data.avashyaktaCategories.length > 0) {
        const localAvkCatLock = Number(localLocksSnapshot.avashyaktaCategories || 0);
        const serverAvkCatLock = Number(serverLockMeta.avashyaktaCategories || 0);
        if (isCurrentAdminSession && localAvkCatLock > 0 && localAvkCatLock > serverAvkCatLock) {
          healPayload.avashyaktaCategories = avashyaktaCategoriesRef.current;
        } else if (
          JSON.stringify(data.avashyaktaCategories) !==
          JSON.stringify(avashyaktaCategoriesRef.current)
        ) {
          avashyaktaCategoriesRef.current = data.avashyaktaCategories;
          setAvashyaktaCategories(data.avashyaktaCategories);
          try {
            localStorage.setItem(
              'bn_permanent_avashyakta_categories',
              JSON.stringify(data.avashyaktaCategories)
            );
          } catch {}
        }
      }

      if (isCurrentAdminSession && Object.keys(healPayload).length > 0) {
        fetch('/api/admin/sync-locked-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            collections: healPayload,
            lockTimestamps: localLocksSnapshot,
            isAdminHeal: true,
          }),
        }).catch(() => {});
      }
      if (Array.isArray(data.news)) {
        setNews((prev) => mergeIfChanged(prev, data.news));
      }
      if (Array.isArray(data.mandiBhav)) {
        setMandiBhav((prev) =>
          areCollectionArraysEqual(prev as any[], data.mandiBhav) ? prev : data.mandiBhav
        );
      }
      if (typeof data.mandiNotice === 'string' && data.mandiNotice.trim()) {
        setMandiNotice((prev) => (prev === data.mandiNotice ? prev : data.mandiNotice));
      }
      if (typeof data.mandiLastSync === 'string' && data.mandiLastSync.trim()) {
        setMandiLastSync((prev) => (prev === data.mandiLastSync ? prev : data.mandiLastSync));
      }
      if (data.mandiHistoryByDate && typeof data.mandiHistoryByDate === 'object') {
        setMandiHistoryByDate((prev) => ({ ...prev, ...data.mandiHistoryByDate }));
      }
      if (Array.isArray(data.polls)) {
        setPolls((prev) => mergeIfChanged(prev, data.polls));
      }
      if (Array.isArray(data.opinions)) {
        setOpinions((prev) => mergeIfChanged(prev, data.opinions));
      }
      if (Array.isArray(data.bloodDonors)) {
        setBloodDonors((prev) => mergeIfChanged(prev, data.bloodDonors));
      }
      if (Array.isArray(data.bloodRequests)) {
        setBloodRequests((prev) => mergeIfChanged(prev, data.bloodRequests));
      }
      if (Array.isArray(data.campaigns)) {
        setCampaigns((prev) => mergeIfChanged(prev, data.campaigns));
      }
      if (Array.isArray(data.transactions) && data.transactions.length > 0) {
        setTransactions((prev) =>
          areCollectionArraysEqual(prev as any[], data.transactions) ? prev : data.transactions
        );
      }
      if (Array.isArray(data.contacts)) {
        setContacts((prev) => mergeIfChanged(prev, data.contacts));
      }
      if (Array.isArray(data.hospitals)) {
        setHospitals((prev) => mergeIfChanged(prev, data.hospitals));
      }
      if (Array.isArray(data.devDarshan)) {
        setDevDarshanItems((prev) => mergeIfChanged(prev, data.devDarshan));
      }
      if (Array.isArray(data.complaints)) {
        setComplaints((prev) =>
          mergeIfChanged(
            prev,
            (data.complaints as CivicComplaint[]).filter(
              (c) => !activeDeletedSet.has(c.id) && !activeDeletedSet.has(c.ticketNumber)
            )
          )
        );
      }
      if (Array.isArray(data.assistanceRequests)) {
        setAssistanceRequests((prev) => mergeIfChanged(prev, data.assistanceRequests));
      }
      if (Array.isArray(data.jobs)) {
        setJobs((prev) => mergeIfChanged(prev, data.jobs));
      }
      if (Array.isArray(data.volunteers)) {
        setVolunteers((prev) => mergeIfChanged(prev, data.volunteers));
      }
      if (Array.isArray(data.lostFoundItems)) {
        setLostFoundItems((prev) => mergeIfChanged(prev, data.lostFoundItems));
      }
      if (Array.isArray(data.posts)) {
        const mergedPosts = mergeSocialPostsClientList(
          [data.posts as SocialPost[], socialPostsRef.current],
          activeDeletedSet
        );
        if (!areCollectionArraysEqual(socialPostsRef.current, mergedPosts)) {
          socialPostsRef.current = mergedPosts;
          setSocialPosts(mergedPosts);
          savePermanentSocialPostsClient(mergedPosts);
        }
      }
    } catch {
      // Ignore transient network errors
    } finally {
      isSyncingLiveSnapshotRef.current = false;
    }
  };

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let sseDebounceTimer: number | undefined;
    let lastFocusSyncAt = Date.now();

    // Defer initial network sync slightly so First Paint renders with 0ms wait
    const initialTimer = window.setTimeout(() => {
      startTransition(() => {
        syncLiveSnapshotFromServer();
        fetchNotificationsAndStories(currentUser);
      });

      // Real-time Server-Sent Events (SSE) subscription so Super Admin edits reflect immediately across all open browsers & apps
      try {
        if (typeof window !== 'undefined' && 'EventSource' in window) {
          eventSource = new EventSource('/api/live-sync/stream');
          eventSource.onmessage = (event) => {
            try {
              const payload = JSON.parse(event.data || '{}');
              // Skip redundant startup double-fetch from initial SSE handshake
              if (payload?.sectionKey === 'init') return;
              if (
                payload &&
                typeof payload.version === 'number' &&
                payload.version !== lastLiveSyncVersionRef.current
              ) {
                if (sseDebounceTimer) window.clearTimeout(sseDebounceTimer);
                sseDebounceTimer = window.setTimeout(() => {
                  startTransition(() => {
                    syncLiveSnapshotFromServer();
                    fetchNotificationsAndStories(currentUser);
                    fetchFriendshipState(currentUser);
                  });
                }, 250);
              }
            } catch {}
          };
        }
      } catch {}
    }, 80);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastFocusSyncAt < 30000) return;
        lastFocusSyncAt = now;
        startTransition(() => {
          syncLiveSnapshotFromServer();
          fetchNotificationsAndStories(currentUser);
        });
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    let adaptivePollTimer: number | null = null;
    let pollCancelled = false;
    const scheduleBackgroundSync = () => {
      if (pollCancelled) return;
      adaptivePollTimer = window.setTimeout(() => {
        if (pollCancelled) return;
        if (!shouldDeferBackgroundWork()) {
          scheduleWhenSmooth(() => {
            if (!pollCancelled && document.visibilityState === 'visible') {
              startTransition(() => {
                syncLiveSnapshotFromServer();
              });
            }
          });
        }
        scheduleBackgroundSync();
      }, getAdaptiveIntervalMs(90000));
    };
    scheduleBackgroundSync();

    return () => {
      pollCancelled = true;
      window.clearTimeout(initialTimer);
      if (sseDebounceTimer) window.clearTimeout(sseDebounceTimer);
      if (adaptivePollTimer !== null) window.clearTimeout(adaptivePollTimer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (eventSource) {
        try {
          eventSource.close();
        } catch {}
      }
    };
  }, [currentUser?.mobile, currentUser?.username, currentUser?.role, isSuperAdmin]);

  // Auth Handlers
  const normalizeMobile10Client = (val?: string | null): string => {
    const digits = String(val || '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  const normalizeUsernameCleanClient = (val?: string | null): string => {
    return String(val || '').trim().replace(/^@+/, '').toLowerCase();
  };

  const isCurrentUserCreator = (entry: {
    authorUserId?: string | null;
    userId?: string | null;
    addedByUserId?: string | null;
    authorMobile?: string | null;
    userMobile?: string | null;
    addedByMobile?: string | null;
    contactNumber?: string | null;
    mobile?: string | null;
    authorUsername?: string | null;
    addedByUsername?: string | null;
  }): boolean => {
    if (!currentUser) return false;
    const ownerIds = [entry.authorUserId, entry.userId, entry.addedByUserId].filter(Boolean);
    if (currentUser.id && ownerIds.some((id) => String(id).trim() === currentUser.id)) {
      return true;
    }
    const cleanU = normalizeUsernameCleanClient(currentUser.username);
    if (cleanU) {
      const ownerUnames = [entry.authorUsername, entry.addedByUsername].filter(Boolean);
      if (ownerUnames.some((u) => normalizeUsernameCleanClient(u) === cleanU)) {
        return true;
      }
    }
    const cleanUMob = normalizeMobile10Client(currentUser.mobile);
    if (cleanUMob.length === 10) {
      const ownerMobs = [
        entry.authorMobile,
        entry.userMobile,
        entry.addedByMobile,
        entry.contactNumber,
        entry.mobile,
      ].filter(Boolean);
      if (ownerMobs.some((m) => normalizeMobile10Client(m) === cleanUMob)) {
        return true;
      }
    }
    return false;
  };

  const propagateProfileNameInClientState = (params: {
    userId?: string | null;
    mobile?: string | null;
    oldMobile?: string | null;
    newMobile?: string | null;
    username?: string | null;
    oldUsername?: string | null;
    newUsername?: string | null;
    newPassword?: string | null;
    oldName?: string | null;
    newName: string;
    newWard?: string | null;
    newAvatarUrl?: string | null;
  }) => {
    const cleanName = String(params.newName || '').trim();
    if (!cleanName) return;

    const cleanId = String(params.userId || '').trim();
    const cleanNewM = normalizeMobile10Client(params.newMobile || params.mobile);
    const cleanOldM = normalizeMobile10Client(params.oldMobile);
    const cleanM = cleanNewM;
    const cleanU = normalizeUsernameCleanClient(params.username);
    const cleanOldU = normalizeUsernameCleanClient(params.oldUsername);
    const cleanNewU = normalizeUsernameCleanClient(params.newUsername || params.username);
    const cleanOld = String(params.oldName || '').trim().toLowerCase();
    const cleanWard = params.newWard ? String(params.newWard).trim() : '';
    const cleanPassword =
      params.newPassword && typeof params.newPassword === 'string' && params.newPassword.trim()
        ? params.newPassword.trim()
        : '';
    const cleanAvatar =
      params.newAvatarUrl && typeof params.newAvatarUrl === 'string' && params.newAvatarUrl.trim()
        ? params.newAvatarUrl.trim()
        : '';
    const hasMobileChange = Boolean(cleanNewM.length === 10 && cleanOldM.length === 10 && cleanNewM !== cleanOldM);

    const matchesIdentity = (candidate: {
      id?: string | null;
      mobile?: string | null;
      username?: string | null;
      name?: string | null;
    }): boolean => {
      if (cleanId && candidate.id && String(candidate.id).trim() === cleanId) return true;
      const candMob = candidate.mobile ? normalizeMobile10Client(candidate.mobile) : '';
      if (candMob.length === 10 && ((cleanM.length === 10 && candMob === cleanM) || (cleanOldM.length === 10 && candMob === cleanOldM))) {
        return true;
      }
      if (
        cleanU &&
        candidate.username &&
        normalizeUsernameCleanClient(candidate.username) === cleanU
      ) {
        return true;
      }
      if (
        cleanOldU &&
        candidate.username &&
        normalizeUsernameCleanClient(candidate.username) === cleanOldU
      ) {
        return true;
      }
      if (
        cleanOld &&
        candidate.name &&
        String(candidate.name).trim().toLowerCase() === cleanOld
      ) {
        return true;
      }
      return false;
    };

    // Update bn_registered_users in localStorage
    try {
      const rawUsers = localStorage.getItem('bn_registered_users');
      if (rawUsers) {
        const parsedUsers = JSON.parse(rawUsers);
        if (Array.isArray(parsedUsers)) {
          const nextUsers = parsedUsers.map((u: any) => {
            if (!u) return u;
            if (
              matchesIdentity({
                id: u.id,
                mobile: u.mobile,
                username: u.username,
                name: u.fullName,
              })
            ) {
              return {
                ...u,
                fullName: cleanName,
                ...(cleanNewM.length === 10 ? { mobile: cleanNewM } : {}),
                ...(cleanNewU ? { username: cleanNewU } : {}),
                ...(cleanPassword ? { password: cleanPassword } : {}),
                ...(cleanWard ? { wardLocality: cleanWard } : {}),
                ...(cleanAvatar ? { avatarUrl: cleanAvatar } : {}),
              };
            }
            return u;
          });
          localStorage.setItem('bn_registered_users', JSON.stringify(nextUsers));
        }
      }
    } catch {}

    // 1. Social Posts & Post Comments
    let postsChanged = false;
    const nextPosts = socialPostsRef.current.map((p) => {
      if (!p) return p;
      let updatedPost = p;
      if (
        matchesIdentity({
          id: p.authorUserId,
          mobile: p.authorMobile,
          username: p.authorUsername,
          name: p.authorName,
        })
      ) {
        if (
          p.authorName !== cleanName ||
          (cleanNewM.length === 10 && normalizeMobile10Client(p.authorMobile) !== cleanNewM) ||
          (cleanNewU && p.authorUsername !== cleanNewU) ||
          (cleanWard && p.wardLocality !== cleanWard) ||
          (cleanAvatar && p.authorAvatar !== cleanAvatar)
        ) {
          updatedPost = {
            ...updatedPost,
            authorName: cleanName,
            ...(cleanNewM.length === 10 ? { authorMobile: cleanNewM } : {}),
            ...(cleanNewU ? { authorUsername: cleanNewU } : {}),
            ...(cleanWard ? { wardLocality: cleanWard } : {}),
            ...(cleanAvatar ? { authorAvatar: cleanAvatar } : {}),
          };
          postsChanged = true;
        }
      }
      if (Array.isArray(p.comments) && p.comments.length > 0) {
        let cmChanged = false;
        const nextComments = p.comments.map((cm) => {
          if (!cm) return cm;
          if (
            matchesIdentity({
              id: cm.authorUserId,
              mobile: cm.authorMobile,
              username: cm.authorUsername,
              name: cm.authorName,
            }) &&
            (cm.authorName !== cleanName ||
              (cleanNewU && cm.authorUsername !== cleanNewU) ||
              (cleanNewM.length === 10 && normalizeMobile10Client(cm.authorMobile) !== cleanNewM))
          ) {
            cmChanged = true;
            return {
              ...cm,
              authorName: cleanName,
              ...(cleanNewM.length === 10 ? { authorMobile: cleanNewM } : {}),
              ...(cleanNewU ? { authorUsername: cleanNewU } : {}),
            };
          }
          return cm;
        });
        if (cmChanged) {
          updatedPost = { ...updatedPost, comments: nextComments };
          postsChanged = true;
        }
      }
      return updatedPost;
    });
    if (postsChanged) {
      socialPostsRef.current = nextPosts;
      setSocialPosts(nextPosts);
      savePermanentSocialPostsClient(nextPosts);
    }

    // 2. Social Stories
    setStories((prev) =>
      prev.map((st) => {
        if (!st) return st;
        if (
          matchesIdentity({
            id: st.authorUserId,
            mobile: st.authorMobile,
            username: st.authorUsername,
            name: st.authorName,
          })
        ) {
          return {
            ...st,
            authorName: cleanName,
            ...(cleanNewM.length === 10 ? { authorMobile: cleanNewM } : {}),
            ...(cleanNewU ? { authorUsername: cleanNewU } : {}),
            ...(cleanWard ? { wardLocality: cleanWard } : {}),
          };
        }
        return st;
      })
    );

    // 3. Civic Complaints & Complaint Comments / Updates
    setComplaints((prev) =>
      prev.map((c) => {
        if (!c) return c;
        let nextC = c;
        if (
          matchesIdentity({
            id: c.userId,
            mobile: c.userMobile,
            name: c.userName,
          }) &&
          (c.userName !== cleanName ||
            (hasMobileChange && normalizeMobile10Client(c.userMobile) === cleanOldM))
        ) {
          nextC = {
            ...nextC,
            userName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(c.userMobile) === cleanOldM
              ? { userMobile: cleanNewM }
              : {}),
          };
        }
        if (Array.isArray(c.comments) && c.comments.length > 0) {
          const nextCm = c.comments.map((cm) => {
            if (!cm) return cm;
            if (
              matchesIdentity({
                id: cm.authorUserId,
                mobile: cm.authorMobile,
                username: cm.authorUsername,
                name: cm.authorName,
              }) &&
              cm.authorName !== cleanName
            ) {
              return { ...cm, authorName: cleanName };
            }
            return cm;
          });
          nextC = { ...nextC, comments: nextCm };
        }
        if (Array.isArray(c.updates) && c.updates.length > 0 && cleanOld) {
          const nextUpd = c.updates.map((upd) => {
            if (
              upd &&
              upd.authorName &&
              String(upd.authorName).trim().toLowerCase() === cleanOld &&
              upd.authorName !== cleanName
            ) {
              return { ...upd, authorName: cleanName };
            }
            return upd;
          });
          nextC = { ...nextC, updates: nextUpd };
        }
        return nextC;
      })
    );

    // 4. Business Directory (Reviews / Feedbacks, Owner Name, Products addedBy)
    let dirChanged = false;
    const nextBusinesses = businessesRef.current.map((biz) => {
      if (!biz) return biz;
      let nextBiz = biz;
      if (Array.isArray(biz.reviews) && biz.reviews.length > 0) {
        let revChanged = false;
        const nextRevs = biz.reviews.map((rev) => {
          if (!rev) return rev;
          if (
            matchesIdentity({
              id: rev.userId,
              mobile: rev.userMobile,
              username: rev.username,
              name: rev.userName,
            }) &&
            rev.userName !== cleanName
          ) {
            revChanged = true;
            return { ...rev, userName: cleanName };
          }
          return rev;
        });
        if (revChanged) {
          nextBiz = { ...nextBiz, reviews: nextRevs };
          dirChanged = true;
        }
      }
      if (
        matchesIdentity({
          id: biz.ownerUserId,
          mobile: biz.ownerMobile,
          username: biz.ownerUsername,
          name: biz.ownerName,
        }) &&
        biz.ownerName !== cleanName
      ) {
        nextBiz = { ...nextBiz, ownerName: cleanName };
        dirChanged = true;
      }
      if (Array.isArray(biz.products) && biz.products.length > 0 && cleanOld) {
        let prodChanged = false;
        const nextProds = biz.products.map((prod) => {
          if (
            prod &&
            prod.addedBy &&
            String(prod.addedBy).trim().toLowerCase() === cleanOld &&
            prod.addedBy !== cleanName
          ) {
            prodChanged = true;
            return { ...prod, addedBy: cleanName };
          }
          return prod;
        });
        if (prodChanged) {
          nextBiz = { ...nextBiz, products: nextProds };
          dirChanged = true;
        }
      }
      return nextBiz;
    });
    if (dirChanged) {
      businessesRef.current = nextBusinesses;
      setBusinesses(nextBusinesses);
      savePermanentDirectoryClient(nextBusinesses);
    }

    // 5. Avashyakta Worker Profiles & Their Reviews / Feedbacks
    setAvashyaktaList((prev) =>
      prev.map((w) => {
        if (!w) return w;
        let nextW = w;
        if (Array.isArray(w.reviews) && w.reviews.length > 0) {
          const nextRevs = w.reviews.map((rev) => {
            if (!rev) return rev;
            if (
              matchesIdentity({
                id: rev.userId,
                mobile: rev.userMobile,
                username: rev.username,
                name: rev.userName,
              }) &&
              rev.userName !== cleanName
            ) {
              return { ...rev, userName: cleanName };
            }
            return rev;
          });
          nextW = { ...nextW, reviews: nextRevs };
        }
        if (
          cleanOld &&
          String(w.name || '').trim().toLowerCase() === cleanOld &&
          (!cleanM || normalizeMobile10Client(w.mobile) === cleanM) &&
          w.name !== cleanName
        ) {
          nextW = { ...nextW, name: cleanName };
        }
        return nextW;
      })
    );

    // 6. Citizen Opinions (जनता की राय व सुझाव मंच)
    setOpinions((prev) =>
      prev.map((op) => {
        if (!op) return op;
        if (
          matchesIdentity({
            id: op.authorUserId,
            mobile: op.mobile,
            username: op.authorUsername,
            name: op.authorName,
          }) &&
          (op.authorName !== cleanName ||
            (hasMobileChange && normalizeMobile10Client(op.mobile) === cleanOldM))
        ) {
          return {
            ...op,
            authorName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(op.mobile) === cleanOldM
              ? { mobile: cleanNewM }
              : {}),
          };
        }
        return op;
      })
    );

    // 7. Blood Donors & Blood Requests
    setBloodDonors((prev) =>
      prev.map((d) => {
        if (!d) return d;
        if (
          matchesIdentity({
            id: d.userId,
            mobile: d.mobile,
            name: d.fullName,
          }) &&
          (d.fullName !== cleanName ||
            (hasMobileChange && normalizeMobile10Client(d.mobile) === cleanOldM))
        ) {
          return {
            ...d,
            fullName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(d.mobile) === cleanOldM
              ? { mobile: cleanNewM }
              : {}),
          };
        }
        return d;
      })
    );

    setBloodRequests((prev) =>
      prev.map((br) => {
        if (!br) return br;
        if (
          matchesIdentity({
            mobile: br.contactNumber,
            name: br.requesterName,
          }) &&
          (br.requesterName !== cleanName ||
            (hasMobileChange && normalizeMobile10Client(br.contactNumber) === cleanOldM))
        ) {
          return {
            ...br,
            requesterName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(br.contactNumber) === cleanOldM
              ? { contactNumber: cleanNewM }
              : {}),
          };
        }
        return br;
      })
    );

    // 8. Donation Transactions
    setTransactions((prev) =>
      prev.map((tx) => {
        if (!tx || tx.isAnonymous) return tx;
        if (
          matchesIdentity({
            mobile: tx.donorMobile,
            name: tx.donorName,
          }) &&
          (tx.donorName !== cleanName ||
            (hasMobileChange && normalizeMobile10Client(tx.donorMobile) === cleanOldM))
        ) {
          return {
            ...tx,
            donorName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(tx.donorMobile) === cleanOldM
              ? { donorMobile: cleanNewM }
              : {}),
          };
        }
        return tx;
      })
    );

    // 9. Sanstha Memberships
    setSansthaMembers((prev) =>
      prev.map((m) => {
        if (!m) return m;
        if (
          matchesIdentity({
            id: m.userId,
            mobile: m.mobile,
            username: m.username,
            name: m.fullName,
          })
        ) {
          return {
            ...m,
            fullName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(m.mobile) === cleanOldM
              ? { mobile: cleanNewM }
              : {}),
            ...(cleanOld &&
            m.ownerName &&
            String(m.ownerName).trim().toLowerCase() === cleanOld
              ? { ownerName: cleanName }
              : {}),
          };
        }
        return m;
      })
    );

    // 10. Lost & Found, Notifications
    setLostFoundItems((prev) =>
      prev.map((lf) => {
        if (!lf) return lf;
        if (
          matchesIdentity({
            id: lf.authorUserId,
            mobile: lf.authorMobile || lf.contactNumber,
            username: lf.authorUsername,
            name: lf.contactName,
          }) &&
          (lf.contactName !== cleanName ||
            (hasMobileChange &&
              (normalizeMobile10Client(lf.contactNumber) === cleanOldM ||
                normalizeMobile10Client(lf.authorMobile) === cleanOldM)))
        ) {
          return {
            ...lf,
            contactName: cleanName,
            ...(hasMobileChange && normalizeMobile10Client(lf.contactNumber) === cleanOldM
              ? { contactNumber: cleanNewM }
              : {}),
            ...(hasMobileChange && normalizeMobile10Client(lf.authorMobile) === cleanOldM
              ? { authorMobile: cleanNewM }
              : {}),
          };
        }
        return lf;
      })
    );

    if (cleanOld) {
      setNotifications((prev) =>
        prev.map((n) => {
          if (!n) return n;
          let nextN = n;
          if (
            n.actorName &&
            String(n.actorName).trim().toLowerCase() === cleanOld &&
            n.actorName !== cleanName
          ) {
            nextN = { ...nextN, actorName: cleanName };
          }
          if (
            n.targetName &&
            String(n.targetName).trim().toLowerCase() === cleanOld &&
            n.targetName !== cleanName
          ) {
            nextN = { ...nextN, targetName: cleanName };
          }
          return nextN;
        })
      );
    }
  };

  const handleAuthSuccess = (rawUser: User) => {
    const user: User = isSuperAdminEmailClient(rawUser.email)
      ? { ...rawUser, role: 'SUPER_ADMIN' }
      : rawUser;
    setCurrentUser(user);
    setIsAdminMode(false);
    try {
      localStorage.setItem('bn_current_user', JSON.stringify(user));
    } catch {}

    // Automatically ensure signed-up user appears in bloodDonors list locally without blocking UI
    // Skip if user previously removed their blood donor info
    const cleanM = String(user.mobile || '').replace(/\D/g, '').slice(-10);
    if (cleanM.length === 10 && user.role !== 'SUPER_ADMIN' && !isIdDeleted(`bd-user-${cleanM}`)) {
      setBloodDonors((prev) => {
        const exists = prev.some(
          (d) => String(d.mobile || '').replace(/\D/g, '').slice(-10) === cleanM
        );
        if (exists) return prev;
        const autoDonor: BloodDonor = {
          id: `bd-user-${cleanM}`,
          userId: user.id,
          fullName: user.fullName,
          bloodGroup: user.bloodGroup || 'O+',
          wardLocality: user.wardLocality || 'बड़नगर',
          mobile: cleanM,
          isAvailable: true,
          consentPublicContact: true,
          donationCount: 1,
          createdAt: new Date().toISOString(),
        };
        return [autoDonor, ...prev];
      });
    }

    startTransition(() => {
      propagateProfileNameInClientState({
        userId: user.id,
        mobile: user.mobile,
        username: user.username,
        newName: user.fullName,
        newWard: user.wardLocality,
        newAvatarUrl: user.avatarUrl,
      });
      // Always refresh live snapshot & all old social posts right after login/signup so new users see every old post immediately
      syncLiveSnapshotFromServer(true);
      fetch('/api/social/posts', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && Array.isArray(d.posts) && d.posts.length > 0) {
            const delSet = new Set(deletedPostIdsRef.current);
            if (Array.isArray(d.deletedIds)) {
              d.deletedIds.forEach((id: any) => id && delSet.add(String(id)));
            }
            const merged = mergeSocialPostsClientList([d.posts, socialPostsRef.current], delSet);
            socialPostsRef.current = merged;
            setSocialPosts(merged);
            savePermanentSocialPostsClient(merged);
          }
        })
        .catch(() => {});
      fetchNotificationsAndStories(user, false);
    });
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAdminMode(false);
    try {
      localStorage.removeItem('bn_current_user');
    } catch {}
    setCurrentTab('home');
  };

  const handleChangeAppLanguage = async (nextLang: AppLanguageCode) => {
    if (!isValidAppLanguageCode(nextLang)) return;
    clearTranslationError();
    setAppLanguage(nextLang);
    saveStoredAppLanguage(nextLang);
    if (currentUser) {
      const nextUser: User = { ...currentUser, preferredLanguage: nextLang };
      setCurrentUser(nextUser);
      try {
        localStorage.setItem('bn_current_user', JSON.stringify(nextUser));
      } catch {}
      try {
        await handleUpdateProfile({ preferredLanguage: nextLang });
      } catch (err) {
        console.warn('[AppLanguage] Failed to sync preferredLanguage to server profile:', err);
      }
    }
  };

  const handleUpdateProfile = async (updated: Partial<User> & { password?: string }) => {
    if (!currentUser) return;
    const previousFullName = currentUser.fullName;
    const previousUsername = currentUser.username;
    const previousMobile = currentUser.mobile;
    const res = await fetch(`/api/users/profile/${currentUser.mobile}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      throw new Error(data.message || 'प्रोफाइल अपडेट करने में त्रुटि हुई।');
    }
    if (data.success && data.user) {
      const mergedUser: User = {
        ...data.user,
        ...(updated.password ? { password: updated.password } : {}),
        ...(isSuperAdminEmailClient(data.user.email) ? { role: 'SUPER_ADMIN' as const } : {}),
      };
      setCurrentUser(mergedUser);
      localStorage.setItem('bn_current_user', JSON.stringify(mergedUser));
      if (mergedUser.gender === 'FEMALE') {
        const cleanM10 = String(mergedUser.mobile || '').replace(/\D/g, '').slice(-10);
        const prevM10 = String(previousMobile || '').replace(/\D/g, '').slice(-10);
        setBloodDonors((prev) =>
          prev.filter((d) => {
            const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
            if (d.userId && mergedUser.id && d.userId === mergedUser.id) return false;
            if (cleanM10.length === 10 && dm === cleanM10) return false;
            if (prevM10.length === 10 && dm === prevM10) return false;
            return true;
          })
        );
      } else if (mergedUser.bloodGroup) {
        const cleanM10 = String(mergedUser.mobile || '').replace(/\D/g, '').slice(-10);
        setBloodDonors((prev) =>
          prev.map((d) => {
            const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
            if (
              (d.userId && mergedUser.id && d.userId === mergedUser.id) ||
              (cleanM10.length === 10 && dm === cleanM10)
            ) {
              return { ...d, bloodGroup: mergedUser.bloodGroup! };
            }
            return d;
          })
        );
      }
      propagateProfileNameInClientState({
        userId: mergedUser.id,
        mobile: mergedUser.mobile,
        oldMobile: data.oldMobile || previousMobile,
        newMobile: mergedUser.mobile,
        username: mergedUser.username,
        oldUsername: data.oldUsername || previousUsername,
        newUsername: mergedUser.username,
        newPassword: updated.password,
        oldName: data.oldName || previousFullName,
        newName: mergedUser.fullName,
        newWard: mergedUser.wardLocality,
        newAvatarUrl: mergedUser.avatarUrl,
      });
      return;
    }

    const updatedUser: User = {
      ...currentUser,
      ...updated,
      ...(updated.gender === 'FEMALE' ? { bloodGroup: undefined } : {}),
      ...(isSuperAdminEmailClient(updated.email || currentUser.email) ? { role: 'SUPER_ADMIN' as const } : {}),
    };
    setCurrentUser(updatedUser);
    localStorage.setItem('bn_current_user', JSON.stringify(updatedUser));
    if (updatedUser.gender === 'FEMALE') {
      const cleanM10 = String(updatedUser.mobile || '').replace(/\D/g, '').slice(-10);
      const prevM10 = String(previousMobile || '').replace(/\D/g, '').slice(-10);
      setBloodDonors((prev) =>
        prev.filter((d) => {
          const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
          if (d.userId && updatedUser.id && d.userId === updatedUser.id) return false;
          if (cleanM10.length === 10 && dm === cleanM10) return false;
          if (prevM10.length === 10 && dm === prevM10) return false;
          return true;
        })
      );
    } else if (updatedUser.bloodGroup) {
      const cleanM10 = String(updatedUser.mobile || '').replace(/\D/g, '').slice(-10);
      setBloodDonors((prev) =>
        prev.map((d) => {
          const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
          if (
            (d.userId && updatedUser.id && d.userId === updatedUser.id) ||
            (cleanM10.length === 10 && dm === cleanM10)
          ) {
            return { ...d, bloodGroup: updatedUser.bloodGroup! };
          }
          return d;
        })
      );
    }
    propagateProfileNameInClientState({
      userId: updatedUser.id,
      mobile: updatedUser.mobile,
      oldMobile: previousMobile,
      newMobile: updatedUser.mobile,
      username: updatedUser.username,
      oldUsername: previousUsername,
      newUsername: updatedUser.username,
      newPassword: updated.password,
      oldName: previousFullName,
      newName: updatedUser.fullName,
      newWard: updatedUser.wardLocality,
      newAvatarUrl: updatedUser.avatarUrl,
    });
  };

  const handleOpenAuth = (mode: 'SIGNIN' | 'SIGNUP' = 'SIGNUP') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  // Handlers for Civic Complaints
  const handleSubmitComplaint = async (data: any): Promise<string> => {
    const finalUserName = currentUser ? currentUser.fullName : data.userName;
    const finalUserMobile = currentUser ? currentUser.mobile : data.userMobile;
    const attachedPhotos: string[] = Array.isArray(data.mediaUrls) ? data.mediaUrls : [];

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          userId: currentUser?.id,
          userName: finalUserName,
          userMobile: finalUserMobile,
          mediaUrls: attachedPhotos,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setComplaints((prev) => [json.complaint, ...prev]);
        fetchNotificationsAndStories();
        return json.ticket_number;
      }
    } catch {
      // Offline fallback
    }

    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const ticketNumber = `BNG-2026-${randomDigits}`;
    const newC: CivicComplaint = {
      id: `c-${Date.now()}`,
      ticketNumber,
      userId: currentUser ? currentUser.id : 'u-offline',
      userName: finalUserName,
      userMobile: finalUserMobile,
      category: data.category,
      title: data.title,
      description: data.description,
      wardLocality: data.ward_locality,
      mediaUrls: attachedPhotos,
      status: 'SUBMITTED',
      isOfficialForwarded: false,
      updates: [
        {
          id: `cu-${Date.now()}`,
          complaintId: `c-${Date.now()}`,
          status: 'SUBMITTED',
          note: 'शिकायत दर्ज हुई।',
          authorName: 'सिस्टम',
          isInternalOnly: false,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setComplaints((prev) => [newC, ...prev]);
    return ticketNumber;
  };

  const handleUpdateComplaintStatus = async (
    complaintId: string,
    status: GrievanceStatus,
    note: string,
    departmentRef?: string,
    mediaUrls?: string[]
  ) => {
    const compPerms = getSectionPerms('complaints');
    if (!isSuperAdmin && !compPerms.canVerifyOrStatus && !compPerms.canEdit) return;
    try {
      await fetch(`/api/complaints/${complaintId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          note,
          officialDepartmentRef: departmentRef,
          mediaUrls,
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
    } catch {
      // Handled locally
    }

    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === complaintId) {
          const updated: CivicComplaint = {
            ...c,
            status,
            updatedAt: new Date().toISOString(),
            isOfficialForwarded: departmentRef ? true : c.isOfficialForwarded,
            officialDepartmentRef: departmentRef || c.officialDepartmentRef,
            updates: [
              ...c.updates,
              {
                id: `cu-${Date.now()}`,
                complaintId: c.id,
                status,
                note,
                authorName: currentUser?.fullName || 'सुपर एडमिन',
                isInternalOnly: false,
                mediaUrls: mediaUrls && mediaUrls.length > 0 ? mediaUrls : undefined,
                createdAt: new Date().toISOString(),
              },
            ],
          };
          return updated;
        }
        return c;
      })
    );

    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        adminId: currentUser?.id || 'adm-01',
        adminName: currentUser?.fullName || 'सुपर एडमिन',
        role: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
        action: 'COMPLAINT_STATUS_UPDATE',
        targetEntity: 'civic_complaints',
        targetId: complaintId,
        details: `स्थिति बदलकर ${status} की गई। नोट: ${note}`,
        ipAddress: '103.21.144.12',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    fetchNotificationsAndStories();
  };

  const handleDeleteComplaint = async (complaintId: string) => {
    const target = complaints.find((c) => c.id === complaintId || c.ticketNumber === complaintId);
    const compPerms = getSectionPerms('complaints');
    const isOwner = Boolean(
      target && isCurrentUserCreator({ userId: target.userId, userMobile: target.userMobile })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !compPerms.canDelete && !isOwner) return;
    markLocalAdminLock('complaints');
    markIdsPermanentlyDeleted(complaintId, target?.id, target?.ticketNumber);
    setComplaints((prev) => {
      const next = prev.filter((c) => c.id !== complaintId && c.ticketNumber !== complaintId);
      try {
        localStorage.setItem('bn_permanent_complaints', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/complaints/${complaintId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'CITIZEN',
          adminUsername: currentUser?.username || 'citizen',
          adminMobile: currentUser?.mobile || '',
          actorUserId: currentUser?.id || '',
          actorMobile: currentUser?.mobile || '',
          actorUsername: currentUser?.username || '',
        }),
      });
    } catch {}
  };

  const handleUpdateComplaint = async (
    complaintId: string,
    data: Partial<CivicComplaint>
  ) => {
    markLocalAdminLock('complaints');
    setComplaints((prev) => {
      const next = prev.map((c) =>
        c.id === complaintId || c.ticketNumber === complaintId
          ? { ...c, ...data, updatedAt: new Date().toISOString() }
          : c
      );
      try {
        localStorage.setItem('bn_permanent_complaints', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/complaints/${complaintId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {}
  };

  const handleDeleteComplaintUpdate = async (complaintId: string, updateId: string) => {
    const compPerms = getSectionPerms('complaints');
    if (!isSuperAdmin && !compPerms.canDelete) return;
    markIdsPermanentlyDeleted(updateId);
    setComplaints((prev) => {
      const next = prev.map((c) =>
        c.id === complaintId || c.ticketNumber === complaintId
          ? {
              ...c,
              updates: (c.updates || []).filter((u) => u.id !== updateId),
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      try {
        localStorage.setItem('bn_permanent_complaints', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/complaints/${complaintId}/updates/${updateId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
    } catch {}
  };

  const handleLikeComplaint = async (complaintId: string) => {
    const userMobile = currentUser ? currentUser.mobile : 'guest';
    const userName = currentUser ? currentUser.fullName : 'बड़नगर नागरिक';
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === complaintId) {
          const liked = c.likedBy?.includes(userMobile);
          return {
            ...c,
            likes: liked ? Math.max(0, (c.likes || 0) - 1) : (c.likes || 0) + 1,
            likedBy: liked
              ? c.likedBy?.filter((m) => m !== userMobile)
              : [...(c.likedBy || []), userMobile],
          };
        }
        return c;
      })
    );
    try {
      await fetch(`/api/complaints/${complaintId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMobile, userName }),
      });
      fetchNotificationsAndStories();
    } catch {}
  };

  const handleCommentComplaint = async (complaintId: string, content: string) => {
    const authorName = currentUser ? currentUser.fullName : 'बड़नगर नागरिक';
    const authorUsername = currentUser?.username;
    const authorMobile = currentUser?.mobile;
    const authorUserId = currentUser?.id;
    try {
      const res = await fetch(`/api/complaints/${complaintId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          authorUsername,
          authorMobile,
          authorUserId,
          content,
        }),
      });
      const data = await res.json();
      if (data.success && data.comment) {
        setComplaints((prev) =>
          prev.map((c) =>
            c.id === complaintId
              ? { ...c, comments: [...(c.comments || []), data.comment] }
              : c
          )
        );
      }
      fetchNotificationsAndStories();
    } catch {}
  };

  // Handlers for Blood
  const handleRegisterDonor = async (data: any) => {
    const isAdminEditing = Boolean(
      isSuperAdmin || canAccessAdminConsole || getSectionPerms('blood').canAdd
    );
    if (currentUser?.gender === 'FEMALE' && !isAdminEditing) {
      throw new Error(
        'महिला सदस्यों की निजता व सुरक्षा हेतु उनकी रक्त की जानकारी रक्तदाता सूची में नहीं जोड़ी जाती है।'
      );
    }

    const finalData = {
      ...data,
      fullName: currentUser && !isAdminEditing ? currentUser.fullName : data.fullName,
      mobile: currentUser && !isAdminEditing ? currentUser.mobile : data.mobile,
      gender: currentUser && !isAdminEditing ? currentUser.gender : data.gender,
      userId: currentUser && !isAdminEditing ? currentUser.id : data.userId,
    };

    const res = await fetch('/api/blood/donors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalData),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'रक्तदाता पंजीकरण में त्रुटि हुई।');
    }
    if (Array.isArray(json.donors)) {
      setBloodDonors(json.donors);
    } else if (json.donor) {
      setBloodDonors([json.donor, ...bloodDonors.filter((d) => d.id !== json.donor.id)]);
    }
    fetchNotificationsAndStories();
  };

  const handleSubmitBloodRequest = async (data: any) => {
    try {
      const res = await fetch('/api/blood/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.request) {
        setBloodRequests([json.request, ...bloodRequests]);
        fetchNotificationsAndStories();
        return;
      }
    } catch {
      // Local fallback
    }

    const newReq: BloodRequest = {
      id: `br-${Date.now()}`,
      ...data,
      hospitalLocality: data.hospitalLocality || 'बड़नगर',
      status: 'OPEN',
      isVerified: true,
      createdAt: new Date().toISOString(),
    };
    setBloodRequests([newReq, ...bloodRequests]);
  };

  const handleUpdateDonor = async (id: string, data: Partial<BloodDonor>) => {
    markLocalAdminLock('bloodDonors');
    const syncCurrentUserIfOwnDonor = (updatedDonor: Partial<BloodDonor>) => {
      if (!currentUser) return;
      const cleanUserM = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
      const targetDonor = bloodDonors.find((d) => d.id === id);
      const cleanDonorM = String(updatedDonor.mobile || targetDonor?.mobile || '')
        .replace(/\D/g, '')
        .slice(-10);
      if (cleanUserM.length === 10 && cleanUserM === cleanDonorM) {
        const nextUser: User = {
          ...currentUser,
          ...(updatedDonor.fullName ? { fullName: updatedDonor.fullName } : {}),
          ...(updatedDonor.bloodGroup ? { bloodGroup: updatedDonor.bloodGroup } : {}),
        };
        setCurrentUser(nextUser);
        try {
          localStorage.setItem('bn_current_user', JSON.stringify(nextUser));
        } catch {}
      }
    };

    try {
      const res = await fetch(`/api/blood/donors/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.donor) {
        setBloodDonors((prev) => prev.map((d) => (d.id === id ? json.donor : d)));
        syncCurrentUserIfOwnDonor(json.donor);
        return;
      }
    } catch {}
    setBloodDonors((prev) => prev.map((d) => (d.id === id ? { ...d, ...data } : d)));
    syncCurrentUserIfOwnDonor(data);
  };

  const handleDeleteDonor = async (id: string) => {
    const target = bloodDonors.find((d) => d.id === id);
    const bloodPerms = getSectionPerms('blood');
    const isOwner = Boolean(
      target && isCurrentUserCreator({ userId: target.userId, mobile: target.mobile })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !bloodPerms.canDelete && !isOwner) return;
    const cleanTargetMob = normalizeMobile10Client(target?.mobile);
    markLocalAdminLock('bloodDonors');
    if (cleanTargetMob.length === 10) {
      markIdsPermanentlyDeleted(id, `bd-user-${cleanTargetMob}`);
    } else {
      markIdsPermanentlyDeleted(id);
    }
    setBloodDonors((prev) => prev.filter((d) => d.id !== id));
    try {
      const qs = cleanTargetMob.length === 10 ? `?mobile=${encodeURIComponent(cleanTargetMob)}` : '';
      await fetch(`/api/blood/donors/${encodeURIComponent(id)}${qs}`, { method: 'DELETE' });
    } catch {}
  };

  const handleUpdateBloodRequest = async (id: string, data: Partial<BloodRequest>) => {
    const target = bloodRequests.find((r) => r.id === id);
    const bloodPerms = getSectionPerms('blood');
    const isOwner = Boolean(
      target && isCurrentUserCreator({ contactNumber: target.contactNumber })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !bloodPerms.canEdit && !isOwner) return;
    markLocalAdminLock('bloodRequests');
    try {
      const res = await fetch(`/api/blood/requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.request) {
        setBloodRequests((prev) => prev.map((r) => (r.id === id ? json.request : r)));
        return;
      }
    } catch {}
    setBloodRequests((prev) => prev.map((r) => (r.id === id ? { ...r, ...data } : r)));
  };

  const handleDeleteBloodRequest = async (id: string) => {
    const target = bloodRequests.find((r) => r.id === id);
    const bloodPerms = getSectionPerms('blood');
    const isOwner = Boolean(
      target && isCurrentUserCreator({ contactNumber: target.contactNumber })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !bloodPerms.canDelete && !isOwner) return;
    markLocalAdminLock('bloodRequests');
    markIdsPermanentlyDeleted(id);
    setBloodRequests((prev) => prev.filter((r) => r.id !== id));
    try {
      await fetch(`/api/blood/requests/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Handlers for Sahyog & Direct UPI/QR Donation
  const handleContribute = async (params: {
    campaignId: string;
    campaignTitle?: string;
    amount: number;
    donorName: string;
    donorMobile: string;
    isAnonymous: boolean;
    utrNumber?: string;
    paymentMethod?: 'UPI_APP' | 'QR_CODE';
  }) => {
    const finalDonorName = params.isAnonymous
      ? 'गुमनाम दानदाता'
      : params.donorName?.trim() || (currentUser ? currentUser.fullName : 'सहयोगी नागरिक');
    const finalDonorMobile =
      params.donorMobile?.trim() || (currentUser ? currentUser.mobile : '98260XXXXX');

    let receiptNum = `RCP-BNG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const res = await fetch('/api/sahyog/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...params,
          donorName: finalDonorName,
          donorMobile: finalDonorMobile,
        }),
      });
      const json = await res.json();
      if (json.receiptNumber) receiptNum = json.receiptNumber;
    } catch {}

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === params.campaignId
          ? {
              ...c,
              collectedAmount: c.collectedAmount + params.amount,
              donorCount: c.donorCount + 1,
            }
          : c
      )
    );

    const newTx: DonationTransaction = {
      id: `tx-${Date.now()}`,
      receiptNumber: receiptNum,
      campaignId: params.campaignId,
      campaignTitle:
        params.campaignTitle ||
        campaigns.find((c) => c.id === params.campaignId)?.title ||
        'हम बड़नगर वाले - प्रत्यक्ष जनसहयोग कोष',
      donorName: finalDonorName,
      donorMobile: finalDonorMobile,
      amount: params.amount,
      isAnonymous: params.isAnonymous,
      status: 'SUCCESS',
      paymentGateway: params.paymentMethod === 'QR_CODE' ? 'UPI_QR_SCAN' : 'UPI_APP_DIRECT',
      gatewayPaymentId: params.utrNumber ? params.utrNumber.trim() : '',
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => {
      const next = [newTx, ...prev.filter((t) => t.receiptNumber !== newTx.receiptNumber)];
      try {
        localStorage.setItem('bn_permanent_donations', JSON.stringify(next));
      } catch {}
      return next;
    });

    fetchNotificationsAndStories();
    return { receiptNumber: receiptNum };
  };

  const handleUpdateTransactionUtr = (receiptNumber: string, utrNumber: string) => {
    setTransactions((prev) => {
      const next = prev.map((tx) =>
        tx.receiptNumber === receiptNumber ? { ...tx, gatewayPaymentId: utrNumber.trim() } : tx
      );
      try {
        localStorage.setItem('bn_permanent_donations', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Quick Modal Contribution Handler
  const handleQuickModalContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributeModalCampaign) return;
    setQuickProcessing(true);
    try {
      await handleContribute({
        campaignId: contributeModalCampaign.id,
        amount: quickAmount,
        donorName: quickDonorName,
        donorMobile: quickDonorMobile,
        isAnonymous: quickIsAnon,
      });
      setContributeModalCampaign(null);
    } catch (err) {
      console.error('भुगतान प्रक्रिया में त्रुटि हुई।', err);
    } finally {
      setQuickProcessing(false);
    }
  };

  // Directory Categories & Business Add / Update / Delete Handlers
  const handleUpdateDirectoryCategories = async (payload: {
    categories: string[];
    renamed?: { oldName: string; newName: string };
    deletedCategory?: string;
  }) => {
    markLocalAdminLock('directoryCategories', 'directory');
    const cleanedCats = Array.from(
      new Set((payload.categories || []).map((c) => String(c || '').trim()).filter(Boolean))
    );
    directoryCategoriesRef.current = cleanedCats;
    setDirectoryCategories(cleanedCats);
    try {
      localStorage.setItem('bn_permanent_directory_categories', JSON.stringify(cleanedCats));
    } catch {}
    saveAdminSettingToFirestore(
      'directoryCategories',
      cleanedCats,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );

    if (payload.renamed && payload.renamed.oldName && payload.renamed.newName) {
      const { oldName, newName } = payload.renamed;
      setBusinesses((prev) =>
        prev.map((b) => (b.category === oldName ? { ...b, category: newName } : b))
      );
    }

    if (payload.deletedCategory) {
      const delCat = payload.deletedCategory.trim();
      const fallbackCat = cleanedCats.find((c) => c !== delCat) || 'अन्य व्यापार / प्रतिष्ठान';
      setBusinesses((prev) =>
        prev.map((b) => (b.category === delCat ? { ...b, category: fallbackCat } : b))
      );
    }

    try {
      const res = await fetch('/api/directory-categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        if (Array.isArray(json.categories)) {
          setDirectoryCategories(json.categories);
        }
        if (Array.isArray(json.businesses) && json.businesses.length > 0) {
          const byId = new Map<string, BusinessListing>();
          for (const b of businessesRef.current) {
            if (b && b.id && !isIdDeleted(b.id)) byId.set(b.id, b);
          }
          for (const sb of json.businesses as BusinessListing[]) {
            if (sb && sb.id && !isIdDeleted(sb.id)) byId.set(sb.id, { ...byId.get(sb.id), ...sb });
          }
          const nextList = Array.from(byId.values());
          businessesRef.current = nextList;
          setBusinesses(nextList);
          savePermanentDirectoryClient(nextList);
        }
      }
    } catch {}
  };

  const isUserPromotedForBusiness = (biz?: BusinessListing): boolean => {
    if (
      isSuperAdmin ||
      canAccessAdminConsole ||
      Boolean(currentUser?.promotion?.isPromoted) ||
      getSectionPerms('directory').enabled ||
      getSectionPerms('directory').canAdd ||
      getSectionPerms('directory').canEdit ||
      getSectionPerms('directory').canDelete
    ) {
      return true;
    }
    if (!currentUser || !biz) return false;
    const uMob = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    const bMob = String(biz.ownerMobile || '').replace(/\D/g, '').slice(-10);
    const allMobs = [
      ...(Array.isArray(biz.contactNumbers) ? biz.contactNumbers : []),
      ...(biz.contactNumber ? String(biz.contactNumber).split(/[,/;|]+/) : []),
    ]
      .map((n) => String(n || '').replace(/\D/g, '').slice(-10))
      .filter((n) => n.length === 10);
    const isOwner =
      Boolean(biz.ownerUserId && biz.ownerUserId === currentUser.id) ||
      Boolean(uMob.length === 10 && (uMob === bMob || allMobs.includes(uMob))) ||
      Boolean(
        currentUser.username &&
          biz.ownerUsername &&
          currentUser.username.trim().replace(/^@+/, '').toLowerCase() ===
            biz.ownerUsername.trim().replace(/^@+/, '').toLowerCase()
      );
    return Boolean(isOwner && biz.isOwnerPromoted);
  };

  const handleAddBusiness = async (bData: any) => {
    // Only Admin or Promoted User can add an establishment
    const isDirectoryAdminOrPromoted = isUserPromotedForBusiness();
    if (!isDirectoryAdminOrPromoted) {
      return;
    }

    markLocalAdminLock('directory', 'directoryCategories');
    if (bData?.category && !directoryCategories.includes(bData.category)) {
      setDirectoryCategories((prev) => Array.from(new Set([...prev, bData.category])));
    }

    const nowIso = new Date().toISOString();
    const targetId = bData?.id || `biz-${Date.now()}`;
    const optimisticBiz: BusinessListing = {
      id: targetId,
      ...bData,
      products: Array.isArray(bData?.products) ? bData.products : [],
      deletedProductIds: [],
      isVerified: true,
      isFeatured: false,
      isHidden: Boolean(bData?.isHidden),
      addedByAdmin: true,
      lockedByAdmin: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    // Immediately save to React state, localStorage, and IndexedDB so it can never be lost on quick reload
    const nextImmediate = [
      optimisticBiz,
      ...businessesRef.current.filter((b) => b.id !== targetId),
    ];
    businessesRef.current = nextImmediate;
    setBusinesses(nextImmediate);
    savePermanentDirectoryClient(nextImmediate);

    try {
      const res = await fetch('/api/directory?isAdmin=true&isPromoted=true', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-add': 'true',
          'x-promoted-add': 'true',
        },
        body: JSON.stringify({
          ...optimisticBiz,
          id: targetId,
          addedByAdmin: true,
        }),
      });
      const json = await res.json();
      if (json.success && json.business) {
        const updatedList = businessesRef.current.map((b) =>
          b.id === targetId ? mergeBusinessListingClient(b, json.business) : b
        );
        businessesRef.current = updatedList;
        setBusinesses(updatedList);
        savePermanentDirectoryClient(updatedList);
        if (Array.isArray(json.categories)) {
          setDirectoryCategories(json.categories);
        }
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
  };

  const handleUpdateBusiness = async (
    id: string,
    bData: Partial<BusinessListing> & { latestReview?: any }
  ) => {
    markLocalAdminLock('directory', 'directoryCategories');
    if (bData?.category && !directoryCategories.includes(bData.category)) {
      setDirectoryCategories((prev) => Array.from(new Set([...prev, bData.category!])));
    }

    if (Array.isArray(bData?.deletedProductIds) && bData.deletedProductIds.length > 0) {
      markIdsPermanentlyDeleted(...bData.deletedProductIds);
    }

    const nowIso = new Date().toISOString();
    const currentItem = businessesRef.current.find((b) => b.id === id);
    const prevOwnerName = currentItem?.ownerName;
    const mergedItem = currentItem
      ? mergeBusinessListingClient(currentItem, {
          ...bData,
          updatedAt: nowIso,
          lockedByAdmin: true,
        })
      : undefined;

    if (mergedItem) {
      const nextImmediate = businessesRef.current.map((b) => (b.id === id ? mergedItem : b));
      businessesRef.current = nextImmediate;
      setBusinesses(nextImmediate);
      savePermanentDirectoryClient(nextImmediate);
      if (
        prevOwnerName &&
        mergedItem.ownerName &&
        prevOwnerName.trim() !== mergedItem.ownerName.trim()
      ) {
        propagateProfileNameInClientState({
          userId: mergedItem.ownerUserId,
          mobile: mergedItem.ownerMobile,
          username: mergedItem.ownerUsername,
          oldName: prevOwnerName,
          newName: mergedItem.ownerName,
        });
      }
    }

    try {
      const res = await fetch(`/api/directory/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(mergedItem || bData),
          latestReview: bData.latestReview,
          actorName: currentUser?.fullName,
          updatedAt: nowIso,
        }),
      });
      const json = await res.json();
      if (json.success && json.business) {
        const updatedList = businessesRef.current.map((b) =>
          b.id === id ? mergeBusinessListingClient(b, json.business) : b
        );
        businessesRef.current = updatedList;
        setBusinesses(updatedList);
        savePermanentDirectoryClient(updatedList);
        if (Array.isArray(json.categories)) {
          setDirectoryCategories(json.categories);
        }
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
  };

  const handleDeleteBusiness = async (id: string) => {
    const targetBiz = businessesRef.current.find((b) => b.id === id);
    // Only Admin or Promoted User can delete an establishment
    if (!isUserPromotedForBusiness(targetBiz)) {
      return;
    }
    markLocalAdminLock('directory');
    markIdsPermanentlyDeleted(id);
    const nextList = businessesRef.current.filter((b) => b.id !== id);
    businessesRef.current = nextList;
    setBusinesses(nextList);
    savePermanentDirectoryClient(nextList);
    try {
      await fetch(`/api/directory/${id}?isAdmin=true&isPromoted=true`, {
        method: 'DELETE',
        headers: {
          'x-admin-delete': 'true',
          'x-promoted-delete': 'true',
        },
      });
    } catch {}
  };

  // Self-Listing Step 1: Any trader submits shop details -> saved as PENDING_PAYMENT (hidden) -> redirects to Business Membership Form
  const handleStartSelfListingBusiness = async (draftData: {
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
  }) => {
    if (!currentUser) {
      handleOpenAuth('SIGNIN');
      throw new Error('व्यापार जोड़ने के लिए पहले लॉगिन / साइन-अप करें।');
    }
    const res = await fetch('/api/directory/self-listing', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': String(currentUser.id || ''),
        'x-user-mobile': String(currentUser.mobile || ''),
        'x-user-username': String(currentUser.username || ''),
        'x-user-email': String(currentUser.email || ''),
      },
      body: JSON.stringify({
        ...draftData,
        ownerUserId: currentUser.id,
        ownerUsername: currentUser.username,
        submittedByUserId: currentUser.id,
        submittedByMobile: currentUser.mobile,
        submittedByUsername: currentUser.username,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.business) {
      throw new Error(json.message || 'व्यापार विवरण सहेजने में समस्या हुई।');
    }

    const createdBiz: BusinessListing = json.business;
    const nextList = [
      createdBiz,
      ...businessesRef.current.filter((b) => b.id !== createdBiz.id),
    ];
    businessesRef.current = nextList;
    setBusinesses(nextList);
    savePermanentDirectoryClient(nextList);

    const nextPending: PendingListingForSahyog = {
      module: 'directory',
      requiredMembershipType: 'BUSINESS',
      itemId: createdBiz.id,
      title: createdBiz.businessName,
      category: createdBiz.category,
      ownerName: createdBiz.ownerName,
      address: createdBiz.address,
      contactNumber: createdBiz.contactNumber,
      createdAt: createdBiz.createdAt,
    };
    setPendingBusinessDraft(createdBiz);
    setPendingSahyogListing(nextPending);
    try {
      localStorage.setItem('bn_pending_self_listing_biz_v1', JSON.stringify(createdBiz));
      localStorage.setItem('bn_pending_sahyog_listing_v2', JSON.stringify(nextPending));
    } catch {}

    // Navigate directly to Business Membership ("व्यवसायिक सहयोग") form
    setMembershipType('BUSINESS');
    setIsAdminMode(false);
    setCurrentTab('membership');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildLoggedInUserHeaders = (): Record<string, string> => ({
    'Content-Type': 'application/json',
    'x-user-id': String(currentUser?.id || ''),
    'x-user-mobile': String(currentUser?.mobile || ''),
    'x-user-username': String(currentUser?.username || ''),
    'x-user-email': String(currentUser?.email || ''),
  });

  // Self-Listing Step 1 (Hospitals & Clinics) -> Redirects to Business Sahyog ("व्यवसायिक सहयोग")
  const handleStartSelfListingHospital = async (
    draftData: Omit<HospitalListing, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!currentUser) {
      handleOpenAuth('SIGNIN');
      throw new Error('अस्पताल/क्लिनिक जोड़ने के लिए पहले लॉगिन / साइन-अप करें।');
    }
    const res = await fetch('/api/hospitals/self-listing', {
      method: 'POST',
      headers: buildLoggedInUserHeaders(),
      body: JSON.stringify({
        ...draftData,
        submittedByUserId: currentUser.id,
        submittedByMobile: currentUser.mobile,
        submittedByUsername: currentUser.username,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.hospital) {
      throw new Error(json.message || 'अस्पताल/क्लिनिक विवरण सहेजने में समस्या हुई।');
    }
    const createdHosp: HospitalListing = json.hospital;
    setHospitals((prev) => [createdHosp, ...prev.filter((h) => h.id !== createdHosp.id)]);

    const nextPending: PendingListingForSahyog = {
      module: 'hospitals',
      requiredMembershipType: 'BUSINESS',
      itemId: createdHosp.id,
      title: createdHosp.name,
      category: createdHosp.hospitalType,
      ownerName: createdHosp.chiefDoctor || currentUser.fullName,
      address: createdHosp.address,
      contactNumber: createdHosp.phoneNumber,
      createdAt: createdHosp.createdAt,
    };
    setPendingSahyogListing(nextPending);
    try {
      localStorage.setItem('bn_pending_sahyog_listing_v2', JSON.stringify(nextPending));
    } catch {}

    setMembershipType('BUSINESS');
    setIsAdminMode(false);
    setCurrentTab('membership');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Self-Listing Step 1 (Avashyakta) -> Redirects to Individual Sahyog ("व्यक्तिगत सहयोग")
  const handleStartSelfListingAvashyakta = async (
    draftData: Omit<AvashyaktaWorkerProfile, 'id' | 'createdAt'>
  ) => {
    if (!currentUser) {
      handleOpenAuth('SIGNIN');
      throw new Error('आवश्यकता में जानकारी जोड़ने के लिए पहले लॉगिन / साइन-अप करें।');
    }
    const res = await fetch('/api/avashyakta/self-listing', {
      method: 'POST',
      headers: buildLoggedInUserHeaders(),
      body: JSON.stringify({
        ...draftData,
        submittedByUserId: currentUser.id,
        submittedByMobile: currentUser.mobile,
        submittedByUsername: currentUser.username,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.worker) {
      throw new Error(json.message || 'आवश्यकता जानकारी सहेजने में समस्या हुई।');
    }
    const createdWorker: AvashyaktaWorkerProfile = json.worker;
    setAvashyaktaList((prev) => [createdWorker, ...prev.filter((w) => w.id !== createdWorker.id)]);

    const nextPending: PendingListingForSahyog = {
      module: 'avashyakta',
      requiredMembershipType: 'INDIVIDUAL',
      itemId: createdWorker.id,
      title: createdWorker.name,
      category: createdWorker.category,
      ownerName: createdWorker.name,
      address: createdWorker.address,
      contactNumber: createdWorker.mobile,
      createdAt: createdWorker.createdAt,
    };
    setPendingSahyogListing(nextPending);
    try {
      localStorage.setItem('bn_pending_sahyog_listing_v2', JSON.stringify(nextPending));
    } catch {}

    setMembershipType('INDIVIDUAL');
    setIsAdminMode(false);
    setCurrentTab('membership');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Self-Listing Step 1 (Rentals / किराए पर उपलब्ध) -> Redirects to Individual Sahyog ("व्यक्तिगत सहयोग")
  const handleStartSelfListingRental = async (draftData: Partial<RentalItem>) => {
    if (!currentUser) {
      handleOpenAuth('SIGNIN');
      throw new Error('किराए पर जानकारी जोड़ने के लिए पहले लॉगिन / साइन-अप करें।');
    }
    const res = await fetch('/api/rentals/self-listing', {
      method: 'POST',
      headers: buildLoggedInUserHeaders(),
      body: JSON.stringify({
        ...draftData,
        submittedByUserId: currentUser.id,
        submittedByMobile: currentUser.mobile,
        submittedByUsername: currentUser.username,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.item) {
      throw new Error(json.message || 'किराया जानकारी सहेजने में समस्या हुई।');
    }
    const createdRental: RentalItem = json.item;
    if (Array.isArray(json.items)) {
      window.dispatchEvent(
        new CustomEvent('bn-rentals-live-updated', {
          detail: { categories: json.categories || [], items: json.items },
        })
      );
    }

    const nextPending: PendingListingForSahyog = {
      module: 'rentals',
      requiredMembershipType: 'INDIVIDUAL',
      itemId: createdRental.id,
      title: createdRental.title,
      category: createdRental.categoryTitle,
      ownerName: createdRental.ownerName,
      address: createdRental.locationOrWard,
      contactNumber: createdRental.contactNumber,
      createdAt: createdRental.createdAt,
    };
    setPendingSahyogListing(nextPending);
    try {
      localStorage.setItem('bn_pending_sahyog_listing_v2', JSON.stringify(nextPending));
    } catch {}

    setMembershipType('INDIVIDUAL');
    setIsAdminMode(false);
    setCurrentTab('membership');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearPendingBusinessDraft = () => {
    setPendingBusinessDraft(null);
    try {
      localStorage.removeItem('bn_pending_self_listing_biz_v1');
    } catch {}
  };

  const handleClearPendingSahyogListing = () => {
    setPendingSahyogListing(null);
    setPendingBusinessDraft(null);
    try {
      localStorage.removeItem('bn_pending_sahyog_listing_v2');
      localStorage.removeItem('bn_pending_self_listing_biz_v1');
    } catch {}
  };

  // Self-Listing Step 2: Called after Business Membership form completes -> moves to PENDING_APPROVAL for Admin review
  const handleCompletePendingBusinessForApproval = async (
    businessId: string,
    membershipMeta: {
      membershipId?: string;
      receiptNumber?: string;
      utrNumber?: string;
    }
  ) => {
    try {
      const res = await fetch(`/api/directory/${encodeURIComponent(businessId)}/submit-for-approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipId: membershipMeta.membershipId,
          membershipReceiptNumber: membershipMeta.receiptNumber,
          membershipUtrNumber: membershipMeta.utrNumber,
        }),
      });
      const json = await res.json();
      if (json.success && json.business) {
        const updatedBiz: BusinessListing = json.business;
        const exists = businessesRef.current.some((b) => b.id === updatedBiz.id);
        const nextList = exists
          ? businessesRef.current.map((b) => (b.id === updatedBiz.id ? updatedBiz : b))
          : [updatedBiz, ...businessesRef.current];
        businessesRef.current = nextList;
        setBusinesses(nextList);
        savePermanentDirectoryClient(nextList);
        fetchNotificationsAndStories();
      }
    } finally {
      handleClearPendingSahyogListing();
    }
  };

  // Unified Step 2 Handler for all 4 modules (Directory, Hospitals, Avashyakta, Rentals)
  const handleCompletePendingSahyogListing = async (
    listing: PendingListingForSahyog,
    membershipMeta: {
      membershipId?: string;
      receiptNumber?: string;
      utrNumber?: string;
    }
  ) => {
    if (listing.module === 'directory') {
      await handleCompletePendingBusinessForApproval(listing.itemId, membershipMeta);
      return;
    }
    const endpoint =
      listing.module === 'hospitals'
        ? `/api/hospitals/${encodeURIComponent(listing.itemId)}/submit-for-approval`
        : listing.module === 'avashyakta'
        ? `/api/avashyakta/${encodeURIComponent(listing.itemId)}/submit-for-approval`
        : `/api/rentals/items/${encodeURIComponent(listing.itemId)}/submit-for-approval`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipId: membershipMeta.membershipId,
          membershipReceiptNumber: membershipMeta.receiptNumber,
          membershipUtrNumber: membershipMeta.utrNumber,
        }),
      });
      const json = await res.json();
      if (json.success) {
        if (listing.module === 'hospitals' && json.hospital) {
          setHospitals((prev) =>
            prev.some((h) => h.id === json.hospital.id)
              ? prev.map((h) => (h.id === json.hospital.id ? json.hospital : h))
              : [json.hospital, ...prev]
          );
        } else if (listing.module === 'avashyakta' && json.worker) {
          setAvashyaktaList((prev) =>
            prev.some((w) => w.id === json.worker.id)
              ? prev.map((w) => (w.id === json.worker.id ? json.worker : w))
              : [json.worker, ...prev]
          );
        } else if (listing.module === 'rentals' && Array.isArray(json.items)) {
          window.dispatchEvent(
            new CustomEvent('bn-rentals-live-updated', {
              detail: { categories: json.categories || [], items: json.items },
            })
          );
        }
        fetchNotificationsAndStories();
      }
    } finally {
      handleClearPendingSahyogListing();
    }
  };

  const buildVerifiedAdminHeaders = (): Record<string, string> => ({
    'Content-Type': 'application/json',
    'x-admin-user-id': String(currentUser?.id || ''),
    'x-admin-mobile': String(currentUser?.mobile || ''),
    'x-admin-email': String(currentUser?.email || ''),
    'x-admin-username': String(currentUser?.username || ''),
  });

  // Self-Listing Step 3: Admin approves a pending business so it goes live
  const handleApproveBusiness = async (id: string) => {
    const res = await fetch(`/api/directory/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({
        approvedBy: currentUser?.fullName || 'सुपर एडमिन',
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.business) {
      throw new Error(json.message || 'व्यापार अप्रूव करने में त्रुटि हुई।');
    }
    const approvedBiz: BusinessListing = json.business;
    const exists = businessesRef.current.some((b) => b.id === approvedBiz.id);
    const nextList = exists
      ? businessesRef.current.map((b) => (b.id === approvedBiz.id ? approvedBiz : b))
      : [approvedBiz, ...businessesRef.current];
    businessesRef.current = nextList;
    setBusinesses(nextList);
    savePermanentDirectoryClient(nextList);
    if (Array.isArray(json.categories) && json.categories.length > 0) {
      setDirectoryCategories(json.categories);
    }
    fetchNotificationsAndStories();
  };

  // Self-Listing Step 3 (Reject): Admin rejects & removes a pending business
  const handleRejectBusiness = async (id: string) => {
    const res = await fetch(`/api/directory/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({
        rejectedBy: currentUser?.fullName || 'सुपर एडमिन',
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'व्यापार अनुरोध अस्वीकार करने में त्रुटि हुई।');
    }
    markIdsPermanentlyDeleted(id);
    const nextList = businessesRef.current.filter((b) => b.id !== id);
    businessesRef.current = nextList;
    setBusinesses(nextList);
    savePermanentDirectoryClient(nextList);
    if (pendingBusinessDraft?.id === id || pendingSahyogListing?.itemId === id) {
      handleClearPendingSahyogListing();
    }
  };

  // Admin Approve / Reject for Hospitals, Avashyakta, and Rentals
  const handleApproveHospital = async (id: string) => {
    const res = await fetch(`/api/hospitals/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ approvedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.hospital) {
      throw new Error(json.message || 'अस्पताल/क्लिनिक अप्रूव करने में त्रुटि हुई।');
    }
    setHospitals((prev) =>
      prev.some((h) => h.id === json.hospital.id)
        ? prev.map((h) => (h.id === json.hospital.id ? json.hospital : h))
        : [json.hospital, ...prev]
    );
    fetchNotificationsAndStories();
  };

  const handleRejectHospital = async (id: string) => {
    const res = await fetch(`/api/hospitals/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ rejectedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'अस्पताल अनुरोध अस्वीकार करने में त्रुटि हुई।');
    }
    markIdsPermanentlyDeleted(id);
    setHospitals((prev) => prev.filter((h) => h.id !== id));
    if (pendingSahyogListing?.itemId === id) handleClearPendingSahyogListing();
  };

  const handleApproveAvashyakta = async (id: string) => {
    const res = await fetch(`/api/avashyakta/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ approvedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.worker) {
      throw new Error(json.message || 'आवश्यकता प्रोफाइल अप्रूव करने में त्रुटि हुई।');
    }
    setAvashyaktaList((prev) =>
      prev.some((w) => w.id === json.worker.id)
        ? prev.map((w) => (w.id === json.worker.id ? json.worker : w))
        : [json.worker, ...prev]
    );
    if (Array.isArray(json.categories) && json.categories.length > 0) {
      setAvashyaktaCategories(json.categories);
    }
    fetchNotificationsAndStories();
  };

  const handleRejectAvashyakta = async (id: string) => {
    const res = await fetch(`/api/avashyakta/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ rejectedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'आवश्यकता अनुरोध अस्वीकार करने में त्रुटि हुई।');
    }
    markIdsPermanentlyDeleted(id);
    setAvashyaktaList((prev) => prev.filter((w) => w.id !== id));
    if (pendingSahyogListing?.itemId === id) handleClearPendingSahyogListing();
  };

  const handleApproveRental = async (id: string) => {
    const res = await fetch(`/api/rentals/items/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ approvedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'किराया प्रविष्टि अप्रूव करने में त्रुटि हुई।');
    }
    if (Array.isArray(json.items)) {
      window.dispatchEvent(
        new CustomEvent('bn-rentals-live-updated', {
          detail: { categories: json.categories || [], items: json.items },
        })
      );
    }
    fetchNotificationsAndStories();
  };

  const handleRejectRental = async (id: string) => {
    const res = await fetch(`/api/rentals/items/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      headers: buildVerifiedAdminHeaders(),
      body: JSON.stringify({ rejectedBy: currentUser?.fullName || 'सुपर एडमिन' }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'किराया अनुरोध अस्वीकार करने में त्रुटि हुई।');
    }
    markIdsPermanentlyDeleted(id);
    if (Array.isArray(json.items)) {
      window.dispatchEvent(
        new CustomEvent('bn-rentals-live-updated', {
          detail: { categories: json.categories || [], items: json.items },
        })
      );
    }
    if (pendingSahyogListing?.itemId === id) handleClearPendingSahyogListing();
  };

  // News Add / Update / Delete Handlers
  const handleAddNews = async (nData: any) => {
    markLocalAdminLock('news');
    try {
      const res = await fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nData),
      });
      const json = await res.json();
      if (json.success && json.article) {
        setNews((prev) => [json.article, ...prev]);
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    const newN: NewsArticle = {
      id: `n-${Date.now()}`,
      ...nData,
      publishedAt: new Date().toISOString(),
    };
    setNews((prev) => [newN, ...prev]);
  };

  const handleUpdateNews = async (id: string, nData: Partial<NewsArticle>) => {
    markLocalAdminLock('news');
    try {
      const res = await fetch(`/api/news/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nData),
      });
      const json = await res.json();
      if (json.success && json.article) {
        setNews((prev) => prev.map((n) => (n.id === id ? json.article : n)));
        return;
      }
    } catch {}
    setNews((prev) => prev.map((n) => (n.id === id ? { ...n, ...nData } : n)));
  };

  const handleDeleteNews = async (id: string) => {
    markLocalAdminLock('news');
    markIdsPermanentlyDeleted(id);
    setNews((prev) => prev.filter((n) => n.id !== id));
    try {
      await fetch(`/api/news/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Poll Vote Handler
  const handleVote = async (pollId: string, optionId: number) => {
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id === pollId) {
          return {
            ...p,
            totalVotes: p.totalVotes + 1,
            userVotedOption: optionId,
            options: p.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)),
          };
        }
        return p;
      })
    );
    try {
      await fetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          optionId,
          voterName: currentUser?.fullName || 'नागरिक',
        }),
      });
      fetchNotificationsAndStories();
    } catch {}
  };

  // Citizen Opinions Handlers
  const handleSubmitOpinion = async (data: Omit<CitizenOpinion, 'id' | 'likes' | 'createdAt'>) => {
    const payload = {
      ...data,
      authorUserId: currentUser?.id,
      authorName: currentUser?.fullName || data.authorName,
      authorUsername: currentUser?.username || data.authorUsername,
      mobile: currentUser?.mobile || data.mobile,
      wardLocality: data.wardLocality || currentUser?.wardLocality || 'बड़नगर',
      isAdmin: isSuperAdmin || canAccessAdminConsole,
      isSuperAdmin,
    };
    try {
      const res = await fetch('/api/opinions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.opinion) {
        setOpinions((prev) => [result.opinion, ...prev]);
        fetchNotificationsAndStories();
      } else {
        const localOp: CitizenOpinion = {
          id: `op-${Date.now()}`,
          ...payload,
          likes: 0,
          createdAt: new Date().toISOString(),
        };
        setOpinions((prev) => [localOp, ...prev]);
      }
    } catch {
      const localOp: CitizenOpinion = {
        id: `op-${Date.now()}`,
        ...payload,
        likes: 0,
        createdAt: new Date().toISOString(),
      };
      setOpinions((prev) => [localOp, ...prev]);
    }
  };

  const handleLikeOpinion = async (id: string) => {
    setOpinions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, likes: o.likes + 1 } : o))
    );
    try {
      await fetch(`/api/opinions/${id}/like`, { method: 'POST' });
    } catch {}
  };

  const handleUpdateOpinion = async (id: string, data: Partial<CitizenOpinion>) => {
    const target = opinions.find((o) => o.id === id);
    const pollsPerms = getSectionPerms('polls');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          mobile: target.mobile,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !pollsPerms.canEdit && !isOwner) return;
    markLocalAdminLock('opinions');
    try {
      const res = await fetch(`/api/opinions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.opinion) {
        setOpinions((prev) => prev.map((o) => (o.id === id ? json.opinion : o)));
        return;
      }
    } catch {}
    setOpinions((prev) => prev.map((o) => (o.id === id ? { ...o, ...data } : o)));
  };

  const handleDeleteOpinion = async (id: string) => {
    const target = opinions.find((o) => o.id === id);
    const pollsPerms = getSectionPerms('polls');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          mobile: target.mobile,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !pollsPerms.canDelete && !isOwner) return;
    markLocalAdminLock('opinions');
    markIdsPermanentlyDeleted(id);
    setOpinions((prev) => prev.filter((o) => o.id !== id));
    try {
      await fetch(`/api/opinions/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleAddPoll = async (data: { question: string; options: string[] }) => {
    markLocalAdminLock('polls');
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          isAdmin: true,
          isSuperAdmin,
        }),
      });
      const json = await res.json();
      if (json.success && json.poll) {
        setPolls((prev) => [json.poll, ...prev]);
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    const fallbackPoll: CivicPoll = {
      id: `poll-${Date.now()}`,
      question: data.question,
      category: 'नगर विकास',
      options: data.options.map((text, idx) => ({ id: idx + 1, text, votes: 0 })),
      totalVotes: 0,
      isActive: true,
      endDate: '30 दिवस',
    };
    setPolls((prev) => [fallbackPoll, ...prev]);
  };

  const handleUpdatePoll = async (id: string, data: Partial<CivicPoll>) => {
    markLocalAdminLock('polls');
    try {
      const res = await fetch(`/api/polls/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.poll) {
        setPolls((prev) => prev.map((p) => (p.id === id ? json.poll : p)));
        return;
      }
    } catch {}
    setPolls((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
  };

  const handleDeletePoll = async (id: string) => {
    markLocalAdminLock('polls');
    markIdsPermanentlyDeleted(id);
    setPolls((prev) => prev.filter((p) => p.id !== id));
    try {
      await fetch(`/api/polls/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Famous Temples & Food Handlers (Admin Only)
  const handleAddTemple = async (data: Omit<FamousTemple, 'id' | 'createdAt'>) => {
    markLocalAdminLock('temples');
    try {
      const res = await fetch('/api/culture/temples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.temple) {
        setTemples((prev) => [result.temple, ...prev]);
        return;
      }
    } catch {}
    const fallbackTemple: FamousTemple = {
      id: `temple-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
    };
    setTemples((prev) => [fallbackTemple, ...prev]);
  };

  const handleUpdateTemple = async (id: string, data: Partial<FamousTemple>) => {
    markLocalAdminLock('temples');
    const payload = { ...data, updatedAt: new Date().toISOString() };
    setTemples((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, ...payload } : t));
      try {
        localStorage.setItem('bn_permanent_temples', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      const res = await fetch(`/api/culture/temples/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.temple) {
        setTemples((prev) => {
          const next = prev.map((t) => (t.id === id ? result.temple : t));
          try {
            localStorage.setItem('bn_permanent_temples', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } catch {}
  };

  const handleDeleteTemple = async (id: string) => {
    markLocalAdminLock('temples');
    markIdsPermanentlyDeleted(id);
    setTemples((prev) => {
      const next = prev.filter((t) => t.id !== id);
      try {
        localStorage.setItem('bn_permanent_temples', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/culture/temples/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddFoodShop = async (data: Omit<FamousFoodShop, 'id' | 'createdAt'>) => {
    markLocalAdminLock('foodShops', 'food');
    try {
      const res = await fetch('/api/culture/food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.foodShop) {
        setFoodShops((prev) => {
          const next = [result.foodShop, ...prev];
          try {
            localStorage.setItem('bn_permanent_food_shops', JSON.stringify(next));
          } catch {}
          return next;
        });
        return;
      }
    } catch {}
    const fallbackFood: FamousFoodShop = {
      id: `food-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setFoodShops((prev) => {
      const next = [fallbackFood, ...prev];
      try {
        localStorage.setItem('bn_permanent_food_shops', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleUpdateFoodShop = async (id: string, data: Partial<FamousFoodShop>) => {
    markLocalAdminLock('foodShops', 'food');
    const payload = { ...data, updatedAt: new Date().toISOString() };
    setFoodShops((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, ...payload } : f));
      try {
        localStorage.setItem('bn_permanent_food_shops', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      const res = await fetch(`/api/culture/food/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.foodShop) {
        setFoodShops((prev) => {
          const next = prev.map((f) => (f.id === id ? result.foodShop : f));
          try {
            localStorage.setItem('bn_permanent_food_shops', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } catch {}
  };

  const handleDeleteFoodShop = async (id: string) => {
    markLocalAdminLock('foodShops', 'food');
    markIdsPermanentlyDeleted(id);
    setFoodShops((prev) => {
      const next = prev.filter((f) => f.id !== id);
      try {
        localStorage.setItem('bn_permanent_food_shops', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/culture/food/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  // More services handlers
  const handleSubmitAssistance = async (data: any) => {
    markLocalAdminLock('assistance');
    const enrichedData = {
      ...data,
      authorUserId: currentUser?.id,
      authorMobile: currentUser?.mobile || data.contactNumber,
      authorUsername: currentUser?.username,
    };
    try {
      const res = await fetch('/api/assistance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedData),
      });
      const json = await res.json();
      if (json.success && json.request) {
        setAssistanceRequests((prev) => [json.request, ...prev]);
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    const newA: SocialAssistanceRequest = {
      id: `ar-${Date.now()}`,
      ...enrichedData,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    setAssistanceRequests((prev) => [newA, ...prev]);
  };

  const handleUpdateAssistance = async (id: string, data: Partial<SocialAssistanceRequest>) => {
    const target = assistanceRequests.find((a) => a.id === id);
    const aidPerms = getSectionPerms('assistance');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !aidPerms.canEdit && !isOwner) return;
    markLocalAdminLock('assistance');
    try {
      const res = await fetch(`/api/assistance/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.request) {
        setAssistanceRequests((prev) => prev.map((a) => (a.id === id ? json.request : a)));
        return;
      }
    } catch {}
    setAssistanceRequests((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
  };

  const handleDeleteAssistance = async (id: string) => {
    const target = assistanceRequests.find((a) => a.id === id);
    const aidPerms = getSectionPerms('assistance');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !aidPerms.canDelete && !isOwner) return;
    markLocalAdminLock('assistance');
    markIdsPermanentlyDeleted(id);
    setAssistanceRequests((prev) => prev.filter((a) => a.id !== id));
    try {
      await fetch(`/api/assistance/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleSubmitJob = async (data: any): Promise<JobListing | void> => {
    const enrichedData = {
      ...data,
      authorUserId: currentUser?.id,
      authorMobile: currentUser?.mobile || data.contactNumber,
      authorUsername: currentUser?.username,
      authorName: currentUser?.fullName,
    };
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedData),
      });
      const json = await res.json();
      if (json.success && json.job) {
        setJobs((prev) => [json.job, ...prev.filter((j) => j.id !== json.job.id)]);
        if (json.mirroredPost && json.mirroredPost.id) {
          const nextPosts = [
            json.mirroredPost,
            ...socialPostsRef.current.filter((p) => p.id !== json.mirroredPost.id),
          ];
          socialPostsRef.current = nextPosts;
          setSocialPosts(nextPosts);
        }
        fetchNotificationsAndStories();
        return json.job;
      }
    } catch {}
    const newJ: JobListing = {
      id: data?.id || `job-${Date.now()}`,
      ...enrichedData,
      createdAt: new Date().toISOString(),
    };
    setJobs((prev) => [newJ, ...prev.filter((j) => j.id !== newJ.id)]);
    return newJ;
  };

  const handleSubmitVolunteer = async (data: any) => {
    const enrichedData = {
      ...data,
      authorUserId: currentUser?.id,
      authorMobile: currentUser?.mobile || data.mobile,
      authorUsername: currentUser?.username,
    };
    try {
      const res = await fetch('/api/volunteers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedData),
      });
      const json = await res.json();
      if (json.success && json.volunteer) {
        setVolunteers([json.volunteer, ...volunteers]);
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    const newV: VolunteerRegistration = {
      id: `vol-${Date.now()}`,
      ...enrichedData,
      createdAt: new Date().toISOString(),
    };
    setVolunteers([newV, ...volunteers]);
  };

  const handleUpdateJob = async (id: string, data: Partial<JobListing>) => {
    const target = jobs.find((j) => j.id === id);
    const jobPerms = getSectionPerms('jobs');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !jobPerms.canEdit && !isOwner) return;
    markLocalAdminLock('jobs');
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.job) {
        setJobs((prev) => prev.map((j) => (j.id === id ? json.job : j)));
        return;
      }
    } catch {}
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...data } : j)));
  };

  const removeMirroredJobPostsLocally = (jobId: string, extraPostIds: string[] = []) => {
    const idSet = new Set(extraPostIds.filter(Boolean));
    const safeId = String(jobId).replace(/[^a-zA-Z0-9_-]/g, '');
    const matchingLocalIds: string[] = [];
    const nextPosts = socialPostsRef.current.filter((p) => {
      if (!p) return true;
      const isMatch =
        idSet.has(p.id) ||
        (p.sourceModule === 'jobs' && String(p.sourceItemId || '') === String(jobId)) ||
        (Boolean(safeId) && String(p.id || '').startsWith(`post-mirror-jobs-${safeId}`));
      if (isMatch) {
        if (p.id) matchingLocalIds.push(p.id);
        return false;
      }
      return true;
    });
    const allRemovedPostIds = Array.from(new Set([...extraPostIds, ...matchingLocalIds]));
    if (allRemovedPostIds.length > 0) {
      markLocalAdminLock('socialPosts');
      markIdsPermanentlyDeleted(...allRemovedPostIds);
    }
    if (nextPosts.length !== socialPostsRef.current.length) {
      socialPostsRef.current = nextPosts;
      setSocialPosts(nextPosts);
    }
  };

  const handleFulfillJob = async (
    id: string
  ): Promise<{ success: boolean; count?: number; message?: string }> => {
    const target = jobs.find((j) => j.id === id);
    const jobPerms = getSectionPerms('jobs');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    const isAdminActor = Boolean(isSuperAdmin || canAccessAdminConsole || jobPerms.canDelete);
    if (!isAdminActor && !isOwner) {
      return {
        success: false,
        message: 'केवल पोस्ट डालने वाले व्यक्ति या एडमिन ही इस विकल्प का उपयोग कर सकते हैं।',
      };
    }

    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(id)}/fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorUserId: currentUser?.id,
          actorUsername: currentUser?.username,
          actorMobile: currentUser?.mobile,
          actorEmail: currentUser?.email,
          actorName: currentUser?.fullName,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        markLocalAdminLock('jobs');
        markIdsPermanentlyDeleted(id, ...(Array.isArray(json.removedPostIds) ? json.removedPostIds : []));
        setJobs((prev) => prev.filter((j) => j.id !== id));
        removeMirroredJobPostsLocally(id, Array.isArray(json.removedPostIds) ? json.removedPostIds : []);
        return {
          success: true,
          count: typeof json.count === 'number' ? json.count : undefined,
          message: json.message,
        };
      }
      return {
        success: false,
        message: json?.message || 'प्रक्रिया पूरी नहीं हो सकी। कृपया पुनः प्रयास करें।',
      };
    } catch (err) {
      console.error(err);
      return {
        success: false,
        message: 'सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
      };
    }
  };

  const handleDeleteJob = async (id: string) => {
    const target = jobs.find((j) => j.id === id);
    const jobPerms = getSectionPerms('jobs');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !jobPerms.canDelete && !isOwner) return;
    markLocalAdminLock('jobs');
    markIdsPermanentlyDeleted(id);
    setJobs((prev) => prev.filter((j) => j.id !== id));
    removeMirroredJobPostsLocally(id);
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (json && Array.isArray(json.removedPostIds) && json.removedPostIds.length > 0) {
        removeMirroredJobPostsLocally(id, json.removedPostIds);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateVolunteer = async (id: string, data: Partial<VolunteerRegistration>) => {
    const target = volunteers.find((v) => v.id === id);
    const volPerms = getSectionPerms('volunteers');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          mobile: target.mobile,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !volPerms.canEdit && !isOwner) return;
    markLocalAdminLock('volunteers');
    try {
      const res = await fetch(`/api/volunteers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.volunteer) {
        setVolunteers((prev) => prev.map((v) => (v.id === id ? json.volunteer : v)));
        return;
      }
    } catch {}
    setVolunteers((prev) => prev.map((v) => (v.id === id ? { ...v, ...data } : v)));
  };

  const handleDeleteVolunteer = async (id: string) => {
    const target = volunteers.find((v) => v.id === id);
    const volPerms = getSectionPerms('volunteers');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          mobile: target.mobile,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !volPerms.canDelete && !isOwner) return;
    markLocalAdminLock('volunteers');
    markIdsPermanentlyDeleted(id);
    setVolunteers((prev) => prev.filter((v) => v.id !== id));
    try {
      await fetch(`/api/volunteers/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddContact = async (contactData: Omit<ImportantContact, 'id' | 'lastVerifiedAt'>) => {
    markLocalAdminLock('contacts');
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactData),
      });
      const data = await res.json();
      if (data.success && data.contact) {
        setContacts((prev) => [data.contact, ...prev]);
        return;
      }
    } catch {}
    const newC: ImportantContact = {
      id: `cnt-${Date.now()}`,
      ...contactData,
      lastVerifiedAt: new Date().toISOString(),
    };
    setContacts((prev) => [newC, ...prev]);
  };

  const handleUpdateContact = async (id: string, contactData: Partial<ImportantContact>) => {
    markLocalAdminLock('contacts');
    try {
      const res = await fetch(`/api/contacts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactData),
      });
      const data = await res.json();
      if (data.success && data.contact) {
        setContacts((prev) => prev.map((c) => (c.id === id ? data.contact : c)));
        return;
      }
    } catch {}
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, ...contactData } : c)));
  };

  const handleDeleteContact = async (id: string) => {
    markLocalAdminLock('contacts');
    markIdsPermanentlyDeleted(id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    try {
      await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  const syncHospitalsToFirestoreCloud = (nextList: HospitalListing[]) => {
    try {
      void saveAdminSettingToFirestore(
        'hospitals_directory',
        nextList,
        currentUser?.fullName || 'सुपर एडमिन',
        Date.now(),
        true
      );
    } catch {}
  };

  const handleAddHospital = async (
    hospitalData: Omit<HospitalListing, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    markLocalAdminLock('hospitals');
    try {
      const res = await fetch('/api/hospitals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hospitalData),
      });
      const data = await res.json();
      if (data.success && data.hospital) {
        setHospitals((prev) => {
          const next = [data.hospital, ...prev.filter((h) => h.id !== data.hospital.id)];
          syncHospitalsToFirestoreCloud(next);
          return next;
        });
        return;
      }
    } catch {}
    const now = new Date().toISOString();
    const fallbackHospital: HospitalListing = {
      id: `hosp-${Date.now()}`,
      ...hospitalData,
      createdAt: now,
      updatedAt: now,
    };
    setHospitals((prev) => {
      const next = [fallbackHospital, ...prev];
      syncHospitalsToFirestoreCloud(next);
      return next;
    });
  };

  const handleUpdateHospital = async (
    id: string,
    hospitalData: Partial<HospitalListing>
  ) => {
    const isAdminActor = Boolean(
      !isPublicViewMode &&
        (isSuperAdmin ||
          canAccessAdminConsole ||
          getSectionPerms('hospitals').canEdit ||
          getSectionPerms('contacts').canEdit)
    );
    markLocalAdminLock('hospitals');
    try {
      const res = await fetch(`/api/hospitals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...hospitalData,
          actorUserId: currentUser?.id,
          actorMobile: currentUser?.mobile,
          actorUsername: currentUser?.username,
          actorName: currentUser?.fullName,
          isAdminActor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'अस्पताल/क्लिनिक अपडेट करने की अनुमति नहीं है।');
      }
      if (data.success && data.hospital) {
        setHospitals((prev) => {
          const next = prev.map((h) => (h.id === id ? data.hospital : h));
          syncHospitalsToFirestoreCloud(next);
          return next;
        });
        return;
      }
    } catch (err: any) {
      if (err?.message && err.message.includes('अनुमति')) {
        throw err;
      }
    }
    setHospitals((prev) => {
      const next = prev.map((h) =>
        h.id === id ? { ...h, ...hospitalData, updatedAt: new Date().toISOString() } : h
      );
      syncHospitalsToFirestoreCloud(next);
      return next;
    });
  };

  const handleDeleteHospital = async (id: string) => {
    markLocalAdminLock('hospitals');
    markIdsPermanentlyDeleted(id);
    setHospitals((prev) => {
      const next = prev.filter((h) => h.id !== id);
      syncHospitalsToFirestoreCloud(next);
      return next;
    });
    try {
      await fetch(`/api/hospitals/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitDoctorReview = async (
    hospitalId: string,
    doctorId: string,
    review: { rating: number; comment: string; userName: string }
  ) => {
    const res = await fetch(
      `/api/hospitals/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/reviews`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: review.rating,
          comment: review.comment,
          userName: review.userName || currentUser?.fullName || 'बड़नगर मरीज',
          userId: currentUser?.id,
          username: currentUser?.username,
          userMobile: currentUser?.mobile,
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'रेटिंग और फीडबैक सहेजने में त्रुटि हुई।');
    }
    if (Array.isArray(data.hospitals)) {
      setHospitals(data.hospitals);
      syncHospitalsToFirestoreCloud(data.hospitals);
    } else if (data.hospital) {
      setHospitals((prev) => {
        const next = prev.map((h) => (h.id === hospitalId ? data.hospital : h));
        syncHospitalsToFirestoreCloud(next);
        return next;
      });
    }
  };

  const handleDeleteDoctorReview = async (
    hospitalId: string,
    doctorId: string,
    reviewId: string
  ) => {
    const isAdminActor = Boolean(
      isSuperAdmin ||
        canAccessAdminConsole ||
        getSectionPerms('hospitals').canDelete ||
        getSectionPerms('contacts').canDelete
    );
    const res = await fetch(
      `/api/hospitals/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/reviews/${encodeURIComponent(reviewId)}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isAdminActor,
          actorUserId: currentUser?.id,
          actorMobile: currentUser?.mobile,
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'समीक्षा हटाने में त्रुटि हुई।');
    }
    if (Array.isArray(data.hospitals)) {
      setHospitals(data.hospitals);
      syncHospitalsToFirestoreCloud(data.hospitals);
    } else if (data.hospital) {
      setHospitals((prev) => {
        const next = prev.map((h) => (h.id === hospitalId ? data.hospital : h));
        syncHospitalsToFirestoreCloud(next);
        return next;
      });
    }
  };

  const handleSubmitHospitalReview = async (
    hospitalId: string,
    review: { rating: number; comment: string; userName: string; visitType?: string }
  ) => {
    const res = await fetch(`/api/hospitals/${encodeURIComponent(hospitalId)}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: review.rating,
        comment: review.comment,
        visitType: review.visitType,
        userName: review.userName || currentUser?.fullName || 'बड़नगर मरीज',
        userId: currentUser?.id,
        username: currentUser?.username,
        userMobile: currentUser?.mobile,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'रेटिंग और अनुभव सहेजने में त्रुटि हुई।');
    }
    if (Array.isArray(data.hospitals)) {
      setHospitals(data.hospitals);
      syncHospitalsToFirestoreCloud(data.hospitals);
    } else if (data.hospital) {
      setHospitals((prev) => {
        const next = prev.map((h) => (h.id === hospitalId ? data.hospital : h));
        syncHospitalsToFirestoreCloud(next);
        return next;
      });
    }
  };

  const handleDeleteHospitalReview = async (hospitalId: string, reviewId: string) => {
    const res = await fetch(
      `/api/hospitals/${encodeURIComponent(hospitalId)}/reviews/${encodeURIComponent(reviewId)}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-user-id': String(currentUser?.id || (isSuperAdmin ? 'super-admin' : '')),
          'x-admin-mobile': String(currentUser?.mobile || ''),
          'x-admin-email': String(currentUser?.email || ''),
          'x-admin-username': String(currentUser?.username || ''),
        },
        body: JSON.stringify({
          actorUserId: currentUser?.id,
          actorMobile: currentUser?.mobile,
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'समीक्षा हटाने में त्रुटि हुई।');
    }
    if (Array.isArray(data.hospitals)) {
      setHospitals(data.hospitals);
      syncHospitalsToFirestoreCloud(data.hospitals);
    } else if (data.hospital) {
      setHospitals((prev) => {
        const next = prev.map((h) => (h.id === hospitalId ? data.hospital : h));
        syncHospitalsToFirestoreCloud(next);
        return next;
      });
    }
  };

  const getDevDarshanAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const isAdminActor = Boolean(
      isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled
    );
    if (currentUser?.id) headers['x-user-id'] = String(currentUser.id);
    if (currentUser?.mobile) headers['x-user-mobile'] = String(currentUser.mobile);
    if (currentUser?.username) headers['x-user-username'] = String(currentUser.username);
    if (isAdminActor) {
      headers['x-admin-user-id'] = isSuperAdmin
        ? 'super-admin'
        : String(currentUser?.id || '');
      if (currentUser?.mobile) {
        headers['x-admin-mobile'] = String(currentUser.mobile);
      } else if (isSuperAdmin) {
        headers['x-admin-mobile'] = '9999999999';
      }
      if (currentUser?.email) {
        headers['x-admin-email'] = String(currentUser.email);
      } else if (isSuperAdmin) {
        headers['x-admin-email'] = 'hemantparmarrr@gmail.com';
      }
      if (currentUser?.username) {
        headers['x-admin-username'] = String(currentUser.username);
      }
    }
    return headers;
  };

  useEffect(() => {
    let active = true;
    const headers = getDevDarshanAuthHeaders();
    fetch('/api/dev-darshan/promoters', { headers })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.promoters)) {
          setDevDarshanPromoters(data.promoters);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    currentUser?.id,
    currentUser?.mobile,
    currentUser?.username,
    currentUser?.role,
    isSuperAdmin,
    canAccessAdminConsole,
  ]);

  const syncDevDarshanPromotersToFirestore = (nextList: DevDarshanPromoterAssignment[]) => {
    try {
      void saveAdminSettingToFirestore(
        'devDarshanPromoters',
        nextList,
        currentUser?.fullName || 'सुपर एडमिन',
        Date.now(),
        true
      );
    } catch {}
  };

  const handleAssignDevDarshanPromoter = async (payload: {
    userId?: string;
    userName: string;
    userMobile?: string;
    username?: string;
    templeName: string;
    templeAddress: string;
    defaultCaption?: string;
  }) => {
    const res = await fetch('/api/dev-darshan/promoters', {
      method: 'POST',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify({
        ...payload,
        assignedByName: currentUser?.fullName || 'सुपर एडमिन',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'मंदिर प्रमोटर जोड़ने में त्रुटि हुई।');
    }
    if (Array.isArray(data.promoters)) {
      setDevDarshanPromoters(data.promoters);
      syncDevDarshanPromotersToFirestore(data.promoters);
    }
  };

  const handleUpdateDevDarshanPromoter = async (
    id: string,
    payload: Partial<DevDarshanPromoterAssignment>
  ) => {
    const res = await fetch(`/api/dev-darshan/promoters/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'प्रमोटर विवरण अपडेट करने में त्रुटि हुई।');
    }
    if (Array.isArray(data.promoters)) {
      setDevDarshanPromoters(data.promoters);
      syncDevDarshanPromotersToFirestore(data.promoters);
    }
  };

  const handleDeleteDevDarshanPromoter = async (id: string) => {
    const res = await fetch(`/api/dev-darshan/promoters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'प्रमोटर हटाने में त्रुटि हुई।');
    }
    if (Array.isArray(data.promoters)) {
      setDevDarshanPromoters(data.promoters);
      syncDevDarshanPromotersToFirestore(data.promoters);
    }
  };

  const handleAddDevDarshan = async (entry: {
    templeName: string;
    templeAddress: string;
    photoUrl: string;
    photoUrls?: string[];
    caption?: string;
    promoterAssignmentId?: string;
  }) => {
    const isAdminActor = Boolean(
      isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled
    );
    const res = await fetch('/api/dev-darshan', {
      method: 'POST',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify({
        ...entry,
        uploadedByName: currentUser?.fullName || (isAdminActor ? 'एडमिन' : 'बड़नगर श्रद्धालु'),
        uploadedByUserId: currentUser?.id,
        uploadedByMobile: currentUser?.mobile,
        uploadedByUsername: currentUser?.username,
        isAdminActor,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'देव दर्शन फोटो सहेजने में त्रुटि हुई।');
    }
    if (Array.isArray(data.items)) {
      setDevDarshanItems(data.items);
    } else if (data.item) {
      setDevDarshanItems((prev) => [data.item, ...prev.filter((d) => d.id !== data.item.id)]);
    }
  };

  const handleUpdateDevDarshan = async (
    id: string,
    payload: {
      templeName: string;
      templeAddress: string;
      caption?: string;
      photoUrl: string;
      photoUrls?: string[];
    }
  ) => {
    const isAdminActor = Boolean(
      isSuperAdmin ||
        canAccessAdminConsole ||
        getSectionPerms('news').canEdit ||
        getSectionPerms('news').enabled
    );
    const res = await fetch(`/api/dev-darshan/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify({
        ...payload,
        isAdminActor,
        actorUserId: currentUser?.id,
        actorMobile: currentUser?.mobile,
        actorUsername: currentUser?.username,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || 'देव दर्शन पोस्ट अपडेट करने में समस्या आई।');
    }
    if (Array.isArray(data.items)) {
      setDevDarshanItems(data.items);
    } else if (data.item) {
      setDevDarshanItems((prev) => prev.map((d) => (d.id === id ? data.item : d)));
    }
  };

  const handleDeleteDevDarshan = async (id: string) => {
    const isAdminActor = Boolean(
      isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').canDelete
    );
    const res = await fetch(`/api/dev-darshan/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getDevDarshanAuthHeaders(),
      body: JSON.stringify({
        isAdminActor,
        actorUserId: currentUser?.id,
        actorMobile: currentUser?.mobile,
        actorUsername: currentUser?.username,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || 'देव दर्शन हटाने में समस्या आई।');
    }
    markIdsPermanentlyDeleted(id);
    if (Array.isArray(data.items)) {
      setDevDarshanItems(data.items);
    } else {
      setDevDarshanItems((prev) => prev.filter((d) => d.id !== id));
    }
  };

  const handleRestoreItem = async (id: string): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await fetch('/api/admin/recycle-bin/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        const restored = data.restoredItem;
        const itemType = String(data.itemType || '').toUpperCase();
        const restoredTicket = restored?.ticketNumber;

        // Remove from local tombstone deletedPostIds
        setDeletedPostIds((prev) => {
          const filtered = prev.filter(
            (delId) =>
              delId !== id &&
              (!restored?.id || delId !== String(restored.id)) &&
              (!restoredTicket || delId !== String(restoredTicket))
          );
          try {
            localStorage.setItem('bn_deleted_post_ids', JSON.stringify(filtered));
          } catch {}
          return filtered;
        });

        // Re-inject into local React state based on authoritative itemType
        if (restored) {
          switch (itemType) {
            case 'COMPLAINT':
              setComplaints((prev) => [
                restored,
                ...prev.filter((c) => c.id !== restored.id && c.ticketNumber !== restored.ticketNumber),
              ]);
              break;
            case 'NEWS':
              setNews((prev) => [restored, ...prev.filter((n) => n.id !== restored.id)]);
              break;
            case 'JOB':
              setJobs((prev) => [restored, ...prev.filter((j) => j.id !== restored.id)]);
              break;
            case 'VOLUNTEER':
              setVolunteers((prev) => [restored, ...prev.filter((v) => v.id !== restored.id)]);
              break;
            case 'TEMPLE':
              setTemples((prev) => [restored, ...prev.filter((t) => t.id !== restored.id)]);
              break;
            case 'FOOD':
              setFoodShops((prev) => [restored, ...prev.filter((f) => f.id !== restored.id)]);
              break;
            case 'GAURAV':
              setGauravList((prev) => [restored, ...prev.filter((g) => g.id !== restored.id)]);
              break;
            case 'BUSINESS':
              setBusinesses((prev) => [restored, ...prev.filter((b) => b.id !== restored.id)]);
              break;
            case 'CONTACT':
              setContacts((prev) => [restored, ...prev.filter((c) => c.id !== restored.id)]);
              break;
            case 'SOCIAL_POST': {
              const nextPosts = [restored, ...socialPostsRef.current.filter((p) => p.id !== restored.id)];
              socialPostsRef.current = nextPosts;
              setSocialPosts(nextPosts);
              savePermanentSocialPostsClient(nextPosts);
              break;
            }
            case 'STORY':
              setStories((prev) => [restored, ...prev.filter((s) => s.id !== restored.id)]);
              break;
            case 'DEV_DARSHAN':
              setDevDarshanItems((prev) => [restored, ...prev.filter((d) => d.id !== restored.id)]);
              break;
            case 'HOSPITAL':
              setHospitals((prev) => [restored, ...prev.filter((h) => h.id !== restored.id)]);
              break;
            case 'POLL':
              setPolls((prev) => [restored, ...prev.filter((p) => p.id !== restored.id)]);
              break;
            case 'OPINION':
              setOpinions((prev) => [restored, ...prev.filter((o) => o.id !== restored.id)]);
              break;
            case 'ASSISTANCE':
              setAssistanceRequests((prev) => [restored, ...prev.filter((a) => a.id !== restored.id)]);
              break;
            case 'LOST_FOUND':
              setLostFoundItems((prev) => [restored, ...prev.filter((lf) => lf.id !== restored.id)]);
              break;
            case 'BLOOD_DONOR':
              setBloodDonors((prev) => [restored, ...prev.filter((d) => d.id !== restored.id)]);
              break;
            case 'BLOOD_REQUEST':
              setBloodRequests((prev) => [restored, ...prev.filter((r) => r.id !== restored.id)]);
              break;
            case 'CAMPAIGN':
              setCampaigns((prev) => [restored, ...prev.filter((c) => c.id !== restored.id)]);
              break;
            case 'MEMBER':
              setSansthaMembers((prev) => [restored, ...prev.filter((m) => m.id !== restored.id)]);
              break;
            case 'AVASHYAKTA':
              setAvashyaktaList((prev) => [restored, ...prev.filter((a) => a.id !== restored.id)]);
              break;
            case 'TRANSPORT':
              setTransportItems((prev) => [restored, ...prev.filter((t) => t.id !== restored.id)]);
              break;
            case 'NEWSPAPER':
              setNewspapers((prev) => [restored, ...prev.filter((n) => n.id !== restored.id)]);
              break;
            default:
              break;
          }
        }

        // Sync full live snapshot so secondary modules (rentals, mandi, custom sections, promoters, etc.) refresh immediately
        syncLiveSnapshotFromServer();
        fetchNotificationsAndStories(currentUser);

        return { success: true, message: data.message || 'सफलतापूर्वक रीस्टोर कर दिया गया!' };
      }
      return { success: false, message: data.message || 'रीस्टोर विफल हुआ' };
    } catch (err: any) {
      return { success: false, message: err.message || 'सर्वर संपर्क त्रुटि' };
    }
  };

  const handleSubmitLostFound = async (data: any): Promise<LostFoundItem | void> => {
    markLocalAdminLock('lostFound');
    const enrichedData = {
      ...data,
      isAdmin: isSuperAdmin || canAccessAdminConsole,
      isSuperAdmin,
      authorUserId: currentUser?.id,
      authorUsername: currentUser?.username,
      authorMobile: currentUser?.mobile || data.contactNumber,
    };
    try {
      const res = await fetch('/api/lost-found', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedData),
      });
      const json = await res.json();
      if (json.success && json.item) {
        setLostFoundItems([json.item, ...lostFoundItems]);
        setLostFoundItemId(json.item.id);
        fetchNotificationsAndStories();
        return json.item;
      }
    } catch {}
    const newLF: LostFoundItem = {
      id: `lf-${Date.now()}`,
      ...enrichedData,
      contactName: data.contactName || 'नागरिक',
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    setLostFoundItems([newLF, ...lostFoundItems]);
    setLostFoundItemId(newLF.id);
    return newLF;
  };

  const handleUpdateLostFound = async (id: string, data: Partial<LostFoundItem>) => {
    const target = lostFoundItems.find((lf) => lf.id === id);
    const lfPerms = getSectionPerms('lost-found');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !lfPerms.canEdit && !isOwner) return;
    markLocalAdminLock('lostFound');
    try {
      const res = await fetch(`/api/lost-found/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.item) {
        setLostFoundItems((prev) => prev.map((lf) => (lf.id === id ? json.item : lf)));
        return;
      }
    } catch {}
    setLostFoundItems((prev) => prev.map((lf) => (lf.id === id ? { ...lf, ...data } : lf)));
  };

  const handleDeleteLostFound = async (id: string) => {
    const target = lostFoundItems.find((lf) => lf.id === id);
    const lfPerms = getSectionPerms('lost-found');
    const isOwner = Boolean(
      target &&
        isCurrentUserCreator({
          authorUserId: target.authorUserId,
          authorMobile: target.authorMobile,
          contactNumber: target.contactNumber,
          authorUsername: target.authorUsername,
        })
    );
    if (!isSuperAdmin && !canAccessAdminConsole && !lfPerms.canDelete && !isOwner) return;
    markLocalAdminLock('lostFound');
    markIdsPermanentlyDeleted(id);
    setLostFoundItems((prev) => prev.filter((lf) => lf.id !== id));
    try {
      await fetch(`/api/lost-found/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Mandi Bhav & Notice Handlers
  const handleUpdateMandiNotice = async (notice: string) => {
    markLocalAdminLock('mandi');
    try {
      const res = await fetch('/api/mandi-bhav/notice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notice }),
      });
      const data = await res.json();
      if (data.success && data.notice) {
        setMandiNotice(data.notice);
        if (data.lastSync) setMandiLastSync(data.lastSync);
        if (data.historyByDate) setMandiHistoryByDate(data.historyByDate);
      }
    } catch {
      setMandiNotice(notice);
    }
  };

  const handleUpdateMandiRate = async (rateData: Partial<MandiBhavItem> & { date?: string }) => {
    markLocalAdminLock('mandi');
    try {
      const res = await fetch('/api/mandi-bhav/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rateData),
      });
      const data = await res.json();
      if (data.success && data.mandiBhav) {
        setMandiBhav(data.mandiBhav);
        if (data.lastSync) setMandiLastSync(data.lastSync);
        if (data.historyByDate) setMandiHistoryByDate(data.historyByDate);
      }
    } catch {
      setMandiBhav((prev) => {
        const idx = prev.findIndex((p) => p.commodity === rateData.commodity);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], ...rateData } as MandiBhavItem;
          return copy;
        }
        return [...prev, rateData as MandiBhavItem];
      });
    }
  };

  const handlePublishDailyMandi = async (payload: {
    date: string;
    rates: MandiBhavItem[];
    notice?: string;
    updatedBy?: string;
  }) => {
    markLocalAdminLock('mandi');
    const res = await fetch('/api/mandi-bhav/daily-publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'मंडी भाव सहेजने में त्रुटि आई।');
    }
    if (Array.isArray(data.mandiBhav)) setMandiBhav(data.mandiBhav);
    if (typeof data.notice === 'string') setMandiNotice(data.notice);
    if (typeof data.lastSync === 'string') setMandiLastSync(data.lastSync);
    if (data.historyByDate && typeof data.historyByDate === 'object') {
      setMandiHistoryByDate(data.historyByDate);
    }
  };

  const handleAddMandiItem = async (itemData: {
    commodity: string;
    variety?: string;
    minPrice: number;
    modalPrice: number;
    maxPrice: number;
    trend?: 'UP' | 'DOWN' | 'STABLE';
    date?: string;
  }) => {
    markLocalAdminLock('mandi');
    const res = await fetch('/api/mandi-bhav/add-item', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-user-id': String(currentUser?.id || (isSuperAdmin ? 'super-admin' : '')),
        'x-admin-mobile': String(currentUser?.mobile || ''),
        'x-admin-email': String(currentUser?.email || ''),
        'x-admin-username': String(currentUser?.username || ''),
      },
      body: JSON.stringify(itemData),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'नया मंडी आइटम जोड़ने में त्रुटि आई।');
    }
    if (Array.isArray(data.mandiBhav)) setMandiBhav(data.mandiBhav);
    if (typeof data.notice === 'string') setMandiNotice(data.notice);
    if (typeof data.lastSync === 'string') setMandiLastSync(data.lastSync);
    if (data.historyByDate && typeof data.historyByDate === 'object') {
      setMandiHistoryByDate(data.historyByDate);
    }
  };

  const handleDeleteMandiItem = async (id: string, date?: string) => {
    markLocalAdminLock('mandi');
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await fetch(`/api/mandi-bhav/item/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
      headers: {
        'x-admin-user-id': String(currentUser?.id || (isSuperAdmin ? 'super-admin' : '')),
        'x-admin-mobile': String(currentUser?.mobile || ''),
        'x-admin-email': String(currentUser?.email || ''),
        'x-admin-username': String(currentUser?.username || ''),
      },
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || 'मंडी आइटम हटाने में त्रुटि आई।');
    }
    if (Array.isArray(data.mandiBhav)) setMandiBhav(data.mandiBhav);
    if (typeof data.notice === 'string') setMandiNotice(data.notice);
    if (typeof data.lastSync === 'string') setMandiLastSync(data.lastSync);
    if (data.historyByDate && typeof data.historyByDate === 'object') {
      setMandiHistoryByDate(data.historyByDate);
    }
  };

  const handleAutoRefreshMandi = async () => {
    try {
      const res = await fetch('/api/mandi-bhav/auto-refresh', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (data.mandiBhav) setMandiBhav(data.mandiBhav);
        if (data.notice) setMandiNotice(data.notice);
        if (data.lastSync) setMandiLastSync(data.lastSync);
        if (data.historyByDate) setMandiHistoryByDate(data.historyByDate);
      }
    } catch (err) {
      console.warn('Mandi auto refresh failed', err);
    }
  };

  // Facebook-Style Unlimited Friend Requests & Mobile Profile Search
  const isAnyAdminUser = (userObj: User | null = currentUser) =>
    Boolean(
      isSuperAdmin ||
        canAccessAdminConsole ||
        (userObj?.role && userObj.role !== 'CITIZEN') ||
        userObj?.promotion?.isPromoted ||
        userObj?.promotion?.canAccessAdminPanel
    );

  const fetchFriendshipState = async (userObj: User | null = currentUser) => {
    if (!userObj || (!userObj.id && !userObj.mobile)) {
      setFriendshipState({ friends: [], incomingRequests: [], outgoingRequests: [] });
      return;
    }
    try {
      const params = new URLSearchParams();
      if (userObj.id) params.set('userId', userObj.id);
      if (userObj.mobile) params.set('mobile', userObj.mobile);
      if (isAnyAdminUser(userObj)) params.set('isAdmin', 'true');
      const res = await fetch(`/api/friends/state?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          setFriendshipState({
            friends: Array.isArray(data.friends) ? data.friends : [],
            incomingRequests: Array.isArray(data.incomingRequests) ? data.incomingRequests : [],
            outgoingRequests: Array.isArray(data.outgoingRequests) ? data.outgoingRequests : [],
          });
        }
      }
    } catch {}
  };

  useEffect(() => {
    fetchFriendshipState(currentUser);
  }, [currentUser?.id, currentUser?.mobile]);

  const handleOpenFriendsModal = (tab: 'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT' = 'SEARCH') => {
    setFriendsModalInitialTab(tab);
    setShowFriendsModal(true);
    fetchFriendshipState(currentUser);
  };

  const handleSendFriendRequest = async (target: {
    toUserId: string;
    toName: string;
    toMobile: string;
    toUsername?: string;
    toAvatarUrl?: string;
    toWardLocality?: string;
  }) => {
    if (!currentUser) {
      handleOpenAuth('SIGNIN');
      return;
    }
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromUserId: currentUser.id,
        fromName: currentUser.fullName,
        fromMobile: currentUser.mobile,
        fromUsername: currentUser.username,
        fromAvatarUrl: currentUser.avatarUrl,
        fromWardLocality: currentUser.wardLocality,
        isAdmin: isAnyAdminUser(currentUser),
        ...target,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.state) {
        setFriendshipState(data.state);
      } else {
        await fetchFriendshipState(currentUser);
      }
    }
  };

  const handleRespondFriendRequest = async (
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'CANCEL'
  ) => {
    if (!currentUser) return;
    const res = await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestId,
        action,
        actorUserId: currentUser.id,
        actorMobile: currentUser.mobile,
        isAdmin: isAnyAdminUser(currentUser),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.state) {
        setFriendshipState(data.state);
      } else {
        await fetchFriendshipState(currentUser);
      }
    }
  };

  const handleUnfriend = async (targetUserId: string, targetMobile: string) => {
    if (!currentUser) return;
    const res = await fetch('/api/friends/unfriend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actorUserId: currentUser.id,
        actorMobile: currentUser.mobile,
        targetUserId,
        targetMobile,
        isAdmin: isAnyAdminUser(currentUser),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.state) {
        setFriendshipState(data.state);
      } else {
        await fetchFriendshipState(currentUser);
      }
    }
  };

  // Social Community Feed Handlers
  const handleCreateSocialPost = async (postData: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
    mediaUrl?: string;
    mediaUrls?: string[];
    visibility?: 'PUBLIC' | 'PRIVATE';
  }) => {
    const authorName = currentUser ? currentUser.fullName : 'बड़नगर नागरिक';
    const authorUsername = currentUser?.username;
    const authorMobile = currentUser ? currentUser.mobile : undefined;
    const authorAvatar = currentUser?.avatarUrl;
    const wardLocality = currentUser ? currentUser.wardLocality.split('(')[0].trim() : 'बड़नगर';

    const postId = `post-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nowIso = new Date().toISOString();

    const normalizedMediaUrls =
      Array.isArray(postData.mediaUrls) && postData.mediaUrls.length > 0
        ? postData.mediaUrls.slice(0, 5)
        : postData.mediaUrl && postData.mediaType !== 'VIDEO'
          ? [postData.mediaUrl]
          : undefined;

    const optimisticPost: SocialPost = {
      id: postId,
      authorUserId: currentUser?.id,
      authorName: authorName.trim(),
      authorUsername: authorUsername ? authorUsername.replace(/^@+/, '') : undefined,
      authorMobile: authorMobile || '',
      authorAvatar,
      wardLocality,
      content: (postData.content || '').trim(),
      mediaType: postData.mediaType || (postData.mediaUrl ? 'IMAGE' : 'TEXT'),
      mediaUrl: postData.mediaUrl || normalizedMediaUrls?.[0] || undefined,
      mediaUrls: normalizedMediaUrls,
      visibility: postData.visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
      likes: 0,
      likedBy: [],
      comments: [],
      isVerifiedCitizen: Boolean(authorMobile || isSuperAdmin),
      createdAt: nowIso,
    };

    try {
      const res = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: postId,
          createdAt: nowIso,
          authorUserId: currentUser?.id,
          authorName,
          authorUsername,
          authorMobile,
          authorAvatar,
          wardLocality,
          isSuperAdmin: isSuperAdmin || canAccessAdminConsole,
          isAdmin: isSuperAdmin || canAccessAdminConsole,
          ...postData,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (!res.ok || !json.success) {
          if (json.isAdultBlocked) {
            throw new Error(json.message || 'केवल नग्न सामग्री प्रतिबंधित है।');
          }
          throw new Error(json.message || 'पोस्ट प्रकाशित करने में त्रुटि हुई।');
        }
        if (json.post) {
          markLocalAdminLock('socialPosts');
          const nextList = [
            json.post,
            ...socialPostsRef.current.filter((p) => p.id !== json.post.id && p.id !== postId),
          ];
          socialPostsRef.current = nextList;
          setSocialPosts(nextList);
          setSelectedPostId(json.post.id);
          savePermanentSocialPostsClient(nextList);
          syncSocialPostsArchiveToFirestore(nextList, currentUser?.fullName || 'सुपर एडमिन');
          fetchNotificationsAndStories();
          return json.post as SocialPost;
        }
      }
    } catch (err: any) {
      if (err?.message?.includes('नग्न') || err?.message?.includes('सामग्री अस्वीकृत')) {
        throw err;
      }
    }

    // Fallback for very large video/image payloads: save permanently to IndexedDB + localStorage + sync
    markLocalAdminLock('socialPosts');
    const nextFallback = [
      optimisticPost,
      ...socialPostsRef.current.filter((p) => p.id !== postId),
    ];
    socialPostsRef.current = nextFallback;
    setSocialPosts(nextFallback);
    setSelectedPostId(optimisticPost.id);
    savePermanentSocialPostsClient(nextFallback);
    try {
      await fetch('/api/social/posts/sync-permanent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: [optimisticPost] }),
      });
    } catch {}
    return optimisticPost;
  };

  const handleLikeSocialPost = async (postId: string, reaction?: PostReactionType) => {
    const userMobile = currentUser ? currentUser.mobile : 'guest';
    const userName = currentUser ? currentUser.fullName : 'बड़नगर नागरिक';
    const nextList = socialPostsRef.current.map((p) => {
      if (p.id === postId) {
        const liked = Boolean(p.likedBy?.includes(userMobile));
        const prevReactions: Record<string, PostReactionType> = { ...(p.reactions || {}) };
        const prevReaction = prevReactions[userMobile] || (liked ? 'LIKE' : undefined);

        if (liked) {
          if (reaction && reaction !== prevReaction) {
            // Switching from one reaction to another (e.g. Like -> Love)
            prevReactions[userMobile] = reaction;
            return {
              ...p,
              reactions: prevReactions,
            };
          } else {
            // Toggling off the reaction/like
            delete prevReactions[userMobile];
            return {
              ...p,
              likes: Math.max(0, p.likes - 1),
              likedBy: p.likedBy?.filter((m) => m !== userMobile),
              reactions: prevReactions,
            };
          }
        } else {
          // Adding a new reaction (default LIKE if none specified)
          const chosenReaction: PostReactionType = reaction || 'LIKE';
          prevReactions[userMobile] = chosenReaction;
          return {
            ...p,
            likes: p.likes + 1,
            likedBy: [...(p.likedBy || []), userMobile],
            reactions: prevReactions,
          };
        }
      }
      return p;
    });
    socialPostsRef.current = nextList;
    setSocialPosts(nextList);
    savePermanentSocialPostsClient(nextList);
    try {
      await fetch(`/api/social/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMobile, userName, reaction }),
      });
      fetchNotificationsAndStories();
    } catch {}
  };

  const handleCommentSocialPost = async (postId: string, content: string) => {
    const authorName = currentUser ? currentUser.fullName : 'नागरिक';
    const authorUsername = currentUser?.username;
    const authorMobile = currentUser?.mobile;
    const authorUserId = currentUser?.id;
    const res = await fetch(`/api/social/posts/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorName,
        authorUsername,
        authorMobile,
        authorUserId,
        content,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'टिप्पणी असफल रही।');
    }
    if (data.comment) {
      const nextList = socialPostsRef.current.map((p) => {
        if (p.id === postId) {
          return { ...p, comments: [...(p.comments || []), data.comment] };
        }
        return p;
      });
      socialPostsRef.current = nextList;
      setSocialPosts(nextList);
      savePermanentSocialPostsClient(nextList);
    }
    fetchNotificationsAndStories();
  };

  const handleDeleteSocialPost = async (postId: string) => {
    const targetPost = socialPostsRef.current.find((p) => p.id === postId);
    const cleanUMob = normalizeMobile10Client(currentUser?.mobile);
    const isPostOwner = Boolean(
      currentUser &&
        targetPost &&
        ((targetPost.authorUserId &&
          currentUser.id &&
          targetPost.authorUserId === currentUser.id) ||
          (cleanUMob.length === 10 &&
            normalizeMobile10Client(targetPost.authorMobile) === cleanUMob) ||
          (targetPost.authorUsername &&
            currentUser.username &&
            targetPost.authorUsername.replace(/^@+/, '').toLowerCase() ===
              currentUser.username.replace(/^@+/, '').toLowerCase()))
    );
    const homePerms = getSectionPerms('home');
    const isAdminActor = Boolean(isSuperAdmin || canAccessAdminConsole || homePerms.canDelete);
    const canDelete = Boolean(isAdminActor || isPostOwner);
    if (!canDelete) return;

    try {
      const res = await fetch(`/api/social/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actorUserId: currentUser?.id,
          actorEmail: currentUser?.email,
          actorUsername: currentUser?.username,
          actorMobile: currentUser?.mobile,
          actorName: currentUser?.fullName,
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role,
          adminEmail: currentUser?.email,
          adminUsername: currentUser?.username,
          adminMobile: currentUser?.mobile,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        // Server rejected unauthorized delete — do NOT remove post locally!
        return;
      }
      markLocalAdminLock('socialPosts');
      markIdsPermanentlyDeleted(postId);
      const next = Array.isArray(data.posts)
        ? data.posts
        : socialPostsRef.current.filter((p) => p.id !== postId);
      socialPostsRef.current = next;
      setSocialPosts(next);
      savePermanentSocialPostsClient(next);
      syncSocialPostsArchiveToFirestore(next, currentUser?.fullName || 'सुपर एडमिन');
      if (selectedPostId === postId) {
        setSelectedPostId(undefined);
      }
    } catch {}
  };

  // Saved Posts (सहेजी गई पोस्ट) State & Handler
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('bn_saved_post_ids');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {}
    return [];
  });

  const handleToggleSaveSocialPost = async (postId: string) => {
    const userKey = currentUser?.id || currentUser?.mobile || 'guest';
    setSavedPostIds((prev) => {
      const exists = prev.includes(postId);
      const next = exists ? prev.filter((id) => id !== postId) : [postId, ...prev];
      try {
        localStorage.setItem('bn_saved_post_ids', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/social/posts/${postId}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userKey }),
      });
    } catch {}
  };

  const handleTogglePinSocialPost = async (
    postId: string,
    options?: { durationHours?: number | null; durationLabel?: string; unpin?: boolean }
  ) => {
    markLocalAdminLock('socialPosts');
    const nowIso = new Date().toISOString();
    const nextList = socialPostsRef.current.map((p) => {
      if (p.id !== postId) return p;
      const shouldPin =
        options?.unpin === true
          ? false
          : options?.durationHours !== undefined || options?.durationLabel
            ? true
            : !p.isPinned;
      if (!shouldPin) {
        return {
          ...p,
          isPinned: false,
          pinnedAt: undefined,
          pinnedUntil: undefined,
          pinDurationLabel: undefined,
          pinnedDurationLabel: undefined,
          updatedAt: nowIso,
        };
      }
      const hours = Number(options?.durationHours);
      const pinnedUntil =
        Number.isFinite(hours) && hours > 0
          ? new Date(Date.now() + hours * 3600 * 1000).toISOString()
          : undefined;
      const label = options?.durationLabel || (pinnedUntil ? `${hours} घंटे` : 'स्थायी (Permanent)');
      return {
        ...p,
        isPinned: true,
        pinnedAt: nowIso,
        pinnedUntil,
        pinDurationLabel: label,
        pinnedDurationLabel: label,
        updatedAt: nowIso,
      };
    });
    socialPostsRef.current = nextList;
    setSocialPosts(nextList);
    savePermanentSocialPostsClient(nextList);
    try {
      const res = await fetch(`/api/social/posts/${postId}/pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options || {}),
      });
      if (res.ok) {
        const resData = await res.json();
        if (resData?.post) {
          const confirmed = socialPostsRef.current.map((p) =>
            p.id === postId ? { ...p, ...resData.post } : p
          );
          socialPostsRef.current = confirmed;
          setSocialPosts(confirmed);
          savePermanentSocialPostsClient(confirmed);
        }
      }
    } catch {}
  };

  const handleReportSocialPost = async (postId: string, reason: string, details?: string) => {
    try {
      await fetch(`/api/social/posts/${postId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason,
          details,
          reporterName: currentUser?.fullName || 'जागरूक नागरिक',
          reporterMobile: currentUser?.mobile || '',
        }),
      });
      fetchNotificationsAndStories();
    } catch {}
  };

  const handleShareBusinessToSocialPost = async (biz: BusinessListing) => {
    const bizImg =
      biz.imageUrl ||
      biz.images?.[0] ||
      biz.products?.[0]?.imageUrl ||
      biz.products?.[0]?.images?.[0] ||
      undefined;
    const content = `🏪 बड़नगर स्थानीय बाजार प्रतिष्ठान:\n*${biz.businessName}* (${biz.category})\n👤 संचालक: ${biz.ownerName}\n📍 पता: ${biz.address}\n📞 संपर्क: ${biz.contactNumber}${
      biz.description ? `\n✨ विवरण: ${biz.description}` : ''
    }\n#बड़नगर_बाजार #HumBarnagarWale`;
    await handleCreateSocialPost({
      content,
      mediaType: bizImg ? 'IMAGE' : 'TEXT',
      mediaUrl: bizImg,
      mediaUrls: bizImg ? [bizImg] : undefined,
    });
    setCurrentTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Customizable Footer Social Media Links Config State & Sync
  const [footerSocialConfig, setFooterSocialConfig] = useState<FooterSocialConfig>(() => {
    try {
      const saved = localStorage.getItem('bn_footer_social_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          Number(parsed.schemaVersion || 0) >= FOOTER_SOCIAL_SCHEMA_VERSION &&
          Array.isArray(parsed.links) &&
          parsed.links.length > 0
        ) {
          return parsed;
        }
      }
      // Replace any older pre-v2 cached social links with the official v2 links immediately
      localStorage.setItem('bn_footer_social_config', JSON.stringify(DEFAULT_FOOTER_SOCIAL_CONFIG));
    } catch {}
    return DEFAULT_FOOTER_SOCIAL_CONFIG;
  });
  const footerSocialConfigRef = React.useRef<FooterSocialConfig & { isCustomized?: boolean }>(
    footerSocialConfig
  );
  footerSocialConfigRef.current = footerSocialConfig;

  // Editable Legal Pages Config (Privacy Policy, Terms & Conditions, Disclaimer)
  const [legalPagesConfig, setLegalPagesConfig] = useState<LegalPagesConfig>(() => {
    try {
      const saved = localStorage.getItem('bn_legal_pages_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.privacy || parsed.terms || parsed.disclaimer)) {
          return {
            ...DEFAULT_LEGAL_PAGES_CONFIG,
            ...parsed,
          };
        }
      }
    } catch {}
    return DEFAULT_LEGAL_PAGES_CONFIG;
  });
  const legalPagesConfigRef = React.useRef<LegalPagesConfig>(legalPagesConfig);
  legalPagesConfigRef.current = legalPagesConfig;

  useEffect(() => {
    let active = true;
    fetch('/api/legal-pages')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.config) return;
        const merged: LegalPagesConfig = {
          ...DEFAULT_LEGAL_PAGES_CONFIG,
          ...data.config,
          isCustomized: true,
        };
        legalPagesConfigRef.current = merged;
        setLegalPagesConfig(merged);
        try {
          localStorage.setItem('bn_legal_pages_config_v1', JSON.stringify(merged));
        } catch {}
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Customizable Website Ad Image Banners Config State & Sync
  const [adBannersConfig, setAdBannersConfig] = useState<AdBannersConfig>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_ad_banners_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.items)) {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_AD_BANNERS_CONFIG;
  });
  const adBannersConfigRef = React.useRef<AdBannersConfig>(adBannersConfig);
  adBannersConfigRef.current = adBannersConfig;

  const [accountBlockedNotice, setAccountBlockedNotice] = useState<string | null>(null);

  const MANDATORY_DELETED_USERS: UserModerationConfig['deletedUsers'] = [
    {
      mobile: '8770533925',
      fullName: 'हटाया गया यूजर',
      deletedAt: '2026-11-18T11:38:00.000Z',
      deletedBy: 'सुपर एडमिन',
    },
  ];

  const mergeMandatoryDeletedUsersClient = (
    list: UserModerationConfig['deletedUsers']
  ): UserModerationConfig['deletedUsers'] => {
    const merged = Array.isArray(list) ? [...list] : [];
    for (const reqRec of MANDATORY_DELETED_USERS) {
      const reqMob = String(reqRec.mobile || '').replace(/\D/g, '');
      const exists = merged.some(
        (rec) => reqMob && String(rec.mobile || '').replace(/\D/g, '') === reqMob
      );
      if (!exists) {
        merged.push(reqRec);
      }
    }
    return merged;
  };

  const [userModerationConfig, setUserModerationConfig] = useState<UserModerationConfig>(() => {
    try {
      const saved = localStorage.getItem('bn_permanent_user_moderation_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            bannedUsers: Array.isArray(parsed.bannedUsers) ? parsed.bannedUsers : [],
            deletedUsers: mergeMandatoryDeletedUsersClient(
              Array.isArray(parsed.deletedUsers) ? parsed.deletedUsers : []
            ),
            isCustomized: true,
            updatedAt: parsed.updatedAt || '2026-11-18T11:38:00.000Z',
            updatedBy: parsed.updatedBy || 'सुपर एडमिन',
          };
        }
      }
    } catch {}
    return {
      bannedUsers: [],
      deletedUsers: mergeMandatoryDeletedUsersClient([]),
      isCustomized: true,
      updatedAt: '2026-11-18T11:38:00.000Z',
      updatedBy: 'सुपर एडमिन',
    };
  });
  const userModerationConfigRef = React.useRef<UserModerationConfig>(userModerationConfig);
  userModerationConfigRef.current = userModerationConfig;

  const doesModerationRecordMatchUser = (
    rec: { userId?: string; mobile?: string; username?: string; email?: string },
    userObj: { id?: string; mobile?: string; username?: string; email?: string }
  ): boolean => {
    if (rec.userId && userObj.id && rec.userId === userObj.id) return true;
    const recM = String(rec.mobile || '').replace(/\D/g, '');
    const uM = String(userObj.mobile || '').replace(/\D/g, '');
    if (recM && uM && recM === uM) return true;
    const recU = String(rec.username || '').trim().replace(/^@+/, '').toLowerCase();
    const uU = String(userObj.username || '').trim().replace(/^@+/, '').toLowerCase();
    if (recU && uU && recU === uU) return true;
    const recE = String(rec.email || '').trim().toLowerCase();
    const uE = String(userObj.email || '').trim().toLowerCase();
    if (recE && uE && recE === uE) return true;
    return false;
  };

  const applyNormalizedUserModerationClient = (
    nextMod: UserModerationConfig,
    explicitLockTs?: number
  ) => {
    const cleanMod: UserModerationConfig = {
      bannedUsers: Array.isArray(nextMod.bannedUsers) ? nextMod.bannedUsers : [],
      deletedUsers: mergeMandatoryDeletedUsersClient(
        Array.isArray(nextMod.deletedUsers) ? nextMod.deletedUsers : []
      ),
      isCustomized: nextMod.isCustomized !== undefined ? Boolean(nextMod.isCustomized) : true,
      updatedAt: nextMod.updatedAt || new Date().toISOString(),
      updatedBy: nextMod.updatedBy || 'सुपर एडमिन',
    };
    userModerationConfigRef.current = cleanMod;
    setUserModerationConfig(cleanMod);
    try {
      localStorage.setItem('bn_permanent_user_moderation_v1', JSON.stringify(cleanMod));
      if (explicitLockTs && explicitLockTs > 0) {
        const locks = getLocalAdminLocks();
        locks.userModeration = explicitLockTs;
        localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(locks));
      }
      // Prune deleted users (created at or before deletion time / matching deleted userId) and sync ban state
      const doesDeletedRecordApplyToUser = (
        rec: { userId?: string; mobile?: string; username?: string; email?: string; deletedAt?: string },
        userObj: { id?: string; mobile?: string; username?: string; email?: string; createdAt?: string }
      ): boolean => {
        if (!doesModerationRecordMatchUser(rec, userObj)) return false;
        if (rec.userId && userObj.id && rec.userId === userObj.id) return true;
        const delMs = rec.deletedAt ? new Date(rec.deletedAt).getTime() : 0;
        const userMs = userObj.createdAt ? new Date(userObj.createdAt).getTime() : 0;
        if (userMs > 0 && delMs > 0 && userMs > delMs) {
          return false;
        }
        return true;
      };

      const cachedUsers: User[] = JSON.parse(localStorage.getItem('bn_registered_users') || '[]');
      if (Array.isArray(cachedUsers) && cachedUsers.length > 0) {
        const filtered = cachedUsers
          .filter(
            (u) =>
              isSuperAdminEmailClient(u.email) ||
              u.id === 'adm-super-1' ||
              !cleanMod.deletedUsers.some((del) => doesDeletedRecordApplyToUser(del, u))
          )
          .map((u) => {
            if (isSuperAdminEmailClient(u.email) || u.id === 'adm-super-1') return u;
            const banMatch = cleanMod.bannedUsers.find((b) => doesModerationRecordMatchUser(b, u));
            return {
              ...u,
              isBanned: Boolean(banMatch),
              bannedAt: banMatch?.bannedAt,
              bannedReason: banMatch?.reason,
              bannedBy: banMatch?.bannedBy,
            };
          });
        localStorage.setItem('bn_registered_users', JSON.stringify(filtered));
      }
    } catch {}
  };

  useEffect(() => {
    applyNormalizedUserModerationClient(userModerationConfigRef.current);
  }, []);

  // Immediately sign out currentUser if Admin has banned or deleted their ID
  useEffect(() => {
    if (!currentUser) return;
    const isProtectedAdmin =
      isSuperAdminEmailClient(currentUser.email) ||
      currentUser.id === 'adm-super-1' ||
      currentUser.id === 'adm-super-hemant' ||
      currentUser.mobile === '9999900001' ||
      currentUser.username?.toLowerCase() === 'humbarnagarwale';
    if (isProtectedAdmin) return;

    const deletedMatch = (userModerationConfig.deletedUsers || []).find((d) => {
      if (!doesModerationRecordMatchUser(d, currentUser)) return false;
      if (d.userId && currentUser.id && d.userId === currentUser.id) return true;
      const delMs = d.deletedAt ? new Date(d.deletedAt).getTime() : 0;
      const userMs = currentUser.createdAt ? new Date(currentUser.createdAt).getTime() : 0;
      if (userMs > 0 && delMs > 0 && userMs > delMs) {
        return false;
      }
      return true;
    });
    if (deletedMatch) {
      setCurrentUser(null);
      setIsAdminMode(false);
      try {
        localStorage.removeItem('bn_current_user');
      } catch {}
      setAccountBlockedNotice('आपकी यूजर ID एडमिन द्वारा स्थायी रूप से डिलीट कर दी गई है।');
      return;
    }

    const bannedMatch = (userModerationConfig.bannedUsers || []).find((b) =>
      doesModerationRecordMatchUser(b, currentUser)
    );
    if (bannedMatch || currentUser.isBanned) {
      const reasonText = bannedMatch?.reason || currentUser.bannedReason;
      setCurrentUser(null);
      setIsAdminMode(false);
      try {
        localStorage.removeItem('bn_current_user');
      } catch {}
      setAccountBlockedNotice(
        `आपकी यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है।${reasonText ? ` कारण: ${reasonText}` : ''}`
      );
    }
  }, [currentUser, userModerationConfig]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (
        fbUser &&
        fbUser.emailVerified &&
        String(fbUser.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
      ) {
        try {
          const cloud = await loadAllAdminSettingsFromFirestore();
          const locks = getLocalAdminLocks();
          const actorName = currentUser?.fullName || fbUser.displayName || 'सुपर एडमिन';
          if (
            layoutOrderMetaRef.current.isCustomized &&
            (!cloud.layoutOrder?.isCustomized ||
              Number(locks.layoutOrder || 0) > Number(cloud.layoutOrder?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'layoutOrder',
              { ...layoutOrderRef.current, ...layoutOrderMetaRef.current },
              actorName,
              Number(locks.layoutOrder || Date.now()),
              true
            );
          }
          if (
            sectionArchitectureRef.current.isCustomized &&
            (!cloud.sectionArchitecture?.isCustomized ||
              Number(locks.sectionArchitecture || 0) >
                Number(cloud.sectionArchitecture?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'sectionArchitecture',
              sectionArchitectureRef.current,
              actorName,
              Number(locks.sectionArchitecture || Date.now()),
              true
            );
          }
          if (
            aboutSansthaRef.current.isCustomized &&
            (!cloud.aboutSanstha?.isCustomized ||
              Number(locks.aboutSanstha || 0) > Number(cloud.aboutSanstha?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'aboutSanstha',
              aboutSansthaRef.current,
              actorName,
              Number(locks.aboutSanstha || Date.now()),
              true
            );
          }
          if (
            membershipRulesRef.current.isCustomized &&
            (!cloud.membershipRules?.isCustomized ||
              Number(locks.membershipRules || 0) > Number(cloud.membershipRules?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'membershipRules',
              membershipRulesRef.current,
              actorName,
              Number(locks.membershipRules || Date.now()),
              true
            );
          }
          const localFooterVer = Number((footerSocialConfigRef.current as any)?.schemaVersion || 0);
          const cloudFooterVer = Number(cloud.footerSocialConfig?.payload?.schemaVersion || 0);
          if (
            localFooterVer >= FOOTER_SOCIAL_SCHEMA_VERSION &&
            (cloudFooterVer < FOOTER_SOCIAL_SCHEMA_VERSION ||
              ((footerSocialConfigRef.current as any)?.isCustomized &&
                (!cloud.footerSocialConfig?.isCustomized ||
                  Number(locks.footerSocial || 0) > Number(cloud.footerSocialConfig?.updatedAtMs || 0))))
          ) {
            saveAdminSettingToFirestore(
              'footerSocialConfig',
              {
                ...footerSocialConfigRef.current,
                schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
              },
              actorName,
              Math.max(Number(locks.footerSocial || 0), Date.now()),
              true
            );
          }
          if (
            adBannersConfigRef.current.isCustomized &&
            (!cloud.adBanners?.isCustomized ||
              Number(locks.adBanners || 0) > Number(cloud.adBanners?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'adBanners',
              adBannersConfigRef.current,
              actorName,
              Number(locks.adBanners || Date.now()),
              true
            );
          }
          if (
            userModerationConfigRef.current.isCustomized &&
            (!cloud.userModeration?.isCustomized ||
              Number(locks.userModeration || 0) > Number(cloud.userModeration?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'userModeration',
              userModerationConfigRef.current,
              actorName,
              Number(locks.userModeration || Date.now()),
              true
            );
          }
          if (deletedPostIdsRef.current.length > 0 && !cloud.deletedIds) {
            saveAdminSettingToFirestore(
              'deletedIds',
              deletedPostIdsRef.current,
              actorName,
              Date.now(),
              true
            );
          }
          const hasCustomTransportItems = transportItemsRef.current.some((t) =>
            String(t.id).startsWith('tr-')
          );
          if (
            (Number(locks.transport || 0) > 0 || hasCustomTransportItems) &&
            (!cloud.transportItems?.isCustomized ||
              Number(locks.transport || 0) > Number(cloud.transportItems?.updatedAtMs || 0))
          ) {
            saveAdminSettingToFirestore(
              'transportItems',
              transportItemsRef.current,
              actorName,
              Number(locks.transport || Date.now()),
              true
            );
          }
          if (socialPostsRef.current.length > 0) {
            syncSocialPostsArchiveToFirestore(socialPostsRef.current, actorName);
          }
        } catch {}
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    fetch('/api/footer-social-links')
      .then((r) => r.json())
      .then((data) => {
        if (
          data?.success &&
          data.config &&
          Number(data.config.schemaVersion || 0) >= FOOTER_SOCIAL_SCHEMA_VERSION &&
          Array.isArray(data.config.links) &&
          data.config.links.length > 0
        ) {
          const localFs = footerSocialConfigRef.current as any;
          const serverFs = data.config;
          const localVer = Number(localFs?.schemaVersion || 0);
          const localCust =
            localVer >= FOOTER_SOCIAL_SCHEMA_VERSION && Boolean(localFs?.isCustomized);
          const serverCust = Boolean(serverFs?.isCustomized);
          const localTime = localFs?.updatedAt ? new Date(localFs.updatedAt).getTime() : 0;
          const serverTime = serverFs?.updatedAt ? new Date(serverFs.updatedAt).getTime() : 0;

          if (localCust && (!serverCust || localTime > serverTime)) {
            fetch('/api/footer-social-links', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(localFs),
            }).catch(() => {});
            return;
          }

          if (serverCust || !localCust) {
            footerSocialConfigRef.current = serverFs;
            setFooterSocialConfig(serverFs);
            try {
              localStorage.setItem('bn_footer_social_config', JSON.stringify(serverFs));
            } catch {}
          }
        }
      })
      .catch(() => {});

    fetch('/api/ad-banners')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.config && Array.isArray(data.config.items)) {
          const localAds = adBannersConfigRef.current;
          const serverAds = data.config as AdBannersConfig;
          const localCust = Boolean(localAds?.isCustomized);
          const serverCust = Boolean(serverAds?.isCustomized);
          const localTime = localAds?.updatedAt ? new Date(localAds.updatedAt).getTime() : 0;
          const serverTime = serverAds?.updatedAt ? new Date(serverAds.updatedAt).getTime() : 0;

          if (localCust && (!serverCust || localTime > serverTime)) {
            fetch('/api/ad-banners', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(localAds),
            }).catch(() => {});
            return;
          }

          if (serverCust || !localCust) {
            adBannersConfigRef.current = serverAds;
            setAdBannersConfig(serverAds);
            try {
              localStorage.setItem('bn_permanent_ad_banners_v1', JSON.stringify(serverAds));
            } catch {}
          }
        }
      })
      .catch(() => {});

    fetch('/api/admin/users/moderation')
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.moderation && typeof data.moderation === 'object') {
          const localUm = userModerationConfigRef.current;
          const serverUm = data.moderation as UserModerationConfig;
          const localCust = Boolean(localUm.isCustomized);
          const serverCust = Boolean(serverUm.isCustomized);
          const localTime = localUm.updatedAt ? new Date(localUm.updatedAt).getTime() : 0;
          const serverTime = serverUm.updatedAt ? new Date(serverUm.updatedAt).getTime() : 0;

          if (localCust && (!serverCust || localTime > serverTime)) {
            fetch('/api/admin/sync-locked-state', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                collections: { userModeration: localUm },
                lockTimestamps: getLocalAdminLocks(),
              }),
            }).catch(() => {});
            return;
          }
          if (serverCust || !localCust) {
            applyNormalizedUserModerationClient(serverUm);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleUserModerationUpdated = (nextModeration: UserModerationConfig) => {
    markLocalAdminLock('userModeration');
    const enriched: UserModerationConfig = {
      ...nextModeration,
      isCustomized: true,
      updatedAt: nextModeration.updatedAt || new Date().toISOString(),
      updatedBy: currentUser?.fullName || nextModeration.updatedBy || 'सुपर एडमिन',
    };
    applyNormalizedUserModerationClient(enriched);
    saveAdminSettingToFirestore(
      'userModeration',
      enriched,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
  };

  const handleUpdateAdBannersConfig = async (newConfig: AdBannersConfig) => {
    markLocalAdminLock('adBanners');
    const nowIso = new Date().toISOString();
    const enrichedConfig: AdBannersConfig = {
      ...newConfig,
      isCustomized: true,
      updatedAt: nowIso,
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    adBannersConfigRef.current = enrichedConfig;
    setAdBannersConfig(enrichedConfig);
    try {
      localStorage.setItem('bn_permanent_ad_banners_v1', JSON.stringify(enrichedConfig));
    } catch {}
    saveAdminSettingToFirestore(
      'adBanners',
      enrichedConfig,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    try {
      const res = await fetch('/api/ad-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedConfig),
      });
      const data = await res.json();
      if (data?.success && data.config) {
        const confirmed: AdBannersConfig = { ...data.config, isCustomized: true };
        adBannersConfigRef.current = confirmed;
        setAdBannersConfig(confirmed);
        try {
          localStorage.setItem('bn_permanent_ad_banners_v1', JSON.stringify(confirmed));
        } catch {}
      }
    } catch {}
  };

  const handleUpdateFooterSocialConfig = async (newConfig: FooterSocialConfig) => {
    markLocalAdminLock('footerSocial');
    const nowIso = new Date().toISOString();
    const enrichedConfig = {
      ...newConfig,
      schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
      isCustomized: true,
      updatedAt: nowIso,
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    footerSocialConfigRef.current = enrichedConfig;
    setFooterSocialConfig(enrichedConfig);
    try {
      localStorage.setItem('bn_footer_social_config', JSON.stringify(enrichedConfig));
    } catch {}
    saveAdminSettingToFirestore(
      'footerSocialConfig',
      enrichedConfig,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    try {
      const res = await fetch('/api/footer-social-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enrichedConfig),
      });
      const data = await res.json();
      if (data?.success && data.config) {
        const confirmed = {
          ...data.config,
          schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
          isCustomized: true,
        };
        footerSocialConfigRef.current = confirmed;
        setFooterSocialConfig(confirmed);
        try {
          localStorage.setItem('bn_footer_social_config', JSON.stringify(confirmed));
        } catch {}
      }
    } catch {}
  };

  const handleUpdateLegalPagesConfig = async (newConfig: LegalPagesConfig) => {
    markLocalAdminLock('legalPages');
    const nowIso = new Date().toISOString();
    const enriched: LegalPagesConfig = {
      ...DEFAULT_LEGAL_PAGES_CONFIG,
      ...newConfig,
      isCustomized: true,
      updatedAt: nowIso,
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    legalPagesConfigRef.current = enriched;
    setLegalPagesConfig(enriched);
    try {
      localStorage.setItem('bn_legal_pages_config_v1', JSON.stringify(enriched));
    } catch {}
    saveAdminSettingToFirestore(
      'legalPagesConfig',
      enriched,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    const adminHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (currentUser?.id) adminHeaders['x-admin-user-id'] = String(currentUser.id);
    if (currentUser?.mobile) adminHeaders['x-admin-mobile'] = String(currentUser.mobile);
    if (currentUser?.email) adminHeaders['x-admin-email'] = String(currentUser.email);
    if (currentUser?.username) adminHeaders['x-admin-username'] = String(currentUser.username);
    if (!adminHeaders['x-admin-email'] && auth.currentUser?.email) {
      adminHeaders['x-admin-email'] = auth.currentUser.email;
    }

    const res = await fetch('/api/legal-pages', {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify(enriched),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.message || 'कानूनी पेज सहेजने की अनुमति नहीं मिली।');
    }
    if (data?.success && data.config) {
      const confirmed: LegalPagesConfig = {
        ...DEFAULT_LEGAL_PAGES_CONFIG,
        ...data.config,
        isCustomized: true,
      };
      legalPagesConfigRef.current = confirmed;
      setLegalPagesConfig(confirmed);
      try {
        localStorage.setItem('bn_legal_pages_config_v1', JSON.stringify(confirmed));
      } catch {}
    }
  };

  const handleUpdateSocialPost = async (
    postId: string,
    data: {
      content: string;
      mediaType?: 'TEXT' | 'IMAGE' | 'VIDEO';
      mediaUrl?: string;
      mediaUrls?: string[];
      visibility?: 'PUBLIC' | 'PRIVATE';
    }
  ) => {
    markLocalAdminLock('socialPosts');
    const nowIso = new Date().toISOString();
    const normalizedPayload = {
      content: data.content,
      mediaType: data.mediaType || 'TEXT',
      mediaUrl: data.mediaType === 'TEXT' ? undefined : data.mediaUrl,
      mediaUrls: data.mediaType === 'TEXT' ? undefined : data.mediaUrls,
      ...(data.visibility ? { visibility: data.visibility } : {}),
      updatedAt: nowIso,
    };
    const next = socialPostsRef.current.map((p) =>
      p.id === postId ? { ...p, ...normalizedPayload } : p
    );
    socialPostsRef.current = next;
    setSocialPosts(next);
    savePermanentSocialPostsClient(next);
    try {
      const res = await fetch(`/api/social/posts/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: normalizedPayload.content,
          mediaType: normalizedPayload.mediaType,
          mediaUrl: normalizedPayload.mediaUrl ?? null,
          mediaUrls: normalizedPayload.mediaUrls ?? [],
          ...(data.visibility ? { visibility: data.visibility } : {}),
          isAdmin: Boolean(isSuperAdmin || canAccessAdminConsole),
        }),
      });
      if (res.ok) {
        const resData = await res.json();
        if (resData?.post) {
          const confirmed = socialPostsRef.current.map((p) =>
            p.id === postId ? { ...p, ...resData.post } : p
          );
          socialPostsRef.current = confirmed;
          setSocialPosts(confirmed);
          savePermanentSocialPostsClient(confirmed);
        }
      }
    } catch {}
  };

  const handleCreateStory = async (storyData: { imageUrl: string; caption?: string }) => {
    const authorName = currentUser ? currentUser.fullName : 'बड़नगर नागरिक';
    const authorUsername = currentUser?.username;
    const authorMobile = currentUser?.mobile;
    const wardLocality = currentUser ? currentUser.wardLocality.split('(')[0].trim() : 'बड़नगर';

    const res = await fetch('/api/social/stories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorUserId: currentUser?.id,
        authorName,
        authorUsername,
        authorMobile,
        wardLocality,
        isSuperAdmin,
        ...storyData,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'स्टोरी अपलोड करने में त्रुटि हुई।');
    }
    if (data.story) {
      setStories((prev) => [data.story, ...prev]);
    }
  };

  const handleLikeStory = async (storyId: string) => {
    const userMobile = currentUser ? currentUser.mobile : 'guest';
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, likes: (s.likes || 0) + 1 } : s))
    );
    try {
      await fetch(`/api/social/stories/${storyId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMobile }),
      });
    } catch {}
  };

  const handleDeleteStory = async (storyId: string) => {
    const targetStory = stories.find((s) => s.id === storyId);
    const cleanUMob = normalizeMobile10Client(currentUser?.mobile);
    const isStoryOwner = Boolean(
      currentUser &&
        targetStory &&
        ((targetStory.authorUserId &&
          currentUser.id &&
          targetStory.authorUserId === currentUser.id) ||
          (targetStory.authorUsername &&
            currentUser.username &&
            targetStory.authorUsername.toLowerCase() === currentUser.username.toLowerCase()) ||
          (cleanUMob.length === 10 &&
            normalizeMobile10Client(targetStory.authorMobile) === cleanUMob))
    );
    const homePerms = getSectionPerms('home');
    if (!isSuperAdmin && !canAccessAdminConsole && !homePerms.canDelete && !isStoryOwner) return;

    markIdsPermanentlyDeleted(storyId);
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    try {
      await fetch(`/api/social/stories/${storyId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role,
          adminUsername: currentUser?.username,
          adminMobile: currentUser?.mobile,
          actorUsername: currentUser?.username,
          actorMobile: currentUser?.mobile,
          actorUserId: currentUser?.id,
        }),
      });
    } catch {}
  };

  // Sanstha Membership Handlers
  const handleRegisterOrUpdateMember = async (
    payload: Omit<SansthaMember, 'id' | 'membershipNumber' | 'createdAt'> & { id?: string }
  ) => {
    try {
      const res = await fetch('/api/membership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.member) {
        setSansthaMembers((prev) => {
          const exists = prev.some((m) => m.id === data.member.id);
          const next = exists
            ? prev.map((m) => (m.id === data.member.id ? data.member : m))
            : [data.member, ...prev];
          try {
            localStorage.setItem('bn_permanent_memberships', JSON.stringify(next));
          } catch {}
          return next;
        });
        fetchNotificationsAndStories();
        return data.member;
      }
      if (!res.ok) {
        throw new Error(data.message || 'सदस्यता दर्ज करने में त्रुटि हुई।');
      }
    } catch (err: any) {
      if (err?.message?.includes('कृपया')) throw err;
    }

    // Local fallback
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const localMember: SansthaMember = {
      id: payload.id || `mem-${Date.now()}`,
      membershipNumber:
        payload.type === 'BUSINESS' ? `BNG-BIZ-${randCode}` : `BNG-IND-${randCode}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    setSansthaMembers((prev) => {
      const exists = prev.some((m) => m.id === localMember.id);
      const next = exists
        ? prev.map((m) => (m.id === localMember.id ? { ...m, ...localMember } : m))
        : [localMember, ...prev];
      try {
        localStorage.setItem('bn_permanent_memberships', JSON.stringify(next));
      } catch {}
      return next;
    });
    return localMember;
  };

  const handleUpdateMembershipRules = async (newRules: {
    individualRules: string;
    businessRules: string;
  }) => {
    const memPerms = getSectionPerms('membership');
    if (!isSuperAdmin && !memPerms.canEdit && !memPerms.canAdd) return;
    hasLocalMembershipRulesEditRef.current = true;
    markLocalAdminLock('membershipRules');
    const updated: MembershipRules = {
      individualRules: newRules.individualRules,
      businessRules: newRules.businessRules,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    membershipRulesRef.current = updated;
    setMembershipRules(updated);
    try {
      localStorage.setItem('bn_membership_rules', JSON.stringify(updated));
    } catch {}
    saveAdminSettingToFirestore(
      'membershipRules',
      updated,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    try {
      await fetch('/api/membership/rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newRules,
          isCustomized: true,
          updatedAt: updated.updatedAt,
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
    } catch {}
  };

  const handleDeleteMember = async (id: string) => {
    const memPerms = getSectionPerms('membership');
    if (!isSuperAdmin && !memPerms.canDelete) return;
    markLocalAdminLock('memberships');
    markIdsPermanentlyDeleted(id);
    setSansthaMembers((prev) => {
      const next = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem('bn_permanent_memberships', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/membership/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
    } catch {}
  };

  const handleMarkNotificationRead = async (notificationId?: string) => {
    const readerId = currentUser?.mobile || currentUser?.username || 'guest';
    setNotifications((prev) =>
      prev.map((n) => {
        if (!notificationId || n.id === notificationId) {
          return {
            ...n,
            readBy: n.readBy.includes(readerId) ? n.readBy : [...n.readBy, readerId],
          };
        }
        return n;
      })
    );
    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId, readerId }),
      });
    } catch {}
  };

  const handleDeleteNotification = async (id: string) => {
    if (!isSuperAdmin && !canAccessAdminConsole) return;
    markIdsPermanentlyDeleted(id);
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      try {
        localStorage.setItem(getNotifStorageKeyForUser(currentUser), JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/notifications/${id}?isAdmin=true`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-delete': 'true',
        },
        body: JSON.stringify({
          isAdmin: true,
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '',
        }),
      });
    } catch {}
  };

  const handleSelectNotification = (notif: AppNotification) => {
    setIsAdminMode(false);
    if (
      notif.type === 'FRIEND_REQUEST' ||
      notif.type === 'FRIEND_REQUEST_ACCEPTED' ||
      notif.sectionName === 'मित्र एवं फ्रेंड रिक्वेस्ट'
    ) {
      handleOpenFriendsModal(notif.type === 'FRIEND_REQUEST_ACCEPTED' ? 'FRIENDS' : 'REQUESTS');
      return;
    }
    if (notif.referenceTab === 'complaints') {
      if (notif.referenceId) setTrackedTicket(notif.referenceId);
      setCurrentTab('complaints');
    } else if (notif.referenceTab === 'directory') {
      if (notif.referenceId) setDirectoryItemId(notif.referenceId);
      setCurrentTab('directory');
    } else if (notif.referenceTab === 'avashyakta') {
      if (notif.referenceId) setAvashyaktaItemId(notif.referenceId);
      setCurrentTab('avashyakta');
    } else if (notif.referenceTab === 'lost-found') {
      if (notif.referenceId) setLostFoundItemId(notif.referenceId);
      setMoreSection('lost-found');
      setCurrentTab('more');
    } else if (notif.referenceTab === 'jobs') {
      if (notif.referenceId) setJobItemId(notif.referenceId);
      setMoreSection('jobs');
      setCurrentTab('more');
    } else if (
      notif.referenceTab === 'assistance' ||
      notif.referenceTab === 'volunteers'
    ) {
      setMoreSection(notif.referenceTab);
      setCurrentTab('more');
    } else if (notif.referenceTab === 'famous') {
      if (notif.referenceId) setFamousItemId(notif.referenceId);
      setCurrentTab('famous');
    } else if (notif.referenceTab === 'opinions') {
      setPollsSubTab('OPINIONS');
      setCurrentTab('polls');
    } else if (notif.referenceTab === 'polls') {
      setPollsSubTab('POLLS');
      setCurrentTab('polls');
    } else if (notif.referenceTab === 'news') {
      setDevDarshanItemId(undefined);
      setNewsItemId(notif.referenceId || undefined);
      setCurrentTab('news');
    } else if (notif.referenceTab === 'home' || notif.referenceTab === 'posts') {
      if (notif.referenceId) setSelectedPostId(notif.referenceId);
      setCurrentTab(notif.referenceId ? 'posts' : 'home');
    } else if (notif.referenceTab) {
      setCurrentTab(notif.referenceTab);
    } else {
      setCurrentTab('home');
    }
  };

  const handleRefreshSocialFeed = async () => {
    setIsRefreshingSocial(true);
    try {
      // 1. Force full live-sync snapshot first so all Admin edits (layout, banners, news, mandi, hospitals, posts) reflect immediately
      await syncLiveSnapshotFromServer(true);

      // 2. Also sync social posts with server-first precedence
      const delSet = new Set<string>(deletedPostIdsRef.current);
      try {
        const localDel = JSON.parse(localStorage.getItem('bn_deleted_post_ids') || '[]');
        if (Array.isArray(localDel)) localDel.forEach((id) => delSet.add(String(id)));
      } catch {}
      const idbPosts = await loadPermanentSocialPostsFromIDB();
      const currentMerged = mergeSocialPostsClientList(
        [socialPostsRef.current, idbPosts],
        delSet
      );
      const res = await fetch('/api/social/posts/sync-permanent', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
        body: JSON.stringify({ posts: currentMerged }),
      });
      const data = await res.json();
      if (Array.isArray(data.deletedIds)) {
        data.deletedIds.forEach((id: string) => delSet.add(String(id)));
        const mergedDelArr = Array.from(delSet);
        deletedPostIdsRef.current = mergedDelArr;
        setDeletedPostIds(mergedDelArr);
        try {
          localStorage.setItem('bn_deleted_post_ids', JSON.stringify(mergedDelArr));
        } catch {}
      }
      if (Array.isArray(data.posts)) {
        // Put authoritative server posts FIRST so Admin edits, pins & media updates always show immediately
        const finalMerged = mergeSocialPostsClientList(
          [data.posts, currentMerged],
          delSet
        );
        socialPostsRef.current = finalMerged;
        setSocialPosts(finalMerged);
        savePermanentSocialPostsClient(finalMerged);
      }
      await fetchNotificationsAndStories();
    } catch (err) {
      console.warn('Failed to refresh social feed', err);
    } finally {
      setIsRefreshingSocial(false);
    }
  };

  const clearFocusedDeepLinkItems = () => {
    setNewsItemId(undefined);
    setDevDarshanItemId(undefined);
    setSelectedPostId(undefined);
    setActiveSubSectionId(undefined);
    setJobItemId(undefined);
    setLostFoundItemId(undefined);
    setFamousItemId(undefined);
    setDirectoryItemId(undefined);
    setDirectoryProductId(undefined);
    setAvashyaktaItemId(undefined);
    setHospitalItemId(undefined);
    setTrackedTicket(undefined);
  };

  // Route helper
  const navigateToService = (serviceId: string) => {
    setShowMoreSheet(false);
    setIsAdminMode(false);
    clearFocusedDeepLinkItems();
    forceScrollToHeaderTop();
    if (serviceId === 'membership-individual') {
      setMembershipType('INDIVIDUAL');
      setCurrentTab('membership');
      return;
    }
    if (serviceId === 'membership-business') {
      setMembershipType('BUSINESS');
      setCurrentTab('membership');
      return;
    }
    if (serviceId === 'famous' || serviceId === 'temples' || serviceId === 'culture') {
      setFamousSubTab('TEMPLES');
      setCurrentTab('famous');
      return;
    }
    if (serviceId === 'food') {
      setFamousSubTab('FOOD');
      setCurrentTab('famous');
      return;
    }
    if (serviceId.startsWith('custom-') || (sectionArchitecture?.customMainSections || []).some((m) => m.id === serviceId)) {
      setCurrentTab(serviceId);
      return;
    }
    if (serviceId === 'transport-bus') {
      setTransportSubTab('BUS');
      setCurrentTab('transport');
      return;
    }
    if (serviceId === 'transport-train') {
      setTransportSubTab('TRAIN');
      setCurrentTab('transport');
      return;
    }
    if (serviceId === 'transport-outstation-bus') {
      setTransportSubTab('OUTSTATION_BUS');
      setCurrentTab('transport');
      return;
    }
    if (['home', 'posts', 'rentals', 'membership', 'newspapers', 'transport', 'avashyakta', 'about-sanstha', 'blood', 'complaints', 'sahyog', 'directory', 'hospitals', 'contacts', 'news', 'polls', 'notifications', 'profile'].includes(serviceId)) {
      if (serviceId === 'profile' && !currentUser) {
        handleOpenAuth('SIGNIN');
      } else {
        setCurrentTab(serviceId);
      }
    } else if (serviceId === 'mandi') {
      setNewsInitialCategory('मंडी भाव');
      setCurrentTab('news');
    } else {
      setMoreSection(serviceId);
      setCurrentTab('more');
    }
  };

  const handleUpdateHomeSearchBarConfig = async (next: HomeSearchBarConfig) => {
    await handleUpdateLayoutOrder({ searchBarConfig: next });
  };

  const globalSearchDataset = useMemo<GlobalSearchDataset>(
    () => ({
      businesses: businesses.filter(
        (b) =>
          !isIdDeleted(b.id) &&
          !b.isHidden &&
          (!b.approvalStatus || b.approvalStatus === 'APPROVED')
      ),
      hospitals: hospitals.filter(
        (h) =>
          !isIdDeleted(h.id) &&
          !h.isHidden &&
          (!h.approvalStatus || h.approvalStatus === 'APPROVED')
      ),
      avashyaktaList: avashyaktaList.filter((a) => !isIdDeleted(a.id)),
      bloodDonors: bloodDonors.filter((d) => !isIdDeleted(d.id)),
      bloodRequests: bloodRequests.filter((r) => !isIdDeleted(r.id)),
      transportItems: transportItems.filter((t) => !isIdDeleted(t.id)),
      temples: temples.filter((t) => !isIdDeleted(t.id)),
      foodShops: foodShops.filter((f) => !isIdDeleted(f.id)),
      gauravList: gauravList.filter((g) => !isIdDeleted(g.id)),
      contacts: contacts.filter((c) => !isIdDeleted(c.id)),
      news: news.filter((n) => !isIdDeleted(n.id)),
      devDarshanItems: devDarshanItems.filter((dd) => !isIdDeleted(dd.id)),
      mandiBhav,
      newspapers: newspapers.filter((np) => !isIdDeleted(np.id)),
      socialPosts: socialPosts.filter((p) => !isIdDeleted(p.id)),
      complaints: complaints.filter((c) => !isIdDeleted(c.id, c.ticketNumber)),
      jobs: jobs.filter((j) => !isIdDeleted(j.id)),
      lostFoundItems: lostFoundItems.filter((lf) => !isIdDeleted(lf.id)),
      campaigns: campaigns.filter((c) => !isIdDeleted(c.id)),
      polls: polls.filter((p) => !isIdDeleted(p.id)),
      opinions: opinions.filter((o) => !isIdDeleted(o.id)),
      assistanceRequests: assistanceRequests.filter((a) => !isIdDeleted(a.id)),
      volunteers: volunteers.filter((v) => !isIdDeleted(v.id)),
      sansthaMembers: sansthaMembers.filter((m) => !isIdDeleted(m.id)),
      sectionArchitecture,
      disabledSections,
    }),
    [
      businesses,
      hospitals,
      avashyaktaList,
      bloodDonors,
      bloodRequests,
      transportItems,
      temples,
      foodShops,
      gauravList,
      contacts,
      news,
      devDarshanItems,
      mandiBhav,
      newspapers,
      socialPosts,
      complaints,
      jobs,
      lostFoundItems,
      campaigns,
      polls,
      opinions,
      assistanceRequests,
      volunteers,
      sansthaMembers,
      sectionArchitecture,
      disabledSections,
      deletedPostIds,
    ]
  );

  const handleSelectGlobalSearchResult = (item: GlobalSearchResultItem) => {
    setShowMoreSheet(false);
    setIsAdminMode(false);
    forceScrollToHeaderTop();

    if (item.targetTab === 'directory') {
      setDirectoryItemId(item.targetItemId);
      setDirectoryProductId(item.targetProductId);
      setCurrentTab('directory');
      return;
    }
    if (item.targetTab === 'avashyakta') {
      setAvashyaktaItemId(item.targetItemId);
      setCurrentTab('avashyakta');
      return;
    }
    if (item.targetTab === 'famous') {
      setFamousSubTab(item.targetFamousSubTab || 'TEMPLES');
      setFamousItemId(item.targetItemId);
      setCurrentTab('famous');
      return;
    }
    if (item.targetTab === 'transport') {
      setTransportSubTab(item.targetTransportSubTab || 'BUS');
      setCurrentTab('transport');
      return;
    }
    if (item.targetTab === 'polls') {
      setPollsSubTab(item.targetPollsSubTab || 'POLLS');
      setCurrentTab('polls');
      return;
    }
    if (item.targetTab === 'complaints') {
      if (item.targetTicketNumber) {
        handleTrackTicket(item.targetTicketNumber);
      } else {
        setCurrentTab('complaints');
      }
      return;
    }
    if (item.targetTab === 'posts') {
      setSelectedPostId(item.targetPostId || item.targetItemId);
      setCurrentTab('posts');
      return;
    }
    if (item.targetTab === 'newspapers') {
      if (item.targetNewspaperId) {
        setSelectedNewspaperFolder({ newspaperId: item.targetNewspaperId });
      }
      setCurrentTab('newspapers');
      return;
    }
    if (item.targetTab === 'news') {
      setDevDarshanItemId(undefined);
      setNewsItemId(item.targetItemId || undefined);
      setCurrentTab('news');
      return;
    }
    if (item.targetTab === 'hospitals') {
      setHospitalItemId(item.targetItemId || undefined);
      setCurrentTab('hospitals');
      return;
    }
    if (item.targetTab === 'more') {
      const sec = item.targetMoreSection || 'jobs';
      setMoreSection(sec);
      if (sec === 'jobs') setJobItemId(item.targetItemId);
      if (sec === 'lost-found') setLostFoundItemId(item.targetItemId);
      setCurrentTab('more');
      return;
    }
    navigateToService(item.targetTab);
  };

  // Handlers for Barnagar Newspapers (बड़नगर अखबार - लंबी लाइन वाले सेक्शन)
  const handleAddNewspaperSection = async (data: {
    name: string;
    journalistName?: string;
    journalistUsername?: string;
    journalistMobile?: string;
    tagline?: string;
    bureauContact?: string;
    epaperUrl?: string;
    accentColor?: string;
  }) => {
    markLocalAdminLock('newspapers');
    try {
      const res = await fetch('/api/newspapers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.newspapers)) {
        setNewspapers(json.newspapers);
        return;
      }
    } catch {}
    const fallbackSec: BarnagarNewspaperSection = {
      id: `np-${Date.now()}`,
      name: data.name,
      journalistName: data.journalistName || '',
      tagline: data.tagline || 'बड़नगर संस्करण • दैनिक खबरें एवं कटिंग',
      bureauContact: data.bureauContact || '',
      epaperUrl: data.epaperUrl || '',
      accentColor: data.accentColor || 'blue',
      order: newspapers.length,
      editions: [],
      createdAt: new Date().toISOString(),
    };
    setNewspapers((prev) => [...prev, fallbackSec]);
  };

  const handleUpdateNewspaperSection = async (
    id: string,
    data: Partial<BarnagarNewspaperSection>
  ) => {
    markLocalAdminLock('newspapers');
    try {
      const res = await fetch(`/api/newspapers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.newspapers)) {
        setNewspapers(json.newspapers);
        return;
      }
    } catch {}
    setNewspapers((prev) =>
      prev.map((sec) =>
        sec.id === id ? { ...sec, ...data, updatedAt: new Date().toISOString() } : sec
      )
    );
  };

  const handleDeleteNewspaperSection = async (id: string) => {
    markLocalAdminLock('newspapers');
    markIdsPermanentlyDeleted(id);
    setNewspapers((prev) => prev.filter((sec) => sec.id !== id));
    try {
      await fetch(`/api/newspapers/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleReorderNewspaperSections = async (orderedIds: string[]) => {
    markLocalAdminLock('newspapers');
    setNewspapers((prev) => {
      const byId = new Map<string, BarnagarNewspaperSection>(
        prev.map((s): [string, BarnagarNewspaperSection] => [s.id, s])
      );
      const next: BarnagarNewspaperSection[] = [];
      orderedIds.forEach((id, idx) => {
        const found = byId.get(id);
        if (found) {
          next.push({ ...found, order: idx });
          byId.delete(id);
        }
      });
      byId.forEach((rem) => next.push({ ...rem, order: next.length }));
      return next;
    });
    try {
      const res = await fetch('/api/newspapers/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds }),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.newspapers)) {
        setNewspapers(json.newspapers);
      }
    } catch {}
  };

  const handleAddNewspaperEdition = async (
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
  ) => {
    markLocalAdminLock('newspapers');
    try {
      const res = await fetch(`/api/newspapers/${newspaperId}/editions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(edition),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.newspapers)) {
        setNewspapers(json.newspapers);
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    setNewspapers((prev) =>
      prev.map((sec) =>
        sec.id === newspaperId
          ? {
              ...sec,
              updatedAt: new Date().toISOString(),
              dateFolderNames:
                edition.folderName && edition.date
                  ? {
                      ...(sec.dateFolderNames || {}),
                      [edition.date]: edition.folderName,
                    }
                  : sec.dateFolderNames,
              editions: [
                {
                  id: `ed-${Date.now()}`,
                  ...edition,
                  createdAt: new Date().toISOString(),
                },
                ...(sec.editions || []),
              ],
            }
          : sec
      )
    );
  };

  const handleDeleteNewspaperEdition = async (
    newspaperId: string,
    editionId: string
  ) => {
    markLocalAdminLock('newspapers');
    markIdsPermanentlyDeleted(editionId);
    setNewspapers((prev) =>
      prev.map((sec) =>
        sec.id === newspaperId
          ? {
              ...sec,
              editions: (sec.editions || []).filter((e) => e.id !== editionId),
            }
          : sec
      )
    );
    try {
      await fetch(`/api/newspapers/${newspaperId}/editions/${editionId}`, {
        method: 'DELETE',
      });
    } catch {}
  };

  const handleUpdateNewspaperEdition = async (
    newspaperId: string,
    editionId: string,
    editionData: Partial<BarnagarNewspaperEdition>
  ) => {
    markLocalAdminLock('newspapers');
    try {
      const res = await fetch(`/api/newspapers/${newspaperId}/editions/${editionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editionData),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.newspapers)) {
        setNewspapers(json.newspapers);
        return;
      }
    } catch {}
    setNewspapers((prev) =>
      prev.map((sec) =>
        sec.id === newspaperId
          ? {
              ...sec,
              editions: (sec.editions || []).map((ed) =>
                ed.id === editionId ? { ...ed, ...editionData } : ed
              ),
            }
          : sec
      )
    );
  };

  // Handlers for Barnagar Ke Gaurav (बड़नगर के गौरव)
  const handleAddGaurav = async (data: Omit<BarnagarGaurav, 'id' | 'createdAt'>) => {
    markLocalAdminLock('gaurav');
    try {
      const res = await fetch('/api/culture/gaurav', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.gaurav) {
        setGauravList((prev) => [json.gaurav, ...prev]);
        return;
      }
    } catch {}
    const fallback: BarnagarGaurav = {
      id: `gaurav-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
    };
    setGauravList((prev) => [fallback, ...prev]);
  };

  const handleUpdateGaurav = async (id: string, data: Partial<BarnagarGaurav>) => {
    markLocalAdminLock('gaurav');
    const payload = { ...data, updatedAt: new Date().toISOString() };
    setGauravList((prev) => {
      const next = prev.map((g) => (g.id === id ? { ...g, ...payload } : g));
      try {
        localStorage.setItem('bn_permanent_gaurav', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      const res = await fetch(`/api/culture/gaurav/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success && json.gaurav) {
        setGauravList((prev) => {
          const next = prev.map((g) => (g.id === id ? json.gaurav : g));
          try {
            localStorage.setItem('bn_permanent_gaurav', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } catch {}
  };

  const handleDeleteGaurav = async (id: string) => {
    markLocalAdminLock('gaurav');
    markIdsPermanentlyDeleted(id);
    setGauravList((prev) => {
      const next = prev.filter((g) => g.id !== id);
      try {
        localStorage.setItem('bn_permanent_gaurav', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await fetch(`/api/culture/gaurav/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Handlers for Avashyakta (आवश्यकता — पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर प्रोफाइल एवं सेवाएं)
  const handleUpdateAvashyaktaCategories = async (payload: {
    categories: string[];
    renamed?: { oldName: string; newName: string };
    deletedCategory?: string;
  }) => {
    markLocalAdminLock('avashyaktaCategories', 'avashyakta');
    const cleanedCats = Array.from(
      new Set((payload.categories || []).map((c) => String(c || '').trim()).filter(Boolean))
    );
    avashyaktaCategoriesRef.current = cleanedCats;
    setAvashyaktaCategories(cleanedCats);
    try {
      localStorage.setItem('bn_permanent_avashyakta_categories', JSON.stringify(cleanedCats));
    } catch {}
    saveAdminSettingToFirestore(
      'avashyaktaCategories',
      cleanedCats,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );

    if (payload.renamed && payload.renamed.oldName && payload.renamed.newName) {
      const { oldName, newName } = payload.renamed;
      setAvashyaktaList((prev) =>
        prev.map((w) =>
          w.category === oldName
            ? { ...w, category: newName, updatedAt: new Date().toISOString() }
            : w
        )
      );
    }

    if (payload.deletedCategory) {
      const delCat = payload.deletedCategory.trim();
      const fallbackCat = cleanedCats.find((c) => c !== delCat) || 'अन्य सेवा (Other)';
      setAvashyaktaList((prev) =>
        prev.map((w) =>
          w.category === delCat
            ? { ...w, category: fallbackCat, updatedAt: new Date().toISOString() }
            : w
        )
      );
    }

    try {
      const res = await fetch('/api/avashyakta-categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        if (Array.isArray(json.categories)) {
          setAvashyaktaCategories(json.categories);
        }
        if (Array.isArray(json.workers)) {
          setAvashyaktaList(json.workers.filter((w: AvashyaktaWorkerProfile) => !isIdDeleted(w.id)));
        }
      }
    } catch {}
  };

  const handleAddAvashyakta = async (
    data: Omit<AvashyaktaWorkerProfile, 'id' | 'createdAt'>
  ): Promise<AvashyaktaWorkerProfile> => {
    markLocalAdminLock('avashyakta', 'avashyaktaCategories');
    if (data.category && !avashyaktaCategories.includes(data.category)) {
      setAvashyaktaCategories((prev) => Array.from(new Set([...prev, data.category])));
    }
    try {
      const res = await fetch('/api/avashyakta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.worker) {
        setAvashyaktaList((prev) => [json.worker, ...prev]);
        if (Array.isArray(json.categories)) {
          setAvashyaktaCategories(json.categories);
        }
        fetchNotificationsAndStories();
        return json.worker as AvashyaktaWorkerProfile;
      }
    } catch {}
    const fallback: AvashyaktaWorkerProfile = {
      id: `avk-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
    };
    setAvashyaktaList((prev) => [fallback, ...prev]);
    return fallback;
  };

  const handleUpdateAvashyakta = async (
    id: string,
    data: Partial<AvashyaktaWorkerProfile>
  ) => {
    markLocalAdminLock('avashyakta', 'avashyaktaCategories');
    const existingWorker = avashyaktaList.find((w) => w.id === id);
    const prevWorkerName = existingWorker?.name;
    if (data.category && !avashyaktaCategories.includes(data.category)) {
      setAvashyaktaCategories((prev) => Array.from(new Set([...prev, data.category!])));
    }
    try {
      const res = await fetch(`/api/avashyakta/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success && json.worker) {
        setAvashyaktaList((prev) => prev.map((w) => (w.id === id ? json.worker : w)));
        if (
          prevWorkerName &&
          json.worker.name &&
          prevWorkerName.trim() !== json.worker.name.trim()
        ) {
          propagateProfileNameInClientState({
            mobile: json.worker.mobile,
            oldName: prevWorkerName,
            newName: json.worker.name,
          });
        }
        if (Array.isArray(json.categories)) {
          setAvashyaktaCategories(json.categories);
        }
        fetchNotificationsAndStories();
        return;
      }
    } catch {}
    setAvashyaktaList((prev) => prev.map((w) => (w.id === id ? { ...w, ...data } : w)));
    if (prevWorkerName && data.name && prevWorkerName.trim() !== data.name.trim()) {
      propagateProfileNameInClientState({
        mobile: data.mobile || existingWorker?.mobile,
        oldName: prevWorkerName,
        newName: data.name,
      });
    }
  };

  const handleDeleteAvashyakta = async (id: string) => {
    markLocalAdminLock('avashyakta');
    markIdsPermanentlyDeleted(id);
    setAvashyaktaList((prev) => prev.filter((w) => w.id !== id));
    try {
      await fetch(`/api/avashyakta/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleReorderAvashyakta = async (payload: {
    orderedIds?: string[];
    resetToRating?: boolean;
  }) => {
    markLocalAdminLock('avashyakta');
    if (payload.resetToRating) {
      setAvashyaktaList((prev) =>
        prev.map((w) => {
          const next = { ...w };
          delete next.displayOrder;
          return next;
        })
      );
    } else if (Array.isArray(payload.orderedIds) && payload.orderedIds.length > 0) {
      const rankMap = new Map<string, number>();
      payload.orderedIds.forEach((id, idx) => {
        if (!rankMap.has(id)) rankMap.set(id, idx + 1);
      });
      setAvashyaktaList((prev) =>
        prev.map((w) => {
          const rank = rankMap.get(w.id);
          return rank !== undefined ? { ...w, displayOrder: rank } : w;
        })
      );
    }
    try {
      const res = await fetch('/api/avashyakta-order', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.workers)) {
        setAvashyaktaList(json.workers.filter((w: AvashyaktaWorkerProfile) => !isIdDeleted(w.id)));
      }
    } catch {}
  };

  // Handlers for Transport Timetable (वाहन समय सारणी — बस एवं ट्रेन समय सारणी)
  const handleAddTransportItem = (
    data: Omit<TransportTimetableItem, 'id' | 'createdAt'>
  ) => {
    markLocalAdminLock('transport');
    const nowIso = new Date().toISOString();
    const isAdminActor = Boolean(
      (data as any)?.isAdmin || isSuperAdminRef.current || canAccessAdminConsoleRef.current
    );
    const optimisticId =
      data.mode === 'TRAIN'
        ? `tr-custom-train-${Date.now()}-${Math.floor(Math.random() * 1000)}`
        : `tr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const optimisticItem: TransportTimetableItem = {
      id: optimisticId,
      ...data,
      addedByRole: isAdminActor ? 'ADMIN' : data.addedByRole || 'CITIZEN',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const nextOptimistic = [
      optimisticItem,
      ...transportItemsRef.current.filter((it) => it.id !== optimisticId),
    ];
    transportItemsRef.current = nextOptimistic;
    setTransportItems(nextOptimistic);
    persistTransportItemsBackup(nextOptimistic, true);

    void (async () => {
      try {
        const res = await fetch('/api/transport', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...data,
            id: optimisticId,
            isAdmin: isAdminActor,
            addedByRole: isAdminActor ? 'ADMIN' : data.addedByRole || 'CITIZEN',
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 403 || res.status === 400) {
            const reverted = transportItemsRef.current.filter((it) => it.id !== optimisticId);
            transportItemsRef.current = reverted;
            setTransportItems(reverted);
            persistTransportItemsBackup(reverted, false);
          }
          return;
        }
        if (json.success && json.item) {
          const confirmed = transportItemsRef.current.map((it) =>
            it.id === optimisticId ? json.item : it
          );
          transportItemsRef.current = confirmed;
          setTransportItems(confirmed);
          persistTransportItemsBackup(confirmed, true);
          setTimeout(() => {
            fetchNotificationsAndStories();
          }, 500);
        }
      } catch {}
    })();
  };

  const handleUpdateTransportItem = (
    id: string,
    data: Partial<TransportTimetableItem>
  ) => {
    markLocalAdminLock('transport');
    const nowIso = new Date().toISOString();
    const nextList = transportItemsRef.current.map((it) =>
      it.id === id ? { ...it, ...data, updatedAt: nowIso } : it
    );
    transportItemsRef.current = nextList;
    setTransportItems(nextList);
    persistTransportItemsBackup(nextList, true);

    void (async () => {
      try {
        const res = await fetch(`/api/transport/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (res.status === 404) {
          // Server may have restarted before syncing client item; heal entire transport list now
          await fetch('/api/admin/sync-locked-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              collections: { transport: transportItemsRef.current },
              lockTimestamps: getLocalAdminLocks(),
            }),
          }).catch(() => {});
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (json.success && json.item) {
          const confirmed = transportItemsRef.current.map((it) =>
            it.id === id ? json.item : it
          );
          transportItemsRef.current = confirmed;
          setTransportItems(confirmed);
          persistTransportItemsBackup(confirmed, true);
          if (json.duplicateDetected) {
            setTimeout(() => {
              fetchNotificationsAndStories();
            }, 400);
          }
        }
      } catch {}
    })();
  };

  const handleReorderTransportItems = async (
    updates: Array<{ id: string; sortOrder: number | null }>
  ) => {
    markLocalAdminLock('transport');
    const orderMap = new Map<string, number | undefined>();
    for (const u of updates) {
      if (u && u.id) {
        orderMap.set(
          u.id,
          typeof u.sortOrder === 'number' ? u.sortOrder : undefined
        );
      }
    }
    const nowIso = new Date().toISOString();
    const reordered = transportItemsRef.current.map((it) =>
      orderMap.has(it.id)
        ? { ...it, sortOrder: orderMap.get(it.id), updatedAt: nowIso }
        : it
    );
    transportItemsRef.current = reordered;
    setTransportItems(reordered);
    persistTransportItemsBackup(reordered, true);
    try {
      const res = await fetch('/api/transport/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.transportItems)) {
        transportItemsRef.current = json.transportItems;
        setTransportItems(json.transportItems);
        persistTransportItemsBackup(json.transportItems, true);
      }
    } catch {}
  };

  const handleDeleteTransportItem = async (id: string) => {
    markLocalAdminLock('transport');
    markIdsPermanentlyDeleted(id);
    const nextList = transportItemsRef.current.filter((it) => it.id !== id);
    transportItemsRef.current = nextList;
    setTransportItems(nextList);
    persistTransportItemsBackup(nextList, true);
    try {
      await fetch(`/api/transport/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Handler for About Sanstha (संस्था के बारे में जानकारी)
  const handleUpdateAboutSanstha = async (updatedData: AboutSansthaData) => {
    hasLocalAboutSansthaEditRef.current = true;
    markLocalAdminLock('aboutSanstha');
    const payload: AboutSansthaData = {
      ...DEFAULT_ABOUT_SANSTHA_DATA,
      ...updatedData,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    aboutSansthaRef.current = payload;
    setAboutSansthaData(payload);
    try {
      localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(payload));
    } catch {}
    saveAdminSettingToFirestore(
      'aboutSanstha',
      payload,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    try {
      const res = await fetch('/api/about-sanstha', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
      const json = await res.json();
      if (json.success && json.aboutSanstha) {
        const confirmed = {
          ...payload,
          ...json.aboutSanstha,
          isCustomized: true,
        };
        aboutSansthaRef.current = confirmed;
        setAboutSansthaData(confirmed);
        try {
          localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(confirmed));
        } catch {}
      }
    } catch {}
  };

  const handleUpdateSectionArchitecture = async (updatedConfig: SectionArchitectureConfig) => {
    hasLocalSectionArchEditRef.current = true;
    sectionArchSaveInFlightCountRef.current += 1;
    lastLocalSectionArchEditAtRef.current = Date.now();
    markLocalAdminLock('sectionArchitecture');
    const payload: SectionArchitectureConfig = {
      ...DEFAULT_SECTION_ARCHITECTURE,
      ...updatedConfig,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser?.fullName || 'सुपर एडमिन',
    };
    sectionArchitectureRef.current = payload;
    setSectionArchitecture(payload);
    if (
      Array.isArray(payload.subSectionOrder?.home) &&
      payload.subSectionOrder.home.some((id) => DEFAULT_HOME_SECTION_ORDER.includes(id))
    ) {
      const normalizedHome = normalizeLayoutArray(
        payload.subSectionOrder.home,
        DEFAULT_HOME_SECTION_ORDER
      );
      setHomeSectionOrder(normalizedHome);
      layoutOrderRef.current = {
        ...layoutOrderRef.current,
        homeSectionOrder: normalizedHome,
      };
    }
    try {
      localStorage.setItem('bn_permanent_section_architecture', JSON.stringify(payload));
    } catch {}
    saveAdminSettingToFirestore(
      'sectionArchitecture',
      payload,
      currentUser?.fullName || 'सुपर एडमिन',
      Date.now(),
      true
    );
    try {
      const res = await fetch('/api/settings/section-architecture', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          adminName: currentUser?.fullName || 'सुपर एडमिन',
          adminRole: isSuperAdmin ? 'SUPER_ADMIN' : currentUser?.role || 'MAIN_ADMIN',
          adminUsername: currentUser?.username || 'admin_badnagar',
          adminMobile: currentUser?.mobile || '9999900001',
        }),
      });
      const json = await res.json();
      if (json.success && json.sectionArchitecture) {
        const confirmed: SectionArchitectureConfig = {
          ...payload,
          ...json.sectionArchitecture,
          isCustomized: true,
        };
        sectionArchitectureRef.current = confirmed;
        setSectionArchitecture(confirmed);
        try {
          localStorage.setItem('bn_permanent_section_architecture', JSON.stringify(confirmed));
        } catch {}
        saveAdminSettingToFirestore(
          'sectionArchitecture',
          confirmed,
          currentUser?.fullName || 'सुपर एडमिन',
          Date.now(),
          true
        );
      }
    } catch {} finally {
      sectionArchSaveInFlightCountRef.current = Math.max(0, sectionArchSaveInFlightCountRef.current - 1);
      lastLocalSectionArchEditAtRef.current = Date.now();
    }
  };

  const handleToggleMainSectionDisabled = async (secId: string) => {
    const latestLayout = layoutOrderRef.current;
    const latestArch = sectionArchitectureRef.current;
    const currentDisabledList = latestLayout.disabledSections || [];
    const currentlyDisabled =
      currentDisabledList.includes(secId) ||
      Boolean(latestArch.sectionOverrides?.[secId]?.isHidden) ||
      Boolean(
        (latestArch.customMainSections || []).find((m) => m.id === secId)?.isHidden
      );
    const nextDisabled = currentlyDisabled
      ? currentDisabledList.filter((id) => id !== secId)
      : Array.from(new Set([...currentDisabledList, secId]));

    await handleUpdateLayoutOrder({ disabledSections: nextDisabled });

    const latestArchAfterLayout = sectionArchitectureRef.current;
    const isCustomMain = (latestArchAfterLayout.customMainSections || []).some(
      (m) => m.id === secId
    );
    if (isCustomMain) {
      await handleUpdateSectionArchitecture({
        ...latestArchAfterLayout,
        customMainSections: (latestArchAfterLayout.customMainSections || []).map((m) =>
          m.id === secId ? { ...m, isHidden: !currentlyDisabled } : m
        ),
      });
    } else {
      await handleUpdateSectionArchitecture({
        ...latestArchAfterLayout,
        sectionOverrides: {
          ...(latestArchAfterLayout.sectionOverrides || {}),
          [secId]: {
            ...(latestArchAfterLayout.sectionOverrides?.[secId] || {}),
            isHidden: !currentlyDisabled,
          },
        },
      });
    }
  };

  const handleToggleHeaderNavHidden = async (sectionId: string) => {
    const latestArch = sectionArchitectureRef.current;
    const currentHidden = Array.isArray(latestArch.hiddenHeaderNavIds)
      ? latestArch.hiddenHeaderNavIds
      : [];
    const isHidden = currentHidden.includes(sectionId);
    const nextHidden = isHidden
      ? currentHidden.filter((id) => id !== sectionId)
      : Array.from(new Set([...currentHidden, sectionId]));
    await handleUpdateSectionArchitecture({
      ...latestArch,
      hiddenHeaderNavIds: nextHidden,
    });
  };

  const handleMoveHeaderNavOrder = async (sectionId: string, direction: 'LEFT' | 'RIGHT') => {
    const defaultBuiltInHeaderNavIds = [
      'home',
      'posts',
      'about-sanstha',
      'membership',
      'newspapers',
      'famous',
      'transport',
      'avashyakta',
      'complaints',
      'blood',
      'sahyog',
      'directory',
      'news',
      'hospitals',
      'contacts',
      'polls',
      'notifications',
      'more',
    ];
    const extraNavIds = Array.isArray(sectionArchitectureRef.current.extraHeaderNavIds)
      ? sectionArchitectureRef.current.extraHeaderNavIds
      : [];
    const customNavIds = (sectionArchitectureRef.current.customMainSections || [])
      .filter((cms) => cms.showInHeaderNav !== false)
      .map((cms) => cms.id);
    const allKnownIds = Array.from(
      new Set([...defaultBuiltInHeaderNavIds, ...extraNavIds, ...customNavIds])
    );
    const existing = Array.isArray(layoutOrderRef.current.headerNavOrder)
      ? layoutOrderRef.current.headerNavOrder.filter(
          (id) => (id !== 'rentals' || extraNavIds.includes('rentals')) && allKnownIds.includes(id)
        )
      : [];
    const baseOrder = [...existing];
    for (const id of allKnownIds) {
      if (!baseOrder.includes(id)) baseOrder.push(id);
    }
    const idx = baseOrder.indexOf(sectionId);
    if (idx === -1) return;
    const targetIdx = direction === 'LEFT' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= baseOrder.length) return;
    const nextOrder = [...baseOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    await handleUpdateLayoutOrder({ headerNavOrder: nextOrder });
  };

  const handleUpdateExtraHeaderNavIds = async (ids: string[]) => {
    const cleanIds = Array.from(
      new Set(
        (ids || [])
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim())
      )
    );
    const latestArch = sectionArchitectureRef.current;
    await handleUpdateSectionArchitecture({
      ...latestArch,
      extraHeaderNavIds: cleanIds,
    });
    const currentOrder = Array.isArray(layoutOrderRef.current.headerNavOrder)
      ? layoutOrderRef.current.headerNavOrder
      : [];
    const addedMissing = cleanIds.filter((id) => !currentOrder.includes(id));
    if (addedMissing.length > 0 && currentOrder.length > 0) {
      await handleUpdateLayoutOrder({
        headerNavOrder: [...currentOrder, ...addedMissing],
      });
    }
  };

  const handleUpdateBottomNavItems = async (items: string[]) => {
    const cleanItems = Array.from(
      new Set(
        (items || [])
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim())
      )
    );
    const latestArch = sectionArchitectureRef.current;
    await handleUpdateSectionArchitecture({
      ...latestArch,
      bottomNavItems: cleanItems,
    });
  };

  const handleNavigateShortcut = (optionId: string) => {
    clearFocusedDeepLinkItems();
    setShowMoreSheet(false);
    if (optionId === 'service') {
      setShowMoreSheet(true);
      return;
    }
    forceScrollToHeaderTop();
    setIsAdminMode(false);
    if (optionId === 'mandi') {
      setNewsInitialCategory('मंडी भाव');
      setActiveNewsCategory('मंडी भाव');
      setCurrentTab('news');
      return;
    }
    if (optionId === 'dev-darshan') {
      setNewsInitialCategory('देव दर्शन');
      setActiveNewsCategory('देव दर्शन');
      setCurrentTab('news');
      return;
    }
    if (optionId === 'barnagar' || optionId === 'news') {
      setNewsInitialCategory('ALL');
      setActiveNewsCategory('ALL');
      setCurrentTab('news');
      return;
    }
    if (optionId === 'jobs') {
      setMoreSection('jobs');
      setCurrentTab('more');
      return;
    }
    if (optionId === 'lost-found') {
      setMoreSection('lost-found');
      setCurrentTab('more');
      return;
    }
    if (optionId === 'famous-temples') {
      setFamousSubTab('TEMPLES');
      setCurrentTab('famous');
      return;
    }
    if (optionId === 'famous-food') {
      setFamousSubTab('FOOD');
      setCurrentTab('famous');
      return;
    }
    if (optionId === 'famous-gaurav') {
      setFamousSubTab('GAURAV');
      setCurrentTab('famous');
      return;
    }
    if (optionId === 'help') {
      setCurrentTab('contacts');
      return;
    }
    if (optionId === 'profile') {
      if (currentUser && !isPublicViewMode) {
        setCurrentTab('profile');
      } else if (!isPublicViewMode) {
        handleOpenAuth('SIGNIN');
      } else {
        setCurrentTab('home');
      }
      return;
    }
    setCurrentTab(optionId);
  };

  const handleNavigateProfileActivity = (target: {
    section: string;
    itemId?: string;
    subTab?: string;
  }) => {
    clearFocusedDeepLinkItems();
    forceScrollToHeaderTop();
    setIsAdminMode(false);
    if (target.section === 'home') {
      if (target.itemId) setSelectedPostId(target.itemId);
      setCurrentTab('home');
      return;
    }
    if (target.section === 'news') {
      if (target.subTab === 'DEV_DARSHAN') {
        setNewsInitialCategory('देव दर्शन');
        setActiveNewsCategory('देव दर्शन');
        setDevDarshanItemId(target.itemId || undefined);
        setNewsItemId(undefined);
      } else {
        setNewsInitialCategory('ALL');
        setActiveNewsCategory('ALL');
        setNewsItemId(target.itemId || undefined);
        setDevDarshanItemId(undefined);
      }
      setCurrentTab('news');
      return;
    }
    if (target.section === 'directory') {
      setDirectoryItemId(target.itemId || undefined);
      setCurrentTab('directory');
      return;
    }
    if (target.section === 'hospitals') {
      setHospitalItemId(target.itemId || undefined);
      setCurrentTab('hospitals');
      return;
    }
    if (target.section === 'avashyakta') {
      setAvashyaktaItemId(target.itemId || undefined);
      setCurrentTab('avashyakta');
      return;
    }
    if (target.section === 'rentals') {
      setCurrentTab('rentals');
      return;
    }
    if (target.section === 'jobs') {
      setMoreSection('jobs');
      setJobItemId(target.itemId || undefined);
      setCurrentTab('more');
      return;
    }
    if (target.section === 'lost-found') {
      setMoreSection('lost-found');
      setLostFoundItemId(target.itemId || undefined);
      setCurrentTab('more');
      return;
    }
    if (target.section === 'polls') {
      if (target.subTab === 'OPINIONS') setPollsSubTab('OPINIONS');
      else if (target.subTab === 'POLLS') setPollsSubTab('POLLS');
      setCurrentTab('polls');
      return;
    }
    if (target.section === 'more') {
      if (target.subTab) setMoreSection(target.subTab);
      setCurrentTab('more');
      return;
    }
    setCurrentTab(target.section);
  };

  const handleToggleSubSectionHidden = async (subId: string) => {
    const latestArch = sectionArchitectureRef.current;
    const currentHidden = Array.isArray(latestArch.hiddenSubSections)
      ? latestArch.hiddenSubSections
      : [];
    const isHidden = currentHidden.includes(subId);
    const nextHidden = isHidden
      ? currentHidden.filter((id) => id !== subId)
      : Array.from(new Set([...currentHidden, subId]));
    await handleUpdateSectionArchitecture({
      ...latestArch,
      hiddenSubSections: nextHidden,
    });
  };

  const handleUpdateSubSectionOrder = async (sectionKey: string, orderedIds: string[]) => {
    const latestArch = sectionArchitectureRef.current;
    await handleUpdateSectionArchitecture({
      ...latestArch,
      subSectionOrder: {
        ...(latestArch.subSectionOrder || {}),
        [sectionKey]: orderedIds,
      },
    });
  };

  const applyUserPostPrivacyPayload = (payload: {
    mode: 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE';
    user?: any;
    posts?: any[];
  }) => {
    if (Array.isArray(payload.posts)) {
      socialPostsRef.current = payload.posts;
      setSocialPosts(payload.posts);
      savePermanentSocialPostsClient(payload.posts);
    }
    if (
      payload.user &&
      currentUser &&
      (currentUser.id === payload.user.id ||
        (payload.user.mobile && currentUser.mobile === payload.user.mobile))
    ) {
      const updatedMe: User = {
        ...currentUser,
        postPrivacyMode: payload.user.postPrivacyMode || payload.mode,
        postPrivacyUpdatedAt: payload.user.postPrivacyUpdatedAt,
        postPrivacyUpdatedBy: payload.user.postPrivacyUpdatedBy,
      };
      setCurrentUser(updatedMe);
      try {
        localStorage.setItem('bn_current_user', JSON.stringify(updatedMe));
      } catch {}
    }
  };

  const handleUpdateUserPostPrivacy = async (params: {
    targetUserId?: string;
    targetMobile?: string;
    targetUsername?: string;
    mode: 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE';
  }): Promise<{ success?: boolean; message?: string }> => {
    try {
      const res = await fetch('/api/admin/users/post-privacy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...params,
          adminName: currentUser?.fullName || 'एडमिन',
          isAdmin: Boolean(isSuperAdmin || canAccessAdminConsole),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, message: data?.message || 'यूजर पोस्ट प्राइवेसी अपडेट विफल।' };
      }
      applyUserPostPrivacyPayload({ mode: params.mode, user: data.user, posts: data.posts });
      return { success: true, message: data.message };
    } catch (err: any) {
      return { success: false, message: err?.message || 'सर्वर संपर्क त्रुटि।' };
    }
  };

  const handleTrackTicket = (ticketNumber: string) => {
    setTrackedTicket(ticketNumber);
    setCurrentTab('complaints');
  };

  // Mandatory Authentication & Complete Profile Entry Gate:
  // Requires user to Sign Up / Sign In and have all mandatory profile details (Name, Address, 10-digit Mobile) filled before proceeding
  const isProfileComplete = Boolean(
    currentUser &&
      currentUser.fullName?.trim() &&
      currentUser.wardLocality?.trim() &&
      String(currentUser.mobile || '').replace(/\D/g, '').length === 10
  );

  const isPublicLostFoundSection = currentTab === 'more' && moreSection === 'lost-found';
  const isSharedDirectJob = currentTab === 'more' && moreSection === 'jobs' && Boolean(jobItemId);
  const isSharedDirectPost = (currentTab === 'home' || currentTab === 'posts') && Boolean(selectedPostId);
  const isSharedDirectNews = currentTab === 'news' && Boolean(newsItemId || devDarshanItemId);
  const isSharedDirectComplaint = currentTab === 'complaints' && Boolean(trackedTicket);
  const isSharedDirectSubSection = Boolean(activeSubSectionId);
  const isFocusedDirectItemView = Boolean(
    isSharedDirectNews ||
      isSharedDirectComplaint ||
      isSharedDirectPost ||
      isSharedDirectJob ||
      (currentTab === 'more' && moreSection === 'lost-found' && lostFoundItemId) ||
      (currentTab === 'directory' && directoryItemId) ||
      (currentTab === 'avashyakta' && avashyaktaItemId) ||
      (currentTab === 'hospitals' && hospitalItemId) ||
      ((currentTab === 'famous' || currentTab === 'temples' || currentTab === 'food') &&
        famousItemId)
  );
  const isPublicAllowedTab =
    currentTab === 'famous' ||
    currentTab === 'temples' ||
    currentTab === 'food' ||
    currentTab === 'transport' ||
    currentTab === 'hospitals' ||
    currentTab === 'contacts' ||
    currentTab === 'about-sanstha' ||
    currentTab === 'privacy-policy' ||
    currentTab === 'terms-and-conditions' ||
    currentTab === 'disclaimer' ||
    currentTab === 'avashyakta' ||
    currentTab === 'directory' ||
    currentTab === 'sahyog' ||
    isPublicLostFoundSection ||
    isSharedDirectJob ||
    isSharedDirectPost ||
    isSharedDirectNews ||
    isSharedDirectComplaint ||
    isSharedDirectSubSection;

  const isPublicViewMode = !currentUser || !isProfileComplete;

  if (isPublicViewMode && !isPublicAllowedTab) {
    return (
      <>
        {accountBlockedNotice && (
          <div className="bg-rose-700 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-3">
            <span>🚫 {accountBlockedNotice}</span>
            <button
              type="button"
              onClick={() => setAccountBlockedNotice(null)}
              className="p-1 rounded bg-white/20 hover:bg-white/30 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <WelcomeEntryGate
          onAuthSuccess={handleAuthSuccess}
          onOpenAdmin={() => {}}
          initialIncompleteUser={currentUser}
          onOpenPublicView={(sec) => {
            const target = sec || 'famous';
            if (target === 'lost-found') {
              setMoreSection('lost-found');
              setCurrentTab('more');
            } else {
              setCurrentTab(target);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBrowseDirectoryWithoutLogin={() => setCurrentTab('directory')}
          onBrowseSahyogWithoutLogin={() => setCurrentTab('sahyog')}
          onBrowseLostFoundWithoutLogin={() => {
            setMoreSection('lost-found');
            setCurrentTab('more');
          }}
          viewMode={siteViewMode}
          onToggleViewMode={handleToggleSiteViewMode}
        />
        <MobileAutoInstallPrompt />
      </>
    );
  }

  const publicAccessSectionsList = [
    { id: 'famous', label: '🛕 बड़नगर प्रसिद्ध' },
    { id: 'transport', label: '🚌 वाहन समय सारणी' },
    { id: 'hospitals', label: '🏥 अस्पताल और क्लिनिक' },
    { id: 'contacts', label: '📞 अस्पताल जरूरी संपर्क' },
    { id: 'about-sanstha', label: '🏛️ संस्था के बारे में' },
    { id: 'avashyakta', label: '🛠️ आवश्यकता है' },
    { id: 'directory', label: '🏪 स्थानीय बाजार' },
    { id: 'sahyog', label: '🤝 जनसहयोग (Donation)' },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Top Header strictly conforming to Top Bar Contract */}
      <Header
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          clearFocusedDeepLinkItems();
          forceScrollToHeaderTop();
          setCurrentTab(tab);
        }}
        isAdminMode={!isPublicViewMode && isAdminMode && canAccessAdminConsole}
        setIsAdminMode={(mode) => {
          if (!isPublicViewMode && canAccessAdminConsole) {
            setIsAdminMode(mode);
          } else {
            setIsAdminMode(false);
          }
        }}
        currentUser={currentUser}
        isSuperAdmin={!isPublicViewMode && isSuperAdmin}
        onOpenAuthModal={() => {
          if (isPublicViewMode) {
            setCurrentTab('home');
          } else {
            handleOpenAuth('SIGNIN');
          }
        }}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onSelectNotification={handleSelectNotification}
        headerNavOrder={headerNavOrder}
        disabledSections={disabledSections}
        sectionArchitecture={sectionArchitecture}
        onToggleHeaderNavHidden={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? handleToggleHeaderNavHidden
            : undefined
        }
        onMoveHeaderNavOrder={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? handleMoveHeaderNavOrder
            : undefined
        }
        onUpdateExtraHeaderNavIds={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? handleUpdateExtraHeaderNavIds
            : undefined
        }
        onNavigateShortcut={handleNavigateShortcut}
        activeNewsCategory={activeNewsCategory}
        famousSubTab={famousSubTab}
        isPublicViewMode={isPublicViewMode}
        moreSection={moreSection}
        onSelectPublicSection={navigateToService}
        viewMode={siteViewMode}
        onToggleViewMode={handleToggleSiteViewMode}
        onOpenRightMenu={() => setIsRightMenuOpen(true)}
        showRightMenuButton={rightMenuConfig.enabled !== false}
        messengerUnreadCount={messengerUnreadCount}
      />

      {/* Right-Side 3-Line Menu Drawer (Search, Profile, Mobile/Desktop, Messenger, Favorites) */}
      <RightMenuDrawer
        isOpen={isRightMenuOpen}
        onClose={() => setIsRightMenuOpen(false)}
        config={rightMenuConfig}
        currentUser={currentUser}
        isAdmin={Boolean(!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole))}
        isPublicViewMode={isPublicViewMode}
        viewMode={siteViewMode}
        onToggleViewMode={handleToggleSiteViewMode}
        onOpenProfile={() => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          setCurrentTab('profile');
        }}
        onOpenAuthModal={() => handleOpenAuth('SIGNIN')}
        onOpenMessenger={() => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          setCurrentTab('messenger');
        }}
        onOpenAIHub={(tab) => {
          setAiAssistantTab(tab);
          setIsAIAssistantOpen(true);
        }}
        messengerUnreadCount={messengerUnreadCount}
        searchBarConfig={homeSearchBarConfig}
        onUpdateSearchBarConfig={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? handleUpdateHomeSearchBarConfig
            : undefined
        }
        globalSearchDataset={globalSearchDataset}
        onSelectGlobalSearchResult={handleSelectGlobalSearchResult}
        onNavigateFavorite={(sec) => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          if (sec.targetTab === 'more' && sec.targetMoreSection) {
            setMoreSection(sec.targetMoreSection);
            setCurrentTab('more');
          } else {
            setCurrentTab(sec.targetTab);
          }
        }}
        disabledSections={disabledSections}
        sectionArchitecture={sectionArchitecture}
        onOpenAdminRightMenuSettings={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? () => {
                forceScrollToHeaderTop();
                setAdminPortalInitialTab('SECTIONS');
                setIsAdminMode(true);
              }
            : undefined
        }
      />

      {/* Offline Status Connectivity Banner */}
      <OfflineIndicator />

      {/* Immediate Mobile App Install Auto-Prompt */}
      <MobileAutoInstallPrompt />

      {/* Main Viewport Content Container */}
      <main
        className={`flex-1 w-full mx-auto overflow-x-clip ${
          siteViewMode === 'mobile' ? 'p-3 pb-24' : 'max-w-7xl p-3 sm:p-6 pb-24 md:pb-12'
        }`}
      >
        {/* Top Public View Banner: पूरी वेबसाइट देखने के लिए साइन अप करें */}
        {isPublicViewMode && (
          <div className="mb-5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-slate-900 text-white border-2 border-amber-400 p-3.5 sm:p-5 shadow-md space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black shadow-2xs">
                  <span>【 🔓 पब्लिक व्यू (Public View — केवल देखने हेतु) 】</span>
                </div>
                <h2 className="text-sm sm:text-base font-black text-white leading-snug">
                  पूरी वेबसाइट देखने के लिए साइन अप करें
                </h2>
                <p className="text-[11px] sm:text-xs text-blue-100 leading-relaxed">
                  पब्लिक एक्सेस में केवल पब्लिक सेक्शन (बड़नगर प्रसिद्ध, अस्पताल जरूरी संपर्क, संस्था के बारे में, आवश्यकता है, स्थानीय बाजार एवं जनसहयोग) देखे जा सकते हैं। सभी सेवाओं का उपयोग करने हेतु साइन अप करें।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminMode(false);
                    setCurrentTab('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                >
                  <span>🔐 पूरी वेबसाइट देखने के लिए साइन अप करें</span>
                </button>
              </div>
            </div>

            {/* Bracketed Quick Switcher for the 7 Public Access Sections */}
            <div className="pt-2 border-t border-white/15">
              <div className="text-[10px] font-bold text-amber-300 mb-1.5">
                【 पब्लिक एक्सेस सेक्शन (केवल देखने हेतु — क्लिक कर देखें) 】
              </div>
              <div className="flex flex-wrap gap-1.5">
                {publicAccessSectionsList.map((sec) => {
                  const isActive =
                    sec.id === 'lost-found'
                      ? currentTab === 'more' && moreSection === 'lost-found'
                      : sec.id === 'famous'
                        ? currentTab === 'famous' || currentTab === 'temples' || currentTab === 'food'
                        : currentTab === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => navigateToService(sec.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition cursor-pointer border ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                          : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {!isPublicViewMode &&
          !isAdminMode &&
          !isSuperAdmin &&
          currentUser?.promotion?.isPromoted &&
          getSectionPerms(activeSectionKey).enabled && (
            <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white border border-indigo-700 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                  👑 {currentUser.promotion.promotedTitle || 'सेक्शन प्रभारी'}
                </span>
                <span className="text-xs font-bold text-blue-100">
                  आपको <strong>{activeSectionInfo.label}</strong> सेक्शन के लिए प्रमोट किया गया है।
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                {getSectionPerms(activeSectionKey).canAdd && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                    ➕ नया जोड़ना
                  </span>
                )}
                {getSectionPerms(activeSectionKey).canEdit && (
                  <span className="px-2 py-0.5 rounded bg-blue-500/20 border border-blue-400/40 text-blue-200">
                    ✏️ एडिट करना
                  </span>
                )}
                {getSectionPerms(activeSectionKey).canVerifyOrStatus && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                    ✅ स्टेटस/सत्यापन
                  </span>
                )}
                {getSectionPerms(activeSectionKey).canDelete && (
                  <span className="px-2 py-0.5 rounded bg-red-500/20 border border-red-400/40 text-red-200">
                    🗑️ डिलीट करना
                  </span>
                )}
                {getSectionPerms(activeSectionKey).canExportData && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200">
                    📥 रिपोर्ट/डेटा
                  </span>
                )}
              </div>
            </div>
          )}

        {/* Quick 1-tap Male / Female / Other selector banner for existing logged-in accounts missing gender */}
        {!isPublicViewMode &&
          !isAdminMode &&
          currentUser &&
          !currentUser.gender &&
          !dismissedGenderBanner &&
          currentTab !== 'profile' && (
            <div className="mb-4 p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-pink-50 border border-indigo-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-900">
                  अपनी प्रोफाइल पूरी करें — लिंग चुनें (Male / Female / Other)
                </div>
                <p className="text-[11px] text-slate-600">
                  आपके अकाउंट में अभी पुरुष / महिला / अन्य चयनित नहीं है। कृपया नीचे चुनें (या प्रोफाइल एडिट से भी बदल सकते हैं):
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  disabled={savingQuickGender !== null}
                  onClick={async () => {
                    setSavingQuickGender('MALE');
                    try {
                      await handleUpdateProfile({ gender: 'MALE' });
                    } catch {
                      // fallback silently, user can also edit in Profile
                    } finally {
                      setSavingQuickGender(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  {savingQuickGender === 'MALE' ? 'सहेजा जा रहा...' : '👨 पुरुष (Male)'}
                </button>
                <button
                  type="button"
                  disabled={savingQuickGender !== null}
                  onClick={async () => {
                    setSavingQuickGender('FEMALE');
                    try {
                      await handleUpdateProfile({ gender: 'FEMALE', bloodGroup: undefined });
                    } catch {
                      // fallback silently, user can also edit in Profile
                    } finally {
                      setSavingQuickGender(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-black shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  {savingQuickGender === 'FEMALE' ? 'सहेजा जा रहा...' : '👩 महिला (Female)'}
                </button>
                <button
                  type="button"
                  disabled={savingQuickGender !== null}
                  onClick={async () => {
                    setSavingQuickGender('OTHER');
                    try {
                      await handleUpdateProfile({ gender: 'OTHER' });
                    } catch {
                      // fallback silently, user can also edit in Profile
                    } finally {
                      setSavingQuickGender(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-2xs transition cursor-pointer disabled:opacity-60"
                >
                  {savingQuickGender === 'OTHER' ? 'सहेजा जा रहा...' : '🧑 अन्य (Other)'}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedGenderBanner(true)}
                  aria-label="बंद करें"
                  title="अभी के लिए बंद करें"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

        <Suspense fallback={<LazyViewFallback />}>
        <SectionMountScrollReset viewKey={activeViewScrollKey} />
        {isAdminMode && canAccessAdminConsole ? (
          <AdminPortalView
            bloodDonors={bloodDonors}
            complaints={complaints.filter((c) => !isIdDeleted(c.id, c.ticketNumber))}
            bloodRequests={bloodRequests}
            campaigns={campaigns}
            transactions={transactions}
            auditLogs={auditLogs}
            onUpdateComplaintStatus={handleUpdateComplaintStatus}
            onDeleteComplaint={
              getSectionPerms('complaints').canDelete ? handleDeleteComplaint : undefined
            }
            onDeleteComplaintUpdate={
              getSectionPerms('complaints').canDelete ? handleDeleteComplaintUpdate : undefined
            }
            onExitAdmin={() => setIsAdminMode(false)}
            onNavigateCulture={() => {
              setIsAdminMode(false);
              setFamousSubTab('TEMPLES');
              setCurrentTab('famous');
            }}
            temples={temples.filter((t) => !isIdDeleted(t.id))}
            foodShops={foodShops.filter((f) => !isIdDeleted(f.id))}
            gauravList={gauravList.filter((g) => !isIdDeleted(g.id))}
            onAddTemple={getSectionPerms('temples').canAdd ? handleAddTemple : undefined}
            onDeleteTemple={getSectionPerms('temples').canDelete ? handleDeleteTemple : undefined}
            onAddFoodShop={getSectionPerms('food').canAdd ? handleAddFoodShop : undefined}
            onDeleteFoodShop={getSectionPerms('food').canDelete ? handleDeleteFoodShop : undefined}
            onAddGaurav={handleAddGaurav}
            onUpdateGaurav={handleUpdateGaurav}
            onDeleteGaurav={handleDeleteGaurav}
            mandiBhav={mandiBhav}
            mandiNotice={mandiNotice}
            onUpdateMandiNotice={
              getSectionPerms('mandi').canEdit || getSectionPerms('mandi').canAdd
                ? handleUpdateMandiNotice
                : undefined
            }
            onUpdateMandiRate={
              getSectionPerms('mandi').canEdit || getSectionPerms('mandi').canAdd
                ? handleUpdateMandiRate
                : undefined
            }
            onAutoRefreshMandi={handleAutoRefreshMandi}
            lastMandiSync={mandiLastSync}
            homeSectionOrder={homeSectionOrder}
            serviceCardsOrder={serviceCardsOrder}
            headerNavOrder={headerNavOrder}
            disabledSections={disabledSections}
            hiddenHeaderNavIds={sectionArchitecture.hiddenHeaderNavIds || []}
            onToggleHeaderNavHidden={canAccessAdminConsole ? handleToggleHeaderNavHidden : undefined}
            searchBarConfig={homeSearchBarConfig}
            rightMenuConfig={rightMenuConfig}
            initialAdminTab={adminPortalInitialTab}
            onUpdateLayoutOrder={canAccessAdminConsole ? handleUpdateLayoutOrder : undefined}
            jobs={jobs.filter((j) => !isIdDeleted(j.id))}
            volunteers={volunteers.filter((v) => !isIdDeleted(v.id))}
            onDeleteJob={getSectionPerms('jobs').canDelete ? handleDeleteJob : undefined}
            onDeleteVolunteer={
              getSectionPerms('volunteers').canDelete ? handleDeleteVolunteer : undefined
            }
            contacts={contacts.filter((c) => !isIdDeleted(c.id))}
            onAddContact={getSectionPerms('contacts').canAdd ? handleAddContact : undefined}
            onDeleteContact={
              getSectionPerms('contacts').canDelete ? handleDeleteContact : undefined
            }
            onRestoreItem={canAccessAdminConsole ? handleRestoreItem : undefined}
            currentUser={currentUser}
            isSuperAdmin={isSuperAdmin}
            onUserPromoted={(updatedUser) => {
              if (
                currentUser &&
                (currentUser.mobile === updatedUser.mobile || currentUser.id === updatedUser.id)
              ) {
                setCurrentUser(updatedUser);
                try {
                  localStorage.setItem('bn_current_user', JSON.stringify(updatedUser));
                } catch {}
              }
              propagateProfileNameInClientState({
                userId: updatedUser.id,
                mobile: updatedUser.mobile,
                username: updatedUser.username,
                newName: updatedUser.fullName,
                newWard: updatedUser.wardLocality,
              });
            }}
            onUserModerationUpdated={handleUserModerationUpdated}
            onUserPostPrivacyUpdated={applyUserPostPrivacyPayload}
            sansthaMembers={sansthaMembers.filter((m) => !isIdDeleted(m.id))}
            onDeleteMember={
              isSuperAdmin || canAccessAdminConsole || getSectionPerms('membership').canDelete
                ? handleDeleteMember
                : undefined
            }
            footerSocialConfig={footerSocialConfig}
            onUpdateFooterSocialConfig={handleUpdateFooterSocialConfig}
            adBannersConfig={adBannersConfig}
            onUpdateAdBannersConfig={handleUpdateAdBannersConfig}
            newspapers={newspapers.filter((n) => !isIdDeleted(n.id))}
            onAddNewspaperSection={handleAddNewspaperSection}
            onUpdateNewspaperSection={handleUpdateNewspaperSection}
            onDeleteNewspaperSection={handleDeleteNewspaperSection}
            onReorderNewspaperSections={handleReorderNewspaperSections}
            onAddNewspaperEdition={handleAddNewspaperEdition}
            onUpdateNewspaperEdition={handleUpdateNewspaperEdition}
            onDeleteNewspaperEdition={handleDeleteNewspaperEdition}
            onCreateSocialPost={handleCreateSocialPost}
            businesses={businesses.filter((b) => !isIdDeleted(b.id))}
            onApproveBusiness={handleApproveBusiness}
            onRejectBusiness={handleRejectBusiness}
            hospitals={hospitals.filter((h) => !isIdDeleted(h.id))}
            avashyaktaList={avashyaktaList.filter((w) => !isIdDeleted(w.id))}
            onApproveHospital={handleApproveHospital}
            onRejectHospital={handleRejectHospital}
            onApproveAvashyakta={handleApproveAvashyakta}
            onRejectAvashyakta={handleRejectAvashyakta}
            onApproveRental={handleApproveRental}
            onRejectRental={handleRejectRental}
          />
        ) : (
          <>
            {currentTab !== 'profile' && !isFocusedDirectItemView && !isSharedDirectSubSection && (
              <AdBannerZone
                zone="PAGE_TOP"
                currentTab={currentTab}
                config={adBannersConfig}
                isAdmin={Boolean(
                  !isPublicViewMode &&
                    (isSuperAdmin || canAccessAdminConsole || getSectionPerms('home').enabled)
                )}
                onUpdateConfig={handleUpdateAdBannersConfig}
              />
            )}

            {currentTab !== 'profile' && !isFocusedDirectItemView && (
              <SectionSubSectionsSuite
                sectionId={activeSectionKey}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms(activeSectionKey).enabled ||
                    getSectionPerms(activeSectionKey).canEdit ||
                    getSectionPerms(activeSectionKey).canAdd ||
                    getSectionPerms(activeSectionKey).canDelete)
                }
                architecture={sectionArchitecture}
                onUpdateArchitecture={handleUpdateSectionArchitecture}
                disabledSections={disabledSections}
                onToggleMainSectionDisabled={handleToggleMainSectionDisabled}
                onNavigateSection={(secId) => {
                  setIsAdminMode(false);
                  setActiveSubSectionId(undefined);
                  setCurrentTab(secId);
                }}
                position="TOP"
                selectedSubSectionId={activeSubSectionId}
                onSelectSubSection={(subId) => setActiveSubSectionId(subId)}
                onMarkDeleted={markIdsPermanentlyDeleted}
              />
            )}

            {(currentTab === 'home' || currentTab === 'posts') && (
              <HomeView
                mode={currentTab === 'posts' ? 'POSTS' : 'HOME'}
                onSelectService={navigateToService}
                featuredCampaign={campaigns[0] || null}
                onOpenContributeModal={(camp) => setContributeModalCampaign(camp)}
                complaints={complaints.filter((c) => !isIdDeleted(c.id, c.ticketNumber))}
                onTrackTicket={handleTrackTicket}
                currentUser={currentUser}
                onOpenAuthModal={handleOpenAuth}
                isAdmin={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('home').enabled ||
                  getSectionPerms('posts').enabled
                }
                isSuperOrMainAdmin={isSuperAdmin}
                onOpenAdminPortal={() => {
                  if (canAccessAdminConsole) setIsAdminMode(true);
                }}
                socialPosts={socialPosts.filter((p) => !isIdDeleted(p.id))}
                stories={stories.filter((s) => !isIdDeleted(s.id))}
                onCreateStory={handleCreateStory}
                onLikeStory={handleLikeStory}
                onDeleteStory={handleDeleteStory}
                onCreateSocialPost={handleCreateSocialPost}
                onLikeSocialPost={handleLikeSocialPost}
                onCommentSocialPost={handleCommentSocialPost}
                onUpdateSocialPost={handleUpdateSocialPost}
                onDeleteSocialPost={handleDeleteSocialPost}
                onRefreshSocialFeed={handleRefreshSocialFeed}
                isRefreshingSocial={isRefreshingSocial}
                homeSectionOrder={homeSectionOrder}
                serviceCardsOrder={serviceCardsOrder}
                headerNavOrder={headerNavOrder}
                disabledSections={disabledSections}
                sectionArchitecture={sectionArchitecture}
                onUpdateSectionArchitecture={handleUpdateSectionArchitecture}
                onUpdateLayoutOrder={
                  isSuperAdmin || getSectionPerms('home').enabled || canAccessAdminConsole
                    ? handleUpdateLayoutOrder
                    : undefined
                }
                selectedPostId={selectedPostId}
                onSelectPost={(pid) => setSelectedPostId(pid || undefined)}
                businesses={businesses.filter(
                  (b) =>
                    !isIdDeleted(b.id) &&
                    !b.isHidden &&
                    (!b.approvalStatus || b.approvalStatus === 'APPROVED')
                )}
                savedPostIds={savedPostIds}
                onToggleSavePost={handleToggleSaveSocialPost}
                onTogglePinPost={handleTogglePinSocialPost}
                onReportPost={handleReportSocialPost}
                onShareBusinessToPost={handleShareBusinessToSocialPost}
                onOpenNewspaperFolder={(newspaperId, dateKey) => {
                  setSelectedNewspaperFolder({ newspaperId, dateKey });
                  setIsAdminMode(false);
                  setCurrentTab('newspapers');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                middleAdSlot={
                  <AdBannerZone
                    zone="HOME_MIDDLE"
                    currentTab={currentTab}
                    config={adBannersConfig}
                    isAdmin={Boolean(
                      !isPublicViewMode &&
                        (isSuperAdmin || canAccessAdminConsole || getSectionPerms('home').enabled)
                    )}
                    onUpdateConfig={handleUpdateAdBannersConfig}
                  />
                }
                searchBarConfig={homeSearchBarConfig}
                onUpdateSearchBarConfig={
                  !isPublicViewMode &&
                  (isSuperAdmin || getSectionPerms('home').enabled || canAccessAdminConsole)
                    ? handleUpdateHomeSearchBarConfig
                    : undefined
                }
                globalSearchDataset={globalSearchDataset}
                onSelectGlobalSearchResult={handleSelectGlobalSearchResult}
                friendshipState={friendshipState}
                onOpenFriendsModal={handleOpenFriendsModal}
                onSendFriendRequest={handleSendFriendRequest}
                onRespondFriendRequest={handleRespondFriendRequest}
                onUpdateUserPostPrivacy={
                  !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
                    ? handleUpdateUserPostPrivacy
                    : undefined
                }
              />
            )}

            {currentTab === 'rentals' && (
              <RentalPropertyAndItemsView
                currentUser={isPublicViewMode ? null : currentUser}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('home').enabled ||
                    getSectionPerms('rentals').enabled ||
                    getSectionPerms('rentals').canEdit ||
                    getSectionPerms('rentals').canAdd ||
                    getSectionPerms('rentals').canDelete)
                }
                onStartSelfListingRental={handleStartSelfListingRental}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('rentals').enabled ||
                    getSectionPerms('home').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['rentals']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('rentals').enabled ||
                    getSectionPerms('home').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('rentals', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'profile' && currentUser && (
              <ProfileView
                currentUser={currentUser}
                complaints={complaints.filter((c) => !isIdDeleted(c.id, c.ticketNumber))}
                transactions={transactions}
                bloodDonors={bloodDonors}
                socialPosts={socialPosts.filter((p) => !isIdDeleted(p.id))}
                savedPostIds={savedPostIds}
                onToggleSavePost={handleToggleSaveSocialPost}
                onTogglePinPost={handleTogglePinSocialPost}
                isAdmin={isSuperAdmin || canAccessAdminConsole || getSectionPerms('home').enabled}
                isSuperOrMainAdmin={isSuperAdmin}
                onOpenSavedPost={(pid) => {
                  setSelectedPostId(pid);
                  setCurrentTab('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                onTrackTicket={handleTrackTicket}
                appLanguage={appLanguage}
                onChangeAppLanguage={handleChangeAppLanguage}
                isTranslating={isTranslating}
                translationError={translationError}
                friendshipState={friendshipState}
                onOpenFriendsModal={handleOpenFriendsModal}
                businesses={businesses.filter((b) => !isIdDeleted(b.id))}
                hospitals={hospitals.filter((h) => !isIdDeleted(h.id))}
                avashyaktaList={avashyaktaList.filter((w) => !isIdDeleted(w.id))}
                devDarshanItems={devDarshanItems.filter((d) => !isIdDeleted(d.id))}
                jobs={jobs.filter((j) => !isIdDeleted(j.id))}
                lostFoundItems={lostFoundItems.filter((lf) => !isIdDeleted(lf.id))}
                bloodRequests={bloodRequests.filter((br) => !isIdDeleted(br.id))}
                opinions={opinions.filter((o) => !isIdDeleted(o.id))}
                news={news.filter((n) => !isIdDeleted(n.id))}
                volunteers={volunteers.filter((v) => !isIdDeleted(v.id))}
                assistanceRequests={assistanceRequests.filter((a) => !isIdDeleted(a.id))}
                sansthaMembers={sansthaMembers.filter((m) => !isIdDeleted(m.id))}
                onNavigateActivity={handleNavigateProfileActivity}
              />
            )}

            {currentTab === 'messenger' && (
              <MessengerView
                currentUser={currentUser}
                onOpenAuthModal={() => handleOpenAuth('SIGNIN')}
                initialPeerId={initialMessengerPeerId}
                onClearInitialPeer={() => setInitialMessengerPeerId(null)}
                onUnreadCountChange={(count) => setMessengerUnreadCount(count)}
                isAdmin={Boolean(!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole))}
              />
            )}

            {currentTab === 'notifications' && (
              <NotificationCenterView
                notifications={notifications}
                currentUser={currentUser}
                isAdmin={Boolean(!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole))}
                onMarkNotificationRead={handleMarkNotificationRead}
                onSelectNotification={handleSelectNotification}
                onDeleteNotification={handleDeleteNotification}
                onRefreshNotifications={() => fetchNotificationsAndStories(currentUser, false)}
                onTestNotificationSound={playNotificationChime}
              />
            )}

            {currentTab === 'membership' && (
              <MembershipView
                currentUser={currentUser}
                members={sansthaMembers.filter((m) => !isIdDeleted(m.id))}
                rules={membershipRules}
                isAdmin={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('membership').enabled
                }
                canEditRules={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('membership').canEdit ||
                  getSectionPerms('membership').canAdd
                }
                canDeleteMember={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('membership').canDelete
                }
                onRegisterOrUpdateMember={handleRegisterOrUpdateMember}
                onContribute={handleContribute}
                onUpdateRules={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('membership').canEdit ||
                  getSectionPerms('membership').canAdd
                    ? handleUpdateMembershipRules
                    : undefined
                }
                onDeleteMember={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('membership').canDelete
                    ? handleDeleteMember
                    : undefined
                }
                activeMembershipType={membershipType}
                onMembershipTypeChange={setMembershipType}
                pendingBusinessDraft={pendingBusinessDraft}
                onCompletePendingBusiness={handleCompletePendingBusinessForApproval}
                onClearPendingBusiness={handleClearPendingBusinessDraft}
                pendingListing={pendingSahyogListing}
                onCompletePendingListing={handleCompletePendingSahyogListing}
                onClearPendingListing={handleClearPendingSahyogListing}
              />
            )}

            {currentTab === 'newspapers' && (
              <NewspapersView
                newspapers={newspapers.filter((n) => !isIdDeleted(n.id))}
                currentUser={currentUser}
                isAdmin={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('newspapers').enabled ||
                  getSectionPerms('news').enabled
                }
                canAdd={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('newspapers').canAdd ||
                  getSectionPerms('news').canAdd
                }
                canEdit={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('newspapers').canEdit ||
                  getSectionPerms('news').canEdit
                }
                canDelete={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('newspapers').canDelete ||
                  getSectionPerms('news').canDelete
                }
                onAddNewspaperSection={handleAddNewspaperSection}
                onUpdateNewspaperSection={handleUpdateNewspaperSection}
                onDeleteNewspaperSection={handleDeleteNewspaperSection}
                onReorderNewspaperSections={handleReorderNewspaperSections}
                onAddEdition={handleAddNewspaperEdition}
                onUpdateEdition={handleUpdateNewspaperEdition}
                onDeleteEdition={handleDeleteNewspaperEdition}
                onCreateSocialPost={handleCreateSocialPost}
                selectedNewspaperId={selectedNewspaperFolder?.newspaperId}
                selectedDateKey={selectedNewspaperFolder?.dateKey}
              />
            )}

            {currentTab === 'blood' && (
              <BloodDonationView
                donors={bloodDonors.filter((d) => !isIdDeleted(d.id))}
                requests={bloodRequests.filter((r) => !isIdDeleted(r.id))}
                currentUser={currentUser}
                onRegisterDonor={handleRegisterDonor}
                onSubmitRequest={handleSubmitBloodRequest}
                isAdmin={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('blood').enabled
                }
                onUpdateDonor={handleUpdateDonor}
                onDeleteDonor={!isPublicViewMode && currentUser ? handleDeleteDonor : undefined}
                onUpdateRequest={
                  !isPublicViewMode && currentUser ? handleUpdateBloodRequest : undefined
                }
                onDeleteRequest={
                  !isPublicViewMode && currentUser ? handleDeleteBloodRequest : undefined
                }
                onOpenAuthModal={() => handleOpenAuth('SIGNIN')}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('blood').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['blood']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('blood').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('blood', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'complaints' && (
              <CivicComplaintsView
                complaints={complaints.filter((c) => !isIdDeleted(c.id, c.ticketNumber))}
                onSubmitComplaint={handleSubmitComplaint}
                onLikeComplaint={handleLikeComplaint}
                onCommentComplaint={handleCommentComplaint}
                onUpdateComplaintStatus={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('complaints').canVerifyOrStatus ||
                  getSectionPerms('complaints').canEdit
                    ? handleUpdateComplaintStatus
                    : undefined
                }
                onUpdateComplaint={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('complaints').canEdit
                    ? handleUpdateComplaint
                    : undefined
                }
                onDeleteComplaint={
                  !isPublicViewMode && currentUser ? handleDeleteComplaint : undefined
                }
                onDeleteComplaintUpdate={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('complaints').canDelete
                    ? handleDeleteComplaintUpdate
                    : undefined
                }
                isSuperAdmin={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('complaints').canVerifyOrStatus ||
                  getSectionPerms('complaints').canEdit ||
                  getSectionPerms('complaints').canDelete
                }
                initialTrackTicket={trackedTicket}
                onSelectTrackTicket={(ticket) => setTrackedTicket(ticket || undefined)}
                onClearTrackTicket={() => setTrackedTicket(undefined)}
                currentUser={currentUser}
                onOpenAuthModal={() => handleOpenAuth('SIGNIN')}
              />
            )}

            {currentTab === 'sahyog' && (
              <SahyogView
                campaigns={campaigns}
                transactions={transactions}
                onContribute={handleContribute}
                onUpdateTransactionUtr={handleUpdateTransactionUtr}
                currentUser={currentUser}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('sahyog').enabled ||
                    Boolean(
                      currentUser &&
                        [
                          'SUPER_ADMIN',
                          'MAIN_ADMIN',
                          'PUBLIC_GRIEVANCE_ADMIN',
                          'DONATION_CAMPAIGN_ADMIN',
                        ].includes(currentUser.role || '')
                    ))
                }
              />
            )}

            {currentTab === 'directory' && (
              <DirectoryView
                businesses={businesses.filter((b) => !isIdDeleted(b.id))}
                categories={directoryCategories}
                onUpdateCategories={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('directory').enabled ||
                    getSectionPerms('directory').canAdd ||
                    getSectionPerms('directory').canEdit ||
                    getSectionPerms('directory').canDelete)
                    ? handleUpdateDirectoryCategories
                    : undefined
                }
                onAddBusiness={handleAddBusiness}
                onUpdateBusiness={!isPublicViewMode ? handleUpdateBusiness : undefined}
                onDeleteBusiness={!isPublicViewMode ? handleDeleteBusiness : undefined}
                onStartSelfListing={handleStartSelfListingBusiness}
                onApproveBusiness={
                  !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
                    ? handleApproveBusiness
                    : undefined
                }
                onRejectBusiness={
                  !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
                    ? handleRejectBusiness
                    : undefined
                }
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    Boolean(currentUser?.promotion?.isPromoted) ||
                    getSectionPerms('directory').enabled ||
                    getSectionPerms('directory').canAdd ||
                    getSectionPerms('directory').canEdit ||
                    getSectionPerms('directory').canDelete)
                }
                selectedBusinessId={directoryItemId}
                onSelectBusiness={(id) => {
                  setDirectoryItemId(id || undefined);
                  if (!id) setDirectoryProductId(undefined);
                }}
                selectedProductId={directoryProductId}
                onSelectProduct={(prodId) => setDirectoryProductId(prodId || undefined)}
                currentUser={isPublicViewMode ? null : currentUser}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                onSubmitBusinessReview={
                  !isPublicViewMode
                    ? async (businessId, reviews, latestReview) => {
                        await handleUpdateBusiness(businessId, { reviews, latestReview });
                      }
                    : undefined
                }
                onShareBusinessToPost={handleShareBusinessToSocialPost}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('directory').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['directory']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('directory').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('directory', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'hospitals' && (
              <HospitalsView
                hospitals={hospitals.filter((h) => !isIdDeleted(h.id))}
                currentUser={isPublicViewMode ? null : currentUser}
                highlightedHospitalId={hospitalItemId}
                onClearHighlightedHospital={() => setHospitalItemId(undefined)}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('hospitals').enabled ||
                    getSectionPerms('contacts').enabled)
                }
                onAddHospital={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('hospitals').canAdd ||
                    getSectionPerms('contacts').canAdd)
                    ? handleAddHospital
                    : undefined
                }
                onStartSelfListing={handleStartSelfListingHospital}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                onUpdateHospital={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('hospitals').canEdit ||
                    getSectionPerms('contacts').canEdit ||
                    Boolean(currentUser))
                    ? handleUpdateHospital
                    : undefined
                }
                onDeleteHospital={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('hospitals').canDelete ||
                    getSectionPerms('contacts').canDelete)
                    ? handleDeleteHospital
                    : undefined
                }
                onSubmitDoctorReview={handleSubmitDoctorReview}
                onDeleteDoctorReview={!isPublicViewMode ? handleDeleteDoctorReview : undefined}
                onSubmitHospitalReview={handleSubmitHospitalReview}
                onDeleteHospitalReview={!isPublicViewMode ? handleDeleteHospitalReview : undefined}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('hospitals').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['hospitals']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('hospitals').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('hospitals', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'contacts' && (
              <EmergencyContactsView
                contacts={contacts.filter((c) => !isIdDeleted(c.id))}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('contacts').enabled)
                }
                onAddContact={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('contacts').canAdd)
                    ? handleAddContact
                    : undefined
                }
                onUpdateContact={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('contacts').canEdit)
                    ? handleUpdateContact
                    : undefined
                }
                onDeleteContact={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('contacts').canDelete)
                    ? handleDeleteContact
                    : undefined
                }
              />
            )}

            {currentTab === 'news' && (
              <NewsView
                news={news.filter((n) => !isIdDeleted(n.id))}
                mandiBhav={mandiBhav}
                onAddNews={handleAddNews}
                onUpdateNews={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').canEdit
                    ? handleUpdateNews
                    : undefined
                }
                onDeleteNews={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').canDelete
                    ? handleDeleteNews
                    : undefined
                }
                isAdmin={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('news').enabled ||
                  getSectionPerms('mandi').enabled
                }
                currentUser={currentUser}
                devDarshanItems={devDarshanItems.filter((d) => !isIdDeleted(d.id))}
                onAddDevDarshan={handleAddDevDarshan}
                onUpdateDevDarshan={handleUpdateDevDarshan}
                onDeleteDevDarshan={handleDeleteDevDarshan}
                devDarshanPromoters={devDarshanPromoters}
                onAssignDevDarshanPromoter={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled
                    ? handleAssignDevDarshanPromoter
                    : undefined
                }
                onUpdateDevDarshanPromoter={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled
                    ? handleUpdateDevDarshanPromoter
                    : undefined
                }
                onDeleteDevDarshanPromoter={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled
                    ? handleDeleteDevDarshanPromoter
                    : undefined
                }
                mandiNotice={mandiNotice}
                mandiHistoryByDate={mandiHistoryByDate}
                onPublishDailyMandi={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('mandi').canEdit ||
                  getSectionPerms('mandi').canAdd ||
                  getSectionPerms('news').canEdit
                    ? handlePublishDailyMandi
                    : undefined
                }
                onUpdateMandiNotice={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('mandi').canEdit ||
                  getSectionPerms('mandi').canAdd ||
                  getSectionPerms('news').canEdit
                    ? handleUpdateMandiNotice
                    : undefined
                }
                onUpdateMandiRate={
                  isSuperAdmin ||
                  canAccessAdminConsole ||
                  getSectionPerms('mandi').canEdit ||
                  getSectionPerms('mandi').canAdd ||
                  getSectionPerms('news').canEdit
                    ? handleUpdateMandiRate
                    : undefined
                }
                onAddMandiItem={
                  isSuperAdmin || canAccessAdminConsole ? handleAddMandiItem : undefined
                }
                onDeleteMandiItem={
                  isSuperAdmin || canAccessAdminConsole ? handleDeleteMandiItem : undefined
                }
                onAutoRefreshMandi={handleAutoRefreshMandi}
                lastMandiSync={mandiLastSync}
                onCreateSocialPost={handleCreateSocialPost}
                onRequireAuth={() => handleOpenAuth('SIGNIN')}
                initialCategory={newsInitialCategory}
                onCategoryChange={setActiveNewsCategory}
                initialMandiDate={newsInitialMandiDate}
                selectedNewsId={newsItemId}
                onSelectNews={(id) => {
                  setNewsItemId(id || undefined);
                  if (id) setDevDarshanItemId(undefined);
                }}
                selectedDevDarshanId={devDarshanItemId}
                onSelectDevDarshan={(id) => {
                  setDevDarshanItemId(id || undefined);
                  if (id) setNewsItemId(undefined);
                }}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['news']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('news').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('news', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'polls' && (
              <PollsView
                polls={polls.filter((p) => !isIdDeleted(p.id))}
                onVote={handleVote}
                opinions={opinions.filter((o) => !isIdDeleted(o.id))}
                onSubmitOpinion={handleSubmitOpinion}
                onLikeOpinion={handleLikeOpinion}
                currentUser={currentUser}
                activeSubTab={pollsSubTab}
                onSubTabChange={(sub) => setPollsSubTab(sub)}
                isAdmin={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').enabled
                }
                onUpdateOpinion={
                  !isPublicViewMode && currentUser ? handleUpdateOpinion : undefined
                }
                onDeleteOpinion={
                  !isPublicViewMode && currentUser ? handleDeleteOpinion : undefined
                }
                onAddPoll={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').canAdd
                    ? handleAddPoll
                    : undefined
                }
                onUpdatePoll={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').canEdit
                    ? handleUpdatePoll
                    : undefined
                }
                onDeletePoll={
                  isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').canDelete
                    ? handleDeletePoll
                    : undefined
                }
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['polls']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('polls').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('polls', orderedIds)
                    : undefined
                }
              />
            )}

            {(currentTab === 'famous' || currentTab === 'temples' || currentTab === 'food') && (
              <FamousCultureView
                temples={temples.filter((t) => !isIdDeleted(t.id))}
                foodShops={foodShops.filter((f) => !isIdDeleted(f.id))}
                gauravList={gauravList.filter((g) => !isIdDeleted(g.id))}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('famous').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['famous']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('famous').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('famous', orderedIds)
                    : undefined
                }
                isAdminTemples={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').enabled ||
                    getSectionPerms('temples').enabled)
                }
                isAdminFood={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').enabled ||
                    getSectionPerms('food').enabled)
                }
                isAdminGaurav={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').enabled ||
                    getSectionPerms('gaurav').enabled ||
                    getSectionPerms('temples').enabled)
                }
                onAddTemple={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canAdd ||
                    getSectionPerms('temples').canAdd)
                    ? handleAddTemple
                    : async () => {}
                }
                onUpdateTemple={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canEdit ||
                    getSectionPerms('temples').canEdit)
                    ? handleUpdateTemple
                    : undefined
                }
                onDeleteTemple={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canDelete ||
                    getSectionPerms('temples').canDelete)
                    ? handleDeleteTemple
                    : async () => {}
                }
                onAddFoodShop={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canAdd ||
                    getSectionPerms('food').canAdd)
                    ? handleAddFoodShop
                    : async () => {}
                }
                onUpdateFoodShop={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canEdit ||
                    getSectionPerms('food').canEdit)
                    ? handleUpdateFoodShop
                    : undefined
                }
                onDeleteFoodShop={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canDelete ||
                    getSectionPerms('food').canDelete)
                    ? handleDeleteFoodShop
                    : async () => {}
                }
                onAddGaurav={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canAdd ||
                    getSectionPerms('gaurav').canAdd ||
                    getSectionPerms('temples').canAdd)
                    ? handleAddGaurav
                    : async () => {}
                }
                onUpdateGaurav={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canEdit ||
                    getSectionPerms('gaurav').canEdit ||
                    getSectionPerms('temples').canEdit)
                    ? handleUpdateGaurav
                    : undefined
                }
                onDeleteGaurav={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('famous').canDelete ||
                    getSectionPerms('gaurav').canDelete ||
                    getSectionPerms('temples').canDelete)
                    ? handleDeleteGaurav
                    : async () => {}
                }
                initialSubTab={currentTab === 'food' ? 'FOOD' : famousSubTab}
                onSubTabChange={(subTab) => {
                  setFamousSubTab(subTab);
                  setFamousItemId(undefined);
                }}
                selectedItemId={famousItemId}
                onSelectItem={(itemId) => setFamousItemId(itemId)}
              />
            )}

            {currentTab === 'avashyakta' && (
              <AvashyaktaView
                workers={avashyaktaList.filter((w) => !isIdDeleted(w.id))}
                categories={avashyaktaCategories}
                onUpdateCategories={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled ||
                    getSectionPerms('avashyakta').canAdd ||
                    getSectionPerms('avashyakta').canEdit ||
                    getSectionPerms('avashyakta').canDelete)
                    ? handleUpdateAvashyaktaCategories
                    : undefined
                }
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled)
                }
                onAddWorker={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled ||
                    getSectionPerms('avashyakta').canAdd)
                    ? handleAddAvashyakta
                    : undefined
                }
                onUpdateWorker={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled ||
                    getSectionPerms('avashyakta').canEdit)
                    ? handleUpdateAvashyakta
                    : undefined
                }
                onDeleteWorker={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled ||
                    getSectionPerms('avashyakta').canDelete)
                    ? handleDeleteAvashyakta
                    : undefined
                }
                onReorderWorkers={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('avashyakta').enabled ||
                    getSectionPerms('avashyakta').canEdit)
                    ? handleReorderAvashyakta
                    : undefined
                }
                onStartSelfListing={handleStartSelfListingAvashyakta}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                selectedWorkerId={avashyaktaItemId}
                onSelectWorker={(id) => setAvashyaktaItemId(id || undefined)}
                currentUser={isPublicViewMode ? null : currentUser}
                onUpdateWorkerContent={
                  !isPublicViewMode
                    ? async (workerId, patch) => {
                        await handleUpdateAvashyakta(workerId, patch);
                      }
                    : undefined
                }
                onSubmitReview={
                  !isPublicViewMode
                    ? async (workerId, reviews) => {
                        await handleUpdateAvashyakta(workerId, { reviews });
                      }
                    : undefined
                }
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('avashyakta').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['avashyakta']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('avashyakta').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('avashyakta', orderedIds)
                    : undefined
                }
              />
            )}

            {currentTab === 'transport' && (
              <TransportTimetableView
                items={transportItems.filter((t) => !isIdDeleted(t.id))}
                activeSubTab={transportSubTab}
                onChangeSubTab={(sub) => setTransportSubTab(sub)}
                canManage={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('transport').enabled ||
                    getSectionPerms('transport').canAdd ||
                    getSectionPerms('transport').canEdit ||
                    getSectionPerms('transport').canDelete)
                }
                readOnly={isPublicViewMode}
                currentUser={isPublicViewMode ? null : currentUser}
                onOpenAuthModal={() => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNUP');
                  }
                }}
                onAddItem={!isPublicViewMode ? handleAddTransportItem : undefined}
                onUpdateItem={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('transport').enabled ||
                    getSectionPerms('transport').canEdit)
                    ? handleUpdateTransportItem
                    : undefined
                }
                onReorderItems={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('transport').enabled ||
                    getSectionPerms('transport').canEdit)
                    ? handleReorderTransportItems
                    : undefined
                }
                onDeleteItem={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('transport').enabled ||
                    getSectionPerms('transport').canDelete)
                    ? handleDeleteTransportItem
                    : undefined
                }
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('transport').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['transport']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('transport').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('transport', orderedIds)
                    : undefined
                }
              />
            )}

            {(currentTab === 'privacy-policy' ||
              currentTab === 'terms-and-conditions' ||
              currentTab === 'disclaimer') && (
              <LegalPagesView
                activePage={
                  currentTab === 'privacy-policy'
                    ? 'privacy'
                    : currentTab === 'terms-and-conditions'
                      ? 'terms'
                      : 'disclaimer'
                }
                config={legalPagesConfig}
                isAdmin={!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)}
                onSelectPage={(pageKey: LegalPageKey | 'about-sanstha') => {
                  clearFocusedDeepLinkItems();
                  forceScrollToHeaderTop();
                  setIsAdminMode(false);
                  if (pageKey === 'about-sanstha') {
                    setCurrentTab('about-sanstha');
                  } else if (pageKey === 'privacy') {
                    setCurrentTab('privacy-policy');
                  } else if (pageKey === 'terms') {
                    setCurrentTab('terms-and-conditions');
                  } else {
                    setCurrentTab('disclaimer');
                  }
                }}
                onSaveConfig={
                  !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
                    ? handleUpdateLegalPagesConfig
                    : undefined
                }
              />
            )}

            {currentTab === 'about-sanstha' && (
              <AboutSansthaView
                data={aboutSansthaData}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('about-sanstha').enabled ||
                    getSectionPerms('about-sanstha').canEdit ||
                    getSectionPerms('about-sanstha').canAdd)
                }
                onUpdateData={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms('about-sanstha').enabled ||
                    getSectionPerms('about-sanstha').canEdit ||
                    getSectionPerms('about-sanstha').canAdd)
                    ? handleUpdateAboutSanstha
                    : undefined
                }
                externalHiddenSubSections={sectionArchitecture.hiddenSubSections}
                externalSubSectionTitles={sectionArchitecture.subSectionTitles}
                externalSubSectionOrder={sectionArchitecture.subSectionOrder?.['about-sanstha']}
                onUpdateSubSectionOrder={async (orderedIds) => {
                  await handleUpdateSectionArchitecture({
                    ...sectionArchitecture,
                    subSectionOrder: {
                      ...(sectionArchitecture.subSectionOrder || {}),
                      'about-sanstha': orderedIds,
                    },
                  });
                }}
              />
            )}

            {currentTab === 'more' && (
              <MoreServicesView
                initialService={
                  isPublicViewMode
                    ? moreSection === 'jobs' && jobItemId
                      ? 'jobs'
                      : 'lost-found'
                    : moreSection
                }
                onSectionChange={(secId) => {
                  setMoreSection(isPublicViewMode ? 'lost-found' : secId);
                  setLostFoundItemId(undefined);
                  setJobItemId(undefined);
                }}
                assistanceRequests={assistanceRequests.filter((a) => !isIdDeleted(a.id))}
                jobs={jobs.filter((j) => !isIdDeleted(j.id))}
                volunteers={volunteers.filter((v) => !isIdDeleted(v.id))}
                lostFoundItems={lostFoundItems.filter((lf) => !isIdDeleted(lf.id))}
                onSubmitAssistance={handleSubmitAssistance}
                onUpdateAssistance={
                  !isPublicViewMode && currentUser ? handleUpdateAssistance : undefined
                }
                onDeleteAssistance={
                  !isPublicViewMode && currentUser ? handleDeleteAssistance : undefined
                }
                onSubmitJob={handleSubmitJob}
                onUpdateJob={!isPublicViewMode && currentUser ? handleUpdateJob : undefined}
                onDeleteJob={!isPublicViewMode && currentUser ? handleDeleteJob : undefined}
                onFulfillJob={!isPublicViewMode && currentUser ? handleFulfillJob : undefined}
                onSubmitVolunteer={handleSubmitVolunteer}
                onUpdateVolunteer={
                  !isPublicViewMode && currentUser ? handleUpdateVolunteer : undefined
                }
                onDeleteVolunteer={
                  !isPublicViewMode && currentUser ? handleDeleteVolunteer : undefined
                }
                onSubmitLostFound={handleSubmitLostFound}
                onUpdateLostFound={
                  !isPublicViewMode && currentUser ? handleUpdateLostFound : undefined
                }
                onDeleteLostFound={
                  !isPublicViewMode && currentUser ? handleDeleteLostFound : undefined
                }
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms(moreSection || 'assistance').enabled ||
                    getSectionPerms('jobs').enabled ||
                    getSectionPerms('volunteers').enabled ||
                    getSectionPerms('lost-found').enabled)
                }
                disabledSections={disabledSections}
                hiddenSubSections={sectionArchitecture.hiddenSubSections || []}
                onToggleSubSectionHidden={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('more').enabled)
                    ? handleToggleSubSectionHidden
                    : undefined
                }
                subSectionOrder={sectionArchitecture.subSectionOrder?.['more']}
                onUpdateSubSectionOrder={
                  !isPublicViewMode &&
                  (isSuperAdmin || canAccessAdminConsole || getSectionPerms('more').enabled)
                    ? (orderedIds) => handleUpdateSubSectionOrder('more', orderedIds)
                    : undefined
                }
                selectedLostFoundId={lostFoundItemId}
                onSelectLostFound={(id) => setLostFoundItemId(id || undefined)}
                selectedJobId={jobItemId}
                onSelectJob={(id) => setJobItemId(id || undefined)}
                currentUser={isPublicViewMode ? null : currentUser}
                onOpenAuthModal={(mode) => {
                  if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth(mode || 'SIGNUP');
                  }
                }}
              />
            )}

            {currentTab === 'ai-assistant' && (
              <BarnagarAIAssistantHub
                initialTab={aiAssistantTab}
                currentUserName={currentUser?.fullName}
              />
            )}

            {/* Render Admin-Created Custom Main Section Page if active */}
            {(() => {
              const matchedCustomMain = (sectionArchitecture.customMainSections || []).find(
                (cms) => cms.id === currentTab
              );
              if (!matchedCustomMain) return null;
              return (
                <CustomMainSectionPageView
                  section={matchedCustomMain}
                  isAdmin={
                    !isPublicViewMode &&
                    (isSuperAdmin ||
                      canAccessAdminConsole ||
                      getSectionPerms(matchedCustomMain.id).enabled ||
                      getSectionPerms(matchedCustomMain.id).canEdit ||
                      getSectionPerms(matchedCustomMain.id).canDelete)
                  }
                  architecture={sectionArchitecture}
                  onUpdateArchitecture={handleUpdateSectionArchitecture}
                  onDeleteMainSection={async (secId) => {
                    const deletedSubSections = (sectionArchitecture.customSubSections || []).filter(
                      (ss) => ss.parentSectionId === secId
                    );
                    const subIdsToDel = deletedSubSections.map((ss) => ss.id);
                    fetch('/api/admin/recycle-bin/backup', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        id: matchedCustomMain.id,
                        itemType: 'CUSTOM_SECTION',
                        itemTypeLabel: 'कस्टम मुख्य सेक्शन',
                        title: matchedCustomMain.title || matchedCustomMain.navLabel || matchedCustomMain.id,
                        subtitle: `${deletedSubSections.length} सब-सेक्शन सहित`,
                        data: {
                          section: matchedCustomMain,
                          subSections: deletedSubSections,
                        },
                      }),
                    }).catch(() => {});
                    markIdsPermanentlyDeleted(secId, ...subIdsToDel);
                    await handleUpdateSectionArchitecture({
                      ...sectionArchitecture,
                      customMainSections: (sectionArchitecture.customMainSections || []).filter(
                        (m) => m.id !== secId
                      ),
                      customSubSections: (sectionArchitecture.customSubSections || []).filter(
                        (ss) => ss.parentSectionId !== secId
                      ),
                    });
                    setCurrentTab('home');
                  }}
                />
              );
            })()}

            {currentTab !== 'profile' && !isFocusedDirectItemView && (
              <SectionSubSectionsSuite
                sectionId={activeSectionKey}
                isAdmin={
                  !isPublicViewMode &&
                  (isSuperAdmin ||
                    canAccessAdminConsole ||
                    getSectionPerms(activeSectionKey).enabled ||
                    getSectionPerms(activeSectionKey).canEdit ||
                    getSectionPerms(activeSectionKey).canAdd ||
                    getSectionPerms(activeSectionKey).canDelete)
                }
                architecture={sectionArchitecture}
                onUpdateArchitecture={handleUpdateSectionArchitecture}
                disabledSections={disabledSections}
                onToggleMainSectionDisabled={handleToggleMainSectionDisabled}
                onNavigateSection={(secId) => {
                  setIsAdminMode(false);
                  setActiveSubSectionId(undefined);
                  setCurrentTab(secId);
                }}
                position="BOTTOM"
                selectedSubSectionId={activeSubSectionId}
                onSelectSubSection={(subId) => setActiveSubSectionId(subId)}
                onMarkDeleted={markIdsPermanentlyDeleted}
              />
            )}

            {currentTab !== 'profile' && !isFocusedDirectItemView && !isSharedDirectSubSection && (
              <div className="mt-4">
                <AdBannerZone
                  zone="PAGE_BOTTOM"
                  currentTab={currentTab}
                  config={adBannersConfig}
                  isAdmin={Boolean(
                    !isPublicViewMode &&
                      (isSuperAdmin || canAccessAdminConsole || getSectionPerms('home').enabled)
                  )}
                  onUpdateConfig={handleUpdateAdBannersConfig}
                />
              </div>
            )}
          </>
        )}
        </Suspense>

        {/* Bottom Section Share Link Bar */}
        <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-center">
          <button
            type="button"
            onClick={handleShareSectionUrl}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition shadow-2xs cursor-pointer ${
              copiedSectionLink
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white hover:bg-blue-50 text-[#1e3a8a] border-slate-200'
            }`}
          >
            {copiedSectionLink ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{activeSectionInfo.label} — लिंक कॉपी हो गई!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>{activeSectionInfo.label} — लिंक शेयर करे</span>
              </>
            )}
          </button>
        </div>
      </main>

      {/* Quiet Editorial Footer with Customizable 'Social Follow' Component below "Hum Barnagar Wale (हम बड़नगर वाले)" */}
      <footer
        className={`bg-slate-900 text-slate-400 text-xs border-t border-slate-800 px-4 mt-auto ${
          siteViewMode === 'mobile' ? 'pt-7 pb-24' : 'py-8'
        }`}
      >
        <div
          className={`w-full mx-auto flex flex-col justify-between items-center ${
            siteViewMode === 'mobile' ? 'gap-5' : 'max-w-7xl md:flex-row gap-6'
          }`}
        >
          <div className={`space-y-1.5 text-center ${siteViewMode === 'desktop' ? 'md:text-left' : ''}`}>
            <span className="font-bold text-white text-sm block">Hum Barnagar Wale (हम बड़नगर वाले)</span>
            <p className="text-[11px] text-slate-400">
              बड़नगर, जिला उज्जैन (मध्य प्रदेश) • &quot;अपना बड़नगर, अपना परिवार — सेवा, सहयोग और समाधान&quot;
            </p>
            <SocialFollowFooter
              config={footerSocialConfig}
              isAdmin={!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)}
              onSaveConfig={handleUpdateFooterSocialConfig}
            />
          </div>

          <div className="space-y-2.5 text-center md:text-right">
            <nav
              aria-label="अनिवार्य कानूनी पेजेस"
              className="flex flex-wrap items-center justify-center md:justify-end gap-x-3.5 gap-y-1.5 text-[11px] font-bold text-slate-300"
            >
              {[
                { tab: 'privacy-policy', href: '/privacy-policy', label: 'Privacy Policy (गोपनीयता नीति)' },
                { tab: 'terms-and-conditions', href: '/terms-and-conditions', label: 'Terms & Conditions (नियम एवं शर्तें)' },
                { tab: 'disclaimer', href: '/disclaimer', label: 'Disclaimer (अस्वीकरण)' },
                { tab: 'about-sanstha', href: '/about-us', label: 'About Us (हमारे बारे में)' },
              ].map((link) => (
                <a
                  key={link.tab}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    clearFocusedDeepLinkItems();
                    forceScrollToHeaderTop();
                    setIsAdminMode(false);
                    setCurrentTab(link.tab);
                  }}
                  className="hover:text-amber-300 underline-offset-4 hover:underline transition"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole) && (
              <div className="flex justify-center md:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearFocusedDeepLinkItems();
                    forceScrollToHeaderTop();
                    setIsAdminMode(false);
                    setCurrentTab('privacy-policy');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold border border-amber-400/30 transition cursor-pointer"
                >
                  <span>✏️ एडमिन: कानूनी पेजेस एडिट करें</span>
                </button>
              </div>
            )}
            <div className="text-[11px] text-slate-500">
              © 2026 Hum Barnagar Wale. नागरिक कल्याण व पारदर्शिता हेतु समर्पित।
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Tab Bar */}
      <BottomNav
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          setCurrentTab(tab);
        }}
        isAdminMode={!isPublicViewMode && isAdminMode && isSuperAdmin}
        setIsAdminMode={(mode) => {
          if (!isPublicViewMode && isSuperAdmin) {
            forceScrollToHeaderTop();
            setIsAdminMode(mode);
          }
        }}
        onOpenMoreServices={() => setShowMoreSheet(true)}
        onOpenBarnagarUpdates={() => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          setNewsInitialCategory('ALL');
          setActiveNewsCategory('ALL');
          setCurrentTab('news');
        }}
        onOpenMandiUpdates={() => {
          forceScrollToHeaderTop();
          setIsAdminMode(false);
          setNewsInitialCategory('मंडी भाव');
          setActiveNewsCategory('मंडी भाव');
          setCurrentTab('news');
        }}
        activeNewsCategory={activeNewsCategory}
        moreSection={moreSection}
        famousSubTab={famousSubTab}
        currentUser={isPublicViewMode ? null : currentUser}
        onOpenAuthModal={() => {
          if (isPublicViewMode) {
            setCurrentTab('home');
          } else {
            handleOpenAuth('SIGNIN');
          }
        }}
        isPublicViewMode={isPublicViewMode}
        viewMode={siteViewMode}
        isAdmin={!isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)}
        sectionArchitecture={sectionArchitecture}
        onUpdateBottomNavItems={
          !isPublicViewMode && (isSuperAdmin || canAccessAdminConsole)
            ? handleUpdateBottomNavItems
            : undefined
        }
        onNavigateShortcut={handleNavigateShortcut}
      />

      {/* Mobile Drawer / Bottom Sheet for Services */}
      {showMoreSheet && (
        <div
          className={`fixed inset-0 z-50 flex flex-col justify-end items-center bg-black/60 backdrop-blur-xs ${
            siteViewMode === 'desktop' ? 'md:hidden' : ''
          }`}
        >
          <div
            className={`bg-white rounded-t-3xl p-5 w-full ${
              siteViewMode === 'mobile' ? 'max-w-[480px]' : ''
            } max-h-[82vh] overflow-y-auto space-y-4 shadow-2xl`}
          >
            <div className="flex justify-between items-center pb-2 border-b">
              <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-2" />
              <button
                onClick={() => setShowMoreSheet(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Mobile / Desktop View Switcher inside Services Sheet */}
            <button
              type="button"
              onClick={() => {
                handleToggleSiteViewMode();
                setShowMoreSheet(false);
              }}
              className="w-full p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {siteViewMode === 'mobile' ? (
                  <Monitor className="w-4 h-4 text-amber-400" />
                ) : (
                  <Smartphone className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {siteViewMode === 'mobile'
                    ? 'डेस्कटॉप व्यू में खोलें (Desktop View)'
                    : 'मोबाइल व्यू में खोलें (Mobile View)'}
                </span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/15 text-amber-300">
                बदलें
              </span>
            </button>

            {/* Profile or Sign In Quick Tile in Mobile Sheet */}
            <div className="p-3 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between">
              {currentUser && !isPublicViewMode ? (
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#1e3a8a] text-white flex items-center justify-center font-bold text-sm">
                    {currentUser.fullName.charAt(0) || 'न'}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">{currentUser.fullName}</span>
                    <span className="text-[10px] font-mono font-bold text-blue-700 block">
                      @{currentUser.username || currentUser.id}
                    </span>
                    <span className="text-[10px] text-slate-500">{currentUser.wardLocality.split('(')[0]}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <span className="font-bold text-xs text-slate-900 block">
                    पूरी वेबसाइट देखने के लिए साइन अप करें
                  </span>
                  <span className="text-[10px] text-slate-500">
                    पब्लिक व्यू में केवल पब्लिक एक्सेस सेक्शन देखे जा सकते हैं
                  </span>
                </div>
              )}
              <button
                onClick={() => {
                  setShowMoreSheet(false);
                  if (currentUser && !isPublicViewMode) {
                    setCurrentTab('profile');
                  } else if (isPublicViewMode) {
                    setCurrentTab('home');
                  } else {
                    handleOpenAuth('SIGNIN');
                  }
                }}
                className="px-3 py-1.5 bg-[#1e3a8a] text-white text-xs font-bold rounded-xl"
              >
                {currentUser && !isPublicViewMode ? 'प्रोफाइल देखें' : 'साइन अप करें'}
              </button>
            </div>

            <h3 className="text-sm font-bold text-slate-900">
              {isPublicViewMode
                ? '【 पब्लिक एक्सेस सेक्शन (केवल देखने हेतु) 】'
                : 'सभी नागरिक सेवाएँ एवं विभाग'}
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {(isPublicViewMode
                ? [
                    { id: 'famous', label: 'बड़नगर प्रसिद्ध (मंदिर एवं खान-पान)' },
                    { id: 'transport', label: 'वाहन समय सारणी (बस एवं ट्रेन)' },
                    { id: 'hospitals', label: 'अस्पताल' },
                    { id: 'contacts', label: 'अस्पताल जरूरी संपर्क' },
                    { id: 'about-sanstha', label: 'संस्था के बारे में' },
                    { id: 'avashyakta', label: 'आवश्यकता है (पलम्बर, इलेक्ट्रिशियन, ड्राइवर)' },
                    { id: 'directory', label: 'स्थानीय बाजार व व्यापार' },
                    { id: 'sahyog', label: 'जनसहयोग (Donation)' },
                  ]
                : [
                    { id: 'posts', label: '🏛️ बड़नगर उपयोगी (मुख्य नागरिक सेवाएँ)' },
                    { id: 'rentals', label: '🏠 किराए पर उपलब्ध' },
                    { id: 'membership', label: 'संस्था सदस्यता (व्यक्तिगत सहयोग / व्यावसायिक सहयोग)' },
                    { id: 'newspapers', label: 'बड़नगर अखबार (दैनिक समाचार पत्र)' },
                    { id: 'famous', label: 'बड़नगर प्रसिद्ध (मंदिर एवं खान-पान)' },
                    { id: 'transport', label: 'वाहन समय सारणी (बस एवं ट्रेन समय सारणी)' },
                    { id: 'avashyakta', label: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर)' },
                    { id: 'about-sanstha', label: 'संस्था के बारे में जानकारी (हम बड़नगर वाले)' },
                    { id: 'blood', label: 'रक्तदान एवं आपातकालीन' },
                    { id: 'complaints', label: 'जनसमस्या निवारण' },
                    { id: 'sahyog', label: 'जनसहयोग (Donation)' },
                    { id: 'directory', label: 'बाजार व व्यापार' },
                    { id: 'hospitals', label: '🏥 अस्पताल' },
                    { id: 'contacts', label: 'अस्पताल व हेल्पलाइन' },
                    { id: 'news', label: 'बड़नगर अपडेट' },
                    { id: 'assistance', label: 'सहायता मांगे (खोया-पाया सहित)' },
                    { id: 'jobs', label: 'स्व-रोजगार एवं कार्य' },
                    { id: 'polls', label: 'जनता की राय व पोल' },
                    { id: 'volunteers', label: 'समाज सेवी बनें' },
                    { id: 'notifications', label: '🔔 नोटिफिकेशन सेंटर (सूचना इतिहास)' },
                  ]
                    .slice()
                    .sort((a, b) => {
                      const idxA = serviceCardsOrder.indexOf(a.id);
                      const idxB = serviceCardsOrder.indexOf(b.id);
                      return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
                    })
              ).map((s) => (
                <button
                  key={s.id}
                  onClick={() => navigateToService(s.id)}
                  className="p-3 text-left rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 font-semibold text-slate-800 transition"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Quick Contribution from Home View */}
      {contributeModalCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-amber-600" />
                जनसहयोग (Donation)
              </h3>
              <button
                onClick={() => setContributeModalCampaign(null)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
              <h4 className="text-xs font-bold text-slate-900">{contributeModalCampaign.title}</h4>
              <p className="text-[11px] text-slate-500">
                लाभार्थी: {contributeModalCampaign.beneficiaryName}
              </p>
            </div>

            <form onSubmit={handleQuickModalContribute} className="space-y-3">
              <label className="block text-xs font-bold text-slate-800">सहयोग राशि (₹)</label>

              <div className="grid grid-cols-4 gap-2">
                {[101, 251, 501, 1100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setQuickAmount(amt)}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      quickAmount === amt
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div>
                <input
                  type="number"
                  placeholder="अथवा अन्य राशि दर्ज करें"
                  value={quickAmount || ''}
                  onChange={(e) => setQuickAmount(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">नाम (वैकल्पिक)</label>
                  <input
                    type="text"
                    disabled={quickIsAnon}
                    placeholder="उदा. पवन पोरवाल"
                    value={quickDonorName}
                    onChange={(e) => setQuickDonorName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                  <input
                    type="tel"
                    placeholder="10 अंकों का नंबर"
                    value={quickDonorMobile}
                    onChange={(e) => setQuickDonorMobile(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="anonQuick"
                  checked={quickIsAnon}
                  onChange={(e) => setQuickIsAnon(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <label htmlFor="anonQuick" className="text-xs text-slate-700">
                  मेरा नाम गोपनीय रखें (Anonymous Donor)
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setContributeModalCampaign(null)}
                  className="flex-1 py-2 border rounded-xl text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={quickProcessing}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>₹{quickAmount} प्रदान करें</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                <Lock className="w-3 h-3" />
                <span>256-बिट सुरक्षित अंतरण | तत्काल डिजिटल रसीद</span>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sign Up / Sign In Authentication Modal */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          initialMode={authModalMode}
        />
      )}

      {/* Facebook-Style Unlimited Friend Requests & Mobile Profile Search Modal */}
      {showFriendsModal && (
        <FriendsConnectModal
          isOpen={showFriendsModal}
          onClose={() => setShowFriendsModal(false)}
          currentUser={currentUser}
          friendshipState={friendshipState}
          initialTab={friendsModalInitialTab}
          onSendFriendRequest={handleSendFriendRequest}
          onRespondFriendRequest={handleRespondFriendRequest}
          onUnfriend={handleUnfriend}
          onMessageUser={(target) => {
            setInitialMessengerPeerId(target.userId);
            setIsAdminMode(false);
            setCurrentTab('messenger');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onRequireLogin={() => handleOpenAuth('SIGNIN')}
          isAdmin={isSuperAdmin}
        />
      )}

      {/* Modal Drawer: Barnagar AI Assistant Hub */}
      {isAIAssistantOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
          onClick={() => setIsAIAssistantOpen(false)}
        >
          <div
            className={`w-full my-auto ${siteViewMode === 'mobile' ? 'max-w-[464px]' : 'max-w-4xl'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <Suspense fallback={<LazyViewFallback />}>
              <BarnagarAIAssistantHub
                initialTab={aiAssistantTab}
                isModal={true}
                onClose={() => setIsAIAssistantOpen(false)}
                currentUserName={currentUser?.fullName}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
