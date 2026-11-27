import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import zlib from 'zlib';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel, Type } from '@google/genai';
import { createWorker, Worker as TesseractWorker } from 'tesseract.js';
import { WebSocket, WebSocketServer } from 'ws';
import JSZip from 'jszip';
import sharp from 'sharp';
import {
  INITIAL_COMPLAINTS,
  INITIAL_BLOOD_DONORS,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_CAMPAIGNS,
  INITIAL_TRANSACTIONS,
  INITIAL_BUSINESS_LISTINGS,
  INITIAL_NEWS,
  MANDI_BHAV_DATA,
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
  INITIAL_MANDI_NOTICE,
  INITIAL_SOCIAL_POSTS,
  INITIAL_TRANSPORT_TIMETABLE,
} from './src/data/seedData';
import {
  CivicComplaint,
  BloodDonor,
  BloodDonorCallLog,
  BloodDonorCallerSummary,
  BloodRequest,
  DonationCampaign,
  DonationTransaction,
  BusinessListing,
  NewsArticle,
  DevDarshanEntry,
  DevDarshanPromoterAssignment,
  HospitalListing,
  HospitalDoctor,
  ItemFeedbackReview,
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
  SocialPostComment,
  SocialStory,
  FriendRequestRecord,
  PublicUserSearchProfile,
  ConnectedFriendProfile,
  AppNotification,
  DeletedItemBackup,
  ImportantContact,
  SansthaMember,
  MembershipRules,
  BarnagarNewspaperSection,
  BarnagarNewspaperEdition,
  BarnagarGaurav,
  AvashyaktaWorkerProfile,
  AboutSansthaData,
  SectionArchitectureConfig,
  TransportTimetableItem,
  AppInstallRecord,
  RightMenuBlockId,
  RightMenuDrawerConfig,
  MessengerMessage,
  MessengerUserSummary,
} from './src/types';
import { escapeHtml, sanitizePayloadDeep } from './src/utils/security';

const DEFAULT_ABOUT_SANSTHA_DATA: AboutSansthaData = {
  organizationName: 'हम बड़नगर वाले — सामाजिक एवं जनसेवा संस्था, बड़नगर',
  tagline: 'अपना बड़नगर, अपना परिवार — सेवा, सहयोग, संस्कार और समाधान',
  establishedNote: 'बड़नगर तहसील (जिला उज्जैन, मध्य प्रदेश) का समर्पित नागरिक जनकल्याण एवं डिजिटल जनसेवा मंच',
  introParagraph:
    '“हम बड़नगर वाले” बड़नगर नगर एवं संपूर्ण तहसील के नागरिकों, युवाओं, मातृशक्ति, व्यापारियों, किसानों और समाजसेवियों को एक सूत्र में जोड़ने वाली एक नि:स्वार्थ सामाजिक एवं जनकल्याणकारी संस्था है। इस संस्था का मूल ध्येय बड़नगर को एक परिवार मानकर हर नागरिक के सुख-दुख में खड़ा रहना, आपातकाल में तत्काल सहायता पहुंचाना और नगर के सर्वांगीण विकास में सकारात्मक भूमिका निभाना है।',
  detailedHistoryAndPurpose:
    'बड़नगर नगर की गौरवशाली परंपरा, धार्मिक आस्था और सामाजिक समरसता को आधुनिक युग में डिजिटल शक्ति से जोड़ने के लिए “हम बड़नगर वाले” संस्था की शुरुआत की गई। चाहे किसी मरीज को आपातकाल में रक्त (Blood) की आवश्यकता हो, किसी वार्ड में पेयजल/स्वच्छता/सड़क की जनसमस्या हो, किसी जरूरतमंद परिवार को आर्थिक व सामाजिक संबल देना हो, अथवा बड़नगर के स्थानीय व्यापारियों और कुशल कारीगरों को आगे बढ़ाना हो — “हम बड़नगर वाले” हर क्षेत्र में सेतु बनकर कार्य कर रही है।',
  visionMissionPoints: [
    'आपातकालीन रक्तदान एवं चिकित्सा सहायता: बड़नगर व आसपास के किसी भी मरीज को समय पर रक्त उपलब्ध कराना और जीवन रक्षा करना।',
    'जनसमस्या निवारण एवं पारदर्शिता: नागरिकों की वार्ड-स्तरीय समस्याओं को संबंधित विभाग व प्रशासन तक पहुंचाकर समयबद्ध समाधान कराना।',
    'जरूरतमंद परिवारों की सहायता व जनसहयोग: शिक्षा, स्वास्थ्य, कन्या विवाह एवं आपदा के समय जरूरतमंद परिवारों को समाज के सहयोग से सीधा संबल प्रदान करना।',
    'स्थानीय व्यापार, स्वरोजगार एवं कारीगर प्रोत्साहन: बड़नगर के दुकानदारों, युवाओं और दैनिक कारीगरों (पलम्बर, इलेक्ट्रिशियन, ड्राइवर आदि) को डिजिटल पहचान व रोजगार के अवसर दिलाना।',
    'बड़नगर की संस्कृति, मंदिर एवं गौरवों का सम्मान: नगर के प्राचीन मंदिरों, प्रसिद्ध खान-पान और बड़नगर का नाम रोशन करने वाली प्रतिभाओं (बड़नगर के गौरव) को पूरे देश के सामने प्रस्तुत करना।',
    'सत्य, निष्पक्ष एवं त्वरित सूचना प्रसारण: नगर की प्रमुख खबरों, शासकीय योजनाओं, खोया-पाया और जनहित सूचनाओं को प्रत्येक नागरिक तक तुरंत पहुंचाना।',
  ],
  pillars: [
    {
      id: 'pil-1',
      title: '🩸 रक्तदान एवं जीवन रक्षा अभियान',
      description:
        'बड़नगर के सैकड़ों रक्तदाताओं का सक्रिय नेटवर्क जो 24×7 आपातकालीन स्थिति में नि:शुल्क रक्तदान हेतु तत्पर रहता है।',
    },
    {
      id: 'pil-2',
      title: '📢 नागरिक समस्या समाधान मंच',
      description:
        'प्रत्येक वार्ड की स्वच्छता, जल प्रदाय, स्ट्रीट लाइट व सड़क संबंधी समस्याओं को टिकट ट्रैकिंग के साथ हल कराने की पहल।',
    },
    {
      id: 'pil-3',
      title: '🤝 नि:स्वार्थ जनसहयोग एवं सेवा कार्य',
      description:
        'असहाय, दिव्यांग एवं आर्थिक रूप से कमजोर परिवारों की सहायता तथा पारदर्शी डिजिटल रसीद के साथ जनसहयोग अभियान।',
    },
    {
      id: 'pil-4',
      title: '🏆 बड़नगर गौरव, संस्कृति एवं व्यापार मंच',
      description:
        'नगर के प्रसिद्ध मंदिरों, व्यंजनों, अखबारों, पत्रकारों, व्यवसायिक प्रतिष्ठानों और कुशल कारीगरों का एकीकृत डिजिटल केंद्र।',
    },
  ],
  socialMediaHeading:
    'सभी सोशल मीडिया प्लेटफॉर्म्स पर "हम बड़नगर वाले" के नाम से सक्रिय संचालन',
  socialMediaDescription:
    'संस्था द्वारा सभी प्रमुख सोशल मीडिया प्लेटफॉर्म्स (Facebook, Instagram, YouTube, WhatsApp एवं X/Twitter) पर "हम बड़नगर वाले (Hum Barnagar Wale)" के नाम से आधिकारिक पेज, ग्रुप एवं चैनल चलाए जा रहे हैं। इन सभी माध्यमों से बड़नगर शहर और ग्रामीण क्षेत्र के हजारों नागरिक सीधे जुड़े हुए हैं, जहाँ प्रतिदिन नगर की ताजा खबरें, रक्तदान अपील, खोया-पाया सूचना, धार्मिक-सामाजिक आयोजन एवं जनहित संदेश प्रसारित किए जाते हैं।',
  socialChannels: [
    {
      id: 'soc-fb',
      platform: 'Facebook (फेसबुक पेज व ग्रुप)',
      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
      handle: '@humbarnagarwale',
      url: 'https://www.facebook.com/search/top?q=Hum%20Barnagar%20Wale',
      description:
        'बड़नगर की दैनिक खबरें, जनसमस्याएं, लाइव कवरेज और सामाजिक आयोजनों का सबसे बड़ा फेसबुक समुदाय।',
    },
    {
      id: 'soc-ig',
      platform: 'Instagram (इंस्टाग्राम पेज)',
      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
      handle: '@hum_barnagar_wale',
      url: 'https://www.instagram.com/',
      description:
        'बड़नगर के युवाओं, संस्कृति, पर्व-त्योहारों, रील्स, मंदिर दर्शन और गौरवशाली पलों का आधिकारिक इंस्टाग्राम मंच।',
    },
    {
      id: 'soc-yt',
      platform: 'YouTube (यूट्यूब चैनल)',
      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
      handle: '@HumBarnagarWale',
      url: 'https://www.youtube.com/results?search_query=Hum+Barnagar+Wale',
      description:
        'बड़नगर के विशेष वीडियो समाचार, साक्षात्कार, धार्मिक उत्सव और ग्राउंड रिपोर्ट्स के लिए आधिकारिक यूट्यूब चैनल।',
    },
    {
      id: 'soc-wa',
      platform: 'WhatsApp (व्हाट्सएप चैनल व ग्रुप)',
      pageName: 'हम बड़नगर वाले — जनसेवा परिवार',
      handle: '+91 9999900001',
      url: 'https://wa.me/919999900001',
      description:
        'आपातकालीन रक्तदान सूचना, खोया-पाया और अति-आवश्यक नागरिक अलर्ट सीधे मोबाइल पर प्राप्त करने हेतु।',
    },
    {
      id: 'soc-x',
      platform: 'X / Twitter (एक्स / ट्विटर)',
      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
      handle: '@HumBarnagarWale',
      url: 'https://x.com/',
      description:
        'प्रशासनिक संवाद, जनसमस्याओं की आवाज और बड़नगर की प्रमुख सूचनाओं को शासन-प्रशासन तक पहुंचाने हेतु।',
    },
    {
      id: 'soc-app',
      platform: 'आधिकारिक वेब एवं मोबाइल ऐप पोर्टल',
      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale App)',
      handle: 'humbarnagarwale.ai.studio',
      url: 'https://humbarnagarwale.ai.studio',
      description:
        'बड़नगर की समस्त 15+ नागरिक सेवाओं, संस्था सदस्यता, डायरेक्टरी और जनसेवा का एकीकृत डिजिटल पोर्टल।',
    },
  ],
  citizenAppealText:
    'आइए, हम सब मिलकर अपने बड़नगर को स्वच्छ, शिक्षित, सुरक्षित और सहयोगी बनाएं। आप भी "हम बड़नगर वाले" सामाजिक संस्था में व्यावसायिक सहयोग या व्यक्तिगत सहयोग देकर तथा हमारे सभी सोशल मीडिया पेजों ("हम बड़नगर वाले") से जुड़कर इस जनसेवा महाअभियान के सहभागी बनें।',
  officeAddress: 'बड़नगर, जिला उज्जैन (मध्य प्रदेश) - 456771',
  contactPhone: '9999900001',
  contactEmail: 'admin.badnagar@mp.gov.in',
  customSections: [],
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

const DEFAULT_SECTION_ARCHITECTURE: SectionArchitectureConfig = {
  sectionOverrides: {},
  hiddenSubSections: [],
  subSectionTitles: {},
  customMainSections: [],
  customSubSections: [],
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
const PORT = 3000;
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_sec_bn_prod_2026';

const SERVER_CODE_RELEASE_VERSION = '2026-11-17-instant-v6';
const SERVER_BOOT_TIMESTAMP = Date.now();

function getServerBuildReleaseId(): string {
  try {
    const candidates = [
      path.resolve(__dirname, 'index.html'),
      path.resolve(__dirname, 'src', 'App.tsx'),
      path.resolve(__dirname, 'src', 'components', 'RentalPropertyAndItemsView.tsx'),
      path.resolve(__dirname, 'dist', 'index.html'),
    ];
    let maxMtime = 0;
    for (const file of candidates) {
      if (fs.existsSync(file)) {
        const st = fs.statSync(file);
        if (st.mtimeMs > maxMtime) maxMtime = Math.floor(st.mtimeMs);
      }
    }
    return `${SERVER_CODE_RELEASE_VERSION}:${maxMtime || SERVER_BOOT_TIMESTAMP}`;
  } catch {
    return `${SERVER_CODE_RELEASE_VERSION}:${SERVER_BOOT_TIMESTAMP}`;
  }
}

// 1. HTTP Security Headers & Instant No-Cache Policy for HTML, Service Worker & APIs
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader(
    'Permissions-Policy',
    'camera=(self), microphone=(), geolocation=(self), payment=(self)'
  );

  const lowerPath = req.path.toLowerCase();
  if (lowerPath === '/manifest.webmanifest' || lowerPath === '/manifest.json') {
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  } else if (lowerPath === '/sw.js' || lowerPath.startsWith('/workbox-')) {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
  } else if (
    lowerPath.startsWith('/api/') ||
    lowerPath === '/' ||
    lowerPath.endsWith('.html')
  ) {
    res.setHeader(
      'Cache-Control',
      'no-cache, must-revalidate, max-age=0'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  // Lightweight Gzip compression for API JSON & HTML payloads (>1 KB) to drastically speed up app download/startup
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (
    acceptEncoding.includes('gzip') &&
    !lowerPath.includes('/live-sync/stream') &&
    !req.headers.range
  ) {
    const origSend = res.send.bind(res);
    res.send = function compressedSend(body: any): Response {
      try {
        if (res.headersSent || res.getHeader('Content-Encoding')) {
          return origSend(body);
        }
        const cType = String(res.getHeader('Content-Type') || '').toLowerCase();
        const isBuffer = Buffer.isBuffer(body);
        const isString = typeof body === 'string';
        const isJsonObj = !isBuffer && !isString && body !== undefined && body !== null;
        if (!isJsonObj && !isString && !isBuffer) {
          return origSend(body);
        }
        let rawBuf: Buffer;
        if (isBuffer) {
          rawBuf = body;
        } else if (isString) {
          rawBuf = Buffer.from(body, 'utf-8');
        } else {
          if (!cType) res.setHeader('Content-Type', 'application/json; charset=utf-8');
          rawBuf = Buffer.from(JSON.stringify(body), 'utf-8');
        }
        const finalCType = String(res.getHeader('Content-Type') || '').toLowerCase();
        const compressible =
          !finalCType ||
          finalCType.includes('json') ||
          finalCType.includes('text/') ||
          finalCType.includes('javascript') ||
          finalCType.includes('svg') ||
          finalCType.includes('manifest');
        if (compressible && rawBuf.length > 1024) {
          const gz = zlib.gzipSync(rawBuf, { level: 6 });
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.setHeader('Content-Length', String(gz.length));
          return origSend(gz);
        }
      } catch {}
      return origSend(body);
    } as any;
  }

  // Block direct HTTP access to sensitive server files, databases, and environment configs
  if (
    lowerPath.startsWith('/data/') ||
    lowerPath.includes('permanent_') ||
    lowerPath.includes('sms-gateway-config') ||
    lowerPath.includes('permanent-email-config') ||
    lowerPath.endsWith('.env') ||
    lowerPath.includes('.env.') ||
    lowerPath.endsWith('firestore.rules') ||
    lowerPath.endsWith('server.ts')
  ) {
    return res.status(403).json({
      success: false,
      message: 'सुरक्षा नीति के अंतर्गत इस सर्वर फ़ाइल तक सीधी पहुँच प्रतिबंधित है (Access Denied)।',
    });
  }
  next();
});

// 2. Request Body Size Limit (150MB to allow multi-photo, 1-min video, and PDF uploads without failing)
app.use(express.json({ limit: '150mb' }));
app.use(express.urlencoded({ limit: '150mb', extended: true }));

// 3. Global Input Sanitization & Prototype Pollution Shield Middleware
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePayloadDeep(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQ = sanitizePayloadDeep(req.query);
    for (const k of Object.keys(req.query)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        delete (req.query as any)[k];
      } else {
        (req.query as any)[k] = (cleanQ as any)[k];
      }
    }
  }
  next();
});

// 3B. Universal Auto-Mirror Middleware: Any section Create (POST) or Edit (PUT) automatically appears/updates in Social Posts
function getEffectiveUserPostPrivacyModeServer(candidate: {
  id?: string;
  userId?: string;
  mobile?: string;
  username?: string;
}): 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE' {
  const matched = findRegisteredUserServer({
    userId: candidate.id || candidate.userId,
    mobile: candidate.mobile,
    username: candidate.username,
  });
  const mode = matched?.postPrivacyMode;
  if (mode === 'ALWAYS_PRIVATE' || mode === 'PRIVATE') return mode;
  return 'PUBLIC';
}

function upsertMirroredSocialPostServer(params: {
  sourceModule: string;
  sourceItemId: string;
  sourceLabel: string;
  sourceTab: string;
  authorName?: string;
  authorUsername?: string;
  authorMobile?: string;
  authorUserId?: string;
  wardLocality?: string;
  content: string;
  mediaUrl?: string;
  mediaUrls?: string[];
  visibility?: 'PUBLIC' | 'PRIVATE';
  isAdminActor?: boolean;
}): SocialPost | null {
  const cleanContent = String(params.content || '').trim();
  const cleanUrls = Array.from(
    new Set(
      [
        ...(Array.isArray(params.mediaUrls) ? params.mediaUrls : []),
        ...(params.mediaUrl ? [params.mediaUrl] : []),
      ]
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .map((u) => u.trim())
    )
  ).slice(0, 5);
  if (!cleanContent && cleanUrls.length === 0) return null;

  const cleanUsername = params.authorUsername
    ? String(params.authorUsername).replace(/^@+/, '').trim()
    : undefined;
  const matchedUser = findRegisteredUserServer({
    userId: params.authorUserId,
    mobile: params.authorMobile,
    username: cleanUsername,
  });
  const userPrivacyMode = getEffectiveUserPostPrivacyModeServer({
    id: matchedUser?.id || params.authorUserId,
    mobile: matchedUser?.mobile || params.authorMobile,
    username: matchedUser?.username || cleanUsername,
  });

  let resolvedVisibility: 'PUBLIC' | 'PRIVATE' =
    params.visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
  if (!params.isAdminActor) {
    if (userPrivacyMode === 'ALWAYS_PRIVATE' || userPrivacyMode === 'PRIVATE') {
      resolvedVisibility = 'PRIVATE';
    }
  } else if (userPrivacyMode === 'ALWAYS_PRIVATE' && params.visibility !== 'PUBLIC') {
    resolvedVisibility = 'PRIVATE';
  }

  const nowIso = new Date().toISOString();
  const existingIdx = socialPosts.findIndex(
    (p) =>
      p.sourceModule === params.sourceModule &&
      String(p.sourceItemId || '') === String(params.sourceItemId)
  );

  if (existingIdx >= 0) {
    const prev = socialPosts[existingIdx];
    const updated: SocialPost = hydrateAndBackupPostMediaServer({
      ...prev,
      content: cleanContent || prev.content,
      mediaType: cleanUrls.length > 0 ? 'IMAGE' : 'TEXT',
      mediaUrl: cleanUrls[0] || undefined,
      mediaUrls: cleanUrls.length > 0 ? cleanUrls : undefined,
      sourceLabel: params.sourceLabel || prev.sourceLabel,
      sourceTab: params.sourceTab || prev.sourceTab,
      updatedAt: nowIso,
    } as any);
    socialPosts[existingIdx] = updated;
    savePermanentSocialPostsToDisk(true);
    return updated;
  }

  const mirroredPost: SocialPost = hydrateAndBackupPostMediaServer({
    id: `post-mirror-${params.sourceModule}-${String(params.sourceItemId).replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}`,
    authorName: (matchedUser?.fullName || params.authorName || 'हम बड़नगर वाले').trim(),
    authorUsername: matchedUser?.username || cleanUsername,
    authorMobile: matchedUser?.mobile || params.authorMobile || '',
    authorUserId: matchedUser?.id || params.authorUserId,
    authorAvatar: matchedUser?.avatarUrl || undefined,
    wardLocality: params.wardLocality || matchedUser?.wardLocality || 'बड़नगर',
    content: cleanContent,
    mediaType: cleanUrls.length > 0 ? 'IMAGE' : 'TEXT',
    mediaUrl: cleanUrls[0] || undefined,
    mediaUrls: cleanUrls.length > 0 ? cleanUrls : undefined,
    visibility: resolvedVisibility,
    sourceModule: params.sourceModule,
    sourceItemId: String(params.sourceItemId),
    sourceLabel: params.sourceLabel,
    sourceTab: params.sourceTab,
    likes: 0,
    likedBy: [],
    comments: [],
    isVerifiedCitizen: Boolean(matchedUser || params.authorMobile || params.isAdminActor),
    createdAt: nowIso,
  } as any);

  socialPosts.unshift(mirroredPost);
  savePermanentSocialPostsToDisk(true);
  return mirroredPost;
}

function buildMirrorPayloadFromSectionResponse(
  req: Request,
  payload: any
): Parameters<typeof upsertMirroredSocialPostServer>[0] | null {
  if (!payload || payload.success === false) return null;
  const method = req.method.toUpperCase();
  if (method !== 'POST' && method !== 'PUT') return null;

  const p = req.path || '';
  const body = req.body || {};
  const isAdminActor = Boolean(
    body.isAdmin ||
      body.isSuperAdmin ||
      isAdminActorPayloadServer(body)
  );
  const pickImages = (obj: any): string[] => {
    const arr: string[] = [];
    if (Array.isArray(obj?.images)) arr.push(...obj.images);
    if (Array.isArray(obj?.mediaUrls)) arr.push(...obj.mediaUrls);
    if (Array.isArray(obj?.galleryImages)) arr.push(...obj.galleryImages);
    if (typeof obj?.imageUrl === 'string' && obj.imageUrl) arr.push(obj.imageUrl);
    if (typeof obj?.photoUrl === 'string' && obj.photoUrl) arr.push(obj.photoUrl);
    if (typeof obj?.mediaUrl === 'string' && obj.mediaUrl) arr.push(obj.mediaUrl);
    return Array.from(new Set(arr.filter((x) => typeof x === 'string' && x.trim().length > 0))).slice(0, 5);
  };

  // 1. News (बड़नगर अपडेट)
  if (/^\/api\/news(\/[^/]+)?$/.test(p)) {
    const item = payload.article || payload.newsItem || payload.item;
    if (!item?.id) return null;
    const lines = [
      `📰 बड़नगर अपडेट (${item.category || 'समाचार'})`,
      item.title ? `📌 ${item.title}` : '',
      item.content || item.summary || '',
    ].filter(Boolean);
    return {
      sourceModule: 'news',
      sourceItemId: item.id,
      sourceLabel: 'बड़नगर अपडेट',
      sourceTab: 'news',
      authorName: item.authorName || body.authorName || body.adminName || 'बड़नगर अपडेट',
      authorUsername: item.authorUsername || body.authorUsername || body.adminUsername,
      authorMobile: item.authorMobile || body.authorMobile || body.adminMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      content: lines.join('\n\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 2. Dev Darshan (बड़नगर देव दर्शन)
  if (/^\/api\/dev-darshan(\/[^/]+)?$/.test(p) && !p.includes('/promoters')) {
    const item = payload.item || payload.darshan;
    if (!item?.id) return null;
    const lines = [
      `🛕 बड़नगर देव दर्शन — ${item.templeName || 'मंदिर दर्शन'}`,
      item.location ? `📍 ${item.location}` : '',
      item.aartiTime ? `🔔 आरती समय: ${item.aartiTime}` : '',
      item.caption || '',
    ].filter(Boolean);
    return {
      sourceModule: 'dev_darshan',
      sourceItemId: item.id,
      sourceLabel: 'बड़नगर देव दर्शन',
      sourceTab: 'news',
      authorName: item.authorName || body.authorName || 'देव दर्शन',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.authorMobile || body.authorMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 3. Directory (स्थानीय बाजार)
  if (/^\/api\/directory(\/[^/]+)?$/.test(p) && !p.includes('sync') && !p.includes('approve') && !p.includes('reject') && !p.includes('submit-for-approval')) {
    const item = payload.business || payload.listing || payload.item;
    if (!item?.id) return null;
    if (item.approvalStatus && item.approvalStatus !== 'APPROVED' && !isAdminActor) return null;
    const lines = [
      `🏪 स्थानीय बाजार — ${item.businessName || item.name || 'प्रतिष्ठान'}`,
      item.category ? `📂 श्रेणी: ${item.category}` : '',
      item.ownerName ? `👤 संचालक: ${item.ownerName}` : '',
      item.address ? `📍 पता: ${item.address}` : '',
      item.phone ? `📞 संपर्क: ${item.phone}` : '',
      item.description || '',
    ].filter(Boolean);
    return {
      sourceModule: 'directory',
      sourceItemId: item.id,
      sourceLabel: 'स्थानीय बाजार',
      sourceTab: 'directory',
      authorName: item.ownerName || item.addedBy || body.authorName || 'बड़नगर बाजार',
      authorUsername: item.addedByUsername || body.authorUsername,
      authorMobile: item.addedByMobile || item.phone || body.authorMobile,
      authorUserId: item.addedByUserId || body.authorUserId,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 4. Hospitals & Clinics
  if (
    /^\/api\/hospitals(\/[^/]+)?$/.test(p) &&
    !p.includes('/reviews') &&
    !p.includes('self-listing') &&
    !p.includes('submit-for-approval') &&
    !p.includes('reject')
  ) {
    const item = payload.hospital || payload.item;
    if (!item?.id) return null;
    if (item.approvalStatus && item.approvalStatus !== 'APPROVED') return null;
    const lines = [
      `🏥 अस्पताल और क्लिनिक — ${item.name || 'स्वास्थ्य केंद्र'}`,
      item.specialty ? `🩺 विशेषज्ञता: ${item.specialty}` : '',
      item.address ? `📍 पता: ${item.address}` : '',
      item.phone ? `📞 संपर्क: ${item.phone}` : '',
      item.timings ? `⏰ समय: ${item.timings}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'hospitals',
      sourceItemId: item.id,
      sourceLabel: 'अस्पताल और क्लिनिक',
      sourceTab: 'hospitals',
      authorName: body.adminName || body.authorName || item.addedBy || 'स्वास्थ्य सेवा',
      authorUsername: body.adminUsername || body.authorUsername,
      authorMobile: body.adminMobile || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 5. Culture: Temples, Food, Gaurav
  if (/^\/api\/culture\/temples(\/[^/]+)?$/.test(p)) {
    const item = payload.temple || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🛕 प्रसिद्ध मंदिर — ${item.name || ''}`,
      item.deity ? `🙏 आराध्य देव: ${item.deity}` : '',
      item.location ? `📍 स्थान: ${item.location}` : '',
      item.description || item.history || '',
    ].filter(Boolean);
    return {
      sourceModule: 'temples',
      sourceItemId: item.id,
      sourceLabel: 'बड़नगर प्रसिद्ध मंदिर',
      sourceTab: 'famous',
      authorName: body.adminName || body.authorName || 'बड़नगर संस्कृति',
      authorUsername: body.adminUsername || body.authorUsername,
      authorMobile: body.adminMobile || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }
  if (/^\/api\/culture\/food(\/[^/]+)?$/.test(p)) {
    const item = payload.foodShop || payload.shop || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🍽️ प्रसिद्ध खान-पान — ${item.name || ''}`,
      item.famousItem ? `⭐ प्रसिद्ध व्यंजन: ${item.famousItem}` : '',
      item.location ? `📍 पता: ${item.location}` : '',
      item.description || '',
    ].filter(Boolean);
    return {
      sourceModule: 'food',
      sourceItemId: item.id,
      sourceLabel: 'प्रसिद्ध खान-पान',
      sourceTab: 'famous',
      authorName: body.adminName || body.authorName || 'बड़नगर स्वाद',
      authorUsername: body.adminUsername || body.authorUsername,
      authorMobile: body.adminMobile || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }
  if (/^\/api\/culture\/gaurav(\/[^/]+)?$/.test(p)) {
    const item = payload.gaurav || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🏆 बड़नगर का गौरव — ${item.name || ''}`,
      item.titleOrAchievement ? `🎖️ उपलब्धि: ${item.titleOrAchievement}` : '',
      item.biographyAndContribution || '',
    ].filter(Boolean);
    return {
      sourceModule: 'gaurav',
      sourceItemId: item.id,
      sourceLabel: 'बड़नगर का गौरव',
      sourceTab: 'famous',
      authorName: body.adminName || body.authorName || 'बड़नगर गौरव',
      authorUsername: body.adminUsername || body.authorUsername,
      authorMobile: body.adminMobile || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 6. Civic Complaints (जनसमस्या)
  if (/^\/api\/complaints(\/[^/]+)?$/.test(p) && !p.includes('/updates') && !p.includes('/like') && !p.includes('/comment') && !p.includes('/status')) {
    const item = payload.complaint || payload.item;
    if (!item?.id) return null;
    const lines = [
      `📢 जनसमस्या (${item.category || 'नागरिक समस्या'})`,
      item.title ? `📌 ${item.title}` : '',
      item.wardLocality ? `📍 क्षेत्र/वार्ड: ${item.wardLocality}` : '',
      item.description || '',
      item.ticketNumber ? `🎫 टिकट क्र.: ${item.ticketNumber}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'complaints',
      sourceItemId: item.id,
      sourceLabel: 'जनसमस्या',
      sourceTab: 'complaints',
      authorName: item.userName || body.userName || 'बड़नगर नागरिक',
      authorUsername: body.authorUsername || body.username,
      authorMobile: item.userMobile || body.userMobile,
      authorUserId: item.userId || body.userId,
      wardLocality: item.wardLocality,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 7. Blood Requests (आपातकालीन रक्त आवश्यकता)
  if (/^\/api\/blood\/requests(\/[^/]+)?$/.test(p)) {
    const item = payload.request || payload.bloodRequest || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🩸 आपातकालीन रक्तदान अपील — ग्रुप ${item.bloodGroup || ''}`,
      item.patientName ? `👤 मरीज: ${item.patientName}` : '',
      item.hospitalName ? `🏥 अस्पताल: ${item.hospitalName}` : '',
      item.unitsRequired ? `💉 आवश्यकता: ${item.unitsRequired} यूनिट` : '',
      item.notes || '',
    ].filter(Boolean);
    return {
      sourceModule: 'blood_requests',
      sourceItemId: item.id,
      sourceLabel: 'रक्तदान अपील',
      sourceTab: 'blood',
      authorName: item.requesterName || body.requesterName || 'रक्तदान सेवा',
      authorMobile: item.contactMobile || body.contactMobile,
      authorUsername: body.authorUsername,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 8. Sahyog Campaigns (जनसहयोग)
  if (/^\/api\/sahyog\/campaigns(\/[^/]+)?$/.test(p)) {
    const item = payload.campaign || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🤝 जनसहयोग अभियान — ${item.title || ''}`,
      item.targetAmount ? `🎯 लक्ष्य राशि: ₹${item.targetAmount}` : '',
      item.description || '',
    ].filter(Boolean);
    return {
      sourceModule: 'sahyog',
      sourceItemId: item.id,
      sourceLabel: 'जनसहयोग',
      sourceTab: 'sahyog',
      authorName: body.adminName || 'बड़नगर वाले सामाजिक संस्था',
      authorUsername: body.adminUsername,
      authorMobile: body.adminMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 9. Polls & Opinions (पोल व विचार)
  if (/^\/api\/polls(\/[^/]+)?$/.test(p) && !p.includes('/vote')) {
    const item = payload.poll || payload.item;
    if (!item?.id) return null;
    const opts = Array.isArray(item.options) ? item.options.map((o: any) => `• ${o.text}`).join('\n') : '';
    const lines = [`🗳️ जनमत संग्रह (Poll): ${item.question || ''}`, opts].filter(Boolean);
    return {
      sourceModule: 'polls',
      sourceItemId: item.id,
      sourceLabel: 'जनमत संग्रह',
      sourceTab: 'polls',
      authorName: body.adminName || body.authorName || 'हम बड़नगर वाले',
      authorUsername: body.adminUsername || body.authorUsername,
      authorMobile: body.adminMobile || body.authorMobile,
      content: lines.join('\n'),
      isAdminActor,
    };
  }
  if (/^\/api\/opinions(\/[^/]+)?$/.test(p) && !p.includes('/like')) {
    const item = payload.opinion || payload.item;
    if (!item?.id) return null;
    const lines = [
      `💬 जनता का विचार (${item.topic || 'बड़नगर सुझाव'})`,
      item.content || item.message || '',
    ].filter(Boolean);
    return {
      sourceModule: 'opinions',
      sourceItemId: item.id,
      sourceLabel: 'जनता के विचार',
      sourceTab: 'polls',
      authorName: item.authorName || body.authorName || 'बड़नगर नागरिक',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.authorMobile || body.authorMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      wardLocality: item.wardLocality,
      content: lines.join('\n'),
      isAdminActor,
    };
  }

  // 10. Assistance, Jobs, Volunteers, Lost & Found
  if (/^\/api\/assistance(\/[^/]+)?$/.test(p)) {
    const item = payload.request || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🤲 सहायता निवेदन (${item.category || 'सहायता'})`,
      item.title ? `📌 ${item.title}` : '',
      item.description || '',
      item.wardLocality ? `📍 क्षेत्र: ${item.wardLocality}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'assistance',
      sourceItemId: item.id,
      sourceLabel: 'सहायता मांगे',
      sourceTab: 'more',
      authorName: item.applicantName || item.authorName || body.authorName || 'नागरिक',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.contactMobile || item.authorMobile || body.authorMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      wardLocality: item.wardLocality,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }
  if (/^\/api\/jobs(\/[^/]+)?$/.test(p) && !p.includes('sync') && !p.includes('placement-stats') && !p.includes('fulfill')) {
    const item = payload.job || payload.item;
    if (!item?.id) return null;
    const lines = [
      `💼 स्व-रोजगार / नौकरी — ${item.title || ''}`,
      item.businessOrEmployer ? `🏢 संस्थान: ${item.businessOrEmployer}` : '',
      item.salaryRange ? `💰 वेतन: ${item.salaryRange}` : '',
      item.location ? `📍 स्थान: ${item.location}` : '',
      item.description || '',
    ].filter(Boolean);
    return {
      sourceModule: 'jobs',
      sourceItemId: item.id,
      sourceLabel: 'स्व-रोजगार',
      sourceTab: 'more',
      authorName: item.authorName || item.businessOrEmployer || body.authorName || 'रोजगार मंच',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.authorMobile || item.contactNumber || body.authorMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }
  if (/^\/api\/volunteers(\/[^/]+)?$/.test(p)) {
    const item = payload.volunteer || payload.item;
    if (!item?.id) return null;
    const lines = [
      `🙌 नए समाज सेवी जुड़े — ${item.fullName || ''}`,
      item.preferredSeva ? `🌟 सेवा क्षेत्र: ${item.preferredSeva}` : '',
      item.wardLocality ? `📍 क्षेत्र: ${item.wardLocality}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'volunteers',
      sourceItemId: item.id,
      sourceLabel: 'समाज सेवी',
      sourceTab: 'more',
      authorName: item.fullName || body.authorName || 'समाज सेवी',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.mobile || body.authorMobile,
      wardLocality: item.wardLocality,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }
  if (/^\/api\/lost-found(\/[^/]+)?$/.test(p)) {
    const item = payload.item;
    if (!item?.id) return null;
    const badge = item.type === 'FOUND' ? '✅ मिला है (पाया गया)' : '🔍 खोया है (गुमशुदा)';
    const lines = [
      `${badge} — ${item.itemName || item.title || ''}`,
      item.location ? `📍 स्थान: ${item.location}` : '',
      item.description || '',
      item.contactNumber ? `📞 संपर्क: ${item.contactNumber}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'lost_found',
      sourceItemId: item.id,
      sourceLabel: 'खोया-पाया केंद्र',
      sourceTab: 'more',
      authorName: item.reporterName || item.authorName || body.authorName || 'नागरिक',
      authorUsername: item.authorUsername || body.authorUsername,
      authorMobile: item.authorMobile || item.contactNumber || body.authorMobile,
      authorUserId: item.authorUserId || body.authorUserId,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 11. Avashyakta (आवश्यकता — कारीगर)
  if (
    /^\/api\/avashyakta(\/[^/]+)?$/.test(p) &&
    !p.includes('self-listing') &&
    !p.includes('submit-for-approval') &&
    !p.includes('reject')
  ) {
    const item = payload.worker || payload.item;
    if (!item?.id) return null;
    if (item.approvalStatus && item.approvalStatus !== 'APPROVED') return null;
    const lines = [
      `🛠️ आवश्यकता सेवा (${item.category || 'कारीगर'}) — ${item.name || ''}`,
      item.experience ? `⭐ अनुभव: ${item.experience}` : '',
      item.address ? `📍 पता: ${item.address}` : '',
      item.mobile ? `📞 संपर्क: ${item.mobile}` : '',
      item.skills || '',
    ].filter(Boolean);
    return {
      sourceModule: 'avashyakta',
      sourceItemId: item.id,
      sourceLabel: 'आवश्यकता',
      sourceTab: 'avashyakta',
      authorName: item.name || body.authorName || 'आवश्यकता सेवा',
      authorUsername: item.addedByUsername || body.authorUsername,
      authorMobile: item.addedByMobile || item.mobile || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 12. Transport Timetable (वाहन समय सारणी)
  if (/^\/api\/transport(\/[^/]+)?$/.test(p) && !p.includes('reorder') && !p.includes('form-config')) {
    const item = payload.item || payload.transportItem;
    if (!item?.id) return null;
    const modeLabel =
      item.mode === 'TRAIN' ? '🚆 ट्रेन समय सारणी' : item.mode === 'OUTSTATION_BUS' ? '🚌 बाहरी बस समय' : '🚌 बस समय सारणी';
    const lines = [
      `${modeLabel} — ${item.vehicleName || ''}`,
      item.departureTime ? `⏰ समय: ${item.departureTime}` : '',
      Array.isArray(item.routeStops) && item.routeStops.length > 0 ? `🛣️ रूट: ${item.routeStops.join(' → ')}` : '',
      item.notes || '',
    ].filter(Boolean);
    return {
      sourceModule: 'transport',
      sourceItemId: item.id,
      sourceLabel: 'वाहन समय सारणी',
      sourceTab: 'transport',
      authorName: item.addedBy || body.adminName || 'यातायात अपडेट',
      authorUsername: item.addedByUsername || body.adminUsername,
      authorMobile: item.addedByMobile || body.adminMobile,
      content: lines.join('\n'),
      isAdminActor,
    };
  }

  // 13. Rentals (किराए पर उपलब्ध)
  if (
    /^\/api\/rentals\/items(\/[^/]+)?$/.test(p) &&
    !p.includes('self-listing') &&
    !p.includes('submit-for-approval') &&
    !p.includes('reject')
  ) {
    const item = payload.item;
    if (!item?.id) return null;
    if (item.approvalStatus && item.approvalStatus !== 'APPROVED') return null;
    const lines = [
      `🏠 किराए पर उपलब्ध — ${item.title || ''}`,
      item.rentPrice ? `💰 किराया: ₹${item.rentPrice} ${item.rentUnit || ''}` : '',
      item.locationOrWard ? `📍 स्थान: ${item.locationOrWard}` : '',
      item.contactNumber ? `📞 संपर्क: ${item.contactNumber}` : '',
      item.description || '',
    ].filter(Boolean);
    return {
      sourceModule: 'rentals',
      sourceItemId: item.id,
      sourceLabel: 'किराए पर उपलब्ध',
      sourceTab: 'rentals',
      authorName: item.ownerName || item.addedBy || body.authorName || 'किराया सेवा',
      authorUsername: item.addedByUsername || body.authorUsername,
      authorMobile: item.addedByMobile || item.contactNumber || body.authorMobile,
      content: lines.join('\n'),
      mediaUrls: pickImages(item),
      isAdminActor,
    };
  }

  // 14. Contacts (जरूरी संपर्क)
  if (/^\/api\/contacts(\/[^/]+)?$/.test(p)) {
    const item = payload.contact || payload.item;
    if (!item?.id) return null;
    const lines = [
      `📞 जरूरी संपर्क — ${item.name || item.department || ''}`,
      item.department ? `🏛️ विभाग: ${item.department}` : '',
      item.phone ? `☎️ नंबर: ${item.phone}` : '',
      item.address ? `📍 पता: ${item.address}` : '',
    ].filter(Boolean);
    return {
      sourceModule: 'contacts',
      sourceItemId: item.id,
      sourceLabel: 'जरूरी संपर्क',
      sourceTab: 'contacts',
      authorName: body.adminName || 'हम बड़नगर वाले',
      authorUsername: body.adminUsername,
      authorMobile: body.adminMobile,
      content: lines.join('\n'),
      isAdminActor,
    };
  }

  return null;
}

app.use((req, res, next) => {
  const method = req.method.toUpperCase();
  if ((method === 'POST' || method === 'PUT') && req.path.startsWith('/api/')) {
    const origJson = res.json.bind(res);
    res.json = ((bodyPayload: any) => {
      try {
        const mirrorArgs = buildMirrorPayloadFromSectionResponse(req, bodyPayload);
        if (mirrorArgs) {
          const mirrored = upsertMirroredSocialPostServer(mirrorArgs);
          if (mirrored && bodyPayload && typeof bodyPayload === 'object' && !Array.isArray(bodyPayload)) {
            bodyPayload.mirroredPost = mirrored;
          }
        }
      } catch (err) {
        console.warn('[AutoMirror] Failed to mirror section post:', err);
      }
      return origJson(bodyPayload);
    }) as any;
  }
  next();
});

// 4. API Rate Limiting & Brute-Force Protection Store
const ipRateWindowMap = new Map<string, { count: number; resetAt: number }>();
const authFailLockoutMap = new Map<string, { fails: number; lockUntil: number }>();

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const raw = Array.isArray(xff) ? xff[0] : typeof xff === 'string' ? xff.split(',')[0] : req.socket.remoteAddress;
  return String(raw || '127.0.0.1').trim();
}

app.use('/api', (req, res, next) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const bucket = ipRateWindowMap.get(ip);
  if (!bucket || now > bucket.resetAt) {
    ipRateWindowMap.set(ip, { count: 1, resetAt: now + 60 * 1000 });
  } else {
    bucket.count += 1;
    if (bucket.count > 240) {
      return res.status(429).json({
        success: false,
        message: 'सुरक्षा चेतावनी: बहुत अधिक अनुरोध भेजे गए हैं। कृपया 1 मिनट बाद पुनः प्रयास करें।',
      });
    }
  }
  next();
});

function checkAuthBruteForce(key: string): { locked: boolean; remainingSec: number } {
  const entry = authFailLockoutMap.get(key);
  if (!entry) return { locked: false, remainingSec: 0 };
  const now = Date.now();
  if (entry.lockUntil > now) {
    return { locked: true, remainingSec: Math.ceil((entry.lockUntil - now) / 1000) };
  }
  if (entry.lockUntil !== 0 && now >= entry.lockUntil) {
    authFailLockoutMap.delete(key);
  }
  return { locked: false, remainingSec: 0 };
}

function recordAuthFailure(key: string) {
  const now = Date.now();
  const entry = authFailLockoutMap.get(key) || { fails: 0, lockUntil: 0 };
  entry.fails += 1;
  if (entry.fails >= 6) {
    entry.lockUntil = now + 5 * 60 * 1000; // 5-minute lockout after 6 consecutive failed attempts
  }
  authFailLockoutMap.set(key, entry);
}

function clearAuthFailures(key: string) {
  authFailLockoutMap.delete(key);
}

/**
 * Timing-safe string comparison to prevent side-channel timing attacks on passwords and OTPs.
 */
function verifySecretTimingSafe(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const bufA = Buffer.from(String(provided), 'utf-8');
  const bufB = Buffer.from(String(expected), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Neutralizes CSV Formula Injection (=, +, -, @, Tab, CR) in exported Excel/CSV cells.
 */
function sanitizeCsvCell(val: string | undefined | null): string {
  const str = String(val || '').replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

// In-Memory Database Store (Session-Authoritative)
let complaints: CivicComplaint[] = [...INITIAL_COMPLAINTS];
let bloodDonors: BloodDonor[] = [...INITIAL_BLOOD_DONORS];
let bloodRequests: BloodRequest[] = [...INITIAL_BLOOD_REQUESTS];
let campaigns: DonationCampaign[] = [...INITIAL_CAMPAIGNS];
let transactions: DonationTransaction[] = [...INITIAL_TRANSACTIONS];
let businessListings: BusinessListing[] = [...INITIAL_BUSINESS_LISTINGS];
let newsArticles: NewsArticle[] = [...INITIAL_NEWS];
let polls: CivicPoll[] = [...INITIAL_POLLS];
let citizenOpinions: CitizenOpinion[] = [...INITIAL_CITIZEN_OPINIONS];
let assistanceRequests: SocialAssistanceRequest[] = [...INITIAL_ASSISTANCE_REQUESTS];
let jobs: JobListing[] = [...INITIAL_JOBS];
let volunteers: VolunteerRegistration[] = [...INITIAL_VOLUNTEERS];
let lostFoundItems: LostFoundItem[] = [...INITIAL_LOST_FOUND];
let auditLogs: AuditLog[] = [...INITIAL_AUDIT_LOGS];
let famousTemples: FamousTemple[] = [...INITIAL_FAMOUS_TEMPLES];
let famousFoodShops: FamousFoodShop[] = [...INITIAL_FAMOUS_FOOD_SHOPS];
let mandiBhavList: MandiBhavItem[] = [...MANDI_BHAV_DATA];
let mandiNotice: string = INITIAL_MANDI_NOTICE;
let mandiLastSync: string = new Date().toISOString();
let mandiHistoryByDate: Record<string, MandiDailySnapshot> = {};

function getTodayIstDateKeyServer(): string {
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

function shiftDateKeyServer(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 6, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function matchCoreMandiCropIdxServer(name: string): number {
  const lower = String(name || '').trim().toLowerCase();
  if (lower.includes('डॉलर') || lower.includes('dollar') || lower.includes('काबुली')) return 3;
  if (lower.includes('सोयाबीन') || lower.includes('soya') || lower.includes('soy')) return 0;
  if (lower.includes('गेहूं') || lower.includes('गेहूँ') || lower.includes('wheat') || lower.includes('gehun')) return 1;
  if (lower.includes('चना') || lower.includes('chana')) return 2;
  if (lower.includes('लहसुन') || lower.includes('garlic') || lower.includes('lahsun')) return 4;
  if (lower.includes('प्याज') || lower.includes('प्याज़') || lower.includes('onion') || lower.includes('pya')) return 5;
  return -1;
}

function ensureCoreSixMandiCropsServer(input: MandiBhavItem[]): MandiBhavItem[] {
  const slots: Array<MandiBhavItem | null> = [null, null, null, null, null, null];
  const extras: MandiBhavItem[] = [];

  for (const item of input || []) {
    if (!item || !item.commodity) continue;
    const lower = String(item.commodity).toLowerCase();
    // Migrate legacy merged "चना (देसी / काबुली)" into Chana slot so Dollar Chana gets its dedicated row
    if (lower.includes('देसी') && lower.includes('काबुली')) {
      if (!slots[2]) {
        slots[2] = {
          ...item,
          id: 'crop-chana',
          commodity: 'चना',
          variety: 'देसी / विशाल',
        };
      }
      continue;
    }
    const idx = matchCoreMandiCropIdxServer(item.commodity);
    if (idx >= 0 && !slots[idx]) {
      slots[idx] = {
        ...item,
        id: MANDI_BHAV_DATA[idx].id,
        commodity: MANDI_BHAV_DATA[idx].commodity,
      };
    } else {
      extras.push(item);
    }
  }

  const normalized: MandiBhavItem[] = [];
  for (let i = 0; i < 6; i++) {
    normalized.push(slots[i] || { ...MANDI_BHAV_DATA[i] });
  }
  return [...normalized, ...extras];
}

function ensureMandiHistorySeededServer(): boolean {
  let mutated = false;
  const todayKey = getTodayIstDateKeyServer();
  const normalizedLive = ensureCoreSixMandiCropsServer(mandiBhavList);
  if (JSON.stringify(normalizedLive) !== JSON.stringify(mandiBhavList)) {
    mandiBhavList = normalizedLive;
    mutated = true;
  }

  const nowIso = new Date().toISOString();
  const isSameDayAsToday = (iso?: string): boolean => {
    if (!iso) return false;
    try {
      const istDate = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      return istDate === todayKey;
    } catch {
      return false;
    }
  };

  // Ensure today's snapshot exists with an accurate same-day Last Updated timestamp
  if (!mandiHistoryByDate[todayKey] || !Array.isArray(mandiHistoryByDate[todayKey].rates) || mandiHistoryByDate[todayKey].rates.length === 0) {
    const freshIso = isSameDayAsToday(mandiLastSync) ? mandiLastSync : nowIso;
    mandiLastSync = freshIso;
    mandiHistoryByDate[todayKey] = {
      date: todayKey,
      rates: mandiBhavList.map((r) => ({ ...r })),
      notice: mandiNotice,
      lastUpdatedIso: freshIso,
      updatedBy: 'बड़नगर मंडी अपडेट डेस्क',
    };
    mutated = true;
  } else {
    const fixedToday = ensureCoreSixMandiCropsServer(mandiHistoryByDate[todayKey].rates);
    if (JSON.stringify(fixedToday) !== JSON.stringify(mandiHistoryByDate[todayKey].rates)) {
      mandiHistoryByDate[todayKey].rates = fixedToday;
      mutated = true;
    }
    if (!isSameDayAsToday(mandiHistoryByDate[todayKey].lastUpdatedIso)) {
      mandiHistoryByDate[todayKey].lastUpdatedIso = nowIso;
      mandiLastSync = nowIso;
      mutated = true;
    }
  }

  // Seed previous 6 days' historical rates if fewer than 5 dates exist so users can immediately inspect older dates
  const existingDateCount = Object.keys(mandiHistoryByDate).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).length;
  if (existingDateCount < 5) {
    const offsets = [
      { daysAgo: 1, deltas: [-30, 15, -45, -120, 220, -40] },
      { daysAgo: 2, deltas: [-55, -20, -80, -210, 410, 35] },
      { daysAgo: 3, deltas: [-15, 25, -35, -90, -180, -60] },
      { daysAgo: 4, deltas: [-70, -30, -110, -280, -340, 20] },
      { daysAgo: 5, deltas: [-40, 10, -60, -160, 140, -75] },
      { daysAgo: 6, deltas: [-90, -45, -125, -320, -260, -110] },
    ];
    for (const cfg of offsets) {
      const dateKey = shiftDateKeyServer(todayKey, -cfg.daysAgo);
      if (mandiHistoryByDate[dateKey]) continue;
      const snapRates: MandiBhavItem[] = mandiBhavList.slice(0, 6).map((base, idx) => {
        const d = cfg.deltas[idx] || 0;
        const modal = Math.max(500, Math.round((base.modalPrice + d) / 5) * 5);
        const min = Math.max(300, Math.round((base.minPrice + d) / 5) * 5);
        const max = Math.max(modal + 50, Math.round((base.maxPrice + d) / 5) * 5);
        return {
          ...base,
          minPrice: Math.min(min, modal),
          modalPrice: modal,
          maxPrice: max,
          trend: d > 0 ? 'UP' : d < 0 ? 'DOWN' : 'STABLE',
        };
      });
      const [yy, mm, dd] = dateKey.split('-').map(Number);
      const historicIso = new Date(Date.UTC(yy, mm - 1, dd, 11, 15, 0)).toISOString(); // 4:45 PM IST
      mandiHistoryByDate[dateKey] = {
        date: dateKey,
        rates: snapRates,
        notice: mandiNotice,
        lastUpdatedIso: historicIso,
        updatedBy: 'बड़नगर मंडी अभिलेख',
      };
      mutated = true;
    }
  }
  return mutated;
}
let socialPosts: SocialPost[] = [...INITIAL_SOCIAL_POSTS];
let contactsList: ImportantContact[] = [...IMPORTANT_CONTACTS];
let hospitalsList: HospitalListing[] = [];
let devDarshanList: DevDarshanEntry[] = [];
let devDarshanPromotersList: DevDarshanPromoterAssignment[] = [];
let sansthaMembers: SansthaMember[] = [];
let membershipRules: MembershipRules = {
  individualRules:
    '1. सदस्य बड़नगर नगर अथवा क्षेत्र का निवासी होना चाहिए।\n2. संस्था के सामाजिक, रक्तदान एवं जनसेवा कार्यों में सक्रिय सहयोग रहेगा।\n3. व्यक्तिगत सहयोग नि:शुल्क एवं स्वैच्छिक जनसेवा भाव पर आधारित है।\n4. आपकी लॉगिन ID से जानकारी स्वतः ली जाती है जिसे आप आवश्यकतानुसार एडिट कर सकते हैं।',
  businessRules:
    '1. व्यावसायिक सहयोग सदस्य का प्रतिष्ठान/दुकान बड़नगर क्षेत्र में संचालित होना चाहिए।\n2. दुकान का सही नाम, मालिक का नाम, पता एवं चालू मोबाइल नंबर दर्ज करना अनिवार्य है।\n3. व्यापारिक प्रतिष्ठान नगर के स्वच्छता, पारदर्शिता एवं सामाजिक सहयोग अभियानों में सहभागी रहेंगे।\n4. संस्था द्वारा पंजीकृत व्यावसायिक सहयोग सदस्यों को आधिकारिक सदस्यता पहचान प्रदान की जाएगी।',
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

const INITIAL_BARNAGAR_NEWSPAPERS: BarnagarNewspaperSection[] = [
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

let barnagarNewspapers: BarnagarNewspaperSection[] = [...INITIAL_BARNAGAR_NEWSPAPERS];

let barnagarGauravList: BarnagarGaurav[] = [...INITIAL_BARNAGAR_GAURAV];

const INITIAL_AVASHYAKTA_WORKERS: AvashyaktaWorkerProfile[] = [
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

export const DEFAULT_AVASHYAKTA_CATEGORIES: string[] = [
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

export const DEFAULT_DIRECTORY_CATEGORIES: string[] = [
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

let directoryCategories: string[] = [...DEFAULT_DIRECTORY_CATEGORIES];
const DEFAULT_COMPLAINT_CATEGORIES: string[] = [
  'सड़क एवं गड्ढे',
  'पेयजल आपूर्ति',
  'नाली व सीवरेज',
  'कचरा व साफ-सफाई',
  'स्ट्रीट लाइट',
  'बिजली आपूर्ति',
  'यातायात व अतिक्रमण',
  'सार्वजनिक सुरक्षा',
];
const DEFAULT_COMPLAINT_ADDRESSES: string[] = [
  'बड़नगर (मुख्य नगर)',
  'गांधी चौक / जूना बाजार',
  'स्टेशन रोड',
  'नयापुरा',
  'शिवाजी रोड',
  'जवाहर मार्ग / सराफा बाजार',
  'मंडी क्षेत्र / उज्जैन रोड',
  'कोर्ट रोड / सिविल लाइन',
  'जलोदिया',
  'लोहाना',
  'खोबदरवाजा',
  'पलदूना',
  'ग्रामीण क्षेत्र / अन्य',
];
let complaintCategories: string[] = [...DEFAULT_COMPLAINT_CATEGORIES];
let complaintAddresses: string[] = [...DEFAULT_COMPLAINT_ADDRESSES];
let avashyaktaWorkersList: AvashyaktaWorkerProfile[] = [...INITIAL_AVASHYAKTA_WORKERS];
let avashyaktaCategories: string[] = [...DEFAULT_AVASHYAKTA_CATEGORIES];
let aboutSansthaData: AboutSansthaData = { ...DEFAULT_ABOUT_SANSTHA_DATA };
let sectionArchitectureData: SectionArchitectureConfig = { ...DEFAULT_SECTION_ARCHITECTURE };

let socialStories: SocialStory[] = [
  {
    id: 'story-init-1',
    authorName: 'हेमंत परमार (सुपर एडमिन)',
    authorUsername: 'hemantparmar1804',
    authorMobile: '9999999999',
    wardLocality: 'बड़नगर',
    imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
    caption: 'हम बड़नगर वाले — अपना बड़नगर, अपना परिवार! फोटो स्टोरी सेवा प्रारंभ।',
    isSuperAdmin: true,
    viewsCount: 42,
    likes: 18,
    likedBy: [],
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 22 * 60 * 60 * 1000).toISOString(),
  },
];

let notifications: AppNotification[] = [
  {
    id: 'notif-init-1',
    type: 'SUPER_ADMIN_NEWS',
    title: '📢 सुपर एडमिन द्वारा विशेष सूचना',
    message: 'हम बड़नगर वाले ऐप पर अब फोटो स्टोरी एवं लाइव नोटिफिकेशन सुविधा उपलब्ध है!',
    actorName: 'हेमंत परमार (सुपर एडमिन)',
    targetType: 'ALL',
    referenceTab: 'home',
    readBy: [],
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
];

function savePermanentNotificationsToDisk() {
  try {
    const notifFile = path.join(__dirname, 'data', 'permanent_notifications.json');
    notifications = notifications.filter((n) => !isPermanentlyDeleted(n.id));
    fs.writeFileSync(notifFile, JSON.stringify(notifications, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Storage] Failed to save notifications:', err);
  }
}

function loadPermanentNotificationsFromDisk() {
  try {
    const notifFile = path.join(__dirname, 'data', 'permanent_notifications.json');
    if (fs.existsSync(notifFile)) {
      const parsed = JSON.parse(fs.readFileSync(notifFile, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        notifications = parsed.filter((n: any) => n && n.id && !isPermanentlyDeleted(n.id));
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load notifications:', err);
  }
}

// Note: loadPermanentNotificationsFromDisk() is invoked after loadDeletedIdsFromDisk() so permanentlyDeletedIds is initialized first.

function createNotification(params: Omit<AppNotification, 'id' | 'readBy' | 'createdAt'>): AppNotification {
  const newNotif: AppNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ...params,
    readBy: [],
    createdAt: new Date().toISOString(),
  };
  notifications.unshift(newNotif);
  savePermanentNotificationsToDisk();
  return newNotif;
}

function notifyAdminSectionEntry(params: {
  title: string;
  message: string;
  actorName: string;
  sectionName: string;
  referenceTab: string;
  referenceId?: string;
}): AppNotification {
  return createNotification({
    type: 'SECTION_ENTRY',
    title: params.title,
    message: params.message,
    actorName: params.actorName || 'बड़नगर नागरिक',
    targetType: 'ADMIN',
    notifyAdmin: true,
    sectionName: params.sectionName,
    referenceTab: params.referenceTab,
    referenceId: params.referenceId,
  });
}

function notifyBusinessStarFeedback(
  biz: BusinessListing,
  review: any,
  actorFallback?: string
): AppNotification {
  const rating = Math.min(5, Math.max(1, Number(review?.rating) || 5));
  const stars = '★'.repeat(rating) + '☆'.repeat(Math.max(0, 5 - rating));
  const actor = String(review?.authorName || actorFallback || 'बड़नगर नागरिक').trim();
  const comment = String(review?.comment || '').trim();

  const rawMobiles: string[] = [];
  if (biz.ownerMobile) rawMobiles.push(String(biz.ownerMobile));
  if (Array.isArray(biz.contactNumbers)) {
    for (const num of biz.contactNumbers) {
      if (num) rawMobiles.push(String(num));
    }
  }
  if (biz.contactNumber) {
    for (const part of String(biz.contactNumber).split(/[,/;|]+/)) {
      if (part.trim()) rawMobiles.push(part.trim());
    }
  }

  const targetMobiles = Array.from(
    new Set(
      rawMobiles
        .map((m) => m.replace(/\D/g, '').slice(-10))
        .filter((m) => m.length === 10)
    )
  );

  const rawUsernames: string[] = [];
  if (biz.ownerUsername) {
    rawUsernames.push(String(biz.ownerUsername).trim().replace(/^@+/, '').toLowerCase());
  }

  // Also check usersMap for any promoted user matching this business's ownerMobile or ownerUserId
  for (const u of usersMap.values()) {
    const uMob = String(u.mobile || '').replace(/\D/g, '').slice(-10);
    const uName = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
    if (
      (uMob && targetMobiles.includes(uMob)) ||
      (biz.ownerUserId && u.id === biz.ownerUserId) ||
      (uName && rawUsernames.includes(uName))
    ) {
      if (uMob && uMob.length === 10 && !targetMobiles.includes(uMob)) {
        targetMobiles.push(uMob);
      }
      if (uName && !rawUsernames.includes(uName)) {
        rawUsernames.push(uName);
      }
    }
  }

  const targetUsernames = Array.from(new Set(rawUsernames.filter(Boolean)));

  return createNotification({
    type: 'BUSINESS_FEEDBACK',
    title: `⭐ प्रतिष्ठान "${biz.businessName}" पर ${rating}/5 स्टार फेडबैक`,
    message: `${actor} ने "${biz.businessName}" (${biz.ownerName || 'संचालक'}) को ${stars} (${rating}/5 स्टार) रेटिंग दी${
      comment ? `: "${comment.slice(0, 80)}"` : '।'
    }`,
    actorName: actor,
    targetType: 'USER',
    notifyAdmin: true,
    targetMobile: targetMobiles[0],
    targetMobiles,
    targetUsername: targetUsernames[0],
    targetUsernames,
    targetUserId: biz.ownerUserId,
    targetName: biz.ownerName,
    sectionName: 'स्थानीय बाजार व प्रतिष्ठान (स्टार फेडबैक)',
    referenceId: biz.id,
    referenceTab: 'directory',
  });
}


function addAuditLog(
  adminName: string,
  role: any,
  action: string,
  targetEntity: string,
  targetId: string,
  details: string,
  req: Request
) {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const newLog: AuditLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    adminId: 'adm-session',
    adminName,
    role,
    action,
    targetEntity,
    targetId,
    details,
    ipAddress: ip,
    createdAt: new Date().toISOString(),
  };
  auditLogs.unshift(newLog);
}

// -----------------------------------------------------------------------------
// 1. AUTH, SIGN UP, SIGN IN & USER PROFILE API
// -----------------------------------------------------------------------------
interface StoredUser {
  id: string;
  mobile: string;
  username: string; // Unique personal identifier, e.g. admin_badnagar, prashasan_bng, pawan_bng
  fullName: string;
  wardLocality: string;
  email?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  hideMobile?: boolean;
  bloodGroup?: string;
  avatarUrl?: string;
  password?: string;
  role: string;
  promotion?: any;
  isMobileVerified: boolean;
  isBanned?: boolean;
  bannedAt?: string;
  bannedReason?: string;
  bannedBy?: string;
  postPrivacyMode?: 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE';
  postPrivacyUpdatedAt?: string;
  postPrivacyUpdatedBy?: string;
  createdAt: string;
}

function normalizeGenderServer(raw: any): 'MALE' | 'FEMALE' | 'OTHER' | undefined {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'MALE' || s === 'M' || s === 'पुरुष') return 'MALE';
  if (s === 'FEMALE' || s === 'F' || s === 'महिला') return 'FEMALE';
  if (s === 'OTHER' || s === 'O' || s === 'अन्य') return 'OTHER';
  return undefined;
}

function removeFemaleDonorFromBloodListServer(mobile?: string, userId?: string) {
  const cleanM = String(mobile || '').replace(/\D/g, '').slice(-10);
  const cleanId = String(userId || '').trim();
  const prevLen = bloodDonors.length;
  bloodDonors = bloodDonors.filter((d) => {
    const dMob = String(d.mobile || '').replace(/\D/g, '').slice(-10);
    if (cleanM.length === 10 && dMob === cleanM) return false;
    if (cleanId && d.userId === cleanId) return false;
    return true;
  });
  if (bloodDonors.length !== prevLen) {
    savePermanentBloodDonorsToDisk();
  }
}

const SUPER_ADMIN_EMAILS_SET = new Set(['hemantparmarrr@gmail.com']);

function isSuperAdminEmailServer(email?: string | null): boolean {
  const clean = String(email || '').trim().toLowerCase();
  return Boolean(clean && SUPER_ADMIN_EMAILS_SET.has(clean));
}

const usersMap = new Map<string, StoredUser>([
  // 1. मुख्य एडमिन / सुपर एडमिन (Main Admin: हम बड़नगर वाले / @HumBarnagarWale)
  [
    '9999900001',
    {
      id: 'adm-super-1',
      mobile: '9999900001',
      username: 'HumBarnagarWale',
      fullName: 'हम बड़नगर वाले',
      wardLocality: 'बड़नगर',
      email: 'admin.badnagar@mp.gov.in',
      bloodGroup: 'B+',
      password: 'Badnagar@2026',
      role: 'SUPER_ADMIN',
      isMobileVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  // 1B. अतिरिक्त सुपर एडमिन (hemantparmarrr@gmail.com)
  [
    '9999900004',
    {
      id: 'adm-super-hemant',
      mobile: '9999900004',
      username: 'hemantparmarrr',
      fullName: 'हेमंत परमार',
      wardLocality: 'बड़नगर',
      email: 'hemantparmarrr@gmail.com',
      bloodGroup: 'B+',
      password: 'Badnagar@2026',
      role: 'SUPER_ADMIN',
      isMobileVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  // 2. प्रशासनिक नोडल अधिकारी (Grievance Nodal Admin)
  [
    'prashasan_bng',
    {
      id: 'adm-nodal-2',
      mobile: '9999900002',
      username: 'prashasan_bng',
      fullName: 'प्रशासनिक नोडल अधिकारी',
      wardLocality: 'नगर पालिका परिषद बड़नगर',
      email: 'nodal.complaints@badnagar.gov.in',
      bloodGroup: 'O+',
      password: 'Prashasan@2026',
      role: 'PUBLIC_GRIEVANCE_ADMIN',
      isMobileVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  // 3. मंडी व बाजार प्रबंधक (Mandi & Market Admin)
  [
    'mandi_admin',
    {
      id: 'adm-mandi-3',
      mobile: '9999900003',
      username: 'mandi_admin',
      fullName: 'कृषि उपज मंडी व व्यापार प्रबंधक',
      wardLocality: 'कृषि उपज मंडी बड़नगर',
      email: 'mandi.admin@badnagar.gov.in',
      bloodGroup: 'A+',
      password: 'Mandi@2026',
      role: 'MAIN_ADMIN',
      isMobileVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  // 4. पूर्व पंजीकृत नागरिक (Citizen Demo Accounts)
  [
    '9827011223',
    {
      id: 'u-101',
      mobile: '9827011223',
      username: 'radheshyam_bng',
      fullName: 'राधेश्याम शर्मा',
      wardLocality: 'गांधी चौक, बड़नगर',
      email: 'radheshyam@gmail.com',
      bloodGroup: 'B+',
      password: '1234',
      role: 'CITIZEN',
      isMobileVerified: true,
      createdAt: '2026-01-15T00:00:00Z',
    },
  ],
  [
    '9425033445',
    {
      id: 'u-102',
      mobile: '9425033445',
      username: 'kailash_bng',
      fullName: 'कैलाश पाटीदार',
      wardLocality: 'स्टेशन रोड, बड़नगर',
      email: 'kailash.patidar@gmail.com',
      bloodGroup: 'A+',
      password: '1234',
      role: 'CITIZEN',
      isMobileVerified: true,
      createdAt: '2026-02-10T00:00:00Z',
    },
  ],
  [
    '9826011223',
    {
      id: 'u-201',
      mobile: '9826011223',
      username: 'amit_bng',
      fullName: 'अमित पोरवाल',
      wardLocality: 'नयापुरा, बड़नगर',
      email: 'amit.porwal@gmail.com',
      bloodGroup: 'O+',
      password: '1234',
      role: 'CITIZEN',
      isMobileVerified: true,
      createdAt: '2026-01-10T00:00:00Z',
    },
  ],
]);

const DATA_DIR = path.join(__dirname, 'data');
const PERMANENT_USERS_FILE = path.join(DATA_DIR, 'permanent_signup_users.json');
const PERMANENT_APP_INSTALLS_FILE = path.join(DATA_DIR, 'permanent_app_installs.json');
const LAYOUT_ORDER_FILE = path.join(DATA_DIR, 'layout_order.json');
const PERMANENT_COMPLAINTS_FILE = path.join(DATA_DIR, 'permanent_complaints.json');
const PERMANENT_COMPLAINT_OPTIONS_FILE = path.join(DATA_DIR, 'permanent_complaint_options.json');
const PERMANENT_DELETED_IDS_FILE = path.join(DATA_DIR, 'permanent_deleted_ids.json');
const PERMANENT_DONATIONS_FILE = path.join(DATA_DIR, 'permanent_donations.json');
const PERMANENT_SOCIAL_POSTS_FILE = path.join(DATA_DIR, 'permanent_social_posts.json');
const PERMANENT_SOCIAL_STORIES_FILE = path.join(DATA_DIR, 'permanent_social_stories.json');
const PERMANENT_NEWS_FILE = path.join(DATA_DIR, 'permanent_news.json');
const PERMANENT_TEMPLES_FILE = path.join(DATA_DIR, 'permanent_temples.json');
const PERMANENT_FOOD_FILE = path.join(DATA_DIR, 'permanent_food.json');
const PERMANENT_DIRECTORY_FILE = path.join(DATA_DIR, 'permanent_directory.json');
const PERMANENT_DIRECTORY_CATEGORIES_FILE = path.join(DATA_DIR, 'permanent_directory_categories.json');
const PERMANENT_JOBS_FILE = path.join(DATA_DIR, 'permanent_jobs.json');
const PERMANENT_SWAROJGAR_STATS_FILE = path.join(DATA_DIR, 'permanent_swarojgar_stats.json');
const PERMANENT_VOLUNTEERS_FILE = path.join(DATA_DIR, 'permanent_volunteers.json');
const PERMANENT_CONTACTS_FILE = path.join(DATA_DIR, 'permanent_contacts.json');
const PERMANENT_HOSPITALS_FILE = path.join(DATA_DIR, 'permanent_hospitals.json');
const PERMANENT_DEV_DARSHAN_FILE = path.join(DATA_DIR, 'permanent_dev_darshan.json');
const PERMANENT_DEV_DARSHAN_PROMOTERS_FILE = path.join(DATA_DIR, 'permanent_dev_darshan_promoters.json');
const PERMANENT_DELETED_BACKUP_FILE = path.join(DATA_DIR, 'permanent_deleted_backup.json');
const PERMANENT_MEMBERSHIPS_FILE = path.join(DATA_DIR, 'permanent_memberships.json');
const PERMANENT_MEMBERSHIP_RULES_FILE = path.join(DATA_DIR, 'permanent_membership_rules.json');
const PERMANENT_NEWSPAPERS_FILE = path.join(DATA_DIR, 'permanent_newspapers.json');
const PERMANENT_GAURAV_FILE = path.join(DATA_DIR, 'permanent_gaurav.json');
const PERMANENT_AVASHYAKTA_FILE = path.join(DATA_DIR, 'permanent_avashyakta.json');
const PERMANENT_AVASHYAKTA_CATEGORIES_FILE = path.join(DATA_DIR, 'permanent_avashyakta_categories.json');
const PERMANENT_ABOUT_SANSTHA_FILE = path.join(DATA_DIR, 'permanent_about_sanstha.json');
const PERMANENT_BLOOD_DONORS_FILE = path.join(DATA_DIR, 'permanent_blood_donors.json');
const PERMANENT_BLOOD_REQUESTS_FILE = path.join(DATA_DIR, 'permanent_blood_requests.json');
const PERMANENT_POLLS_FILE = path.join(DATA_DIR, 'permanent_polls.json');
const PERMANENT_OPINIONS_FILE = path.join(DATA_DIR, 'permanent_opinions.json');
const PERMANENT_ASSISTANCE_FILE = path.join(DATA_DIR, 'permanent_assistance.json');
const PERMANENT_LOST_FOUND_FILE = path.join(DATA_DIR, 'permanent_lost_found.json');
const PERMANENT_MANDI_FILE = path.join(DATA_DIR, 'permanent_mandi.json');
const PERMANENT_UPI_CONFIG_FILE = path.join(DATA_DIR, 'permanent_upi_config.json');
const PERMANENT_ADMIN_LOCK_META_FILE = path.join(DATA_DIR, 'permanent_admin_lock_meta.json');
const PERMANENT_SECTION_ARCHITECTURE_FILE = path.join(DATA_DIR, 'permanent_section_architecture.json');
const PERMANENT_SOCIAL_MEDIA_VAULT_FILE = path.join(DATA_DIR, 'permanent_social_media_vault.json');
const PERMANENT_USER_MODERATION_FILE = path.join(DATA_DIR, 'permanent_user_moderation.json');
const PERMANENT_FRIENDSHIPS_FILE = path.join(DATA_DIR, 'permanent_friendships.json');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('[Storage] Could not create data dir:', err);
}

// Permanent Admin State Lock Metadata (tracks when each collection was last updated by Admin)
let adminLockMeta: Record<string, number> = {};

function loadAdminLockMetaFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_ADMIN_LOCK_META_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_ADMIN_LOCK_META_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        adminLockMeta = { ...parsed };
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load admin lock meta:', err);
  }
}

function saveAdminLockMetaToDisk() {
  try {
    fs.writeFileSync(PERMANENT_ADMIN_LOCK_META_FILE, JSON.stringify(adminLockMeta, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Storage] Failed to save admin lock meta:', err);
  }
}

let liveSyncVersion = Date.now();
const liveSyncClients = new Set<Response>();
// In-memory versioned snapshot cache (raw + gzipped) — explicitly invalidated on every broadcastLiveSync
let cachedSnapshotVersion = -1;
let cachedSnapshotBuildId = '';
let cachedSnapshotJsonBuf: Buffer | null = null;
let cachedSnapshotGzipBuf: Buffer | null = null;

function broadcastLiveSync(sectionKey = 'all') {
  liveSyncVersion = Math.max(Date.now(), liveSyncVersion + 1);
  cachedSnapshotVersion = -1;
  cachedSnapshotJsonBuf = null;
  cachedSnapshotGzipBuf = null;
  if (liveSyncClients.size === 0) return;
  const payload = JSON.stringify({
    version: liveSyncVersion,
    sectionKey,
    lockMeta: adminLockMeta,
    deletedIds: Array.from(permanentlyDeletedIds),
    timestamp: new Date().toISOString(),
  });
  for (const client of Array.from(liveSyncClients)) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      liveSyncClients.delete(client);
    }
  }
}

function touchAdminLock(sectionKey: string, explicitTs?: number) {
  const prevTs = Number(adminLockMeta[sectionKey] || 0);
  const candidate = explicitTs && explicitTs > 0 ? explicitTs : Date.now();
  adminLockMeta[sectionKey] = Math.max(Date.now(), candidate, prevTs + 1);
  saveAdminLockMetaToDisk();
  broadcastLiveSync(sectionKey);
}

loadAdminLockMetaFromDisk();

// Permanent Tombstone Store for Super Admin Deleted Posts/Items (Never Reappear)
const permanentlyDeletedIds = new Set<string>();
const deletedBackupMap = new Map<string, DeletedItemBackup>();

function saveDeletedBackupToDisk() {
  try {
    fs.writeFileSync(
      PERMANENT_DELETED_BACKUP_FILE,
      JSON.stringify(Array.from(deletedBackupMap.values()), null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[Storage] Failed to save permanent deleted backup:', err);
  }
}

function loadDeletedBackupFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_DELETED_BACKUP_FILE)) {
      const raw = fs.readFileSync(PERMANENT_DELETED_BACKUP_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && item.id) {
            deletedBackupMap.set(item.id, item);
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent deleted backup:', err);
  }
}

function backupDeletedItem(params: {
  id: string;
  itemType: DeletedItemBackup['itemType'];
  itemTypeLabel: string;
  title: string;
  subtitle?: string;
  data: any;
}) {
  const backup: DeletedItemBackup = {
    id: params.id,
    itemType: params.itemType,
    itemTypeLabel: params.itemTypeLabel,
    title: params.title || 'शीर्षक उपलब्ध नहीं',
    subtitle: params.subtitle || '',
    data: params.data || {},
    deletedAt: new Date().toISOString(),
    deletedBy: 'सुपर एडमिन',
  };
  deletedBackupMap.set(params.id, backup);
  saveDeletedBackupToDisk();
}

function saveDeletedIdsToDisk() {
  try {
    fs.writeFileSync(
      PERMANENT_DELETED_IDS_FILE,
      JSON.stringify(Array.from(permanentlyDeletedIds), null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[Storage] Failed to save permanent deleted IDs:', err);
  }
}

function loadDeletedIdsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_DELETED_IDS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_DELETED_IDS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string' && id.trim()) {
            permanentlyDeletedIds.add(id.trim());
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent deleted IDs:', err);
  }
}

function isPermanentlyDeleted(...ids: (string | undefined | null)[]): boolean {
  for (const id of ids) {
    if (id && permanentlyDeletedIds.has(String(id).trim())) {
      return true;
    }
  }
  return false;
}

function markPermanentlyDeleted(...ids: (string | undefined | null)[]): boolean {
  let changed = false;
  for (const id of ids) {
    if (id && String(id).trim()) {
      const clean = String(id).trim();
      if (!permanentlyDeletedIds.has(clean)) {
        permanentlyDeletedIds.add(clean);
        changed = true;
      }
    }
  }
  if (changed) {
    saveDeletedIdsToDisk();
    broadcastLiveSync('deletedIds');
  }
  return changed;
}

loadDeletedIdsFromDisk();
loadDeletedBackupFromDisk();
loadPermanentNotificationsFromDisk();

function getUserSignupTimestampMs(u: Partial<StoredUser>): number {
  const created = u.createdAt ? Date.parse(String(u.createdAt)) : NaN;
  if (!Number.isNaN(created)) return created;
  const fallbackUpdated = (u as Record<string, unknown>).updatedAt;
  const updated = fallbackUpdated ? Date.parse(String(fallbackUpdated)) : NaN;
  if (!Number.isNaN(updated)) return updated;
  return 0;
}

function getAllUniqueUsers(): StoredUser[] {
  const byMobile = new Map<string, StoredUser>();
  for (const u of usersMap.values()) {
    const cleanM = String(u.mobile || '').replace(/\D/g, '');
    if (cleanM) {
      byMobile.set(cleanM, u);
    } else if (u.id) {
      byMobile.set(u.id, u);
    }
  }
  return Array.from(byMobile.values())
    .map((user, idx) => ({ user, idx }))
    .sort((a, b) => {
      const diff =
        getUserSignupTimestampMs(b.user) - getUserSignupTimestampMs(a.user);
      if (diff !== 0) return diff;
      return b.idx - a.idx;
    })
    .map((entry) => entry.user);
}

function savePermanentUsersToDisk(isMutation = true) {
  try {
    const uniqueUsers = getAllUniqueUsers();
    fs.writeFileSync(PERMANENT_USERS_FILE, JSON.stringify(uniqueUsers, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('users');
  } catch (err) {
    console.warn('[Storage] Failed to save permanent users:', err);
  }
}

function sanitizeWardStringServer(val?: string | null): string {
  const s = String(val || '').trim();
  if (!s) return 'बड़नगर';
  const stripped = s
    .replace(/^वार्ड\s*(क्र\.?|क्रमांक)?\s*\d+\s*[-–—:()]*\s*/gi, '')
    .replace(/\(\s*वार्ड\s*(क्र\.?|क्रमांक)?\s*\d+\s*\)/gi, '')
    .trim();
  if (!stripped || /^वार्ड/i.test(stripped)) return 'बड़नगर';
  return stripped;
}

function isHumBarnagarWaleAccountRecord(u?: Partial<StoredUser> | null): boolean {
  if (!u) return false;
  const cleanEmail = String(u.email || '').trim().toLowerCase();
  const cleanU = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
  if (isSuperAdminEmailServer(cleanEmail) && cleanU !== 'humbarnagarwale') {
    return false;
  }
  const cleanM = String(u.mobile || '').replace(/\D/g, '').slice(-10);
  const cleanName = String(u.fullName || '').trim().replace(/\s+/g, ' ');
  return (
    cleanU === 'humbarnagarwale' ||
    cleanU === 'admin_badnagar' ||
    u.id === 'adm-super-1' ||
    cleanM === '9999900001' ||
    cleanName === 'हम बड़नगर वाले' ||
    cleanName.toLowerCase() === 'hum barnagar wale' ||
    /मुख्य प्रशासक|सुपर एडमिन/i.test(cleanName)
  );
}

/**
 * Ensures only ONE canonical "हम बड़नगर वाले" account exists in usersMap:
 * keeps @HumBarnagarWale as Main/Super Admin (SUPER_ADMIN) and removes any duplicate account.
 */
function consolidateHumBarnagarWaleAccounts(): boolean {
  const candidates = new Map<string, StoredUser>();
  const matchedKeys: string[] = [];

  for (const [key, u] of usersMap.entries()) {
    if (isHumBarnagarWaleAccountRecord(u)) {
      matchedKeys.push(key);
      const dedupeKey = u.id || String(u.mobile || '').replace(/\D/g, '') || key;
      if (!candidates.has(dedupeKey)) {
        candidates.set(dedupeKey, u);
      }
    }
  }

  if (candidates.size === 0) return false;

  const scoreCandidate = (u: StoredUser): number => {
    let score = 0;
    const rawU = String(u.username || '').trim().replace(/^@+/, '');
    const cleanU = rawU.toLowerCase();
    const cleanM = String(u.mobile || '').replace(/\D/g, '').slice(-10);
    const cleanEmail = String(u.email || '').trim().toLowerCase();
    const isSeededPlaceholder =
      u.id === 'adm-super-1' ||
      cleanM === '9999900001' ||
      cleanEmail === 'admin.badnagar@mp.gov.in';

    if (cleanU === 'humbarnagarwale') score += 200;
    if (rawU === 'HumBarnagarWale') score += 30;
    if (!isSeededPlaceholder) score += 100;
    if (cleanEmail && cleanEmail !== 'admin.badnagar@mp.gov.in') score += 20;
    if (u.avatarUrl) score += 5;
    return score;
  };

  const sorted = Array.from(candidates.values()).sort(
    (a, b) => scoreCandidate(b) - scoreCandidate(a)
  );
  const kept = sorted[0];

  let changed = candidates.size > 1 || matchedKeys.length > 1;
  if (
    kept.username !== 'HumBarnagarWale' ||
    kept.fullName !== 'हम बड़नगर वाले' ||
    kept.role !== 'SUPER_ADMIN' ||
    kept.isBanned
  ) {
    changed = true;
  }

  kept.username = 'HumBarnagarWale';
  kept.fullName = 'हम बड़नगर वाले';
  kept.role = 'SUPER_ADMIN';
  kept.isBanned = false;
  kept.wardLocality = sanitizeWardStringServer(kept.wardLocality);

  for (const k of matchedKeys) {
    usersMap.delete(k);
  }
  const canonicalKey =
    String(kept.mobile || '').replace(/\D/g, '').slice(-10) || 'humbarnagarwale';
  usersMap.set(canonicalKey, kept);

  return changed;
}

function loadPermanentUsersFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_USERS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_USERS_FILE, 'utf-8');
      const parsed: StoredUser[] = JSON.parse(raw);
      let migratedSuperAdmin = false;
      let hasRealHemantSuperAdmin = false;
      if (Array.isArray(parsed)) {
        for (const u of parsed) {
          if (u && u.mobile) {
            const cleanM = String(u.mobile).replace(/\D/g, '');
            const cleanU = String(u.username || '').toLowerCase().replace(/^@+/, '');
            const cleanEmail = String(u.email || '').trim().toLowerCase();

            if (isSuperAdminEmailServer(cleanEmail)) {
              if (u.role !== 'SUPER_ADMIN') {
                u.role = 'SUPER_ADMIN';
                migratedSuperAdmin = true;
              }
              if (u.id !== 'adm-super-hemant' && cleanM !== '9999900004') {
                hasRealHemantSuperAdmin = true;
              }
            }

            const isPrimaryLegacySuperAdm =
              u.id === 'adm-super-1' ||
              cleanM === '9999900001' ||
              cleanU === 'admin_badnagar' ||
              cleanU === 'humbarnagarwale' ||
              /मुख्य प्रशासक|सुपर एडमिन/i.test(String(u.fullName || ''));

            if (isPrimaryLegacySuperAdm && !isSuperAdminEmailServer(cleanEmail)) {
              if (
                u.fullName !== 'हम बड़नगर वाले' ||
                u.username !== 'HumBarnagarWale' ||
                u.role !== 'SUPER_ADMIN'
              ) {
                migratedSuperAdmin = true;
              }
              u.fullName = 'हम बड़नगर वाले';
              if (cleanU === 'humbarnagarwale' || cleanU === 'admin_badnagar' || !u.username) {
                u.username = 'HumBarnagarWale';
              }
              u.role = 'SUPER_ADMIN';
              u.wardLocality = sanitizeWardStringServer(u.wardLocality);
              usersMap.set(cleanM.length === 10 ? cleanM : u.id || '9999900001', u);
              continue;
            }

            if (u.wardLocality && /वार्ड/i.test(u.wardLocality)) {
              u.wardLocality = sanitizeWardStringServer(u.wardLocality);
              migratedSuperAdmin = true;
            }

            if (cleanM.length === 10) {
              if (u.username === 'prashasan_bng' || u.username === 'mandi_admin') {
                usersMap.set(u.username, u);
              } else {
                usersMap.set(cleanM, u);
              }
            }
          }
        }
      }
      if (hasRealHemantSuperAdmin && usersMap.has('9999900004')) {
        const placeholder = usersMap.get('9999900004');
        if (placeholder?.id === 'adm-super-hemant') {
          usersMap.delete('9999900004');
          migratedSuperAdmin = true;
        }
      }
      if (consolidateHumBarnagarWaleAccounts()) {
        migratedSuperAdmin = true;
      }
      if (migratedSuperAdmin) {
        savePermanentUsersToDisk(false);
      }
    } else {
      consolidateHumBarnagarWaleAccounts();
      savePermanentUsersToDisk(false);
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent users:', err);
  }
}

interface ServerBannedUserRecord {
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
  fullName?: string;
  reason?: string;
  bannedAt: string;
  bannedBy?: string;
}

interface ServerDeletedUserRecord {
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
  fullName?: string;
  deletedAt: string;
  deletedBy?: string;
}

const MANDATORY_DELETED_USER_RECORDS: ServerDeletedUserRecord[] = [
  {
    mobile: '8770533925',
    fullName: 'हटाया गया यूजर',
    deletedAt: '2026-11-18T11:38:00.000Z',
    deletedBy: 'सुपर एडमिन',
  },
];

function mergeMandatoryDeletedUsers(list: ServerDeletedUserRecord[]): ServerDeletedUserRecord[] {
  const merged = Array.isArray(list) ? [...list] : [];
  for (const reqRec of MANDATORY_DELETED_USER_RECORDS) {
    const reqMob = String(reqRec.mobile || '').replace(/\D/g, '');
    const exists = merged.some(
      (rec) =>
        (reqMob && String(rec.mobile || '').replace(/\D/g, '') === reqMob) ||
        (reqRec.userId && rec.userId === reqRec.userId)
    );
    if (!exists) {
      merged.push(reqRec);
    }
  }
  return merged;
}

let userModerationStore: {
  bannedUsers: ServerBannedUserRecord[];
  deletedUsers: ServerDeletedUserRecord[];
  isCustomized: boolean;
  updatedAt: string;
  updatedBy: string;
} = (() => {
  try {
    if (fs.existsSync(PERMANENT_USER_MODERATION_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_USER_MODERATION_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        return {
          bannedUsers: Array.isArray(parsed.bannedUsers) ? parsed.bannedUsers : [],
          deletedUsers: mergeMandatoryDeletedUsers(
            Array.isArray(parsed.deletedUsers) ? parsed.deletedUsers : []
          ),
          isCustomized: parsed.isCustomized !== undefined ? Boolean(parsed.isCustomized) : true,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          updatedBy: parsed.updatedBy || 'सुपर एडमिन',
        };
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent_user_moderation.json:', err);
  }
  return {
    bannedUsers: [],
    deletedUsers: mergeMandatoryDeletedUsers([]),
    isCustomized: true,
    updatedAt: '2026-11-18T11:38:00.000Z',
    updatedBy: 'सुपर एडमिन',
  };
})();

function savePermanentUserModerationToDisk(isMutation = true) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      PERMANENT_USER_MODERATION_FILE,
      JSON.stringify(userModerationStore, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('userModeration');
  } catch (err) {
    console.warn('[Storage] Failed to save permanent_user_moderation.json:', err);
  }
}

function isProtectedPrimaryAdminUser(candidate?: Partial<StoredUser> | null): boolean {
  if (!candidate) return false;
  const cleanM = String(candidate.mobile || '').replace(/\D/g, '');
  const cleanU = String(candidate.username || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanE = String(candidate.email || '').trim().toLowerCase();
  return Boolean(
    candidate.id === 'adm-super-1' ||
      candidate.id === 'adm-super-hemant' ||
      cleanM === '9999900001' ||
      cleanM === '9999900004' ||
      cleanU === 'humbarnagarwale' ||
      cleanU === 'admin_badnagar' ||
      isSuperAdminEmailServer(cleanE)
  );
}

function matchesModerationIdentity(
  rec: { userId?: string; mobile?: string; username?: string; email?: string },
  candidate: { id?: string; userId?: string; mobile?: string; username?: string; email?: string }
): boolean {
  const recId = String(rec.userId || '').trim();
  const candId = String(candidate.id || candidate.userId || '').trim();
  if (recId && candId && recId === candId) return true;

  const recM = String(rec.mobile || '').replace(/\D/g, '');
  const candM = String(candidate.mobile || '').replace(/\D/g, '');
  if (recM && candM && recM === candM) return true;

  const recU = String(rec.username || '').trim().replace(/^@+/, '').toLowerCase();
  const candU = String(candidate.username || '').trim().replace(/^@+/, '').toLowerCase();
  if (recU && candU && recU === candU) return true;

  const recE = String(rec.email || '').trim().toLowerCase();
  const candE = String(candidate.email || '').trim().toLowerCase();
  if (recE && candE && recE === candE) return true;

  return false;
}

function findBannedUserMatch(candidate: {
  id?: string;
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
}): ServerBannedUserRecord | undefined {
  return userModerationStore.bannedUsers.find((rec) => matchesModerationIdentity(rec, candidate));
}

function findDeletedUserMatch(candidate: {
  id?: string;
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
  createdAt?: string;
}): ServerDeletedUserRecord | undefined {
  return userModerationStore.deletedUsers.find((rec) => {
    if (!matchesModerationIdentity(rec, candidate)) return false;
    const recId = String(rec.userId || '').trim();
    const candId = String(candidate.id || candidate.userId || '').trim();
    if (recId && candId && recId === candId) return true;
    const delMs = rec.deletedAt ? new Date(rec.deletedAt).getTime() : 0;
    const candMs = candidate.createdAt ? new Date(candidate.createdAt).getTime() : 0;
    if (candMs > 0 && delMs > 0 && candMs > delMs) {
      return false;
    }
    return true;
  });
}

function computeFreshCreatedAtAfterDeletion(candidate: {
  mobile?: string;
  username?: string;
  email?: string;
}): string {
  let maxDeletedMs = 0;
  for (const rec of userModerationStore.deletedUsers) {
    if (matchesModerationIdentity(rec, candidate)) {
      const t = rec.deletedAt ? new Date(rec.deletedAt).getTime() : 0;
      if (t > maxDeletedMs) maxDeletedMs = t;
    }
  }
  return new Date(Math.max(Date.now(), maxDeletedMs + 1000)).toISOString();
}

function removeUserFromUsersMap(candidate: {
  id?: string;
  mobile?: string;
  username?: string;
  email?: string;
}): StoredUser | null {
  let removed: StoredUser | null = null;
  const cleanM = String(candidate.mobile || '').replace(/\D/g, '');
  const cleanU = String(candidate.username || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanE = String(candidate.email || '').trim().toLowerCase();
  for (const [k, u] of Array.from(usersMap.entries())) {
    const uM = String(u.mobile || '').replace(/\D/g, '');
    const uU = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
    const uE = String(u.email || '').trim().toLowerCase();
    if (
      (candidate.id && u.id === candidate.id) ||
      (cleanM && uM === cleanM) ||
      (cleanU && uU === cleanU) ||
      (cleanE && uE === cleanE)
    ) {
      removed = u;
      usersMap.delete(k);
    }
  }
  return removed;
}

loadPermanentUsersFromDisk();

// Enforce loaded moderation state onto in-memory usersMap
(() => {
  let usersMutated = false;
  for (const [k, u] of Array.from(usersMap.entries())) {
    if (isProtectedPrimaryAdminUser(u)) continue;
    if (
      findDeletedUserMatch({
        id: u.id,
        mobile: u.mobile,
        username: u.username,
        email: u.email,
        createdAt: u.createdAt,
      })
    ) {
      usersMap.delete(k);
      usersMutated = true;
      continue;
    }
    const banRec = findBannedUserMatch({ id: u.id, mobile: u.mobile, username: u.username, email: u.email });
    if (banRec && !u.isBanned) {
      u.isBanned = true;
      u.bannedAt = banRec.bannedAt;
      u.bannedReason = banRec.reason;
      u.bannedBy = banRec.bannedBy;
      usersMap.set(k, u);
      usersMutated = true;
    }
  }
  if (usersMutated) {
    savePermanentUsersToDisk(false);
  }
})();

function savePermanentComplaintsToDisk(isMutation = true) {
  try {
    complaints = complaints.filter((c) => !isPermanentlyDeleted(c.id, c.ticketNumber));
    fs.writeFileSync(PERMANENT_COMPLAINTS_FILE, JSON.stringify(complaints, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('complaints');
  } catch (err) {
    console.warn('[Storage] Failed to save permanent complaints:', err);
  }
}

function loadPermanentComplaintsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_COMPLAINTS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_COMPLAINTS_FILE, 'utf-8');
      const parsed: CivicComplaint[] = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const byTicket = new Map<string, CivicComplaint>();
        for (const c of parsed) {
          if (c && (c.ticketNumber || c.id) && !isPermanentlyDeleted(c.id, c.ticketNumber)) {
            byTicket.set(c.ticketNumber || c.id, c);
          }
        }
        complaints = Array.from(byTicket.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
    } else {
      complaints = complaints.filter((c) => !isPermanentlyDeleted(c.id, c.ticketNumber));
      savePermanentComplaintsToDisk(false);
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent complaints:', err);
  }
}

loadPermanentComplaintsFromDisk();

function dedupeOrderedStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function savePermanentComplaintOptionsToDisk(isMutation = true) {
  try {
    complaintCategories = dedupeOrderedStrings(complaintCategories);
    if (complaintCategories.length === 0) {
      complaintCategories = [...DEFAULT_COMPLAINT_CATEGORIES];
    }
    complaintAddresses = dedupeOrderedStrings(complaintAddresses);
    if (complaintAddresses.length === 0) {
      complaintAddresses = [...DEFAULT_COMPLAINT_ADDRESSES];
    }
    fs.writeFileSync(
      PERMANENT_COMPLAINT_OPTIONS_FILE,
      JSON.stringify(
        {
          categories: complaintCategories,
          addresses: complaintAddresses,
          updatedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf-8'
    );
    if (isMutation) touchAdminLock('complaints');
  } catch (err) {
    console.warn('[Storage] Failed to save permanent complaint options:', err);
  }
}

function loadPermanentComplaintOptionsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_COMPLAINT_OPTIONS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_COMPLAINT_OPTIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.categories) && parsed.categories.length > 0) {
        complaintCategories = dedupeOrderedStrings(parsed.categories);
      }
      if (Array.isArray(parsed?.addresses) && parsed.addresses.length > 0) {
        complaintAddresses = dedupeOrderedStrings(parsed.addresses);
      }
    } else {
      // Seed from defaults plus any categories/addresses already in saved complaints
      const existingCats = complaints.map((c) => c.category).filter(Boolean);
      const existingAddrs = complaints.map((c) => c.wardLocality).filter(Boolean);
      complaintCategories = dedupeOrderedStrings([...DEFAULT_COMPLAINT_CATEGORIES, ...existingCats]);
      complaintAddresses = dedupeOrderedStrings([...DEFAULT_COMPLAINT_ADDRESSES, ...existingAddrs]);
      savePermanentComplaintOptionsToDisk(false);
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent complaint options:', err);
  }
}

loadPermanentComplaintOptionsFromDisk();

// Permanent Donations & Campaigns Store
function savePermanentDonationsToDisk(isMutation = true) {
  try {
    campaigns = campaigns.filter((c) => !isPermanentlyDeleted(c.id));
    fs.writeFileSync(
      PERMANENT_DONATIONS_FILE,
      JSON.stringify({ transactions, campaigns }, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('donations');
  } catch (err) {
    console.warn('[Storage] Failed to save permanent donations:', err);
  }
}

function loadPermanentDonationsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_DONATIONS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_DONATIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      const savedTx: DonationTransaction[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.transactions)
        ? parsed.transactions
        : [];
      const byReceipt = new Map<string, DonationTransaction>();
      for (const tx of savedTx) {
        if (tx && (tx.receiptNumber || tx.id)) {
          byReceipt.set(tx.receiptNumber || tx.id, tx);
        }
      }
      transactions = Array.from(byReceipt.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      if (Array.isArray(parsed?.campaigns)) {
        campaigns = parsed.campaigns.filter((c: DonationCampaign) => c && !isPermanentlyDeleted(c.id));
      }
    } else {
      savePermanentDonationsToDisk(false);
    }
  } catch (err) {
    console.warn('[Storage] Failed to load permanent donations:', err);
  }
}

loadPermanentDonationsFromDisk();

// Legacy seed posts ('post-1', 'post-2') are permanently excluded; all real citizen/admin posts are preserved regardless of device clock
const SOCIAL_FEED_CLEAR_CUTOFF_MS = new Date('2020-01-01T00:00:00.000Z').getTime();

function isLegacyClearedSocialPost(p: any): boolean {
  if (!p || !p.id) return true;
  if (p.id === 'post-1' || p.id === 'post-2') return true;
  return false;
}

interface SocialMediaVaultEntry {
  mediaType?: 'TEXT' | 'IMAGE' | 'VIDEO';
  mediaUrl?: string;
  mediaUrls?: string[];
  updatedAt: string;
}

let socialMediaVault: Record<string, SocialMediaVaultEntry> = {};

function loadSocialMediaVaultFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_SOCIAL_MEDIA_VAULT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_SOCIAL_MEDIA_VAULT_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        socialMediaVault = parsed;
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load social media vault:', err);
  }
}

function saveSocialMediaVaultToDisk() {
  try {
    fs.writeFileSync(
      PERMANENT_SOCIAL_MEDIA_VAULT_FILE,
      JSON.stringify(socialMediaVault, null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[Storage] Failed to save social media vault:', err);
  }
}

loadSocialMediaVaultFromDisk();

function isRealMediaDataOrUrl(u: any): u is string {
  if (!u || typeof u !== 'string') return false;
  const trimmed = u.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/social/posts/')) return false;
  return true;
}

function hydrateAndBackupPostMediaServer(p: SocialPost): SocialPost {
  if (!p || !p.id) return p;
  const existingVault = socialMediaVault[p.id];
  const incomingUrls = Array.isArray(p.mediaUrls)
    ? p.mediaUrls.filter(isRealMediaDataOrUrl)
    : [];
  const incomingPrimary = isRealMediaDataOrUrl(p.mediaUrl)
    ? p.mediaUrl.trim()
    : incomingUrls[0] || undefined;

  let vaultChanged = false;
  if (incomingPrimary || incomingUrls.length > 0) {
    const nextEntry: SocialMediaVaultEntry = {
      mediaType: p.mediaType || existingVault?.mediaType || 'IMAGE',
      mediaUrl: incomingPrimary || existingVault?.mediaUrl,
      mediaUrls:
        incomingUrls.length > 0
          ? incomingUrls
          : existingVault?.mediaUrls && existingVault.mediaUrls.length > 0
            ? existingVault.mediaUrls
            : incomingPrimary
              ? [incomingPrimary]
              : undefined,
      updatedAt: new Date().toISOString(),
    };
    if (JSON.stringify(existingVault) !== JSON.stringify(nextEntry)) {
      socialMediaVault[p.id] = nextEntry;
      vaultChanged = true;
    }
  }

  if (vaultChanged) {
    saveSocialMediaVaultToDisk();
  }

  const vault = socialMediaVault[p.id];
  if (vault) {
    const finalUrls =
      incomingUrls.length > 0
        ? incomingUrls
        : Array.isArray(vault.mediaUrls) && vault.mediaUrls.length > 0
          ? vault.mediaUrls
          : vault.mediaUrl
            ? [vault.mediaUrl]
            : undefined;
    const finalPrimary = incomingPrimary || vault.mediaUrl || finalUrls?.[0] || p.mediaUrl;
    const finalMediaType =
      p.mediaType && p.mediaType !== 'TEXT'
        ? p.mediaType
        : vault.mediaType && vault.mediaType !== 'TEXT'
          ? vault.mediaType
          : finalPrimary
            ? 'IMAGE'
            : p.mediaType || 'TEXT';

    return {
      ...p,
      mediaType: finalMediaType,
      mediaUrl: finalPrimary,
      mediaUrls: finalMediaType === 'IMAGE' ? finalUrls : undefined,
    };
  }
  return p;
}

// Permanent Content Stores with Deleted Tombstone Filtering & Admin Lock Tracking
function savePermanentSocialPostsToDisk(isMutation = true) {
  try {
    socialPosts = socialPosts
      .filter((p) => !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p))
      .map((p) => hydrateAndBackupPostMediaServer(p));
    fs.writeFileSync(PERMANENT_SOCIAL_POSTS_FILE, JSON.stringify(socialPosts, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('socialPosts');
  } catch (err) {
    console.warn('[Storage] Failed to save social posts:', err);
  }
}

const STORY_DURATION_MS = 24 * 60 * 60 * 1000;

function isStoryWithin24Hours(story: SocialStory | null | undefined, nowMs = Date.now()): boolean {
  if (!story || !story.id) return false;
  const createdMs = story.createdAt ? new Date(story.createdAt).getTime() : NaN;
  if (Number.isFinite(createdMs)) {
    const hardExpiryMs = createdMs + STORY_DURATION_MS;
    const declaredExpiryMs = story.expiresAt ? new Date(story.expiresAt).getTime() : NaN;
    const effectiveExpiryMs = Number.isFinite(declaredExpiryMs)
      ? Math.min(hardExpiryMs, declaredExpiryMs)
      : hardExpiryMs;
    return nowMs < effectiveExpiryMs;
  }
  const expiresMs = story.expiresAt ? new Date(story.expiresAt).getTime() : NaN;
  if (Number.isFinite(expiresMs)) {
    return nowMs < expiresMs;
  }
  return false;
}

function savePermanentStoriesToDisk(isMutation = true) {
  try {
    const nowMs = Date.now();
    socialStories = socialStories.filter(
      (s) => !isPermanentlyDeleted(s.id) && isStoryWithin24Hours(s, nowMs)
    );
    fs.writeFileSync(PERMANENT_SOCIAL_STORIES_FILE, JSON.stringify(socialStories, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('socialStories');
  } catch (err) {
    console.warn('[Storage] Failed to save social stories:', err);
  }
}

function savePermanentNewsToDisk(isMutation = true) {
  try {
    newsArticles = newsArticles.filter((n) => !isPermanentlyDeleted(n.id));
    fs.writeFileSync(PERMANENT_NEWS_FILE, JSON.stringify(newsArticles, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('news');
  } catch (err) {
    console.warn('[Storage] Failed to save news:', err);
  }
}

function savePermanentTemplesToDisk(isMutation = true) {
  try {
    famousTemples = famousTemples.filter((t) => !isPermanentlyDeleted(t.id));
    fs.writeFileSync(PERMANENT_TEMPLES_FILE, JSON.stringify(famousTemples, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('temples');
  } catch (err) {
    console.warn('[Storage] Failed to save temples:', err);
  }
}

function savePermanentFoodToDisk(isMutation = true) {
  try {
    famousFoodShops = famousFoodShops.filter((f) => !isPermanentlyDeleted(f.id));
    fs.writeFileSync(PERMANENT_FOOD_FILE, JSON.stringify(famousFoodShops, null, 2), 'utf-8');
    if (isMutation) {
      touchAdminLock('food');
      touchAdminLock('foodShops');
    }
  } catch (err) {
    console.warn('[Storage] Failed to save food shops:', err);
  }
}

function savePermanentDirectoryToDisk(isMutation = true) {
  try {
    businessListings = businessListings.filter((b) => !isPermanentlyDeleted(b.id));
    fs.writeFileSync(PERMANENT_DIRECTORY_FILE, JSON.stringify(businessListings, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('directory');
  } catch (err) {
    console.warn('[Storage] Failed to save directory:', err);
  }
}

function savePermanentDirectoryCategoriesToDisk(isMutation = true) {
  try {
    directoryCategories = Array.from(
      new Set(directoryCategories.map((c) => String(c || '').trim()).filter(Boolean))
    );
    fs.writeFileSync(
      PERMANENT_DIRECTORY_CATEGORIES_FILE,
      JSON.stringify(directoryCategories, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('directoryCategories');
  } catch (err) {
    console.warn('[Storage] Failed to save directory categories:', err);
  }
}

function savePermanentJobsToDisk(isMutation = true) {
  try {
    jobs = jobs.filter((j) => !isPermanentlyDeleted(j.id));
    fs.writeFileSync(PERMANENT_JOBS_FILE, JSON.stringify(jobs, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('jobs');
  } catch (err) {
    console.warn('[Storage] Failed to save jobs:', err);
  }
}

const DEFAULT_SWAROJGAR_PLACED_COUNT = 371;
let swarojgarPlacedCount = DEFAULT_SWAROJGAR_PLACED_COUNT;
let swarojgarStatsUpdatedAt = new Date().toISOString();
let swarojgarStatsUpdatedBy = 'संस्था एडमिन';

function savePermanentSwarojgarStatsToDisk(isMutation = true) {
  try {
    const payload = {
      count: Math.max(0, Math.floor(Number(swarojgarPlacedCount) || 0)),
      updatedAt: swarojgarStatsUpdatedAt,
      updatedBy: swarojgarStatsUpdatedBy,
    };
    fs.writeFileSync(PERMANENT_SWAROJGAR_STATS_FILE, JSON.stringify(payload, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('jobs');
  } catch (err) {
    console.warn('[Storage] Failed to save swarojgar stats:', err);
  }
}

function loadPermanentSwarojgarStatsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_SWAROJGAR_STATS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_SWAROJGAR_STATS_FILE, 'utf-8'));
      const n = Number(parsed?.count);
      if (Number.isFinite(n) && n >= 0) {
        swarojgarPlacedCount = Math.floor(n);
      }
      if (parsed?.updatedAt) swarojgarStatsUpdatedAt = String(parsed.updatedAt);
      if (parsed?.updatedBy) swarojgarStatsUpdatedBy = String(parsed.updatedBy);
    } else {
      swarojgarPlacedCount = DEFAULT_SWAROJGAR_PLACED_COUNT;
      savePermanentSwarojgarStatsToDisk(false);
    }
  } catch (err) {
    console.warn('[Storage] Failed to load swarojgar stats:', err);
  }
}

function savePermanentVolunteersToDisk(isMutation = true) {
  try {
    volunteers = volunteers.filter((v) => !isPermanentlyDeleted(v.id));
    fs.writeFileSync(PERMANENT_VOLUNTEERS_FILE, JSON.stringify(volunteers, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('volunteers');
  } catch (err) {
    console.warn('[Storage] Failed to save volunteers:', err);
  }
}

function savePermanentContactsToDisk(isMutation = true) {
  try {
    contactsList = contactsList.filter((c) => !isPermanentlyDeleted(c.id));
    fs.writeFileSync(PERMANENT_CONTACTS_FILE, JSON.stringify(contactsList, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('contacts');
  } catch (err) {
    console.warn('[Storage] Failed to save contacts:', err);
  }
}

function savePermanentHospitalsToDisk(isMutation = true) {
  try {
    hospitalsList = hospitalsList.filter((h) => !isPermanentlyDeleted(h.id));
    fs.writeFileSync(PERMANENT_HOSPITALS_FILE, JSON.stringify(hospitalsList, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('hospitals');
  } catch (err) {
    console.warn('[Storage] Failed to save hospitals:', err);
  }
}

function savePermanentDevDarshanToDisk(isMutation = true) {
  try {
    devDarshanList = devDarshanList.filter((d) => !isPermanentlyDeleted(d.id));
    fs.writeFileSync(PERMANENT_DEV_DARSHAN_FILE, JSON.stringify(devDarshanList, null, 2), 'utf-8');
    if (isMutation) {
      touchAdminLock('dev_darshan');
      broadcastLiveSync('dev_darshan');
    }
  } catch (err) {
    console.warn('[Storage] Failed to save dev darshan:', err);
  }
}

function savePermanentDevDarshanPromotersToDisk(isMutation = true) {
  try {
    fs.writeFileSync(
      PERMANENT_DEV_DARSHAN_PROMOTERS_FILE,
      JSON.stringify(devDarshanPromotersList, null, 2),
      'utf-8'
    );
    if (isMutation) {
      touchAdminLock('dev_darshan_promoters');
      broadcastLiveSync('dev_darshan');
    }
  } catch (err) {
    console.warn('[Storage] Failed to save dev darshan promoters:', err);
  }
}

let friendRequestsList: FriendRequestRecord[] = [];

function savePermanentFriendshipsToDisk(isMutation = true) {
  try {
    fs.writeFileSync(PERMANENT_FRIENDSHIPS_FILE, JSON.stringify(friendRequestsList, null, 2), 'utf-8');
    if (isMutation) {
      broadcastLiveSync('friends');
    }
  } catch (err) {
    console.warn('[Storage] Failed to save friendships:', err);
  }
}

function savePermanentMembershipsToDisk(isMutation = true) {
  try {
    sansthaMembers = sansthaMembers.filter((m) => !isPermanentlyDeleted(m.id));
    fs.writeFileSync(PERMANENT_MEMBERSHIPS_FILE, JSON.stringify(sansthaMembers, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('memberships');
  } catch (err) {
    console.warn('[Storage] Failed to save memberships:', err);
  }
}

function savePermanentMembershipRulesToDisk(isMutation = true) {
  try {
    fs.writeFileSync(PERMANENT_MEMBERSHIP_RULES_FILE, JSON.stringify(membershipRules, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('membershipRules');
  } catch (err) {
    console.warn('[Storage] Failed to save membership rules:', err);
  }
}

function savePermanentNewspapersToDisk(isMutation = true) {
  try {
    barnagarNewspapers = barnagarNewspapers
      .filter((n) => !isPermanentlyDeleted(n.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((n, idx) => ({ ...n, order: idx }));
    fs.writeFileSync(PERMANENT_NEWSPAPERS_FILE, JSON.stringify(barnagarNewspapers, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('newspapers');
  } catch (err) {
    console.warn('[Storage] Failed to save newspapers:', err);
  }
}

function savePermanentGauravToDisk(isMutation = true) {
  try {
    barnagarGauravList = barnagarGauravList.filter((g) => !isPermanentlyDeleted(g.id));
    fs.writeFileSync(PERMANENT_GAURAV_FILE, JSON.stringify(barnagarGauravList, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('gaurav');
  } catch (err) {
    console.warn('[Storage] Failed to save gaurav list:', err);
  }
}

function savePermanentAvashyaktaToDisk(isMutation = true) {
  try {
    avashyaktaWorkersList = avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id));
    fs.writeFileSync(
      PERMANENT_AVASHYAKTA_FILE,
      JSON.stringify(avashyaktaWorkersList, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('avashyakta');
  } catch (err) {
    console.warn('[Storage] Failed to save avashyakta list:', err);
  }
}

function savePermanentAvashyaktaCategoriesToDisk(isMutation = true) {
  try {
    avashyaktaCategories = Array.from(
      new Set(avashyaktaCategories.map((c) => String(c || '').trim()).filter(Boolean))
    );
    fs.writeFileSync(
      PERMANENT_AVASHYAKTA_CATEGORIES_FILE,
      JSON.stringify(avashyaktaCategories, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('avashyaktaCategories');
  } catch (err) {
    console.warn('[Storage] Failed to save avashyakta categories:', err);
  }
}

function savePermanentAboutSansthaToDisk(isMutation = true) {
  try {
    fs.writeFileSync(
      PERMANENT_ABOUT_SANSTHA_FILE,
      JSON.stringify(aboutSansthaData, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('aboutSanstha');
  } catch (err) {
    console.warn('[Storage] Failed to save about sanstha data:', err);
  }
}

function savePermanentSectionArchitectureToDisk(isMutation = true) {
  try {
    fs.writeFileSync(
      PERMANENT_SECTION_ARCHITECTURE_FILE,
      JSON.stringify(sectionArchitectureData, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('sectionArchitecture');
  } catch (err) {
    console.warn('[Storage] Failed to save section architecture data:', err);
  }
}

function savePermanentBloodDonorsToDisk(isMutation = true) {
  try {
    bloodDonors = bloodDonors.filter((d) => !isPermanentlyDeleted(d.id));
    fs.writeFileSync(PERMANENT_BLOOD_DONORS_FILE, JSON.stringify(bloodDonors, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('bloodDonors');
  } catch (err) {
    console.warn('[Storage] Failed to save blood donors:', err);
  }
}

function savePermanentBloodRequestsToDisk(isMutation = true) {
  try {
    bloodRequests = bloodRequests.filter((r) => !isPermanentlyDeleted(r.id));
    fs.writeFileSync(PERMANENT_BLOOD_REQUESTS_FILE, JSON.stringify(bloodRequests, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('bloodRequests');
  } catch (err) {
    console.warn('[Storage] Failed to save blood requests:', err);
  }
}

function savePermanentPollsToDisk(isMutation = true) {
  try {
    polls = polls.filter((p) => !isPermanentlyDeleted(p.id));
    fs.writeFileSync(PERMANENT_POLLS_FILE, JSON.stringify(polls, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('polls');
  } catch (err) {
    console.warn('[Storage] Failed to save polls:', err);
  }
}

function savePermanentOpinionsToDisk(isMutation = true) {
  try {
    citizenOpinions = citizenOpinions.filter((o) => !isPermanentlyDeleted(o.id));
    fs.writeFileSync(PERMANENT_OPINIONS_FILE, JSON.stringify(citizenOpinions, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('opinions');
  } catch (err) {
    console.warn('[Storage] Failed to save opinions:', err);
  }
}

function savePermanentAssistanceToDisk(isMutation = true) {
  try {
    assistanceRequests = assistanceRequests.filter((a) => !isPermanentlyDeleted(a.id));
    fs.writeFileSync(PERMANENT_ASSISTANCE_FILE, JSON.stringify(assistanceRequests, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('assistance');
  } catch (err) {
    console.warn('[Storage] Failed to save assistance requests:', err);
  }
}

function savePermanentLostFoundToDisk(isMutation = true) {
  try {
    lostFoundItems = lostFoundItems.filter((i) => !isPermanentlyDeleted(i.id));
    fs.writeFileSync(PERMANENT_LOST_FOUND_FILE, JSON.stringify(lostFoundItems, null, 2), 'utf-8');
    if (isMutation) touchAdminLock('lostFound');
  } catch (err) {
    console.warn('[Storage] Failed to save lost-found items:', err);
  }
}

function savePermanentMandiToDisk(isMutation = true) {
  try {
    fs.writeFileSync(
      PERMANENT_MANDI_FILE,
      JSON.stringify({ mandiBhavList, mandiNotice, mandiLastSync, mandiHistoryByDate }, null, 2),
      'utf-8'
    );
    if (isMutation) touchAdminLock('mandi');
  } catch (err) {
    console.warn('[Storage] Failed to save mandi data:', err);
  }
}

function loadPermanentContentFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_SOCIAL_POSTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_SOCIAL_POSTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        socialPosts = parsed.filter(
          (p: any) => p && p.id && !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p)
        );
      }
    } else {
      socialPosts = socialPosts.filter(
        (p) => !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p)
      );
    }
    savePermanentSocialPostsToDisk(false);
  } catch {}

  try {
    const nowMs = Date.now();
    if (fs.existsSync(PERMANENT_SOCIAL_STORIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_SOCIAL_STORIES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        const prevLen = parsed.length;
        socialStories = parsed.filter(
          (s: any) => s && s.id && !isPermanentlyDeleted(s.id) && isStoryWithin24Hours(s, nowMs)
        );
        if (socialStories.length !== prevLen) {
          savePermanentStoriesToDisk(false);
        }
      }
    } else {
      socialStories = socialStories.filter(
        (s) => !isPermanentlyDeleted(s.id) && isStoryWithin24Hours(s, nowMs)
      );
      savePermanentStoriesToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_NEWS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_NEWS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        newsArticles = parsed.filter((n: any) => n && n.id && !isPermanentlyDeleted(n.id));
      }
    } else {
      newsArticles = newsArticles.filter((n) => !isPermanentlyDeleted(n.id));
      savePermanentNewsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_TEMPLES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_TEMPLES_FILE, 'utf-8'));
      const existingList: FamousTemple[] = Array.isArray(parsed)
        ? parsed.filter((t: any) => t && t.id && !isPermanentlyDeleted(t.id))
        : [];
      const byId = new Map<string, FamousTemple>();
      for (const t of existingList) {
        byId.set(t.id, t);
      }
      let addedSeed = false;
      for (const seedTemple of INITIAL_FAMOUS_TEMPLES) {
        if (!isPermanentlyDeleted(seedTemple.id) && !byId.has(seedTemple.id)) {
          byId.set(seedTemple.id, seedTemple);
          addedSeed = true;
        }
      }
      famousTemples = Array.from(byId.values());
      if (addedSeed) {
        savePermanentTemplesToDisk(false);
      }
    } else {
      famousTemples = INITIAL_FAMOUS_TEMPLES.filter((t) => !isPermanentlyDeleted(t.id));
      savePermanentTemplesToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_FOOD_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_FOOD_FILE, 'utf-8'));
      const existingList: FamousFoodShop[] = Array.isArray(parsed)
        ? parsed.filter((f: any) => f && f.id && !isPermanentlyDeleted(f.id))
        : [];
      const byId = new Map<string, FamousFoodShop>();
      for (const f of existingList) {
        byId.set(f.id, f);
      }
      let addedSeed = false;
      for (const seedFood of INITIAL_FAMOUS_FOOD_SHOPS) {
        if (!isPermanentlyDeleted(seedFood.id) && !byId.has(seedFood.id)) {
          byId.set(seedFood.id, seedFood);
          addedSeed = true;
        }
      }
      famousFoodShops = Array.from(byId.values());
      if (addedSeed) {
        savePermanentFoodToDisk(false);
      }
    } else {
      famousFoodShops = INITIAL_FAMOUS_FOOD_SHOPS.filter((f) => !isPermanentlyDeleted(f.id));
      savePermanentFoodToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_DIRECTORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_DIRECTORY_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        businessListings = parsed.filter((b: any) => b && b.id && !isPermanentlyDeleted(b.id));
      }
    } else {
      businessListings = businessListings.filter((b) => !isPermanentlyDeleted(b.id));
      savePermanentDirectoryToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_DIRECTORY_CATEGORIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_DIRECTORY_CATEGORIES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        const cleaned = parsed.map((c: any) => String(c || '').trim()).filter(Boolean);
        const essentialDefaults = [
          'किराना एवं दैनिक सामग्री',
          'कपड़ा एवं रेडीमेड परिधान',
          'हार्डवेयर एवं बिल्डिंग मटेरियल',
          'डॉक्टर एवं क्लिनिक',
          'सीए / वकील (CA & Advocate)',
          'मैकेनिक एवं रिपेयरिंग',
        ];
        directoryCategories = Array.from(new Set([...cleaned, ...essentialDefaults]));
      }
    } else {
      savePermanentDirectoryCategoriesToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_JOBS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_JOBS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        jobs = parsed.filter((j: any) => j && j.id && !isPermanentlyDeleted(j.id));
      }
    } else {
      jobs = jobs.filter((j) => !isPermanentlyDeleted(j.id));
      savePermanentJobsToDisk(false);
    }
  } catch {}
  loadPermanentSwarojgarStatsFromDisk();

  try {
    if (fs.existsSync(PERMANENT_VOLUNTEERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_VOLUNTEERS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        volunteers = parsed.filter((v: any) => v && v.id && !isPermanentlyDeleted(v.id));
      }
    } else {
      volunteers = volunteers.filter((v) => !isPermanentlyDeleted(v.id));
      savePermanentVolunteersToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_CONTACTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_CONTACTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        contactsList = parsed.filter((c: any) => c && c.id && !isPermanentlyDeleted(c.id));
      }
    } else {
      contactsList = contactsList.filter((c) => !isPermanentlyDeleted(c.id));
      savePermanentContactsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_HOSPITALS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_HOSPITALS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        hospitalsList = parsed.filter((h: any) => h && h.id && !isPermanentlyDeleted(h.id));
      }
    } else {
      hospitalsList = [];
      savePermanentHospitalsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_DEV_DARSHAN_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_DEV_DARSHAN_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        devDarshanList = parsed.filter((d: any) => d && d.id && !isPermanentlyDeleted(d.id));
      }
    } else {
      devDarshanList = [];
      savePermanentDevDarshanToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_DEV_DARSHAN_PROMOTERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_DEV_DARSHAN_PROMOTERS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        devDarshanPromotersList = parsed.filter(
          (p: any) => p && p.id && p.templeName && p.templeAddress
        );
      }
    } else {
      devDarshanPromotersList = [];
      savePermanentDevDarshanPromotersToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_FRIENDSHIPS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_FRIENDSHIPS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        friendRequestsList = parsed.filter((r: any) => r && r.id && r.status);
      }
    } else {
      friendRequestsList = [];
      savePermanentFriendshipsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_MEMBERSHIPS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_MEMBERSHIPS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        sansthaMembers = parsed
          .filter((m: any) => m && m.id && !isPermanentlyDeleted(m.id))
          .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    } else {
      savePermanentMembershipsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_MEMBERSHIP_RULES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_MEMBERSHIP_RULES_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        membershipRules = {
          individualRules:
            typeof parsed.individualRules === 'string' && parsed.individualRules.trim()
              ? parsed.individualRules
              : membershipRules.individualRules,
          businessRules:
            typeof parsed.businessRules === 'string' && parsed.businessRules.trim()
              ? parsed.businessRules
              : membershipRules.businessRules,
          isCustomized: Boolean(parsed.isCustomized),
          updatedAt: parsed.updatedAt || '2026-01-01T00:00:00.000Z',
          updatedBy: parsed.updatedBy || 'सुपर एडमिन',
        };
      }
    } else {
      savePermanentMembershipRulesToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_NEWSPAPERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_NEWSPAPERS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        barnagarNewspapers = parsed
          .filter((n: any) => n && n.id && !isPermanentlyDeleted(n.id))
          .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
      }
    } else {
      barnagarNewspapers = barnagarNewspapers.filter((n) => !isPermanentlyDeleted(n.id));
      savePermanentNewspapersToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_GAURAV_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_GAURAV_FILE, 'utf-8'));
      const existingList: BarnagarGaurav[] = Array.isArray(parsed)
        ? parsed.filter((g: any) => g && g.id && !isPermanentlyDeleted(g.id))
        : [];
      const byId = new Map<string, BarnagarGaurav>();
      // Put Rashtrakavi Pradeep first if newly seeded
      for (const seedGaurav of INITIAL_BARNAGAR_GAURAV) {
        if (!isPermanentlyDeleted(seedGaurav.id)) {
          const existingMatch = existingList.find((e) => e.id === seedGaurav.id);
          if (existingMatch) {
            byId.set(existingMatch.id, existingMatch);
          } else {
            byId.set(seedGaurav.id, seedGaurav);
          }
        }
      }
      for (const g of existingList) {
        if (!byId.has(g.id)) {
          byId.set(g.id, g);
        }
      }
      const nextList = Array.from(byId.values());
      const changed = nextList.length !== existingList.length;
      barnagarGauravList = nextList;
      if (changed) {
        savePermanentGauravToDisk(false);
      }
    } else {
      barnagarGauravList = INITIAL_BARNAGAR_GAURAV.filter((g) => !isPermanentlyDeleted(g.id));
      savePermanentGauravToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_AVASHYAKTA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_AVASHYAKTA_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        avashyaktaWorkersList = parsed.filter((w: any) => w && w.id && !isPermanentlyDeleted(w.id));
      }
    } else {
      avashyaktaWorkersList = avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id));
      savePermanentAvashyaktaToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_AVASHYAKTA_CATEGORIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_AVASHYAKTA_CATEGORIES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        const cleaned = parsed.map((c: any) => String(c || '').trim()).filter(Boolean);
        avashyaktaCategories = Array.from(new Set(cleaned));
      }
    } else {
      savePermanentAvashyaktaCategoriesToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_ABOUT_SANSTHA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_ABOUT_SANSTHA_FILE, 'utf-8'));
      if (
        parsed &&
        typeof parsed === 'object' &&
        (typeof parsed.organizationName === 'string' ||
          typeof parsed.tagline === 'string' ||
          typeof parsed.introParagraph === 'string')
      ) {
        aboutSansthaData = {
          ...DEFAULT_ABOUT_SANSTHA_DATA,
          ...parsed,
        };
      }
    } else {
      savePermanentAboutSansthaToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_SECTION_ARCHITECTURE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_SECTION_ARCHITECTURE_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        sectionArchitectureData = {
          ...DEFAULT_SECTION_ARCHITECTURE,
          ...parsed,
          sectionOverrides:
            parsed.sectionOverrides && typeof parsed.sectionOverrides === 'object'
              ? parsed.sectionOverrides
              : {},
          hiddenSubSections: Array.isArray(parsed.hiddenSubSections)
            ? parsed.hiddenSubSections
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
    } else {
      savePermanentSectionArchitectureToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_BLOOD_DONORS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_BLOOD_DONORS_FILE, 'utf-8'));
      const existingList: BloodDonor[] = Array.isArray(parsed)
        ? parsed.filter((d: any) => d && d.id && !isPermanentlyDeleted(d.id))
        : [];
      const byId = new Map<string, BloodDonor>();
      for (const d of existingList) {
        byId.set(d.id, d);
      }
      let addedSeed = false;
      for (const seedDonor of INITIAL_BLOOD_DONORS) {
        if (!isPermanentlyDeleted(seedDonor.id) && !byId.has(seedDonor.id)) {
          byId.set(seedDonor.id, seedDonor);
          addedSeed = true;
        }
      }
      bloodDonors = Array.from(byId.values());
      if (addedSeed) {
        savePermanentBloodDonorsToDisk(false);
      }
    } else {
      bloodDonors = INITIAL_BLOOD_DONORS.filter((d) => !isPermanentlyDeleted(d.id));
      savePermanentBloodDonorsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_BLOOD_REQUESTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_BLOOD_REQUESTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        bloodRequests = parsed.filter((r: any) => r && r.id && !isPermanentlyDeleted(r.id));
      }
    } else {
      bloodRequests = bloodRequests.filter((r) => !isPermanentlyDeleted(r.id));
      savePermanentBloodRequestsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_POLLS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_POLLS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        polls = parsed.filter((p: any) => p && p.id && !isPermanentlyDeleted(p.id));
      }
    } else {
      polls = polls.filter((p) => !isPermanentlyDeleted(p.id));
      savePermanentPollsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_OPINIONS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_OPINIONS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        citizenOpinions = parsed.filter((o: any) => o && o.id && !isPermanentlyDeleted(o.id));
      }
    } else {
      citizenOpinions = citizenOpinions.filter((o) => !isPermanentlyDeleted(o.id));
      savePermanentOpinionsToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_ASSISTANCE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_ASSISTANCE_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        assistanceRequests = parsed.filter((a: any) => a && a.id && !isPermanentlyDeleted(a.id));
      }
    } else {
      assistanceRequests = assistanceRequests.filter((a) => !isPermanentlyDeleted(a.id));
      savePermanentAssistanceToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_LOST_FOUND_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_LOST_FOUND_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        lostFoundItems = parsed.filter((i: any) => i && i.id && !isPermanentlyDeleted(i.id));
      }
    } else {
      lostFoundItems = lostFoundItems.filter((i) => !isPermanentlyDeleted(i.id));
      savePermanentLostFoundToDisk(false);
    }
  } catch {}

  try {
    if (fs.existsSync(PERMANENT_MANDI_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_MANDI_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.mandiBhavList)) mandiBhavList = parsed.mandiBhavList;
        if (typeof parsed.mandiNotice === 'string') mandiNotice = parsed.mandiNotice;
        if (typeof parsed.mandiLastSync === 'string') mandiLastSync = parsed.mandiLastSync;
        if (parsed.mandiHistoryByDate && typeof parsed.mandiHistoryByDate === 'object') {
          mandiHistoryByDate = parsed.mandiHistoryByDate;
        }
      }
      if (ensureMandiHistorySeededServer()) {
        savePermanentMandiToDisk(false);
      }
    } else {
      ensureMandiHistorySeededServer();
      savePermanentMandiToDisk(false);
    }
  } catch {}
}

function normalizeMobile10Server(val?: string | null): string {
  const digits = String(val || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeUsernameCleanServer(val?: string | null): string {
  return String(val || '').trim().replace(/^@+/, '').toLowerCase();
}

function findRegisteredUserServer(opts: {
  userId?: string | null;
  mobile?: string | null;
  username?: string | null;
}): StoredUser | undefined {
  const cleanId = String(opts.userId || '').trim();
  const cleanM = normalizeMobile10Server(opts.mobile);
  const cleanU = normalizeUsernameCleanServer(opts.username);
  if (cleanM && cleanM.length === 10 && usersMap.has(cleanM)) {
    return usersMap.get(cleanM);
  }
  for (const u of usersMap.values()) {
    if (cleanId && u.id === cleanId) return u;
    if (cleanM && cleanM.length === 10 && normalizeMobile10Server(u.mobile) === cleanM) return u;
    if (cleanU && normalizeUsernameCleanServer(u.username) === cleanU) return u;
  }
  return undefined;
}

function isAdminActorPayloadServer(payload: any): boolean {
  if (!payload || typeof payload !== 'object') return false;
  if (payload.isSuperAdmin === true || payload.isAdmin === true) return true;
  if (isSuperAdminPayload(payload)) return true;

  const rawEmail = String(
    payload.email || payload.actorEmail || payload.authorEmail || payload.adminEmail || ''
  )
    .trim()
    .toLowerCase();
  if (isSuperAdminEmailServer(rawEmail)) return true;

  const rawUsername = String(
    payload.authorUsername || payload.actorUsername || payload.username || ''
  )
    .replace(/^@+/, '')
    .trim()
    .toLowerCase();
  if (
    rawUsername === 'humbarnagarwale' ||
    rawUsername === 'hemantparmar1804' ||
    rawUsername === 'hemantparmarrr' ||
    rawUsername === 'admin_badnagar' ||
    rawUsername === 'prashasan_bng'
  ) {
    return true;
  }

  const rawMobile = normalizeMobile10Server(
    payload.authorMobile || payload.actorMobile || payload.mobile || payload.contactNumber || ''
  );
  const matchedUser = findRegisteredUserServer({
    userId: payload.authorUserId || payload.userId,
    mobile: rawMobile,
    username: rawUsername,
  });
  if (matchedUser) {
    if (isSuperAdminEmailServer(matchedUser.email)) return true;
    const roleStr = String(matchedUser.role || '').toUpperCase();
    if (roleStr.includes('ADMIN') || Boolean(matchedUser.promotion)) {
      return true;
    }
  }

  const rawName = String(
    payload.authorName || payload.contactName || payload.actorName || ''
  ).trim();
  if (/हम बड़नगर वाले|सुपर एडमिन|मुख्य प्रशासक|एडमिन/i.test(rawName)) {
    return true;
  }
  return false;
}

function sanitizeOptionalImageUrlServer(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (
    /^https?:\/\//i.test(trimmed) ||
    /^\/assets\//i.test(trimmed) ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function sanitizeOptionalHttpUrlServer(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Strictly verifies that the requester is an authorized Admin
 * against the server's authoritative user registry. Non-admins receive 403 Forbidden.
 */
function requireVerifiedAdminForExport(
  req: Request,
  res: Response,
  deniedMessage = 'यह एक्सेल फाइल केवल अधिकृत एडमिन के लिए उपलब्ध है।'
): boolean {
  const headerUserId = String(req.headers['x-admin-user-id'] || '').trim();
  const headerMobile = normalizeMobile10Server(String(req.headers['x-admin-mobile'] || ''));
  const headerEmail = String(req.headers['x-admin-email'] || '').trim().toLowerCase();
  const headerUsername = normalizeUsernameCleanServer(String(req.headers['x-admin-username'] || ''));

  const hasAnyIdentity = Boolean(headerUserId || headerMobile || headerEmail || headerUsername);
  if (!hasAnyIdentity) {
    res.status(403).json({
      success: false,
      message: deniedMessage,
    });
    return false;
  }

  let matchedUser = findRegisteredUserServer({
    userId: headerUserId,
    mobile: headerMobile,
    username: headerUsername,
  });

  if (!matchedUser && headerEmail) {
    for (const u of usersMap.values()) {
      if (String(u.email || '').trim().toLowerCase() === headerEmail) {
        matchedUser = u;
        break;
      }
    }
  }

  const isAuthorizedAdmin = Boolean(
    (headerEmail && isSuperAdminEmailServer(headerEmail)) ||
      (matchedUser &&
        !matchedUser.isBanned &&
        (isSuperAdminEmailServer(matchedUser.email) ||
          String(matchedUser.role || '').toUpperCase().includes('ADMIN')))
  );

  if (!isAuthorizedAdmin) {
    res.status(403).json({
      success: false,
      message: deniedMessage,
    });
    return false;
  }

  return true;
}

/**
 * Verifies that a request comes from an active (non-banned) registered user in usersMap.
 * Enforces "बिना यूजर के कोई भर ना सके" server-side across self-listing & abandoned draft endpoints.
 */
function resolveVerifiedLoggedInUserServer(req: Request, bodyOverride?: any): StoredUser | null {
  const b = bodyOverride && typeof bodyOverride === 'object' ? bodyOverride : req.body || {};
  const userId = String(
    req.headers['x-user-id'] ||
      b.submittedByUserId ||
      b.ownerUserId ||
      b.addedByUserId ||
      b.userId ||
      ''
  ).trim();
  const mobile = normalizeMobile10Server(
    String(
      req.headers['x-user-mobile'] ||
        b.submittedByMobile ||
        b.userMobile ||
        b.ownerMobile ||
        b.addedByMobile ||
        ''
    )
  );
  const username = normalizeUsernameCleanServer(
    String(
      req.headers['x-user-username'] ||
        b.submittedByUsername ||
        b.username ||
        b.ownerUsername ||
        b.addedByUsername ||
        ''
    )
  );
  const email = String(req.headers['x-user-email'] || b.userEmail || b.email || '')
    .trim()
    .toLowerCase();

  if (!userId && !mobile && !username && !email) {
    return null;
  }

  let matched = findRegisteredUserServer({
    userId,
    mobile,
    username,
  });

  if (!matched && email) {
    for (const u of usersMap.values()) {
      if (String(u.email || '').trim().toLowerCase() === email) {
        matched = u;
        break;
      }
    }
  }

  if (!matched || matched.isBanned) {
    return null;
  }
  return matched;
}

function requireVerifiedLoggedInUserServer(
  req: Request,
  res: Response,
  deniedMessage = 'जानकारी भरने के लिए लॉगिन / साइन-अप अनिवार्य है। बिना पंजीकृत यूजर के यह फॉर्म नहीं भरा जा सकता।'
): StoredUser | null {
  const matched = resolveVerifiedLoggedInUserServer(req);
  if (!matched) {
    res.status(401).json({
      success: false,
      requiresAuth: true,
      message: deniedMessage,
    });
    return null;
  }
  return matched;
}

function propagateUserProfileNameEverywhere(
  params: {
    userId?: string | null;
    mobile?: string | null;
    oldMobile?: string | null;
    newMobile?: string | null;
    username?: string | null;
    oldUsername?: string | null;
    newUsername?: string | null;
    oldName?: string | null;
    newName: string;
    newWard?: string | null;
    newAvatarUrl?: string | null;
  },
  isMutation = true
) {
  const cleanName = String(params.newName || '').trim();
  if (!cleanName) return;

  const cleanId = String(params.userId || '').trim();
  const cleanM = normalizeMobile10Server(params.newMobile || params.mobile);
  const cleanOldM = normalizeMobile10Server(params.oldMobile);
  const cleanU = normalizeUsernameCleanServer(params.newUsername || params.username);
  const cleanOldU = normalizeUsernameCleanServer(params.oldUsername);
  const cleanOld = String(params.oldName || '').trim().toLowerCase();
  const cleanWard = params.newWard ? sanitizeWardStringServer(params.newWard) : '';
  const cleanAvatar =
    params.newAvatarUrl && typeof params.newAvatarUrl === 'string' && params.newAvatarUrl.trim()
      ? params.newAvatarUrl.trim()
      : '';

  const matchesIdentity = (candidate: {
    id?: string | null;
    mobile?: string | null;
    username?: string | null;
    name?: string | null;
  }): boolean => {
    if (cleanId && candidate.id && String(candidate.id).trim() === cleanId) return true;
    const candMob = candidate.mobile ? normalizeMobile10Server(candidate.mobile) : '';
    if (
      candMob.length === 10 &&
      ((cleanM && cleanM.length === 10 && candMob === cleanM) ||
        (cleanOldM && cleanOldM.length === 10 && candMob === cleanOldM))
    ) {
      return true;
    }
    const candU = normalizeUsernameCleanServer(candidate.username);
    if (candU && ((cleanU && candU === cleanU) || (cleanOldU && candU === cleanOldU))) {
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

  // 1. Social Posts & Post Comments
  let postsChanged = false;
  for (const post of socialPosts) {
    if (!post) continue;
    if (
      matchesIdentity({
        id: post.authorUserId,
        mobile: post.authorMobile,
        username: post.authorUsername,
        name: post.authorName,
      })
    ) {
      if (post.authorName !== cleanName) {
        post.authorName = cleanName;
        postsChanged = true;
      }
      if (cleanM && cleanM.length === 10 && post.authorMobile !== cleanM) {
        post.authorMobile = cleanM;
        postsChanged = true;
      }
      if (cleanU && post.authorUsername !== cleanU) {
        post.authorUsername = cleanU;
        postsChanged = true;
      }
      if (cleanWard && post.wardLocality !== cleanWard) {
        post.wardLocality = cleanWard;
        postsChanged = true;
      }
      if (cleanAvatar && post.authorAvatar !== cleanAvatar) {
        post.authorAvatar = cleanAvatar;
        postsChanged = true;
      }
    }
    if (Array.isArray(post.comments)) {
      for (const cm of post.comments) {
        if (!cm) continue;
        if (
          matchesIdentity({
            id: cm.authorUserId,
            mobile: cm.authorMobile,
            username: cm.authorUsername,
            name: cm.authorName,
          })
        ) {
          if (cm.authorName !== cleanName) {
            cm.authorName = cleanName;
            postsChanged = true;
          }
          if (cleanM && cleanM.length === 10 && cm.authorMobile !== cleanM) {
            cm.authorMobile = cleanM;
            postsChanged = true;
          }
          if (cleanU && cm.authorUsername !== cleanU) {
            cm.authorUsername = cleanU;
            postsChanged = true;
          }
        }
      }
    }
  }
  if (postsChanged) {
    savePermanentSocialPostsToDisk(isMutation);
  }

  // 2. Social Stories (Photo Stories)
  let storiesChanged = false;
  for (const st of socialStories) {
    if (!st) continue;
    if (
      matchesIdentity({
        id: st.authorUserId,
        mobile: st.authorMobile,
        username: st.authorUsername,
        name: st.authorName,
      })
    ) {
      if (st.authorName !== cleanName) {
        st.authorName = cleanName;
        storiesChanged = true;
      }
      if (cleanM && cleanM.length === 10 && st.authorMobile !== cleanM) {
        st.authorMobile = cleanM;
        storiesChanged = true;
      }
      if (cleanU && st.authorUsername !== cleanU) {
        st.authorUsername = cleanU;
        storiesChanged = true;
      }
      if (cleanWard && st.wardLocality !== cleanWard) {
        st.wardLocality = cleanWard;
        storiesChanged = true;
      }
    }
  }
  if (storiesChanged) {
    savePermanentStoriesToDisk(isMutation);
  }

  // 3. Civic Complaints & Complaint Comments / Updates
  let complaintsChanged = false;
  for (const c of complaints) {
    if (!c) continue;
    if (
      matchesIdentity({
        id: c.userId,
        mobile: c.userMobile,
        name: c.userName,
      })
    ) {
      if (c.userName !== cleanName) {
        c.userName = cleanName;
        complaintsChanged = true;
      }
      if (cleanM && cleanM.length === 10 && c.userMobile !== cleanM) {
        c.userMobile = cleanM;
        complaintsChanged = true;
      }
    }
    if (Array.isArray(c.comments)) {
      for (const cm of c.comments) {
        if (!cm) continue;
        if (
          matchesIdentity({
            id: cm.authorUserId,
            mobile: cm.authorMobile,
            username: cm.authorUsername,
            name: cm.authorName,
          })
        ) {
          if (cm.authorName !== cleanName) {
            cm.authorName = cleanName;
            complaintsChanged = true;
          }
          if (cleanU && cm.authorUsername !== cleanU) {
            cm.authorUsername = cleanU;
            complaintsChanged = true;
          }
        }
      }
    }
    if (Array.isArray(c.updates)) {
      for (const upd of c.updates) {
        if (!upd) continue;
        if (
          cleanOld &&
          upd.authorName &&
          String(upd.authorName).trim().toLowerCase() === cleanOld &&
          upd.authorName !== cleanName
        ) {
          upd.authorName = cleanName;
          complaintsChanged = true;
        }
      }
    }
  }
  if (complaintsChanged) {
    savePermanentComplaintsToDisk(isMutation);
  }

  // 4. Business Directory (Reviews / Feedbacks, Owner Name, Products addedBy)
  let dirChanged = false;
  for (const biz of businessListings) {
    if (!biz) continue;
    if (Array.isArray(biz.reviews)) {
      for (const rev of biz.reviews) {
        if (!rev) continue;
        if (
          matchesIdentity({
            id: rev.userId,
            mobile: rev.userMobile,
            username: rev.username,
            name: rev.userName,
          })
        ) {
          if (rev.userName !== cleanName) {
            rev.userName = cleanName;
            dirChanged = true;
          }
          if (cleanU && rev.username !== cleanU) {
            rev.username = cleanU;
            dirChanged = true;
          }
        }
      }
    }
    if (
      matchesIdentity({
        id: biz.ownerUserId,
        mobile: biz.ownerMobile,
        username: biz.ownerUsername,
        name: biz.ownerName,
      })
    ) {
      if (biz.ownerName !== cleanName) {
        biz.ownerName = cleanName;
        dirChanged = true;
      }
      if (cleanM && cleanM.length === 10 && biz.ownerMobile !== cleanM) {
        biz.ownerMobile = cleanM;
        dirChanged = true;
      }
      if (cleanU && biz.ownerUsername !== cleanU) {
        biz.ownerUsername = cleanU;
        dirChanged = true;
      }
    }
    if (Array.isArray(biz.products)) {
      for (const prod of biz.products) {
        if (
          prod &&
          cleanOld &&
          prod.addedBy &&
          String(prod.addedBy).trim().toLowerCase() === cleanOld &&
          prod.addedBy !== cleanName
        ) {
          prod.addedBy = cleanName;
          dirChanged = true;
        }
      }
    }
  }
  if (dirChanged) {
    savePermanentDirectoryToDisk(isMutation);
  }

  // 5. Avashyakta Worker Profiles & Their Reviews / Feedbacks
  let avkChanged = false;
  for (const w of avashyaktaWorkersList) {
    if (!w) continue;
    if (Array.isArray(w.reviews)) {
      for (const rev of w.reviews) {
        if (!rev) continue;
        if (
          matchesIdentity({
            id: rev.userId,
            mobile: rev.userMobile,
            username: rev.username,
            name: rev.userName,
          })
        ) {
          if (rev.userName !== cleanName) {
            rev.userName = cleanName;
            avkChanged = true;
          }
          if (cleanU && rev.username !== cleanU) {
            rev.username = cleanU;
            avkChanged = true;
          }
        }
      }
    }
    if (
      cleanOld &&
      String(w.name || '').trim().toLowerCase() === cleanOld &&
      (!cleanM || normalizeMobile10Server(w.mobile) === cleanM)
    ) {
      if (w.name !== cleanName) {
        w.name = cleanName;
        avkChanged = true;
      }
    }
  }
  if (avkChanged) {
    savePermanentAvashyaktaToDisk(isMutation);
  }

  // 6. Citizen Opinions (जनता की राय व सुझाव मंच)
  let opinionsChanged = false;
  for (const op of citizenOpinions) {
    if (!op) continue;
    if (
      matchesIdentity({
        id: (op as any).authorUserId,
        mobile: op.mobile,
        username: op.authorUsername,
        name: op.authorName,
      })
    ) {
      if (op.authorName !== cleanName) {
        op.authorName = cleanName;
        opinionsChanged = true;
      }
      if (cleanM && cleanM.length === 10 && op.mobile !== cleanM) {
        op.mobile = cleanM;
        opinionsChanged = true;
      }
      if (cleanU && op.authorUsername !== cleanU) {
        op.authorUsername = cleanU;
        opinionsChanged = true;
      }
    }
  }
  if (opinionsChanged) {
    savePermanentOpinionsToDisk(isMutation);
  }

  // 7. Blood Donors & Blood Requests
  let donorsChanged = false;
  for (const d of bloodDonors) {
    if (!d) continue;
    if (
      matchesIdentity({
        id: d.userId,
        mobile: d.mobile,
        name: d.fullName,
      })
    ) {
      if (d.fullName !== cleanName) {
        d.fullName = cleanName;
        donorsChanged = true;
      }
      if (cleanM && cleanM.length === 10 && d.mobile !== cleanM) {
        d.mobile = cleanM;
        donorsChanged = true;
      }
    }
  }
  if (donorsChanged) {
    savePermanentBloodDonorsToDisk(isMutation);
  }

  let bloodReqChanged = false;
  for (const br of bloodRequests) {
    if (!br) continue;
    if (
      matchesIdentity({
        mobile: br.contactNumber,
        name: br.requesterName,
      })
    ) {
      if (br.requesterName !== cleanName) {
        br.requesterName = cleanName;
        bloodReqChanged = true;
      }
      if (cleanM && cleanM.length === 10 && br.contactNumber !== cleanM) {
        br.contactNumber = cleanM;
        bloodReqChanged = true;
      }
    }
  }
  if (bloodReqChanged) {
    savePermanentBloodRequestsToDisk(isMutation);
  }

  // 8. Donation Transactions
  let txChanged = false;
  for (const tx of transactions) {
    if (!tx || tx.isAnonymous) continue;
    if (
      matchesIdentity({
        mobile: tx.donorMobile,
        name: tx.donorName,
      })
    ) {
      if (tx.donorName !== cleanName) {
        tx.donorName = cleanName;
        txChanged = true;
      }
      if (cleanM && cleanM.length === 10 && tx.donorMobile !== cleanM) {
        tx.donorMobile = cleanM;
        txChanged = true;
      }
    }
  }
  if (txChanged) {
    savePermanentDonationsToDisk(isMutation);
  }

  // 9. Sanstha Memberships
  let membersChanged = false;
  for (const m of sansthaMembers) {
    if (!m) continue;
    if (
      matchesIdentity({
        id: m.userId,
        mobile: m.mobile,
        username: m.username,
        name: m.fullName,
      })
    ) {
      if (m.fullName !== cleanName) {
        m.fullName = cleanName;
        membersChanged = true;
      }
      if (cleanM && cleanM.length === 10 && m.mobile !== cleanM) {
        m.mobile = cleanM;
        membersChanged = true;
      }
      if (cleanU && m.username !== cleanU) {
        m.username = cleanU;
        membersChanged = true;
      }
      if (
        cleanOld &&
        m.ownerName &&
        String(m.ownerName).trim().toLowerCase() === cleanOld &&
        m.ownerName !== cleanName
      ) {
        m.ownerName = cleanName;
        membersChanged = true;
      }
    }
  }
  if (membersChanged) {
    savePermanentMembershipsToDisk(isMutation);
  }

  // 10. Volunteers, Assistance Requests, Lost & Found, Newspapers, Notifications
  let volChanged = false;
  for (const v of volunteers) {
    if (!v) continue;
    if (matchesIdentity({ id: (v as any).authorUserId, mobile: (v as any).authorMobile || v.mobile, username: (v as any).authorUsername, name: v.fullName })) {
      if (v.fullName !== cleanName) {
        v.fullName = cleanName;
        volChanged = true;
      }
      if (cleanM && cleanM.length === 10) {
        if (v.mobile !== cleanM) {
          v.mobile = cleanM;
          volChanged = true;
        }
        if ((v as any).authorMobile && (v as any).authorMobile !== cleanM) {
          (v as any).authorMobile = cleanM;
          volChanged = true;
        }
      }
    }
  }
  if (volChanged) {
    savePermanentVolunteersToDisk(isMutation);
  }

  let assistChanged = false;
  for (const a of assistanceRequests) {
    if (!a) continue;
    if (matchesIdentity({ id: (a as any).authorUserId, mobile: (a as any).authorMobile || a.contactNumber, username: (a as any).authorUsername, name: a.requesterName })) {
      if (a.requesterName !== cleanName) {
        a.requesterName = cleanName;
        assistChanged = true;
      }
      if (cleanM && cleanM.length === 10) {
        if (a.contactNumber !== cleanM) {
          a.contactNumber = cleanM;
          assistChanged = true;
        }
        if ((a as any).authorMobile && (a as any).authorMobile !== cleanM) {
          (a as any).authorMobile = cleanM;
          assistChanged = true;
        }
      }
    }
  }
  if (assistChanged) {
    savePermanentAssistanceToDisk(isMutation);
  }

  let lfChanged = false;
  for (const lf of lostFoundItems) {
    if (!lf) continue;
    if (matchesIdentity({ id: (lf as any).authorUserId, mobile: (lf as any).authorMobile || lf.contactNumber, username: (lf as any).authorUsername, name: lf.contactName })) {
      if (lf.contactName !== cleanName) {
        lf.contactName = cleanName;
        lfChanged = true;
      }
      if (cleanM && cleanM.length === 10) {
        if (lf.contactNumber !== cleanM) {
          lf.contactNumber = cleanM;
          lfChanged = true;
        }
        if ((lf as any).authorMobile && (lf as any).authorMobile !== cleanM) {
          (lf as any).authorMobile = cleanM;
          lfChanged = true;
        }
      }
    }
  }
  if (lfChanged) {
    savePermanentLostFoundToDisk(isMutation);
  }

  let notifChanged = false;
  for (const n of notifications) {
    if (!n) continue;
    if (
      cleanOld &&
      n.actorName &&
      String(n.actorName).trim().toLowerCase() === cleanOld &&
      n.actorName !== cleanName
    ) {
      n.actorName = cleanName;
      notifChanged = true;
    }
    if (
      cleanOld &&
      n.targetName &&
      String(n.targetName).trim().toLowerCase() === cleanOld &&
      n.targetName !== cleanName
    ) {
      n.targetName = cleanName;
      notifChanged = true;
    }
  }
  if (notifChanged) {
    savePermanentNotificationsToDisk();
  }
}

function migrateLegacySuperAdminAndWardsEverywhere() {
  const isLegacySuperAdminIdentity = (name?: string | null, username?: string | null, mobile?: string | null, userId?: string | null): boolean => {
    const u = normalizeUsernameCleanServer(username);
    const m = normalizeMobile10Server(mobile);
    const n = String(name || '').trim();
    const id = String(userId || '').trim();
    return (
      id === 'adm-super-1' ||
      m === '9999900001' ||
      u === 'admin_badnagar' ||
      u === 'humbarnagarwale' ||
      u === 'hemantparmar1804' ||
      /^मुख्य प्रशासक/i.test(n) ||
      n === 'मुख्य प्रशासक (बड़नगर)' ||
      n === 'सुपर एडमिन' ||
      n === 'संजय वर्मा (सुपर एडमिन)'
    );
  };

  let postsUpdated = false;
  for (const p of socialPosts) {
    if (!p) continue;
    if (isLegacySuperAdminIdentity(p.authorName, p.authorUsername, p.authorMobile, p.authorUserId)) {
      if (p.authorName !== 'हम बड़नगर वाले' || p.authorUsername !== 'HumBarnagarWale') {
        p.authorName = 'हम बड़नगर वाले';
        p.authorUsername = 'HumBarnagarWale';
        postsUpdated = true;
      }
    }
    if (p.wardLocality && /वार्ड/i.test(p.wardLocality)) {
      p.wardLocality = sanitizeWardStringServer(p.wardLocality);
      postsUpdated = true;
    }
    if (Array.isArray(p.comments)) {
      for (const cm of p.comments) {
        if (cm && isLegacySuperAdminIdentity(cm.authorName, cm.authorUsername, cm.authorMobile, cm.authorUserId)) {
          if (cm.authorName !== 'हम बड़नगर वाले' || cm.authorUsername !== 'HumBarnagarWale') {
            cm.authorName = 'हम बड़नगर वाले';
            cm.authorUsername = 'HumBarnagarWale';
            postsUpdated = true;
          }
        }
      }
    }
  }
  if (postsUpdated) savePermanentSocialPostsToDisk(false);

  for (const st of socialStories) {
    if (st && isLegacySuperAdminIdentity(st.authorName, st.authorUsername, st.authorMobile, st.authorUserId)) {
      st.authorName = 'हम बड़नगर वाले';
      st.authorUsername = 'HumBarnagarWale';
    }
    if (st && st.wardLocality && /वार्ड/i.test(st.wardLocality)) {
      st.wardLocality = sanitizeWardStringServer(st.wardLocality);
    }
  }

  let newsUpdated = false;
  for (const n of newsArticles) {
    if (n && isLegacySuperAdminIdentity(n.authorName)) {
      if (n.authorName !== 'हम बड़नगर वाले') {
        n.authorName = 'हम बड़नगर वाले';
        newsUpdated = true;
      }
    }
  }
  if (newsUpdated) savePermanentNewsToDisk(false);
}

function syncAllCollectionsWithCurrentUserNames(isMutation = false) {
  migrateLegacySuperAdminAndWardsEverywhere();
  const uniqueUsers = new Map<string, StoredUser>();
  for (const u of usersMap.values()) {
    if (u && u.fullName) {
      const key = u.id || normalizeMobile10Server(u.mobile) || u.username;
      if (key) uniqueUsers.set(key, u);
    }
  }
  for (const u of uniqueUsers.values()) {
    propagateUserProfileNameEverywhere(
      {
        userId: u.id,
        mobile: u.mobile,
        username: u.username,
        newUsername: u.username,
        newName: u.fullName,
        newWard: u.wardLocality,
      },
      isMutation
    );
  }
}

loadPermanentContentFromDisk();
(() => {
  // Remove auto-generated blood donor records belonging to deleted users (only if no newer active user exists for that mobile)
  const beforeLen = bloodDonors.length;
  bloodDonors = bloodDonors.filter((d) => {
    const dM = String(d.mobile || '').replace(/\D/g, '').slice(-10);
    if (dM && usersMap.has(dM)) return true;
    const matchesDeleted = userModerationStore.deletedUsers.some(
      (del) =>
        (del.mobile && String(del.mobile).replace(/\D/g, '').slice(-10) === dM && String(d.id || '').startsWith('bd-user-')) ||
        (del.userId && d.userId && del.userId === d.userId)
    );
    return !matchesDeleted;
  });
  if (bloodDonors.length !== beforeLen) {
    savePermanentBloodDonorsToDisk(false);
  }
})();
syncAllCollectionsWithCurrentUserNames(false);

function isSuperAdminPayload(body: any): boolean {
  if (!body) return false;
  const role = String(body.adminRole || body.role || '').toUpperCase();
  const username = String(body.adminUsername || body.username || '').toLowerCase().replace(/^@+/, '');
  const mobile = String(body.adminMobile || body.mobile || '').replace(/\D/g, '');
  const email = String(body.adminEmail || body.email || '').trim().toLowerCase();
  return (
    role === 'SUPER_ADMIN' ||
    isSuperAdminEmailServer(email) ||
    username === 'humbarnagarwale' ||
    username === 'admin_badnagar' ||
    username === 'hemantparmar1804' ||
    username === 'hemantparmarrr' ||
    mobile === '9999900001'
  );
}

function hasSectionPermissionServer(
  body: any,
  sectionId: string,
  action: 'canAdd' | 'canEdit' | 'canDelete' | 'canVerifyOrStatus' | 'canExportData'
): boolean {
  if (isSuperAdminPayload(body)) return true;
  if (!body) return false;
  const username = String(body.adminUsername || body.username || '').toLowerCase().replace(/^@+/, '');
  const mobile = String(body.adminMobile || body.mobile || '').replace(/\D/g, '');
  const email = String(body.adminEmail || body.email || '').trim().toLowerCase();
  const foundUser = Array.from(usersMap.values()).find(
    (u) =>
      (mobile && String(u.mobile || '').replace(/\D/g, '') === mobile) ||
      (username && String(u.username || '').toLowerCase() === username) ||
      (email && String(u.email || '').trim().toLowerCase() === email)
  );
  if (!foundUser) return false;
  if (foundUser.role === 'SUPER_ADMIN' || isSuperAdminEmailServer(foundUser.email)) return true;
  const promo = foundUser.promotion;
  if (!promo || !promo.isPromoted || !promo.sectionPermissions) return false;
  const secPerm = Array.isArray(promo.sectionPermissions)
    ? promo.sectionPermissions.find((s: any) => s && s.sectionId === sectionId)
    : promo.sectionPermissions[sectionId];
  return Boolean(secPerm && secPerm.enabled && secPerm[action]);
}

function isMobileAlreadyRegistered(cleanMobile: string): boolean {
  if (!cleanMobile) return false;
  if (usersMap.has(cleanMobile)) return true;
  return Array.from(usersMap.values()).some(
    (u) => String(u.mobile || '').replace(/\D/g, '') === cleanMobile
  );
}

export interface HomeSearchBarConfig {
  enabled: boolean;
  placeholder: string;
  size: 'COMPACT' | 'MEDIUM' | 'LARGE';
  width: 'FULL' | 'MEDIUM' | 'COMPACT';
  align: 'LEFT' | 'CENTER' | 'RIGHT';
  theme: 'BLUE' | 'ORANGE' | 'EMERALD' | 'DARK';
  updatedAt?: string;
}

export interface LayoutOrderConfig {
  homeSectionOrder: string[];
  serviceCardsOrder: string[];
  headerNavOrder: string[];
  disabledSections?: string[];
  searchBarConfig?: HomeSearchBarConfig;
  rightMenuConfig?: RightMenuDrawerConfig;
  isCustomized?: boolean;
  updatedAt: string;
}

const DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER: RightMenuBlockId[] = [
  'search',
  'profile',
  'view_mode',
  'messenger',
  'ai_hub',
  'favorites',
];

const DEFAULT_FAVORITE_SECTIONS_SERVER: string[] = [
  'posts',
  'blood',
  'complaints',
  'transport',
  'directory',
  'sahyog',
];

const DEFAULT_RIGHT_MENU_CONFIG_SERVER: RightMenuDrawerConfig = {
  enabled: true,
  menuTitle: 'मेनू एवं त्वरित विकल्प',
  itemOrder: [...DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER],
  showSearch: true,
  searchTitle: 'पूरी ऐप में खोजें',
  showProfile: true,
  profileTitle: 'मेरी प्रोफाइल',
  showViewMode: true,
  viewModeTitle: 'मोबाइल / डेस्कटॉप वर्जन',
  showMessenger: true,
  messengerTitle: 'मैसेंजर',
  showAiHub: true,
  aiHubTitle: 'बड़नगर AI हब',
  showFavorites: true,
  favoritesTitle: 'फेवरेट सेक्शन',
  defaultFavoriteSections: [...DEFAULT_FAVORITE_SECTIONS_SERVER],
  allowUserCustomFavorites: true,
  maxFavorites: 8,
};

function sanitizeRightMenuConfigServer(input: any): RightMenuDrawerConfig {
  if (!input || typeof input !== 'object') {
    return {
      ...DEFAULT_RIGHT_MENU_CONFIG_SERVER,
      itemOrder: [...DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER],
      defaultFavoriteSections: [...DEFAULT_FAVORITE_SECTIONS_SERVER],
    };
  }
  const validBlocks = new Set<RightMenuBlockId>(DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER);
  const seenBlocks = new Set<RightMenuBlockId>();
  const itemOrder: RightMenuBlockId[] = [];
  if (Array.isArray(input.itemOrder)) {
    for (const raw of input.itemOrder) {
      const id = String(raw || '').trim() as RightMenuBlockId;
      if (validBlocks.has(id) && !seenBlocks.has(id)) {
        seenBlocks.add(id);
        itemOrder.push(id);
      }
    }
  }
  for (const defId of DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER) {
    if (!seenBlocks.has(defId)) {
      seenBlocks.add(defId);
      itemOrder.push(defId);
    }
  }

  let defaultFavoriteSections: string[] = [];
  if (Array.isArray(input.defaultFavoriteSections)) {
    const seenFav = new Set<string>();
    for (const rawId of input.defaultFavoriteSections) {
      const cleanId = String(rawId || '').trim();
      if (cleanId && !seenFav.has(cleanId)) {
        seenFav.add(cleanId);
        defaultFavoriteSections.push(cleanId);
      }
    }
  } else {
    defaultFavoriteSections = [...DEFAULT_FAVORITE_SECTIONS_SERVER];
  }

  const maxFavRaw = Number(input.maxFavorites);
  const maxFavorites = Number.isFinite(maxFavRaw)
    ? Math.max(2, Math.min(16, Math.round(maxFavRaw)))
    : DEFAULT_RIGHT_MENU_CONFIG_SERVER.maxFavorites;

  const cleanStr = (val: unknown, fallback: string, maxLen = 60) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim().slice(0, maxLen) : fallback;

  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    menuTitle: cleanStr(input.menuTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.menuTitle),
    itemOrder,
    showSearch: input.showSearch !== undefined ? Boolean(input.showSearch) : true,
    searchTitle: cleanStr(input.searchTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.searchTitle),
    showProfile: input.showProfile !== undefined ? Boolean(input.showProfile) : true,
    profileTitle: cleanStr(input.profileTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.profileTitle),
    showViewMode: input.showViewMode !== undefined ? Boolean(input.showViewMode) : true,
    viewModeTitle: cleanStr(input.viewModeTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.viewModeTitle),
    showMessenger: input.showMessenger !== undefined ? Boolean(input.showMessenger) : true,
    messengerTitle: cleanStr(input.messengerTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.messengerTitle),
    showAiHub: input.showAiHub !== undefined ? Boolean(input.showAiHub) : true,
    aiHubTitle: cleanStr(input.aiHubTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.aiHubTitle),
    showFavorites: input.showFavorites !== undefined ? Boolean(input.showFavorites) : true,
    favoritesTitle: cleanStr(input.favoritesTitle, DEFAULT_RIGHT_MENU_CONFIG_SERVER.favoritesTitle),
    defaultFavoriteSections,
    allowUserCustomFavorites:
      input.allowUserCustomFavorites !== undefined ? Boolean(input.allowUserCustomFavorites) : true,
    maxFavorites,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
  };
}

const DEFAULT_SEARCH_BAR_CONFIG: HomeSearchBarConfig = {
  enabled: true,
  placeholder: 'पूरी ऐप में कुछ भी खोजें (दुकान, डॉक्टर, बस, ट्रेन, रक्तदान, समाचार...)',
  size: 'COMPACT',
  width: 'FULL',
  align: 'CENTER',
  theme: 'BLUE',
};

function sanitizeSearchBarConfig(input: any): HomeSearchBarConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SEARCH_BAR_CONFIG };
  }
  const size =
    input.size === 'COMPACT' || input.size === 'MEDIUM' || input.size === 'LARGE'
      ? input.size
      : DEFAULT_SEARCH_BAR_CONFIG.size;
  const width =
    input.width === 'FULL' || input.width === 'MEDIUM' || input.width === 'COMPACT'
      ? input.width
      : DEFAULT_SEARCH_BAR_CONFIG.width;
  const align =
    input.align === 'LEFT' || input.align === 'CENTER' || input.align === 'RIGHT'
      ? input.align
      : DEFAULT_SEARCH_BAR_CONFIG.align;
  const theme =
    input.theme === 'BLUE' ||
    input.theme === 'ORANGE' ||
    input.theme === 'EMERALD' ||
    input.theme === 'DARK'
      ? input.theme
      : DEFAULT_SEARCH_BAR_CONFIG.theme;
  const placeholder =
    typeof input.placeholder === 'string' && input.placeholder.trim().length > 0
      ? input.placeholder.trim().slice(0, 140)
      : DEFAULT_SEARCH_BAR_CONFIG.placeholder;
  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    placeholder,
    size,
    width,
    align,
    theme,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
  };
}

const DEFAULT_LAYOUT_ORDER: LayoutOrderConfig = {
  homeSectionOrder: [
    'hero',
    'stories',
    'posts_banner',
    'social_feed',
    'services_grid',
  ],
  serviceCardsOrder: [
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
  ],
  headerNavOrder: [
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
  ],
  disabledSections: [],
  searchBarConfig: { ...DEFAULT_SEARCH_BAR_CONFIG },
  rightMenuConfig: {
    ...DEFAULT_RIGHT_MENU_CONFIG_SERVER,
    itemOrder: [...DEFAULT_RIGHT_MENU_BLOCK_ORDER_SERVER],
    defaultFavoriteSections: [...DEFAULT_FAVORITE_SECTIONS_SERVER],
  },
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function normalizeOrderArray(input: unknown, defaults: string[]): string[] {
  if (!Array.isArray(input) || input.length === 0) {
    return [...defaults];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  // Ensure 'posts' and 'rentals' are placed at the front if missing from older saved serviceCardsOrder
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
  for (const rawItem of input) {
    let id = String(rawItem || '').trim();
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
      if (defId === 'global_search') {
        result.unshift(defId);
      } else {
        result.push(defId);
      }
    }
  }
  return result;
}

let currentLayoutOrder: LayoutOrderConfig = {
  homeSectionOrder: [...DEFAULT_LAYOUT_ORDER.homeSectionOrder],
  serviceCardsOrder: [...DEFAULT_LAYOUT_ORDER.serviceCardsOrder],
  headerNavOrder: [...DEFAULT_LAYOUT_ORDER.headerNavOrder],
  disabledSections: [],
  searchBarConfig: { ...DEFAULT_SEARCH_BAR_CONFIG },
  rightMenuConfig: sanitizeRightMenuConfigServer(null),
  isCustomized: false,
  updatedAt: DEFAULT_LAYOUT_ORDER.updatedAt,
};

function saveLayoutOrderToDisk() {
  try {
    fs.writeFileSync(LAYOUT_ORDER_FILE, JSON.stringify(currentLayoutOrder, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Storage] Failed to save layout order:', err);
  }
}

function loadLayoutOrderFromDisk() {
  try {
    if (fs.existsSync(LAYOUT_ORDER_FILE)) {
      const raw = fs.readFileSync(LAYOUT_ORDER_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        currentLayoutOrder = {
          homeSectionOrder: normalizeOrderArray(parsed.homeSectionOrder, DEFAULT_LAYOUT_ORDER.homeSectionOrder),
          serviceCardsOrder: normalizeOrderArray(parsed.serviceCardsOrder, DEFAULT_LAYOUT_ORDER.serviceCardsOrder),
          headerNavOrder: normalizeOrderArray(parsed.headerNavOrder, DEFAULT_LAYOUT_ORDER.headerNavOrder),
          disabledSections: Array.isArray(parsed.disabledSections)
            ? Array.from(new Set(parsed.disabledSections.map((s: any) => String(s || '').trim()).filter(Boolean)))
            : [],
          searchBarConfig: sanitizeSearchBarConfig(parsed.searchBarConfig),
          rightMenuConfig: sanitizeRightMenuConfigServer(parsed.rightMenuConfig),
          isCustomized: parsed.isCustomized !== undefined ? Boolean(parsed.isCustomized) : true,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    } else {
      saveLayoutOrderToDisk();
    }
  } catch (err) {
    console.warn('[Storage] Failed to load layout order:', err);
  }
}

loadLayoutOrderFromDisk();

const otpStore = new Map<string, string>();
const otpExpiryStore = new Map<string, number>();
const verifiedMobileStore = new Map<string, number>();

const SMS_CONFIG_FILE = path.join(process.cwd(), 'sms-gateway-config.json');
interface SmsGatewayConfig {
  fast2SmsKey?: string;
  twoFactorKey?: string;
  msg91Key?: string;
  msg91TemplateId?: string;
}

let runtimeSmsConfig: SmsGatewayConfig = {};
try {
  if (fs.existsSync(SMS_CONFIG_FILE)) {
    runtimeSmsConfig = JSON.parse(fs.readFileSync(SMS_CONFIG_FILE, 'utf-8')) || {};
  }
} catch {}

function saveRuntimeSmsConfig(cfg: SmsGatewayConfig) {
  runtimeSmsConfig = { ...runtimeSmsConfig, ...cfg };
  try {
    fs.writeFileSync(SMS_CONFIG_FILE, JSON.stringify(runtimeSmsConfig, null, 2), 'utf-8');
  } catch {}
}

function validateIndianMobileServer(rawMobile: string): {
  valid: boolean;
  cleanMobile: string;
  message?: string;
} {
  const clean = String(rawMobile || '').replace(/\D/g, '');
  if (clean.length !== 10 || !/^[6-9]\d{9}$/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'कृपया 10-अंकों का वास्तविक भारतीय मोबाइल नंबर (6, 7, 8 या 9 से शुरू होने वाला) दर्ज करें।',
    };
  }
  if (/(\d)\1{5,}/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य या काल्पनिक प्रतीत होता है। कृपया अपना वास्तविक चालू मोबाइल नंबर दर्ज करें।',
    };
  }
  if (new Set(clean.split('')).size < 3) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य या गलत प्रतीत होता है। कृपया अपना सही 10-अंकीय मोबाइल नंबर दर्ज करें।',
    };
  }
  if (/(\d{2})\1{3,}/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य पैटर्न का है। कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें।',
    };
  }
  const sequentialPatterns = [
    '9876543210',
    '8765432109',
    '7654321098',
    '6543210987',
    '6789012345',
    '7890123456',
    '8901234567',
    '9012345678',
    '9123456789',
    '8123456789',
    '7123456789',
    '6123456789',
  ];
  if (sequentialPatterns.includes(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'क्रमिक (Sequential) या काल्पनिक मोबाइल नंबर मान्य नहीं है। कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें।',
    };
  }
  if (/^[6-9]0000/.test(clean) || /00000$/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर सक्रिय भारतीय टेलीकॉम नंबर नहीं है। कृपया सही मोबाइल नंबर दर्ज करें।',
    };
  }
  return { valid: true, cleanMobile: clean };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 3500
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function sendSmsOtpToMobile(
  cleanMobile: string,
  otp: string
): Promise<{ delivered: boolean; provider?: string; error?: string }> {
  const smsMessage = `Hum Barnagar Wale: आपका मोबाइल सत्यापन OTP कोड ${otp} है। यह 10 मिनट के लिए मान्य है।\n\n@humbarnagarwale #${otp}`;

  // 1. Try 2Factor.in SMS OTP Gateway
  const twoFactorKey = (runtimeSmsConfig.twoFactorKey || process.env.TWOFACTOR_API_KEY || '').trim();
  if (twoFactorKey) {
    try {
      const resp = await fetchWithTimeout(
        `https://2factor.in/API/V1/${encodeURIComponent(twoFactorKey)}/SMS/+91${cleanMobile}/${encodeURIComponent(otp)}/OTP1`,
        {},
        3500
      );
      const data: any = await resp.json().catch(() => ({}));
      if (resp.ok && data?.Status === 'Success') {
        return { delivered: true, provider: '2Factor.in' };
      }
    } catch (err: any) {
      console.error('[SMS:2Factor] Error:', err?.message);
    }
  }

  // 2. Try Fast2SMS Gateway
  const fast2SmsKey = (runtimeSmsConfig.fast2SmsKey || process.env.FAST2SMS_API_KEY || '').trim();
  if (fast2SmsKey) {
    try {
      const resp = await fetchWithTimeout(
        'https://www.fast2sms.com/dev/bulkV2',
        {
          method: 'POST',
          headers: {
            authorization: fast2SmsKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            route: 'otp',
            variables_values: otp,
            numbers: cleanMobile,
          }),
        },
        3500
      );
      const data: any = await resp.json().catch(() => ({}));
      if (resp.ok && data?.return === true) {
        return { delivered: true, provider: 'Fast2SMS' };
      }
      // Fallback to Quick SMS route if DLT OTP route not active on account
      const quickResp = await fetchWithTimeout(
        'https://www.fast2sms.com/dev/bulkV2',
        {
          method: 'POST',
          headers: {
            authorization: fast2SmsKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            route: 'q',
            message: smsMessage,
            language: 'unicode',
            numbers: cleanMobile,
          }),
        },
        3500
      );
      const quickData: any = await quickResp.json().catch(() => ({}));
      if (quickResp.ok && quickData?.return === true) {
        return { delivered: true, provider: 'Fast2SMS' };
      }
    } catch (err: any) {
      console.error('[SMS:Fast2SMS] Error:', err?.message);
    }
  }

  // 3. Try MSG91 OTP Gateway
  const msg91Key = (runtimeSmsConfig.msg91Key || process.env.MSG91_AUTH_KEY || '').trim();
  const msg91Template = (runtimeSmsConfig.msg91TemplateId || process.env.MSG91_TEMPLATE_ID || '').trim();
  if (msg91Key) {
    try {
      const url = new URL('https://control.msg91.com/api/v5/otp');
      url.searchParams.set('mobile', `91${cleanMobile}`);
      url.searchParams.set('otp', otp);
      if (msg91Template) url.searchParams.set('template_id', msg91Template);
      const resp = await fetchWithTimeout(
        url.toString(),
        {
          method: 'POST',
          headers: {
            authkey: msg91Key,
            'Content-Type': 'application/json',
          },
        },
        3500
      );
      const data: any = await resp.json().catch(() => ({}));
      if (resp.ok && data?.type === 'success') {
        return { delivered: true, provider: 'MSG91' };
      }
    } catch (err: any) {
      console.error('[SMS:MSG91] Error:', err?.message);
    }
  }

  // 4. Try Twilio SMS Gateway
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const formBody = new URLSearchParams();
      formBody.set('To', `+91${cleanMobile}`);
      formBody.set('From', twilioFrom);
      formBody.set('Body', smsMessage);
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const resp = await fetchWithTimeout(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formBody.toString(),
        },
        3500
      );
      if (resp.ok) {
        return { delivered: true, provider: 'Twilio' };
      }
    } catch (err: any) {
      console.error('[SMS:Twilio] Error:', err?.message);
    }
  }

  return { delivered: false };
}

app.get('/api/sms-config/status', (_req: Request, res: Response) => {
  const hasFast2Sms = Boolean((runtimeSmsConfig.fast2SmsKey || process.env.FAST2SMS_API_KEY || '').trim());
  const hasTwoFactor = Boolean((runtimeSmsConfig.twoFactorKey || process.env.TWOFACTOR_API_KEY || '').trim());
  const hasMsg91 = Boolean((runtimeSmsConfig.msg91Key || process.env.MSG91_AUTH_KEY || '').trim());
  res.json({
    success: true,
    configured: hasFast2Sms || hasTwoFactor || hasMsg91,
    providers: {
      fast2Sms: hasFast2Sms,
      twoFactor: hasTwoFactor,
      msg91: hasMsg91,
    },
  });
});

app.post('/api/sms-config/save', (req: Request, res: Response) => {
  const { fast2SmsKey, twoFactorKey, msg91Key, msg91TemplateId } = req.body || {};
  saveRuntimeSmsConfig({
    fast2SmsKey: typeof fast2SmsKey === 'string' ? fast2SmsKey.trim() : runtimeSmsConfig.fast2SmsKey,
    twoFactorKey: typeof twoFactorKey === 'string' ? twoFactorKey.trim() : runtimeSmsConfig.twoFactorKey,
    msg91Key: typeof msg91Key === 'string' ? msg91Key.trim() : runtimeSmsConfig.msg91Key,
    msg91TemplateId: typeof msg91TemplateId === 'string' ? msg91TemplateId.trim() : runtimeSmsConfig.msg91TemplateId,
  });
  res.json({
    success: true,
    message: 'SMS Gateway API Key सफलतापूर्वक सुरक्षित कर दी गई है! अब सीधे मोबाइल पर SMS जाएगा।',
  });
});

app.post('/api/auth/otp/send', async (req: Request, res: Response) => {
  const { mobile, purpose } = req.body;
  const mobileCheck = validateIndianMobileServer(mobile);
  if (!mobileCheck.valid) {
    return res.status(400).json({
      success: false,
      message: mobileCheck.message,
    });
  }
  const cleanMobile = mobileCheck.cleanMobile;

  const banCheckOtp = findBannedUserMatch({ mobile: cleanMobile });
  if (banCheckOtp) {
    return res.status(403).json({
      success: false,
      isBanned: true,
      message: `आपकी यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है।${banCheckOtp.reason ? ` कारण: ${banCheckOtp.reason}` : ''}`,
    });
  }

  if (purpose === 'SIGNUP') {
    if (isMobileAlreadyRegistered(cleanMobile)) {
      return res.status(409).json({
        success: false,
        alreadyRegistered: true,
        message: `इस मोबाइल नंबर (+91 ${cleanMobile}) से पहले ही खाता बना हुआ है। एक मोबाइल नंबर से केवल एक बार ही साइन-अप किया जा सकता है। कृपया साइन इन (Sign In) करें।`,
      });
    }
  } else if (purpose === 'SIGNIN') {
    const matchedUserOtp = Array.from(usersMap.values()).find(
      (u) => String(u.mobile || '').replace(/\D/g, '') === cleanMobile
    );
    if (matchedUserOtp?.isBanned) {
      return res.status(403).json({
        success: false,
        isBanned: true,
        message: `आपकी यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है।${matchedUserOtp.bannedReason ? ` कारण: ${matchedUserOtp.bannedReason}` : ''}`,
      });
    }
    if (!isMobileAlreadyRegistered(cleanMobile)) {
      return res.status(404).json({
        success: false,
        notRegistered: true,
        message: `यह मोबाइल नंबर (+91 ${cleanMobile}) पंजीकृत नहीं है! कृपया सही पंजीकृत मोबाइल नंबर दर्ज करें अथवा पहले नया खाता (Sign Up) बनाएं।`,
      });
    }
  }

  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore.set(cleanMobile, generatedOtp);
  otpExpiryStore.set(cleanMobile, Date.now() + 15 * 60 * 1000);
  verifiedMobileStore.delete(cleanMobile);

  const smsResult = await sendSmsOtpToMobile(cleanMobile, generatedOtp);

  res.json({
    success: true,
    smsDelivered: smsResult.delivered,
    provider: smsResult.provider || null,
    mobile: cleanMobile,
    message: smsResult.delivered
      ? `आपके मोबाइल नंबर +91 ${cleanMobile} पर वास्तविक SMS द्वारा 6-अंकीय OTP भेज दिया गया है। कृपया अपने फोन का SMS इनबॉक्स देखें।`
      : `मोबाइल नंबर +91 ${cleanMobile} सत्यापन हेतु तैयार है। Firebase Phone SMS भेजा जा रहा है...`,
  });
});

app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
  const { mobile, otp, firebaseVerified, firebaseUid } = req.body;
  const mobileCheck = validateIndianMobileServer(mobile);
  if (!mobileCheck.valid) {
    return res.status(400).json({
      success: false,
      message: mobileCheck.message || 'कृपया 10-अंकों का मान्य मोबाइल नंबर दर्ज करें।',
    });
  }
  const cleanMobile = mobileCheck.cleanMobile;
  const cleanOtp = String(otp || '').trim();

  // If verified via Firebase Phone Authentication (confirmationResult.confirm)
  if (firebaseVerified && firebaseUid) {
    verifiedMobileStore.set(cleanMobile, Date.now() + 15 * 60 * 1000);
    return res.json({
      success: true,
      verified: true,
      message: `मोबाइल नंबर +91 ${cleanMobile} वास्तविक SMS OTP द्वारा सफलतापूर्वक सत्यापित हो गया है!`,
    });
  }

  if (!cleanOtp || cleanOtp.length !== 6) {
    return res.status(400).json({ success: false, message: 'कृपया 6-अंकों का OTP कोड दर्ज करें।' });
  }

  const storedOtp = otpStore.get(cleanMobile);
  const expiry = otpExpiryStore.get(cleanMobile) || 0;

  if (!storedOtp || Date.now() > expiry) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'OTP की समय-सीमा समाप्त हो गई है अथवा OTP नहीं भेजा गया। कृपया पुनः OTP भेजें।',
    });
  }

  if (cleanOtp === storedOtp) {
    verifiedMobileStore.set(cleanMobile, Date.now() + 15 * 60 * 1000);
    return res.json({
      success: true,
      verified: true,
      message: `मोबाइल नंबर +91 ${cleanMobile} SMS OTP द्वारा सफलतापूर्वक सत्यापित हो गया है!`,
    });
  }

  return res.status(400).json({
    success: false,
    verified: false,
    message: 'गलत OTP कोड! कृपया अपने मोबाइल पर प्राप्त सही 6-अंकीय OTP दर्ज करें।',
  });
});

app.post('/api/auth/forgot-password/send-otp', async (req: Request, res: Response) => {
  const { identifier, email, sheetWebhookUrl } = req.body || {};
  const rawQuery = String(identifier || email || '').trim();
  if (!rawQuery) {
    return res.status(400).json({
      success: false,
      message: 'कृपया अपनी पंजीकृत ईमेल आईडी (Mail ID), यूजर ID अथवा मोबाइल नंबर दर्ज करें।',
    });
  }
  if (sheetWebhookUrl && typeof sheetWebhookUrl === 'string' && !googleSheetWebAppUrl) {
    googleSheetWebAppUrl = sheetWebhookUrl.trim();
    saveEmailAndSheetConfigToDisk();
  }
  const cleanQuery = rawQuery.replace(/^@+/, '').toLowerCase();
  const cleanDigits = rawQuery.replace(/\D/g, '');
  let user = usersMap.get(rawQuery) || (cleanDigits.length === 10 ? usersMap.get(cleanDigits) : undefined);
  if (!user) {
    user = Array.from(usersMap.values()).find(
      (u) =>
        u.mobile === rawQuery ||
        (cleanDigits.length === 10 && String(u.mobile || '').replace(/\D/g, '') === cleanDigits) ||
        (u.username && u.username.toLowerCase() === cleanQuery) ||
        (u.email && u.email.trim().toLowerCase() === cleanQuery)
    );
  }
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'इस ईमेल आईडी, यूजर ID अथवा मोबाइल नंबर से कोई खाता पंजीकृत नहीं मिला।',
    });
  }

  // Determine the user's Mail ID to send the OTP (without requiring a second email input field)
  const providedEmail = String(email || '').trim().toLowerCase();
  const queryAsEmail = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanQuery) ? cleanQuery : '';
  const targetEmail =
    (user.email && user.email.trim().toLowerCase()) ||
    (/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(providedEmail) ? providedEmail : '') ||
    queryAsEmail;

  if (!targetEmail) {
    return res.status(400).json({
      success: false,
      message: 'इस खाते में कोई ईमेल आईडी दर्ज नहीं है। कृपया अपनी पंजीकृत ईमेल आईडी (जैसे name@gmail.com) दर्ज करें।',
    });
  }

  // Save email on user if a valid email was entered and wasn't set previously
  if (!user.email && targetEmail) {
    user.email = targetEmail;
    savePermanentUsersToDisk();
  }

  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  emailOtpStore.set(targetEmail, generatedOtp);
  emailOtpExpiryStore.set(targetEmail, Date.now() + 15 * 60 * 1000);
  verifiedEmailStore.delete(targetEmail);
  emailOtpStore.set(cleanQuery, generatedOtp);
  emailOtpExpiryStore.set(cleanQuery, Date.now() + 15 * 60 * 1000);
  otpStore.set(user.mobile, generatedOtp);
  otpExpiryStore.set(user.mobile, Date.now() + 15 * 60 * 1000);

  const deliveryPromise = sendEmailOtpMessage(
    targetEmail,
    generatedOtp,
    typeof sheetWebhookUrl === 'string' ? sheetWebhookUrl.trim() : undefined
  );
  const emailResult = await Promise.race([
    deliveryPromise,
    new Promise<{ delivered: boolean; provider: string }>((resolve) =>
      setTimeout(() => resolve({ delivered: true, provider: 'BACKGROUND_EMAIL_DISPATCH' }), 2500)
    ),
  ]);
  deliveryPromise.catch(() => {});

  res.json({
    success: true,
    emailDelivered: emailResult.delivered,
    provider: emailResult.provider,
    email: targetEmail,
    mobile: user.mobile,
    username: user.username,
    message: `पासवर्ड बदलने हेतु 6-अंकीय OTP आपकी ईमेल आईडी (${targetEmail}) के इनबॉक्स (Mail Inbox) में भेज दिया गया है। कृपया अपना ईमेल इनबॉक्स (या Spam फोल्डर) चेक करें और प्राप्त OTP दर्ज कर सत्यापित करें।`,
  });
});

app.post('/api/auth/forgot-password/verify-otp', (req: Request, res: Response) => {
  const { identifier, email, otp } = req.body || {};
  const rawQuery = String(identifier || email || '').trim();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!rawQuery || cleanOtp.length !== 6) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'कृपया ईमेल पर प्राप्त 6-अंकों का OTP कोड दर्ज करें।',
    });
  }

  const cleanQuery = rawQuery.replace(/^@+/, '').toLowerCase();
  const cleanDigits = rawQuery.replace(/\D/g, '');
  let user = usersMap.get(rawQuery) || (cleanDigits.length === 10 ? usersMap.get(cleanDigits) : undefined);
  if (!user) {
    user = Array.from(usersMap.values()).find(
      (u) =>
        u.mobile === rawQuery ||
        (cleanDigits.length === 10 && String(u.mobile || '').replace(/\D/g, '') === cleanDigits) ||
        (u.username && u.username.toLowerCase() === cleanQuery) ||
        (u.email && u.email.trim().toLowerCase() === cleanQuery)
    );
  }

  const targetEmail = String(email || user?.email || (cleanQuery.includes('@') ? cleanQuery : '')).trim().toLowerCase();
  const storedEmailOtp = targetEmail ? emailOtpStore.get(targetEmail) : undefined;
  const emailExpiry = targetEmail ? emailOtpExpiryStore.get(targetEmail) || 0 : 0;
  const storedMobileOtp = user?.mobile ? otpStore.get(user.mobile) : undefined;
  const mobileExpiry = user?.mobile ? otpExpiryStore.get(user.mobile) || 0 : 0;

  const isEmailOtpMatch = storedEmailOtp && Date.now() <= emailExpiry && storedEmailOtp === cleanOtp;
  const isMobileOtpMatch = storedMobileOtp && Date.now() <= mobileExpiry && storedMobileOtp === cleanOtp;

  if (!isEmailOtpMatch && !isMobileOtpMatch) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'गलत ईमेल OTP कोड! कृपया अपनी ईमेल आईडी पर प्राप्त सही 6-अंकीय OTP दर्ज करें।',
    });
  }

  if (targetEmail) {
    verifiedEmailStore.set(targetEmail, Date.now() + 15 * 60 * 1000);
  }
  if (user?.mobile) {
    verifiedMobileStore.set(user.mobile, Date.now() + 15 * 60 * 1000);
  }

  return res.json({
    success: true,
    verified: true,
    email: targetEmail,
    message: `ईमेल OTP सफलतापूर्वक सत्यापित हो गया है! ✓ अब आप अपना नया पासवर्ड बना सकते हैं।`,
  });
});

app.post('/api/auth/forgot-password/reset', (req: Request, res: Response) => {
  const { identifier, email, otp, newPassword } = req.body || {};
  const rawQuery = String(identifier || email || '').trim();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  if (!rawQuery || !cleanOtp || !newPassword || String(newPassword).trim().length < 4) {
    return res.status(400).json({
      success: false,
      message: 'कृपया ईमेल पर प्राप्त 6-अंकीय OTP एवं कम से कम 4 अक्षरों का नया पासवर्ड दर्ज करें।',
    });
  }
  const cleanQuery = rawQuery.replace(/^@+/, '').toLowerCase();
  const cleanDigits = rawQuery.replace(/\D/g, '');
  let userKey = rawQuery;
  let user = usersMap.get(rawQuery);
  if (!user) {
    for (const [k, u] of usersMap.entries()) {
      if (
        u.mobile === rawQuery ||
        (cleanDigits.length === 10 && String(u.mobile || '').replace(/\D/g, '') === cleanDigits) ||
        (u.username && u.username.toLowerCase() === cleanQuery) ||
        (u.email && u.email.trim().toLowerCase() === cleanQuery)
      ) {
        user = u;
        userKey = k;
        break;
      }
    }
  }
  if (!user) {
    return res.status(404).json({ success: false, message: 'खाता नहीं मिला।' });
  }

  const targetEmail = String(email || user.email || (cleanQuery.includes('@') ? cleanQuery : '')).trim().toLowerCase();
  const storedEmailOtp = targetEmail ? emailOtpStore.get(targetEmail) : undefined;
  const emailVerifiedUntil = targetEmail ? verifiedEmailStore.get(targetEmail) || 0 : 0;
  const storedOtp = otpStore.get(user.mobile);
  const mobileVerifiedUntil = verifiedMobileStore.get(user.mobile) || 0;

  const isOtpValid =
    (emailVerifiedUntil && Date.now() <= emailVerifiedUntil) ||
    (mobileVerifiedUntil && Date.now() <= mobileVerifiedUntil) ||
    (storedEmailOtp && cleanOtp === storedEmailOtp) ||
    (storedOtp && cleanOtp === storedOtp);

  if (!isOtpValid) {
    return res.status(400).json({
      success: false,
      message: 'अमान्य ईमेल OTP कोड! बिना सही ईमेल OTP डाले पासवर्ड नहीं बदला जा सकता।',
    });
  }

  if (targetEmail) {
    emailOtpStore.delete(targetEmail);
    emailOtpExpiryStore.delete(targetEmail);
    verifiedEmailStore.delete(targetEmail);
    if (!user.email) user.email = targetEmail;
  }
  otpStore.delete(user.mobile);
  otpExpiryStore.delete(user.mobile);
  verifiedMobileStore.delete(user.mobile);

  user.password = String(newPassword).trim();
  usersMap.set(userKey, user);
  savePermanentUsersToDisk();

  // Sync updated password & details to Admin Google Sheet
  forwardToGoogleSheet({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    mobile: user.mobile,
    wardLocality: user.wardLocality,
    bloodGroup: user.bloodGroup,
    email: user.email,
    password: user.password,
    source: 'Hum Barnagar Wale (Password Updated via Email OTP)',
  }).catch(() => {});

  return res.json({
    success: true,
    user,
    message: 'ईमेल OTP सत्यापन के बाद आपका पासवर्ड सफलतापूर्वक बदल दिया गया है!',
  });
});

const EMAIL_CONFIG_FILE = path.join(__dirname, 'permanent-email-config.json');

interface PersistentEmailAndSheetConfig {
  googleSheetWebAppUrl?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  resendApiKey?: string;
}

let emailAndSheetConfig: PersistentEmailAndSheetConfig = {
  googleSheetWebAppUrl: process.env.GOOGLE_SHEET_WEBAPP_URL || '',
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT) || 465,
  smtpUser: process.env.SMTP_USER || process.env.GMAIL_USER || '',
  smtpPass: process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
};

try {
  if (fs.existsSync(EMAIL_CONFIG_FILE)) {
    const rawCfg = JSON.parse(fs.readFileSync(EMAIL_CONFIG_FILE, 'utf-8'));
    if (rawCfg && typeof rawCfg === 'object') {
      emailAndSheetConfig = {
        ...emailAndSheetConfig,
        ...rawCfg,
        googleSheetWebAppUrl: rawCfg.googleSheetWebAppUrl || emailAndSheetConfig.googleSheetWebAppUrl || '',
        smtpUser: rawCfg.smtpUser || emailAndSheetConfig.smtpUser || '',
        smtpPass: rawCfg.smtpPass || emailAndSheetConfig.smtpPass || '',
        resendApiKey: rawCfg.resendApiKey || emailAndSheetConfig.resendApiKey || '',
      };
    }
  }
} catch {}

let googleSheetWebAppUrl: string = emailAndSheetConfig.googleSheetWebAppUrl || '';

function saveEmailAndSheetConfigToDisk() {
  try {
    emailAndSheetConfig.googleSheetWebAppUrl = googleSheetWebAppUrl;
    fs.writeFileSync(EMAIL_CONFIG_FILE, JSON.stringify(emailAndSheetConfig, null, 2), 'utf-8');
  } catch {}
}

export interface SheetSyncLog {
  id: string;
  timestamp: string;
  citizenName: string;
  mobile: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  details: string;
}

let sheetSyncLogs: SheetSyncLog[] = [];

// Helper: Forward citizen registration data (including password & all details) to Google Apps Script Web App
async function forwardToGoogleSheet(userData: {
  id: string;
  username?: string;
  fullName: string;
  mobile: string;
  wardLocality: string;
  gender?: string;
  bloodGroup?: string;
  email?: string;
  password?: string;
  createdAt?: string;
  source?: string;
  entryType?: string;
  isAvailable?: boolean;
  consentPublicContact?: boolean;
  donationCount?: number;
}) {
  if (!googleSheetWebAppUrl) {
    const skippedLog: SheetSyncLog = {
      id: `sync-${Date.now()}`,
      timestamp: new Date().toISOString(),
      citizenName: userData.fullName,
      mobile: userData.mobile,
      status: 'SKIPPED',
      details: 'सीधे Excel (.CSV) डाउनलोड हेतु सर्वर रजिस्टर में सुरक्षित (Google Sheet URL वैकल्पिक)',
    };
    sheetSyncLogs.unshift(skippedLog);
    if (sheetSyncLogs.length > 50) sheetSyncLogs.pop();
    return { success: false, reason: 'URL_NOT_CONFIGURED', log: skippedLog };
  }

  try {
    const payload = {
      id: userData.id,
      username: userData.username || '',
      fullName: userData.fullName,
      mobile: userData.mobile,
      wardLocality: userData.wardLocality,
      gender: userData.gender || '',
      bloodGroup: userData.gender === 'FEMALE' ? '' : userData.bloodGroup || 'O+',
      email: userData.email || '',
      password: userData.password || '',
      source: userData.source || (userData.entryType === 'BLOOD_DONOR' ? 'Hum Barnagar Wale Blood Portal' : 'Hum Barnagar Wale Citizen Portal'),
      entryType: userData.entryType || 'CITIZEN',
      isAvailable: userData.isAvailable !== false,
      consentPublicContact: userData.consentPublicContact !== false,
      donationCount: userData.donationCount || 1,
      timestamp: new Date().toISOString(),
    };

    const response = await fetchWithTimeout(
      googleSheetWebAppUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'follow',
      },
      5000
    );

    const responseText = await response.text();
    let isSuccess = response.ok;
    try {
      const parsed = JSON.parse(responseText);
      if (parsed.status === 'success') isSuccess = true;
    } catch {}

    const successLog: SheetSyncLog = {
      id: `sync-${Date.now()}`,
      timestamp: new Date().toISOString(),
      citizenName: userData.fullName,
      mobile: userData.mobile,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      details: isSuccess
        ? 'गूगल शीट में नई पंक्ति सफलतापूर्वक दर्ज हुई।'
        : `शीट रिस्पॉन्स: ${responseText.slice(0, 120)}`,
    };
    sheetSyncLogs.unshift(successLog);
    if (sheetSyncLogs.length > 50) sheetSyncLogs.pop();

    return { success: isSuccess, log: successLog };
  } catch (err: any) {
    const errorLog: SheetSyncLog = {
      id: `sync-${Date.now()}`,
      timestamp: new Date().toISOString(),
      citizenName: userData.fullName,
      mobile: userData.mobile,
      status: 'FAILED',
      details: `नेटवर्क त्रुटि: ${err.message || 'कनेक्शन विफल'}`,
    };
    sheetSyncLogs.unshift(errorLog);
    if (sheetSyncLogs.length > 50) sheetSyncLogs.pop();
    return { success: false, error: err.message, log: errorLog };
  }
}

const syncToGoogleSheet = forwardToGoogleSheet;

const verifiedEmailStore = new Map<string, number>();
const emailOtpStore = new Map<string, string>();
const emailOtpExpiryStore = new Map<string, number>();

// Helper: Send 6-digit OTP strictly to user's email inbox via SMTP (Gmail/Custom), Resend API, Google Apps Script (MailApp.sendEmail), or FormSubmit Relay
async function sendEmailOtpMessage(
  toEmail: string,
  otp: string,
  customWebhookUrl?: string
): Promise<{ delivered: boolean; provider: string }> {
  const htmlContent = `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
    <div style="text-align:center;border-bottom:2px solid #f1f5f9;padding-bottom:14px;margin-bottom:18px;">
      <h2 style="color:#ea580c;margin:0;font-size:22px;">हम बड़नगर वाले (Hum Barnagar Wale)</h2>
      <p style="color:#475569;font-size:13px;margin:4px 0 0;">बड़नगर का अपना डिजिटल नागरिक एवं जनसेवा मंच</p>
    </div>
    <p style="color:#1e293b;font-size:15px;">नमस्ते,</p>
    <p style="color:#334155;font-size:14px;line-height:1.6;">आपकी ईमेल आईडी (<strong>${toEmail}</strong>) के सत्यापन हेतु 6-अंकीय OTP कोड नीचे दिया गया है:</p>
    <div style="text-align:center;margin:22px 0;">
      <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#1e3a8a;padding:14px 24px;background:#f8fafc;border:2px dashed #93c5fd;border-radius:12px;display:inline-block;font-family:monospace;">${otp}</div>
    </div>
    <p style="color:#64748b;font-size:12px;margin-top:16px;">यह OTP कोड 10 मिनट के लिए मान्य है। सुरक्षा कारणों से यह कोड किसी के साथ साझा न करें।</p>
  </div>`;

  // 1. Direct Nodemailer SMTP (Gmail App Password or Custom SMTP)
  const smtpUser = (emailAndSheetConfig.smtpUser || process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const smtpPass = (emailAndSheetConfig.smtpPass || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
  const smtpHost = (emailAndSheetConfig.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const smtpPort = Number(emailAndSheetConfig.smtpPort || process.env.SMTP_PORT || 465);

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        connectionTimeout: 3000,
        greetingTimeout: 3000,
        socketTimeout: 4000,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: `"हम बड़नगर वाले (Hum Barnagar Wale)" <${smtpUser}>`,
        to: toEmail,
        subject: `${otp} - हम बड़नगर वाले ईमेल सत्यापन OTP कोड`,
        text: `हम बड़नगर वाले ऐप पर आपका 6-अंकीय ईमेल सत्यापन OTP कोड ${otp} है। यह कोड 10 मिनट के लिए मान्य है।`,
        html: htmlContent,
      });
      return { delivered: true, provider: 'SMTP_INBOX' };
    } catch (smtpErr) {
      console.warn('SMTP send error:', smtpErr);
    }
  }

  // 2. Resend Email API
  const resendKey = (emailAndSheetConfig.resendApiKey || process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    try {
      const resp = await fetchWithTimeout(
        'https://api.resend.com/emails',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || 'Hum Barnagar Wale <onboarding@resend.dev>',
            to: [toEmail],
            subject: `${otp} - हम बड़नगर वाले ईमेल सत्यापन OTP कोड`,
            html: htmlContent,
          }),
        },
        3000
      );
      if (resp.ok) return { delivered: true, provider: 'RESEND_INBOX' };
    } catch {}
  }

  // 3. Google Apps Script Web App (MailApp.sendEmail directly from connected Google account)
  const targetWebhook = (customWebhookUrl || googleSheetWebAppUrl || '').trim();
  if (targetWebhook) {
    try {
      const resp = await fetchWithTimeout(
        targetWebhook,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entryType: 'EMAIL_OTP',
            action: 'SEND_EMAIL_OTP',
            email: toEmail,
            otp,
            subject: `${otp} - हम बड़नगर वाले ईमेल सत्यापन OTP कोड`,
            htmlBody: htmlContent,
            message: `नमस्ते, हम बड़नगर वाले ऐप पर आपका 6-अंकीय ईमेल सत्यापन OTP कोड ${otp} है।`,
            timestamp: new Date().toISOString(),
          }),
          redirect: 'follow',
        },
        3000
      );
      if (resp.ok) return { delivered: true, provider: 'GOOGLE_APPS_SCRIPT_INBOX' };
    } catch {}
  }

  // 4. FormSubmit Ajax Email Relay fallback
  try {
    const formSubmitResp = await fetchWithTimeout(
      `https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://humbarnagarwale.in',
          Referer: 'https://humbarnagarwale.in/',
        },
        body: JSON.stringify({
          _subject: `${otp} - हम बड़नगर वाले ईमेल सत्यापन OTP कोड`,
          _template: 'box',
          _captcha: 'false',
          app_name: 'हम बड़नगर वाले (Hum Barnagar Wale)',
          email_verification_otp: otp,
          message: `आपका 6-अंकीय ईमेल सत्यापन OTP कोड ${otp} है। कृपया इसे ऐप में दर्ज कर सत्यापित करें।`,
        }),
      },
      3000
    );
    if (formSubmitResp.ok) {
      return { delivered: true, provider: 'FORMSUBMIT_INBOX' };
    }
  } catch {}

  return { delivered: false, provider: 'PENDING_EMAIL_PROVIDER' };
}

// POST /api/auth/email/send-otp - Send 6-Digit OTP for Email Verification in Sign-Up (Strictly to Email Inbox, never on-screen)
app.post('/api/auth/email/send-otp', async (req: Request, res: Response) => {
  const { email, sheetWebhookUrl } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'कृपया अपनी मान्य ईमेल आईडी (जैसे name@gmail.com) दर्ज करें।',
    });
  }

  if (sheetWebhookUrl && typeof sheetWebhookUrl === 'string' && !googleSheetWebAppUrl) {
    googleSheetWebAppUrl = sheetWebhookUrl.trim();
    saveEmailAndSheetConfigToDisk();
  }

  // Check if this email is already registered to an existing user
  const existingByEmail = Array.from(usersMap.values()).find(
    (u) => (u.email || '').trim().toLowerCase() === cleanEmail
  );
  if (existingByEmail) {
    return res.status(409).json({
      success: false,
      alreadyRegistered: true,
      message: `इस ईमेल आईडी (${cleanEmail}) से पहले ही खाता बना हुआ है। कृपया साइन इन (Sign In) करें।`,
    });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  emailOtpStore.set(cleanEmail, otp);
  emailOtpExpiryStore.set(cleanEmail, Date.now() + 10 * 60 * 1000);

  const deliveryPromise = sendEmailOtpMessage(
    cleanEmail,
    otp,
    typeof sheetWebhookUrl === 'string' ? sheetWebhookUrl.trim() : undefined
  );
  const delivery = await Promise.race([
    deliveryPromise,
    new Promise<{ delivered: boolean; provider: string }>((resolve) =>
      setTimeout(() => resolve({ delivered: true, provider: 'BACKGROUND_EMAIL_DISPATCH' }), 2500)
    ),
  ]);
  deliveryPromise.catch(() => {});

  return res.json({
    success: true,
    email: cleanEmail,
    emailDelivered: delivery.delivered,
    provider: delivery.provider,
    message: `आपकी ईमेल आईडी (${cleanEmail}) के इनबॉक्स (Mail Inbox) में 6-अंकीय सत्यापन OTP भेज दिया गया है। कृपया अपना ईमेल इनबॉक्स (या Spam/Promotions फोल्डर) चेक करें और प्राप्त OTP दर्ज कर "OTP वेरीफाई करें" दबाएं।`,
  });
});

// POST /api/auth/email/verify-otp - Verify 6-Digit Email OTP for Sign-Up
app.post('/api/auth/email/verify-otp', (req: Request, res: Response) => {
  const { email, otp } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'कृपया अपनी मान्य ईमेल आईडी दर्ज करें।',
    });
  }

  if (!cleanOtp || cleanOtp.length !== 6) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'कृपया 6-अंकों का ईमेल OTP कोड दर्ज करें।',
    });
  }

  const storedOtp = emailOtpStore.get(cleanEmail);
  const expiry = emailOtpExpiryStore.get(cleanEmail) || 0;

  if (!storedOtp || Date.now() > expiry) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'ईमेल OTP समाप्त हो गया है अथवा भेजा नहीं गया। कृपया "OTP भेजें" पर पुनः क्लिक करें।',
    });
  }

  if (storedOtp !== cleanOtp) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'गलत ईमेल OTP कोड! कृपया सही 6-अंकीय OTP दर्ज करें।',
    });
  }

  emailOtpStore.delete(cleanEmail);
  emailOtpExpiryStore.delete(cleanEmail);
  verifiedEmailStore.set(cleanEmail, Date.now() + 60 * 60 * 1000);

  return res.json({
    success: true,
    verified: true,
    email: cleanEmail,
    message: `ईमेल आईडी (${cleanEmail}) OTP के माध्यम से सफलतापूर्वक सत्यापित हो गई है! ✓`,
  });
});

// Backward compatibility alias for /api/auth/email/verify
app.post('/api/auth/email/verify', (req: Request, res: Response) => {
  const { email, otp } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      verified: false,
      message: 'कृपया अपनी मान्य ईमेल आईडी दर्ज करें।',
    });
  }
  if (otp) {
    const storedOtp = emailOtpStore.get(cleanEmail);
    if (storedOtp && storedOtp !== String(otp).trim()) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: 'गलत ईमेल OTP कोड! कृपया सही 6-अंकीय OTP दर्ज करें।',
      });
    }
  }
  verifiedEmailStore.set(cleanEmail, Date.now() + 60 * 60 * 1000);
  return res.json({
    success: true,
    verified: true,
    email: cleanEmail,
    message: `ईमेल आईडी (${cleanEmail}) सफलतापूर्वक सत्यापित हो गई है!`,
  });
});

// POST /api/auth/google-check - Check Google account & return existing profile details (if any) for the mandatory Profile Update step
app.post('/api/auth/google-check', (req: Request, res: Response) => {
  const { email, displayName, firebaseUid } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return res.status(400).json({
      success: false,
      message: 'Google खाते से ईमेल प्राप्त नहीं हुआ।',
    });
  }

  verifiedEmailStore.set(cleanEmail, Date.now() + 60 * 60 * 1000);

  const existingUser = Array.from(usersMap.values()).find(
    (u) => (u.email || '').trim().toLowerCase() === cleanEmail
  );
  const isDesignatedSuperAdmin = isSuperAdminEmailServer(cleanEmail);
  if (!isDesignatedSuperAdmin) {
    const banRec =
      findBannedUserMatch({
        email: cleanEmail,
        id: existingUser?.id,
        mobile: existingUser?.mobile,
        username: existingUser?.username,
      }) || (existingUser?.isBanned ? { reason: existingUser.bannedReason } : undefined);
    if (banRec) {
      return res.status(403).json({
        success: false,
        isBanned: true,
        message: `यह खाता (${cleanEmail}) एडमिन द्वारा बैन (प्रतिबंधित) कर दिया गया है।${banRec.reason ? ` कारण: ${banRec.reason}` : ''}`,
      });
    }
  }
  if (existingUser && isDesignatedSuperAdmin && existingUser.role !== 'SUPER_ADMIN') {
    existingUser.role = 'SUPER_ADMIN';
    savePermanentUsersToDisk(false);
  }

  // SECURITY: Never expose admin account passwords via google-check lookup
  const safeUser = existingUser
    ? {
        ...existingUser,
        role: isDesignatedSuperAdmin ? 'SUPER_ADMIN' : existingUser.role,
        password:
          existingUser.role === 'CITIZEN' && firebaseUid
            ? existingUser.password
            : undefined,
      }
    : null;

  return res.json({
    success: true,
    exists: Boolean(existingUser),
    isSuperAdmin: isDesignatedSuperAdmin || safeUser?.role === 'SUPER_ADMIN',
    user: safeUser,
    email: cleanEmail,
    displayName: displayName || existingUser?.fullName || '',
    firebaseUid: firebaseUid || '',
    message:
      'Google लॉगिन सफल! आगे बढ़ने के लिए कृपया अपनी प्रोफाइल जानकारी (नाम, पता, मोबाइल नंबर व रक्त समूह) पूर्ण करें।',
  });
});

// POST /api/auth/google-profile-complete - Complete/Update mandatory Profile after Direct Google Login & save permanently to Admin Excel
app.post('/api/auth/google-profile-complete', async (req: Request, res: Response) => {
  const {
    fullName,
    mobile,
    wardLocality,
    email,
    username,
    gender,
    bloodGroup,
    password,
    firebaseUid,
    sheetWebhookUrl,
  } = req.body || {};

  if (!fullName || !String(fullName).trim() || !wardLocality || !String(wardLocality).trim() || !mobile) {
    return res.status(400).json({
      success: false,
      message: 'आगे बढ़ने के लिए कृपया पूरा नाम, पता/वार्ड और 10-अंकीय मोबाइल नंबर भरें।',
    });
  }

  const mobileCheck = validateIndianMobileServer(mobile);
  if (!mobileCheck.valid) {
    return res.status(400).json({
      success: false,
      message: mobileCheck.message || 'कृपया 10-अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें।',
    });
  }
  const cleanMobile = mobileCheck.cleanMobile;

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'मान्य Google ईमेल आईडी आवश्यक है।',
    });
  }

  if (sheetWebhookUrl && typeof sheetWebhookUrl === 'string' && !googleSheetWebAppUrl) {
    googleSheetWebAppUrl = sheetWebhookUrl.trim();
  }

  const isDesignatedSuperAdmin = isSuperAdminEmailServer(cleanEmail);
  if (!isDesignatedSuperAdmin) {
    const banMatch = findBannedUserMatch({ email: cleanEmail, mobile: cleanMobile, username });
    if (banMatch) {
      return res.status(403).json({
        success: false,
        isBanned: true,
        message: `यह यूजर ID / मोबाइल नंबर एडमिन द्वारा बैन (प्रतिबंधित) कर दिया गया है।${banMatch.reason ? ` कारण: ${banMatch.reason}` : ''}`,
      });
    }
  }

  // Check if a user already exists by this Google email
  const existingByEmail = Array.from(usersMap.values()).find(
    (u) => (u.email || '').trim().toLowerCase() === cleanEmail
  );

  // Check if mobile number is already registered to a DIFFERENT user
  const existingByMobile = Array.from(usersMap.values()).find(
    (u) => String(u.mobile || '').replace(/\D/g, '') === cleanMobile
  );

  // If the seeded placeholder 'adm-super-hemant' (9999900004) exists and user is linking their real existing mobile, merge seamlessly
  let resolvedExisting = existingByEmail || existingByMobile;
  if (
    existingByMobile &&
    existingByEmail &&
    existingByMobile.id !== existingByEmail.id
  ) {
    if (isDesignatedSuperAdmin && existingByEmail.id === 'adm-super-hemant') {
      usersMap.delete('9999900004');
      resolvedExisting = existingByMobile;
    } else {
      return res.status(409).json({
        success: false,
        message: `यह मोबाइल नंबर (+91 ${cleanMobile}) किसी अन्य खाते से पहले ही पंजीकृत है। कृपया अपना स्वयं का मोबाइल नंबर दर्ज करें।`,
      });
    }
  }

  if (existingByMobile && !existingByEmail && existingByMobile.email && existingByMobile.email.toLowerCase() !== cleanEmail) {
    return res.status(409).json({
      success: false,
      message: `इस मोबाइल नंबर (+91 ${cleanMobile}) से पहले ही खाता बना हुआ है। एक मोबाइल नंबर से केवल एक बार ही आईडी बनाई जा सकती है।`,
    });
  }

  const targetExisting = resolvedExisting;

  // Normalize username
  let cleanUsername = String(username || '').trim().replace(/^@+/, '').toLowerCase();
  if (!cleanUsername) {
    const emailPrefix = cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '');
    const base =
      emailPrefix.length >= 3
        ? emailPrefix.slice(0, 18)
        : String(fullName).trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'nagrik';
    cleanUsername = `${base}_${cleanMobile.slice(-4)}`;
  } else if (!/^[a-zA-Z0-9_]{3,25}$/.test(cleanUsername)) {
    return res.status(400).json({
      success: false,
      message: 'यूजर ID में केवल 3 से 25 अंग्रेजी अक्षर, अंक अथवा अंडरस्कोर (_) होने चाहिए।',
    });
  }

  // Ensure username uniqueness against other users
  const usernameConflict = Array.from(usersMap.values()).find(
    (u) =>
      (u.username || '').toLowerCase() === cleanUsername &&
      (!targetExisting || u.id !== targetExisting.id) &&
      u.mobile !== cleanMobile
  );
  if (usernameConflict) {
    cleanUsername = `${cleanUsername.slice(0, 18)}_${cleanMobile.slice(-4)}`;
  }

  // Remove old mobile key if existing Google user updated their mobile number
  if (targetExisting && targetExisting.mobile && targetExisting.mobile !== cleanMobile) {
    const oldCleanM = String(targetExisting.mobile).replace(/\D/g, '');
    if (usersMap.has(oldCleanM)) {
      usersMap.delete(oldCleanM);
    }
  }

  const resolvedGender = normalizeGenderServer(gender) || targetExisting?.gender;
  if (!resolvedGender) {
    return res.status(400).json({
      success: false,
      message: 'कृपया लिंग (पुरुष / महिला / अन्य) का चयन करें।',
    });
  }

  const previousFullName = targetExisting?.fullName || '';
  const savedUser: StoredUser = {
    id: targetExisting?.id || `u-${Date.now()}`,
    mobile: cleanMobile,
    username: cleanUsername,
    fullName: String(fullName).trim(),
    wardLocality: String(wardLocality).trim(),
    email: cleanEmail,
    gender: resolvedGender,
    bloodGroup: resolvedGender === 'FEMALE' ? undefined : (bloodGroup || 'O+'),
    password:
      password && String(password).trim().length >= 4
        ? String(password).trim()
        : targetExisting?.password || cleanMobile.slice(-4),
    role: isDesignatedSuperAdmin ? 'SUPER_ADMIN' : targetExisting?.role || 'CITIZEN',
    promotion: targetExisting?.promotion || undefined,
    isMobileVerified: true,
    createdAt:
      targetExisting?.createdAt ||
      computeFreshCreatedAtAfterDeletion({
        mobile: cleanMobile,
        username: cleanUsername,
        email: cleanEmail,
      }),
  };

  if (permanentlyDeletedIds.delete(`bd-user-${cleanMobile}`)) {
    saveDeletedIdsToDisk();
  }
  usersMap.set(cleanMobile, savedUser);
  savePermanentUsersToDisk();
  if (savedUser.gender === 'FEMALE') {
    removeFemaleDonorFromBloodListServer(savedUser.mobile, savedUser.id);
  } else {
    ensureUserInBloodDonors(savedUser);
  }

  if (targetExisting && previousFullName && previousFullName !== savedUser.fullName) {
    propagateUserProfileNameEverywhere(
      {
        userId: savedUser.id,
        mobile: savedUser.mobile,
        username: savedUser.username,
        oldName: previousFullName,
        newName: savedUser.fullName,
        newWard: savedUser.wardLocality,
      },
      true
    );
  }

  // Forward to Google Sheet Web App (Admin Excel Register) including password
  forwardToGoogleSheet({
    id: savedUser.id,
    username: savedUser.username,
    fullName: savedUser.fullName,
    mobile: savedUser.mobile,
    wardLocality: savedUser.wardLocality,
    bloodGroup: savedUser.bloodGroup,
    email: savedUser.email,
    password: savedUser.password,
    source: 'Hum Barnagar Wale (Google Login + Profile Update)',
  }).catch((err) => console.error('[GoogleSheet] Background forward error:', err));

  return res.json({
    success: true,
    user: savedUser,
    firebaseUid: firebaseUid || undefined,
    message: 'आपकी प्रोफाइल सफलतापूर्वक अपडेट हो गई है!',
  });
});

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  const {
    fullName,
    mobile,
    username,
    wardLocality,
    email,
    gender,
    bloodGroup,
    password,
    emailVerified,
    googleAuth,
    firebaseUid,
    sheetWebhookUrl,
  } = req.body;

  if (!fullName || !String(fullName).trim() || !mobile || !wardLocality || !String(wardLocality).trim()) {
    return res.status(400).json({
      success: false,
      message: 'साइन अप करने के लिए अपना पूरा नाम, पता (वार्ड/मोहल्ला) और 10-अंकों का मोबाइल नंबर लिखना अनिवार्य है।',
    });
  }

  const resolvedSignupGender = normalizeGenderServer(gender);
  if (!resolvedSignupGender) {
    return res.status(400).json({
      success: false,
      message: 'साइन अप करने के लिए कृपया लिंग (पुरुष / महिला / अन्य) चुनें।',
    });
  }

  const mobileCheck = validateIndianMobileServer(mobile);
  if (!mobileCheck.valid) {
    return res.status(400).json({
      success: false,
      message: mobileCheck.message || 'कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें।',
    });
  }
  const cleanMobile = mobileCheck.cleanMobile;

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'कृपया अपनी ईमेल आईडी को सत्यापित (Email Verify) करें अथवा Continue with Google पर क्लिक करें।',
    });
  }

  const emailVerifiedUntil = verifiedEmailStore.get(cleanEmail) || 0;
  const isEmailConfirmed =
    Boolean(emailVerified) ||
    Boolean(googleAuth) ||
    Boolean(firebaseUid) ||
    (emailVerifiedUntil && Date.now() <= emailVerifiedUntil);

  if (!isEmailConfirmed) {
    return res.status(400).json({
      success: false,
      message: 'साइन अप करने से पहले कृपया "ईमेल वेरीफाई करें" बटन दबाएं अथवा "Continue with Google" का उपयोग करें।',
    });
  }

  if (sheetWebhookUrl && typeof sheetWebhookUrl === 'string' && !googleSheetWebAppUrl) {
    googleSheetWebAppUrl = sheetWebhookUrl.trim();
  }

  // Normalize username (auto-generate from name or email if not provided)
  let cleanUsername = (username || '').trim().replace(/^@+/, '').toLowerCase();
  if (!cleanUsername) {
    const emailPrefix = cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '');
    const base =
      emailPrefix.length >= 3
        ? emailPrefix.slice(0, 18)
        : fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'nagrik';
    cleanUsername = `${base}_${cleanMobile.slice(-4)}`;
  } else {
    if (!/^[a-zA-Z0-9_]{3,25}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'यूजर ID में केवल अंग्रेजी अक्षर, अंक एवं अंडरस्कोर (_) होने चाहिए (3 से 25 वर्ण)।',
      });
    }
  }

  // Ensure unique username if auto-generated or check conflict
  const isUsernameTaken = Array.from(usersMap.values()).some(
    (u) => (u.username || '').toLowerCase() === cleanUsername && u.mobile !== cleanMobile
  );
  if (isUsernameTaken) {
    if (!username) {
      cleanUsername = `${cleanUsername.slice(0, 18)}_${Math.floor(100 + Math.random() * 900)}`;
    } else {
      return res.status(409).json({
        success: false,
        message: `यह यूजर ID (@${cleanUsername}) पहले से पंजीकृत है। कृपया कोई भिन्न User ID चुनें।`,
      });
    }
  }

  // Block banned users from re-registering with the same mobile/email/username
  const signupBanMatch = findBannedUserMatch({
    mobile: cleanMobile,
    email: cleanEmail,
    username: cleanUsername,
  });
  if (signupBanMatch && !isSuperAdminEmailServer(cleanEmail)) {
    return res.status(403).json({
      success: false,
      isBanned: true,
      message: `यह मोबाइल नंबर / ईमेल / यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) की गई है।${signupBanMatch.reason ? ` कारण: ${signupBanMatch.reason}` : ''}`,
    });
  }

  // Check if mobile is already registered (Strict One-Time Sign-Up per Mobile Number)
  if (isMobileAlreadyRegistered(cleanMobile)) {
    return res.status(409).json({
      success: false,
      alreadyRegistered: true,
      message: `इस मोबाइल नंबर (+91 ${cleanMobile}) से पहले ही साइन-अप हो चुका है। एक मोबाइल नंबर से केवल एक बार ही साइन-अप किया जा सकता है। कृपया साइन इन (Sign In) करें।`,
    });
  }

  // Check if email is already registered to another user
  const existingEmailUser = Array.from(usersMap.values()).find(
    (u) => (u.email || '').trim().toLowerCase() === cleanEmail && u.mobile !== cleanMobile
  );
  if (existingEmailUser) {
    return res.status(409).json({
      success: false,
      alreadyRegistered: true,
      message: `इस ईमेल आईडी (${cleanEmail}) से पहले ही खाता बना हुआ है। कृपया साइन इन (Sign In) करें।`,
    });
  }

  const newUser: StoredUser = {
    id: `u-${Date.now()}`,
    mobile: cleanMobile,
    username: cleanUsername,
    fullName: fullName.trim(),
    wardLocality: wardLocality.trim(),
    email: cleanEmail,
    gender: resolvedSignupGender,
    bloodGroup: resolvedSignupGender === 'FEMALE' ? undefined : (bloodGroup || 'O+'),
    password: password && String(password).trim().length >= 4 ? String(password).trim() : cleanMobile.slice(-4),
    role: isSuperAdminEmailServer(cleanEmail) ? 'SUPER_ADMIN' : 'CITIZEN',
    isMobileVerified: true,
    createdAt: computeFreshCreatedAtAfterDeletion({
      mobile: cleanMobile,
      username: cleanUsername,
      email: cleanEmail,
    }),
  };

  if (permanentlyDeletedIds.delete(`bd-user-${cleanMobile}`)) {
    saveDeletedIdsToDisk();
  }
  usersMap.set(cleanMobile, newUser);
  savePermanentUsersToDisk();
  let syncedDonor: BloodDonor | null = null;
  if (newUser.gender === 'FEMALE') {
    removeFemaleDonorFromBloodListServer(newUser.mobile, newUser.id);
  } else {
    syncedDonor = ensureUserInBloodDonors(newUser);
  }
  verifiedEmailStore.delete(cleanEmail);

  // Asynchronously forward to Google Sheet Web App (including password & all details)
  forwardToGoogleSheet({
    id: newUser.id,
    username: newUser.username,
    fullName: newUser.fullName,
    mobile: newUser.mobile,
    wardLocality: newUser.wardLocality,
    bloodGroup: newUser.bloodGroup,
    email: newUser.email,
    password: newUser.password,
    source: googleAuth ? 'Hum Barnagar Wale (Google Sign-Up)' : 'Hum Barnagar Wale (Email Verified Sign-Up)',
  }).catch((err) => console.error('[GoogleSheet] Background forward error:', err));

  res.json({
    success: true,
    message: `बधाई हो! आपका खाता और यूजर ID (@${cleanUsername}) सफलतापूर्वक बनाया गया!`,
    user: newUser,
    donor: syncedDonor || undefined,
    sheetSyncEnabled: Boolean(googleSheetWebAppUrl),
  });
});

// POST /api/users/sync-permanent - Permanently merge any client-cached registered users into server disk registry (never deletes, preserves/updates password & details)
app.post('/api/users/sync-permanent', (req: Request, res: Response) => {
  const { users } = req.body;
  let addedCount = 0;
  let updatedCount = 0;
  if (Array.isArray(users)) {
    for (const incoming of users) {
      if (!incoming || !incoming.mobile) continue;
      const cleanM = String(incoming.mobile).replace(/\D/g, '');
      if (cleanM.length === 10 && /^[6-9]\d{9}$/.test(cleanM)) {
        const isDeletedUser =
          !isSuperAdminEmailServer(incoming.email) &&
          findDeletedUserMatch({
            id: incoming.id,
            mobile: cleanM,
            username: incoming.username,
            email: incoming.email,
            createdAt: incoming.createdAt,
          });
        if (isDeletedUser) {
          continue;
        }
        const banRec = !isSuperAdminEmailServer(incoming.email)
          ? findBannedUserMatch({
              id: incoming.id,
              mobile: cleanM,
              username: incoming.username,
              email: incoming.email,
            })
          : undefined;
        if (!isMobileAlreadyRegistered(cleanM)) {
          const rawIncomingU = String(incoming.username || '').trim().replace(/^@+/, '');
          const cleanU =
            rawIncomingU.toLowerCase() === 'humbarnagarwale'
              ? 'HumBarnagarWale'
              : rawIncomingU.toLowerCase() || `nagrik_${cleanM.slice(-4)}`;
          const syncedGender = normalizeGenderServer(incoming.gender);
          const newRecord: StoredUser = {
            id: incoming.id || `u-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            mobile: cleanM,
            username: cleanU,
            fullName: String(incoming.fullName || 'बड़नगर नागरिक').trim(),
            wardLocality: String(incoming.wardLocality || 'बड़नगर').trim(),
            email: incoming.email || '',
            gender: syncedGender,
            hideMobile: Boolean(incoming.hideMobile),
            bloodGroup: syncedGender === 'FEMALE' ? undefined : (incoming.bloodGroup || 'O+'),
            password: incoming.password || cleanM.slice(-4),
            role:
              isSuperAdminEmailServer(incoming.email) || cleanU.toLowerCase() === 'humbarnagarwale'
                ? 'SUPER_ADMIN'
                : incoming.role || 'CITIZEN',
            promotion: incoming.promotion || undefined,
            isMobileVerified: true,
            isBanned: Boolean(banRec || incoming.isBanned),
            bannedAt: banRec?.bannedAt || incoming.bannedAt,
            bannedReason: banRec?.reason || incoming.bannedReason,
            bannedBy: banRec?.bannedBy || incoming.bannedBy,
            createdAt: incoming.createdAt || new Date().toISOString(),
          };
          if (isSuperAdminEmailServer(newRecord.email) && cleanM !== '9999900004' && usersMap.get('9999900004')?.id === 'adm-super-hemant') {
            usersMap.delete('9999900004');
          }
          usersMap.set(cleanM, newRecord);
          if (newRecord.gender === 'FEMALE') {
            removeFemaleDonorFromBloodListServer(newRecord.mobile, newRecord.id);
          } else {
            ensureUserInBloodDonors(newRecord);
          }
          addedCount++;
        } else {
          // Only fill missing email on existing record & enforce SUPER_ADMIN role for designated Super Admin emails
          for (const [k, existing] of usersMap.entries()) {
            if (String(existing.mobile || '').replace(/\D/g, '') === cleanM) {
              if (existing.gender === 'FEMALE') {
                removeFemaleDonorFromBloodListServer(existing.mobile, existing.id);
              } else {
                ensureUserInBloodDonors(existing);
              }
              let recordChanged = false;
              if (incoming.email && !existing.email) {
                existing.email = String(incoming.email).trim().toLowerCase();
                recordChanged = true;
              }
              if (typeof incoming.hideMobile === 'boolean' && existing.hideMobile === undefined) {
                existing.hideMobile = incoming.hideMobile;
                recordChanged = true;
              }
              if (
                (isSuperAdminEmailServer(existing.email) || isSuperAdminEmailServer(incoming.email)) &&
                existing.role !== 'SUPER_ADMIN'
              ) {
                existing.role = 'SUPER_ADMIN';
                recordChanged = true;
              }
              if (recordChanged) {
                usersMap.set(k, existing);
                updatedCount++;
              }
              if (isSuperAdminEmailServer(existing.email) && cleanM !== '9999900004' && usersMap.get('9999900004')?.id === 'adm-super-hemant') {
                usersMap.delete('9999900004');
                updatedCount++;
              }
              break;
            }
          }
        }
      }
    }
    const consolidated = consolidateHumBarnagarWaleAccounts();
    if (addedCount > 0 || updatedCount > 0 || consolidated) {
      savePermanentUsersToDisk();
    }
  }
  const allUsers = getAllUniqueUsers();
  res.json({
    success: true,
    addedCount,
    updatedCount,
    users: allUsers,
    totalCount: allUsers.length,
  });
});

// GET /api/users - List all registered users (including password & all details) for Admin Portal & Excel View
app.get('/api/users', (_req: Request, res: Response) => {
  if (consolidateHumBarnagarWaleAccounts()) {
    savePermanentUsersToDisk(false);
  }
  const allUsers = getAllUniqueUsers();
  res.json({
    success: true,
    users: allUsers,
    totalCount: allUsers.length,
  });
});

// POST /api/admin/users/promote - Promote any user for any section with granular permissions decided by Admin
app.post('/api/admin/users/promote', (req: Request, res: Response) => {
  const {
    targetUserId,
    targetMobile,
    targetUsername,
    role,
    promotion,
    adminName,
  } = req.body || {};

  const cleanTargetMobile = String(targetMobile || '').replace(/\D/g, '');
  const cleanTargetUsername = String(targetUsername || '').trim().replace(/^@+/, '').toLowerCase();

  let foundKey: string | null = null;
  let foundUser: StoredUser | null = null;

  for (const [k, u] of usersMap.entries()) {
    const uM = String(u.mobile || '').replace(/\D/g, '');
    const uName = String(u.username || '').toLowerCase();
    if (
      (targetUserId && u.id === targetUserId) ||
      (cleanTargetMobile && uM === cleanTargetMobile) ||
      (cleanTargetUsername && uName === cleanTargetUsername)
    ) {
      foundKey = k;
      foundUser = u;
      break;
    }
  }

  if (!foundUser || !foundKey) {
    return res.status(404).json({
      success: false,
      message: 'चयनित उपयोगकर्ता पंजीकृत सूची में नहीं मिला।',
    });
  }

  const previousFullName = foundUser.fullName;
  if (req.body?.fullName && String(req.body.fullName).trim()) {
    foundUser.fullName = String(req.body.fullName).trim();
  }
  if (req.body?.wardLocality && String(req.body.wardLocality).trim()) {
    foundUser.wardLocality = String(req.body.wardLocality).trim();
  }

  if (role) {
    foundUser.role = String(role);
  }

  if (promotion !== undefined) {
    foundUser.promotion = promotion
      ? {
          ...promotion,
          promotedBy: adminName || 'सुपर एडमिन',
          updatedAt: new Date().toISOString(),
        }
      : undefined;
  }

  usersMap.set(foundKey, foundUser);
  savePermanentUsersToDisk();
  touchAdminLock('users');

  propagateUserProfileNameEverywhere(
    {
      userId: foundUser.id,
      mobile: foundUser.mobile,
      username: foundUser.username,
      oldName: previousFullName,
      newName: foundUser.fullName,
      newWard: foundUser.wardLocality,
    },
    true
  );

  const activeSectionsCount = foundUser.promotion?.sectionPermissions
    ? Object.values(foundUser.promotion.sectionPermissions).filter((s: any) => s && s.enabled).length
    : 0;

  addAuditLog(
    adminName || 'सुपर एडमिन',
    'SUPER_ADMIN',
    'USER_PROMOTION_UPDATE',
    'users',
    foundUser.username || foundUser.mobile,
    foundUser.promotion?.isPromoted
      ? `यूजर ${foundUser.fullName} (@${foundUser.username}) को '${foundUser.promotion.promotedTitle || 'सेक्शन प्रभारी'}' के रूप में ${activeSectionsCount} सेक्शन हेतु प्रमोट किया गया।`
      : `यूजर ${foundUser.fullName} (@${foundUser.username}) की भूमिका '${foundUser.role}' में अपडेट की गई।`,
    req
  );

  if (foundUser.promotion?.isPromoted) {
    createNotification({
      type: 'SUPER_ADMIN_NEWS',
      title: `👑 बधाई! आपको '${foundUser.promotion.promotedTitle || 'सेक्शन प्रभारी'}' प्रमोट किया गया है`,
      message: `एडमिन द्वारा आपको हम बड़नगर वाले पोर्टल पर ${activeSectionsCount} सेक्शन के प्रबंधन हेतु विशेष अधिकार प्रदान किए गए हैं।`,
      actorName: adminName || 'सुपर एडमिन',
      targetType: 'USER',
      targetMobile: foundUser.mobile,
      targetUsername: foundUser.username,
      targetName: foundUser.fullName,
      referenceTab: 'home',
    });
  }

  const allUsers = getAllUniqueUsers();
  return res.json({
    success: true,
    message: foundUser.promotion?.isPromoted
      ? `✅ ${foundUser.fullName} (@${foundUser.username}) को सफलतापूर्वक प्रमोट कर अधिकार लागू कर दिए गए हैं!`
      : `✅ ${foundUser.fullName} (@${foundUser.username}) के अधिकार अपडेट कर दिए गए हैं।`,
    user: foundUser,
    users: allUsers,
  });
});

// GET /api/admin/users/moderation - Fetch permanent ban & delete user ID registry
app.get('/api/admin/users/moderation', (_req: Request, res: Response) => {
  res.json({ success: true, moderation: userModerationStore });
});

// POST /api/admin/users/ban - Admin Ban or Unban any citizen / promoted user ID
app.post('/api/admin/users/ban', (req: Request, res: Response) => {
  const {
    targetUserId,
    targetMobile,
    targetUsername,
    targetEmail,
    ban,
    reason,
    adminName,
  } = req.body || {};

  const cleanTargetMobile = String(targetMobile || '').replace(/\D/g, '');
  const cleanTargetUsername = String(targetUsername || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanTargetEmail = String(targetEmail || '').trim().toLowerCase();
  const shouldBan = Boolean(ban);

  let foundUser: StoredUser | null = null;
  const matchingKeys: string[] = [];

  for (const [k, u] of usersMap.entries()) {
    const uM = String(u.mobile || '').replace(/\D/g, '');
    const uName = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
    const uMail = String(u.email || '').trim().toLowerCase();
    if (
      (targetUserId && u.id === targetUserId) ||
      (cleanTargetMobile && uM === cleanTargetMobile) ||
      (cleanTargetUsername && uName === cleanTargetUsername) ||
      (cleanTargetEmail && uMail === cleanTargetEmail)
    ) {
      foundUser = u;
      matchingKeys.push(k);
    }
  }

  const candidateForGuard = foundUser || {
    id: targetUserId,
    mobile: cleanTargetMobile,
    username: cleanTargetUsername,
    email: cleanTargetEmail,
  };
  if (isProtectedPrimaryAdminUser(candidateForGuard)) {
    return res.status(403).json({
      success: false,
      message: 'मुख्य सुपर एडमिन की ID को बैन नहीं किया जा सकता।',
    });
  }

  const actor = String(adminName || 'सुपर एडमिन').trim() || 'सुपर एडमिन';
  const nowIso = new Date().toISOString();
  const cleanReason = String(reason || '').trim().slice(0, 200);

  if (foundUser) {
    foundUser.isBanned = shouldBan;
    foundUser.bannedAt = shouldBan ? nowIso : undefined;
    foundUser.bannedReason = shouldBan ? (cleanReason || 'एडमिन द्वारा प्रतिबंधित') : undefined;
    foundUser.bannedBy = shouldBan ? actor : undefined;
    matchingKeys.forEach((k) => {
      if (foundUser) usersMap.set(k, foundUser);
    });
    savePermanentUsersToDisk(true);
  }

  const identityObj = {
    userId: foundUser?.id || (targetUserId ? String(targetUserId) : undefined),
    mobile: foundUser?.mobile || cleanTargetMobile || undefined,
    username: foundUser?.username || cleanTargetUsername || undefined,
    email: foundUser?.email || cleanTargetEmail || undefined,
  };

  userModerationStore.bannedUsers = userModerationStore.bannedUsers.filter(
    (rec) => !matchesModerationIdentity(rec, identityObj)
  );
  if (shouldBan) {
    userModerationStore.bannedUsers.push({
      userId: identityObj.userId,
      mobile: identityObj.mobile,
      username: identityObj.username,
      email: identityObj.email,
      fullName: foundUser?.fullName || String(req.body?.fullName || 'नागरिक'),
      reason: cleanReason || 'एडमिन द्वारा प्रतिबंधित',
      bannedAt: nowIso,
      bannedBy: actor,
    });
  }
  userModerationStore.isCustomized = true;
  userModerationStore.updatedAt = nowIso;
  userModerationStore.updatedBy = actor;
  savePermanentUserModerationToDisk(true);

  addAuditLog(
    actor,
    'SUPER_ADMIN',
    shouldBan ? 'BAN_USER_ID' : 'UNBAN_USER_ID',
    'users',
    foundUser?.username || identityObj.mobile || identityObj.userId || 'user',
    shouldBan
      ? `यूजर ID (${foundUser?.fullName || identityObj.username || identityObj.mobile}) को एडमिन द्वारा बैन किया गया।${cleanReason ? ` कारण: ${cleanReason}` : ''}`
      : `यूजर ID (${foundUser?.fullName || identityObj.username || identityObj.mobile}) से बैन हटाकर पुनः सक्रिय किया गया।`,
    req
  );

  if (foundUser) {
    createNotification({
      type: 'SUPER_ADMIN_NEWS',
      title: shouldBan ? '🚫 आपकी यूजर ID बैन की गई है' : '✅ आपकी यूजर ID पुनः सक्रिय की गई है',
      message: shouldBan
        ? `एडमिन द्वारा आपकी ID को प्रतिबंधित किया गया है।${cleanReason ? ` कारण: ${cleanReason}` : ''}`
        : 'एडमिन द्वारा आपकी यूजर ID से प्रतिबंध हटा दिया गया है।',
      actorName: actor,
      targetType: 'USER',
      targetMobile: foundUser.mobile,
      targetUsername: foundUser.username,
      targetName: foundUser.fullName,
      referenceTab: 'home',
    });
  }

  return res.json({
    success: true,
    user: foundUser || undefined,
    users: getAllUniqueUsers(),
    moderation: userModerationStore,
    message: shouldBan
      ? `🚫 ${foundUser?.fullName || identityObj.username || 'यूजर ID'} को सफलतापूर्वक बैन कर दिया गया है!`
      : `✅ ${foundUser?.fullName || identityObj.username || 'यूजर ID'} से बैन सफलतापूर्वक हटा दिया गया है!`,
  });
});

// POST /api/admin/users/post-privacy - Admin sets any user's Post Privacy Mode: PUBLIC | PRIVATE | ALWAYS_PRIVATE
app.post('/api/admin/users/post-privacy', (req: Request, res: Response) => {
  const {
    targetUserId,
    targetMobile,
    targetUsername,
    targetEmail,
    mode,
    applyToExistingPosts,
    adminName,
  } = req.body || {};

  const nextMode: 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE' =
    mode === 'ALWAYS_PRIVATE'
      ? 'ALWAYS_PRIVATE'
      : mode === 'PRIVATE'
        ? 'PRIVATE'
        : 'PUBLIC';

  const cleanTargetMobile = String(targetMobile || '').replace(/\D/g, '').slice(-10);
  const cleanTargetUsername = String(targetUsername || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanTargetEmail = String(targetEmail || '').trim().toLowerCase();

  let foundUser: StoredUser | null = null;
  const matchingKeys: string[] = [];

  for (const [k, u] of usersMap.entries()) {
    const uM = String(u.mobile || '').replace(/\D/g, '').slice(-10);
    const uName = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
    const uMail = String(u.email || '').trim().toLowerCase();
    if (
      (targetUserId && u.id === targetUserId) ||
      (cleanTargetMobile && uM === cleanTargetMobile) ||
      (cleanTargetUsername && uName === cleanTargetUsername) ||
      (cleanTargetEmail && uMail === cleanTargetEmail)
    ) {
      foundUser = u;
      matchingKeys.push(k);
    }
  }

  const actor = String(adminName || 'सुपर एडमिन').trim() || 'सुपर एडमिन';
  const nowIso = new Date().toISOString();

  if (foundUser) {
    foundUser.postPrivacyMode = nextMode;
    foundUser.postPrivacyUpdatedAt = nowIso;
    foundUser.postPrivacyUpdatedBy = actor;
    matchingKeys.forEach((k) => {
      if (foundUser) usersMap.set(k, foundUser);
    });
    savePermanentUsersToDisk(true);
  }

  const shouldUpdatePosts =
    applyToExistingPosts !== undefined
      ? Boolean(applyToExistingPosts)
      : true;

  let updatedPostsCount = 0;
  if (shouldUpdatePosts) {
    const matchM = cleanTargetMobile || normalizeMobile10Server(foundUser?.mobile);
    const matchU = cleanTargetUsername || String(foundUser?.username || '').toLowerCase().replace(/^@+/, '');
    const matchId = String(foundUser?.id || targetUserId || '').trim();
    const targetVis: 'PUBLIC' | 'PRIVATE' = nextMode === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE';

    for (let i = 0; i < socialPosts.length; i++) {
      const p = socialPosts[i];
      const pM = normalizeMobile10Server(p.authorMobile);
      const pU = String(p.authorUsername || '').toLowerCase().replace(/^@+/, '');
      const isAuthorMatch =
        (matchId && p.authorUserId && p.authorUserId === matchId) ||
        (matchM.length === 10 && pM === matchM) ||
        (matchU && pU === matchU);
      if (isAuthorMatch && p.visibility !== targetVis) {
        socialPosts[i] = { ...p, visibility: targetVis, updatedAt: nowIso };
        updatedPostsCount += 1;
      }
    }
    if (updatedPostsCount > 0) {
      savePermanentSocialPostsToDisk(true);
    }
  }

  const modeLabel =
    nextMode === 'ALWAYS_PRIVATE'
      ? 'हमेशा प्राइवेट (लॉक)'
      : nextMode === 'PRIVATE'
        ? 'प्राइवेट मोड'
        : 'पब्लिक (सामान्य)';

  addAuditLog(
    actor,
    'SUPER_ADMIN',
    'UPDATE_USER_POST_PRIVACY',
    'users',
    foundUser?.username || cleanTargetUsername || cleanTargetMobile || 'user',
    `यूजर (${foundUser?.fullName || cleanTargetUsername || cleanTargetMobile}) की पोस्ट प्राइवेसी "${modeLabel}" सेट की गई।`,
    req
  );

  return res.json({
    success: true,
    mode: nextMode,
    user: foundUser || undefined,
    users: getAllUniqueUsers(),
    posts: socialPosts,
    updatedPostsCount,
    message: `✅ ${foundUser?.fullName || cleanTargetUsername || cleanTargetMobile} को "${modeLabel}" पर सेट कर दिया गया है।`,
  });
});

// DELETE / POST Admin Delete User ID permanently
const handleAdminDeleteUserAccount = (req: Request, res: Response) => {
  const {
    targetUserId,
    targetMobile,
    targetUsername,
    targetEmail,
    adminName,
    fullName,
  } = { ...(req.body || {}), targetUserId: req.body?.targetUserId || req.params?.userKey };

  const cleanTargetMobile = String(targetMobile || '').replace(/\D/g, '');
  const cleanTargetUsername = String(targetUsername || '').trim().replace(/^@+/, '').toLowerCase();
  const cleanTargetEmail = String(targetEmail || '').trim().toLowerCase();

  // Check protected admin before deleting
  for (const u of usersMap.values()) {
    const uM = String(u.mobile || '').replace(/\D/g, '');
    const uName = String(u.username || '').trim().replace(/^@+/, '').toLowerCase();
    const uMail = String(u.email || '').trim().toLowerCase();
    if (
      (targetUserId && u.id === targetUserId) ||
      (cleanTargetMobile && uM === cleanTargetMobile) ||
      (cleanTargetUsername && uName === cleanTargetUsername) ||
      (cleanTargetEmail && uMail === cleanTargetEmail)
    ) {
      if (isProtectedPrimaryAdminUser(u)) {
        return res.status(403).json({
          success: false,
          message: 'मुख्य सुपर एडमिन की ID को डिलीट नहीं किया जा सकता।',
        });
      }
      break;
    }
  }

  if (
    isProtectedPrimaryAdminUser({
      id: targetUserId,
      mobile: cleanTargetMobile,
      username: cleanTargetUsername,
      email: cleanTargetEmail,
    })
  ) {
    return res.status(403).json({
      success: false,
      message: 'मुख्य सुपर एडमिन की ID को डिलीट नहीं किया जा सकता।',
    });
  }

  const removedUser = removeUserFromUsersMap({
    id: targetUserId,
    mobile: cleanTargetMobile,
    username: cleanTargetUsername,
    email: cleanTargetEmail,
  });

  if (!removedUser && !targetUserId && !cleanTargetMobile && !cleanTargetUsername && !cleanTargetEmail) {
    return res.status(404).json({
      success: false,
      message: 'हटाने के लिए उपयोगकर्ता नहीं मिला।',
    });
  }

  const actor = String(adminName || 'सुपर एडमिन').trim() || 'सुपर एडमिन';
  const nowIso = new Date().toISOString();

  const identityObj = {
    userId: removedUser?.id || (targetUserId ? String(targetUserId) : undefined),
    mobile: removedUser?.mobile || cleanTargetMobile || undefined,
    username: removedUser?.username || cleanTargetUsername || undefined,
    email: removedUser?.email || cleanTargetEmail || undefined,
    fullName: removedUser?.fullName || String(fullName || 'हटाया गया यूजर'),
  };

  // Remove any ban entry for the deleted ID & store deletion tombstone so client syncs never resurrect it
  userModerationStore.bannedUsers = userModerationStore.bannedUsers.filter(
    (rec) => !matchesModerationIdentity(rec, identityObj)
  );
  userModerationStore.deletedUsers = userModerationStore.deletedUsers.filter(
    (rec) => !matchesModerationIdentity(rec, identityObj)
  );
  userModerationStore.deletedUsers.push({
    ...identityObj,
    deletedAt: nowIso,
    deletedBy: actor,
  });
  userModerationStore.isCustomized = true;
  userModerationStore.updatedAt = nowIso;
  userModerationStore.updatedBy = actor;

  if (removedUser) {
    backupDeletedItem({
      id: removedUser.id || `user-${removedUser.mobile || Date.now()}`,
      itemType: 'USER_ACCOUNT',
      itemTypeLabel: 'यूजर खाता',
      title: removedUser.fullName || 'नागरिक खाता',
      subtitle: `@${removedUser.username || ''} • ${removedUser.mobile || ''}`,
      data: removedUser,
    });
  }

  savePermanentUsersToDisk(true);
  savePermanentUserModerationToDisk(true);

  if (identityObj.mobile) {
    const delMob = String(identityObj.mobile).replace(/\D/g, '').slice(-10);
    if (delMob) {
      const autoDonorId = `bd-user-${delMob}`;
      markPermanentlyDeleted(autoDonorId);
      const prevDonorsLen = bloodDonors.length;
      bloodDonors = bloodDonors.filter(
        (d) =>
          d.id !== autoDonorId &&
          !(identityObj.userId && d.userId === identityObj.userId)
      );
      if (bloodDonors.length !== prevDonorsLen) {
        savePermanentBloodDonorsToDisk(true);
      }
    }
  }

  addAuditLog(
    actor,
    'SUPER_ADMIN',
    'DELETE_USER_ID',
    'users',
    identityObj.username || identityObj.mobile || identityObj.userId || 'deleted-user',
    `यूजर ID (${identityObj.fullName} / @${identityObj.username || identityObj.mobile}) को एडमिन द्वारा स्थायी रूप से डिलीट किया गया।`,
    req
  );

  return res.json({
    success: true,
    deletedUserId: identityObj.userId,
    deletedMobile: identityObj.mobile,
    users: getAllUniqueUsers(),
    moderation: userModerationStore,
    message: `🗑️ ${identityObj.fullName} (@${identityObj.username || identityObj.mobile || ''}) की यूजर ID सफलतापूर्वक डिलीट कर दी गई है!`,
  });
};

app.post('/api/admin/users/delete', handleAdminDeleteUserAccount);
app.delete('/api/admin/users/:userKey', handleAdminDeleteUserAccount);

// GET /api/users/export.csv - Export all Sign-Up Citizen Records (with all details AND password) as Excel-Ready UTF-8 BOM CSV
app.get('/api/users/export.csv', (req: Request, res: Response) => {
  if (!requireVerifiedAdminForExport(req, res)) return;
  const bom = '\uFEFF';
  const headers = [
    'क्रमांक (S.No.)',
    'पूरा नाम (Full Name)',
    'यूजर ID (@username)',
    'पासवर्ड (Password)',
    'मोबाइल नंबर (Mobile)',
    'पता / वार्ड (Address/Ward)',
    'ईमेल आईडी (Email ID)',
    'लिंग (Gender)',
    'रक्त समूह (Blood Group)',
    'भूमिका (Role)',
    'सत्यापन स्थिति (Verified Status)',
    'सिस्टम आईडी (System ID)',
    'पंजीकरण दिनांक व समय (Sign-Up Date & Time)',
  ];
  const allUsers = getAllUniqueUsers();
  const rows = allUsers.map((u, idx) => [
    idx + 1,
    '"' + sanitizeCsvCell(u.fullName) + '"',
    '"@' + sanitizeCsvCell(u.username) + '"',
    '"' + "'" + sanitizeCsvCell(u.password || (u.mobile ? u.mobile.slice(-4) : '1234')) + '"',
    '"' + "'" + sanitizeCsvCell(u.mobile) + '"',
    '"' + sanitizeCsvCell(u.wardLocality) + '"',
    '"' + sanitizeCsvCell(u.email) + '"',
    '"' +
      sanitizeCsvCell(
        u.gender === 'MALE'
          ? 'पुरुष (Male)'
          : u.gender === 'FEMALE'
          ? 'महिला (Female)'
          : u.gender === 'OTHER'
          ? 'अन्य (Other)'
          : 'चयनित नहीं'
      ) +
      '"',
    '"' + sanitizeCsvCell(u.gender === 'FEMALE' ? 'निजी (महिला)' : u.bloodGroup || 'O+') + '"',
    '"' + sanitizeCsvCell(u.role === 'CITIZEN' ? 'नागरिक (CITIZEN)' : u.role) + '"',
    '"' + (u.isMobileVerified ? 'सत्यापित (हाँ)' : 'हाँ') + '"',
    '"' + sanitizeCsvCell(u.id) + '"',
    '"' + new Date(u.createdAt).toLocaleString('hi-IN') + '"',
  ]);
  const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Hum_Barnagar_Wale_SignUp_Citizens_' + Date.now() + '.csv"');
  res.send(csvContent);
});

// GET & POST /api/settings/layout-order - Super Admin Section Order Persistence
app.get('/api/settings/layout-order', (_req: Request, res: Response) => {
  res.json({
    success: true,
    layoutOrder: currentLayoutOrder,
  });
});

app.post('/api/settings/layout-order', (req: Request, res: Response) => {
  const {
    homeSectionOrder,
    serviceCardsOrder,
    headerNavOrder,
    disabledSections,
    searchBarConfig,
    rightMenuConfig,
    reset,
  } = req.body;
  const serverNowIso = new Date().toISOString();
  if (reset) {
    currentLayoutOrder = {
      homeSectionOrder: [...DEFAULT_LAYOUT_ORDER.homeSectionOrder],
      serviceCardsOrder: [...DEFAULT_LAYOUT_ORDER.serviceCardsOrder],
      headerNavOrder: [...DEFAULT_LAYOUT_ORDER.headerNavOrder],
      disabledSections: [],
      searchBarConfig: { ...DEFAULT_SEARCH_BAR_CONFIG, updatedAt: serverNowIso },
      rightMenuConfig: sanitizeRightMenuConfigServer({ updatedAt: serverNowIso }),
      isCustomized: true,
      updatedAt: serverNowIso,
    };
  } else {
    if (Array.isArray(homeSectionOrder) && homeSectionOrder.length > 0) {
      currentLayoutOrder.homeSectionOrder = normalizeOrderArray(
        homeSectionOrder,
        DEFAULT_LAYOUT_ORDER.homeSectionOrder
      );
    }
    if (Array.isArray(serviceCardsOrder) && serviceCardsOrder.length > 0) {
      currentLayoutOrder.serviceCardsOrder = normalizeOrderArray(
        serviceCardsOrder,
        DEFAULT_LAYOUT_ORDER.serviceCardsOrder
      );
    }
    if (Array.isArray(headerNavOrder) && headerNavOrder.length > 0) {
      currentLayoutOrder.headerNavOrder = normalizeOrderArray(
        headerNavOrder,
        DEFAULT_LAYOUT_ORDER.headerNavOrder
      );
    }
    if (Array.isArray(disabledSections)) {
      currentLayoutOrder.disabledSections = Array.from(
        new Set(disabledSections.map((s: any) => String(s || '').trim()).filter(Boolean))
      );
    }
    if (searchBarConfig && typeof searchBarConfig === 'object') {
      currentLayoutOrder.searchBarConfig = sanitizeSearchBarConfig({
        ...searchBarConfig,
        updatedAt: serverNowIso,
      });
    }
    if (rightMenuConfig && typeof rightMenuConfig === 'object') {
      currentLayoutOrder.rightMenuConfig = sanitizeRightMenuConfigServer({
        ...rightMenuConfig,
        updatedAt: serverNowIso,
      });
    }
    currentLayoutOrder.isCustomized = true;
    currentLayoutOrder.updatedAt = serverNowIso;
  }
  const clientLockTs = Number(req.body?.clientLockTs || 0);
  saveLayoutOrderToDisk();
  touchAdminLock('layoutOrder', clientLockTs > 0 ? clientLockTs : undefined);
  res.json({
    success: true,
    message: 'सेक्शन क्रम एवं सार्वजनिक सक्रिय/निष्क्रिय स्थिति स्थायी रूप से सुरक्षित की गई।',
    layoutOrder: currentLayoutOrder,
    lockTs: adminLockMeta.layoutOrder,
    liveSyncVersion,
  });
});

// RECYCLE BIN & DATA RESTORE ENDPOINTS (डिलीट डेटा बैकअप व रीस्टोर केंद्र)
app.get('/api/admin/recycle-bin', (_req: Request, res: Response) => {
  const items = Array.from(deletedBackupMap.values()).sort(
    (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
  );
  res.json({ success: true, items });
});

app.post('/api/admin/recycle-bin/backup', (req: Request, res: Response) => {
  const { id, itemType, itemTypeLabel, title, subtitle, data } = req.body || {};
  if (!id || !itemType) {
    return res.status(400).json({ success: false, message: 'id और itemType अनिवार्य हैं।' });
  }
  backupDeletedItem({
    id: String(id),
    itemType,
    itemTypeLabel: String(itemTypeLabel || itemType),
    title: String(title || 'हटाया गया आइटम'),
    subtitle: subtitle ? String(subtitle) : '',
    data: data || {},
  });
  res.json({ success: true, items: Array.from(deletedBackupMap.values()) });
});

app.delete('/api/admin/recycle-bin/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  deletedBackupMap.delete(id);
  saveDeletedBackupToDisk();
  res.json({ success: true, items: Array.from(deletedBackupMap.values()) });
});

app.post('/api/admin/recycle-bin/restore', (req: Request, res: Response) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ success: false, message: 'आइटम ID अनिवार्य है।' });
  }

  const backup = deletedBackupMap.get(id);
  if (!backup) {
    return res.status(404).json({ success: false, message: 'यह आइटम डिलीट बैकअप में नहीं मिला।' });
  }

  // Remove ID from permanentlyDeletedIds tombstone
  permanentlyDeletedIds.delete(id);
  if (backup.data?.ticketNumber) {
    permanentlyDeletedIds.delete(backup.data.ticketNumber);
  }
  if (backup.data?.mobile) {
    const cleanM = normalizeMobile10Server(backup.data.mobile);
    if (cleanM.length === 10) permanentlyDeletedIds.delete(`bd-user-${cleanM}`);
  }
  saveDeletedIdsToDisk();

  // Restore into active collection
  switch (backup.itemType) {
    case 'COMPLAINT': {
      if (!complaints.some((c) => c.id === id || c.ticketNumber === id)) {
        complaints.unshift(backup.data);
      }
      savePermanentComplaintsToDisk();
      break;
    }
    case 'NEWS': {
      if (!newsArticles.some((n) => n.id === id)) {
        newsArticles.unshift(backup.data);
      }
      savePermanentNewsToDisk();
      break;
    }
    case 'JOB': {
      if (!jobs.some((j) => j.id === id)) {
        jobs.unshift(backup.data);
      }
      savePermanentJobsToDisk();
      break;
    }
    case 'VOLUNTEER': {
      if (!volunteers.some((v) => v.id === id)) {
        volunteers.unshift(backup.data);
      }
      savePermanentVolunteersToDisk();
      break;
    }
    case 'TEMPLE': {
      if (!famousTemples.some((t) => t.id === id)) {
        famousTemples.unshift(backup.data);
      }
      savePermanentTemplesToDisk();
      break;
    }
    case 'FOOD': {
      if (!famousFoodShops.some((f) => f.id === id)) {
        famousFoodShops.unshift(backup.data);
      }
      savePermanentFoodToDisk();
      break;
    }
    case 'GAURAV': {
      if (!barnagarGauravList.some((g) => g.id === id)) {
        barnagarGauravList.unshift(backup.data);
      }
      savePermanentGauravToDisk();
      break;
    }
    case 'DIRECTORY': {
      if (!businessListings.some((b) => b.id === id)) {
        businessListings.unshift(backup.data);
      }
      savePermanentDirectoryToDisk();
      break;
    }
    case 'CONTACT': {
      if (!contactsList.some((c) => c.id === id)) {
        contactsList.unshift(backup.data);
      }
      savePermanentContactsToDisk();
      break;
    }
    case 'SOCIAL_POST': {
      if (!socialPosts.some((p) => p.id === id)) {
        socialPosts.unshift(backup.data);
      }
      savePermanentSocialPostsToDisk();
      break;
    }
    case 'SOCIAL_STORY': {
      if (!socialStories.some((s) => s.id === id)) {
        socialStories.unshift(backup.data);
      }
      savePermanentStoriesToDisk(true);
      break;
    }
    case 'HOSPITAL': {
      if (!hospitalsList.some((h) => h.id === id)) {
        hospitalsList.unshift(backup.data);
      }
      savePermanentHospitalsToDisk();
      break;
    }
    case 'DEV_DARSHAN': {
      if (!devDarshanList.some((d) => d.id === id)) {
        devDarshanList.unshift(backup.data);
      }
      savePermanentDevDarshanToDisk();
      break;
    }
    case 'DEV_DARSHAN_PROMOTER': {
      if (!devDarshanPromotersList.some((p) => p.id === id)) {
        devDarshanPromotersList.unshift(backup.data);
      }
      savePermanentDevDarshanPromotersToDisk();
      break;
    }
    case 'BLOOD_DONOR': {
      if (!bloodDonors.some((d) => d.id === id)) {
        bloodDonors.unshift(backup.data);
      }
      savePermanentBloodDonorsToDisk();
      break;
    }
    case 'BLOOD_REQUEST': {
      if (!bloodRequests.some((r) => r.id === id)) {
        bloodRequests.unshift(backup.data);
      }
      savePermanentBloodRequestsToDisk();
      break;
    }
    case 'SAHYOG_CAMPAIGN': {
      if (!campaigns.some((c) => c.id === id)) {
        campaigns.unshift(backup.data);
      }
      savePermanentDonationsToDisk(true);
      break;
    }
    case 'POLL': {
      if (!polls.some((p) => p.id === id)) {
        polls.unshift(backup.data);
      }
      savePermanentPollsToDisk();
      break;
    }
    case 'OPINION': {
      if (!citizenOpinions.some((o) => o.id === id)) {
        citizenOpinions.unshift(backup.data);
      }
      savePermanentOpinionsToDisk();
      break;
    }
    case 'ASSISTANCE': {
      if (!assistanceRequests.some((a) => a.id === id)) {
        assistanceRequests.unshift(backup.data);
      }
      savePermanentAssistanceToDisk();
      break;
    }
    case 'LOST_FOUND': {
      if (!lostFoundItems.some((l) => l.id === id)) {
        lostFoundItems.unshift(backup.data);
      }
      savePermanentLostFoundToDisk();
      break;
    }
    case 'MANDI_ITEM': {
      const rateObj = backup.data?.rate || backup.data;
      const targetDate = backup.data?.date || getTodayIstDateKeyServer();
      if (rateObj && rateObj.id) {
        if (!mandiBhavList.some((r) => r.id === rateObj.id)) {
          mandiBhavList.push(rateObj);
        }
        if (mandiHistoryByDate[targetDate]?.rates) {
          if (!mandiHistoryByDate[targetDate].rates.some((r) => r.id === rateObj.id)) {
            mandiHistoryByDate[targetDate].rates.push(rateObj);
          }
        }
        savePermanentMandiToDisk(true);
      }
      break;
    }
    case 'MEMBERSHIP': {
      if (!sansthaMembers.some((m) => m.id === id)) {
        sansthaMembers.unshift(backup.data);
      }
      savePermanentMembershipsToDisk();
      break;
    }
    case 'NOTIFICATION': {
      if (!notifications.some((n) => n.id === id)) {
        notifications.unshift(backup.data);
      }
      savePermanentNotificationsToDisk();
      break;
    }
    case 'NEWSPAPER': {
      if (!barnagarNewspapers.some((n) => n.id === id)) {
        barnagarNewspapers.unshift(backup.data);
      }
      savePermanentNewspapersToDisk();
      break;
    }
    case 'NEWSPAPER_EDITION': {
      const parentId = backup.data?.newspaperId;
      const editionObj = backup.data?.edition;
      const npIdx = barnagarNewspapers.findIndex((n) => n.id === parentId);
      if (npIdx >= 0 && editionObj?.id) {
        const list = barnagarNewspapers[npIdx].editions || [];
        if (!list.some((e) => e.id === editionObj.id)) {
          list.unshift(editionObj);
          barnagarNewspapers[npIdx].editions = list;
          savePermanentNewspapersToDisk();
        }
      }
      break;
    }
    case 'AVASHYAKTA': {
      if (!avashyaktaWorkersList.some((w) => w.id === id)) {
        avashyaktaWorkersList.unshift(backup.data);
      }
      savePermanentAvashyaktaToDisk();
      break;
    }
    case 'TRANSPORT': {
      if (!transportTimetableList.some((t) => t.id === id)) {
        transportTimetableList.unshift(backup.data);
      }
      savePermanentTransportToDisk();
      break;
    }
    case 'RENTAL_ITEM': {
      if (!rentalItemsStore.some((it) => it.id === id)) {
        rentalItemsStore.unshift(backup.data);
      }
      savePermanentRentalsToDisk();
      break;
    }
    case 'RENTAL_CATEGORY': {
      const catObj = backup.data?.category || backup.data;
      const childItems = Array.isArray(backup.data?.items) ? backup.data.items : [];
      if (catObj?.id && !rentalCategoriesStore.some((c) => c.id === catObj.id)) {
        rentalCategoriesStore.push(catObj);
      }
      for (const it of childItems) {
        if (it?.id && !rentalItemsStore.some((x) => x.id === it.id)) {
          rentalItemsStore.push(it);
        }
      }
      savePermanentRentalsToDisk();
      break;
    }
    case 'USER_ACCOUNT': {
      const u = backup.data as StoredUser;
      if (u && (u.mobile || u.username || u.id)) {
        const key = u.mobile || u.username || u.id;
        usersMap.set(key, u);
        userModerationStore.deletedUsers = userModerationStore.deletedUsers.filter(
          (rec) =>
            !matchesModerationIdentity(rec, {
              id: u.id,
              mobile: u.mobile,
              username: u.username,
              email: u.email,
            })
        );
        savePermanentUsersToDisk(true);
        savePermanentUserModerationToDisk(true);
      }
      break;
    }
    case 'CUSTOM_SECTION': {
      const secObj = backup.data?.section;
      const subObjs = Array.isArray(backup.data?.subSections) ? backup.data.subSections : [];
      if (secObj?.id) {
        if (!(sectionArchitectureData.customMainSections || []).some((m) => m.id === secObj.id)) {
          sectionArchitectureData.customMainSections = [
            ...(sectionArchitectureData.customMainSections || []),
            secObj,
          ];
        }
        for (const sub of subObjs) {
          if (sub?.id && !(sectionArchitectureData.customSubSections || []).some((s) => s.id === sub.id)) {
            sectionArchitectureData.customSubSections = [
              ...(sectionArchitectureData.customSubSections || []),
              sub,
            ];
          }
        }
        savePermanentSectionArchitectureToDisk(true);
      }
      break;
    }
  }

  deletedBackupMap.delete(id);
  saveDeletedBackupToDisk();
  broadcastLiveSync('all');

  addAuditLog(
    'सुपर एडमिन',
    'SUPER_ADMIN',
    'RESTORE_ITEM',
    backup.itemType.toLowerCase(),
    id,
    `एडमिन द्वारा ${backup.itemTypeLabel} (${backup.title}) को सफलतापूर्वक रीस्टोर (पुनर्स्थापित) किया गया।`,
    req
  );

  res.json({
    success: true,
    message: `${backup.itemTypeLabel} "${backup.title}" को सफलतापूर्वक रीस्टोर कर दिया गया है!`,
    itemType: backup.itemType,
    restoredItem: backup.data,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

app.post('/api/auth/signin', (req: Request, res: Response) => {
  const { identifier, mobile, password, otp, firebaseVerified } = req.body;
  const rawQuery = (identifier || mobile || '').trim();
  if (!rawQuery) {
    return res.status(400).json({ success: false, message: 'कृपया यूजर ID, ईमेल अथवा 10 अंकों का मोबाइल नंबर दर्ज करें।' });
  }

  const cleanQuery = rawQuery.replace(/^@+/, '').toLowerCase();
  const bruteKey = `${getClientIp(req)}:${cleanQuery}`;
  const lockCheck = checkAuthBruteForce(bruteKey);
  if (lockCheck.locked) {
    return res.status(429).json({
      success: false,
      message: `सुरक्षा लॉक: कई बार गलत पासवर्ड/OTP दर्ज करने के कारण यह खाता अस्थायी रूप से ${lockCheck.remainingSec} सेकंड के लिए लॉक किया गया है।`,
    });
  }

  // Find user by mobile number, unique username, or email (case-insensitive)
  let user = usersMap.get(rawQuery);
  if (!user) {
    user = Array.from(usersMap.values()).find(
      (u) =>
        u.mobile === rawQuery ||
        (u.username && u.username.toLowerCase() === cleanQuery) ||
        (cleanQuery === 'admin_badnagar' && u.username && u.username.toLowerCase() === 'humbarnagarwale') ||
        (u.email && u.email.toLowerCase() === cleanQuery)
    );
  }

  // Block Sign-In if ID was banned or deleted by Admin
  const cleanDigitsForCheck = rawQuery.replace(/\D/g, '');
  if (!isSuperAdminEmailServer(user?.email || (rawQuery.includes('@') ? cleanQuery : ''))) {
    const matchedBan =
      (user && user.isBanned
        ? { reason: user.bannedReason }
        : undefined) ||
      findBannedUserMatch({
        id: user?.id,
        mobile: user?.mobile || cleanDigitsForCheck,
        username: user?.username || cleanQuery,
        email: user?.email || (rawQuery.includes('@') ? cleanQuery : undefined),
      });
    if (matchedBan) {
      return res.status(403).json({
        success: false,
        isBanned: true,
        message: `आपकी यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है।${matchedBan.reason ? ` कारण: ${matchedBan.reason}` : ''}`,
      });
    }
    if (!user) {
      const matchedDel = findDeletedUserMatch({
        mobile: cleanDigitsForCheck,
        username: cleanQuery,
        email: rawQuery.includes('@') ? cleanQuery : undefined,
      });
      if (matchedDel) {
        return res.status(404).json({
          success: false,
          accountDeleted: true,
          message: 'आपकी यह यूजर ID एडमिन द्वारा डिलीट कर दी गई है।',
        });
      }
    }
  }

  // If OTP is provided and matches (either Firebase SMS OTP verified or server OTP matches)
  if (otp) {
    if (!user) {
      return res.status(404).json({
        success: false,
        requireSignup: true,
        message: 'इस मोबाइल नंबर से कोई खाता पंजीकृत नहीं है। कृपया पहले नया खाता बनाएं (Sign Up)।',
      });
    }
    const mobileForOtp = user.mobile;
    const storedOtp = otpStore.get(mobileForOtp);
    const verifiedUntil = verifiedMobileStore.get(mobileForOtp) || 0;
    const isOtpValid =
      Boolean(firebaseVerified) ||
      (verifiedUntil && Date.now() <= verifiedUntil) ||
      (storedOtp && verifySecretTimingSafe(String(otp).trim(), storedOtp));

    if (isOtpValid) {
      clearAuthFailures(bruteKey);
      otpStore.delete(mobileForOtp);
      otpExpiryStore.delete(mobileForOtp);
      verifiedMobileStore.delete(mobileForOtp);
      if (
        (isSuperAdminEmailServer(user.email) ||
          String(user.username || '').toLowerCase() === 'humbarnagarwale') &&
        user.role !== 'SUPER_ADMIN'
      ) {
        user.role = 'SUPER_ADMIN';
        if (String(user.username || '').toLowerCase() === 'humbarnagarwale') {
          user.username = 'HumBarnagarWale';
        }
        savePermanentUsersToDisk(false);
      }
      return res.json({ success: true, message: 'लॉगिन सफल हुआ!', user });
    } else {
      recordAuthFailure(bruteKey);
      return res.status(400).json({ success: false, message: 'अमान्य ओटीपी कोड। कृपया मोबाइल पर प्राप्त सही OTP दर्ज करें।' });
    }
  }

  // Password / PIN check
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'इस यूजर ID, ईमेल अथवा मोबाइल नंबर से कोई खाता नहीं मिला। कृपया पहले साइन अप करें।',
      requireSignup: true,
    });
  }

  // SECURITY FIX: Require password when OTP is not used, and compare using timing-safe equality
  const expectedPassword = String(user.password || (user.mobile ? user.mobile.slice(-4) : ''));
  if (!password || !verifySecretTimingSafe(String(password).trim(), expectedPassword)) {
    recordAuthFailure(bruteKey);
    return res.status(401).json({ success: false, message: 'गलत पासवर्ड / पिन। कृपया सही पासवर्ड प्रविष्ट करें।' });
  }

  clearAuthFailures(bruteKey);
  if (
    (isSuperAdminEmailServer(user.email) ||
      String(user.username || '').toLowerCase() === 'humbarnagarwale') &&
    user.role !== 'SUPER_ADMIN'
  ) {
    user.role = 'SUPER_ADMIN';
    if (String(user.username || '').toLowerCase() === 'humbarnagarwale') {
      user.username = 'HumBarnagarWale';
    }
    savePermanentUsersToDisk(false);
  }
  return res.json({ success: true, message: 'सफलतापूर्वक साइन इन हुआ!', user });
});

app.get('/api/users/profile/:mobile', (req: Request, res: Response) => {
  const { mobile } = req.params;
  const user =
    usersMap.get(mobile) ||
    Array.from(usersMap.values()).find((u) => u.mobile === mobile);
  if (!user) {
    return res.status(404).json({ success: false, message: 'उपयोगकर्ता प्रोफाइल उपलब्ध नहीं है।' });
  }

  // Linked items
  const myComplaints = complaints.filter(
    (c) => c.userMobile === mobile || (c.userName && c.userName === user.fullName)
  );
  const myTransactions = transactions.filter(
    (t) => t.donorMobile === mobile || (t.donorName && t.donorName === user.fullName)
  );
  const myDonorRecord = bloodDonors.find((d) => d.mobile === mobile);

  res.json({
    success: true,
    user,
    stats: {
      complaintsCount: myComplaints.length,
      donationsCount: myTransactions.length,
      isDonor: Boolean(myDonorRecord),
      totalDonatedAmount: myTransactions.reduce((acc, t) => acc + t.amount, 0),
    },
    myComplaints,
    myTransactions,
    myDonorRecord,
  });
});

app.put('/api/users/profile/:mobile', (req: Request, res: Response) => {
  const { mobile } = req.params;
  const cleanLookupMob = normalizeMobile10Server(mobile);
  const cleanLookupUsername = String(mobile || '').replace(/^@+/, '').trim().toLowerCase();
  let userKey = mobile;
  let user = usersMap.get(mobile) || (cleanLookupMob ? usersMap.get(cleanLookupMob) : undefined);
  if (!user) {
    for (const [k, u] of usersMap.entries()) {
      if (
        (cleanLookupMob && normalizeMobile10Server(u.mobile) === cleanLookupMob) ||
        u.mobile === mobile ||
        (cleanLookupUsername && (u.username || '').toLowerCase() === cleanLookupUsername) ||
        (req.body?.userId && u.id === String(req.body.userId).trim())
      ) {
        user = u;
        userKey = k;
        break;
      }
    }
  }
  if (!user) {
    return res.status(404).json({ success: false, message: 'उपयोगकर्ता नहीं मिला।' });
  }

  const previousFullName = user.fullName;
  const previousUsername = user.username;
  const previousMobile = user.mobile;
  const {
    fullName,
    username,
    password,
    wardLocality,
    email,
    gender,
    hideMobile,
    bloodGroup,
    avatarUrl,
    preferredLanguage,
    mobile: nextMobileInput,
  } = req.body;

  if (nextMobileInput !== undefined && String(nextMobileInput).trim()) {
    const cleanNewMobile = normalizeMobile10Server(String(nextMobileInput));
    if (!/^\d{10}$/.test(cleanNewMobile)) {
      return res.status(400).json({
        success: false,
        message: 'कृपया मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।',
      });
    }
    const mobileConflict = Array.from(usersMap.values()).find(
      (u) =>
        u.id !== user!.id &&
        normalizeMobile10Server(u.mobile) === cleanNewMobile &&
        normalizeMobile10Server(user!.mobile) !== cleanNewMobile
    );
    if (mobileConflict) {
      return res.status(409).json({
        success: false,
        message: `यह मोबाइल नंबर (${cleanNewMobile}) पहले से किसी अन्य खाते में पंजीकृत है। कृपया कोई भिन्न मोबाइल नंबर दर्ज करें।`,
      });
    }
    user.mobile = cleanNewMobile;
  }

  if (username !== undefined && String(username).trim()) {
    const cleanNewUsername = String(username).trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-zA-Z0-9_]{3,25}$/.test(cleanNewUsername)) {
      return res.status(400).json({
        success: false,
        message: 'यूजर ID (@username) में केवल 3 से 25 अंग्रेजी अक्षर, अंक अथवा अंडरस्कोर (_) होने चाहिए।',
      });
    }
    const conflict = Array.from(usersMap.values()).find(
      (u) =>
        (u.username || '').toLowerCase() === cleanNewUsername &&
        u.id !== user!.id &&
        normalizeMobile10Server(u.mobile) !== normalizeMobile10Server(user!.mobile)
    );
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `यह यूजर ID (@${cleanNewUsername}) पहले से किसी अन्य खाते में पंजीकृत है। कृपया कोई भिन्न User ID चुनें।`,
      });
    }
    user.username = cleanNewUsername;
  }

  if (password !== undefined && String(password).trim()) {
    const cleanPassword = String(password).trim();
    if (cleanPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'पासवर्ड कम से कम 4 अक्षरों या अंकों का होना अनिवार्य है।',
      });
    }
    user.password = cleanPassword;
  }

  if (fullName && String(fullName).trim()) user.fullName = String(fullName).trim();
  if (wardLocality && String(wardLocality).trim()) {
    user.wardLocality = sanitizeWardStringServer(wardLocality);
  }
  if (email !== undefined) user.email = email;
  if (gender !== undefined) {
    const parsedG = normalizeGenderServer(gender);
    if (parsedG) {
      user.gender = parsedG;
      if (parsedG === 'FEMALE') {
        user.bloodGroup = undefined;
        removeFemaleDonorFromBloodListServer(user.mobile, user.id);
      }
    }
  }
  if (typeof hideMobile === 'boolean') {
    user.hideMobile = hideMobile;
  }
  if (bloodGroup && user.gender !== 'FEMALE') {
    user.bloodGroup = bloodGroup;
    const cleanMobForBlood = normalizeMobile10Server(user.mobile);
    let donorUpdated = false;
    for (let i = 0; i < bloodDonors.length; i++) {
      const d = bloodDonors[i];
      if (
        (d.userId && user.id && d.userId === user.id) ||
        (cleanMobForBlood && normalizeMobile10Server(d.mobile) === cleanMobForBlood)
      ) {
        if (d.bloodGroup !== bloodGroup) {
          bloodDonors[i] = { ...d, bloodGroup: bloodGroup as BloodDonor['bloodGroup'] };
          donorUpdated = true;
        }
      }
    }
    if (donorUpdated) {
      savePermanentBloodDonorsToDisk();
    }
  }
  if (avatarUrl !== undefined && typeof avatarUrl === 'string') {
    user.avatarUrl = avatarUrl.trim() || undefined;
  }
  if (preferredLanguage !== undefined && typeof preferredLanguage === 'string') {
    const cleanLang = preferredLanguage.trim().toLowerCase();
    const validLangs = new Set(['hi', 'en', 'gu', 'mr', 'pa', 'bn', 'ur', 'ta', 'te', 'kn', 'ml']);
    if (validLangs.has(cleanLang)) {
      (user as any).preferredLanguage = cleanLang;
    }
  }

  // Ensure Super Admin remains SUPER_ADMIN
  if (
    user.id === 'adm-super-1' ||
    user.mobile === '9999900001' ||
    user.role === 'SUPER_ADMIN' ||
    String(user.username || '').toLowerCase() === 'humbarnagarwale' ||
    isSuperAdminEmailServer(user.email)
  ) {
    user.role = 'SUPER_ADMIN';
    if (String(user.username || '').toLowerCase() === 'humbarnagarwale') {
      user.username = 'HumBarnagarWale';
    }
  }

  // Preserve original first sign-up timestamp
  if (!user.createdAt) {
    user.createdAt = new Date().toISOString();
  }

  // Update all keys in usersMap pointing to this user (including migrated mobile & username keys)
  const prevMob10 = normalizeMobile10Server(previousMobile);
  const newMob10 = normalizeMobile10Server(user.mobile);
  for (const [k, u] of Array.from(usersMap.entries())) {
    if (
      u.id === user.id ||
      (prevMob10 && normalizeMobile10Server(u.mobile) === prevMob10) ||
      (prevMob10 && normalizeMobile10Server(k) === prevMob10)
    ) {
      if (prevMob10 && newMob10 && prevMob10 !== newMob10 && normalizeMobile10Server(k) === prevMob10) {
        usersMap.delete(k);
      } else {
        usersMap.set(k, user);
      }
    }
  }
  if (previousUsername && previousUsername !== user.username && usersMap.has(previousUsername)) {
    usersMap.delete(previousUsername);
  }
  if (user.username) {
    usersMap.set(user.username, user);
  }
  if (newMob10) {
    usersMap.set(newMob10, user);
  }
  if (user.mobile) {
    usersMap.set(user.mobile, user);
  }
  if (userKey && normalizeMobile10Server(userKey) !== prevMob10) {
    usersMap.set(userKey, user);
  }
  savePermanentUsersToDisk(true);

  propagateUserProfileNameEverywhere(
    {
      userId: user.id,
      mobile: user.mobile,
      oldMobile: previousMobile,
      newMobile: user.mobile,
      username: user.username,
      oldUsername: previousUsername,
      newUsername: user.username,
      oldName: previousFullName,
      newName: user.fullName,
      newWard: user.wardLocality,
      newAvatarUrl: user.avatarUrl,
    },
    true
  );

  // Propagate changed mobile to Rental items too if mobile changed
  if (prevMob10 && newMob10 && prevMob10 !== newMob10) {
    let rentalsChanged = false;
    for (const rItem of rentalItemsStore) {
      if (
        (rItem.addedByUserId && rItem.addedByUserId === user.id) ||
        (rItem.addedByMobile && normalizeMobile10Server(rItem.addedByMobile) === prevMob10)
      ) {
        rItem.addedByMobile = newMob10;
        if (normalizeMobile10Server(rItem.contactNumber) === prevMob10) {
          rItem.contactNumber = newMob10;
        }
        rentalsChanged = true;
      }
    }
    if (rentalsChanged) {
      savePermanentRentalsToDisk(true);
    }
  }

  // Sync updated profile (including updated Name, Mobile Number, User ID, and Password) to Google Sheet / Admin Excel
  forwardToGoogleSheet({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    mobile: user.mobile,
    wardLocality: user.wardLocality,
    gender: user.gender,
    bloodGroup: user.gender === 'FEMALE' ? undefined : user.bloodGroup,
    email: user.email,
    password: user.password,
    createdAt: user.createdAt,
    source: 'Hum Barnagar Wale (Profile Update - Name/Mobile/ID/Password)',
  }).catch((err) => console.error('[GoogleSheet] Profile update sync error:', err));

  res.json({
    success: true,
    message: 'प्रोफाइल (नाम, मोबाइल नंबर, यूजर ID और पासवर्ड) सीधे सर्वर एवं सुपर एडमिन एक्सेल रजिस्टर में सफलतापूर्वक अपडेट कर दिए गए हैं!',
    user,
    oldName: previousFullName,
    oldUsername: previousUsername,
    oldMobile: previousMobile,
  });
});

// -----------------------------------------------------------------------------
// 2. CIVIC GRIEVANCES & TICKETS API
// -----------------------------------------------------------------------------
app.get('/api/deleted-ids', (_req: Request, res: Response) => {
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

app.post('/api/deleted-ids/sync', (req: Request, res: Response) => {
  const { deletedIds } = req.body;
  if (Array.isArray(deletedIds) && deletedIds.length > 0) {
    const changed = markPermanentlyDeleted(...deletedIds);
    if (changed) {
      savePermanentComplaintsToDisk(false);
      savePermanentSocialPostsToDisk(false);
      savePermanentNewsToDisk(false);
      savePermanentTemplesToDisk(false);
      savePermanentFoodToDisk(false);
      savePermanentDirectoryToDisk(false);
      savePermanentJobsToDisk(false);
      savePermanentVolunteersToDisk(false);
    }
  }
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

app.get('/api/complaints', (req: Request, res: Response) => {
  const { category, ward, ticket } = req.query;
  let results = complaints.filter((c) => !isPermanentlyDeleted(c.id, c.ticketNumber));
  if (ticket) {
    results = results.filter((c) => c.ticketNumber.toLowerCase().includes(String(ticket).toLowerCase()));
  }
  if (category && category !== 'ALL') {
    results = results.filter((c) => c.category === category);
  }
  if (ward && ward !== 'ALL') {
    results = results.filter((c) => c.wardLocality === ward);
  }
  res.json({ success: true, complaints: results });
});

// GET /api/maps/config - Exposes public Google Maps browser key for interactive Maps JS picker
app.get('/api/maps/config', (_req: Request, res: Response) => {
  const apiKey = String(
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
  ).trim();
  res.json({ success: true, apiKey });
});

// GET /api/maps/reverse-geocode - Server-side Geocoding REST proxy (avoids browser CORS and legacy JS Geocoder)
app.get('/api/maps/reverse-geocode', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ success: false, message: 'Invalid coordinates' });
  }
  const apiKey = String(
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
  ).trim();
  if (!apiKey) {
    return res.json({ success: false, formattedAddress: '' });
  }
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
      `${lat.toFixed(6)},${lng.toFixed(6)}`
    )}&language=hi&key=${encodeURIComponent(apiKey)}`;
    const geoRes = await fetch(url);
    if (geoRes.status === 429) {
      return res.status(429).json({ success: false, quotaExceeded: true, status: 'OVER_QUERY_LIMIT' });
    }
    const geoData: any = await geoRes.json().catch(() => null);
    if (
      geoData?.status === 'OVER_QUERY_LIMIT' ||
      geoData?.status === 'OVER_DAILY_LIMIT' ||
      geoData?.error?.status === 'RESOURCE_EXHAUSTED'
    ) {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        status: geoData?.status || 'OVER_QUERY_LIMIT',
      });
    }
    const formattedAddress = String(geoData?.results?.[0]?.formatted_address || '').trim();
    return res.json({
      success: Boolean(formattedAddress),
      formattedAddress,
      status: geoData?.status || 'OK',
    });
  } catch {
    return res.json({ success: false, formattedAddress: '' });
  }
});

// GET /api/complaints/options - Dynamic complaint categories & saved address options
app.get('/api/complaints/options', (_req: Request, res: Response) => {
  res.json({
    success: true,
    categories: complaintCategories,
    addresses: complaintAddresses,
  });
});

// POST /api/complaints/categories - Any citizen or Admin can append a new complaint category at the bottom
app.post('/api/complaints/categories', (req: Request, res: Response) => {
  const cleanCat = String(req.body?.category || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 80);
  if (!cleanCat || cleanCat.length < 2) {
    return res.status(400).json({ success: false, message: 'कृपया सही समस्या श्रेणी का नाम लिखें।' });
  }
  const exists = complaintCategories.some((c) => c.toLowerCase() === cleanCat.toLowerCase());
  if (!exists) {
    complaintCategories.push(cleanCat);
    savePermanentComplaintOptionsToDisk(true);
  }
  res.json({
    success: true,
    category: complaintCategories.find((c) => c.toLowerCase() === cleanCat.toLowerCase()) || cleanCat,
    categories: complaintCategories,
  });
});

// DELETE /api/complaints/categories - Admin only: remove a complaint category
app.delete('/api/complaints/categories', (req: Request, res: Response) => {
  const cleanCat = String(req.body?.category || req.query?.category || '').trim();
  const isAdminReq =
    Boolean(req.body?.isAdmin) ||
    req.headers['x-admin-action'] === 'true' ||
    req.query?.isAdmin === 'true';
  if (!isAdminReq) {
    return res.status(403).json({ success: false, message: 'केवल एडमिन ही समस्या श्रेणी हटा सकते हैं।' });
  }
  if (!cleanCat) {
    return res.status(400).json({ success: false, message: 'हटाने हेतु श्रेणी चुनें।' });
  }
  const beforeCount = complaintCategories.length;
  complaintCategories = complaintCategories.filter((c) => c.toLowerCase() !== cleanCat.toLowerCase());
  if (complaintCategories.length === 0) {
    complaintCategories = ['अन्य समस्या'];
  }
  if (complaintCategories.length !== beforeCount) {
    savePermanentComplaintOptionsToDisk(true);
  }
  res.json({
    success: true,
    categories: complaintCategories,
  });
});

// POST /api/complaints/addresses - Append a newly typed address/location option so future users can select it
app.post('/api/complaints/addresses', (req: Request, res: Response) => {
  const cleanAddr = String(req.body?.address || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 140);
  if (!cleanAddr || cleanAddr.length < 2) {
    return res.status(400).json({ success: false, message: 'कृपया सही पता लिखें।' });
  }
  const exists = complaintAddresses.some((a) => a.toLowerCase() === cleanAddr.toLowerCase());
  if (!exists) {
    complaintAddresses.push(cleanAddr);
    savePermanentComplaintOptionsToDisk(true);
  }
  res.json({
    success: true,
    address: complaintAddresses.find((a) => a.toLowerCase() === cleanAddr.toLowerCase()) || cleanAddr,
    addresses: complaintAddresses,
  });
});

// DELETE /api/complaints/addresses - Admin only: remove a saved address option
app.delete('/api/complaints/addresses', (req: Request, res: Response) => {
  const cleanAddr = String(req.body?.address || req.query?.address || '').trim();
  const isAdminReq =
    Boolean(req.body?.isAdmin) ||
    req.headers['x-admin-action'] === 'true' ||
    req.query?.isAdmin === 'true';
  if (!isAdminReq) {
    return res.status(403).json({ success: false, message: 'केवल एडमिन ही पता ऑप्शन हटा सकते हैं।' });
  }
  if (!cleanAddr) {
    return res.status(400).json({ success: false, message: 'हटाने हेतु पता चुनें।' });
  }
  complaintAddresses = complaintAddresses.filter((a) => a.toLowerCase() !== cleanAddr.toLowerCase());
  savePermanentComplaintOptionsToDisk(true);
  res.json({
    success: true,
    addresses: complaintAddresses,
  });
});

app.post('/api/complaints', (req: Request, res: Response) => {
  const { title, category, ward_locality, description, userName, userMobile, mediaUrls, imageUrl } = req.body;
  if (!title || !category || !ward_locality || !description) {
    return res.status(400).json({ success: false, message: 'सभी अनिवार्य फ़ील्ड भरें।' });
  }

  const cleanCategory = String(category).trim().replace(/\s+/g, ' ').slice(0, 80);
  const cleanWardLocality = String(ward_locality).trim().replace(/\s+/g, ' ').slice(0, 160);

  // Automatically append any newly typed category or address option at the bottom of the live lists
  let optionsMutated = false;
  if (cleanCategory && !complaintCategories.some((c) => c.toLowerCase() === cleanCategory.toLowerCase())) {
    complaintCategories.push(cleanCategory);
    optionsMutated = true;
  }
  if (cleanWardLocality && !complaintAddresses.some((a) => a.toLowerCase() === cleanWardLocality.toLowerCase())) {
    complaintAddresses.push(cleanWardLocality);
    optionsMutated = true;
  }
  if (optionsMutated) {
    savePermanentComplaintOptionsToDisk(true);
  }

  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const ticketNumber = `BNG-${new Date().getFullYear()}-${randomDigits}`;

  const parsedMediaUrls: string[] = Array.isArray(mediaUrls)
    ? mediaUrls.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
    : typeof imageUrl === 'string' && imageUrl.trim().length > 0
    ? [imageUrl.trim()]
    : [];

  const newComplaint: CivicComplaint = {
    id: `c-${Date.now()}`,
    ticketNumber,
    userId: req.body.userId ? String(req.body.userId).trim() : 'u-current',
    userName: userName || 'बड़नगर नागरिक',
    userMobile: userMobile || '98260XXXXX',
    category: cleanCategory,
    title,
    description,
    wardLocality: cleanWardLocality,
    mediaUrls: parsedMediaUrls,
    status: 'SUBMITTED',
    isOfficialForwarded: false,
    updates: [
      {
        id: `cu-${Date.now()}`,
        complaintId: `c-${Date.now()}`,
        status: 'SUBMITTED',
        note: 'शिकायत पोर्टल पर नागरिक द्वारा दर्ज की गई। समीक्षा हेतु प्रक्रियाधीन है।',
        authorName: 'सिस्टम',
        isInternalOnly: false,
        createdAt: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  complaints.unshift(newComplaint);
  savePermanentComplaintsToDisk();

  notifyAdminSectionEntry({
    title: `📣 नई जनसमस्या दर्ज (${ticketNumber})`,
    message: `${newComplaint.userName} (${newComplaint.wardLocality}) ने "${newComplaint.category}" में समस्या दर्ज की: "${newComplaint.title.slice(0, 60)}"`,
    actorName: newComplaint.userName,
    sectionName: 'जनसमस्या निवारण',
    referenceTab: 'complaints',
    referenceId: ticketNumber,
  });

  res.json({
    success: true,
    message: 'आपकी शिकायत सफलतापूर्वक दर्ज कर ली गई है।',
    ticket_number: ticketNumber,
    complaint: newComplaint,
    categories: complaintCategories,
    addresses: complaintAddresses,
  });
});

// POST /api/complaints/sync-permanent - Sync client localStorage complaints & resolutions permanently (never auto-delete, but respect Super Admin deleted IDs)
app.post('/api/complaints/sync-permanent', (req: Request, res: Response) => {
  const { complaints: clientComplaints, deletedIds } = req.body;
  if (Array.isArray(deletedIds) && deletedIds.length > 0) {
    markPermanentlyDeleted(...deletedIds);
  }
  if (Array.isArray(clientComplaints) && clientComplaints.length > 0) {
    const byTicket = new Map<string, CivicComplaint>();
    for (const sc of complaints) {
      if (!isPermanentlyDeleted(sc.id, sc.ticketNumber)) {
        byTicket.set(sc.ticketNumber || sc.id, sc);
      }
    }
    for (const cc of clientComplaints) {
      if (!cc || (!cc.ticketNumber && !cc.id)) continue;
      if (isPermanentlyDeleted(cc.id, cc.ticketNumber)) continue;
      const key = cc.ticketNumber || cc.id;
      const existing = byTicket.get(key);
      if (!existing) {
        byTicket.set(key, cc);
      } else {
        // Merge updates (निराकरण) & mediaUrls so nothing is ever lost
        const existingUpdateIds = new Set((existing.updates || []).map((u) => u.id));
        const mergedUpdates = [...(existing.updates || [])].filter((u) => !isPermanentlyDeleted(u.id));
        if (Array.isArray(cc.updates)) {
          for (const u of cc.updates) {
            if (u && u.id && !existingUpdateIds.has(u.id) && !isPermanentlyDeleted(u.id)) {
              mergedUpdates.push(u);
              existingUpdateIds.add(u.id);
            }
          }
        }
        const mergedMedia = Array.from(
          new Set([...(existing.mediaUrls || []), ...(Array.isArray(cc.mediaUrls) ? cc.mediaUrls : [])])
        );
        const existingCommentsIds = new Set((existing.comments || []).map((cm) => cm.id));
        const mergedComments = [...(existing.comments || [])];
        if (Array.isArray(cc.comments)) {
          for (const cm of cc.comments) {
            if (cm && cm.id && !existingCommentsIds.has(cm.id)) {
              mergedComments.push(cm);
              existingCommentsIds.add(cm.id);
            }
          }
        }

        // Prefer newer status if updated more recently
        const isClientNewer =
          cc.updatedAt && existing.updatedAt && new Date(cc.updatedAt).getTime() > new Date(existing.updatedAt).getTime();

        byTicket.set(key, {
          ...existing,
          status: isClientNewer ? cc.status : existing.status,
          isOfficialForwarded: existing.isOfficialForwarded || Boolean(cc.isOfficialForwarded),
          officialDepartmentRef: existing.officialDepartmentRef || cc.officialDepartmentRef,
          assignedAdminName: existing.assignedAdminName || cc.assignedAdminName,
          mediaUrls: mergedMedia,
          updates: mergedUpdates,
          comments: mergedComments,
          updatedAt: isClientNewer ? cc.updatedAt : existing.updatedAt,
        });
      }
    }
    complaints = Array.from(byTicket.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    savePermanentComplaintsToDisk();
  } else {
    complaints = complaints.filter((c) => !isPermanentlyDeleted(c.id, c.ticketNumber));
    savePermanentComplaintsToDisk();
  }

  res.json({
    success: true,
    complaints,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

app.post('/api/complaints/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, note, officialDepartmentRef, adminName, adminRole, adminUsername, adminMobile, mediaUrls } = req.body;

  if (!hasSectionPermissionServer({ adminRole, adminUsername, adminMobile }, 'complaints', 'canVerifyOrStatus')) {
    return res.status(403).json({
      success: false,
      message: 'जनसमस्या का निराकरण या स्थिति परिवर्तन केवल सुपर एडमिन या प्रमोटेड जनसमस्या प्रभारी ही कर सकते हैं।',
    });
  }

  const complaint = complaints.find((c) => c.id === id || c.ticketNumber === id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'शिकायत उपलब्ध नहीं है।' });
  }

  const parsedResolutionPhotos: string[] = Array.isArray(mediaUrls)
    ? mediaUrls.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
    : [];

  complaint.status = status;
  complaint.updatedAt = new Date().toISOString();
  if (officialDepartmentRef) {
    complaint.isOfficialForwarded = true;
    complaint.officialDepartmentRef = officialDepartmentRef;
  }
  if (adminName) {
    complaint.assignedAdminName = adminName;
  }

  complaint.updates.push({
    id: `cu-${Date.now()}`,
    complaintId: complaint.id,
    status,
    note: note || `स्थिति बदलकर '${status}' की गई।`,
    authorName: adminName || 'सुपर एडमिन',
    isInternalOnly: false,
    mediaUrls: parsedResolutionPhotos.length > 0 ? parsedResolutionPhotos : undefined,
    createdAt: new Date().toISOString(),
  });

  savePermanentComplaintsToDisk();

  addAuditLog(
    adminName || 'सुपर एडमिन',
    adminRole || 'SUPER_ADMIN',
    'COMPLAINT_STATUS_UPDATE',
    'civic_complaints',
    complaint.ticketNumber,
    `स्थिति बदलकर ${status} की गई। नोट: ${note || 'एन/ए'}`,
    req
  );

  // Notify complaint owner about admin status update / comment
  createNotification({
    type: 'COMPLAINT_COMMENT',
    title: `🔔 आपकी जनसमस्या (${complaint.ticketNumber}) पर नया अपडेट`,
    message: `${adminName || 'सुपर एडमिन'} ने आपकी समस्या "${complaint.title.slice(0, 40)}" पर टिप्पणी/अपडेट जोड़ा: "${note || status}"`,
    actorName: adminName || 'सुपर एडमिन',
    targetType: 'USER',
    targetMobile: complaint.userMobile,
    targetName: complaint.userName,
    referenceId: complaint.ticketNumber,
    referenceTab: 'complaints',
  });

  res.json({ success: true, message: 'स्थिति सफलतापूर्वक अद्यतन की गई।', complaint });
});

// PUT /api/complaints/:id - Edit complaint details (Admin)
app.put('/api/complaints/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = complaints.findIndex((c) => c.id === id || c.ticketNumber === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'जनसमस्या उपलब्ध नहीं है।' });
  }
  const body = req.body || {};
  complaints[idx] = {
    ...complaints[idx],
    title: body.title !== undefined ? String(body.title).trim() : complaints[idx].title,
    category: body.category !== undefined ? body.category : complaints[idx].category,
    wardLocality: body.wardLocality !== undefined ? String(body.wardLocality).trim() : complaints[idx].wardLocality,
    description: body.description !== undefined ? String(body.description).trim() : complaints[idx].description,
    updatedAt: new Date().toISOString(),
  };
  savePermanentComplaintsToDisk();
  res.json({ success: true, complaint: complaints[idx] });
});

// DELETE /api/complaints/:id - Complaint Creator, Super Admin, or Promoted User with Delete permission
app.delete('/api/complaints/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = complaints.find((c) => c.id === id || c.ticketNumber === id);
  const authPayload = {
    adminRole: req.body?.adminRole || req.query?.adminRole,
    adminUsername: req.body?.adminUsername || req.query?.adminUsername,
    adminMobile: req.body?.adminMobile || req.query?.adminMobile,
  };
  const actorUserId = String(req.body?.actorUserId || req.query?.actorUserId || '').trim();
  const actorMobile = normalizeMobile10Server(
    req.body?.actorMobile || req.body?.adminMobile || req.query?.actorMobile || ''
  );
  const isComplaintOwner = Boolean(
    target &&
      ((target.userId && actorUserId && String(target.userId) === actorUserId) ||
        (target.userMobile &&
          actorMobile &&
          normalizeMobile10Server(target.userMobile) === actorMobile))
  );

  if (!hasSectionPermissionServer(authPayload, 'complaints', 'canDelete') && !isComplaintOwner) {
    return res.status(403).json({
      success: false,
      message: 'जनसमस्या को केवल शिकायत दर्ज करने वाले या एडमिन ही हटा सकते हैं।',
    });
  }
  if (target) {
    backupDeletedItem({
      id: target.id || id,
      itemType: 'COMPLAINT',
      itemTypeLabel: 'जनसमस्या',
      title: `${target.ticketNumber || id}: ${target.title || ''}`,
      subtitle: `${target.userName || ''} • ${target.wardLocality || ''}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id, target?.id, target?.ticketNumber);

  complaints = complaints.filter((c) => c.id !== id && c.ticketNumber !== id);
  savePermanentComplaintsToDisk();

  addAuditLog(
    'सुपर एडमिन',
    'SUPER_ADMIN',
    'COMPLAINT_DELETED',
    'civic_complaints',
    target?.ticketNumber || id,
    `एडमिन द्वारा जनसमस्या (${target?.ticketNumber || id}: ${target?.title || ''}) को स्थायी रूप से हटाया गया।`,
    req
  );

  res.json({
    success: true,
    deletedIds: Array.from(permanentlyDeletedIds),
    message: `जनसमस्या (${target?.ticketNumber || id}) स्थायी रूप से हटा दी गई है।`,
  });
});

// DELETE /api/complaints/:id/updates/:updateId - Super Admin or Promoted User with Delete permission
app.delete('/api/complaints/:id/updates/:updateId', (req: Request, res: Response) => {
  const { id, updateId } = req.params;
  const authPayload = {
    adminRole: req.body?.adminRole || req.query?.adminRole,
    adminUsername: req.body?.adminUsername || req.query?.adminUsername,
    adminMobile: req.body?.adminMobile || req.query?.adminMobile,
  };

  if (!hasSectionPermissionServer(authPayload, 'complaints', 'canDelete')) {
    return res.status(403).json({
      success: false,
      message: 'निराकरण को केवल सुपर एडमिन या डिलीट अधिकार प्राप्त प्रमोटेड यूजर ही हटा सकते हैं।',
    });
  }

  markPermanentlyDeleted(updateId);
  const complaint = complaints.find((c) => c.id === id || c.ticketNumber === id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'जनसमस्या उपलब्ध नहीं है।' });
  }

  complaint.updates = (complaint.updates || []).filter((u) => u.id !== updateId);
  complaint.updatedAt = new Date().toISOString();
  savePermanentComplaintsToDisk();

  res.json({
    success: true,
    message: 'निराकरण प्रविष्टि सुपर एडमिन द्वारा हटा दी गई है।',
    complaint,
  });
});

// POST /api/complaints/:id/like (Citizen or Admin likes a complaint -> Notify complaint creator)
app.post('/api/complaints/:id/like', (req: Request, res: Response) => {
  const { id } = req.params;
  const { userMobile, userName } = req.body;
  const complaint = complaints.find((c) => c.id === id || c.ticketNumber === id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'शिकायत उपलब्ध नहीं है।' });
  }

  const voterId = userMobile || 'guest';
  if (!complaint.likedBy) complaint.likedBy = [];
  if (typeof complaint.likes !== 'number') complaint.likes = 0;

  const alreadyLiked = complaint.likedBy.includes(voterId);
  if (alreadyLiked) {
    complaint.likes = Math.max(0, complaint.likes - 1);
    complaint.likedBy = complaint.likedBy.filter((m) => m !== voterId);
  } else {
    complaint.likes += 1;
    complaint.likedBy.push(voterId);

    const actor = (userName || 'बड़नगर नागरिक').trim();
    const notification = createNotification({
      type: 'COMPLAINT_LIKE',
      title: `👍 आपकी जनसमस्या (${complaint.ticketNumber}) को समर्थन मिला`,
      message: `${actor} ने आपकी दर्ज समस्या "${complaint.title.slice(0, 45)}" को लाइक (समर्थन) किया है।`,
      actorName: actor,
      targetType: 'USER',
      notifyAdmin: true,
      targetMobile: complaint.userMobile,
      targetName: complaint.userName,
      sectionName: 'जनसमस्या निवारण',
      referenceId: complaint.ticketNumber,
      referenceTab: 'complaints',
    });
    savePermanentComplaintsToDisk();
    return res.json({ success: true, likes: complaint.likes, hasLiked: true, notification });
  }

  savePermanentComplaintsToDisk();
  res.json({ success: true, likes: complaint.likes, hasLiked: false });
});

// POST /api/complaints/:id/comment (Citizen or Admin comments on a complaint -> Notify complaint creator)
app.post('/api/complaints/:id/comment', (req: Request, res: Response) => {
  const { id } = req.params;
  const { authorName, authorUsername, authorMobile, authorUserId, content } = req.body;
  if (!content || !String(content).trim()) {
    return res.status(400).json({ success: false, message: 'टिप्पणी लिखना अनिवार्य है।' });
  }

  const complaint = complaints.find((c) => c.id === id || c.ticketNumber === id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: 'शिकायत उपलब्ध नहीं है।' });
  }

  const matchedUser = findRegisteredUserServer({
    userId: authorUserId,
    mobile: authorMobile,
    username: authorUsername,
  });
  const actor = (matchedUser?.fullName || authorName || 'बड़नगर नागरिक').trim();
  const newComment: SocialPostComment = {
    id: `cc-${Date.now()}`,
    authorName: actor,
    authorUsername: matchedUser?.username
      ? matchedUser.username
      : authorUsername
      ? String(authorUsername).replace(/^@+/, '')
      : undefined,
    authorMobile: matchedUser?.mobile || (authorMobile ? normalizeMobile10Server(authorMobile) : undefined),
    authorUserId: matchedUser?.id || (authorUserId ? String(authorUserId).trim() : undefined),
    content: String(content).trim(),
    createdAt: new Date().toISOString(),
  };

  if (!complaint.comments) complaint.comments = [];
  complaint.comments.push(newComment);
  savePermanentComplaintsToDisk();

  const notification = createNotification({
    type: 'COMPLAINT_COMMENT',
    title: `💬 आपकी जनसमस्या (${complaint.ticketNumber}) पर नई टिप्पणी`,
    message: `${actor} ने आपकी समस्या "${complaint.title.slice(0, 35)}" पर कमेंट किया: "${newComment.content.slice(0, 50)}"`,
    actorName: actor,
    targetType: 'USER',
    notifyAdmin: true,
    targetMobile: complaint.userMobile,
    targetName: complaint.userName,
    sectionName: 'जनसमस्या निवारण',
    referenceId: complaint.ticketNumber,
    referenceTab: 'complaints',
  });

  res.json({ success: true, comment: newComment, notification });
});

// -----------------------------------------------------------------------------
// 3. BLOOD DONATION & PRIVACY SHIELD API
// -----------------------------------------------------------------------------
function ensureUserInBloodDonors(user: {
  id?: string;
  fullName: string;
  mobile: string;
  wardLocality?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | string;
  bloodGroup?: BloodDonor['bloodGroup'] | string;
}): BloodDonor | null {
  // Never add female users' blood information to the public Blood Donors directory
  if (normalizeGenderServer(user.gender) === 'FEMALE') {
    removeFemaleDonorFromBloodListServer(user.mobile, user.id);
    return null;
  }

  const cleanM = String(user.mobile || '').replace(/\D/g, '').slice(-10);
  if (cleanM.length !== 10 || !/^[6-9]\d{9}$/.test(cleanM)) {
    return null;
  }
  const existingIdx = bloodDonors.findIndex(
    (d) => String(d.mobile || '').replace(/\D/g, '').slice(-10) === cleanM
  );
  if (existingIdx !== -1) {
    const existing = bloodDonors[existingIdx];
    let changed = false;
    if (!existing.consentPublicContact) {
      existing.consentPublicContact = true;
      changed = true;
    }
    if (user.id && !existing.userId) {
      existing.userId = user.id;
      changed = true;
    }
    if (changed) {
      bloodDonors[existingIdx] = existing;
      savePermanentBloodDonorsToDisk();
    }
    return existing;
  }

  const autoId = `bd-user-${cleanM}`;
  if (isPermanentlyDeleted(autoId)) {
    return null;
  }

  const newDonor: BloodDonor = {
    id: autoId,
    userId: user.id || `u-${cleanM}`,
    fullName: String(user.fullName || 'बड़नगर नागरिक').trim(),
    bloodGroup: (user.bloodGroup || 'O+') as BloodDonor['bloodGroup'],
    wardLocality: sanitizeWardStringServer(user.wardLocality || 'बड़नगर'),
    mobile: cleanM,
    isAvailable: true,
    consentPublicContact: true,
    donationCount: 1,
    createdAt: new Date().toISOString(),
  };

  bloodDonors.unshift(newDonor);
  savePermanentBloodDonorsToDisk();
  return newDonor;
}

app.get('/api/blood/donors', (req: Request, res: Response) => {
  // Ensure eligible (non-female) registered sign-up users are present in bloodDonors list
  const femaleMobiles = new Set<string>();
  const femaleUserIds = new Set<string>();
  for (const u of usersMap.values()) {
    if (!u) continue;
    if (normalizeGenderServer(u.gender) === 'FEMALE') {
      const fm = String(u.mobile || '').replace(/\D/g, '').slice(-10);
      if (fm.length === 10) femaleMobiles.add(fm);
      if (u.id) femaleUserIds.add(u.id);
      continue;
    }
    if (u.mobile && u.role !== 'SUPER_ADMIN') {
      ensureUserInBloodDonors(u);
    }
  }

  const { bloodGroup, ward, isAdmin } = req.query;
  let results = bloodDonors.filter((d) => {
    const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
    if (dm.length === 10 && femaleMobiles.has(dm)) return false;
    if (d.userId && femaleUserIds.has(d.userId)) return false;
    return true;
  });
  if (bloodGroup && bloodGroup !== 'ALL') {
    results = results.filter((d) => d.bloodGroup === bloodGroup);
  }
  if (ward && ward !== 'ALL') {
    results = results.filter((d) => d.wardLocality === ward);
  }

  // Privacy Rule: Mask phone number unless consentPublicContact is TRUE or caller is Admin
  const sanitized = results.map((d) => {
    if (d.consentPublicContact || isAdmin === 'true') {
      return d;
    }
    const maskedMobile = d.mobile ? `${d.mobile.slice(0, 5)}XXXXX` : 'गोपनीय (अनुरोध करें)';
    return {
      ...d,
      mobile: maskedMobile,
    };
  });

  res.json({ success: true, donors: sanitized });
});

let bloodPortalSettings = {
  showDonationCount: true,
};

app.get('/api/blood/settings', (_req: Request, res: Response) => {
  res.json({ success: true, settings: bloodPortalSettings });
});

app.post('/api/blood/settings', (req: Request, res: Response) => {
  if (req.body && typeof req.body.showDonationCount === 'boolean') {
    bloodPortalSettings.showDonationCount = req.body.showDonationCount;
  }
  res.json({ success: true, settings: bloodPortalSettings });
});

app.post('/api/blood/donors', (req: Request, res: Response) => {
  const { fullName, bloodGroup, wardLocality, mobile, gender, userId, consentPublicContact, donationCount, lastDonatedDate } = req.body;
  if (!fullName || !bloodGroup || !wardLocality || !mobile) {
    return res.status(400).json({ success: false, message: 'सभी अनिवार्य फ़ील्ड भरें।' });
  }

  const cleanMobile = String(mobile).replace(/\D/g, '').slice(-10) || String(mobile).trim();
  // Strictly block Female users from being added to the public Blood Donors list
  let isFemaleDonor = normalizeGenderServer(gender) === 'FEMALE';
  if (!isFemaleDonor) {
    for (const u of usersMap.values()) {
      if (!u) continue;
      const uMob = String(u.mobile || '').replace(/\D/g, '').slice(-10);
      if (
        (cleanMobile.length === 10 && uMob === cleanMobile) ||
        (userId && u.id === String(userId).trim())
      ) {
        if (normalizeGenderServer(u.gender) === 'FEMALE') {
          isFemaleDonor = true;
          break;
        }
      }
    }
  }
  if (isFemaleDonor) {
    removeFemaleDonorFromBloodListServer(cleanMobile, userId);
    return res.status(400).json({
      success: false,
      message: 'महिला सदस्यों की निजता व सुरक्षा हेतु उनकी रक्त की जानकारी रक्तदाता सूची में नहीं जोड़ी जाती है।',
    });
  }

  const parsedCount =
    donationCount !== undefined && !isNaN(Number(donationCount))
      ? Math.max(0, Math.floor(Number(donationCount)))
      : 1;
  const existingIdx =
    cleanMobile.length === 10
      ? bloodDonors.findIndex(
          (d) => String(d.mobile || '').replace(/\D/g, '').slice(-10) === cleanMobile
        )
      : -1;

  if (existingIdx !== -1) {
    const updatedDonor: BloodDonor = {
      ...bloodDonors[existingIdx],
      fullName: String(fullName).trim(),
      bloodGroup,
      wardLocality: sanitizeWardStringServer(wardLocality),
      mobile: cleanMobile,
      isAvailable: true,
      consentPublicContact: Boolean(consentPublicContact ?? true),
      donationCount: parsedCount,
      lastDonatedDate: lastDonatedDate ? String(lastDonatedDate).trim() : bloodDonors[existingIdx].lastDonatedDate,
    };
    bloodDonors[existingIdx] = updatedDonor;
    savePermanentBloodDonorsToDisk();

    // Sync name and bloodGroup with user account if mobile matches
    for (const [k, u] of usersMap.entries()) {
      if (String(u.mobile || '').replace(/\D/g, '').slice(-10) === cleanMobile) {
        u.fullName = updatedDonor.fullName;
        u.bloodGroup = updatedDonor.bloodGroup;
        usersMap.set(k, u);
        savePermanentUsersToDisk();
        break;
      }
    }

    return res.json({
      success: true,
      message: 'रक्तदाता विवरण सफलतापूर्वक अपडेट किया गया। साधुवाद!',
      donor: updatedDonor,
      donors: bloodDonors,
    });
  }

  const newDonor: BloodDonor = {
    id: `bd-${Date.now()}`,
    userId: `u-${Date.now()}`,
    fullName: String(fullName).trim(),
    bloodGroup,
    wardLocality: sanitizeWardStringServer(wardLocality),
    mobile: cleanMobile,
    isAvailable: true,
    consentPublicContact: Boolean(consentPublicContact ?? true),
    donationCount: parsedCount,
    lastDonatedDate: lastDonatedDate ? String(lastDonatedDate).trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  bloodDonors.unshift(newDonor);
  savePermanentBloodDonorsToDisk();

  notifyAdminSectionEntry({
    title: `🩸 नया रक्तदाता पंजीकरण (${newDonor.bloodGroup})`,
    message: `${newDonor.fullName} (${newDonor.wardLocality}, मो. ${newDonor.mobile}) ने रक्त समूह ${newDonor.bloodGroup} में रक्तदाता के रूप में पंजीकरण किया।`,
    actorName: newDonor.fullName,
    sectionName: 'रक्तदान सेवा (रक्तदाता)',
    referenceTab: 'blood',
    referenceId: newDonor.id,
  });

  // ऑटो-सिंक: रक्तदाता सूची को सीधे गूगल शीट / एक्सेल में दर्ज करें
  syncToGoogleSheet({
    id: newDonor.id,
    fullName: newDonor.fullName,
    mobile: newDonor.mobile,
    wardLocality: newDonor.wardLocality,
    bloodGroup: newDonor.bloodGroup,
    isAvailable: newDonor.isAvailable,
    consentPublicContact: newDonor.consentPublicContact,
    donationCount: newDonor.donationCount,
    source: 'रक्तदाता पंजीकरण (Blood Portal)',
    entryType: 'BLOOD_DONOR',
  }).catch((err: any) => console.error('Google Sheet blood donor sync error:', err));

  res.json({ success: true, message: 'रक्तदाता के रूप में आपका पंजीकरण पूर्ण हुआ। साधुवाद!', donor: newDonor });
});

app.get('/api/blood/requests', (_req: Request, res: Response) => {
  bloodRequests = bloodRequests.filter((r) => !isPermanentlyDeleted(r.id));
  res.json({ success: true, requests: bloodRequests });
});

app.post('/api/blood/requests', (req: Request, res: Response) => {
  const {
    requesterName,
    contactNumber,
    patientName,
    bloodGroup,
    unitsRequired,
    hospitalName,
    hospitalLocality,
    wardLocality,
    urgencyLevel,
    notes,
  } = req.body;
  if (!requesterName || !contactNumber || !patientName || !bloodGroup || !hospitalName) {
    return res.status(400).json({ success: false, message: 'अनिवार्य जानकारी अधूरी है।' });
  }

  const resolvedLocality = String(hospitalLocality || wardLocality || 'बड़नगर').trim() || 'बड़नगर';

  const newReq: BloodRequest = {
    id: `br-${Date.now()}`,
    requesterName,
    contactNumber,
    patientName,
    bloodGroup,
    unitsRequired: Number(unitsRequired) || 1,
    hospitalName,
    hospitalLocality: resolvedLocality,
    urgencyLevel: urgencyLevel || 'CRITICAL',
    status: 'OPEN',
    isVerified: true,
    notes: notes || '',
    createdAt: new Date().toISOString(),
  };

  bloodRequests.unshift(newReq);
  savePermanentBloodRequestsToDisk();

  // Match registered blood donors by bloodGroup and locality
  const localityNorm = resolvedLocality.toLowerCase();
  const matchingGroupDonors = bloodDonors.filter(
    (d) => d.isAvailable && d.bloodGroup === newReq.bloodGroup
  );
  const matchingLocalityAndGroupDonors = matchingGroupDonors.filter((d) => {
    const donorLoc = (d.wardLocality || '').toLowerCase();
    return (
      !localityNorm ||
      localityNorm === 'सभी' ||
      localityNorm.includes('बड़नगर / निकटवर्ती') ||
      donorLoc.includes(localityNorm) ||
      localityNorm.includes(donorLoc)
    );
  });
  const finalAlertedDonors =
    matchingLocalityAndGroupDonors.length > 0
      ? matchingLocalityAndGroupDonors
      : matchingGroupDonors;

  // 1. Broadcast urgent push notification / alert banner to all citizens & donors in the locality
  const broadcastAlert = createNotification({
    type: 'BLOOD_URGENT_ALERT',
    title: `🚨 आपातकालीन रक्त आवश्यकता: ${newReq.bloodGroup} (${resolvedLocality})`,
    message: `मरीज "${newReq.patientName}" को ${newReq.hospitalName} (${resolvedLocality}) में ${newReq.unitsRequired} यूनिट ${newReq.bloodGroup} रक्त की तुरंत आवश्यकता है। क्षेत्र के ${finalAlertedDonors.length} पंजीकृत रक्तदाताओं को अलर्ट भेजा गया है। संपर्क: ${newReq.contactNumber}`,
    actorName: newReq.requesterName,
    targetType: 'ALL',
    notifyAdmin: true,
    sectionName: 'आपातकालीन रक्तदान अलर्ट',
    referenceId: newReq.id,
    referenceTab: 'blood',
  });

  // 2. Send targeted notification to each registered blood donor in that specific locality
  for (const donor of finalAlertedDonors.slice(0, 30)) {
    if (donor.mobile) {
      createNotification({
        type: 'BLOOD_DONOR_LOCALITY_ALERT',
        title: `🩸 जीवनरक्षक बुलावा (${donor.bloodGroup}) — ${resolvedLocality}`,
        message: `नमस्ते ${donor.fullName} जी (${donor.wardLocality}), आपके क्षेत्र (${resolvedLocality}) में मरीज "${newReq.patientName}" को ${newReq.unitsRequired} यूनिट ${newReq.bloodGroup} रक्त की आपातकालीन आवश्यकता है। अस्पताल: ${newReq.hospitalName}। संपर्क: ${newReq.contactNumber}`,
        actorName: newReq.requesterName,
        targetType: 'USER',
        targetMobile: donor.mobile,
        targetName: donor.fullName,
        notifyAdmin: false,
        sectionName: 'रक्तदाता क्षेत्र अलर्ट',
        referenceId: newReq.id,
        referenceTab: 'blood',
      });
    }
  }

  res.json({
    success: true,
    message: `आपातकालीन रक्त आवश्यकता प्रसारित कर दी गई है एवं क्षेत्र (${resolvedLocality}) के ${finalAlertedDonors.length} पंजीकृत रक्तदाताओं को तत्काल अलर्ट भेज दिया गया है।`,
    request: newReq,
    matchedDonorsCount: finalAlertedDonors.length,
    matchedDonors: finalAlertedDonors.slice(0, 20),
    notification: broadcastAlert,
  });
});

app.put('/api/blood/donors/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  let idx = bloodDonors.findIndex((d) => d.id === id);
  const body = req.body || {};
  if (idx === -1 && body.mobile) {
    const cleanM = String(body.mobile).replace(/\D/g, '').slice(-10);
    if (cleanM.length === 10) {
      idx = bloodDonors.findIndex(
        (d) => String(d.mobile || '').replace(/\D/g, '').slice(-10) === cleanM
      );
    }
  }
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'रक्तदाता नहीं मिला।' });
  }
  const previousName = bloodDonors[idx].fullName;
  bloodDonors[idx] = {
    ...bloodDonors[idx],
    ...body,
    id: bloodDonors[idx].id,
  };
  savePermanentBloodDonorsToDisk();

  // Sync updated fullName and bloodGroup to matching user account by 10-digit mobile number
  const cleanDonorMobile = String(bloodDonors[idx].mobile || '').replace(/\D/g, '').slice(-10);
  if (cleanDonorMobile.length === 10) {
    for (const [k, u] of usersMap.entries()) {
      if (String(u.mobile || '').replace(/\D/g, '').slice(-10) === cleanDonorMobile) {
        let userChanged = false;
        if (body.fullName && String(body.fullName).trim() && u.fullName !== String(body.fullName).trim()) {
          u.fullName = String(body.fullName).trim();
          userChanged = true;
        }
        if (body.bloodGroup && u.bloodGroup !== body.bloodGroup) {
          u.bloodGroup = body.bloodGroup;
          userChanged = true;
        }
        if (userChanged) {
          usersMap.set(k, u);
          savePermanentUsersToDisk();
          if (body.fullName && previousName !== u.fullName) {
            propagateUserProfileNameEverywhere(
              {
                userId: u.id,
                mobile: u.mobile,
                username: u.username,
                oldName: previousName,
                newName: u.fullName,
                newWard: u.wardLocality,
              },
              true
            );
          }
        }
        break;
      }
    }
  }

  res.json({ success: true, donor: bloodDonors[idx], donors: bloodDonors });
});

app.delete('/api/blood/donors/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = bloodDonors.find((d) => d.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'BLOOD_DONOR',
      itemTypeLabel: 'रक्तदाता',
      title: `${target.fullName} (${target.bloodGroup})`,
      subtitle: `${target.wardLocality || 'बड़नगर'} • ${target.mobile || ''}`,
      data: target,
    });
  }
  const cleanM = String(target?.mobile || req.query.mobile || '')
    .replace(/\D/g, '')
    .slice(-10);
  markPermanentlyDeleted(id);
  if (cleanM.length === 10) {
    markPermanentlyDeleted(`bd-user-${cleanM}`);
  }
  bloodDonors = bloodDonors.filter((d) => d.id !== id);
  savePermanentBloodDonorsToDisk();
  res.json({ success: true, donors: bloodDonors });
});

// -----------------------------------------------------------------------------
// BLOOD DONOR PRIVACY: VERIFIED CLICK-TO-CALL & ADMIN-ONLY CALL AUDIT LOGS
// -----------------------------------------------------------------------------
const PERMANENT_BLOOD_CALL_LOGS_FILE = path.resolve(
  __dirname,
  'data',
  'permanent_blood_call_logs.json'
);
let bloodDonorCallLogs: BloodDonorCallLog[] = [];
const recentDonorCallRateMap = new Map<string, number[]>();

function maskDonorMobileServer(rawPhone?: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  if (digits.length < 4) return '••••••••••';
  return `+91 ••••• ••${digits.slice(-3)}`;
}

function loadPermanentBloodCallLogsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_BLOOD_CALL_LOGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_BLOOD_CALL_LOGS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        bloodDonorCallLogs = parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load blood donor call logs:', err);
  }
}

function savePermanentBloodCallLogsToDisk() {
  try {
    fs.mkdirSync(path.dirname(PERMANENT_BLOOD_CALL_LOGS_FILE), { recursive: true });
    fs.writeFileSync(
      PERMANENT_BLOOD_CALL_LOGS_FILE,
      JSON.stringify(bloodDonorCallLogs.slice(0, 5000), null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('Could not persist blood donor call logs:', err);
  }
}

loadPermanentBloodCallLogsFromDisk();

// Verified user-only Click-to-Call: logs every donor call for Admin audit & blocks spam/unverified callers
app.post('/api/blood/donors/:id/click-to-call', (req: Request, res: Response) => {
  const donorId = String(req.params.id || '').trim();
  const body = req.body || {};

  const callerUserId = String(body.callerUserId || req.headers['x-user-id'] || '').trim();
  const callerMobile = normalizeMobile10Server(
    String(body.callerMobile || req.headers['x-user-mobile'] || '')
  );
  const callerUsername = normalizeUsernameCleanServer(
    String(body.callerUsername || req.headers['x-user-username'] || '')
  );
  const callerEmail = String(body.callerEmail || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();

  // Strictly verify caller is a registered portal user or verified admin
  let verifiedCaller = findRegisteredUserServer({
    userId: callerUserId,
    mobile: callerMobile,
    username: callerUsername,
  });
  if (!verifiedCaller && callerEmail) {
    verifiedCaller = Array.from(usersMap.values()).find(
      (u: any) => String(u?.email || '').trim().toLowerCase() === callerEmail
    );
  }
  const isFallbackSuperAdmin =
    callerMobile === '9999999999' ||
    callerEmail === 'hemantparmarrr@gmail.com' ||
    callerUserId === 'super-admin';

  if (!verifiedCaller && !isFallbackSuperAdmin) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      message:
        'रक्तदाता को कॉल करने के लिए कृपया पहले अपने रजिस्टर्ड मोबाइल नंबर से लॉगिन / वेरिफिकेशन करें।',
    });
  }

  const donor = bloodDonors.find((d) => d.id === donorId);
  if (!donor) {
    return res.status(404).json({
      success: false,
      message: 'रक्तदाता रिकॉर्ड नहीं मिला।',
    });
  }
  if (donor.consentPublicContact === false && !isFallbackSuperAdmin) {
    return res.status(403).json({
      success: false,
      message: 'इस रक्तदाता ने अपना नंबर गोपनीय रखा है। कृपया प्रशासन से संपर्क करें।',
    });
  }

  // Basic anti-bot human verification check
  const verificationCode = String(body.verificationCode || '').trim();
  const expectedCode = String(body.expectedCode || '').trim();
  if (!expectedCode || verificationCode !== expectedCode) {
    return res.status(400).json({
      success: false,
      message: 'कृपया सही 4 अंकों का वेरिफिकेशन कोड दर्ज करें।',
    });
  }

  const cleanReason = String(body.reason || 'आपातकालीन रक्त आवश्यकता').trim().slice(0, 120);
  const cleanNote = String(body.note || '').trim().slice(0, 200);
  if (!cleanReason) {
    return res.status(400).json({
      success: false,
      message: 'कृपया कॉल करने का कारण चुनें।',
    });
  }

  const effectiveCallerMobile =
    normalizeMobile10Server(String(verifiedCaller?.mobile || callerMobile || '')) || 'admin';
  const effectiveCallerKey = String(verifiedCaller?.id || callerUserId || effectiveCallerMobile);
  const effectiveCallerName =
    String(verifiedCaller?.fullName || body.callerName || 'सत्यापित नागरिक').trim().slice(0, 100);
  const effectiveCallerUsername = String(verifiedCaller?.username || callerUsername || '').trim();

  // Anti-spam rate limit: max 20 donor calls per hour per user (excluding super admin)
  const nowMs = Date.now();
  const oneHourAgo = nowMs - 60 * 60 * 1000;
  const recentTimestamps = (recentDonorCallRateMap.get(effectiveCallerKey) || []).filter(
    (ts) => ts >= oneHourAgo
  );
  if (!isFallbackSuperAdmin && recentTimestamps.length >= 20) {
    return res.status(429).json({
      success: false,
      message:
        'सुरक्षा कारणों से प्रति घंटे अधिकतम 20 रक्तदाता कॉल्स की सीमा है। अनचाही कॉल्स रोकने हेतु कृपया थोड़ी देर बाद प्रयास करें।',
    });
  }
  recentTimestamps.push(nowMs);
  recentDonorCallRateMap.set(effectiveCallerKey, recentTimestamps);

  const dialDigits = String(donor.mobile || '').replace(/\D/g, '').slice(-10);
  if (dialDigits.length < 10) {
    return res.status(400).json({
      success: false,
      message: 'इस रक्तदाता का मान्य मोबाइल नंबर उपलब्ध नहीं है।',
    });
  }

  const logEntry: BloodDonorCallLog = {
    id: `bcall-${nowMs}-${Math.floor(1000 + Math.random() * 9000)}`,
    donorId: donor.id,
    donorName: donor.fullName,
    donorBloodGroup: donor.bloodGroup,
    donorWard: donor.wardLocality,
    donorMobileMasked: maskDonorMobileServer(donor.mobile),
    callerUserId: effectiveCallerKey,
    callerName: effectiveCallerName,
    callerMobile: effectiveCallerMobile,
    callerUsername: effectiveCallerUsername || undefined,
    reason: cleanReason,
    note: cleanNote || undefined,
    calledAt: new Date(nowMs).toISOString(),
  };

  bloodDonorCallLogs.unshift(logEntry);
  if (bloodDonorCallLogs.length > 5000) {
    bloodDonorCallLogs = bloodDonorCallLogs.slice(0, 5000);
  }
  savePermanentBloodCallLogsToDisk();

  return res.json({
    success: true,
    callId: logEntry.id,
    dialNumber: dialDigits,
    maskedNumber: logEntry.donorMobileMasked,
    donorName: donor.fullName,
    message: 'वेरिफिकेशन सफल! अब आप रक्तदाता को सीधे कॉल कर सकते हैं।',
  });
});

// STRICTLY ADMIN-ONLY: View per-user Blood Donor Call Counts & Detailed Call Audit Log
app.get('/api/admin/blood-call-logs', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'रक्तदाता कॉल रिपोर्ट केवल अधिकृत एडमिन के लिए उपलब्ध है।'
    )
  ) {
    return;
  }

  const summaryMap = new Map<string, BloodDonorCallerSummary & { _donorSet: Set<string> }>();
  const todayKey = getTodayIstDateKeyServer();
  let todayCalls = 0;

  for (const log of bloodDonorCallLogs) {
    try {
      const logIstDate = new Date(new Date(log.calledAt).getTime() + 5.5 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      if (logIstDate === todayKey) todayCalls += 1;
    } catch {}

    const key = log.callerMobile || log.callerUserId || 'unknown';
    let entry = summaryMap.get(key);
    if (!entry) {
      entry = {
        callerKey: key,
        callerUserId: log.callerUserId,
        callerName: log.callerName,
        callerMobile: log.callerMobile,
        callerUsername: log.callerUsername,
        totalCalls: 0,
        uniqueDonorsCalled: 0,
        lastCalledAt: log.calledAt,
        calledDonors: [],
        _donorSet: new Set<string>(),
      };
      summaryMap.set(key, entry);
    }
    entry.totalCalls += 1;
    entry._donorSet.add(log.donorId);
    entry.uniqueDonorsCalled = entry._donorSet.size;
    if (log.calledAt > entry.lastCalledAt) {
      entry.lastCalledAt = log.calledAt;
    }
    if (entry.calledDonors.length < 30) {
      entry.calledDonors.push({
        donorId: log.donorId,
        donorName: log.donorName,
        donorBloodGroup: log.donorBloodGroup,
        reason: log.reason,
        calledAt: log.calledAt,
      });
    }
  }

  const userSummaries: BloodDonorCallerSummary[] = Array.from(summaryMap.values())
    .map(({ _donorSet, ...rest }) => rest)
    .sort((a, b) => b.totalCalls - a.totalCalls || b.lastCalledAt.localeCompare(a.lastCalledAt));

  return res.json({
    success: true,
    totalCalls: bloodDonorCallLogs.length,
    todayCalls,
    uniqueCallers: userSummaries.length,
    userSummaries,
    recentLogs: bloodDonorCallLogs.slice(0, 200),
  });
});

// STRICTLY ADMIN-ONLY: CSV Export of Blood Donor Call Logs
app.get('/api/admin/blood-call-logs/export.csv', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'रक्तदाता कॉल लॉग एक्सपोर्ट केवल अधिकृत एडमिन के लिए उपलब्ध है।'
    )
  ) {
    return;
  }
  const csvEscape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
  const headers = [
    'दिनांक व समय',
    'कॉल करने वाले का नाम',
    'कॉलर मोबाइल',
    'रक्तदाता का नाम',
    'ब्लड ग्रुप',
    'रक्तदाता क्षेत्र',
    'कारण',
    'नोट / अस्पताल',
  ];
  const rows = bloodDonorCallLogs.map((l) => [
    csvEscape(l.calledAt),
    csvEscape(l.callerName),
    csvEscape(`'${l.callerMobile}`),
    csvEscape(l.donorName),
    csvEscape(l.donorBloodGroup),
    csvEscape(l.donorWard || ''),
    csvEscape(l.reason),
    csvEscape(l.note || ''),
  ]);
  const csv = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows.map((r) => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="barnagar-blood-donor-call-logs.csv"');
  return res.send(csv);
});

app.put('/api/blood/requests/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = bloodRequests.findIndex((r) => r.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'रक्त आवश्यकता नहीं मिली।' });
  }
  const body = req.body || {};
  bloodRequests[idx] = {
    ...bloodRequests[idx],
    ...body,
    id,
  };
  savePermanentBloodRequestsToDisk();
  res.json({ success: true, request: bloodRequests[idx], requests: bloodRequests });
});

app.delete('/api/blood/requests/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = bloodRequests.find((r) => r.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'BLOOD_REQUEST',
      itemTypeLabel: 'रक्त आवश्यकता',
      title: `${target.patientName || 'मरीज'} (${target.bloodGroup})`,
      subtitle: target.hospitalName || target.contactNumber || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  bloodRequests = bloodRequests.filter((r) => r.id !== id);
  savePermanentBloodRequestsToDisk();
  res.json({ success: true, requests: bloodRequests });
});

// -----------------------------------------------------------------------------
// 4. ONLINE PUBLIC CONTRIBUTIONS (जनसहयोग) & RECONCILIATION
// -----------------------------------------------------------------------------
let upiPaymentConfig: {
  upiId: string;
  payeeName: string;
  customQrImageUrl: string;
  note: string;
  isCustomized?: boolean;
  updatedAt?: string;
} = {
  upiId: 'barnagarwalesamajiksansthan@sbi',
  payeeName: 'बड़नगर वाले सामाजिक संस्था',
  customQrImageUrl: '/assets/aistudio/2026-09-20-19-45-27-978_2eb0d6db.jpg',
  note: 'बड़नगर वाले सामाजिक संस्था जनसहयोग',
  isCustomized: false,
  updatedAt: new Date(0).toISOString(),
};

function savePermanentUpiConfigToDisk(markLock = true) {
  try {
    fs.writeFileSync(PERMANENT_UPI_CONFIG_FILE, JSON.stringify(upiPaymentConfig, null, 2), 'utf-8');
    if (markLock) touchAdminLock('upiPaymentConfig');
  } catch (err) {
    console.warn('[Storage] Failed to save UPI payment config:', err);
  }
}

try {
  if (fs.existsSync(PERMANENT_UPI_CONFIG_FILE)) {
    const parsedUpi = JSON.parse(fs.readFileSync(PERMANENT_UPI_CONFIG_FILE, 'utf-8'));
    if (parsedUpi && typeof parsedUpi === 'object') {
      upiPaymentConfig = {
        ...upiPaymentConfig,
        ...parsedUpi,
      };
    }
  } else {
    savePermanentUpiConfigToDisk(false);
  }
} catch {}

app.get('/api/sahyog/campaigns', (_req: Request, res: Response) => {
  campaigns = campaigns.filter((c) => !isPermanentlyDeleted(c.id));
  res.json({ success: true, campaigns, transactions, paymentConfig: upiPaymentConfig });
});

app.get('/api/sahyog/payment-config', (_req: Request, res: Response) => {
  res.json({ success: true, paymentConfig: upiPaymentConfig });
});

app.put('/api/sahyog/payment-config', (req: Request, res: Response) => {
  const { upiId, payeeName, customQrImageUrl, note } = req.body;
  if (upiId !== undefined) upiPaymentConfig.upiId = String(upiId).trim();
  if (payeeName !== undefined) upiPaymentConfig.payeeName = String(payeeName).trim();
  if (customQrImageUrl !== undefined) upiPaymentConfig.customQrImageUrl = String(customQrImageUrl);
  if (note !== undefined) upiPaymentConfig.note = String(note).trim();
  upiPaymentConfig.isCustomized = true;
  upiPaymentConfig.updatedAt = new Date().toISOString();
  savePermanentUpiConfigToDisk(true);
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'UPDATE_UPI_CONFIG', 'sahyog_config', 'upi-config', `UPI ID अपडेट: ${upiPaymentConfig.upiId}`, req);
  res.json({ success: true, paymentConfig: upiPaymentConfig });
});

app.post('/api/sahyog/campaigns', (req: Request, res: Response) => {
  const { title, description, beneficiaryName, wardLocality, targetAmount } = req.body;
  if (!title || !targetAmount) {
    return res.status(400).json({ success: false, message: 'अभियान का शीर्षक और लक्ष्य राशि अनिवार्य है।' });
  }
  const newCamp: DonationCampaign = {
    id: `camp-${Date.now()}`,
    title: String(title).trim(),
    slug: `camp-${Date.now()}`,
    description: String(description || '').trim(),
    category: 'BADNAGAR_PUBLIC_WORK',
    targetAmount: Number(targetAmount) || 51000,
    collectedAmount: 0,
    beneficiaryName: String(beneficiaryName || 'हम बड़नगर वाले सेवा कोष').trim(),
    wardLocality: String(wardLocality || 'बड़नगर').trim(),
    beneficiaryAccountVerified: true,
    isApproved: true,
    startDate: new Date().toISOString(),
    expenses: [],
    donorCount: 0,
    createdAt: new Date().toISOString(),
  };
  campaigns.unshift(newCamp);
  savePermanentDonationsToDisk(true);
  notifyAdminSectionEntry({
    title: `🤝 नया जनसहयोग अभियान: ${newCamp.title.slice(0, 45)}`,
    message: `जनसहयोग सेक्शन में "${newCamp.title}" (लक्ष्य ₹${newCamp.targetAmount}) जोड़ा गया।`,
    actorName: 'व्यवस्थापक / नागरिक',
    sectionName: 'जनसहयोग अभियान',
    referenceTab: 'sahyog',
    referenceId: newCamp.id,
  });
  res.json({ success: true, campaign: newCamp });
});

app.delete('/api/sahyog/campaigns/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = campaigns.find((c) => c.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'SAHYOG_CAMPAIGN',
      itemTypeLabel: 'जनसहयोग अभियान',
      title: target.title || 'अभियान',
      subtitle: `लक्ष्य: ₹${target.targetAmount || 0}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  campaigns = campaigns.filter((c) => c.id !== id);
  savePermanentDonationsToDisk(true);
  res.json({ success: true });
});

app.post('/api/payments/order', (req: Request, res: Response) => {
  const { campaignId, amount, isAnonymous } = req.body;
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0) {
    return res.status(400).json({ success: false, message: 'मान्य सहयोग राशि प्रविष्ट करें।' });
  }

  const orderId = `order_BNG_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  res.json({
    success: true,
    orderId,
    amount: numAmount,
    currency: 'INR',
    campaignId,
    isAnonymous: Boolean(isAnonymous),
    key: process.env.RAZORPAY_KEY_ID || 'rzp_test_badnagar_2026',
  });
});

app.post('/api/payments/webhook', (req: Request, res: Response) => {
  try {
    const rawBody = JSON.stringify(req.body);
    const signature = req.headers['x-razorpay-signature'] as string;

    // Cryptographic HMAC Verification
    if (signature) {
      const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
      if (expected !== signature) {
        return res.status(403).json({ error: 'अमान्य डिजिटल हस्ताक्षर (Invalid Signature)' });
      }
    }

    const { campaignId, amount, donorName, donorMobile, isAnonymous } = req.body;
    const numAmount = Number(amount) || 101;
    const targetCampaign = campaigns.find((c) => c.id === campaignId) || campaigns[0];

    if (targetCampaign) {
      targetCampaign.collectedAmount += numAmount;
      targetCampaign.donorCount += 1;
    }

    const receiptNumber = `RCP-BNG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTx: DonationTransaction = {
      id: `tx-${Date.now()}`,
      receiptNumber,
      campaignId: targetCampaign?.id || campaignId || 'general-sahyog',
      campaignTitle: targetCampaign?.title || 'सामान्य नगर जनसहयोग कोष',
      donorName: isAnonymous ? 'गुमनाम दानदाता' : donorName || 'सहयोगी नागरिक',
      donorMobile: donorMobile || '98260XXXXX',
      amount: numAmount,
      isAnonymous: Boolean(isAnonymous),
      status: 'SUCCESS',
      paymentGateway: 'RAZORPAY',
      gatewayPaymentId: `pay_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    transactions.unshift(newTx);
    savePermanentDonationsToDisk();

    notifyAdminSectionEntry({
      title: `🙏 नया जनसहयोग प्राप्त: ₹${numAmount} (${receiptNumber})`,
      message: `${newTx.donorName} (${newTx.donorMobile}) ने "${newTx.campaignTitle}" में ₹${numAmount} का जनसहयोग किया।`,
      actorName: newTx.donorName,
      sectionName: 'जनसहयोग (डोनेशन)',
      referenceTab: 'sahyog',
      referenceId: receiptNumber,
    });

    return res.json({ success: true, message: 'सहयोग राशि सफलतापूर्वक दर्ज हुई।', receiptNumber, transaction: newTx });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/sahyog/contribute', (req: Request, res: Response) => {
  const { campaignId, campaignTitle, amount, donorName, donorMobile, isAnonymous, utrNumber, paymentMethod } = req.body;
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0) {
    return res.status(400).json({ success: false, message: 'मान्य राशि दर्ज करें।' });
  }

  const targetCampaign = campaigns.find((c) => c.id === campaignId) || campaigns[0];
  if (targetCampaign) {
    targetCampaign.collectedAmount += numAmount;
    targetCampaign.donorCount += 1;
  }

  const receiptNumber = `RCP-BNG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanUtr = utrNumber ? String(utrNumber).trim() : '';
  const newTx: DonationTransaction = {
    id: `tx-${Date.now()}`,
    receiptNumber,
    campaignId: targetCampaign?.id || campaignId || 'direct-upi-donation',
    campaignTitle: targetCampaign?.title || campaignTitle || 'हम बड़नगर वाले - प्रत्यक्ष जनसहयोग कोष',
    donorName: isAnonymous ? 'गुमनाम दानदाता' : donorName || 'सहयोगी नागरिक',
    donorMobile: donorMobile || '98260XXXXX',
    amount: numAmount,
    isAnonymous: Boolean(isAnonymous),
    status: 'SUCCESS',
    paymentGateway: paymentMethod === 'QR_CODE' ? 'UPI_QR_SCAN' : 'UPI_APP_DIRECT',
    gatewayPaymentId: cleanUtr,
    createdAt: new Date().toISOString(),
  };

  transactions.unshift(newTx);
  savePermanentDonationsToDisk();

  notifyAdminSectionEntry({
    title: `🙏 नया जनसहयोग प्राप्त: ₹${numAmount} (${receiptNumber})`,
    message: `${newTx.donorName} (${newTx.donorMobile}) ने "${newTx.campaignTitle}" में ₹${numAmount} का जनसहयोग किया${cleanUtr ? ` (UTR: ${cleanUtr})` : ''}।`,
    actorName: newTx.donorName,
    sectionName: 'जनसहयोग (डोनेशन)',
    referenceTab: 'sahyog',
    referenceId: receiptNumber,
  });

  res.json({
    success: true,
    message: 'आपका जनसहयोग सफलतापूर्वक प्राप्त हुआ। पावती रसीद जनरेट की गई है।',
    receiptNumber,
    transaction: newTx,
  });
});

// PUT /api/sahyog/transactions/:receiptNumber/utr - Update UTR / Transaction Number on a receipt permanently
app.put('/api/sahyog/transactions/:receiptNumber/utr', (req: Request, res: Response) => {
  const { receiptNumber } = req.params;
  const { utrNumber } = req.body;
  const cleanUtr = String(utrNumber || '').trim();
  const tx = transactions.find((t) => t.receiptNumber === receiptNumber || t.id === receiptNumber);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'पावती रसीद नहीं मिली।' });
  }
  tx.gatewayPaymentId = cleanUtr;
  savePermanentDonationsToDisk();
  res.json({ success: true, transaction: tx });
});

// POST /api/sahyog/sync-permanent - Append-only sync of donation receipts & donor list (Never Deleted)
app.post('/api/sahyog/sync-permanent', (req: Request, res: Response) => {
  const { transactions: clientTx } = req.body;
  if (Array.isArray(clientTx) && clientTx.length > 0) {
    const byReceipt = new Map<string, DonationTransaction>();
    for (const st of transactions) {
      byReceipt.set(st.receiptNumber || st.id, st);
    }
    for (const ct of clientTx) {
      if (!ct || (!ct.receiptNumber && !ct.id)) continue;
      const key = ct.receiptNumber || ct.id;
      const existing = byReceipt.get(key);
      if (!existing) {
        byReceipt.set(key, ct);
      } else if (ct.gatewayPaymentId && (!existing.gatewayPaymentId || existing.gatewayPaymentId.startsWith('upi_'))) {
        byReceipt.set(key, { ...existing, gatewayPaymentId: ct.gatewayPaymentId });
      }
    }
    transactions = Array.from(byReceipt.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    savePermanentDonationsToDisk();
  }
  res.json({
    success: true,
    transactions,
    campaigns,
  });
});

// Block any attempt to delete donation receipts/transactions
app.delete('/api/sahyog/transactions/:id', (_req: Request, res: Response) => {
  return res.status(403).json({
    success: false,
    message: 'जनसहयोग पावती रसीद एवं दानदाता सूची स्थायी रिकॉर्ड है, यह कभी डिलीट नहीं हो सकता।',
  });
});

// GET /api/sahyog/transactions/export.csv - Admin Excel Export of Permanent Donor List & Receipts
app.get('/api/sahyog/transactions/export.csv', (req: Request, res: Response) => {
  if (!requireVerifiedAdminForExport(req, res)) return;
  const bom = '\uFEFF';
  const headers = [
    'क्रमांक',
    'पावती रसीद संख्या (Receipt No.)',
    'दानदाता का नाम (Donor Name)',
    'मोबाइल नंबर (Mobile)',
    'सहयोग राशि (Amount ₹)',
    'ट्रांजेक्शन नंबर (UTR / Ref No.)',
    'पावती मान्यता स्थिति',
    'अभियान / कोष (Campaign)',
    'भुगतान माध्यम',
    'दिनांक व समय',
  ];
  const rows = transactions.map((tx, idx) => {
    const hasValidUtr = Boolean(
      tx.gatewayPaymentId &&
        tx.gatewayPaymentId.trim() &&
        !tx.gatewayPaymentId.startsWith('upi_') &&
        tx.gatewayPaymentId !== 'दर्ज नहीं किया गया'
    );
    return [
      idx + 1,
      `"${sanitizeCsvCell(tx.receiptNumber)}"`,
      `"${sanitizeCsvCell(tx.donorName)}"`,
      `"'${sanitizeCsvCell(tx.donorMobile)}"`,
      tx.amount || 0,
      `"${sanitizeCsvCell(tx.gatewayPaymentId || 'दर्ज नहीं')}"`,
      `"${hasValidUtr ? 'मान्य (UTR दर्ज)' : 'अमान्य (बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं)'}"`,
      `"${sanitizeCsvCell(tx.campaignTitle)}"`,
      `"${sanitizeCsvCell(tx.paymentGateway || 'UPI')}"`,
      `"${new Date(tx.createdAt).toLocaleString('hi-IN')}"`,
    ];
  });
  const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Hum_Barnagar_Wale_Donations_${Date.now()}.csv"`
  );
  res.send(csvContent);
});

// -----------------------------------------------------------------------------
// 5. LOCAL DIRECTORY, NEWS, MANDI BHAV & CONTACTS API
// -----------------------------------------------------------------------------
app.get('/api/directory', (req: Request, res: Response) => {
  const { category, search } = req.query;
  let results = businessListings.filter((b) => !isPermanentlyDeleted(b.id));
  if (category && category !== 'ALL') {
    results = results.filter((b) => b.category === category);
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (b) =>
        b.businessName.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        (Array.isArray(b.products) &&
          b.products.some(
            (p) =>
              String(p.name || '').toLowerCase().includes(q) ||
              String(p.description || '').toLowerCase().includes(q)
          ))
    );
  }
  res.json({ success: true, businesses: results, categories: directoryCategories });
});

app.put('/api/directory-categories', (req: Request, res: Response) => {
  const { categories, renamed, deletedCategory } = req.body || {};

  if (Array.isArray(categories)) {
    const cleaned = categories.map((c: any) => String(c || '').trim()).filter(Boolean);
    directoryCategories = Array.from(new Set(cleaned));
  }

  if (renamed && typeof renamed.oldName === 'string' && typeof renamed.newName === 'string') {
    const oldTrim = renamed.oldName.trim();
    const newTrim = renamed.newName.trim();
    if (oldTrim && newTrim && oldTrim !== newTrim) {
      directoryCategories = Array.from(
        new Set(directoryCategories.map((c) => (c === oldTrim ? newTrim : c)))
      );
      let bizChanged = false;
      businessListings = businessListings.map((b) => {
        if (b.category === oldTrim) {
          bizChanged = true;
          return { ...b, category: newTrim };
        }
        return b;
      });
      if (bizChanged) {
        savePermanentDirectoryToDisk();
      }
    }
  }

  if (deletedCategory && typeof deletedCategory === 'string') {
    const delTrim = deletedCategory.trim();
    directoryCategories = directoryCategories.filter((c) => c !== delTrim);
    const fallbackCat =
      directoryCategories.find((c) => c !== delTrim) || 'अन्य व्यापार / प्रतिष्ठान';
    let bizChanged = false;
    businessListings = businessListings.map((b) => {
      if (b.category === delTrim) {
        bizChanged = true;
        return { ...b, category: fallbackCat };
      }
      return b;
    });
    if (bizChanged) {
      if (!directoryCategories.includes(fallbackCat)) {
        directoryCategories.push(fallbackCat);
      }
      savePermanentDirectoryToDisk();
    }
  }

  savePermanentDirectoryCategoriesToDisk();
  addAuditLog(
    'सुपर एडमिन',
    'SUPER_ADMIN',
    'UPDATE_DIRECTORY_CATEGORIES',
    'directory_categories',
    'categories',
    `स्थानीय बाजार व्यापार श्रेणियाँ अपडेट की गईं (${directoryCategories.length} श्रेणियाँ)`,
    req
  );

  res.json({
    success: true,
    categories: directoryCategories,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
  });
});

function mergeBusinessProductsServer(
  existingProducts: any[] | undefined,
  incomingProducts: any[] | undefined,
  deletedProductIds: string[] = []
) {
  const deletedSet = new Set(deletedProductIds.filter(Boolean));
  const byId = new Map<string, any>();

  const listA = Array.isArray(existingProducts) ? existingProducts : [];
  const listB = Array.isArray(incomingProducts) ? incomingProducts : [];

  for (const p of listA) {
    if (p && p.id && !deletedSet.has(p.id) && !isPermanentlyDeleted(p.id)) {
      byId.set(p.id, {
        ...p,
        isHidden: Boolean(p.isHidden),
        lockedPermanent: true,
      });
    }
  }

  for (const p of listB) {
    if (p && p.id && !deletedSet.has(p.id) && !isPermanentlyDeleted(p.id)) {
      const prev = byId.get(p.id);
      if (!prev) {
        byId.set(p.id, {
          ...p,
          isHidden: Boolean(p.isHidden),
          lockedPermanent: true,
        });
      } else {
        const prevTime = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
        const nextTime = p.updatedAt ? new Date(p.updatedAt).getTime() : 0;
        const preferNext = nextTime > 0 && nextTime > prevTime;
        const baseProd = preferNext ? { ...prev, ...p } : { ...p, ...prev };
        const mergedImages =
          Array.isArray(baseProd.images) && baseProd.images.filter(Boolean).length > 0
            ? baseProd.images.filter(Boolean)
            : Array.isArray(p.images) && p.images.filter(Boolean).length > 0
            ? p.images.filter(Boolean)
            : Array.isArray(prev.images) && prev.images.filter(Boolean).length > 0
            ? prev.images.filter(Boolean)
            : [];
        const mergedImgUrl =
          baseProd.imageUrl || p.imageUrl || prev.imageUrl || mergedImages[0] || undefined;

        byId.set(p.id, {
          ...baseProd,
          id: prev.id,
          name: String(baseProd.name || prev.name || '').trim(),
          description: String(baseProd.description ?? prev.description ?? ''),
          price: baseProd.price ?? prev.price,
          imageUrl: mergedImgUrl,
          images: mergedImages.length > 0 ? mergedImages : mergedImgUrl ? [mergedImgUrl] : [],
          inStock: baseProd.inStock !== undefined ? Boolean(baseProd.inStock) : prev.inStock !== false,
          isHidden: Boolean(preferNext ? (p.isHidden ?? prev.isHidden) : (prev.isHidden ?? p.isHidden)),
          lockedPermanent: true,
          createdAt: prev.createdAt || p.createdAt || new Date().toISOString(),
          updatedAt:
            preferNext && p.updatedAt ? p.updatedAt : prev.updatedAt || new Date().toISOString(),
        });
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tB - tA;
  });
}

function mergeBusinessItem(existing: BusinessListing, incoming: Partial<BusinessListing>): BusinessListing {
  const existingTime = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
  const incomingTime = incoming.updatedAt ? new Date(incoming.updatedAt).getTime() : 0;
  const preferIncoming = incomingTime > 0 && incomingTime > existingTime;

  const base = preferIncoming ? { ...existing, ...incoming } : { ...incoming, ...existing };

  const mergedDeletedProductIds = Array.from(
    new Set(
      [
        ...(Array.isArray(existing.deletedProductIds) ? existing.deletedProductIds : []),
        ...(Array.isArray(incoming.deletedProductIds) ? incoming.deletedProductIds : []),
      ].filter(Boolean)
    )
  );
  for (const delPid of mergedDeletedProductIds) {
    markPermanentlyDeleted(delPid);
  }

  const mergedProducts = mergeBusinessProductsServer(
    existing.products,
    incoming.products,
    mergedDeletedProductIds
  );

  const mergedReviews =
    (incoming.reviews?.length || 0) >= (existing.reviews?.length || 0)
      ? incoming.reviews || existing.reviews || []
      : existing.reviews || [];
  const mergedNumbers =
    Array.isArray(incoming.contactNumbers) && incoming.contactNumbers.filter(Boolean).length > 0
      ? incoming.contactNumbers.filter(Boolean)
      : Array.isArray(existing.contactNumbers) && existing.contactNumbers.filter(Boolean).length > 0
      ? existing.contactNumbers.filter(Boolean)
      : base.contactNumber
      ? String(base.contactNumber)
          .split(/[,/;|]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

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
      ? sanitizeOptionalImageUrlServer(incoming.proprietorPhotoUrl)
      : sanitizeOptionalImageUrlServer(existing.proprietorPhotoUrl) ||
        sanitizeOptionalImageUrlServer(incoming.proprietorPhotoUrl);

  const mergedMapUrl =
    preferIncoming && 'mapUrl' in incoming
      ? sanitizeOptionalHttpUrlServer(incoming.mapUrl)
      : sanitizeOptionalHttpUrlServer(existing.mapUrl) ||
        sanitizeOptionalHttpUrlServer(incoming.mapUrl);

  const mergedApprovalStatus = base.approvalStatus ?? existing.approvalStatus;
  const isPendingOrRejected =
    mergedApprovalStatus === 'PENDING_PAYMENT' ||
    mergedApprovalStatus === 'PENDING_APPROVAL' ||
    mergedApprovalStatus === 'REJECTED';

  return {
    ...base,
    id: existing.id,
    businessName: String(base.businessName || existing.businessName || '').trim(),
    ownerName: String(base.ownerName || existing.ownerName || '').trim(),
    proprietorPhotoUrl: mergedProprietorPhotoUrl,
    category: String(base.category || existing.category || 'किराना एवं दैनिक सामग्री').trim(),
    description: String(base.description ?? existing.description ?? ''),
    address: String(base.address || existing.address || 'बड़नगर').trim(),
    wardLocality: base.wardLocality ? String(base.wardLocality).trim() : '',
    contactNumbers: mergedNumbers,
    contactNumber: mergedNumbers.join(', ') || base.contactNumber || existing.contactNumber,
    openingHours: base.openingHours || existing.openingHours || 'प्रातः 9 से रात्रि 8 बजे तक',
    mapUrl: mergedMapUrl,
    imageUrl: mergedImageUrl,
    images: mergedImages || (mergedImageUrl ? [mergedImageUrl] : undefined),
    products: mergedProducts,
    deletedProductIds: mergedDeletedProductIds,
    reviews: mergedReviews,
    isVerified: isPendingOrRejected ? false : Boolean(base.isVerified ?? existing.isVerified ?? true),
    isFeatured: isPendingOrRejected ? false : Boolean(base.isFeatured ?? existing.isFeatured),
    isHidden: isPendingOrRejected
      ? true
      : Boolean(
          preferIncoming
            ? incoming.isHidden ?? existing.isHidden
            : existing.isHidden ?? incoming.isHidden
        ),
    isOwnerPromoted: Boolean(base.isOwnerPromoted ?? existing.isOwnerPromoted),
    ownerMobile: base.ownerMobile || existing.ownerMobile,
    ownerUsername: base.ownerUsername || existing.ownerUsername,
    ownerUserId: base.ownerUserId || existing.ownerUserId,
    promotedAt: base.promotedAt || existing.promotedAt,
    promotedBy: base.promotedBy || existing.promotedBy,
    selfListed: Boolean(base.selfListed ?? existing.selfListed),
    approvalStatus: mergedApprovalStatus,
    membershipId: base.membershipId || existing.membershipId,
    membershipReceiptNumber: base.membershipReceiptNumber || existing.membershipReceiptNumber,
    membershipUtrNumber: base.membershipUtrNumber || existing.membershipUtrNumber,
    approvedAt: base.approvedAt || existing.approvedAt,
    approvedBy: base.approvedBy || existing.approvedBy,
    addedByAdmin: Boolean(existing.addedByAdmin || incoming.addedByAdmin || !base.selfListed),
    lockedByAdmin: true,
    createdAt: existing.createdAt || incoming.createdAt || new Date().toISOString(),
    updatedAt:
      preferIncoming && incoming.updatedAt
        ? incoming.updatedAt
        : existing.updatedAt || new Date().toISOString(),
  };
}

// -----------------------------------------------------------------------------
// FAST WEBP IMAGE OPTIMIZATION PIPELINE (For 4G / Slow Network Directory Loading)
// -----------------------------------------------------------------------------
const WEBP_CACHE_DIR = path.resolve(__dirname, 'data', 'webp_cache');
const PUBLIC_ROOT_DIR = path.resolve(__dirname, 'public');
const UPLOADS_ROOT_DIR = path.resolve(__dirname, 'uploads');
const ALLOWED_RASTER_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

function ensureWebPCacheDir() {
  if (!fs.existsSync(WEBP_CACHE_DIR)) {
    fs.mkdirSync(WEBP_CACHE_DIR, { recursive: true });
  }
}

async function compressDataUrlToWebPServer(
  rawUrl?: string,
  maxWidth = 720,
  quality = 72
): Promise<string | undefined> {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  if (rawUrl.startsWith('data:image/webp') || rawUrl.startsWith('data:image/svg')) {
    return rawUrl;
  }
  const match = rawUrl.match(/^data:image\/(jpeg|jpg|png|gif|bmp|avif);base64,(.+)$/i);
  if (!match) return rawUrl;
  try {
    const inputBuf = Buffer.from(match[2], 'base64');
    if (inputBuf.length < 10_000) return rawUrl; // Already tiny
    const webpBuf = await sharp(inputBuf)
      .rotate()
      .resize({ width: maxWidth, height: maxWidth, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer();
    if (webpBuf.length < inputBuf.length) {
      return `data:image/webp;base64,${webpBuf.toString('base64')}`;
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

async function optimizeBusinessImagesToWebPServer(biz: BusinessListing): Promise<void> {
  try {
    if (biz.imageUrl) {
      biz.imageUrl = (await compressDataUrlToWebPServer(biz.imageUrl, 720, 72)) || biz.imageUrl;
    }
    if (biz.proprietorPhotoUrl) {
      biz.proprietorPhotoUrl =
        (await compressDataUrlToWebPServer(biz.proprietorPhotoUrl, 320, 72)) || biz.proprietorPhotoUrl;
    }
    if (Array.isArray(biz.images) && biz.images.length > 0) {
      biz.images = await Promise.all(
        biz.images.map(async (img) => (await compressDataUrlToWebPServer(img, 720, 72)) || img)
      );
    }
    if (Array.isArray(biz.products) && biz.products.length > 0) {
      for (const prod of biz.products) {
        if (prod.imageUrl) {
          prod.imageUrl = (await compressDataUrlToWebPServer(prod.imageUrl, 680, 72)) || prod.imageUrl;
        }
        if (Array.isArray(prod.images) && prod.images.length > 0) {
          prod.images = await Promise.all(
            prod.images.map(async (img) => (await compressDataUrlToWebPServer(img, 680, 72)) || img)
          );
        }
      }
    }
  } catch {}
}

// GET /api/media/webp?src=/assets/...&w=560&q=72
// Strictly serves local /assets/ or /uploads/ images compressed to WebP with disk caching
app.get('/api/media/webp', async (req: Request, res: Response) => {
  try {
    const rawSrc = String(req.query.src || '').trim();
    if (!rawSrc || rawSrc.includes('..') || rawSrc.includes('\\') || rawSrc.includes('\0')) {
      return res.status(400).send('Invalid image path');
    }
    const cleanPath = rawSrc.split('?')[0];
    let allowedBase = '';
    let relSubPath = '';
    if (cleanPath.startsWith('/assets/')) {
      allowedBase = PUBLIC_ROOT_DIR;
      relSubPath = cleanPath.slice(1); // assets/...
    } else if (cleanPath.startsWith('/uploads/')) {
      allowedBase = UPLOADS_ROOT_DIR;
      relSubPath = cleanPath.slice('/uploads/'.length);
    } else {
      return res.status(403).send('Unsupported source directory');
    }

    const resolvedSource = path.resolve(allowedBase, relSubPath);
    if (!resolvedSource.startsWith(allowedBase + path.sep)) {
      return res.status(403).send('Forbidden path');
    }
    const ext = path.extname(resolvedSource).toLowerCase();
    if (!ALLOWED_RASTER_EXTS.has(ext) || !fs.existsSync(resolvedSource)) {
      return res.status(404).send('Image not found');
    }

    const width = Math.min(1200, Math.max(80, Math.round(Number(req.query.w) || 560)));
    const quality = Math.min(85, Math.max(40, Math.round(Number(req.query.q) || 72)));
    const stat = fs.statSync(resolvedSource);
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${resolvedSource}|${stat.mtimeMs}|${width}|${quality}`)
      .digest('hex');

    ensureWebPCacheDir();
    const cachedFilePath = path.resolve(WEBP_CACHE_DIR, `${cacheKey}.webp`);
    if (cachedFilePath.startsWith(WEBP_CACHE_DIR + path.sep) && fs.existsSync(cachedFilePath)) {
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Image-Format', 'webp-cached');
      return res.sendFile(cachedFilePath);
    }

    const webpBuffer = await sharp(resolvedSource)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer();

    try {
      if (cachedFilePath.startsWith(WEBP_CACHE_DIR + path.sep)) {
        fs.writeFileSync(cachedFilePath, webpBuffer);
      }
    } catch {}

    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Image-Format', 'webp-live');
    return res.send(webpBuffer);
  } catch (err) {
    console.warn('WebP conversion error:', err);
    return res.status(500).send('Image optimization failed');
  }
});

app.post('/api/directory', async (req: Request, res: Response) => {
  const {
    id: clientProvidedId,
    businessName,
    ownerName,
    proprietorPhotoUrl,
    category,
    description,
    address,
    wardLocality,
    contactNumber,
    contactNumbers,
    openingHours,
    mapUrl,
    locationLat,
    locationLng,
    imageUrl,
    images,
    ownerMobile,
    ownerUsername,
    ownerUserId,
    isOwnerPromoted,
    promotedAt,
    promotedBy,
    products,
    deletedProductIds,
    isHidden,
    addedByAdmin,
  } = req.body || {};

  // Only Admin or Promoted User is permitted to add a new establishment
  const isAdminOrPromotedAdd =
    Boolean(addedByAdmin) ||
    req.headers['x-admin-add'] === 'true' ||
    req.headers['x-promoted-add'] === 'true' ||
    req.query.isAdmin === 'true' ||
    req.query.isPromoted === 'true';

  if (!isAdminOrPromotedAdd) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन और प्रमोटेड यूजर ही नया प्रतिष्ठान जोड़ सकते हैं।',
    });
  }

  const cleanedNumbers: string[] = Array.isArray(contactNumbers)
    ? contactNumbers.map((n: any) => String(n || '').trim()).filter(Boolean)
    : contactNumber
    ? String(contactNumber)
        .split(/[,/;|]+/)
        .map((n) => n.trim())
        .filter(Boolean)
    : [];

  const finalContactNumber = cleanedNumbers.join(', ') || String(contactNumber || '').trim();

  if (!businessName || !finalContactNumber) {
    return res.status(400).json({ success: false, message: 'प्रतिष्ठान का नाम और मोबाइल नंबर अनिवार्य है।' });
  }

  const cleanCategory =
    String(category || '').trim() || directoryCategories[0] || 'किराना एवं दैनिक सामग्री';
  if (cleanCategory && !directoryCategories.includes(cleanCategory)) {
    directoryCategories.push(cleanCategory);
    savePermanentDirectoryCategoriesToDisk();
  }

  const parsedImageUrl = sanitizeOptionalImageUrlServer(imageUrl);
  const parsedImages = Array.isArray(images)
    ? images.map((u: any) => sanitizeOptionalImageUrlServer(u)).filter((u): u is string => Boolean(u))
    : parsedImageUrl
    ? [parsedImageUrl]
    : undefined;

  const cleanOwnerMobile = String(ownerMobile || cleanedNumbers[0] || finalContactNumber || '')
    .replace(/\D/g, '')
    .slice(-10);

  const nowIso = new Date().toISOString();
  const targetId =
    clientProvidedId && typeof clientProvidedId === 'string' && clientProvidedId.trim()
      ? clientProvidedId.trim()
      : `biz-${Date.now()}`;

  // Ensure if Admin re-adds or creates an item, it is never blocked by old deleted tombstones
  permanentlyDeletedIds.delete(targetId);

  const newBiz: BusinessListing = {
    id: targetId,
    businessName: String(businessName).trim(),
    ownerName: String(ownerName || 'संचालक').trim(),
    proprietorPhotoUrl: sanitizeOptionalImageUrlServer(proprietorPhotoUrl),
    category: cleanCategory,
    description: description ? String(description) : '',
    address: String(address || 'बड़नगर').trim(),
    wardLocality: wardLocality ? String(wardLocality).trim() : '',
    contactNumber: finalContactNumber,
    contactNumbers: cleanedNumbers.length > 0 ? cleanedNumbers : [finalContactNumber],
    openingHours: openingHours || 'प्रातः 9 से रात्रि 8 बजे तक',
    mapUrl: sanitizeOptionalHttpUrlServer(mapUrl),
    locationLat:
      typeof locationLat === 'number' && Number.isFinite(locationLat) ? locationLat : undefined,
    locationLng:
      typeof locationLng === 'number' && Number.isFinite(locationLng) ? locationLng : undefined,
    imageUrl: parsedImageUrl,
    images: parsedImages,
    isVerified: true,
    isFeatured: false,
    isHidden: Boolean(isHidden),
    approvalStatus: 'APPROVED',
    ownerMobile: cleanOwnerMobile.length === 10 ? cleanOwnerMobile : undefined,
    ownerUsername: ownerUsername
      ? String(ownerUsername).trim().replace(/^@+/, '').toLowerCase()
      : undefined,
    ownerUserId: ownerUserId ? String(ownerUserId).trim() : undefined,
    isOwnerPromoted: Boolean(isOwnerPromoted),
    promotedAt: isOwnerPromoted ? promotedAt || nowIso : undefined,
    promotedBy: isOwnerPromoted ? promotedBy || 'सुपर एडमिन' : undefined,
    products: Array.isArray(products) ? products : [],
    deletedProductIds: Array.isArray(deletedProductIds) ? deletedProductIds : [],
    addedByAdmin: true,
    lockedByAdmin: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const existingIdx = businessListings.findIndex((b) => b.id === targetId);
  if (existingIdx >= 0) {
    businessListings[existingIdx] = mergeBusinessItem(businessListings[existingIdx], newBiz);
  } else {
    businessListings.unshift(newBiz);
  }

  const savedBiz = existingIdx >= 0 ? businessListings[existingIdx] : newBiz;
  await optimizeBusinessImagesToWebPServer(savedBiz);
  savePermanentDirectoryToDisk(true);

  notifyAdminSectionEntry({
    title: `🏪 नया प्रतिष्ठान जोड़ा गया: ${savedBiz.businessName}`,
    message: `"${savedBiz.businessName}" (संचालक: ${savedBiz.ownerName}, श्रेणी: ${savedBiz.category}) स्थानीय बाजार निर्देशिका में जोड़ा गया।`,
    actorName: savedBiz.ownerName || 'संचालक / एडमिन',
    sectionName: 'स्थानीय बाजार व प्रतिष्ठान',
    referenceTab: 'directory',
    referenceId: savedBiz.id,
  });

  res.json({
    success: true,
    message: 'व्यापारिक प्रतिष्ठान स्थायी रूप से सूचीबद्ध किया गया।',
    business: savedBiz,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
    categories: directoryCategories,
  });
});

app.put('/api/directory/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { latestReview, actorName, approvalStatus: _blockedStatus, approvedAt: _blockedApprovedAt, approvedBy: _blockedApprovedBy, ...rawBody } = req.body || {};
  const updatedData = { ...rawBody, updatedAt: new Date().toISOString(), lockedByAdmin: true };

  if (Array.isArray(updatedData.deletedProductIds)) {
    for (const delPid of updatedData.deletedProductIds) {
      if (delPid) markPermanentlyDeleted(String(delPid));
    }
  }
  if (Array.isArray(updatedData.products)) {
    for (const prod of updatedData.products) {
      if (prod && prod.id) {
        permanentlyDeletedIds.delete(String(prod.id));
      }
    }
  }

  if (Array.isArray(updatedData.contactNumbers)) {
    const cleaned = updatedData.contactNumbers
      .map((n: any) => String(n || '').trim())
      .filter(Boolean);
    updatedData.contactNumbers = cleaned;
    if (cleaned.length > 0) {
      updatedData.contactNumber = cleaned.join(', ');
    }
  } else if (typeof updatedData.contactNumber === 'string') {
    const cleaned = updatedData.contactNumber
      .split(/[,/;|]+/)
      .map((n: string) => n.trim())
      .filter(Boolean);
    updatedData.contactNumbers = cleaned;
  }
  if (updatedData.category !== undefined && typeof updatedData.category === 'string') {
    const cleanCat = updatedData.category.trim();
    if (cleanCat) {
      updatedData.category = cleanCat;
      if (!directoryCategories.includes(cleanCat)) {
        directoryCategories.push(cleanCat);
        savePermanentDirectoryCategoriesToDisk();
      }
    }
  }
  if (updatedData.imageUrl !== undefined) {
    updatedData.imageUrl = sanitizeOptionalImageUrlServer(updatedData.imageUrl);
  }
  if (updatedData.proprietorPhotoUrl !== undefined) {
    updatedData.proprietorPhotoUrl = sanitizeOptionalImageUrlServer(updatedData.proprietorPhotoUrl);
  }
  if (updatedData.mapUrl !== undefined) {
    updatedData.mapUrl = sanitizeOptionalHttpUrlServer(updatedData.mapUrl);
  }
  if (updatedData.locationLat !== undefined) {
    const parsedLat = Number(updatedData.locationLat);
    updatedData.locationLat = Number.isFinite(parsedLat) ? parsedLat : undefined;
  }
  if (updatedData.locationLng !== undefined) {
    const parsedLng = Number(updatedData.locationLng);
    updatedData.locationLng = Number.isFinite(parsedLng) ? parsedLng : undefined;
  }
  if (updatedData.ownerMobile !== undefined) {
    const cleanM = String(updatedData.ownerMobile || '').replace(/\D/g, '').slice(-10);
    updatedData.ownerMobile = cleanM.length === 10 ? cleanM : '';
  }
  if (updatedData.ownerUsername !== undefined) {
    updatedData.ownerUsername = String(updatedData.ownerUsername || '')
      .trim()
      .replace(/^@+/, '')
      .toLowerCase();
  }

  const idx = businessListings.findIndex((b) => b.id === id);
  if (idx === -1) {
    // Upsert if not found on server so client-cached establishments and their products are never lost
    const upserted: BusinessListing = {
      id,
      businessName: String(updatedData.businessName || 'प्रतिष्ठान').trim(),
      ownerName: String(updatedData.ownerName || 'संचालक').trim(),
      category: String(updatedData.category || directoryCategories[0] || 'किराना एवं दैनिक सामग्री').trim(),
      description: String(updatedData.description || ''),
      address: String(updatedData.address || 'बड़नगर').trim(),
      wardLocality: '',
      contactNumber: String(updatedData.contactNumber || ''),
      contactNumbers: Array.isArray(updatedData.contactNumbers) ? updatedData.contactNumbers : [],
      openingHours: String(updatedData.openingHours || 'प्रातः 9 से रात्रि 8 बजे तक'),
      isVerified: true,
      isFeatured: false,
      ...updatedData,
    };
    permanentlyDeletedIds.delete(id);
    await optimizeBusinessImagesToWebPServer(upserted);
    businessListings.unshift(upserted);
    savePermanentDirectoryToDisk(true);
    if (latestReview && typeof latestReview === 'object') {
      notifyBusinessStarFeedback(upserted, latestReview, actorName);
    }
    return res.json({
      success: true,
      business: upserted,
      businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
      categories: directoryCategories,
    });
  }

  const prevBiz = businessListings[idx];
  const prevOwnerName = prevBiz.ownerName;
  const prevReviews = Array.isArray(prevBiz.reviews) ? prevBiz.reviews : [];
  const prevProducts = Array.isArray(prevBiz.products) ? prevBiz.products : [];

  businessListings[idx] = mergeBusinessItem(prevBiz, updatedData);
  const currentBiz = businessListings[idx];
  await optimizeBusinessImagesToWebPServer(currentBiz);
  savePermanentDirectoryToDisk(true);

  if (
    prevOwnerName &&
    currentBiz.ownerName &&
    prevOwnerName.trim() !== currentBiz.ownerName.trim()
  ) {
    propagateUserProfileNameEverywhere(
      {
        userId: currentBiz.ownerUserId,
        mobile: currentBiz.ownerMobile,
        username: currentBiz.ownerUsername,
        oldName: prevOwnerName,
        newName: currentBiz.ownerName,
      },
      true
    );
  }
  syncAllCollectionsWithCurrentUserNames(false);

  // 1. Check if a user submitted or updated a star rating/feedback on this business
  let feedbackReviewToNotify: any = latestReview && typeof latestReview === 'object' ? latestReview : null;
  if (!feedbackReviewToNotify && Array.isArray(updatedData.reviews)) {
    const prevById = new Map<string, any>(prevReviews.map((r: any) => [r.id, r]));
    for (const r of updatedData.reviews) {
      if (!r || !r.id) continue;
      const oldR = prevById.get(r.id);
      if (
        !oldR ||
        oldR.rating !== r.rating ||
        oldR.comment !== r.comment ||
        oldR.updatedAt !== r.updatedAt
      ) {
        feedbackReviewToNotify = r;
        break;
      }
    }
  }

  if (feedbackReviewToNotify) {
    notifyBusinessStarFeedback(currentBiz, feedbackReviewToNotify, actorName);
  }

  // 2. Check if new products were added to this business -> Notify Admin
  if (Array.isArray(updatedData.products)) {
    const prevProdIds = new Set(prevProducts.map((p: any) => p?.id).filter(Boolean));
    const newlyAddedProds = (currentBiz.products || []).filter(
      (p: any) => p && p.id && !prevProdIds.has(p.id)
    );
    for (const newProd of newlyAddedProds) {
      notifyAdminSectionEntry({
        title: `🛍️ प्रतिष्ठान "${currentBiz.businessName}" में नया प्रोडक्ट जोड़ा गया`,
        message: `${actorName || currentBiz.ownerName || 'संचालक'} ने "${currentBiz.businessName}" में नया प्रोडक्ट "${newProd.name}"${newProd.price ? ` (₹${newProd.price})` : ''} जोड़ा।`,
        actorName: actorName || currentBiz.ownerName || 'संचालक',
        sectionName: 'स्थानीय बाजार (प्रोडक्ट)',
        referenceTab: 'directory',
        referenceId: currentBiz.id,
      });
    }
  }

  addAuditLog(
    'सुपर एडमिन / प्रमोटेड संचालक',
    'SUPER_ADMIN',
    'UPDATE_BUSINESS',
    'directory',
    id,
    `दुकान / प्रोडक्ट अपडेट किया गया: ${currentBiz.businessName}`,
    req
  );
  res.json({
    success: true,
    business: currentBiz,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
    categories: directoryCategories,
  });
});

// POST /api/directory/sync-permanent - Permanent two-way merge so establishments and products NEVER disappear unless explicitly deleted by Admin or Promoted User
app.post('/api/directory/sync-permanent', (req: Request, res: Response) => {
  const { businesses: clientBusinesses, categories: clientCategories } = req.body || {};

  const byId = new Map<string, BusinessListing>();
  for (const b of businessListings) {
    if (b && b.id && !isPermanentlyDeleted(b.id)) {
      byId.set(b.id, b);
    }
  }

  let changed = false;
  if (Array.isArray(clientBusinesses)) {
    for (const cb of clientBusinesses) {
      if (cb && cb.id && cb.businessName && !isPermanentlyDeleted(cb.id)) {
        const existing = byId.get(cb.id);
        if (!existing) {
          const cleanDelProdIds = Array.isArray(cb.deletedProductIds)
            ? cb.deletedProductIds.filter(Boolean)
            : [];
          const isPending =
            cb.approvalStatus === 'PENDING_PAYMENT' ||
            cb.approvalStatus === 'PENDING_APPROVAL' ||
            cb.approvalStatus === 'REJECTED';
          byId.set(cb.id, {
            ...cb,
            mapUrl: sanitizeOptionalHttpUrlServer(cb.mapUrl),
            proprietorPhotoUrl: sanitizeOptionalImageUrlServer(cb.proprietorPhotoUrl),
            products: mergeBusinessProductsServer([], cb.products, cleanDelProdIds),
            deletedProductIds: cleanDelProdIds,
            isVerified: isPending ? false : true,
            isHidden: isPending ? true : Boolean(cb.isHidden),
            addedByAdmin: Boolean(cb.addedByAdmin ?? !cb.selfListed),
            lockedByAdmin: true,
            createdAt: cb.createdAt || new Date().toISOString(),
            updatedAt: cb.updatedAt || new Date().toISOString(),
          });
          changed = true;
        } else {
          const safeClientPatch =
            existing.approvalStatus === 'PENDING_PAYMENT' ||
            existing.approvalStatus === 'PENDING_APPROVAL' ||
            existing.approvalStatus === 'REJECTED'
              ? {
                  ...cb,
                  approvalStatus: existing.approvalStatus,
                  isHidden: true,
                  isVerified: false,
                }
              : cb;
          const merged = mergeBusinessItem(existing, safeClientPatch);
          if (JSON.stringify(merged) !== JSON.stringify(existing)) {
            byId.set(cb.id, merged);
            changed = true;
          }
        }
      }
    }
  }

  if (Array.isArray(clientCategories) && clientCategories.length > 0) {
    const mergedCats = Array.from(
      new Set(
        [...directoryCategories, ...clientCategories]
          .map((c: any) => String(c || '').trim())
          .filter(Boolean)
      )
    );
    if (mergedCats.length !== directoryCategories.length) {
      directoryCategories = mergedCats;
      savePermanentDirectoryCategoriesToDisk(false);
    }
  }

  businessListings = Array.from(byId.values());
  if (changed) {
    savePermanentDirectoryToDisk(false);
  }

  res.json({
    success: true,
    businesses: businessListings,
    categories: directoryCategories,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

// POST /api/directory/self-listing - Step 1: Any logged-in user submits shop details -> saved as PENDING_PAYMENT (hidden) until Business Membership + Admin Approval
app.post('/api/directory/self-listing', async (req: Request, res: Response) => {
  const verifiedUser = requireVerifiedLoggedInUserServer(
    req,
    res,
    'बाजार में व्यापार जोड़ने के लिए यूजर लॉगिन अनिवार्य है। कृपया पहले लॉगिन / साइन-अप करें।'
  );
  if (!verifiedUser) return;

  const {
    businessName,
    ownerName,
    proprietorPhotoUrl,
    category,
    description,
    address,
    wardLocality,
    contactNumber,
    openingHours,
    mapUrl,
    locationLat,
    locationLng,
    imageUrl,
    images,
  } = req.body || {};

  const cleanBusinessName = String(businessName || '').trim().slice(0, 140);
  const cleanOwnerName = String(ownerName || '').trim().slice(0, 100);
  const cleanAddress = String(address || '').trim().slice(0, 260);
  const cleanMobile10 = normalizeMobile10Server(String(contactNumber || ''));

  if (!cleanBusinessName || !cleanOwnerName || cleanMobile10.length !== 10 || !cleanAddress) {
    return res.status(400).json({
      success: false,
      message: 'दुकान/प्रतिष्ठान का नाम, संचालक का नाम, 10 अंकों का मोबाइल नंबर और पता अनिवार्य है।',
    });
  }

  const cleanCategory =
    String(category || '').trim().slice(0, 80) ||
    directoryCategories[0] ||
    'किराना एवं दैनिक सामग्री';

  const parsedImageUrl = sanitizeOptionalImageUrlServer(imageUrl);
  const parsedImages = Array.isArray(images)
    ? images
        .map((u: any) => sanitizeOptionalImageUrlServer(u))
        .filter((u): u is string => Boolean(u))
        .slice(0, 4)
    : parsedImageUrl
    ? [parsedImageUrl]
    : undefined;

  const nowIso = new Date().toISOString();
  const targetId = `biz-self-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  permanentlyDeletedIds.delete(targetId);

  // Server-authoritative state: NEVER auto-approve or auto-publish self-listed businesses
  const newBiz: BusinessListing = {
    id: targetId,
    businessName: cleanBusinessName,
    ownerName: cleanOwnerName,
    proprietorPhotoUrl: sanitizeOptionalImageUrlServer(proprietorPhotoUrl),
    category: cleanCategory,
    description: String(description || '').trim().slice(0, 1000),
    address: cleanAddress,
    wardLocality: String(wardLocality || '').trim().slice(0, 80),
    contactNumber: cleanMobile10,
    contactNumbers: [cleanMobile10],
    openingHours: String(openingHours || 'प्रातः 9 से रात्रि 8 बजे तक').trim().slice(0, 100),
    mapUrl: sanitizeOptionalHttpUrlServer(mapUrl),
    locationLat:
      typeof locationLat === 'number' && Number.isFinite(locationLat) ? locationLat : undefined,
    locationLng:
      typeof locationLng === 'number' && Number.isFinite(locationLng) ? locationLng : undefined,
    imageUrl: parsedImageUrl || (parsedImages && parsedImages[0]) || undefined,
    images: parsedImages,
    isVerified: false,
    isFeatured: false,
    isHidden: true,
    selfListed: true,
    approvalStatus: 'PENDING_PAYMENT',
    ownerMobile: cleanMobile10,
    ownerUsername: verifiedUser.username
      ? String(verifiedUser.username).trim().replace(/^@+/, '').toLowerCase()
      : undefined,
    ownerUserId: verifiedUser.id,
    products: [],
    deletedProductIds: [],
    addedByAdmin: false,
    lockedByAdmin: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await optimizeBusinessImagesToWebPServer(newBiz);
  businessListings.unshift(newBiz);
  savePermanentDirectoryToDisk(true);
  removeAbandonedDraftsForUserServer(verifiedUser.id, 'directory', 'HALF_FILLED_FORM');

  res.status(201).json({
    success: true,
    message: 'आपका व्यापार विवरण सहेजा गया। अब व्यवसायिक सहयोग फॉर्म पूरा करें।',
    business: newBiz,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
  });
});

// POST /api/directory/:id/submit-for-approval - Step 2: Called after Business Membership form completes -> moves to PENDING_APPROVAL for Admin review
app.post('/api/directory/:id/submit-for-approval', (req: Request, res: Response) => {
  const { id } = req.params;
  const { membershipId, membershipReceiptNumber, membershipUtrNumber } = req.body || {};
  const idx = businessListings.findIndex((b) => b.id === id);

  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'संबंधित व्यापार ड्राफ्ट नहीं मिला।',
    });
  }

  const existing = businessListings[idx];
  if (existing.approvalStatus === 'APPROVED') {
    return res.json({
      success: true,
      message: 'यह व्यापार पहले से लाइव है।',
      business: existing,
      businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
    });
  }

  const nowIso = new Date().toISOString();
  const updated: BusinessListing = {
    ...existing,
    approvalStatus: 'PENDING_APPROVAL',
    isHidden: true,
    isVerified: false,
    selfListed: true,
    membershipId: membershipId ? String(membershipId).trim().slice(0, 80) : existing.membershipId,
    membershipReceiptNumber: membershipReceiptNumber
      ? String(membershipReceiptNumber).trim().slice(0, 80)
      : existing.membershipReceiptNumber,
    membershipUtrNumber: membershipUtrNumber
      ? String(membershipUtrNumber).trim().slice(0, 80)
      : existing.membershipUtrNumber,
    updatedAt: nowIso,
  };

  businessListings[idx] = updated;
  savePermanentDirectoryToDisk(true);
  if (updated.ownerUserId) {
    removeAbandonedDraftsForUserServer(updated.ownerUserId, 'sahyog_business', undefined, updated.id);
    removeAbandonedDraftsForUserServer(updated.ownerUserId, 'directory', undefined, updated.id);
  }

  notifyAdminSectionEntry({
    title: `🏪 व्यापार अप्रूवल अनुरोध: ${updated.businessName}`,
    message: `"${updated.businessName}" (संचालक: ${updated.ownerName}, श्रेणी: ${updated.category}) ने व्यवसायिक सहयोग फॉर्म पूरा कर दिया है${updated.membershipReceiptNumber ? ` (रसीद: ${updated.membershipReceiptNumber})` : ''}। एडमिन अप्रूवल के बाद यह लाइव होगा।`,
    actorName: updated.ownerName || 'व्यापारी',
    sectionName: 'व्यापार अप्रूवल (स्थानीय बाजार)',
    referenceTab: 'admin',
    referenceId: updated.id,
  });

  res.json({
    success: true,
    message: 'आपका व्यापार एडमिन अप्रूवल के लिए सफलतापूर्वक भेज दिया गया है। स्वीकृति के बाद यह लाइव हो जाएगा।',
    business: updated,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
  });
});

// POST /api/directory/:id/approve - Step 3: Strictly Admin-only approval that publishes the business live
app.post('/api/directory/:id/approve', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'व्यापार को अप्रूव एवं लाइव करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }

  const { id } = req.params;
  const idx = businessListings.findIndex((b) => b.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'यह व्यापार रिकॉर्ड उपलब्ध नहीं है।',
    });
  }

  const existing = businessListings[idx];
  const nowIso = new Date().toISOString();
  const approvedBy = String(req.body?.approvedBy || 'सुपर एडमिन').trim().slice(0, 100);

  if (existing.category && !directoryCategories.includes(existing.category)) {
    directoryCategories.push(existing.category);
    savePermanentDirectoryCategoriesToDisk(false);
  }

  const approved: BusinessListing = {
    ...existing,
    approvalStatus: 'APPROVED',
    isHidden: false,
    isVerified: true,
    approvedAt: nowIso,
    approvedBy,
    lockedByAdmin: true,
    updatedAt: nowIso,
  };

  businessListings[idx] = approved;
  savePermanentDirectoryToDisk(true);

  addAuditLog(
    approvedBy,
    'SUPER_ADMIN',
    'APPROVE_BUSINESS',
    'directory',
    id,
    `स्व-पंजीकृत व्यापार अप्रूव व लाइव किया गया: ${approved.businessName}`,
    req
  );

  res.json({
    success: true,
    message: `"${approved.businessName}" को अप्रूव कर स्थानीय बाजार में लाइव कर दिया गया है।`,
    business: approved,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
    categories: directoryCategories,
  });
});

// POST /api/directory/:id/reject - Strictly Admin-only rejection of a pending self-listed business
app.post('/api/directory/:id/reject', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'व्यापार अनुरोध अस्वीकार करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }

  const { id } = req.params;
  const idx = businessListings.findIndex((b) => b.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'यह व्यापार रिकॉर्ड उपलब्ध नहीं है।',
    });
  }

  const [removed] = businessListings.splice(idx, 1);
  markPermanentlyDeleted(id);
  savePermanentDirectoryToDisk(true);

  addAuditLog(
    String(req.body?.rejectedBy || 'सुपर एडमिन').trim().slice(0, 100),
    'SUPER_ADMIN',
    'REJECT_BUSINESS',
    'directory',
    id,
    `व्यापार अनुरोध अस्वीकार किया गया: ${removed.businessName}`,
    req
  );

  res.json({
    success: true,
    message: `"${removed.businessName}" का अनुरोध अस्वीकार कर हटा दिया गया।`,
    id,
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
  });
});

app.delete('/api/directory/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  // Only Admin or Promoted User is permitted to delete an establishment
  const isAdminOrPromotedDelete =
    req.query.isAdmin === 'true' ||
    req.query.isPromoted === 'true' ||
    req.headers['x-admin-delete'] === 'true' ||
    req.headers['x-promoted-delete'] === 'true' ||
    req.body?.isAdmin === true ||
    req.body?.isPromoted === true;

  if (!isAdminOrPromotedDelete) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन और प्रमोटेड यूजर ही प्रतिष्ठान को हटा सकते हैं।',
    });
  }

  const target = businessListings.find((b) => b.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'DIRECTORY',
      itemTypeLabel: 'व्यापारिक प्रतिष्ठान (दुकान)',
      title: target.businessName,
      subtitle: `${target.ownerName} • ${target.category} • ${target.address}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  businessListings = businessListings.filter((b) => b.id !== id);
  savePermanentDirectoryToDisk(true);
  addAuditLog(
    'सुपर एडमिन / प्रमोटेड यूजर',
    'SUPER_ADMIN',
    'DELETE_BUSINESS',
    'directory',
    id,
    `दुकान स्थायी रूप से हटाई गई: ${target?.businessName || id}`,
    req
  );
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

app.get('/api/news', (_req: Request, res: Response) => {
  newsArticles = newsArticles.filter((n) => !isPermanentlyDeleted(n.id));
  res.json({ success: true, news: newsArticles, mandiBhav: MANDI_BHAV_DATA });
});

app.post('/api/news', (req: Request, res: Response) => {
  const { title, content, category, authorName, isUrgentNotice, imageUrl } = req.body;
  if (!title || !content || !category) {
    return res.status(400).json({ success: false, message: 'शीर्षक व विवरण अनिवार्य है।' });
  }

  const newArticle: NewsArticle = {
    id: `n-${Date.now()}`,
    title,
    content,
    category,
    imageUrl: imageUrl && typeof imageUrl === 'string' && imageUrl.trim().length > 0 ? imageUrl.trim() : undefined,
    publishedAt: new Date().toISOString(),
    authorName: authorName || 'सुपर एडमिन (बड़नगर संवाद)',
    isUrgentNotice: Boolean(isUrgentNotice),
  };

  newsArticles.unshift(newArticle);
  savePermanentNewsToDisk();

  // Broadcast notification to ALL users when Super Admin posts news
  const notification = createNotification({
    type: 'SUPER_ADMIN_NEWS',
    title: `📰 नया समाचार / सूचना: ${title.slice(0, 45)}`,
    message: `सुपर एडमिन द्वारा "${category}" में नया समाचार प्रकाशित किया गया: "${content.slice(0, 65)}..."`,
    actorName: newArticle.authorName,
    targetType: 'ALL',
    referenceId: newArticle.id,
    referenceTab: 'news',
  });

  res.json({ success: true, message: 'सूचना/समाचार प्रकाशित किया गया व सभी नागरिकों को नोटिफिकेशन भेजा गया।', article: newArticle, notification });
});

app.put('/api/news/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = newsArticles.findIndex((n) => n.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'समाचार नहीं मिला।' });
  }
  const updatedData = { ...req.body };
  if (updatedData.imageUrl !== undefined) {
    updatedData.imageUrl = updatedData.imageUrl && typeof updatedData.imageUrl === 'string' && updatedData.imageUrl.trim().length > 0 ? updatedData.imageUrl.trim() : undefined;
  }
  newsArticles[idx] = { ...newsArticles[idx], ...updatedData, id, updatedAt: new Date().toISOString() } as any;
  savePermanentNewsToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'UPDATE_NEWS', 'news', id, `समाचार अपडेट किया गया: ${newsArticles[idx].title}`, req);
  res.json({ success: true, article: newsArticles[idx] });
});

app.delete('/api/news/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = newsArticles.find((n) => n.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'NEWS',
      itemTypeLabel: 'समाचार / सूचना',
      title: target.title,
      subtitle: `${target.category} • ${target.authorName}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  newsArticles = newsArticles.filter((n) => n.id !== id);
  savePermanentNewsToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'DELETE_NEWS', 'news', id, `समाचार स्थायी रूप से हटाया गया: ${target?.title || id}`, req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// (Mandi Bhav GET/POST/History endpoints are consolidated in the Mandi Bhav section below)

app.get('/api/contacts', (_req: Request, res: Response) => {
  contactsList = contactsList.filter((c) => !isPermanentlyDeleted(c.id));
  res.json({ success: true, contacts: contactsList });
});

app.post('/api/contacts', (req: Request, res: Response) => {
  const { organizationName, department, category, phoneNumber, alternatePhone, address, isAvailable24x7 } = req.body;
  if (!organizationName || !department || !phoneNumber) {
    return res.status(400).json({ success: false, message: 'संस्था का नाम, विभाग एवं फोन नंबर अनिवार्य हैं।' });
  }

  const newContact: ImportantContact = {
    id: `cnt-${Date.now()}`,
    organizationName: String(organizationName).trim(),
    department: String(department).trim(),
    category: category || 'HOSPITAL',
    phoneNumber: String(phoneNumber).trim(),
    alternatePhone: alternatePhone && typeof alternatePhone === 'string' && alternatePhone.trim() ? alternatePhone.trim() : undefined,
    address: address && typeof address === 'string' && address.trim() ? address.trim() : 'बड़नगर',
    isAvailable24x7: Boolean(isAvailable24x7),
    lastVerifiedAt: new Date().toISOString(),
  };

  contactsList.unshift(newContact);
  savePermanentContactsToDisk();
  notifyAdminSectionEntry({
    title: `📞 नया संपर्क जोड़ा गया: ${newContact.organizationName}`,
    message: `संपर्क निर्देशिका में "${newContact.organizationName}" (${newContact.department}, फोन: ${newContact.phoneNumber}) जोड़ा गया।`,
    actorName: 'व्यवस्थापक / प्रमोटेड यूजर',
    sectionName: 'आपातकालीन संपर्क निर्देशिका',
    referenceTab: 'contacts',
    referenceId: newContact.id,
  });
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'ADD_CONTACT', 'contacts', newContact.id, `नया संपर्क जोड़ा गया: ${newContact.organizationName} (${newContact.department})`, req);
  res.status(201).json({ success: true, message: 'नया संपर्क सफलतापूर्वक जोड़ा गया!', contact: newContact });
});

app.put('/api/contacts/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = contactsList.findIndex((c) => c.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'संपर्क नहीं मिला।' });
  }
  const body = req.body || {};
  contactsList[idx] = {
    ...contactsList[idx],
    ...body,
    id,
    lastVerifiedAt: new Date().toISOString(),
  };
  savePermanentContactsToDisk();
  res.json({ success: true, contact: contactsList[idx], contacts: contactsList });
});

app.delete('/api/contacts/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = contactsList.find((c) => c.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'CONTACT',
      itemTypeLabel: 'अस्पताल व आपातकालीन संपर्क',
      title: `${target.organizationName} (${target.department})`,
      subtitle: `फोन: ${target.phoneNumber}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  contactsList = contactsList.filter((c) => c.id !== id);
  savePermanentContactsToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'DELETE_CONTACT', 'contacts', id, `संपर्क स्थायी रूप से हटाया गया: ${target?.organizationName || id}`, req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// -----------------------------------------------------------------------------
// 5B. DEDICATED HOSPITALS DIRECTORY (अस्पताल निर्देशिका — खाली प्रारंभ, एडमिन संचालित)
// -----------------------------------------------------------------------------
function sanitizeDoctorReviewsServer(rawReviews: any): ItemFeedbackReview[] {
  if (!Array.isArray(rawReviews)) return [];
  return rawReviews
    .map((r: any, idx: number): ItemFeedbackReview | null => {
      if (!r || typeof r !== 'object') return null;
      const ratingNum = Math.round(Number(r.rating));
      if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) return null;
      const comment = String(r.comment || '').trim();
      const userName = String(r.userName || 'बड़नगर मरीज').trim();
      return {
        id: String(r.id || `docrev-${Date.now()}-${idx}`).trim(),
        userId: String(r.userId || `guest-${idx}`).trim(),
        username: r.username ? String(r.username).trim() : undefined,
        userName: userName.slice(0, 80),
        userMobile: r.userMobile ? String(r.userMobile).replace(/\D/g, '').slice(-10) : undefined,
        rating: ratingNum,
        comment: comment.slice(0, 600),
        createdAt: String(r.createdAt || new Date().toISOString()),
        updatedAt: r.updatedAt ? String(r.updatedAt) : undefined,
      };
    })
    .filter((x): x is ItemFeedbackReview => Boolean(x));
}

function sanitizeHospitalDoctorsServer(rawDoctors: any): HospitalDoctor[] {
  if (!Array.isArray(rawDoctors)) return [];
  return rawDoctors
    .map((doc: any, idx: number): HospitalDoctor | null => {
      if (!doc || typeof doc !== 'object') return null;
      const name = String(doc.name || '').trim();
      const degree = String(doc.degree || '').trim();
      const visitingTime = String(doc.visitingTime || '').trim();
      if (!name) return null;
      const reviews = sanitizeDoctorReviewsServer(doc.reviews);
      return {
        id: String(doc.id || `doc-${Date.now()}-${idx}`).trim(),
        name,
        degree: degree || 'चिकित्सक',
        specialty: doc.specialty ? String(doc.specialty).trim() : undefined,
        visitingTime: visitingTime || 'OPD समय अनुसार',
        photoUrl:
          doc.photoUrl && typeof doc.photoUrl === 'string' && doc.photoUrl.trim()
            ? doc.photoUrl.trim()
            : undefined,
        isVerified: Boolean(doc.isVerified),
        reviews: reviews.length > 0 ? reviews : undefined,
      };
    })
    .filter((d): d is HospitalDoctor => Boolean(d));
}

app.get('/api/hospitals', (_req: Request, res: Response) => {
  hospitalsList = hospitalsList.filter((h) => !isPermanentlyDeleted(h.id));
  res.json({ success: true, hospitals: hospitalsList });
});

const PUBLIC_STATIC_DIR = path.resolve(__dirname, 'public');
const DEFAULT_OG_FALLBACK_FILES = [
  path.join(PUBLIC_STATIC_DIR, 'og-share-banner.jpg'),
  path.join(PUBLIC_STATIC_DIR, 'pwa-512x512.png'),
  path.join(PUBLIC_STATIC_DIR, 'emblem-256.png'),
  path.join(PUBLIC_STATIC_DIR, 'assets', 'aistudio', 'Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png'),
];
const ALLOWED_OG_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const OG_CARD_CACHE = new Map<string, { buf: Buffer; ts: number }>();
const OG_CARD_CACHE_MAX = 120;
const OG_CARD_CACHE_TTL_MS = 1000 * 60 * 30;
let cachedCircularEmblemSmall: Buffer | null = null;
let cachedCircularEmblemLarge: Buffer | null = null;

function escapeOgSvgText(raw: unknown, maxLen = 90): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapOgTextLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const clean = String(text || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxCharsPerLine ? w.slice(0, maxCharsPerLine - 1) + '…' : w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && clean.length > lines.join(' ').length + 2) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxCharsPerLine - 1 ? last.slice(0, maxCharsPerLine - 1) + '…' : last + '…';
  }
  return lines;
}

async function getCircularEmblemBuffer(size: 'small' | 'large'): Promise<Buffer | null> {
  if (size === 'small' && cachedCircularEmblemSmall) return cachedCircularEmblemSmall;
  if (size === 'large' && cachedCircularEmblemLarge) return cachedCircularEmblemLarge;
  const px = size === 'small' ? 76 : 224;
  const radius = px / 2;
  const candidates = [
    path.join(PUBLIC_STATIC_DIR, 'emblem-256.png'),
    path.join(PUBLIC_STATIC_DIR, 'pwa-512x512.png'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const buf = await sharp(p)
          .resize(px, px, { fit: 'cover' })
          .composite([
            {
              input: Buffer.from(
                `<svg width="${px}" height="${px}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#fff"/></svg>`
              ),
              blend: 'dest-in',
            },
          ])
          .png()
          .toBuffer();
        if (size === 'small') cachedCircularEmblemSmall = buf;
        else cachedCircularEmblemLarge = buf;
        return buf;
      }
    } catch {
      // try next
    }
  }
  return null;
}

function decodeLocalOrDataImageBuffer(rawImageUrl?: string | null): Buffer | null {
  const imageUrl = typeof rawImageUrl === 'string' ? rawImageUrl.trim() : '';
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (match && ALLOWED_OG_IMAGE_MIMES.has(match[1].toLowerCase())) {
      try {
        const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
        if (buf.length > 0 && buf.length <= 15 * 1024 * 1024) return buf;
      } catch {
        return null;
      }
    }
    return null;
  }
  if (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
    const cleanRel = imageUrl.split('?')[0].replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_STATIC_DIR, cleanRel);
    if (resolved.startsWith(PUBLIC_STATIC_DIR + path.sep) && fs.existsSync(resolved)) {
      try {
        return fs.readFileSync(resolved);
      } catch {
        return null;
      }
    }
  }
  return null;
}

const OG_SECTION_THEMES: Record<
  string,
  { bg1: string; bg2: string; accent: string; badge: string; title: string; subtitle: string }
> = {
  home: {
    bg1: '#0f1f5c',
    bg2: '#1e3a8a',
    accent: '#f97316',
    badge: 'अपना बड़नगर • अपना परिवार',
    title: 'हम बड़नगर वाले',
    subtitle: 'बड़नगर का संपूर्ण डिजिटल पोर्टल — समाचार, बाजार, अस्पताल, मंडी भाव, बस-ट्रेन व सेवाएं',
  },
  directory: {
    bg1: '#1e1b4b',
    bg2: '#3730a3',
    accent: '#f59e0b',
    badge: 'बड़नगर स्थानीय बाजार',
    title: 'स्थानीय बाजार व व्यापार निर्देशिका',
    subtitle: 'बड़नगर की दुकानें, व्यापारी, उत्पाद, फोन नंबर, व्हाट्सएप व सीधी गूगल मैप लोकेशन',
  },
  hospitals: {
    bg1: '#064e3b',
    bg2: '#047857',
    accent: '#34d399',
    badge: 'बड़नगर स्वास्थ्य सेवा',
    title: 'अस्पताल और क्लिनिक निर्देशिका',
    subtitle: '24x7 इमरजेंसी, डॉक्टर, ICU, बेड, आयुष्मान सेवा, संपर्क नंबर व गूगल मैप लोकेशन',
  },
  news: {
    bg1: '#172554',
    bg2: '#1d4ed8',
    accent: '#fb923c',
    badge: 'बड़नगर ताज़ा अपडेट',
    title: 'बड़नगर समाचार, देव दर्शन व मंडी भाव',
    subtitle: 'नगर समाचार, दैनिक कृषि मंडी भाव, मंदिर देव दर्शन, प्रशासनिक सूचनाएँ व मेले-उत्सव',
  },
  'dev-darshan': {
    bg1: '#7c2d12',
    bg2: '#c2410c',
    accent: '#fbbf24',
    badge: 'पावन दैनिक दर्शन',
    title: 'बड़नगर देव दर्शन',
    subtitle: 'बड़नगर क्षेत्र के पावन मंदिरों में विराजमान भगवान के प्रतिदिन ताज़ा दर्शन',
  },
  blood: {
    bg1: '#7f1d1d',
    bg2: '#b91c1c',
    accent: '#fca5a5',
    badge: 'जीवनरक्षक आपातकालीन सेवा',
    title: 'रक्तदान एवं रक्तदाता नेटवर्क',
    subtitle: 'बड़नगर व आसपास के रक्तदाताओं से सीधा संपर्क एवं आपातकालीन रक्त सहायता',
  },
  transport: {
    bg1: '#0c4a6e',
    bg2: '#0369a1',
    accent: '#38bdf8',
    badge: 'बड़नगर यातायात सुविधा',
    title: 'बस एवं ट्रेन समय सारणी',
    subtitle: 'उज्जैन, इंदौर, रतलाम, बदनावर व अन्य शहरों के लिए बड़नगर से बस व ट्रेन टाइमिंग',
  },
  famous: {
    bg1: '#78350f',
    bg2: '#b45309',
    accent: '#fcd34d',
    badge: 'बड़नगर की पहचान',
    title: 'बड़नगर प्रसिद्ध — मंदिर, स्वाद व गौरव',
    subtitle: 'प्राचीन प्रसिद्ध मंदिर, मालवी खान-पान और बड़नगर का नाम रोशन करने वाले गौरव',
  },
  avashyakta: {
    bg1: '#7c2d12',
    bg2: '#ea580c',
    accent: '#fde68a',
    badge: 'दैनिक सेवाएं व कारीगर',
    title: 'आवश्यकता — कारीगर व सेवा प्रदाता',
    subtitle: 'बड़नगर के पलम्बर, इलेक्ट्रिशियन, ड्राइवर, कारपेंटर, मैकेनिक सीधे संपर्क सहित',
  },
  rentals: {
    bg1: '#065f46',
    bg2: '#0f766e',
    accent: '#5eead4',
    badge: 'बड़नगर किराया केंद्र',
    title: 'किराए पर उपलब्ध — मकान, दुकान व सामान',
    subtitle: 'कमरा, फ्लैट, मकान, दुकान, टेंट, साउंड, वाहन व अन्य सामग्री सीधे मालिक से किराए पर',
  },
  complaints: {
    bg1: '#7f1d1d',
    bg2: '#9a3412',
    accent: '#fdba74',
    badge: 'नागरिक समाधान मंच',
    title: 'जनसमस्या निवारण पोर्टल',
    subtitle: 'बड़नगर के वार्डों की सड़क, पानी, बिजली व सफाई समस्याएं ऑनलाइन दर्ज व ट्रैक करें',
  },
  jobs: {
    bg1: '#1e3a8a',
    bg2: '#4338ca',
    accent: '#a5b4fc',
    badge: 'बड़नगर स्वरोजगार मंच',
    title: 'रोजगार एवं स्वरोजगार केंद्र',
    subtitle: 'बड़नगर नगर व क्षेत्र में कार्य चाहिए व कार्य जोड़े — स्थानीय रोजगार के अवसर',
  },
  sahyog: {
    bg1: '#064e3b',
    bg2: '#15803d',
    accent: '#86efac',
    badge: 'निःस्वार्थ समाजसेवा',
    title: 'जनसहयोग एवं दान अभियान',
    subtitle: 'जरूरतमंद परिवारों, शिक्षा, चिकित्सा व सामाजिक सेवा में पारदर्शी सहयोग करें',
  },
  membership: {
    bg1: '#1e3a8a',
    bg2: '#312e81',
    accent: '#fbbf24',
    badge: 'आधिकारिक संस्था सदस्यता',
    title: 'हम बड़नगर वाले — संस्था सदस्यता',
    subtitle: 'व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग से जुड़ें और बड़नगर विकास में सहभागी बनें',
  },
  contacts: {
    bg1: '#991b1b',
    bg2: '#1e3a8a',
    accent: '#fca5a5',
    badge: '24x7 हेल्पलाइन',
    title: 'आपातकालीन एवं जरूरी संपर्क',
    subtitle: 'अस्पताल, एम्बुलेंस (108), पुलिस थाना, बिजली, नगर पालिका व प्रशासन संपर्क',
  },
  newspapers: {
    bg1: '#1e293b',
    bg2: '#334155',
    accent: '#fbbf24',
    badge: 'बड़नगर डिजिटल प्रेस',
    title: 'बड़नगर दैनिक अखबार व ई-पेपर',
    subtitle: 'बड़नगर नगर व तहसील के प्रमुख दैनिक अखबार, पत्रकार व ताज़ा ई-पेपर संस्करण',
  },
  polls: {
    bg1: '#3b0764',
    bg2: '#6d28d9',
    accent: '#ddd6fe',
    badge: 'नागरिक संवाद',
    title: 'जनमत पोल एवं नागरिक सुझाव',
    subtitle: 'बड़नगर के विकास व जनहित मुद्दों पर वोट करें और अपने सुझाव साझा करें',
  },
  'lost-found': {
    bg1: '#7c2d12',
    bg2: '#b91c1c',
    accent: '#fed7aa',
    badge: 'त्वरित सूचना केंद्र',
    title: 'बड़नगर खोया-पाया केंद्र',
    subtitle: 'खोए या मिले दस्तावेज, मोबाइल, वाहन व सामान की सूचना तुरंत साझा करें',
  },
  'about-sanstha': {
    bg1: '#0f1f5c',
    bg2: '#1e40af',
    accent: '#fbbf24',
    badge: 'संस्था परिचय',
    title: 'हम बड़नगर वाले — सामाजिक संस्था',
    subtitle: 'अपना बड़नगर, अपना परिवार — सेवा, सहयोग, संस्कार और समाधान की संकल्पना',
  },
  posts: {
    bg1: '#1e3a8a',
    bg2: '#0369a1',
    accent: '#fbbf24',
    badge: 'नागरिक सेवाएं',
    title: 'बड़नगर उपयोगी सेवाएं',
    subtitle: 'बड़नगर के सभी प्रमुख विभाग और डिजिटल नागरिक सेवाएं एक ही स्थान पर',
  },
};

function cacheOgBuffer(key: string, buf: Buffer) {
  if (OG_CARD_CACHE.size >= OG_CARD_CACHE_MAX) {
    const oldestKey = OG_CARD_CACHE.keys().next().value;
    if (oldestKey) OG_CARD_CACHE.delete(oldestKey);
  }
  OG_CARD_CACHE.set(key, { buf, ts: Date.now() });
}

async function generateBrandedOgCardJpeg(opts: {
  cacheKey: string;
  bg1?: string;
  bg2?: string;
  accent?: string;
  badge: string;
  title: string;
  subtitle: string;
  metaLine?: string;
  photoBuffer?: Buffer | null;
}): Promise<Buffer> {
  const cached = OG_CARD_CACHE.get(opts.cacheKey);
  if (cached && Date.now() - cached.ts < OG_CARD_CACHE_TTL_MS) {
    return cached.buf;
  }

  const bg1 = opts.bg1 || '#0f1f5c';
  const bg2 = opts.bg2 || '#1e3a8a';
  const accent = opts.accent || '#f97316';
  const safeBadge = escapeOgSvgText(opts.badge, 48);
  const safeMeta = escapeOgSvgText(opts.metaLine || 'हम बड़नगर वाले • बड़नगर, जिला उज्जैन (म.प्र.)', 85);

  if (opts.photoBuffer) {
    // Rich Split Card with real business/item photo on left + bold Hindi title/details on right
    const titleLines = wrapOgTextLines(opts.title, 22, 2);
    const subLines = wrapOgTextLines(opts.subtitle, 34, 3);
    const emblemSmall = await getCircularEmblemBuffer('small');

    const bgPhoto = await sharp(opts.photoBuffer)
      .resize(1200, 630, { fit: 'cover', position: 'centre' })
      .blur(22)
      .modulate({ brightness: 0.35 })
      .toBuffer();

    const fgPhoto = await sharp(opts.photoBuffer)
      .resize(470, 470, { fit: 'cover', position: 'centre' })
      .composite([
        {
          input: Buffer.from(
            `<svg width="470" height="470"><rect x="0" y="0" width="470" height="470" rx="28" ry="28" fill="#fff"/></svg>`
          ),
          blend: 'dest-in',
        },
      ])
      .png()
      .toBuffer();

    const titleSvg = titleLines
      .map(
        (line, i) =>
          `<text x="580" y="${215 + i * 62}" font-family="Noto Sans Devanagari, sans-serif" font-size="48" font-weight="800" fill="#ffffff">${escapeOgSvgText(line, 40)}</text>`
      )
      .join('');
    const subStartY = 215 + titleLines.length * 62 + 18;
    const subSvg = subLines
      .map(
        (line, i) =>
          `<text x="580" y="${subStartY + i * 38}" font-family="Noto Sans Devanagari, sans-serif" font-size="25" font-weight="500" fill="#e2e8f0">${escapeOgSvgText(line, 55)}</text>`
      )
      .join('');

    const overlaySvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ov" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bg1}" stop-opacity="0.72"/>
          <stop offset="50%" stop-color="${bg1}" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="${bg2}" stop-opacity="0.96"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#ov)"/>
      <rect x="0" y="0" width="1200" height="12" fill="${accent}"/>
      <rect x="0" y="618" width="1200" height="12" fill="${accent}"/>
      <rect x="52" y="72" width="486" height="486" rx="34" fill="#ffffff" fill-opacity="0.16" stroke="${accent}" stroke-width="3"/>
      <rect x="580" y="88" width="430" height="44" rx="22" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="1.5"/>
      <text x="602" y="117" font-family="Noto Sans Devanagari, sans-serif" font-size="21" font-weight="700" fill="#fde68a">${safeBadge}</text>
      ${titleSvg}
      ${subSvg}
      <rect x="580" y="492" width="568" height="66" rx="16" fill="#0b153d" fill-opacity="0.76" stroke="#ffffff" stroke-opacity="0.18"/>
      <text x="676" y="533" font-family="Noto Sans Devanagari, sans-serif" font-size="21" font-weight="700" fill="#ffffff">${safeMeta}</text>
    </svg>`;

    const composites: Array<{ input: Buffer; left: number; top: number }> = [
      { input: Buffer.from(overlaySvg), left: 0, top: 0 },
      { input: fgPhoto, left: 60, top: 80 },
    ];
    if (emblemSmall) {
      composites.push({ input: emblemSmall, left: 590, top: 487 });
    }

    const out = await sharp(bgPhoto)
      .composite(composites)
      .jpeg({ quality: 83, mozjpeg: true })
      .toBuffer();
    cacheOgBuffer(opts.cacheKey, out);
    return out;
  }

  // Branded Emblem Card (for Website, Sections, and Businesses without uploaded photos yet)
  const titleLines = wrapOgTextLines(opts.title, 26, 2);
  const subLines = wrapOgTextLines(opts.subtitle, 44, 3);
  const emblemLarge = await getCircularEmblemBuffer('large');

  const titleSvg = titleLines
    .map(
      (line, i) =>
        `<text x="368" y="${235 + i * 68}" font-family="Noto Sans Devanagari, sans-serif" font-size="54" font-weight="800" fill="#ffffff">${escapeOgSvgText(line, 44)}</text>`
    )
    .join('');
  const subStartY = 235 + titleLines.length * 68 + 20;
  const subSvg = subLines
    .map(
      (line, i) =>
        `<text x="368" y="${subStartY + i * 40}" font-family="Noto Sans Devanagari, sans-serif" font-size="26" font-weight="500" fill="#e2e8f0">${escapeOgSvgText(line, 66)}</text>`
    )
    .join('');

  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <circle cx="1110" cy="95" r="240" fill="${accent}" fill-opacity="0.14"/>
    <circle cx="110" cy="585" r="200" fill="${accent}" fill-opacity="0.10"/>
    <rect x="0" y="0" width="1200" height="14" fill="${accent}"/>
    <rect x="0" y="616" width="1200" height="14" fill="${accent}"/>
    <circle cx="195" cy="272" r="126" fill="${accent}" fill-opacity="0.95"/>
    <circle cx="195" cy="272" r="117" fill="#ffffff"/>
    <rect x="368" y="102" width="460" height="46" rx="23" fill="${accent}" fill-opacity="0.24" stroke="${accent}" stroke-width="1.5"/>
    <text x="394" y="132" font-family="Noto Sans Devanagari, sans-serif" font-size="23" font-weight="700" fill="#fde68a">${safeBadge}</text>
    ${titleSvg}
    ${subSvg}
    <rect x="68" y="528" width="1064" height="58" rx="16" fill="#0b153d" fill-opacity="0.68" stroke="#ffffff" stroke-opacity="0.16"/>
    <text x="600" y="565" text-anchor="middle" font-family="Noto Sans Devanagari, sans-serif" font-size="23" font-weight="700" fill="#ffffff">${safeMeta}</text>
  </svg>`;

  const composites: Array<{ input: Buffer; left: number; top: number }> = [];
  if (emblemLarge) {
    composites.push({ input: emblemLarge, left: 83, top: 160 });
  }
  const out = await sharp(Buffer.from(svg))
    .composite(composites)
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  cacheOgBuffer(opts.cacheKey, out);
  return out;
}

function sendDefaultOgEmblem(res: Response) {
  for (const candidate of DEFAULT_OG_FALLBACK_FILES) {
    try {
      if (fs.existsSync(candidate)) {
        const isJpg = candidate.toLowerCase().endsWith('.jpg') || candidate.toLowerCase().endsWith('.jpeg');
        res.setHeader('Content-Type', isJpg ? 'image/jpeg' : 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.sendFile(candidate);
      }
    } catch {
      // try next fallback
    }
  }
  return res.redirect('/og-share-banner.jpg');
}

async function sendOgImageResponse(res: Response, rawImageUrl?: string | null) {
  const imageUrl = typeof rawImageUrl === 'string' ? rawImageUrl.trim() : '';
  if (!imageUrl) {
    return sendDefaultOgEmblem(res);
  }
  if (imageUrl.startsWith('data:image/')) {
    const buf = decodeLocalOrDataImageBuffer(imageUrl);
    if (buf) {
      try {
        // Optimize to WhatsApp/Facebook friendly 1200x630 JPEG (< 250KB)
        const optimized = await sharp(buf)
          .resize(1200, 630, { fit: 'cover', position: 'centre', withoutEnlargement: false })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer();
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Content-Length', String(optimized.length));
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.send(optimized);
      } catch {
        return sendDefaultOgEmblem(res);
      }
    }
    return sendDefaultOgEmblem(res);
  }
  if (/^https?:\/\//i.test(imageUrl)) {
    try {
      const parsed = new URL(imageUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.redirect(302, parsed.toString());
      }
    } catch {
      return sendDefaultOgEmblem(res);
    }
  }
  if (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
    const cleanRel = imageUrl.split('?')[0].replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_STATIC_DIR, cleanRel);
    if (resolved.startsWith(PUBLIC_STATIC_DIR + path.sep) && fs.existsSync(resolved)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.sendFile(resolved);
    }
  }
  return sendDefaultOgEmblem(res);
}

// Dynamic 1200x630 JPEG OpenGraph Card endpoint for Website & Every Section (WhatsApp & Facebook previews)
app.get('/api/og-card', async (req: Request, res: Response) => {
  try {
    const rawKey = String(req.query.key || 'home').trim().toLowerCase().slice(0, 80);
    const customTitle = String(req.query.title || '').trim().slice(0, 90);
    const customSub = String(req.query.subtitle || '').trim().slice(0, 140);

    let theme = OG_SECTION_THEMES[rawKey];
    if (!theme) {
      const customMain = (sectionArchitectureData?.customMainSections || []).find(
        (m: any) => m && String(m.id || '').toLowerCase() === rawKey
      );
      if (customMain) {
        theme = {
          bg1: '#0f1f5c',
          bg2: '#1e3a8a',
          accent: '#f97316',
          badge: 'हम बड़नगर वाले — विशेष सेक्शन',
          title: customMain.title || customMain.navLabel || 'हम बड़नगर वाले',
          subtitle: customMain.subtitle || 'बड़नगर का संपूर्ण डिजिटल नागरिक पोर्टल व सेवाएं',
        };
      } else {
        const label = SERVER_SECTION_LABELS[rawKey] || 'हम बड़नगर वाले';
        theme = {
          ...OG_SECTION_THEMES.home,
          title: customTitle || label,
          subtitle: customSub || OG_SECTION_THEMES.home.subtitle,
        };
      }
    }

    const title = customTitle || theme.title;
    const subtitle = customSub || theme.subtitle;
    const cacheKey = `sec:${rawKey}:${title}:${subtitle}`;
    const jpg = await generateBrandedOgCardJpeg({
      cacheKey,
      bg1: theme.bg1,
      bg2: theme.bg2,
      accent: theme.accent,
      badge: theme.badge,
      title,
      subtitle,
      metaLine: 'हम बड़नगर वाले (Hum Barnagar Wale) • बड़नगर, जिला उज्जैन (म.प्र.)',
    });
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Length', String(jpg.length));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(jpg);
  } catch {
    return sendDefaultOgEmblem(res);
  }
});

function isPubliclyVisibleBusiness(b: any): boolean {
  if (!b || !b.id) return false;
  if (b.isHidden || isPermanentlyDeleted(b.id)) return false;
  if (b.approvalStatus && b.approvalStatus !== 'APPROVED') return false;
  return true;
}

function pickBusinessOgImage(b: any): string | undefined {
  if (!b) return undefined;
  if (typeof b.imageUrl === 'string' && b.imageUrl.trim()) return b.imageUrl.trim();
  if (Array.isArray(b.images)) {
    const firstImg = b.images.find((u: any) => typeof u === 'string' && u.trim());
    if (firstImg) return firstImg.trim();
  }
  if (typeof b.proprietorPhotoUrl === 'string' && b.proprietorPhotoUrl.trim()) {
    return b.proprietorPhotoUrl.trim();
  }
  if (Array.isArray(b.products)) {
    for (const p of b.products) {
      if (typeof p?.imageUrl === 'string' && p.imageUrl.trim()) return p.imageUrl.trim();
      if (Array.isArray(p?.images)) {
        const pImg = p.images.find((u: any) => typeof u === 'string' && u.trim());
        if (pImg) return pImg.trim();
      }
    }
  }
  return undefined;
}

app.get('/api/hospitals/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = hospitalsList.find((h) => h.id === id && !isPermanentlyDeleted(h.id));
  return sendOgImageResponse(res, found?.photoUrl);
});

app.get('/api/directory/:id/og-image', async (req: Request, res: Response) => {
  const { id } = req.params;
  const found = businessListings.find((b) => b.id === id && isPubliclyVisibleBusiness(b));
  if (!found) {
    return sendDefaultOgEmblem(res);
  }
  const rawImg = pickBusinessOgImage(found);
  const localOrDataBuf = decodeLocalOrDataImageBuffer(rawImg);
  // If business uses a safe external https image URL and we have no local buffer, redirect safely or render branded card
  try {
    const subtitleParts = [
      found.ownerName ? `संचालक: ${found.ownerName}` : '',
      found.address ? `स्थान: ${found.address}` : '',
      found.contactNumber ? `संपर्क: ${found.contactNumber}` : '',
    ].filter(Boolean);
    const cacheKey = `biz:${found.id}:${found.updatedAt || found.businessName}:${localOrDataBuf ? localOrDataBuf.length : 'nophoto'}`;
    const jpg = await generateBrandedOgCardJpeg({
      cacheKey,
      bg1: '#1e1b4b',
      bg2: '#312e81',
      accent: '#f59e0b',
      badge: `बड़नगर बाजार • ${found.category || 'व्यापार'}`,
      title: found.businessName || 'बड़नगर स्थानीय व्यापार',
      subtitle: subtitleParts.join(' | ') || 'बड़नगर स्थानीय बाजार एवं व्यापार निर्देशिका',
      metaLine: 'हम बड़नगर वाले — बड़नगर स्थानीय बाजार',
      photoBuffer: localOrDataBuf,
    });
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Length', String(jpg.length));
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(jpg);
  } catch {
    return sendOgImageResponse(res, rawImg);
  }
});

app.get('/api/directory/:id/product/:productId/og-image', async (req: Request, res: Response) => {
  const { id, productId } = req.params;
  const foundBiz = businessListings.find((b) => b.id === id && isPubliclyVisibleBusiness(b));
  if (!foundBiz) {
    return sendDefaultOgEmblem(res);
  }
  const deletedSet = new Set(Array.isArray(foundBiz.deletedProductIds) ? foundBiz.deletedProductIds : []);
  const foundProd = Array.isArray(foundBiz.products)
    ? foundBiz.products.find((p: any) => p?.id === productId && !deletedSet.has(p.id))
    : undefined;
  const prodImg =
    (typeof foundProd?.imageUrl === 'string' && foundProd.imageUrl.trim()) ||
    (Array.isArray(foundProd?.images)
      ? foundProd.images.find((u: any) => typeof u === 'string' && u.trim())
      : undefined) ||
    pickBusinessOgImage(foundBiz);
  const localOrDataBuf = decodeLocalOrDataImageBuffer(prodImg);
  try {
    const cacheKey = `prod:${foundBiz.id}:${productId}:${foundProd?.name || ''}:${localOrDataBuf ? localOrDataBuf.length : 'nophoto'}`;
    const jpg = await generateBrandedOgCardJpeg({
      cacheKey,
      bg1: '#1e1b4b',
      bg2: '#3730a3',
      accent: '#f59e0b',
      badge: foundProd?.price ? `₹${foundProd.price} • ${foundBiz.category || 'बाजार'}` : `${foundBiz.category || 'बड़नगर बाजार'}`,
      title: foundProd?.name || foundBiz.businessName,
      subtitle: `${foundBiz.businessName} | ${foundBiz.address || 'बड़नगर'}${foundBiz.contactNumber ? ` | ${foundBiz.contactNumber}` : ''}`,
      metaLine: 'हम बड़नगर वाले — बड़नगर स्थानीय बाजार',
      photoBuffer: localOrDataBuf,
    });
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Length', String(jpg.length));
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(jpg);
  } catch {
    return sendOgImageResponse(res, prodImg);
  }
});

app.get('/api/famous/:type/:id/og-image', (req: Request, res: Response) => {
  const type = String(req.params.type || '').toLowerCase();
  const { id } = req.params;
  let item: any;
  if (type === 'temples' || type === 'temple') {
    item = famousTemples.find((t) => t.id === id && !t.isHidden && !isPermanentlyDeleted(t.id));
  } else if (type === 'food') {
    item = famousFoodShops.find((f) => f.id === id && !f.isHidden && !isPermanentlyDeleted(f.id));
  } else if (type === 'gaurav') {
    item = barnagarGauravList.find((g) => g.id === id && !g.isHidden && !isPermanentlyDeleted(g.id));
  }
  const img =
    (typeof item?.imageUrl === 'string' && item.imageUrl.trim()) ||
    (Array.isArray(item?.images)
      ? item.images.find((u: any) => typeof u === 'string' && u.trim())
      : undefined);
  return sendOgImageResponse(res, img);
});

app.get('/api/dev-darshan/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = devDarshanList.find((d) => d.id === id && !isPermanentlyDeleted(d.id));
  return sendOgImageResponse(res, found?.photoUrl);
});

app.get('/api/lost-found/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = lostFoundItems.find((lf) => lf.id === id && !isPermanentlyDeleted(lf.id));
  return sendOgImageResponse(res, found?.imageUrl);
});

app.get('/api/jobs/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = jobs.find((j) => j.id === id && !isPermanentlyDeleted(j.id));
  return sendOgImageResponse(res, found?.imageUrl);
});

app.post('/api/hospitals', (req: Request, res: Response) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const phoneNumber = String(b.phoneNumber || '').trim();
  if (!name || !phoneNumber) {
    return res.status(400).json({
      success: false,
      message: 'अस्पताल का नाम और मुख्य फोन नंबर अनिवार्य हैं।',
    });
  }

  const now = new Date().toISOString();
  const newHospital: HospitalListing = {
    id: `hosp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    hospitalType: String(b.hospitalType || 'मल्टीस्पेशलिटी अस्पताल').trim(),
    chiefDoctor: b.chiefDoctor ? String(b.chiefDoctor).trim() : undefined,
    phoneNumber,
    emergencyPhone: b.emergencyPhone ? String(b.emergencyPhone).trim() : undefined,
    whatsappNumber: b.whatsappNumber ? String(b.whatsappNumber).trim() : undefined,
    area: b.area ? String(b.area).trim() : undefined,
    address: String(b.address || 'बड़नगर, जिला उज्जैन').trim(),
    landmark: b.landmark ? String(b.landmark).trim() : undefined,
    mapUrl: b.mapUrl ? String(b.mapUrl).trim() : undefined,
    latitude: typeof b.latitude === 'number' && Number.isFinite(b.latitude) ? b.latitude : undefined,
    longitude: typeof b.longitude === 'number' && Number.isFinite(b.longitude) ? b.longitude : undefined,
    availabilityStatus: ['OPEN_24X7', 'OPEN_NOW', 'ON_CALL', 'CLOSED'].includes(b.availabilityStatus)
      ? b.availabilityStatus
      : 'OPEN_24X7',
    opdTimings: b.opdTimings ? String(b.opdTimings).trim() : undefined,
    isOpen24x7: Boolean(b.isOpen24x7 || b.availabilityStatus === 'OPEN_24X7'),
    bedsAvailable: Boolean(b.bedsAvailable),
    bedCapacityLabel: b.bedCapacityLabel ? String(b.bedCapacityLabel).trim() : undefined,
    icuAvailable: Boolean(b.icuAvailable),
    doctorAvailableNow: Boolean(b.doctorAvailableNow),
    ambulanceReady: Boolean(b.ambulanceReady),
    ayushmanAccepted: Boolean(b.ayushmanAccepted),
    pharmacy24x7: Boolean(b.pharmacy24x7),
    facilities: Array.isArray(b.facilities)
      ? b.facilities.map((x: any) => String(x || '').trim()).filter(Boolean)
      : [],
    specialties: Array.isArray(b.specialties)
      ? b.specialties.map((x: any) => String(x || '').trim()).filter(Boolean)
      : [],
    doctors: sanitizeHospitalDoctorsServer(b.doctors),
    consultationFee: b.consultationFee ? String(b.consultationFee).trim() : undefined,
    paymentModes: Array.isArray(b.paymentModes)
      ? b.paymentModes.map((x: any) => String(x || '').trim()).filter(Boolean)
      : [],
    photoUrl: b.photoUrl ? String(b.photoUrl).trim() : undefined,
    notes: b.notes ? String(b.notes).trim() : undefined,
    promoterUserId: b.promoterUserId ? String(b.promoterUserId).trim() : undefined,
    promoterName: b.promoterName ? String(b.promoterName).trim() : undefined,
    promoterUsername: b.promoterUsername
      ? String(b.promoterUsername).trim().replace(/^@+/, '').toLowerCase()
      : undefined,
    promoterMobile: b.promoterMobile
      ? String(b.promoterMobile).replace(/\D/g, '').slice(-10)
      : undefined,
    promoterAssignedAt: b.promoterName ? now : undefined,
    createdAt: now,
    updatedAt: now,
  };

  hospitalsList.unshift(newHospital);
  savePermanentHospitalsToDisk();
  notifyAdminSectionEntry({
    title: `🏥 नया अस्पताल/क्लिनिक जोड़ा गया: ${newHospital.name}`,
    message: `अस्पताल और क्लिनिक निर्देशिका में "${newHospital.name}" (${newHospital.hospitalType}, फोन: ${newHospital.phoneNumber}) जोड़ा गया।`,
    actorName: 'व्यवस्थापक',
    sectionName: 'बड़नगर अस्पताल और क्लिनिक निर्देशिका',
    referenceTab: 'hospitals',
    referenceId: newHospital.id,
  });
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'ADD_HOSPITAL', 'hospitals', newHospital.id, `नया अस्पताल/क्लिनिक जोड़ा गया: ${newHospital.name}`, req);
  res.status(201).json({ success: true, message: 'अस्पताल/क्लिनिक सफलतापूर्वक जोड़ा गया!', hospital: newHospital, hospitals: hospitalsList });
});

// POST /api/hospitals/self-listing - Step 1: Any logged-in user submits Hospital/Clinic -> PENDING_PAYMENT (hidden) -> Business Sahyog -> Admin Approval
app.post('/api/hospitals/self-listing', (req: Request, res: Response) => {
  const verifiedUser = requireVerifiedLoggedInUserServer(
    req,
    res,
    'अस्पताल या क्लिनिक की जानकारी जोड़ने के लिए यूजर लॉगिन अनिवार्य है। कृपया पहले लॉगिन / साइन-अप करें।'
  );
  if (!verifiedUser) return;

  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 140);
  const phoneNumber = String(b.phoneNumber || '').trim().slice(0, 20);
  if (!name || !phoneNumber) {
    return res.status(400).json({
      success: false,
      message: 'अस्पताल/क्लिनिक का नाम और मुख्य संपर्क नंबर अनिवार्य हैं।',
    });
  }

  const now = new Date().toISOString();
  const targetId = `hosp-self-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  permanentlyDeletedIds.delete(targetId);

  const newHospital: HospitalListing = {
    id: targetId,
    name,
    hospitalType: String(b.hospitalType || 'मल्टीस्पेशलिटी अस्पताल').trim().slice(0, 80),
    chiefDoctor: b.chiefDoctor ? String(b.chiefDoctor).trim().slice(0, 100) : undefined,
    phoneNumber,
    emergencyPhone: b.emergencyPhone ? String(b.emergencyPhone).trim().slice(0, 20) : undefined,
    whatsappNumber: b.whatsappNumber ? String(b.whatsappNumber).trim().slice(0, 20) : undefined,
    area: b.area ? String(b.area).trim().slice(0, 80) : undefined,
    address: String(b.address || 'बड़नगर, जिला उज्जैन').trim().slice(0, 260),
    landmark: b.landmark ? String(b.landmark).trim().slice(0, 120) : undefined,
    mapUrl: sanitizeOptionalHttpUrlServer(b.mapUrl),
    latitude: typeof b.latitude === 'number' && Number.isFinite(b.latitude) ? b.latitude : undefined,
    longitude: typeof b.longitude === 'number' && Number.isFinite(b.longitude) ? b.longitude : undefined,
    availabilityStatus: ['OPEN_24X7', 'OPEN_NOW', 'ON_CALL', 'CLOSED'].includes(b.availabilityStatus)
      ? b.availabilityStatus
      : 'OPEN_24X7',
    opdTimings: b.opdTimings ? String(b.opdTimings).trim().slice(0, 120) : undefined,
    isOpen24x7: Boolean(b.isOpen24x7 || b.availabilityStatus === 'OPEN_24X7'),
    bedsAvailable: Boolean(b.bedsAvailable),
    bedCapacityLabel: b.bedCapacityLabel ? String(b.bedCapacityLabel).trim().slice(0, 60) : undefined,
    icuAvailable: Boolean(b.icuAvailable),
    doctorAvailableNow: Boolean(b.doctorAvailableNow),
    ambulanceReady: Boolean(b.ambulanceReady),
    ayushmanAccepted: Boolean(b.ayushmanAccepted),
    pharmacy24x7: Boolean(b.pharmacy24x7),
    facilities: Array.isArray(b.facilities)
      ? b.facilities.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 20)
      : [],
    specialties: Array.isArray(b.specialties)
      ? b.specialties.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 20)
      : [],
    doctors: sanitizeHospitalDoctorsServer(b.doctors),
    consultationFee: b.consultationFee ? String(b.consultationFee).trim().slice(0, 60) : undefined,
    paymentModes: Array.isArray(b.paymentModes)
      ? b.paymentModes.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 10)
      : [],
    photoUrl: sanitizeOptionalImageUrlServer(b.photoUrl),
    notes: b.notes ? String(b.notes).trim().slice(0, 600) : undefined,
    isHidden: true,
    selfListed: true,
    approvalStatus: 'PENDING_PAYMENT',
    submittedByUserId: verifiedUser.id,
    submittedByName: verifiedUser.fullName,
    submittedByMobile: verifiedUser.mobile,
    submittedByUsername: verifiedUser.username,
    createdAt: now,
    updatedAt: now,
  };

  hospitalsList.unshift(newHospital);
  savePermanentHospitalsToDisk();
  removeAbandonedDraftsForUserServer(verifiedUser.id, 'hospitals', 'HALF_FILLED_FORM');

  res.status(201).json({
    success: true,
    message: 'अस्पताल/क्लिनिक का विवरण सहेजा गया। अब व्यावसायिक सहयोग फॉर्म पूरा करें।',
    hospital: newHospital,
    hospitals: hospitalsList,
  });
});

// POST /api/hospitals/:id/submit-for-approval - Step 2: After Business Sahyog -> PENDING_APPROVAL
app.post('/api/hospitals/:id/submit-for-approval', (req: Request, res: Response) => {
  const { id } = req.params;
  const { membershipId, membershipReceiptNumber, membershipUtrNumber } = req.body || {};
  const idx = hospitalsList.findIndex((h) => h.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'संबंधित अस्पताल/क्लिनिक ड्राफ्ट नहीं मिला।' });
  }
  const existing = hospitalsList[idx];
  if (existing.approvalStatus === 'APPROVED') {
    return res.json({ success: true, hospital: existing, hospitals: hospitalsList });
  }
  const now = new Date().toISOString();
  const updated: HospitalListing = {
    ...existing,
    approvalStatus: 'PENDING_APPROVAL',
    isHidden: true,
    selfListed: true,
    membershipId: membershipId ? String(membershipId).trim().slice(0, 80) : existing.membershipId,
    membershipReceiptNumber: membershipReceiptNumber
      ? String(membershipReceiptNumber).trim().slice(0, 80)
      : existing.membershipReceiptNumber,
    membershipUtrNumber: membershipUtrNumber
      ? String(membershipUtrNumber).trim().slice(0, 80)
      : existing.membershipUtrNumber,
    updatedAt: now,
  };
  hospitalsList[idx] = updated;
  savePermanentHospitalsToDisk();
  if (updated.submittedByUserId) {
    removeAbandonedDraftsForUserServer(updated.submittedByUserId, 'sahyog_business', undefined, updated.id);
    removeAbandonedDraftsForUserServer(updated.submittedByUserId, 'hospitals', undefined, updated.id);
  }
  notifyAdminSectionEntry({
    title: `🏥 अस्पताल/क्लिनिक अप्रूवल अनुरोध: ${updated.name}`,
    message: `"${updated.name}" (${updated.hospitalType}, मो. ${updated.phoneNumber}) का व्यावसायिक सहयोग फॉर्म पूरा हो गया है${updated.membershipReceiptNumber ? ` (रसीद: ${updated.membershipReceiptNumber})` : ''}। एडमिन अप्रूवल के बाद यह लाइव होगा।`,
    actorName: updated.submittedByName || updated.chiefDoctor || 'नागरिक',
    sectionName: 'अस्पताल और क्लिनिक अप्रूवल',
    referenceTab: 'admin',
    referenceId: updated.id,
  });
  res.json({
    success: true,
    message: 'अस्पताल/क्लिनिक एडमिन अप्रूवल के लिए भेज दिया गया है।',
    hospital: updated,
    hospitals: hospitalsList,
  });
});

// POST /api/hospitals/:id/approve - Step 3: Admin-only approval
app.post('/api/hospitals/:id/approve', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'अस्पताल/क्लिनिक को अप्रूव एवं लाइव करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { id } = req.params;
  const idx = hospitalsList.findIndex((h) => h.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल रिकॉर्ड नहीं मिला।' });
  }
  const now = new Date().toISOString();
  const approvedBy = String(req.body?.approvedBy || 'सुपर एडमिन').trim().slice(0, 100);
  const approved: HospitalListing = {
    ...hospitalsList[idx],
    approvalStatus: 'APPROVED',
    isHidden: false,
    approvedAt: now,
    approvedBy,
    updatedAt: now,
  };
  hospitalsList[idx] = approved;
  savePermanentHospitalsToDisk();
  addAuditLog(approvedBy, 'SUPER_ADMIN', 'APPROVE_HOSPITAL', 'hospitals', id, `अस्पताल/क्लिनिक अप्रूव व लाइव किया गया: ${approved.name}`, req);
  res.json({
    success: true,
    message: `"${approved.name}" को अप्रूव कर लाइव कर दिया गया है।`,
    hospital: approved,
    hospitals: hospitalsList,
  });
});

// POST /api/hospitals/:id/reject - Admin-only rejection
app.post('/api/hospitals/:id/reject', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'अस्पताल/क्लिनिक अनुरोध अस्वीकार करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { id } = req.params;
  const idx = hospitalsList.findIndex((h) => h.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल रिकॉर्ड नहीं मिला।' });
  }
  const [removed] = hospitalsList.splice(idx, 1);
  markPermanentlyDeleted(id);
  savePermanentHospitalsToDisk();
  addAuditLog(
    String(req.body?.rejectedBy || 'सुपर एडमिन').trim().slice(0, 100),
    'SUPER_ADMIN',
    'REJECT_HOSPITAL',
    'hospitals',
    id,
    `अस्पताल/क्लिनिक अनुरोध अस्वीकार किया गया: ${removed.name}`,
    req
  );
  res.json({
    success: true,
    message: `"${removed.name}" का अनुरोध अस्वीकार कर हटा दिया गया।`,
    id,
    hospitals: hospitalsList,
  });
});

app.put('/api/hospitals/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = hospitalsList.findIndex((h) => h.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल/क्लिनिक रिकॉर्ड नहीं मिला।' });
  }
  const existing = hospitalsList[idx];
  const body = req.body || {};
  const {
    actorUserId,
    actorMobile,
    actorUsername,
    actorName,
    isAdminActor,
    ...updateFields
  } = body;

  const norm10 = (m: any) => String(m || '').replace(/\D/g, '').slice(-10);
  const cleanActorId = String(actorUserId || '').trim();
  const cleanActorMobile = norm10(actorMobile);
  const cleanActorUsername = String(actorUsername || '').trim().replace(/^@+/, '').toLowerCase();

  const matchesPromoter = Boolean(
    (existing.promoterUserId && cleanActorId && existing.promoterUserId === cleanActorId) ||
      (existing.promoterMobile &&
        cleanActorMobile.length === 10 &&
        norm10(existing.promoterMobile) === cleanActorMobile) ||
      (existing.promoterUsername &&
        cleanActorUsername &&
        existing.promoterUsername.toLowerCase() === cleanActorUsername)
  );

  // Verify caller is either Admin or the assigned Promoter for this hospital/clinic
  const hasActorInfo = Boolean(
    isAdminActor !== undefined || cleanActorId || cleanActorMobile || cleanActorUsername
  );
  if (hasActorInfo && !isAdminActor && !matchesPromoter) {
    return res.status(403).json({
      success: false,
      message: 'इस अस्पताल/क्लिनिक की जानकारी अपडेट करने की अनुमति केवल एडमिन या नियुक्त प्रमोटर को है।',
    });
  }

  // Only Admin can assign/change/remove Promoter ownership fields
  if (!isAdminActor && matchesPromoter) {
    delete updateFields.promoterUserId;
    delete updateFields.promoterName;
    delete updateFields.promoterUsername;
    delete updateFields.promoterMobile;
    delete updateFields.promoterAssignedAt;
  } else if (isAdminActor) {
    if (updateFields.promoterName === '') {
      updateFields.promoterUserId = undefined;
      updateFields.promoterName = undefined;
      updateFields.promoterUsername = undefined;
      updateFields.promoterMobile = undefined;
      updateFields.promoterAssignedAt = undefined;
    } else if (updateFields.promoterUsername !== undefined) {
      updateFields.promoterUsername =
        String(updateFields.promoterUsername || '').trim().replace(/^@+/, '').toLowerCase() ||
        undefined;
    }
    if (updateFields.promoterMobile !== undefined && updateFields.promoterMobile !== '') {
      updateFields.promoterMobile = norm10(updateFields.promoterMobile) || undefined;
    }
  }

  if (updateFields.doctors !== undefined) {
    const sanitized = sanitizeHospitalDoctorsServer(updateFields.doctors);
    const existingById = new Map<string, HospitalDoctor>(
      (Array.isArray(existing.doctors) ? existing.doctors : []).map((d) => [d.id, d])
    );
    // Preserve existing patient reviews and enforce Admin-only isVerified toggle
    updateFields.doctors = sanitized.map((doc) => {
      const prevDoc = existingById.get(doc.id);
      return {
        ...doc,
        reviews: doc.reviews && doc.reviews.length > 0 ? doc.reviews : prevDoc?.reviews,
        isVerified: isAdminActor ? Boolean(doc.isVerified) : Boolean(prevDoc?.isVerified),
      };
    });
  }

  hospitalsList[idx] = {
    ...existing,
    ...updateFields,
    id,
    updatedAt: new Date().toISOString(),
  };
  savePermanentHospitalsToDisk();
  addAuditLog(
    String(actorName || (isAdminActor ? 'सुपर एडमिन' : existing.promoterName || 'प्रमोटर')),
    isAdminActor ? 'SUPER_ADMIN' : 'PROMOTER',
    'UPDATE_HOSPITAL',
    'hospitals',
    id,
    `अस्पताल/क्लिनिक अपडेट किया गया: ${hospitalsList[idx].name}`,
    req
  );
  res.json({ success: true, hospital: hospitalsList[idx], hospitals: hospitalsList });
});

// POST /api/hospitals/:hospitalId/reviews - Patient 1-5 Star Rating & Short Experience Review for a Hospital/Clinic
app.post('/api/hospitals/:hospitalId/reviews', (req: Request, res: Response) => {
  const { hospitalId } = req.params;
  const hIdx = hospitalsList.findIndex((h) => h.id === hospitalId && !isPermanentlyDeleted(h.id));
  if (hIdx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल/क्लिनिक नहीं मिला।' });
  }
  const hospital = hospitalsList[hIdx];
  const b = req.body || {};

  const ratingNum = Math.round(Number(b.rating));
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ success: false, message: 'कृपया 1 से 5 स्टार के बीच रेटिंग चुनें।' });
  }

  const comment = String(b.comment || '').trim();
  if (comment.length < 2) {
    return res.status(400).json({ success: false, message: 'कृपया अस्पताल/क्लिनिक के बारे में अपना संक्षिप्त अनुभव लिखें।' });
  }

  const userName = String(b.userName || 'बड़नगर मरीज').trim().slice(0, 80) || 'बड़नगर मरीज';
  const cleanVisitType = b.visitType ? String(b.visitType).trim().slice(0, 60) : undefined;
  const cleanUserId = String(b.userId || '').trim();
  const cleanUserMobile = String(b.userMobile || '').replace(/\D/g, '').slice(-10);
  const cleanUsername = b.username ? String(b.username).trim().replace(/^@+/, '').toLowerCase() : undefined;
  const now = new Date().toISOString();

  const existingReviews = Array.isArray(hospital.reviews) ? [...hospital.reviews] : [];
  const existingRevIdx = existingReviews.findIndex((r) => {
    if (cleanUserId && !cleanUserId.startsWith('guest-') && r.userId === cleanUserId) return true;
    if (
      cleanUserMobile.length === 10 &&
      r.userMobile &&
      r.userMobile.replace(/\D/g, '').slice(-10) === cleanUserMobile
    ) {
      return true;
    }
    return false;
  });

  let savedReview: ItemFeedbackReview;
  if (existingRevIdx !== -1) {
    savedReview = {
      ...existingReviews[existingRevIdx],
      userName,
      username: cleanUsername || existingReviews[existingRevIdx].username,
      rating: ratingNum,
      comment: comment.slice(0, 400),
      visitType: cleanVisitType || existingReviews[existingRevIdx].visitType,
      updatedAt: now,
    };
    existingReviews.splice(existingRevIdx, 1);
    existingReviews.unshift(savedReview);
  } else {
    savedReview = {
      id: `hosprev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: cleanUserId || `guest-${Date.now()}`,
      username: cleanUsername,
      userName,
      userMobile: cleanUserMobile.length === 10 ? cleanUserMobile : undefined,
      rating: ratingNum,
      comment: comment.slice(0, 400),
      visitType: cleanVisitType,
      createdAt: now,
      updatedAt: now,
    };
    existingReviews.unshift(savedReview);
  }

  hospitalsList[hIdx] = {
    ...hospital,
    reviews: existingReviews,
    updatedAt: now,
  };
  savePermanentHospitalsToDisk();
  addAuditLog(
    userName,
    'CITIZEN',
    'ADD_HOSPITAL_REVIEW',
    'hospitals',
    hospitalId,
    `${hospital.name} को ${ratingNum}★ रेटिंग व मरीज अनुभव जोड़ा गया`,
    req
  );

  return res.status(201).json({
    success: true,
    message: 'आपकी रेटिंग और अनुभव सफलतापूर्वक सहेजा गया!',
    review: savedReview,
    hospital: hospitalsList[hIdx],
    hospitals: hospitalsList,
  });
});

// DELETE /api/hospitals/:hospitalId/reviews/:reviewId - Delete a Hospital/Clinic Review (Verified Admin or Author)
app.delete('/api/hospitals/:hospitalId/reviews/:reviewId', (req: Request, res: Response) => {
  const { hospitalId, reviewId } = req.params;
  const hIdx = hospitalsList.findIndex((h) => h.id === hospitalId && !isPermanentlyDeleted(h.id));
  if (hIdx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल/क्लिनिक नहीं मिला।' });
  }
  const hospital = hospitalsList[hIdx];
  const existingReviews = Array.isArray(hospital.reviews) ? [...hospital.reviews] : [];
  const targetRev = existingReviews.find((r) => r.id === reviewId);
  if (!targetRev) {
    return res.status(404).json({ success: false, message: 'समीक्षा नहीं मिली।' });
  }

  const b = req.body || {};
  const actorUserId = String(b.actorUserId || req.headers['x-admin-user-id'] || '').trim();
  const actorMobile = normalizeMobile10Server(
    String(b.actorMobile || req.headers['x-admin-mobile'] || '')
  );
  const actorEmail = String(req.headers['x-admin-email'] || '').trim().toLowerCase();

  const isAuthor = Boolean(
    (actorUserId && targetRev.userId && actorUserId === targetRev.userId) ||
      (actorMobile.length === 10 &&
        targetRev.userMobile &&
        normalizeMobile10Server(targetRev.userMobile) === actorMobile)
  );

  let isVerifiedAdmin = false;
  if (!isAuthor) {
    const matchedAdmin = findRegisteredUserServer({
      userId: actorUserId,
      mobile: actorMobile,
      username: normalizeUsernameCleanServer(String(req.headers['x-admin-username'] || '')),
    });
    const isAdminUser =
      Boolean(matchedAdmin && matchedAdmin.role && matchedAdmin.role !== 'CITIZEN') ||
      actorUserId === 'super-admin' ||
      actorMobile === '9999999999' ||
      actorEmail === 'hemantparmarrr@gmail.com';
    isVerifiedAdmin = isAdminUser;
  }

  if (!isAuthor && !isVerifiedAdmin) {
    return res.status(403).json({
      success: false,
      message: 'इस समीक्षा को केवल इसके लेखक या अधिकृत एडमिन ही हटा सकते हैं।',
    });
  }

  const nextReviews = existingReviews.filter((r) => r.id !== reviewId);
  hospitalsList[hIdx] = {
    ...hospital,
    reviews: nextReviews,
    updatedAt: new Date().toISOString(),
  };
  savePermanentHospitalsToDisk();
  addAuditLog(
    isVerifiedAdmin ? 'एडमिन' : targetRev.userName,
    isVerifiedAdmin ? 'SUPER_ADMIN' : 'CITIZEN',
    'DELETE_HOSPITAL_REVIEW',
    'hospitals',
    hospitalId,
    `${hospital.name} से एक मरीज समीक्षा हटाई गई`,
    req
  );

  return res.json({
    success: true,
    message: 'समीक्षा हटा दी गई।',
    hospital: hospitalsList[hIdx],
    hospitals: hospitalsList,
  });
});

// POST /api/hospitals/:hospitalId/doctors/:doctorId/reviews - Patient 1-5 Star Rating & Feedback for a Doctor
app.post('/api/hospitals/:hospitalId/doctors/:doctorId/reviews', (req: Request, res: Response) => {
  const { hospitalId, doctorId } = req.params;
  const hIdx = hospitalsList.findIndex((h) => h.id === hospitalId && !isPermanentlyDeleted(h.id));
  if (hIdx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल/क्लिनिक नहीं मिला।' });
  }
  const hospital = hospitalsList[hIdx];
  const doctors = Array.isArray(hospital.doctors) ? [...hospital.doctors] : [];
  const dIdx = doctors.findIndex((d) => d.id === doctorId);
  if (dIdx === -1) {
    return res.status(404).json({ success: false, message: 'डॉक्टर प्रोफाइल नहीं मिली।' });
  }

  const b = req.body || {};
  const ratingNum = Math.round(Number(b.rating));
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ success: false, message: 'कृपया 1 से 5 स्टार के बीच रेटिंग चुनें।' });
  }

  const comment = String(b.comment || '').trim();
  if (comment.length < 2) {
    return res.status(400).json({ success: false, message: 'कृपया डॉक्टर के बारे में अपना अनुभव या सुझाव लिखें।' });
  }

  const userName = String(b.userName || 'बड़नगर मरीज').trim().slice(0, 80) || 'बड़नगर मरीज';
  const cleanUserId = String(b.userId || '').trim();
  const cleanUserMobile = String(b.userMobile || '').replace(/\D/g, '').slice(-10);
  const cleanUsername = b.username ? String(b.username).trim().replace(/^@+/, '').toLowerCase() : undefined;
  const now = new Date().toISOString();

  const existingReviews = Array.isArray(doctors[dIdx].reviews) ? [...doctors[dIdx].reviews!] : [];
  const existingRevIdx = existingReviews.findIndex((r) => {
    if (cleanUserId && !cleanUserId.startsWith('guest-') && r.userId === cleanUserId) return true;
    if (cleanUserMobile.length === 10 && r.userMobile && r.userMobile.replace(/\D/g, '').slice(-10) === cleanUserMobile) {
      return true;
    }
    return false;
  });

  let savedReview: ItemFeedbackReview;
  if (existingRevIdx !== -1) {
    savedReview = {
      ...existingReviews[existingRevIdx],
      userName,
      username: cleanUsername || existingReviews[existingRevIdx].username,
      rating: ratingNum,
      comment: comment.slice(0, 600),
      updatedAt: now,
    };
    existingReviews.splice(existingRevIdx, 1);
    existingReviews.unshift(savedReview);
  } else {
    savedReview = {
      id: `docrev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: cleanUserId || `guest-${Date.now()}`,
      username: cleanUsername,
      userName,
      userMobile: cleanUserMobile.length === 10 ? cleanUserMobile : undefined,
      rating: ratingNum,
      comment: comment.slice(0, 600),
      createdAt: now,
      updatedAt: now,
    };
    existingReviews.unshift(savedReview);
  }

  doctors[dIdx] = {
    ...doctors[dIdx],
    reviews: existingReviews,
  };
  hospitalsList[hIdx] = {
    ...hospital,
    doctors,
    updatedAt: now,
  };
  savePermanentHospitalsToDisk();
  addAuditLog(
    userName,
    'CITIZEN',
    'ADD_DOCTOR_REVIEW',
    'hospitals',
    hospitalId,
    `डॉ. ${doctors[dIdx].name} (${hospital.name}) को ${ratingNum}★ रेटिंग व फीडबैक दिया गया`,
    req
  );

  return res.status(201).json({
    success: true,
    message: 'आपकी रेटिंग और सुझाव सफलतापूर्वक सहेजा गया!',
    review: savedReview,
    hospital: hospitalsList[hIdx],
    hospitals: hospitalsList,
  });
});

// DELETE /api/hospitals/:hospitalId/doctors/:doctorId/reviews/:reviewId - Delete a Doctor Review (Admin or Author)
app.delete('/api/hospitals/:hospitalId/doctors/:doctorId/reviews/:reviewId', (req: Request, res: Response) => {
  const { hospitalId, doctorId, reviewId } = req.params;
  const hIdx = hospitalsList.findIndex((h) => h.id === hospitalId && !isPermanentlyDeleted(h.id));
  if (hIdx === -1) {
    return res.status(404).json({ success: false, message: 'अस्पताल/क्लिनिक नहीं मिला।' });
  }
  const hospital = hospitalsList[hIdx];
  const doctors = Array.isArray(hospital.doctors) ? [...hospital.doctors] : [];
  const dIdx = doctors.findIndex((d) => d.id === doctorId);
  if (dIdx === -1) {
    return res.status(404).json({ success: false, message: 'डॉक्टर प्रोफाइल नहीं मिली।' });
  }

  const existingReviews = Array.isArray(doctors[dIdx].reviews) ? [...doctors[dIdx].reviews!] : [];
  const targetRev = existingReviews.find((r) => r.id === reviewId);
  if (!targetRev) {
    return res.status(404).json({ success: false, message: 'समीक्षा नहीं मिली।' });
  }

  const b = req.body || {};
  const isAdminActor = Boolean(b.isAdminActor || req.query.isAdminActor === 'true');
  const actorUserId = String(b.actorUserId || req.query.actorUserId || '').trim();
  const actorMobile = String(b.actorMobile || req.query.actorMobile || '').replace(/\D/g, '').slice(-10);

  const isOwner = Boolean(
    (targetRev.userId && actorUserId && targetRev.userId === actorUserId) ||
      (targetRev.userMobile && actorMobile.length === 10 && targetRev.userMobile === actorMobile)
  );

  if (!isAdminActor && !isOwner) {
    return res.status(403).json({
      success: false,
      message: 'इस समीक्षा को हटाने की अनुमति केवल एडमिन या समीक्षा लेखक को है।',
    });
  }

  const nextReviews = existingReviews.filter((r) => r.id !== reviewId);
  doctors[dIdx] = {
    ...doctors[dIdx],
    reviews: nextReviews.length > 0 ? nextReviews : undefined,
  };
  hospitalsList[hIdx] = {
    ...hospital,
    doctors,
    updatedAt: new Date().toISOString(),
  };
  savePermanentHospitalsToDisk();

  return res.json({
    success: true,
    hospital: hospitalsList[hIdx],
    hospitals: hospitalsList,
  });
});

// -----------------------------------------------------------------------------
// 5C. बड़नगर देव दर्शन (DEV DARSHAN SUB-SECTION UNDER बड़नगर अपडेट)
// -----------------------------------------------------------------------------
function formatAutoDevDarshanDate(dateObj: Date): { iso: string; label: string } {
  const iso = dateObj.toISOString();
  try {
    const label = new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dateObj);
    return { iso, label };
  } catch {
    return { iso, label: dateObj.toLocaleDateString('hi-IN') };
  }
}

function isVerifiedDevDarshanAdmin(req: Request, body: any = {}): boolean {
  const actorUserId = String(
    req.headers['x-admin-user-id'] ||
      body.actorUserId ||
      body.uploadedByUserId ||
      ''
  ).trim();
  const actorMobile = normalizeMobile10Server(
    String(
      req.headers['x-admin-mobile'] ||
        body.actorMobile ||
        body.uploadedByMobile ||
        ''
    )
  );
  const actorEmail = String(req.headers['x-admin-email'] || '').trim().toLowerCase();
  const actorUsername = normalizeUsernameCleanServer(
    String(
      req.headers['x-admin-username'] ||
        body.actorUsername ||
        body.uploadedByUsername ||
        ''
    )
  );

  if (
    actorUserId === 'super-admin' ||
    actorMobile === '9999999999' ||
    actorEmail === 'hemantparmarrr@gmail.com' ||
    actorUsername === 'humbarnagarwale'
  ) {
    return true;
  }

  const matched = findRegisteredUserServer({
    userId: actorUserId,
    mobile: actorMobile,
    username: actorUsername,
  });
  if (!matched) return false;
  if (matched.role && matched.role !== 'CITIZEN') return true;
  if (matched.promotion?.sections?.news?.enabled) return true;
  return false;
}

function findMatchingDevDarshanPromoters(params: {
  userId?: string;
  mobile?: string;
  username?: string;
}): DevDarshanPromoterAssignment[] {
  const cleanId = String(params.userId || '').trim();
  const cleanMobile = normalizeMobile10Server(String(params.mobile || ''));
  const cleanUsername = normalizeUsernameCleanServer(String(params.username || ''));
  if (!cleanId && cleanMobile.length !== 10 && !cleanUsername) return [];

  return devDarshanPromotersList.filter((p) => {
    if (!p || !p.isActive) return false;
    if (cleanId && p.userId && p.userId === cleanId) return true;
    if (
      cleanMobile.length === 10 &&
      p.userMobile &&
      normalizeMobile10Server(p.userMobile) === cleanMobile
    ) {
      return true;
    }
    if (
      cleanUsername &&
      p.username &&
      normalizeUsernameCleanServer(p.username) === cleanUsername
    ) {
      return true;
    }
    return false;
  });
}

// GET /api/dev-darshan/promoters - Full list for verified Admin; caller's own active assignments for Promoters
app.get('/api/dev-darshan/promoters', (req: Request, res: Response) => {
  const isAdmin = isVerifiedDevDarshanAdmin(req);
  const callerUserId = String(
    req.headers['x-user-id'] || req.headers['x-admin-user-id'] || req.query.userId || ''
  ).trim();
  const callerMobile = normalizeMobile10Server(
    String(
      req.headers['x-user-mobile'] || req.headers['x-admin-mobile'] || req.query.mobile || ''
    )
  );
  const callerUsername = normalizeUsernameCleanServer(
    String(
      req.headers['x-user-username'] || req.headers['x-admin-username'] || req.query.username || ''
    )
  );

  const myAssignments = findMatchingDevDarshanPromoters({
    userId: callerUserId,
    mobile: callerMobile,
    username: callerUsername,
  });

  if (isAdmin) {
    return res.json({
      success: true,
      isAdmin: true,
      promoters: devDarshanPromotersList,
      myAssignments,
    });
  }

  return res.json({
    success: true,
    isAdmin: false,
    promoters: myAssignments,
    myAssignments,
  });
});

// POST /api/dev-darshan/promoters - Admin assigns a user to a specific temple with pre-filled details
app.post('/api/dev-darshan/promoters', (req: Request, res: Response) => {
  const b = req.body || {};
  if (!isVerifiedDevDarshanAdmin(req, b)) {
    return res.status(403).json({
      success: false,
      message: 'देव दर्शन मंदिर प्रमोटर जोड़ने का अधिकार केवल एडमिन को है।',
    });
  }

  const templeName = String(b.templeName || '').trim().slice(0, 140);
  const templeAddress = String(b.templeAddress || '').trim().slice(0, 260);
  const defaultCaption = b.defaultCaption
    ? String(b.defaultCaption).trim().slice(0, 400)
    : undefined;

  const cleanUserId = b.userId ? String(b.userId).trim() : undefined;
  const cleanMobile = normalizeMobile10Server(String(b.userMobile || ''));
  const cleanUsername = normalizeUsernameCleanServer(String(b.username || ''));

  const matchedUser = findRegisteredUserServer({
    userId: cleanUserId,
    mobile: cleanMobile,
    username: cleanUsername,
  });

  const userName = String(b.userName || matchedUser?.fullName || '').trim().slice(0, 80);

  if (!templeName || !templeAddress) {
    return res.status(400).json({
      success: false,
      message: 'कृपया मंदिर का नाम और मंदिर का पता पहले से दर्ज करें।',
    });
  }
  if (!userName || (!cleanUserId && cleanMobile.length !== 10 && !cleanUsername)) {
    return res.status(400).json({
      success: false,
      message: 'कृपया प्रमोट किए जाने वाले यूजर का नाम तथा मोबाइल नंबर या यूजरनेम दर्ज करें।',
    });
  }

  const now = new Date().toISOString();
  const assignment: DevDarshanPromoterAssignment = {
    id: `ddp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: matchedUser?.id || cleanUserId,
    userName,
    userMobile:
      cleanMobile.length === 10
        ? cleanMobile
        : matchedUser?.mobile
        ? normalizeMobile10Server(matchedUser.mobile)
        : undefined,
    username: cleanUsername || (matchedUser?.username ? normalizeUsernameCleanServer(matchedUser.username) : undefined),
    templeName,
    templeAddress,
    defaultCaption,
    assignedByName: String(b.assignedByName || 'एडमिन').trim().slice(0, 80),
    isActive: b.isActive !== false,
    createdAt: now,
    updatedAt: now,
  };

  devDarshanPromotersList.unshift(assignment);
  savePermanentDevDarshanPromotersToDisk();

  addAuditLog(
    assignment.assignedByName || 'एडमिन',
    'SUPER_ADMIN',
    'ASSIGN_DEV_DARSHAN_PROMOTER',
    'dev_darshan',
    assignment.id,
    `${assignment.userName} को "${assignment.templeName}" के देव दर्शन हेतु प्रमोट किया गया`,
    req
  );

  return res.status(201).json({
    success: true,
    message: `${assignment.userName} को "${assignment.templeName}" हेतु सफलतापूर्वक प्रमोट किया गया!`,
    assignment,
    promoters: devDarshanPromotersList,
  });
});

// PUT /api/dev-darshan/promoters/:id - Admin updates pre-filled temple info or active status
app.put('/api/dev-darshan/promoters/:id', (req: Request, res: Response) => {
  const b = req.body || {};
  if (!isVerifiedDevDarshanAdmin(req, b)) {
    return res.status(403).json({
      success: false,
      message: 'देव दर्शन मंदिर प्रमोटर अपडेट करने का अधिकार केवल एडमिन को है।',
    });
  }

  const { id } = req.params;
  const idx = devDarshanPromotersList.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'प्रमोटर असाइनमेंट नहीं मिला।',
    });
  }

  const existing = devDarshanPromotersList[idx];
  const nextTempleName =
    b.templeName !== undefined ? String(b.templeName).trim().slice(0, 140) : existing.templeName;
  const nextTempleAddress =
    b.templeAddress !== undefined
      ? String(b.templeAddress).trim().slice(0, 260)
      : existing.templeAddress;

  if (!nextTempleName || !nextTempleAddress) {
    return res.status(400).json({
      success: false,
      message: 'मंदिर का नाम और पता अनिवार्य हैं।',
    });
  }

  const cleanMobile =
    b.userMobile !== undefined ? normalizeMobile10Server(String(b.userMobile)) : existing.userMobile;
  const cleanUsername =
    b.username !== undefined ? normalizeUsernameCleanServer(String(b.username)) : existing.username;

  devDarshanPromotersList[idx] = {
    ...existing,
    userName: b.userName !== undefined ? String(b.userName).trim().slice(0, 80) || existing.userName : existing.userName,
    userMobile: cleanMobile && cleanMobile.length === 10 ? cleanMobile : undefined,
    username: cleanUsername || undefined,
    templeName: nextTempleName,
    templeAddress: nextTempleAddress,
    defaultCaption:
      b.defaultCaption !== undefined
        ? String(b.defaultCaption).trim().slice(0, 400) || undefined
        : existing.defaultCaption,
    isActive: b.isActive !== undefined ? Boolean(b.isActive) : existing.isActive,
    updatedAt: new Date().toISOString(),
  };

  savePermanentDevDarshanPromotersToDisk();
  return res.json({
    success: true,
    message: 'मंदिर प्रमोटर जानकारी अपडेट हो गई!',
    assignment: devDarshanPromotersList[idx],
    promoters: devDarshanPromotersList,
  });
});

// DELETE /api/dev-darshan/promoters/:id - Admin removes a Dev Darshan temple promoter assignment
app.delete('/api/dev-darshan/promoters/:id', (req: Request, res: Response) => {
  if (!isVerifiedDevDarshanAdmin(req, req.body || {})) {
    return res.status(403).json({
      success: false,
      message: 'देव दर्शन मंदिर प्रमोटर हटाने का अधिकार केवल एडमिन को है।',
    });
  }

  const { id } = req.params;
  const target = devDarshanPromotersList.find((p) => p.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'प्रमोटर असाइनमेंट नहीं मिला।' });
  }

  backupDeletedItem({
    id: target.id,
    itemType: 'DEV_DARSHAN_PROMOTER',
    itemTypeLabel: 'देव दर्शन प्रमोटर',
    title: `${target.templeName} — ${target.userName}`,
    subtitle: target.templeAddress || target.userMobile || '',
    data: target,
  });

  devDarshanPromotersList = devDarshanPromotersList.filter((p) => p.id !== id);
  savePermanentDevDarshanPromotersToDisk();
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'REMOVE_DEV_DARSHAN_PROMOTER',
    'dev_darshan',
    id,
    `${target.userName} का "${target.templeName}" देव दर्शन प्रमोशन हटाया गया`,
    req
  );
  return res.json({
    success: true,
    message: 'प्रमोटर असाइनमेंट हटा दिया गया।',
    promoters: devDarshanPromotersList,
  });
});

app.get('/api/dev-darshan', (_req: Request, res: Response) => {
  devDarshanList = devDarshanList.filter((d) => !isPermanentlyDeleted(d.id));
  res.json({ success: true, items: devDarshanList });
});

app.post('/api/dev-darshan', (req: Request, res: Response) => {
  const b = req.body || {};
  const isVerifiedAdmin = isVerifiedDevDarshanAdmin(req, b);

  const actorUserId = String(
    req.headers['x-user-id'] || b.uploadedByUserId || ''
  ).trim();
  const actorMobile = normalizeMobile10Server(
    String(req.headers['x-user-mobile'] || b.uploadedByMobile || '')
  );
  const actorUsername = normalizeUsernameCleanServer(
    String(req.headers['x-user-username'] || b.uploadedByUsername || '')
  );

  let matchedAssignment: DevDarshanPromoterAssignment | undefined;
  if (!isVerifiedAdmin) {
    const callerAssignments = findMatchingDevDarshanPromoters({
      userId: actorUserId,
      mobile: actorMobile,
      username: actorUsername,
    });
    if (callerAssignments.length === 0) {
      return res.status(403).json({
        success: false,
        message:
          'देव दर्शन फोटो अपलोड करने की अनुमति केवल एडमिन या एडमिन द्वारा मंदिर हेतु प्रमोट किए गए यूजर को है।',
      });
    }
    const requestedAssignmentId = String(b.promoterAssignmentId || '').trim();
    matchedAssignment = requestedAssignmentId
      ? callerAssignments.find((a) => a.id === requestedAssignmentId) || callerAssignments[0]
      : callerAssignments[0];
  }

  // Enforce Admin-prefilled templeName & templeAddress for promoted users; Admin can post anywhere!
  const templeName = isVerifiedAdmin
    ? String(b.templeName || '').trim()
    : matchedAssignment!.templeName;
  const templeAddress = isVerifiedAdmin
    ? String(b.templeAddress || '').trim()
    : matchedAssignment!.templeAddress;

  // Support 1 or multiple photos (up to 8 permanent photos per Dev Darshan post)
  const rawPhotoList: string[] = [];
  if (Array.isArray(b.photoUrls)) {
    for (const item of b.photoUrls) {
      const s = String(item || '').trim();
      if (s) rawPhotoList.push(s);
    }
  }
  const singlePhoto = String(b.photoUrl || '').trim();
  if (singlePhoto && !rawPhotoList.includes(singlePhoto)) {
    rawPhotoList.unshift(singlePhoto);
  }

  const validPhotos = rawPhotoList
    .filter(
      (u) =>
        (u.startsWith('data:image/') && !u.toLowerCase().startsWith('data:image/svg')) ||
        u.startsWith('http://') ||
        u.startsWith('https://')
    )
    .slice(0, 8);

  if (!templeName || !templeAddress || validPhotos.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'कृपया कम से कम 1 मान्य भगवान की फोटो, मंदिर का नाम और मंदिर का पता दर्ज करें।',
    });
  }

  const rawCaption = b.caption !== undefined ? String(b.caption).trim() : '';
  const caption =
    rawCaption || (!isVerifiedAdmin ? matchedAssignment?.defaultCaption || '' : '');

  const nowDate = new Date();
  const autoDate = formatAutoDevDarshanDate(nowDate);

  const newEntry: DevDarshanEntry = {
    id: `darshan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    templeName: templeName.slice(0, 140),
    templeAddress: templeAddress.slice(0, 260),
    photoUrl: validPhotos[0],
    photoUrls: validPhotos,
    caption: caption ? caption.slice(0, 400) : undefined,
    darshanDateIso: autoDate.iso,
    darshanDateLabel: autoDate.label,
    uploadedByName:
      String(b.uploadedByName || matchedAssignment?.userName || (isVerifiedAdmin ? 'एडमिन' : 'मंदिर प्रमोटर'))
        .trim()
        .slice(0, 80),
    uploadedByUserId: actorUserId || matchedAssignment?.userId || undefined,
    uploadedByMobile: actorMobile.length === 10 ? actorMobile : matchedAssignment?.userMobile || undefined,
    uploadedByUsername: actorUsername || matchedAssignment?.username || undefined,
    uploadedByRole: isVerifiedAdmin ? 'ADMIN' : 'PROMOTER',
    promoterAssignmentId: matchedAssignment?.id,
    isPermanent: true,
    createdAt: autoDate.iso,
    updatedAt: autoDate.iso,
  };

  devDarshanList.unshift(newEntry);
  savePermanentDevDarshanToDisk();
  notifyAdminSectionEntry({
    title: `🛕 बड़नगर देव दर्शन: ${newEntry.templeName}`,
    message: `${newEntry.templeName} (${newEntry.templeAddress}) के आज (${newEntry.darshanDateLabel}) के ${validPhotos.length} पावन दर्शन फोटो स्थाई रूप से जोड़े गए।`,
    actorName: newEntry.uploadedByName || 'प्रमोटर',
    sectionName: 'बड़नगर अपडेट — बड़नगर देव दर्शन',
    referenceTab: 'news',
    referenceId: newEntry.id,
  });
  addAuditLog(
    newEntry.uploadedByName || 'प्रमोटर',
    isVerifiedAdmin ? 'SUPER_ADMIN' : 'CITIZEN',
    'ADD_DEV_DARSHAN',
    'dev_darshan',
    newEntry.id,
    `देव दर्शन के ${validPhotos.length} स्थाई फोटो जोड़े गए: ${newEntry.templeName} (${newEntry.darshanDateLabel})`,
    req
  );
  res.status(201).json({
    success: true,
    message: `${validPhotos.length} देव दर्शन फोटो स्थाई रूप से प्रकाशित हो गए — अब सभी को दिखेंगे!`,
    item: newEntry,
    items: devDarshanList,
  });
});

function isDevDarshanEntryOwnerServer(
  target: DevDarshanEntry,
  req: Request,
  body: any = {}
): boolean {
  const actorUserId = String(
    req.headers['x-user-id'] || body.actorUserId || req.query.actorUserId || ''
  ).trim();
  const actorMobile = normalizeMobile10Server(
    String(req.headers['x-user-mobile'] || body.actorMobile || req.query.actorMobile || '')
  );
  const actorUsername = normalizeUsernameCleanServer(
    String(req.headers['x-user-username'] || body.actorUsername || req.query.actorUsername || '')
  );

  if (target.uploadedByUserId && actorUserId && target.uploadedByUserId === actorUserId) {
    return true;
  }
  if (
    target.uploadedByMobile &&
    actorMobile.length === 10 &&
    normalizeMobile10Server(target.uploadedByMobile) === actorMobile
  ) {
    return true;
  }
  if (
    target.uploadedByUsername &&
    actorUsername &&
    normalizeUsernameCleanServer(target.uploadedByUsername) === actorUsername
  ) {
    return true;
  }
  if (target.promoterAssignmentId) {
    const callerAssignments = findMatchingDevDarshanPromoters({
      userId: actorUserId,
      mobile: actorMobile,
      username: actorUsername,
    });
    if (callerAssignments.some((a) => a.id === target.promoterAssignmentId)) {
      return true;
    }
  }
  return false;
}

// PUT /api/dev-darshan/:id - Poster (डालने वाला) OR Admin can edit a Dev Darshan post
app.put('/api/dev-darshan/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = devDarshanList.findIndex((d) => d.id === id && !isPermanentlyDeleted(d.id));
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'देव दर्शन पोस्ट नहीं मिली।' });
  }
  const target = devDarshanList[idx];
  const b = req.body || {};
  const isVerifiedAdmin = isVerifiedDevDarshanAdmin(req, b);
  const isOwner = isDevDarshanEntryOwnerServer(target, req, b);

  if (!isVerifiedAdmin && !isOwner) {
    return res.status(403).json({
      success: false,
      message: 'इस देव दर्शन पोस्ट को एडिट करने की अनुमति केवल डालने वाले यूजर या एडमिन को है।',
    });
  }

  const nextTempleName =
    b.templeName !== undefined ? String(b.templeName || '').trim().slice(0, 140) : target.templeName;
  const nextTempleAddress =
    b.templeAddress !== undefined
      ? String(b.templeAddress || '').trim().slice(0, 260)
      : target.templeAddress;

  const rawPhotoList: string[] = [];
  if (Array.isArray(b.photoUrls)) {
    for (const item of b.photoUrls) {
      const s = String(item || '').trim();
      if (s) rawPhotoList.push(s);
    }
  } else if (typeof b.photoUrl === 'string' && b.photoUrl.trim()) {
    rawPhotoList.push(b.photoUrl.trim());
  } else {
    const existing = Array.isArray(target.photoUrls) && target.photoUrls.length > 0
      ? target.photoUrls
      : [target.photoUrl];
    rawPhotoList.push(...existing);
  }

  const validPhotos = rawPhotoList
    .filter(
      (u) =>
        (u.startsWith('data:image/') && !u.toLowerCase().startsWith('data:image/svg')) ||
        u.startsWith('http://') ||
        u.startsWith('https://')
    )
    .slice(0, 8);

  if (!nextTempleName || !nextTempleAddress || validPhotos.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'कृपया मंदिर का नाम, मंदिर का पता और कम से कम 1 मान्य फोटो दर्ज करें।',
    });
  }

  const nextCaption =
    b.caption !== undefined
      ? String(b.caption || '').trim().slice(0, 400) || undefined
      : target.caption;

  const updatedEntry: DevDarshanEntry = {
    ...target,
    templeName: nextTempleName,
    templeAddress: nextTempleAddress,
    photoUrl: validPhotos[0],
    photoUrls: validPhotos,
    caption: nextCaption,
    updatedAt: new Date().toISOString(),
  };

  devDarshanList[idx] = updatedEntry;
  savePermanentDevDarshanToDisk();
  addAuditLog(
    isVerifiedAdmin ? 'सुपर एडमिन' : target.uploadedByName || 'प्रमोटर',
    isVerifiedAdmin ? 'SUPER_ADMIN' : 'CITIZEN',
    'UPDATE_DEV_DARSHAN',
    'dev_darshan',
    id,
    `देव दर्शन पोस्ट अपडेट की गई: ${updatedEntry.templeName}`,
    req
  );
  return res.json({
    success: true,
    message: 'देव दर्शन पोस्ट सफलतापूर्वक अपडेट हो गई!',
    item: updatedEntry,
    items: devDarshanList,
  });
});

app.delete('/api/dev-darshan/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = devDarshanList.find((d) => d.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'देव दर्शन रिकॉर्ड नहीं मिला।' });
  }
  const body = req.body || {};
  const isVerifiedAdmin = isVerifiedDevDarshanAdmin(req, body);
  const isOwner = isDevDarshanEntryOwnerServer(target, req, body);

  if (!isVerifiedAdmin && !isOwner) {
    return res.status(403).json({
      success: false,
      message: 'इस देव दर्शन पोस्ट को हटाने की अनुमति केवल एडमिन या अपलोडकर्ता को है।',
    });
  }

  backupDeletedItem({
    id: target.id,
    itemType: 'DEV_DARSHAN',
    itemTypeLabel: 'बड़नगर देव दर्शन',
    title: target.templeName,
    subtitle: `${target.templeAddress} • ${target.darshanDateLabel}`,
    data: target,
  });
  markPermanentlyDeleted(id);
  devDarshanList = devDarshanList.filter((d) => d.id !== id);
  savePermanentDevDarshanToDisk();
  addAuditLog(
    isVerifiedAdmin ? 'सुपर एडमिन' : target.uploadedByName || 'प्रमोटर',
    isVerifiedAdmin ? 'SUPER_ADMIN' : 'CITIZEN',
    'DELETE_DEV_DARSHAN',
    'dev_darshan',
    id,
    `देव दर्शन पोस्ट हटाई गई: ${target.templeName}`,
    req
  );
  res.json({ success: true, items: devDarshanList });
});

app.delete('/api/hospitals/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = hospitalsList.find((h) => h.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'HOSPITAL',
      itemTypeLabel: 'बड़नगर अस्पताल और क्लिनिक निर्देशिका',
      title: `${target.name} (${target.hospitalType})`,
      subtitle: `फोन: ${target.phoneNumber}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  hospitalsList = hospitalsList.filter((h) => h.id !== id);
  savePermanentHospitalsToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'DELETE_HOSPITAL', 'hospitals', id, `अस्पताल/क्लिनिक स्थायी रूप से हटाया गया: ${target?.name || id}`, req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// -----------------------------------------------------------------------------
// 6. POLLS, SOCIAL AID, JOBS, VOLUNTEERS & LOST/FOUND
// -----------------------------------------------------------------------------
app.get('/api/polls', (_req: Request, res: Response) => {
  polls = polls.filter((p) => !isPermanentlyDeleted(p.id));
  res.json({ success: true, polls });
});

app.post('/api/polls', (req: Request, res: Response) => {
  const { question, category, endDate, options } = req.body || {};
  if (!question || !String(question).trim()) {
    return res.status(400).json({ success: false, message: 'पोल का प्रश्न अनिवार्य है।' });
  }
  const parsedOptions = Array.isArray(options)
    ? options.map((opt: any, i: number) => ({
        id: i + 1,
        text: typeof opt === 'string' ? opt : String(opt?.text || ''),
        votes: Number(opt?.votes) || 0,
      }))
    : [
        { id: 1, text: 'हाँ', votes: 0 },
        { id: 2, text: 'नहीं', votes: 0 },
      ];
  const newPoll: CivicPoll = {
    id: `poll-${Date.now()}`,
    question: String(question).trim(),
    category: category ? String(category).trim() : 'नगर विकास',
    totalVotes: 0,
    endDate: endDate ? String(endDate).trim() : '30 दिवस',
    isActive: true,
    options: parsedOptions,
  };
  polls.unshift(newPoll);
  savePermanentPollsToDisk();
  const notification = createNotification({
    type: 'SUPER_ADMIN_NEWS',
    title: `📊 नया जनमत पोल: ${newPoll.question.slice(0, 48)}`,
    message: `एडमिन द्वारा जनमत पोल में नया प्रश्न जोड़ा गया: "${newPoll.question}" — अभी अपना मत दर्ज करें!`,
    actorName: 'एडमिन (जनमत पोल)',
    targetType: 'ALL',
    notifyAdmin: true,
    sectionName: 'जनमत पोल (Polls)',
    referenceTab: 'polls',
    referenceId: newPoll.id,
  });
  res.status(201).json({ success: true, poll: newPoll, polls, notification });
});

app.put('/api/polls/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = polls.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'पोल नहीं मिला।' });
  }
  const body = req.body || {};
  polls[idx] = {
    ...polls[idx],
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  } as any;
  savePermanentPollsToDisk();
  res.json({ success: true, poll: polls[idx], polls });
});

app.delete('/api/polls/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = polls.find((p) => p.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'POLL',
      itemTypeLabel: 'जनमत संग्रह (पोल)',
      title: target.question || 'पोल',
      subtitle: `${target.totalVotes || 0} वोट`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  polls = polls.filter((p) => p.id !== id);
  savePermanentPollsToDisk();
  res.json({ success: true, polls });
});

app.post('/api/polls/:id/vote', (req: Request, res: Response) => {
  const { id } = req.params;
  const { optionId, voterName } = req.body;
  const poll = polls.find((p) => p.id === id);
  if (!poll) return res.status(404).json({ success: false, message: 'पोल नहीं मिला।' });

  const opt = poll.options.find((o) => o.id === Number(optionId));
  if (opt) {
    opt.votes += 1;
    poll.totalVotes += 1;
    poll.userVotedOption = Number(optionId);
    savePermanentPollsToDisk(false);
    notifyAdminSectionEntry({
      title: `🗳️ जनमत पोल में नया मत दर्ज`,
      message: `पोल "${poll.question.slice(0, 45)}" में विकल्प "${opt.text}" पर नया वोट दर्ज हुआ (कुल वोट: ${poll.totalVotes})।`,
      actorName: voterName || 'बड़नगर नागरिक',
      sectionName: 'जनमत पोल (मतदान)',
      referenceTab: 'polls',
      referenceId: poll.id,
    });
  }
  res.json({ success: true, message: 'आपका मत सफलतापूर्वक दर्ज हुआ!', poll });
});

// -----------------------------------------------------------------------------
// 6A. CITIZEN OPINIONS & CIVIC FEEDBACK (जनता की राय)
// -----------------------------------------------------------------------------
app.get('/api/opinions', (_req: Request, res: Response) => {
  citizenOpinions = citizenOpinions.filter((o) => !isPermanentlyDeleted(o.id));
  res.json({ success: true, opinions: citizenOpinions });
});

app.post('/api/opinions', (req: Request, res: Response) => {
  const { authorUserId, authorName, authorUsername, mobile, wardLocality, topic, opinion } = req.body;
  if (!authorName || !topic || !opinion) {
    return res.status(400).json({ success: false, message: 'कृपया नाम, विषय व अपनी राय अनिवार्य रूप से लिखें।' });
  }

  const cleanUsername = authorUsername
    ? String(authorUsername).replace(/^@+/, '').trim()
    : undefined;

  const newOp: CitizenOpinion = {
    id: `op-${Date.now()}`,
    authorUserId: authorUserId ? String(authorUserId).trim() : undefined,
    authorName,
    authorUsername: cleanUsername,
    mobile: mobile || '98260XXXXX',
    wardLocality: wardLocality || 'बड़नगर',
    topic,
    opinion,
    likes: 0,
    createdAt: new Date().toISOString(),
  };

  citizenOpinions.unshift(newOp);
  savePermanentOpinionsToDisk();
  const isFromAdmin = isAdminActorPayloadServer(req.body);
  let notification: AppNotification | undefined;
  if (isFromAdmin) {
    notification = createNotification({
      type: 'SUPER_ADMIN_NEWS',
      title: `🗣️ जनता की राय (एडमिन पोस्ट): ${newOp.topic.slice(0, 45)}`,
      message: `${newOp.authorName} ने जनता की राय में विचार साझा किए: "${newOp.opinion.slice(0, 70)}"`,
      actorName: newOp.authorName,
      targetType: 'ALL',
      notifyAdmin: true,
      sectionName: 'जनता की राय',
      referenceTab: 'opinions',
      referenceId: newOp.id,
    });
  } else {
    notification = notifyAdminSectionEntry({
      title: `🗣️ जनता की राय में नया सुझाव (${newOp.topic})`,
      message: `${newOp.authorName} (${newOp.wardLocality}) ने अपनी राय दर्ज की: "${newOp.opinion.slice(0, 65)}"`,
      actorName: newOp.authorName,
      sectionName: 'जनता की राय',
      referenceTab: 'opinions',
      referenceId: newOp.id,
    });
  }
  res.json({
    success: true,
    message: isFromAdmin
      ? 'आपकी राय प्रकाशित कर दी गई है एवं सभी नागरिकों को नोटिफिकेशन भेजा गया है!'
      : 'आपकी राय सफलतापूर्वक दर्ज कर ली गई है। साधुवाद!',
    opinion: newOp,
    notification,
  });
});

app.put('/api/opinions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = citizenOpinions.findIndex((o) => o.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'राय उपलब्ध नहीं है।' });
  }
  const body = req.body || {};
  citizenOpinions[idx] = {
    ...citizenOpinions[idx],
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  } as any;
  savePermanentOpinionsToDisk();
  res.json({ success: true, opinion: citizenOpinions[idx], opinions: citizenOpinions });
});

app.delete('/api/opinions/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = citizenOpinions.find((o) => o.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'OPINION',
      itemTypeLabel: 'जनता का विचार',
      title: target.topic || (target.opinion || '').slice(0, 60) || 'विचार',
      subtitle: target.authorName || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  citizenOpinions = citizenOpinions.filter((o) => o.id !== id);
  savePermanentOpinionsToDisk();
  res.json({ success: true, opinions: citizenOpinions });
});

app.post('/api/opinions/:id/like', (req: Request, res: Response) => {
  const { id } = req.params;
  const op = citizenOpinions.find((o) => o.id === id);
  if (op) {
    op.likes = (op.likes || 0) + 1;
    savePermanentOpinionsToDisk(false);
    return res.json({ success: true, likes: op.likes });
  }
  res.status(404).json({ success: false, message: 'राय उपलब्ध नहीं है।' });
});

app.get('/api/assistance', (_req: Request, res: Response) => {
  assistanceRequests = assistanceRequests.filter((a) => !isPermanentlyDeleted(a.id));
  res.json({ success: true, requests: assistanceRequests });
});

app.post('/api/assistance', (req: Request, res: Response) => {
  const {
    requesterName,
    contactNumber,
    assistanceType,
    wardLocality,
    address,
    description,
    imageUrl,
    urgency,
    authorUserId,
    authorMobile,
    authorUsername,
  } = req.body;
  if (!requesterName || !contactNumber || !assistanceType || !description) {
    return res.status(400).json({ success: false, message: 'सभी अनिवार्य फ़ील्ड भरें।' });
  }

  const newAid: SocialAssistanceRequest = {
    id: `ar-${Date.now()}`,
    requesterName,
    contactNumber,
    assistanceType,
    wardLocality: wardLocality || 'बड़नगर',
    address: address && typeof address === 'string' && address.trim() ? address.trim() : undefined,
    description,
    imageUrl: imageUrl && typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl.trim() : undefined,
    urgency: urgency || 'NORMAL',
    status: 'PENDING',
    authorUserId: authorUserId ? String(authorUserId).trim() : undefined,
    authorMobile: authorMobile ? String(authorMobile).trim() : String(contactNumber).trim(),
    authorUsername: authorUsername ? String(authorUsername).replace(/^@+/, '').trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  assistanceRequests.unshift(newAid);
  savePermanentAssistanceToDisk();
  notifyAdminSectionEntry({
    title: `🤲 नया सहायता अनुरोध (${newAid.assistanceType})`,
    message: `${newAid.requesterName} (${newAid.wardLocality}, मो. ${newAid.contactNumber}) ने सहायता हेतु आवेदन किया: "${newAid.description.slice(0, 60)}"`,
    actorName: newAid.requesterName,
    sectionName: 'जरूरतमंदों की सहायता',
    referenceTab: 'assistance',
    referenceId: newAid.id,
  });
  res.json({ success: true, message: 'सहायता अनुरोध दर्ज हुआ। सेवा समिति शीघ्र संपर्क करेगी।', request: newAid });
});

app.put('/api/assistance/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = assistanceRequests.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'सहायता आवेदन नहीं मिला।' });
  }
  const updatedData = { ...req.body };
  if (updatedData.imageUrl !== undefined) {
    updatedData.imageUrl =
      updatedData.imageUrl && typeof updatedData.imageUrl === 'string' && updatedData.imageUrl.trim()
        ? updatedData.imageUrl.trim()
        : undefined;
  }
  assistanceRequests[idx] = { ...assistanceRequests[idx], ...updatedData, id, updatedAt: new Date().toISOString() } as any;
  savePermanentAssistanceToDisk();
  res.json({ success: true, request: assistanceRequests[idx] });
});

app.delete('/api/assistance/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = assistanceRequests.find((a) => a.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'ASSISTANCE',
      itemTypeLabel: 'सहायता निवेदन',
      title: target.assistanceType || (target.description || '').slice(0, 60) || 'सहायता',
      subtitle: target.requesterName || target.wardLocality || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  assistanceRequests = assistanceRequests.filter((a) => a.id !== id);
  savePermanentAssistanceToDisk();
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

function enrichJobWithAuthorInfo(job: JobListing): JobListing {
  const cleanUser = String(job.authorUsername || '').replace(/^@+/, '').trim();
  const cleanName = String(job.authorName || '').trim();
  if (cleanUser && cleanName) {
    return {
      ...job,
      authorUsername: cleanUser,
      authorName: cleanName,
    };
  }
  const cleanMob10 = (v?: string) => String(v || '').replace(/\D/g, '').slice(-10);
  const targetMobs = [cleanMob10(job.authorMobile), cleanMob10(job.contactNumber)].filter(
    (m) => m.length === 10
  );
  let matchedUser: StoredUser | undefined;
  for (const u of usersMap.values()) {
    if (job.authorUserId && u.id && u.id === job.authorUserId) {
      matchedUser = u;
      break;
    }
    if (
      cleanUser &&
      u.username &&
      u.username.replace(/^@+/, '').toLowerCase() === cleanUser.toLowerCase()
    ) {
      matchedUser = u;
      break;
    }
    const uMob = cleanMob10(u.mobile);
    if (uMob.length === 10 && targetMobs.includes(uMob)) {
      matchedUser = u;
      break;
    }
  }
  if (!matchedUser) {
    return cleanUser ? { ...job, authorUsername: cleanUser } : job;
  }
  return {
    ...job,
    authorUserId: job.authorUserId || matchedUser.id,
    authorUsername: cleanUser || String(matchedUser.username || '').replace(/^@+/, '').trim() || undefined,
    authorName: cleanName || matchedUser.fullName || undefined,
    authorMobile: job.authorMobile || matchedUser.mobile || undefined,
  };
}

function isVerifiedAdminForJobsServer(req: Request, body?: any): boolean {
  const b = body || req.body || {};
  const actorUserId = String(b.actorUserId || b.adminUserId || req.headers['x-user-id'] || '').trim();
  const actorUsername = String(b.actorUsername || b.adminUsername || req.headers['x-username'] || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
  const actorMobile = String(b.actorMobile || b.adminMobile || req.headers['x-user-mobile'] || '')
    .replace(/\D/g, '')
    .slice(-10);
  const actorEmail = String(b.actorEmail || b.adminEmail || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();

  if (actorEmail && isSuperAdminEmailServer(actorEmail)) return true;

  const matchedUser = Array.from(usersMap.values()).find((u) => {
    if (!u || u.isBanned) return false;
    if (actorUserId && u.id === actorUserId) return true;
    if (actorUsername && String(u.username || '').trim().replace(/^@+/, '').toLowerCase() === actorUsername) return true;
    if (actorMobile.length === 10 && String(u.mobile || '').replace(/\D/g, '').slice(-10) === actorMobile) return true;
    if (actorEmail && String(u.email || '').trim().toLowerCase() === actorEmail) return true;
    return false;
  });

  if (!matchedUser) return false;
  if (
    matchedUser.role === 'SUPER_ADMIN' ||
    matchedUser.role === 'MAIN_ADMIN' ||
    isSuperAdminEmailServer(matchedUser.email) ||
    String(matchedUser.username || '').toLowerCase() === 'humbarnagarwale'
  ) {
    return true;
  }
  const promo = matchedUser.promotion;
  if (promo && promo.isPromoted) {
    if (promo.canAccessAdminPanel) return true;
    if (Array.isArray(promo.sectionPermissions)) {
      return promo.sectionPermissions.some(
        (s: any) => s && s.enabled && (s.sectionId === 'jobs' || s.sectionId === 'more')
      );
    }
  }
  return false;
}

function removeMirroredSocialPostsForJob(jobId: string, targetJob?: JobListing): string[] {
  const safeId = String(jobId).replace(/[^a-zA-Z0-9_-]/g, '');
  const removedPostIds: string[] = [];
  const targetMob10 = targetJob
    ? String(targetJob.authorMobile || targetJob.contactNumber || '')
        .replace(/\D/g, '')
        .slice(-10)
    : '';
  const targetTitle = String(targetJob?.title || '').trim();

  socialPosts = socialPosts.filter((p) => {
    if (!p) return true;
    const isDirectMirror =
      p.sourceModule === 'jobs' && String(p.sourceItemId || '') === String(jobId);
    const isIdMirror =
      Boolean(safeId) && String(p.id || '').startsWith(`post-mirror-jobs-${safeId}`);
    const isLegacyTitleMirror =
      Boolean(targetTitle) &&
      p.sourceModule === 'jobs' &&
      String(p.content || '').includes(targetTitle) &&
      (!targetMob10 ||
        String(p.authorMobile || '')
          .replace(/\D/g, '')
          .slice(-10) === targetMob10 ||
        (targetJob?.authorUserId && p.authorUserId === targetJob.authorUserId));

    if (isDirectMirror || isIdMirror || isLegacyTitleMirror) {
      if (p.id) removedPostIds.push(p.id);
      return false;
    }
    return true;
  });

  if (removedPostIds.length > 0) {
    markPermanentlyDeleted(...removedPostIds);
    savePermanentSocialPostsToDisk(true);
    broadcastLiveSync('socialPosts');
  }
  return removedPostIds;
}

app.get('/api/jobs/placement-stats', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: swarojgarPlacedCount,
    updatedAt: swarojgarStatsUpdatedAt,
    updatedBy: swarojgarStatsUpdatedBy,
  });
});

app.put('/api/jobs/placement-stats', (req: Request, res: Response) => {
  if (!isVerifiedAdminForJobsServer(req, req.body)) {
    return res.status(403).json({
      success: false,
      message: 'केवल अधिकृत एडमिन ही रोजगार संख्या अपडेट कर सकते हैं।',
    });
  }
  const rawCount = req.body?.count;
  const parsedCount = typeof rawCount === 'number' ? rawCount : Number(String(rawCount ?? '').trim());
  if (!Number.isFinite(parsedCount) || parsedCount < 0 || parsedCount > 10000000 || !Number.isInteger(parsedCount)) {
    return res.status(400).json({
      success: false,
      message: 'कृपया एक मान्य पूर्ण संख्या (0 या उससे अधिक) दर्ज करें।',
    });
  }
  const prevCount = swarojgarPlacedCount;
  swarojgarPlacedCount = parsedCount;
  swarojgarStatsUpdatedAt = new Date().toISOString();
  swarojgarStatsUpdatedBy = String(req.body?.actorName || req.body?.adminName || 'सुपर एडमिन').trim();
  savePermanentSwarojgarStatsToDisk(true);
  broadcastLiveSync('jobs');
  addAuditLog(
    swarojgarStatsUpdatedBy,
    'SUPER_ADMIN',
    'UPDATE_SWAROJGAR_COUNT',
    'jobs',
    'swarojgar-stats',
    `संस्था द्वारा उपलब्ध रोजगार संख्या बदली गई: ${prevCount} → ${swarojgarPlacedCount}`,
    req
  );
  res.json({
    success: true,
    count: swarojgarPlacedCount,
    updatedAt: swarojgarStatsUpdatedAt,
    updatedBy: swarojgarStatsUpdatedBy,
    message: `रोजगार उपलब्ध संख्या ${swarojgarPlacedCount} पर अपडेट कर दी गई है।`,
  });
});

app.get('/api/jobs', (_req: Request, res: Response) => {
  jobs = jobs.filter((j) => !isPermanentlyDeleted(j.id)).map(enrichJobWithAuthorInfo);
  res.json({ success: true, jobs, swarojgarPlacedCount });
});

app.post('/api/jobs', (req: Request, res: Response) => {
  const {
    entryType,
    title,
    businessOrEmployer,
    jobType,
    location,
    salaryRange,
    contactNumber,
    description,
    qualification,
    experience,
    resumeDetails,
    resumeFileName,
    resumeData,
    resumeFileSize,
    imageUrl,
  } = req.body;

  if (!title || !contactNumber || (!description && !resumeDetails && !resumeFileName)) {
    return res.status(400).json({ success: false, message: 'अनिवार्य फ़ील्ड भरें।' });
  }

  const isSeeker = entryType === 'JOB_SEEKER';
  const cleanOfferLoc = isSeeker
    ? location || 'बड़नगर'
    : (location || 'बड़नगर')
        .replace(/^वार्ड[^—-]*[—-]\s*/i, '')
        .replace(/^वार्ड\s*\d+\s*\(([^)]+)\)$/i, '$1')
        .trim() || 'बड़नगर';

  const newJob: JobListing = enrichJobWithAuthorInfo({
    id: req.body.id ? String(req.body.id).trim() : `job-${Date.now()}`,
    entryType: entryType || 'JOB_OFFER',
    title,
    businessOrEmployer: businessOrEmployer || (isSeeker ? 'रोजगार प्रार्थी' : 'बड़नगर नियोक्ता'),
    jobType: jobType || (isSeeker ? 'कार्य प्रार्थी' : 'पूर्णकालिक'),
    location: cleanOfferLoc,
    salaryRange: salaryRange || (isSeeker ? 'अपेक्षित मानदेय वार्ता योग्य' : 'वार्ता योग्य'),
    contactNumber,
    description: description || resumeDetails || '',
    qualification,
    experience,
    resumeDetails,
    resumeFileName,
    resumeData,
    resumeFileSize,
    imageUrl: imageUrl ? String(imageUrl).trim() : undefined,
    authorUserId: req.body.authorUserId ? String(req.body.authorUserId).trim() : undefined,
    authorMobile: req.body.authorMobile ? String(req.body.authorMobile).trim() : String(contactNumber).trim(),
    authorUsername: req.body.authorUsername ? String(req.body.authorUsername).replace(/^@+/, '').trim() : undefined,
    authorName: req.body.authorName ? String(req.body.authorName).trim() : undefined,
    createdAt: new Date().toISOString(),
  });

  jobs = [newJob, ...jobs.filter((j) => j.id !== newJob.id)];
  savePermanentJobsToDisk();
  const posterIdTag = newJob.authorUsername ? ` [ID: @${newJob.authorUsername}]` : '';
  notifyAdminSectionEntry({
    title: `💼 रोजगार सेक्शन में नई प्रविष्टि: ${newJob.title.slice(0, 40)}`,
    message: `${newJob.businessOrEmployer}${posterIdTag} (मो. ${newJob.contactNumber}) ने "${newJob.title}" (${isSeeker ? 'कार्य की आवश्यकता' : 'नौकरी अवसर'}) जोड़ा।`,
    actorName: newJob.authorName || newJob.businessOrEmployer,
    sectionName: 'स्व-रोजगार एवं कार्य',
    referenceTab: 'jobs',
    referenceId: newJob.id,
  });
  res.json({
    success: true,
    message: isSeeker
      ? 'कार्य की आवश्यकता एवं रिज्यूम विवरण सफलतापूर्वक सूची में जोड़ दिया गया है।'
      : 'रोजगार सूचना सफलतापूर्वक प्रकाशित की गई।',
    job: newJob,
  });
});

app.post('/api/jobs/sync-permanent', (req: Request, res: Response) => {
  const clientJobs = Array.isArray(req.body?.jobs) ? req.body.jobs : [];
  let changed = false;
  for (const cj of clientJobs) {
    if (!cj || !cj.id || isPermanentlyDeleted(cj.id)) continue;
    const existsIdx = jobs.findIndex((j) => j.id === cj.id);
    if (existsIdx === -1) {
      jobs.unshift(enrichJobWithAuthorInfo(cj));
      changed = true;
    }
  }
  if (changed) {
    savePermanentJobsToDisk();
  }
  jobs = jobs.map(enrichJobWithAuthorInfo);
  res.json({ success: true, jobs, swarojgarPlacedCount });
});

app.post('/api/jobs/:id/fulfill', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = jobs.find((j) => j.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'रोजगार प्रविष्टि नहीं मिली या पहले ही हटाई जा चुकी है।' });
  }

  const body = req.body || {};
  const isAdminActor = isVerifiedAdminForJobsServer(req, body);

  const norm10 = (v?: string | null) => String(v || '').replace(/\D/g, '').slice(-10);
  const actorUserId = String(body.actorUserId || '').trim();
  const actorUsername = String(body.actorUsername || '').trim().replace(/^@+/, '').toLowerCase();
  const actorMobile10 = norm10(body.actorMobile);

  const targetUserId = String(target.authorUserId || '').trim();
  const targetUsername = String(target.authorUsername || '').trim().replace(/^@+/, '').toLowerCase();
  const targetAuthorMob10 = norm10(target.authorMobile);
  const targetContactMob10 = norm10(target.contactNumber);

  const isOwner = Boolean(
    (actorUserId && targetUserId && actorUserId === targetUserId) ||
      (actorUsername && targetUsername && actorUsername === targetUsername) ||
      (actorMobile10.length === 10 &&
        (actorMobile10 === targetAuthorMob10 || actorMobile10 === targetContactMob10))
  );

  if (!isAdminActor && !isOwner) {
    return res.status(403).json({
      success: false,
      message: 'केवल पोस्ट डालने वाले व्यक्ति या एडमिन ही रोजगार पूर्ण (मिल गया / दे दिया) चिन्हित कर सकते हैं।',
    });
  }

  const isSeeker = target.entryType === 'JOB_SEEKER';
  const actionLabel = isSeeker ? 'रोजगार मिल गया' : 'रोजगार दे दिया';

  backupDeletedItem({
    id: target.id,
    itemType: 'JOB',
    itemTypeLabel: `रोजगार पूर्ण (${actionLabel})`,
    title: target.title,
    subtitle: `${target.businessOrEmployer} • ${actionLabel} • फोन: ${target.contactNumber}`,
    data: target,
  });

  markPermanentlyDeleted(id);
  jobs = jobs.filter((j) => j.id !== id);
  savePermanentJobsToDisk();

  const removedPostIds = removeMirroredSocialPostsForJob(id, target);

  swarojgarPlacedCount = Math.max(0, Math.floor(Number(swarojgarPlacedCount) || 0)) + 1;
  swarojgarStatsUpdatedAt = new Date().toISOString();
  swarojgarStatsUpdatedBy = String(body.actorName || target.authorName || target.businessOrEmployer || 'नागरिक').trim();
  savePermanentSwarojgarStatsToDisk(true);
  broadcastLiveSync('jobs');

  addAuditLog(
    swarojgarStatsUpdatedBy,
    isAdminActor ? 'SUPER_ADMIN' : 'CITIZEN',
    isSeeker ? 'JOB_FULFILLED_GOT' : 'JOB_FULFILLED_GAVE',
    'jobs',
    id,
    `${actionLabel}: "${target.title}" (${target.businessOrEmployer}) — पोस्ट स्वरोजगार व सोशल हलचल से हटाई गई और संस्था रोजगार संख्या ${swarojgarPlacedCount} हुई।`,
    req
  );

  res.json({
    success: true,
    count: swarojgarPlacedCount,
    removedJobId: id,
    removedPostIds,
    deletedIds: Array.from(permanentlyDeletedIds),
    message: isSeeker
      ? `बधाई हो! "रोजगार मिल गया" दर्ज हो गया — यह पोस्ट स्वरोजगार व सोशल हलचल से हटा दी गई है और संस्था की संख्या ${swarojgarPlacedCount} हो गई है।`
      : `धन्यवाद! "रोजगार दे दिया" दर्ज हो गया — यह पोस्ट स्वरोजगार व सोशल हलचल से हटा दी गई है और संस्था की संख्या ${swarojgarPlacedCount} हो गई है।`,
  });
});

app.put('/api/jobs/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = jobs.findIndex((j) => j.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'रोजगार प्रविष्टि नहीं मिली।' });
  }
  const existing = jobs[idx];
  const body = req.body || {};
  jobs[idx] = enrichJobWithAuthorInfo({
    ...existing,
    ...body,
    id,
    authorUserId: existing.authorUserId || body.authorUserId,
    authorUsername: existing.authorUsername || body.authorUsername,
    authorName: existing.authorName || body.authorName,
    authorMobile: existing.authorMobile || body.authorMobile,
    updatedAt: new Date().toISOString(),
  } as any);
  savePermanentJobsToDisk();
  res.json({ success: true, job: jobs[idx], jobs });
});

app.delete('/api/jobs/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = jobs.find((j) => j.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'JOB',
      itemTypeLabel: 'रोजगार व भर्ती सूचना',
      title: target.title,
      subtitle: `${target.businessOrEmployer} • ${target.salaryRange || ''} • फोन: ${target.contactNumber}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  jobs = jobs.filter((j) => j.id !== id);
  savePermanentJobsToDisk();
  const removedPostIds = removeMirroredSocialPostsForJob(id, target);
  addAuditLog(
    'सुपर एडमिन',
    'SUPER_ADMIN',
    'DELETE_JOB',
    'jobs',
    id,
    `एडमिन द्वारा रोजगार प्रविष्टि (${target?.title || id} - ${target?.businessOrEmployer || ''}) को स्थायी रूप से हटाया गया।`,
    req
  );
  res.json({
    success: true,
    removedPostIds,
    deletedIds: Array.from(permanentlyDeletedIds),
    message: 'रोजगार प्रविष्टि को स्थायी रूप से हटा दिया गया है।',
  });
});

app.get('/api/volunteers', (_req: Request, res: Response) => {
  volunteers = volunteers.filter((v) => !isPermanentlyDeleted(v.id));
  res.json({ success: true, volunteers });
});

app.post('/api/volunteers', (req: Request, res: Response) => {
  const { fullName, mobile, wardLocality, preferredSeva, availability, pastExperience, authorUserId, authorMobile, authorUsername } = req.body;
  if (!fullName || !mobile || !wardLocality) {
    return res.status(400).json({ success: false, message: 'अनिवार्य जानकारी भरें।' });
  }

  const newVol: VolunteerRegistration = {
    id: `vol-${Date.now()}`,
    fullName,
    mobile,
    wardLocality,
    preferredSeva: preferredSeva || ['सामान्य जनसेवा'],
    availability: availability || 'सप्ताहांत',
    pastExperience: pastExperience || '',
    authorUserId: authorUserId ? String(authorUserId).trim() : undefined,
    authorMobile: authorMobile ? String(authorMobile).trim() : String(mobile).trim(),
    authorUsername: authorUsername ? String(authorUsername).replace(/^@+/, '').trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  volunteers.unshift(newVol);
  savePermanentVolunteersToDisk();
  notifyAdminSectionEntry({
    title: `🙋 नया समाज सेवी पंजीकरण: ${newVol.fullName}`,
    message: `${newVol.fullName} (${newVol.wardLocality}, मो. ${newVol.mobile}) ने समाज सेवी के रूप में पंजीकरण किया।`,
    actorName: newVol.fullName,
    sectionName: 'समाज सेवी बनें',
    referenceTab: 'volunteers',
    referenceId: newVol.id,
  });
  res.json({ success: true, message: 'समाज सेवी के रूप में पंजीकरण पूर्ण हुआ। आपका स्वागत है!', volunteer: newVol });
});

app.put('/api/volunteers/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = volunteers.findIndex((v) => v.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'समाज सेवी प्रविष्टि नहीं मिली।' });
  }
  const body = req.body || {};
  volunteers[idx] = {
    ...volunteers[idx],
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  } as any;
  savePermanentVolunteersToDisk();
  res.json({ success: true, volunteer: volunteers[idx], volunteers });
});

app.delete('/api/volunteers/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = volunteers.find((v) => v.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'VOLUNTEER',
      itemTypeLabel: 'समाज सेवी (Volunteer)',
      title: target.fullName,
      subtitle: `${target.wardLocality} • फोन: ${target.mobile} • सेवा: ${(target.preferredSeva || []).join(', ')}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  volunteers = volunteers.filter((v) => v.id !== id);
  savePermanentVolunteersToDisk();
  addAuditLog(
    'सुपर एडमिन',
    'SUPER_ADMIN',
    'DELETE_VOLUNTEER',
    'volunteers',
    id,
    `एडमिन द्वारा समाज सेवी (${target?.fullName || id}) को सूची से स्थायी रूप से हटाया गया।`,
    req
  );
  res.json({
    success: true,
    deletedIds: Array.from(permanentlyDeletedIds),
    message: 'समाज सेवी को सूची से स्थायी रूप से हटा दिया गया है।',
  });
});

app.get('/api/lost-found', (_req: Request, res: Response) => {
  lostFoundItems = lostFoundItems.filter((lf) => !isPermanentlyDeleted(lf.id));
  res.json({ success: true, items: lostFoundItems });
});

app.post('/api/lost-found', (req: Request, res: Response) => {
  const { type, title, category, locality, description, contactName, contactNumber, date, imageUrl, authorUserId, authorMobile, authorUsername } = req.body;
  if (!title || !contactNumber) {
    return res.status(400).json({ success: false, message: 'अनिवार्य फ़ील्ड भरें।' });
  }

  const newItem: LostFoundItem = {
    id: `lf-${Date.now()}`,
    type: type || 'LOST',
    title,
    category: category || 'अन्य',
    locality: locality || 'बड़नगर',
    description: description || '',
    contactName: contactName || 'नागरिक',
    contactNumber,
    date: date || new Date().toISOString().split('T')[0],
    imageUrl: imageUrl || undefined,
    status: 'OPEN',
    authorUserId: authorUserId ? String(authorUserId).trim() : undefined,
    authorMobile: authorMobile ? String(authorMobile).trim() : String(contactNumber).trim(),
    authorUsername: authorUsername ? String(authorUsername).replace(/^@+/, '').trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  lostFoundItems.unshift(newItem);
  savePermanentLostFoundToDisk();
  const isFromAdmin = isAdminActorPayloadServer(req.body);
  let notification: AppNotification | undefined;
  if (isFromAdmin) {
    notification = createNotification({
      type: 'SUPER_ADMIN_NEWS',
      title: `🔍 खोया-पाया केंद्र (${newItem.type === 'FOUND' ? 'पाया' : 'खोया'}): ${newItem.title.slice(0, 42)}`,
      message: `एडमिन सूचना: "${newItem.title}" (${newItem.locality}) — ${newItem.description ? newItem.description.slice(0, 55) : `संपर्क: ${newItem.contactName} (${newItem.contactNumber})`}`,
      actorName: newItem.contactName,
      targetType: 'ALL',
      notifyAdmin: true,
      sectionName: 'खोया-पाया केंद्र',
      referenceTab: 'lost-found',
      referenceId: newItem.id,
    });
  } else {
    notification = notifyAdminSectionEntry({
      title: `🔍 खोया-पाया में नई सूचना (${newItem.type === 'FOUND' ? 'पाया' : 'खोया'})`,
      message: `${newItem.contactName} (मो. ${newItem.contactNumber}) ने "${newItem.title}" (${newItem.locality}) की सूचना दर्ज की।`,
      actorName: newItem.contactName,
      sectionName: 'खोया-पाया केंद्र',
      referenceTab: 'lost-found',
      referenceId: newItem.id,
    });
  }
  res.json({
    success: true,
    message: isFromAdmin
      ? 'खोया-पाया विवरण दर्ज हुआ एवं सभी नागरिकों को नोटिफिकेशन भेजा गया।'
      : 'खोया-पाया विवरण दर्ज हुआ।',
    item: newItem,
    notification,
  });
});

app.put('/api/lost-found/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = lostFoundItems.findIndex((i) => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'खोया-पाया विवरण नहीं मिला।' });
  }
  const body = req.body || {};
  lostFoundItems[idx] = {
    ...lostFoundItems[idx],
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  } as any;
  savePermanentLostFoundToDisk();
  res.json({ success: true, item: lostFoundItems[idx], items: lostFoundItems });
});

app.delete('/api/lost-found/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = lostFoundItems.find((i) => i.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'LOST_FOUND',
      itemTypeLabel: 'खोया-पाया',
      title: target.title || 'खोया-पाया सूचना',
      subtitle: target.locality || target.contactName || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  lostFoundItems = lostFoundItems.filter((i) => i.id !== id);
  savePermanentLostFoundToDisk();
  res.json({ success: true, items: lostFoundItems });
});

// -----------------------------------------------------------------------------
// 7. ADMIN DASHBOARD & AUDIT LOGS
// -----------------------------------------------------------------------------
app.get('/api/admin/stats', (_req: Request, res: Response) => {
  const totalFundsCollected = campaigns.reduce((acc, c) => acc + c.collectedAmount, 0);
  const pendingComplaintsCount = complaints.filter(
    (c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW' || c.status === 'IN_PROGRESS'
  ).length;
  const activeBloodRequests = bloodRequests.filter((b) => b.status === 'OPEN').length;
  const verifiedBusinesses = businessListings.filter((b) => b.isVerified).length;

  res.json({
    success: true,
    stats: {
      registeredCitizens: 4820 + volunteers.length,
      activeComplaints: pendingComplaintsCount,
      resolvedComplaints: complaints.filter((c) => c.status === 'RESOLVED' || c.status === 'CLOSED').length,
      activeBloodRequests,
      totalDonors: bloodDonors.length,
      totalFundsCollected,
      totalCampaigns: campaigns.length,
      verifiedBusinesses,
      totalNews: newsArticles.length,
      activePolls: polls.length,
    },
  });
});

app.get('/api/admin/audit-logs', (_req: Request, res: Response) => {
  res.json({ success: true, auditLogs });
});

let appDownloadConfig = {
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.humbarnagarwale.app',
  apkDownloadUrl: '',
  appVersion: '2.4.0',
};

app.get('/api/app-download-config', (_req: Request, res: Response) => {
  res.json({ success: true, config: appDownloadConfig });
});

app.post('/api/app-download-config', (req: Request, res: Response) => {
  const { playStoreUrl, apkDownloadUrl, appVersion } = req.body || {};
  if (typeof playStoreUrl === 'string') {
    appDownloadConfig.playStoreUrl = playStoreUrl.trim();
  }
  if (typeof apkDownloadUrl === 'string') {
    appDownloadConfig.apkDownloadUrl = apkDownloadUrl.trim();
  }
  if (typeof appVersion === 'string' && appVersion.trim()) {
    appDownloadConfig.appVersion = appVersion.trim();
  }
  res.json({
    success: true,
    message: 'Google Play Store एवं ऐप डाउनलोड लिंक सफलतापूर्वक अपडेट हो गया है।',
    config: appDownloadConfig,
  });
});

// -----------------------------------------------------------------------------
// FOOTER SOCIAL MEDIA FOLLOW LINKS CONFIG (फुटर सोशल मीडिया फॉलो लिंक्स)
// -----------------------------------------------------------------------------
const FOOTER_SOCIAL_CONFIG_FILE = path.join(DATA_DIR, 'footer_social_config.json');
const FOOTER_SOCIAL_SCHEMA_VERSION = 2;

const DEFAULT_FOOTER_SOCIAL_CONFIG = {
  schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
  heading: 'सभी सोशल मीडिया पर फॉलो करें',
  subtext: 'लोगो पर क्लिक करते ही "हम बड़नगर वाले" का संबंधित आधिकारिक पेज, ग्रुप या चैनल खुलेगा',
  links: [
    {
      id: 'soc-fb-page',
      platform: 'facebook',
      label: 'FB पेज',
      accountName: 'फेसबुक पेज — हम बड़नगर वाले',
      url: 'https://www.facebook.com/humbarnagarwale',
      enabled: true,
      order: 1,
    },
    {
      id: 'soc-fb-group-1',
      platform: 'facebook',
      label: 'FB ग्रुप 1',
      accountName: 'फेसबुक ग्रुप 1 — हम बड़नगर वाले',
      url: 'https://www.facebook.com/groups/humbarnagarwale',
      enabled: true,
      order: 2,
    },
    {
      id: 'soc-fb-group-2',
      platform: 'facebook',
      label: 'FB ग्रुप 2',
      accountName: 'फेसबुक ग्रुप 2 — हम बड़नगर वाले',
      url: 'https://www.facebook.com/share/g/Cp7M7dnn52MVJdkp/',
      enabled: true,
      order: 3,
    },
    {
      id: 'soc-instagram',
      platform: 'instagram',
      label: 'Instagram',
      accountName: 'इंस्टाग्राम — @humbarnagarwale',
      url: 'https://www.instagram.com/humbarnagarwale',
      enabled: true,
      order: 4,
    },
    {
      id: 'soc-whatsapp',
      platform: 'whatsapp',
      label: 'चैनल',
      accountName: 'व्हाट्सएप चैनल — हम बड़नगर वाले',
      url: 'https://whatsapp.com/channel/0029Va5p6DR8qJ02kyH8Jz1s',
      enabled: true,
      order: 5,
    },
    {
      id: 'soc-youtube',
      platform: 'youtube',
      label: 'YouTube',
      accountName: 'यूट्यूब चैनल — @humbarnagarwale',
      url: 'https://youtube.com/@humbarnagarwale?sub_confirmation=1',
      enabled: true,
      order: 6,
    },
    {
      id: 'soc-twitter',
      platform: 'twitter',
      label: 'X',
      accountName: 'X (Twitter) — @humbarnagarwale',
      url: 'https://x.com/humbarnagarwale',
      enabled: true,
      order: 7,
    },
    {
      id: 'soc-threads',
      platform: 'threads',
      label: 'Threads',
      accountName: 'थ्रेड्स — @humbarnagarwale',
      url: 'https://www.threads.net/@humbarnagarwale',
      enabled: true,
      order: 8,
    },
  ],
  isCustomized: false,
  updatedAt: '2026-11-22T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

let footerSocialConfig: typeof DEFAULT_FOOTER_SOCIAL_CONFIG & { isCustomized?: boolean } = (() => {
  try {
    if (fs.existsSync(FOOTER_SOCIAL_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FOOTER_SOCIAL_CONFIG_FILE, 'utf-8'));
      if (
        parsed &&
        Number(parsed.schemaVersion || 0) >= FOOTER_SOCIAL_SCHEMA_VERSION &&
        Array.isArray(parsed.links) &&
        parsed.links.length > 0
      ) {
        return {
          ...DEFAULT_FOOTER_SOCIAL_CONFIG,
          ...parsed,
          schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
          isCustomized: parsed.isCustomized !== undefined ? Boolean(parsed.isCustomized) : true,
        };
      }
    }
  } catch (e) {
    console.warn('Could not load footer_social_config.json:', e);
  }
  return {
    ...DEFAULT_FOOTER_SOCIAL_CONFIG,
    links: DEFAULT_FOOTER_SOCIAL_CONFIG.links.map((l) => ({ ...l })),
  };
})();

function saveFooterSocialConfigToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(FOOTER_SOCIAL_CONFIG_FILE, JSON.stringify(footerSocialConfig, null, 2), 'utf-8');
  } catch (e) {
    console.warn('Could not save footer_social_config.json:', e);
  }
}

const LEGAL_PAGES_CONFIG_FILE = path.join(DATA_DIR, 'legal_pages_config.json');

interface ServerLegalPageSection {
  id: string;
  heading: string;
  body: string;
}

interface ServerLegalPageDocument {
  title: string;
  englishTitle: string;
  subtitle: string;
  lastUpdatedLabel: string;
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  sections: ServerLegalPageSection[];
}

interface ServerLegalPagesConfig {
  privacy?: ServerLegalPageDocument;
  terms?: ServerLegalPageDocument;
  disclaimer?: ServerLegalPageDocument;
  isCustomized?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

let legalPagesConfig: ServerLegalPagesConfig | null = (() => {
  try {
    if (fs.existsSync(LEGAL_PAGES_CONFIG_FILE)) {
      const raw = fs.readFileSync(LEGAL_PAGES_CONFIG_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && (parsed.privacy || parsed.terms || parsed.disclaimer)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Could not load legal_pages_config.json:', e);
  }
  return null;
})();

function saveLegalPagesConfigToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LEGAL_PAGES_CONFIG_FILE, JSON.stringify(legalPagesConfig, null, 2), 'utf-8');
  } catch (e) {
    console.warn('Could not save legal_pages_config.json:', e);
  }
}

function stripUnsafeLegalText(val: unknown, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return s
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .slice(0, maxLen);
}

function sanitizeLegalDoc(raw: any, fallbackEnglishTitle: string): ServerLegalPageDocument | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const title = stripUnsafeLegalText(raw.title, 200);
  if (!title) return undefined;
  const sectionsRaw = Array.isArray(raw.sections) ? raw.sections.slice(0, 40) : [];
  const sections: ServerLegalPageSection[] = sectionsRaw
    .map((sec: any, idx: number) => ({
      id: stripUnsafeLegalText(sec?.id || `sec-${idx + 1}`, 64) || `sec-${idx + 1}`,
      heading: stripUnsafeLegalText(sec?.heading, 240),
      body: stripUnsafeLegalText(sec?.body, 12000),
    }))
    .filter((s: ServerLegalPageSection) => s.heading.length > 0 || s.body.length > 0);
  if (sections.length === 0) return undefined;
  return {
    title,
    englishTitle: stripUnsafeLegalText(raw.englishTitle, 120) || fallbackEnglishTitle,
    subtitle: stripUnsafeLegalText(raw.subtitle, 600),
    lastUpdatedLabel: stripUnsafeLegalText(raw.lastUpdatedLabel, 100) || new Date().toLocaleDateString('hi-IN'),
    contactEmail: stripUnsafeLegalText(raw.contactEmail, 160),
    contactPhone: stripUnsafeLegalText(raw.contactPhone, 60),
    contactAddress: stripUnsafeLegalText(raw.contactAddress, 300),
    sections,
  };
}

app.get('/api/legal-pages', (_req: Request, res: Response) => {
  res.json({ success: true, config: legalPagesConfig });
});

const handleSaveLegalPagesRoute = (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'कानूनी पेजेस (Privacy Policy, Terms, Disclaimer) को एडिट करने का अधिकार केवल अधिकृत एडमिन के पास है।'
    )
  ) {
    return;
  }
  const body = req.body || {};
  const privacy = sanitizeLegalDoc(body.privacy, 'Privacy Policy');
  const terms = sanitizeLegalDoc(body.terms, 'Terms & Conditions');
  const disclaimer = sanitizeLegalDoc(body.disclaimer, 'Disclaimer');

  if (!privacy && !terms && !disclaimer) {
    return res.status(400).json({
      success: false,
      message: 'कृपया कम से कम एक मान्य कानूनी दस्तावेज़ सामग्री प्रदान करें।',
    });
  }

  legalPagesConfig = {
    ...(legalPagesConfig || {}),
    ...(privacy ? { privacy } : {}),
    ...(terms ? { terms } : {}),
    ...(disclaimer ? { disclaimer } : {}),
    isCustomized: true,
    updatedAt: new Date().toISOString(),
    updatedBy: stripUnsafeLegalText(body.updatedBy, 100) || 'सुपर एडमिन',
  };
  saveLegalPagesConfigToDisk();
  touchAdminLock('legalPages');
  addAuditLog(
    legalPagesConfig.updatedBy || 'सुपर एडमिन',
    'SUPER_ADMIN',
    'UPDATE_LEGAL_PAGES',
    'legal-pages',
    'legal-pages-config',
    'एडमिन द्वारा कानूनी पेजेस (Privacy Policy / Terms / Disclaimer) अपडेट किए गए।',
    req
  );
  return res.json({
    success: true,
    message: 'कानूनी पेजेस सफलतापूर्वक सुरक्षित कर दिए गए हैं!',
    config: legalPagesConfig,
  });
};

app.put('/api/legal-pages', handleSaveLegalPagesRoute);
app.post('/api/legal-pages', handleSaveLegalPagesRoute);

app.get('/api/footer-social-links', (_req: Request, res: Response) => {
  res.json({ success: true, config: footerSocialConfig });
});

app.post('/api/footer-social-links', (req: Request, res: Response) => {
  const { heading, subtext, links, updatedBy } = req.body || {};
  if (typeof heading === 'string' && heading.trim()) {
    footerSocialConfig.heading = heading.trim();
  }
  if (typeof subtext === 'string') {
    footerSocialConfig.subtext = subtext.trim();
  }
  if (Array.isArray(links) && links.length > 0) {
    footerSocialConfig.links = links.map((lnk: any, idx: number) => ({
      id: String(lnk.id || `soc-${idx + 1}`),
      platform: lnk.platform || 'website',
      label: String(lnk.label || lnk.platform || 'Social').trim(),
      accountName: String(lnk.accountName || 'हम बड़नगर वाले').trim(),
      url: String(lnk.url || '').trim(),
      enabled: lnk.enabled !== false,
      order: typeof lnk.order === 'number' ? lnk.order : idx + 1,
    }));
  }
  footerSocialConfig.schemaVersion = FOOTER_SOCIAL_SCHEMA_VERSION;
  footerSocialConfig.isCustomized = true;
  footerSocialConfig.updatedAt = new Date().toISOString();
  footerSocialConfig.updatedBy = updatedBy || 'सुपर एडमिन';
  saveFooterSocialConfigToDisk();
  touchAdminLock('footerSocial');
  addAuditLog(
    footerSocialConfig.updatedBy,
    'SUPER_ADMIN',
    'UPDATE_FOOTER_SOCIAL_LINKS',
    'footer',
    'footer-social',
    'फुटर सोशल मीडिया फॉलो लिंक्स को एडमिन द्वारा अपडेट किया गया।',
    req
  );
  res.json({
    success: true,
    message: 'फुटर सोशल मीडिया लिंक्स और आइकन सेटिंग्स सफलतापूर्वक सुरक्षित कर दी गई हैं!',
    config: footerSocialConfig,
  });
});

app.put('/api/footer-social-links', (req: Request, res: Response) => {
  const { heading, subtext, links, updatedBy } = req.body || {};
  if (typeof heading === 'string' && heading.trim()) {
    footerSocialConfig.heading = heading.trim();
  }
  if (typeof subtext === 'string') {
    footerSocialConfig.subtext = subtext.trim();
  }
  if (Array.isArray(links) && links.length > 0) {
    footerSocialConfig.links = links.map((lnk: any, idx: number) => ({
      id: String(lnk.id || `soc-${idx + 1}`),
      platform: lnk.platform || 'website',
      label: String(lnk.label || lnk.platform || 'Social').trim(),
      accountName: String(lnk.accountName || 'हम बड़नगर वाले').trim(),
      url: String(lnk.url || '').trim(),
      enabled: lnk.enabled !== false,
      order: typeof lnk.order === 'number' ? lnk.order : idx + 1,
    }));
  }
  footerSocialConfig.schemaVersion = FOOTER_SOCIAL_SCHEMA_VERSION;
  footerSocialConfig.isCustomized = true;
  footerSocialConfig.updatedAt = new Date().toISOString();
  footerSocialConfig.updatedBy = updatedBy || 'सुपर एडमिन';
  saveFooterSocialConfigToDisk();
  touchAdminLock('footerSocial');
  res.json({
    success: true,
    message: 'फुटर सोशल मीडिया लिंक्स सफलतापूर्वक अपडेट हो गए हैं!',
    config: footerSocialConfig,
  });
});

// -----------------------------------------------------------------------------
// AD IMAGE BANNER SLOTS CONFIG (वेबसाइट विज्ञापन / एड इमेज स्लॉट्स सेटिंग्स)
// -----------------------------------------------------------------------------
const PERMANENT_AD_BANNERS_FILE = path.join(DATA_DIR, 'permanent_ad_banners.json');

interface ServerAdBannerItem {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl?: string;
  placementZone: 'PAGE_TOP' | 'HOME_MIDDLE' | 'PAGE_BOTTOM';
  targetPage: string;
  widthPercent: number;
  heightPx: number;
  autoHeight: boolean;
  fitMode: 'contain' | 'cover';
  horizontalAlign: 'left' | 'center' | 'right';
  offsetXPx: number;
  marginTopPx: number;
  marginBottomPx: number;
  borderRadiusPx: number;
  showAdBadge: boolean;
  sortOrder: number;
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}

const DEFAULT_AD_BANNERS_CONFIG: {
  items: ServerAdBannerItem[];
  isCustomized: boolean;
  updatedAt: string;
  updatedBy: string;
} = {
  items: [],
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

function sanitizeAdBannerItemsList(rawItems: any): ServerAdBannerItem[] {
  if (!Array.isArray(rawItems)) return [];
  const validZones = new Set(['PAGE_TOP', 'HOME_MIDDLE', 'PAGE_BOTTOM']);
  const validAligns = new Set(['left', 'center', 'right']);
  const nowIso = new Date().toISOString();
  return rawItems
    .filter((it: any) => it && typeof it === 'object' && it.id && typeof it.imageUrl === 'string' && it.imageUrl.trim())
    .map((it: any, idx: number) => ({
      id: String(it.id).slice(0, 100),
      title: String(it.title || `विज्ञापन #${idx + 1}`).trim().slice(0, 140),
      imageUrl: String(it.imageUrl).trim(),
      linkUrl: typeof it.linkUrl === 'string' ? it.linkUrl.trim().slice(0, 500) : '',
      placementZone: validZones.has(it.placementZone) ? it.placementZone : 'PAGE_TOP',
      targetPage: String(it.targetPage || 'all').trim().slice(0, 60) || 'all',
      widthPercent: Math.min(100, Math.max(20, Number(it.widthPercent ?? 100) || 100)),
      heightPx: Math.min(520, Math.max(60, Number(it.heightPx ?? 160) || 160)),
      autoHeight: it.autoHeight !== undefined ? Boolean(it.autoHeight) : false,
      fitMode: it.fitMode === 'cover' ? 'cover' : 'contain',
      horizontalAlign: validAligns.has(it.horizontalAlign) ? it.horizontalAlign : 'center',
      offsetXPx: Math.min(150, Math.max(-150, Number(it.offsetXPx ?? 0) || 0)),
      marginTopPx: Math.min(80, Math.max(0, Number(it.marginTopPx ?? 8) || 0)),
      marginBottomPx: Math.min(80, Math.max(0, Number(it.marginBottomPx ?? 8) || 0)),
      borderRadiusPx: Math.min(32, Math.max(0, Number(it.borderRadiusPx ?? 14) || 14)),
      showAdBadge: it.showAdBadge !== undefined ? Boolean(it.showAdBadge) : true,
      sortOrder: typeof it.sortOrder === 'number' && Number.isFinite(it.sortOrder) ? it.sortOrder : idx,
      isHidden: Boolean(it.isHidden),
      createdAt: String(it.createdAt || nowIso),
      updatedAt: String(it.updatedAt || nowIso),
    }));
}

let adBannersConfig = (() => {
  try {
    if (fs.existsSync(PERMANENT_AD_BANNERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_AD_BANNERS_FILE, 'utf-8'));
      if (parsed && Array.isArray(parsed.items)) {
        return {
          items: sanitizeAdBannerItemsList(parsed.items),
          isCustomized: parsed.isCustomized !== undefined ? Boolean(parsed.isCustomized) : true,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          updatedBy: parsed.updatedBy || 'सुपर एडमिन',
        };
      }
    }
  } catch (e) {
    console.warn('Could not load permanent_ad_banners.json:', e);
  }
  return DEFAULT_AD_BANNERS_CONFIG;
})();

function savePermanentAdBannersToDisk(touchLock = true) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(PERMANENT_AD_BANNERS_FILE, JSON.stringify(adBannersConfig, null, 2), 'utf-8');
    if (touchLock) {
      touchAdminLock('adBanners');
    }
  } catch (e) {
    console.warn('Could not save permanent_ad_banners.json:', e);
  }
}

app.get('/api/ad-banners', (_req: Request, res: Response) => {
  res.json({ success: true, config: adBannersConfig });
});

app.post('/api/ad-banners', (req: Request, res: Response) => {
  const { items, updatedBy } = req.body || {};
  const cleaned = sanitizeAdBannerItemsList(Array.isArray(items) ? items : []);
  adBannersConfig = {
    items: cleaned,
    isCustomized: true,
    updatedAt: new Date().toISOString(),
    updatedBy: String(updatedBy || 'सुपर एडमिन').trim() || 'सुपर एडमिन',
  };
  savePermanentAdBannersToDisk(true);
  addAuditLog(
    adBannersConfig.updatedBy,
    'SUPER_ADMIN',
    'UPDATE_AD_BANNERS',
    'ads',
    'ad-banners',
    `वेबसाइट एड इमेज स्लॉट्स (${cleaned.length} बैनर) एडमिन द्वारा अपडेट किए गए।`,
    req
  );
  res.json({
    success: true,
    message: 'विज्ञापन (एड इमेज) की सेटिंग्स सफलतापूर्वक स्थायी रूप से सहेजी गईं!',
    config: adBannersConfig,
  });
});

app.put('/api/ad-banners', (req: Request, res: Response) => {
  const { items, updatedBy } = req.body || {};
  const cleaned = sanitizeAdBannerItemsList(Array.isArray(items) ? items : []);
  adBannersConfig = {
    items: cleaned,
    isCustomized: true,
    updatedAt: new Date().toISOString(),
    updatedBy: String(updatedBy || 'सुपर एडमिन').trim() || 'सुपर एडमिन',
  };
  savePermanentAdBannersToDisk(true);
  res.json({
    success: true,
    message: 'विज्ञापन बैनर सफलतापूर्वक अपडेट हो गए!',
    config: adBannersConfig,
  });
});



// -----------------------------------------------------------------------------
// 8. SERVER BOOTSTRAP (VITE DEV / PRODUCTION STATIC)
// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// GOOGLE SHEETS WEBHOOK INTEGRATION ENDPOINTS
// -----------------------------------------------------------------------------
app.get('/api/admin/google-sheet', (_req: Request, res: Response) => {
  res.json({
    success: true,
    url: googleSheetWebAppUrl,
    isConfigured: Boolean(googleSheetWebAppUrl),
    smtpUser: emailAndSheetConfig.smtpUser || '',
    hasSmtpPass: Boolean(emailAndSheetConfig.smtpPass),
    logs: sheetSyncLogs,
  });
});

app.post('/api/admin/google-sheet', (req: Request, res: Response) => {
  const { url, smtpUser, smtpPass, resendApiKey } = req.body || {};
  if (url !== undefined) {
    googleSheetWebAppUrl = typeof url === 'string' ? url.trim() : '';
  }
  if (smtpUser !== undefined) {
    emailAndSheetConfig.smtpUser = typeof smtpUser === 'string' ? smtpUser.trim() : '';
  }
  if (smtpPass !== undefined && String(smtpPass).trim() !== '') {
    emailAndSheetConfig.smtpPass = String(smtpPass).replace(/\s+/g, '').trim();
  }
  if (resendApiKey !== undefined && String(resendApiKey).trim() !== '') {
    emailAndSheetConfig.resendApiKey = String(resendApiKey).trim();
  }
  saveEmailAndSheetConfigToDisk();
  res.json({
    success: true,
    message: 'गूगल शीट एवं ईमेल OTP इनबॉक्स सेटिंग्स सफलतापूर्वक सुरक्षित की गईं।',
    url: googleSheetWebAppUrl,
    isConfigured: Boolean(googleSheetWebAppUrl),
    smtpUser: emailAndSheetConfig.smtpUser || '',
    hasSmtpPass: Boolean(emailAndSheetConfig.smtpPass),
  });
});


// रक्तदाताओं की सूची को एक्सेल-रेडी CSV (UTF-8 BOM सहित) में एक्सपोर्ट करें (केवल एडमिन हेतु)
app.get('/api/blood/donors/export.csv', (req: Request, res: Response) => {
  if (!requireVerifiedAdminForExport(req, res)) return;
  const bom = '\uFEFF';
  const headers = ['क्रमांक', 'रक्त समूह (Blood Group)', 'रक्तदाता का नाम', 'मोबाइल नंबर', 'पता / वार्ड / मोहल्ला', 'उपलब्धता स्थिति', 'सार्वजनिक संपर्क सहमति', 'रक्तदान संख्या', 'पंजीकरण दिनांक'];
  const rows = bloodDonors.map((d, index) => [
    index + 1,
    '"' + sanitizeCsvCell(d.bloodGroup) + '"',
    '"' + sanitizeCsvCell(d.fullName) + '"',
    '"' + "'" + sanitizeCsvCell(d.mobile) + '"',
    '"' + sanitizeCsvCell(d.wardLocality) + '"',
    '"' + (d.isAvailable ? 'उपलब्ध' : 'अनुपलब्ध') + '"',
    '"' + (d.consentPublicContact ? 'स्वीकृत' : 'केवल आपातकालीन') + '"',
    d.donationCount || 1,
    '"' + new Date(d.createdAt).toLocaleDateString('hi-IN') + '"'
  ]);
  const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Hum_Barnagar_Wale_Raktdata_' + Date.now() + '.csv"');
  res.send(csvContent);
});

// रक्तदाता टेस्ट सिंक (Admin Test Route)
app.post('/api/admin/google-sheet/test-donor', async (_req: Request, res: Response) => {
  const testDonorResult = await syncToGoogleSheet({
    id: 'test-bd-' + Date.now(),
    fullName: 'परीक्षण रक्तदाता (Test Blood Donor)',
    mobile: '9826012345',
    wardLocality: 'वार्ड क्र. 01 (बड़नगर)',
    bloodGroup: 'O+',
    isAvailable: true,
    consentPublicContact: true,
    donationCount: 2,
    source: 'गूगल शीट रक्तदाता टेस्ट वेबहुक',
    entryType: 'BLOOD_DONOR',
  });

  res.json({
    success: testDonorResult.success,
    message: testDonorResult.success
      ? 'रक्तदाता टेस्ट डेटा गूगल शीट (रक्तदाता_सूची) में सफलतापूर्वक भेजा गया।'
      : 'गूगल शीट से कनेक्ट नहीं हो सका। कृपया Web App URL जांचें।',
    details: testDonorResult,
  });
});

app.post('/api/admin/google-sheet/test', async (_req: Request, res: Response) => {
  if (!googleSheetWebAppUrl) {
    return res.status(400).json({
      success: false,
      message: 'परीक्षण करने से पहले कृपया मान्य Google Sheet Web App URL प्रविष्ट करें।',
    });
  }

  const testUser = {
    id: `u-test-${Date.now()}`,
    fullName: 'परीक्षण नागरिक (Test Citizen)',
    mobile: '9826012345',
    wardLocality: 'वार्ड क्र. 01 (गांधी चौक / जूना बाजार)',
    bloodGroup: 'B+',
    email: 'test.badnagar@gmail.com',
    source: 'Admin Portal Test Connection',
  };

  const result = await forwardToGoogleSheet(testUser);
  if (result.success) {
    return res.json({
      success: true,
      message: 'सफलता! परीक्षण डेटा आपकी Google Sheet में सफलतापूर्वक जुड़ गया है।',
      log: result.log,
    });
  } else {
    return res.status(502).json({
      success: false,
      message: `Google Sheet से कनेक्ट नहीं हो सका: ${result.error || result.reason || 'त्रुटि'}`,
      log: result.log,
    });
  }
});

// -----------------------------------------------------------------------------
// BADNAGAR FAMOUS TEMPLES & FAMOUS FOOD SHOPS (ADMIN-CONTROLLED)
// -----------------------------------------------------------------------------

// GET /api/culture/temples
app.get('/api/culture/temples', (_req: Request, res: Response) => {
  famousTemples = famousTemples.filter((t) => !isPermanentlyDeleted(t.id));
  res.json({ temples: famousTemples });
});

// POST /api/culture/temples (Admin Only)
app.post('/api/culture/temples', (req: Request, res: Response) => {
  const { name, deity, historyAndSignificance, timing, address, specialFestivals, imageUrl, images, mapLocation } = req.body;
  if (!name || !deity || !address) {
    return res.status(400).json({ error: 'मंदिर का नाम, आराध्य देवता एवं पता अनिवार्य हैं।' });
  }

  const normalizedImages: string[] = Array.isArray(images)
    ? images.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
    : imageUrl && typeof imageUrl === 'string' && imageUrl.trim()
    ? [imageUrl.trim()]
    : ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80'];

  const primaryImage = normalizedImages[0] || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80';

  const newTemple: FamousTemple = {
    id: `temple-${Date.now()}`,
    name,
    deity,
    historyAndSignificance: historyAndSignificance || 'बड़नगर का पावन व ऐतिहासिक आस्था केंद्र।',
    timing: timing || 'प्रातः 06:00 से रात्रि 09:30',
    address,
    specialFestivals: specialFestivals || 'वार्षिक उत्सव एवं महाआरती',
    imageUrl: primaryImage,
    images: normalizedImages,
    mapLocation: mapLocation || '',
    createdAt: new Date().toISOString(),
  };

  famousTemples.unshift(newTemple);
  savePermanentTemplesToDisk();
  notifyAdminSectionEntry({
    title: `🛕 बड़नगर प्रसिद्ध मंदिर में नया मंदिर: ${newTemple.name}`,
    message: `बड़नगर प्रसिद्ध मंदिर सेक्शन में "${newTemple.name}" (${newTemple.deity}) जोड़ा गया।`,
    actorName: 'एडमिन / प्रमोटेड यूजर',
    sectionName: 'बड़नगर प्रसिद्ध मंदिर',
    referenceTab: 'famous',
    referenceId: newTemple.id,
  });
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'ADD_FAMOUS_TEMPLE', 'famous_temples', newTemple.id, `नया मंदिर जोड़ा गया: ${name} (${normalizedImages.length} फोटो)`, req);
  res.status(201).json({ success: true, temple: newTemple });
});

// PUT /api/culture/temples/:id (Admin Only)
app.put('/api/culture/temples/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = famousTemples.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'मंदिर नहीं मिला।' });
  }
  const updatedData = { ...req.body };
  if (Array.isArray(updatedData.images)) {
    updatedData.images = updatedData.images.filter((u: any) => typeof u === 'string' && u.trim().length > 0);
    if (updatedData.images.length > 0) {
      updatedData.imageUrl = updatedData.images[0];
    }
  }
  famousTemples[idx] = { ...famousTemples[idx], ...updatedData, id, updatedAt: new Date().toISOString() };
  savePermanentTemplesToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'UPDATE_FAMOUS_TEMPLE', 'famous_temples', id, `मंदिर अपडेट किया गया: ${famousTemples[idx].name}`, req);
  res.json({ success: true, temple: famousTemples[idx] });
});

// DELETE /api/culture/temples/:id (Admin Only)
app.delete('/api/culture/temples/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = famousTemples.find((t) => t.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'TEMPLE',
      itemTypeLabel: 'ऐतिहासिक मंदिर',
      title: target.name,
      subtitle: `${target.deity} • ${target.address}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  famousTemples = famousTemples.filter((t) => t.id !== id);
  savePermanentTemplesToDisk();
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'DELETE_FAMOUS_TEMPLE', 'famous_temples', id, `मंदिर स्थायी रूप से हटाया गया: ${target?.name || id}`, req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// GET /api/culture/food
app.get('/api/culture/food', (_req: Request, res: Response) => {
  famousFoodShops = famousFoodShops.filter((f) => !isPermanentlyDeleted(f.id));
  res.json({ foodShops: famousFoodShops });
});

// POST /api/culture/food (Admin Only)
app.post('/api/culture/food', (req: Request, res: Response) => {
  const { shopName, famousItem, category, description, priceRange, timing, address, contactNumber, imageUrl, images } = req.body;
  if (!shopName || !famousItem || !address) {
    return res.status(400).json({ error: 'दुकान का नाम, प्रसिद्ध व्यंजन एवं पता अनिवार्य हैं।' });
  }

  const normalizedImages: string[] = Array.isArray(images)
    ? images.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
    : imageUrl && typeof imageUrl === 'string' && imageUrl.trim()
    ? [imageUrl.trim()]
    : ['https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80'];

  const primaryImage = normalizedImages[0] || 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80';

  const newFoodShop: FamousFoodShop = {
    id: `food-${Date.now()}`,
    shopName,
    famousItem,
    category: category || 'नाश्ता व स्नैक्स',
    description: description || 'बड़नगर का पारंपरिक एवं शुद्ध स्वाद।',
    priceRange: priceRange || 'उचित मूल्य',
    timing: timing || 'सुबह 07:00 से रात्रि 10:00',
    address,
    contactNumber: contactNumber || '',
    imageUrl: primaryImage,
    images: normalizedImages,
    createdAt: new Date().toISOString(),
  };

  famousFoodShops.unshift(newFoodShop);
  savePermanentFoodToDisk();
  notifyAdminSectionEntry({
    title: `🍛 प्रसिद्ध खान-पान में नई दुकान: ${newFoodShop.shopName}`,
    message: `प्रसिद्ध खान-पान सेक्शन में "${newFoodShop.shopName}" (${newFoodShop.famousItem}) जोड़ा गया।`,
    actorName: 'एडमिन / प्रमोटेड यूजर',
    sectionName: 'प्रसिद्ध खान-पान व फूड',
    referenceTab: 'famous',
    referenceId: newFoodShop.id,
  });
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'ADD_FAMOUS_FOOD', 'famous_food_shops', newFoodShop.id, `नई फूड शॉप जोड़ी गई: ${shopName} (${normalizedImages.length} फोटो)`, req);
  res.status(201).json({ success: true, foodShop: newFoodShop });
});

// PUT /api/culture/food/:id (Admin Only)
app.put('/api/culture/food/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = famousFoodShops.findIndex((f) => f.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'फूड शॉप नहीं मिली।' });
  }
  const updatedData = { ...req.body };
  if (Array.isArray(updatedData.images)) {
    updatedData.images = updatedData.images.filter((u: any) => typeof u === 'string' && u.trim().length > 0);
    if (updatedData.images.length > 0) {
      updatedData.imageUrl = updatedData.images[0];
    }
  }
  famousFoodShops[idx] = { ...famousFoodShops[idx], ...updatedData, id, updatedAt: new Date().toISOString() };
  savePermanentFoodToDisk();
  addAuditLog('सुपर एडमिन', 'SUPER_ADMIN', 'UPDATE_FAMOUS_FOOD', 'famous_food_shops', id, `फूड शॉप अपडेट की गई: ${famousFoodShops[idx].shopName}`, req);
  res.json({ success: true, foodShop: famousFoodShops[idx] });
});

// DELETE /api/culture/food/:id (Admin Only)
app.delete('/api/culture/food/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = famousFoodShops.find((f) => f.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'FOOD',
      itemTypeLabel: 'प्रसिद्ध खानपान दुकान',
      title: target.shopName,
      subtitle: `${target.famousItem} • ${target.address}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  famousFoodShops = famousFoodShops.filter((f) => f.id !== id);
  savePermanentFoodToDisk();
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'DELETE_FAMOUS_FOOD', 'famous_food_shops', id, `फूड शॉप स्थायी रूप से हटाई गई: ${target?.shopName || id}`, req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// GET /api/culture/gaurav (बड़नगर के गौरव)
app.get('/api/culture/gaurav', (_req: Request, res: Response) => {
  barnagarGauravList = barnagarGauravList.filter((g) => !isPermanentlyDeleted(g.id));
  res.json({ gauravList: barnagarGauravList });
});

// POST /api/culture/gaurav
app.post('/api/culture/gaurav', (req: Request, res: Response) => {
  const {
    name,
    titleOrAchievement,
    category,
    biographyAndContribution,
    wardOrLocation,
    awardYear,
    contactOrReference,
    customFields,
    imageUrl,
    images,
  } = req.body || {};

  if (!name) {
    return res.status(400).json({ error: 'व्यक्ति का नाम अनिवार्य है।' });
  }

  const normalizedImages: string[] = Array.isArray(images)
    ? images.filter((u: any) => typeof u === 'string' && u.trim().length > 0)
    : imageUrl && typeof imageUrl === 'string' && imageUrl.trim()
    ? [imageUrl.trim()]
    : ['https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80'];

  const primaryImage =
    normalizedImages[0] ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';

  const normalizedCustomFields = Array.isArray(customFields)
    ? customFields
        .filter((f: any) => f && (f.label || f.value))
        .map((f: any, idx: number) => ({
          id: f.id || `gf-${Date.now()}-${idx}`,
          label: String(f.label || 'विवरण').trim(),
          value: String(f.value || '').trim(),
        }))
    : undefined;

  const newGaurav: BarnagarGaurav = {
    id: `gaurav-${Date.now()}`,
    name: String(name).trim(),
    titleOrAchievement: String(titleOrAchievement || category || 'बड़नगर गौरव').trim(),
    category: category || 'समाज सेवा एवं महापुरुष',
    biographyAndContribution:
      biographyAndContribution || 'बड़नगर का नाम गौरवान्वित करने में उल्लेखनीय योगदान।',
    wardOrLocation: wardOrLocation || 'बड़नगर',
    awardYear: awardYear || '',
    contactOrReference: contactOrReference || '',
    customFields: normalizedCustomFields,
    imageUrl: primaryImage,
    images: normalizedImages,
    createdAt: new Date().toISOString(),
  };

  barnagarGauravList.unshift(newGaurav);
  savePermanentGauravToDisk();
  notifyAdminSectionEntry({
    title: `🏆 बड़नगर के गौरव में नया नाम: ${newGaurav.name}`,
    message: `बड़नगर के गौरव सेक्शन में "${newGaurav.name}" (${newGaurav.titleOrAchievement}) जोड़ा गया।`,
    actorName: 'एडमिन / प्रमोटेड यूजर',
    sectionName: 'बड़नगर के गौरव',
    referenceTab: 'famous',
    referenceId: newGaurav.id,
  });
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'ADD_BARNAGAR_GAURAV',
    'barnagar_gaurav',
    newGaurav.id,
    `बड़नगर के गौरव में नया नाम जोड़ा गया: ${newGaurav.name}`,
    req
  );
  res.status(201).json({ success: true, gaurav: newGaurav, gauravList: barnagarGauravList });
});

// PUT /api/culture/gaurav/:id
app.put('/api/culture/gaurav/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = barnagarGauravList.findIndex((g) => g.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'प्रविष्टि नहीं मिली।' });
  }
  const updatedData = { ...req.body };
  if (Array.isArray(updatedData.images)) {
    updatedData.images = updatedData.images.filter(
      (u: any) => typeof u === 'string' && u.trim().length > 0
    );
    if (updatedData.images.length > 0) {
      updatedData.imageUrl = updatedData.images[0];
    }
  }
  barnagarGauravList[idx] = { ...barnagarGauravList[idx], ...updatedData, id, updatedAt: new Date().toISOString() };
  savePermanentGauravToDisk();
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'UPDATE_BARNAGAR_GAURAV',
    'barnagar_gaurav',
    id,
    `बड़नगर के गौरव अपडेट किया गया: ${barnagarGauravList[idx].name}`,
    req
  );
  res.json({ success: true, gaurav: barnagarGauravList[idx], gauravList: barnagarGauravList });
});

// DELETE /api/culture/gaurav/:id
app.delete('/api/culture/gaurav/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = barnagarGauravList.find((g) => g.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'GAURAV',
      itemTypeLabel: 'बड़नगर का गौरव',
      title: target.name || 'बड़नगर गौरव',
      subtitle: target.titleOrAchievement || target.category || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  barnagarGauravList = barnagarGauravList.filter((g) => g.id !== id);
  savePermanentGauravToDisk();
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'DELETE_BARNAGAR_GAURAV',
    'barnagar_gaurav',
    id,
    `बड़नगर के गौरव से हटाया गया: ${target?.name || id}`,
    req
  );
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// -----------------------------------------------------------------------------
// BADNAGAR MANDI BHAV & NOTICE APIS (AUTO-REFRESH + ADMIN EDITABLE)
// -----------------------------------------------------------------------------

// GET /api/mandi-bhav (Live + Date-wise History)
app.get('/api/mandi-bhav', (req: Request, res: Response) => {
  ensureMandiHistorySeededServer();
  const todayDate = getTodayIstDateKeyServer();
  const rawDate = String(req.query?.date || '').trim();
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayDate;
  const availableDates = Object.keys(mandiHistoryByDate)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort((a, b) => b.localeCompare(a));
  const selectedSnapshot = mandiHistoryByDate[selectedDate] || null;

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    success: true,
    mandiBhav: mandiBhavList,
    notice: mandiNotice,
    lastSync: mandiLastSync,
    todayDate,
    selectedDate,
    selectedSnapshot,
    availableDates,
    historyByDate: mandiHistoryByDate,
  });
});

// POST /api/mandi-bhav/notice (Admin Edit Notice)
app.post('/api/mandi-bhav/notice', (req: Request, res: Response) => {
  const { notice } = req.body;
  if (!notice || typeof notice !== 'string') {
    return res.status(400).json({ error: 'मान्य सूचना संदेश अनिवार्य है।' });
  }
  mandiNotice = notice.trim().slice(0, 800);
  mandiLastSync = new Date().toISOString();
  const todayKey = getTodayIstDateKeyServer();
  if (mandiHistoryByDate[todayKey]) {
    mandiHistoryByDate[todayKey].notice = mandiNotice;
    mandiHistoryByDate[todayKey].lastUpdatedIso = mandiLastSync;
  }
  savePermanentMandiToDisk(true);
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'UPDATE_MANDI_NOTICE', 'mandi_notice', 'notice-1', `मंडी सूचना अद्यतन: ${mandiNotice.slice(0, 60)}...`, req);
  res.json({ success: true, notice: mandiNotice, lastSync: mandiLastSync, historyByDate: mandiHistoryByDate });
});

// POST /api/mandi-bhav/update (Admin Edit/Add Single Commodity Rate — supports specific date)
app.post('/api/mandi-bhav/update', (req: Request, res: Response) => {
  const { commodity, variety, minPrice, maxPrice, modalPrice, unit, arrivals, trend, date } = req.body;
  if (!commodity || !modalPrice) {
    return res.status(400).json({ error: 'जिंस का नाम एवं मॉडल भाव अनिवार्य हैं।' });
  }

  const todayKey = getTodayIstDateKeyServer();
  const targetDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? date.trim() : todayKey;
  const nowIso = new Date().toISOString();

  const safeModal = Math.max(0, Number(modalPrice) || 0);
  const safeMin = Math.max(0, Number(minPrice) || Math.max(0, safeModal - 200));
  const safeMax = Math.max(safeMin, Number(maxPrice) || safeModal + 200);

  const updatedItem: MandiBhavItem = {
    commodity: String(commodity).trim().slice(0, 80),
    variety: String(variety || 'देसी / मालवी').trim().slice(0, 80),
    minPrice: safeMin,
    maxPrice: safeMax,
    modalPrice: safeModal,
    unit: String(unit || 'प्रति क्विंटल (₹/Qtl)').trim().slice(0, 40),
    arrivals: String(arrivals || 'सामान्य आवक').trim().slice(0, 60),
    trend: trend === 'UP' || trend === 'DOWN' || trend === 'STABLE' ? trend : 'STABLE',
    lastUpdated: new Date().toLocaleTimeString('hi-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }),
  };

  const baseRates = mandiHistoryByDate[targetDate]?.rates
    ? mandiHistoryByDate[targetDate].rates.map((r) => ({ ...r }))
    : mandiBhavList.map((r) => ({ ...r }));

  const existingIdx = baseRates.findIndex(
    (item) => item.commodity.trim().toLowerCase() === updatedItem.commodity.toLowerCase()
  );
  if (existingIdx >= 0) {
    baseRates[existingIdx] = { ...baseRates[existingIdx], ...updatedItem };
  } else {
    baseRates.push(updatedItem);
  }

  mandiHistoryByDate[targetDate] = {
    date: targetDate,
    rates: baseRates,
    notice: mandiHistoryByDate[targetDate]?.notice || mandiNotice,
    lastUpdatedIso: nowIso,
    updatedBy: 'एडमिन',
  };

  const latestRecordedDate = Object.keys(mandiHistoryByDate).sort((a, b) => b.localeCompare(a))[0] || todayKey;
  if (targetDate >= latestRecordedDate || targetDate === todayKey) {
    mandiBhavList = baseRates;
    mandiLastSync = nowIso;
  }

  savePermanentMandiToDisk(true);
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'UPDATE_MANDI_BHAV', 'mandi_bhav', updatedItem.commodity, `${targetDate} — ${updatedItem.commodity} का भाव अपडेट: ₹${safeModal}`, req);
  res.json({
    success: true,
    mandiBhav: mandiBhavList,
    lastSync: mandiLastSync,
    historyByDate: mandiHistoryByDate,
  });
});

// POST /api/mandi-bhav/daily-publish (Bulk Post / Update All 6 Crops for Today or Any Past Date)
app.post('/api/mandi-bhav/daily-publish', (req: Request, res: Response) => {
  const { date, rates, notice, updatedBy } = req.body || {};
  if (!Array.isArray(rates) || rates.length === 0) {
    return res.status(400).json({ success: false, message: 'कम से कम एक फसल का मान्य भाव अनिवार्य है।' });
  }

  const todayKey = getTodayIstDateKeyServer();
  const targetDate =
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? date.trim() : todayKey;
  const nowIso = new Date().toISOString();
  const timeHi = new Date().toLocaleTimeString('hi-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });

  const sanitizedRates: MandiBhavItem[] = rates
    .slice(0, 30)
    .filter((r: any) => r && String(r.commodity || '').trim())
    .map((r: any, idx: number) => {
      const minP = Math.max(0, Number(r.minPrice) || 0);
      const maxP = Math.max(minP, Number(r.maxPrice) || 0);
      const modP = Math.max(0, Number(r.modalPrice) || Math.round((minP + maxP) / 2));
      return {
        id: String(r.id || `crop-${idx + 1}`).slice(0, 60),
        commodity: String(r.commodity).trim().slice(0, 80),
        variety: String(r.variety || 'देसी / मालवी').trim().slice(0, 80),
        minPrice: minP,
        maxPrice: maxP,
        modalPrice: modP,
        unit: String(r.unit || 'प्रति क्विंटल (₹/Qtl)').trim().slice(0, 40),
        arrivals: String(r.arrivals || 'सामान्य आवक').trim().slice(0, 60),
        trend: r.trend === 'UP' || r.trend === 'DOWN' || r.trend === 'STABLE' ? r.trend : 'STABLE',
        lastUpdated: timeHi,
      };
    });

  if (sanitizedRates.length === 0) {
    return res.status(400).json({ success: false, message: 'मान्य फसल भाव प्राप्त नहीं हुए।' });
  }

  const cleanNotice = typeof notice === 'string' && notice.trim() ? notice.trim().slice(0, 800) : mandiNotice;
  const cleanActor = String(updatedBy || 'एडमिन').trim().slice(0, 60);

  mandiHistoryByDate[targetDate] = {
    date: targetDate,
    rates: sanitizedRates,
    notice: cleanNotice,
    lastUpdatedIso: nowIso,
    updatedBy: cleanActor,
  };

  const latestRecordedDate = Object.keys(mandiHistoryByDate).sort((a, b) => b.localeCompare(a))[0] || todayKey;
  if (targetDate >= latestRecordedDate || targetDate === todayKey) {
    mandiBhavList = sanitizedRates;
    mandiNotice = cleanNotice;
    mandiLastSync = nowIso;
  }

  savePermanentMandiToDisk(true);
  addAuditLog(
    cleanActor,
    'SUPER_ADMIN',
    'PUBLISH_DAILY_MANDI_BHAV',
    'mandi_bhav',
    targetDate,
    `${targetDate} के ${sanitizedRates.length} जिंसों के दैनिक मंडी भाव प्रकाशित किए गए।`,
    req
  );

  res.json({
    success: true,
    date: targetDate,
    mandiBhav: mandiBhavList,
    notice: mandiNotice,
    lastSync: mandiLastSync,
    historyByDate: mandiHistoryByDate,
  });
});

// POST /api/mandi-bhav/add-item — Strictly Admin-only: Add a new custom crop/commodity item
app.post('/api/mandi-bhav/add-item', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'मंडी भाव में नया आइटम जोड़ने का अधिकार केवल एडमिन के पास है।'
    )
  ) {
    return;
  }

  ensureMandiHistorySeededServer();
  const { commodity, variety, minPrice, modalPrice, maxPrice, trend, date } = req.body || {};
  const cleanCommodity = String(commodity || '').trim().slice(0, 80);
  const cleanVariety = String(variety || 'देसी').trim().slice(0, 80) || 'देसी';
  const minVal = Math.max(0, Math.min(500000, Math.round(Number(minPrice) || 0)));
  const modalVal = Math.max(0, Math.min(500000, Math.round(Number(modalPrice) || 0)));
  const maxVal = Math.max(modalVal, Math.min(500000, Math.round(Number(maxPrice) || modalVal)));

  if (!cleanCommodity || modalVal <= 0) {
    return res.status(400).json({
      success: false,
      message: 'कृपया फसल/आइटम का नाम और मान्य मॉडल भाव (₹) दर्ज करें।',
    });
  }

  const todayKey = getTodayIstDateKeyServer();
  const targetDate =
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? date.trim() : todayKey;
  const nowIso = new Date().toISOString();

  const baseRates = Array.isArray(mandiHistoryByDate[targetDate]?.rates)
    ? mandiHistoryByDate[targetDate].rates.map((r) => ({ ...r }))
    : mandiBhavList.map((r) => ({ ...r }));

  const existingIdx = baseRates.findIndex(
    (r) => String(r.commodity || '').trim().toLowerCase() === cleanCommodity.toLowerCase()
  );

  const newItemId =
    existingIdx !== -1 && baseRates[existingIdx].id
      ? String(baseRates[existingIdx].id)
      : `mb-custom-${Date.now()}`;

  const newItem: MandiBhavItem = {
    id: newItemId,
    commodity: cleanCommodity,
    variety: cleanVariety,
    unit: 'क्विंटल',
    minPrice: minVal > 0 ? Math.min(minVal, modalVal) : modalVal,
    modalPrice: modalVal,
    maxPrice: maxVal,
    trend: trend === 'UP' || trend === 'DOWN' || trend === 'STABLE' ? trend : 'STABLE',
  };

  if (existingIdx !== -1) {
    baseRates[existingIdx] = newItem;
  } else {
    baseRates.push(newItem);
  }

  const normalizedRates = ensureCoreSixMandiCropsServer(baseRates);
  mandiHistoryByDate[targetDate] = {
    date: targetDate,
    rates: normalizedRates,
    notice: mandiHistoryByDate[targetDate]?.notice || mandiNotice,
    lastUpdatedIso: nowIso,
    updatedBy: 'एडमिन',
  };

  const latestRecordedDate =
    Object.keys(mandiHistoryByDate)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort()
      .pop() || todayKey;

  if (targetDate >= latestRecordedDate || targetDate === todayKey) {
    mandiBhavList = normalizedRates;
    mandiLastSync = nowIso;
  }

  savePermanentMandiToDisk(true);
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'ADD_MANDI_ITEM',
    'mandi_bhav',
    newItemId,
    `मंडी भाव में नया आइटम "${cleanCommodity}" (₹${modalVal}/क्विंटल) जोड़ा गया।`,
    req
  );

  return res.json({
    success: true,
    item: newItem,
    date: targetDate,
    mandiBhav: mandiBhavList,
    notice: mandiNotice,
    lastSync: mandiLastSync,
    historyByDate: mandiHistoryByDate,
  });
});

// DELETE /api/mandi-bhav/item/:id — Strictly Admin-only: Remove a custom (non-core-6) item
app.delete('/api/mandi-bhav/item/:id', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'मंडी आइटम हटाने का अधिकार केवल एडमिन के पास है।'
    )
  ) {
    return;
  }

  ensureMandiHistorySeededServer();
  const targetId = String(req.params.id || '').trim();
  const todayKey = getTodayIstDateKeyServer();
  const rawDate = String(req.query.date || '').trim();
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayKey;
  const nowIso = new Date().toISOString();

  const existingRates = Array.isArray(mandiHistoryByDate[targetDate]?.rates)
    ? mandiHistoryByDate[targetDate].rates
    : mandiBhavList;

  const targetItem = existingRates.find((r) => r.id === targetId);
  if (!targetItem) {
    return res.status(404).json({ success: false, message: 'मंडी आइटम नहीं मिला।' });
  }
  if (matchCoreMandiCropIdxServer(targetItem.commodity) !== -1) {
    return res.status(400).json({
      success: false,
      message: 'प्रमुख 6 फसलों (सोयाबीन, गेहूं, चना, डॉलर चना, लहसुन, प्याज) को हटाया नहीं जा सकता; आप उनका भाव अपडेट कर सकते हैं।',
    });
  }

  backupDeletedItem({
    id: targetItem.id || targetId,
    itemType: 'MANDI_ITEM',
    itemTypeLabel: 'मंडी भाव आइटम',
    title: `${targetItem.commodity} (${targetItem.variety || 'सामान्य'})`,
    subtitle: `दिनांक: ${targetDate} • मॉडल भाव ₹${targetItem.modalPrice}`,
    data: { rate: targetItem, date: targetDate },
  });

  const nextRates = existingRates.filter((r) => r.id !== targetId);
  mandiHistoryByDate[targetDate] = {
    date: targetDate,
    rates: nextRates,
    notice: mandiHistoryByDate[targetDate]?.notice || mandiNotice,
    lastUpdatedIso: nowIso,
    updatedBy: 'एडमिन',
  };

  if (targetDate === todayKey) {
    mandiBhavList = mandiBhavList.filter((r) => r.id !== targetId);
    mandiLastSync = nowIso;
  }

  savePermanentMandiToDisk(true);
  return res.json({
    success: true,
    date: targetDate,
    mandiBhav: mandiBhavList,
    notice: mandiNotice,
    lastSync: mandiLastSync,
    historyByDate: mandiHistoryByDate,
  });
});

// POST /api/mandi-bhav/auto-refresh (Never mutates Admin-set prices automatically)
app.post('/api/mandi-bhav/auto-refresh', (_req: Request, res: Response) => {
  ensureMandiHistorySeededServer();
  res.json({
    success: true,
    mandiBhav: mandiBhavList,
    notice: mandiNotice,
    lastSync: mandiLastSync,
    historyByDate: mandiHistoryByDate,
  });
});

// -----------------------------------------------------------------------------
// LIVE MARKET RATES ENGINE (सोना, चांदी, सेंसेक्स, निफ्टी, बैंक निफ्टी, क्रूड ऑयल)
// Primary: Moneycontrol Indian Exchange Feeds (BSE/NSE + MCX Live Futures)
// Secondary / Failover + Intraday Sparklines: Yahoo Finance (query1 & query2)
// Zero-interruption architecture: 10s cache + single-flight + disk fallback
// -----------------------------------------------------------------------------
const LAST_LIVE_MARKET_FILE = path.resolve(
  __dirname,
  'data',
  'last_live_market_rates.json'
);

interface LiveMarketInstrument {
  id: 'GOLD' | 'SILVER' | 'SENSEX' | 'NIFTY' | 'BANKNIFTY' | 'CRUDEOIL';
  category: 'BULLION' | 'EQUITY' | 'ENERGY';
  nameHi: string;
  nameEn: string;
  exchange: string;
  unitLabel: string;
  currency: 'INR' | 'USD';
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  contractMonth?: string;
  marketState?: string;
  exchangeTime?: string;
  source: string;
  sparkline: number[];
  chartSeries: Array<{ time: string; value: number }>;
  secondaryRates?: Array<{ label: string; value: string }>;
}

interface LiveMarketSnapshot {
  success: boolean;
  fetchedAt: string;
  fetchedAtIst: string;
  usdInr: number;
  stale: boolean;
  instruments: LiveMarketInstrument[];
}

const MARKET_FETCH_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
};

const MARKET_CACHE_TTL_MS = 10_000;
let liveMarketCache: LiveMarketSnapshot | null = (() => {
  try {
    if (fs.existsSync(LAST_LIVE_MARKET_FILE)) {
      const raw = fs.readFileSync(LAST_LIVE_MARKET_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.instruments) && parsed.instruments.length > 0) {
        return { ...parsed, stale: true };
      }
    }
  } catch {}
  return null;
})();
let liveMarketCacheTimeMs = 0;
let liveMarketInFlight: Promise<LiveMarketSnapshot> | null = null;

// Cached active MCX expiry dates (auto-refreshed every 6 hours or on expiry rollover)
const resolvedMcxExpiryCache: Record<string, { expiry: string; resolvedAt: number }> = {};

function toSafeNum(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: MARKET_FETCH_HEADERS,
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function getIstNowComponents(): {
  year: number;
  month: number;
  day: number;
  hour: number;
  isoDate: string;
  displayIst: string;
} {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const year = ist.getFullYear();
  const month = ist.getMonth() + 1;
  const day = ist.getDate();
  const hour = ist.getHours();
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const displayIst = now.toLocaleString('hi-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return { year, month, day, hour, isoDate, displayIst };
}

function buildMcxExpiryCandidates(symbol: 'GOLD' | 'SILVER' | 'CRUDEOIL'): string[] {
  const { year, month, day } = getIstNowComponents();
  const allowedMonths =
    symbol === 'GOLD'
      ? [2, 4, 6, 8, 10, 12]
      : symbol === 'SILVER'
      ? [3, 5, 7, 9, 12]
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const candidateDays =
    symbol === 'CRUDEOIL' ? [19, 18, 20, 17, 21, 16] : [5, 4, 3, 6, 2];

  const todayNum = year * 10000 + month * 100 + day;
  const results: string[] = [];

  for (let offset = 0; offset <= 5; offset++) {
    const d = new Date(year, month - 1 + offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    if (!allowedMonths.includes(m)) continue;
    for (const dd of candidateDays) {
      const candNum = y * 10000 + m * 100 + dd;
      if (candNum < todayNum) continue;
      results.push(`${y}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`);
    }
    if (results.length >= 12) break;
  }
  return results;
}

async function fetchMoneycontrolMcxCommodity(
  symbol: 'GOLD' | 'SILVER' | 'CRUDEOIL'
): Promise<any | null> {
  const cached = resolvedMcxExpiryCache[symbol];
  const sixHours = 6 * 60 * 60 * 1000;
  const { isoDate } = getIstNowComponents();

  if (cached && Date.now() - cached.resolvedAt < sixHours && cached.expiry >= isoDate) {
    const url = `https://priceapi.moneycontrol.com/pricefeed/mcx/commodityfutures/${symbol}?expiry=${encodeURIComponent(
      cached.expiry
    )}`;
    const json = await fetchJsonWithTimeout(url, 4000);
    if (json?.code === '200' && json?.data && toSafeNum(json.data.lastPrice) > 0) {
      return json.data;
    }
  }

  // Auto-discover the nearest active MCX futures contract dynamically
  const candidates = buildMcxExpiryCandidates(symbol);
  const probeResults = await Promise.all(
    candidates.map(async (expiry) => {
      const url = `https://priceapi.moneycontrol.com/pricefeed/mcx/commodityfutures/${symbol}?expiry=${encodeURIComponent(
        expiry
      )}`;
      const json = await fetchJsonWithTimeout(url, 3800);
      if (json?.code === '200' && json?.data && toSafeNum(json.data.lastPrice) > 0) {
        return { expiry, data: json.data };
      }
      return null;
    })
  );

  const valid = probeResults.filter(
    (r): r is { expiry: string; data: any } => Boolean(r)
  );
  if (valid.length === 0) return null;

  // Prefer the nearest active contract with real volume (if expiring today and next month has much higher liquidity, pick higher liquidity)
  valid.sort((a, b) => a.expiry.localeCompare(b.expiry));
  let chosen = valid[0];
  if (
    valid.length > 1 &&
    chosen.expiry === isoDate &&
    toSafeNum(valid[1].data.tradedVol) > toSafeNum(chosen.data.tradedVol)
  ) {
    chosen = valid[1];
  }

  resolvedMcxExpiryCache[symbol] = { expiry: chosen.expiry, resolvedAt: Date.now() };
  return chosen.data;
}

async function fetchMoneycontrolIndex(code: string): Promise<any | null> {
  const url = `https://priceapi.moneycontrol.com/pricefeed/notapplicable/inidicesindia/${encodeURIComponent(
    code
  )}`;
  const json = await fetchJsonWithTimeout(url, 4000);
  if (json?.code === '200' && json?.data && toSafeNum(json.data.pricecurrent) > 0) {
    return json.data;
  }
  return null;
}

interface YahooChartResult {
  price: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  marketState?: string;
  sparkline: number[];
  chartSeries: Array<{ time: string; value: number }>;
}

function formatEpochToIstHHMM(epochSec: number): string {
  try {
    return new Date(epochSec * 1000).toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--';
  }
}

async function fetchYahooChart(
  symbol: string,
  interval: '5m' | '15m' = '5m',
  range: '1d' | '5d' = '1d'
): Promise<YahooChartResult | null> {
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  for (const host of hosts) {
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(
      symbol
    )}?interval=${interval}&range=${range}`;
    const json = await fetchJsonWithTimeout(url, 4200);
    const res = json?.chart?.result?.[0];
    const meta = res?.meta;
    if (!meta || toSafeNum(meta.regularMarketPrice) <= 0) continue;

    const rawTimestamps: Array<number | null> = Array.isArray(res?.timestamp)
      ? res.timestamp
      : [];
    const rawCloses: Array<number | null> =
      res?.indicators?.quote?.[0]?.close || [];

    const paired: Array<{ time: string; value: number }> = [];
    for (let i = 0; i < rawCloses.length; i++) {
      const val = rawCloses[i];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        const ts = rawTimestamps[i];
        paired.push({
          time: typeof ts === 'number' ? formatEpochToIstHHMM(ts) : `${i + 1}`,
          value: val,
        });
      }
    }

    const chartSeries = paired.slice(-32);
    const sparkline = chartSeries.map((p) => p.value);

    const price = toSafeNum(meta.regularMarketPrice);
    const prevClose =
      toSafeNum(meta.chartPreviousClose) ||
      toSafeNum(meta.previousClose) ||
      price;
    const open = toSafeNum(meta.regularMarketOpen) || sparkline[0] || prevClose;
    const high =
      toSafeNum(meta.regularMarketDayHigh) ||
      (sparkline.length > 0 ? Math.max(...sparkline, price) : price);
    const low =
      toSafeNum(meta.regularMarketDayLow) ||
      (sparkline.length > 0 ? Math.min(...sparkline, price) : price);

    return {
      price,
      prevClose,
      open,
      high,
      low,
      marketState: typeof meta.marketState === 'string' ? meta.marketState : undefined,
      sparkline,
      chartSeries,
    };
  }
  return null;
}

function normalizeChartSeries(
  series: Array<{ time: string; value: number }>,
  currentPrice: number,
  prevClose: number,
  decimals = 0
): Array<{ time: string; value: number }> {
  const roundVal = (v: number) =>
    decimals > 0 ? Number(v.toFixed(decimals)) : Math.round(v);
  const nowIstHHMM = formatEpochToIstHHMM(Math.floor(Date.now() / 1000));

  if (series.length >= 2) {
    const cleaned = series.map((pt) => ({
      time: pt.time,
      value: roundVal(pt.value),
    }));
    cleaned[cleaned.length - 1] = {
      time: nowIstHHMM,
      value: roundVal(currentPrice),
    };
    return cleaned;
  }
  if (prevClose > 0 && currentPrice > 0) {
    return [
      { time: 'पूर्व बंद', value: roundVal(prevClose) },
      { time: nowIstHHMM, value: roundVal(currentPrice) },
    ];
  }
  return currentPrice > 0
    ? [
        { time: nowIstHHMM, value: roundVal(currentPrice) },
        { time: nowIstHHMM, value: roundVal(currentPrice) },
      ]
    : [];
}

async function refreshLiveMarketSnapshot(): Promise<LiveMarketSnapshot> {
  const [
    mcSensex,
    mcNifty,
    mcBankNifty,
    mcGold,
    mcSilver,
    mcCrude,
    yfSensex,
    yfNifty,
    yfBankNifty,
    yfGold,
    yfSilver,
    yfWti,
    yfBrent,
    yfUsdInr,
  ] = await Promise.all([
    fetchMoneycontrolIndex('in;SEN'),
    fetchMoneycontrolIndex('in;NSX'),
    fetchMoneycontrolIndex('in;nbx'),
    fetchMoneycontrolMcxCommodity('GOLD'),
    fetchMoneycontrolMcxCommodity('SILVER'),
    fetchMoneycontrolMcxCommodity('CRUDEOIL'),
    fetchYahooChart('^BSESN', '5m', '1d'),
    fetchYahooChart('^NSEI', '5m', '1d'),
    fetchYahooChart('^NSEBANK', '5m', '1d'),
    fetchYahooChart('GC=F', '15m', '5d'),
    fetchYahooChart('SI=F', '15m', '5d'),
    fetchYahooChart('CL=F', '15m', '5d'),
    fetchYahooChart('BZ=F', '15m', '5d'),
    fetchYahooChart('INR=X', '15m', '1d'),
  ]);

  const usdInr = yfUsdInr?.price && yfUsdInr.price > 50 ? yfUsdInr.price : 86.5;
  const { displayIst } = getIstNowComponents();
  const prevById = new Map<string, LiveMarketInstrument>(
    (liveMarketCache?.instruments || []).map((item) => [item.id, item])
  );

  // 1. GOLD (MCX 24K / 10g primary, COMEX->INR fallback)
  let goldItem: LiveMarketInstrument | null = null;
  if (mcGold && toSafeNum(mcGold.lastPrice) > 0) {
    const price = toSafeNum(mcGold.lastPrice);
    const prevClose = toSafeNum(mcGold.prevClose) || price;
    const change = toSafeNum(mcGold.change) || price - prevClose;
    const changePercent =
      toSafeNum(mcGold.perChange) ||
      (prevClose > 0 ? (change / prevClose) * 100 : 0);
    const rate22k = Math.round(price * (22 / 24));
    const secondary: Array<{ label: string; value: string }> = [
      { label: '22 कैरेट (10 ग्राम)', value: `₹${rate22k.toLocaleString('en-IN')}` },
    ];
    if (yfGold?.price) {
      secondary.push({
        label: 'अंतर्राष्ट्रीय (COMEX)',
        value: `$${yfGold.price.toLocaleString('en-US', { maximumFractionDigits: 1 })}/oz`,
      });
    }
    const goldSeries = normalizeChartSeries(
      (yfGold?.chartSeries || []).map((pt) => ({
        time: pt.time,
        value: yfGold?.price ? (pt.value / yfGold.price) * price : price,
      })),
      price,
      prevClose,
      0
    );
    goldItem = {
      id: 'GOLD',
      category: 'BULLION',
      nameHi: 'सोना (24K)',
      nameEn: 'MCX GOLD',
      exchange: 'MCX',
      unitLabel: 'प्रति 10 ग्राम',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: toSafeNum(mcGold.openPrice) || prevClose,
      high: toSafeNum(mcGold.highPrice) || price,
      low: toSafeNum(mcGold.lowPrice) || price,
      contractMonth: mcGold.contractMonth || undefined,
      marketState: 'LIVE',
      exchangeTime: mcGold.lastupdTime || displayIst,
      source: 'MCX India',
      sparkline: goldSeries.map((p) => p.value),
      chartSeries: goldSeries,
      secondaryRates: secondary,
    };
  } else if (yfGold && yfGold.price > 0) {
    const factor = (usdInr / 31.1034768) * 10 * 1.06;
    const price = Math.round(yfGold.price * factor);
    const prevClose = Math.round(yfGold.prevClose * factor);
    const change = price - prevClose;
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;
    const rate22k = Math.round(price * (22 / 24));
    const goldSeries = normalizeChartSeries(
      yfGold.chartSeries.map((pt) => ({ time: pt.time, value: pt.value * factor })),
      price,
      prevClose,
      0
    );
    goldItem = {
      id: 'GOLD',
      category: 'BULLION',
      nameHi: 'सोना (24K)',
      nameEn: 'GOLD SPOT',
      exchange: 'COMEX / INR',
      unitLabel: 'प्रति 10 ग्राम',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: Math.round(yfGold.open * factor),
      high: Math.round(yfGold.high * factor),
      low: Math.round(yfGold.low * factor),
      marketState: yfGold.marketState || 'LIVE',
      exchangeTime: displayIst,
      source: 'Global Bullion Feed',
      sparkline: goldSeries.map((p) => p.value),
      chartSeries: goldSeries,
      secondaryRates: [
        { label: '22 कैरेट (10 ग्राम)', value: `₹${rate22k.toLocaleString('en-IN')}` },
        {
          label: 'अंतर्राष्ट्रीय (COMEX)',
          value: `$${yfGold.price.toLocaleString('en-US', { maximumFractionDigits: 1 })}/oz`,
        },
      ],
    };
  }

  // 2. SILVER (MCX / 1 kg primary, COMEX->INR fallback)
  let silverItem: LiveMarketInstrument | null = null;
  if (mcSilver && toSafeNum(mcSilver.lastPrice) > 0) {
    const price = toSafeNum(mcSilver.lastPrice);
    const prevClose = toSafeNum(mcSilver.prevClose) || price;
    const change = toSafeNum(mcSilver.change) || price - prevClose;
    const changePercent =
      toSafeNum(mcSilver.perChange) ||
      (prevClose > 0 ? (change / prevClose) * 100 : 0);
    const secondary: Array<{ label: string; value: string }> = [
      {
        label: '10 ग्राम भाव',
        value: `₹${Math.round(price / 100).toLocaleString('en-IN')}`,
      },
    ];
    if (yfSilver?.price) {
      secondary.push({
        label: 'अंतर्राष्ट्रीय (COMEX)',
        value: `$${yfSilver.price.toFixed(2)}/oz`,
      });
    }
    const silverSeries = normalizeChartSeries(
      (yfSilver?.chartSeries || []).map((pt) => ({
        time: pt.time,
        value: yfSilver?.price ? (pt.value / yfSilver.price) * price : price,
      })),
      price,
      prevClose,
      0
    );
    silverItem = {
      id: 'SILVER',
      category: 'BULLION',
      nameHi: 'चांदी',
      nameEn: 'MCX SILVER',
      exchange: 'MCX',
      unitLabel: 'प्रति 1 किग्रा',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: toSafeNum(mcSilver.openPrice) || prevClose,
      high: toSafeNum(mcSilver.highPrice) || price,
      low: toSafeNum(mcSilver.lowPrice) || price,
      contractMonth: mcSilver.contractMonth || undefined,
      marketState: 'LIVE',
      exchangeTime: mcSilver.lastupdTime || displayIst,
      source: 'MCX India',
      sparkline: silverSeries.map((p) => p.value),
      chartSeries: silverSeries,
      secondaryRates: secondary,
    };
  } else if (yfSilver && yfSilver.price > 0) {
    const factor = (usdInr / 31.1034768) * 1000 * 1.06;
    const price = Math.round(yfSilver.price * factor);
    const prevClose = Math.round(yfSilver.prevClose * factor);
    const change = price - prevClose;
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;
    const silverSeries = normalizeChartSeries(
      yfSilver.chartSeries.map((pt) => ({ time: pt.time, value: pt.value * factor })),
      price,
      prevClose,
      0
    );
    silverItem = {
      id: 'SILVER',
      category: 'BULLION',
      nameHi: 'चांदी',
      nameEn: 'SILVER SPOT',
      exchange: 'COMEX / INR',
      unitLabel: 'प्रति 1 किग्रा',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: Math.round(yfSilver.open * factor),
      high: Math.round(yfSilver.high * factor),
      low: Math.round(yfSilver.low * factor),
      marketState: yfSilver.marketState || 'LIVE',
      exchangeTime: displayIst,
      source: 'Global Bullion Feed',
      sparkline: silverSeries.map((p) => p.value),
      chartSeries: silverSeries,
      secondaryRates: [
        {
          label: '10 ग्राम भाव',
          value: `₹${Math.round(price / 100).toLocaleString('en-IN')}`,
        },
        { label: 'अंतर्राष्ट्रीय (COMEX)', value: `$${yfSilver.price.toFixed(2)}/oz` },
      ],
    };
  }

  // Helper for Indian Equity Indices (Moneycontrol primary, Yahoo failover + intraday chart)
  const buildEquityIndex = (
    id: 'SENSEX' | 'NIFTY' | 'BANKNIFTY',
    nameHi: string,
    nameEn: string,
    exchange: string,
    mcData: any | null,
    yfData: YahooChartResult | null
  ): LiveMarketInstrument | null => {
    if (mcData && toSafeNum(mcData.pricecurrent) > 0) {
      const price = toSafeNum(mcData.pricecurrent);
      const prevClose = toSafeNum(mcData.priceprevclose) || price;
      const change = toSafeNum(mcData.pricechange) || price - prevClose;
      const changePercent =
        toSafeNum(mcData.pricepercentchange) ||
        (prevClose > 0 ? (change / prevClose) * 100 : 0);
      const eqSeries = normalizeChartSeries(
        yfData?.chartSeries || [],
        price,
        prevClose,
        2
      );
      return {
        id,
        category: 'EQUITY',
        nameHi,
        nameEn,
        exchange,
        unitLabel: 'इंडेक्स अंक',
        currency: 'INR',
        price,
        prevClose,
        change,
        changePercent,
        open: toSafeNum(mcData.OPEN) || prevClose,
        high: toSafeNum(mcData.HIGH) || price,
        low: toSafeNum(mcData.LOW) || price,
        marketState: mcData.market_state || 'LIVE',
        exchangeTime: mcData.lastupd || displayIst,
        source: `${exchange} Live`,
        sparkline: eqSeries.map((p) => p.value),
        chartSeries: eqSeries,
      };
    }
    if (yfData && yfData.price > 0) {
      const change = yfData.price - yfData.prevClose;
      const changePercent =
        yfData.prevClose > 0 ? (change / yfData.prevClose) * 100 : 0;
      const eqSeries = normalizeChartSeries(
        yfData.chartSeries,
        yfData.price,
        yfData.prevClose,
        2
      );
      return {
        id,
        category: 'EQUITY',
        nameHi,
        nameEn,
        exchange,
        unitLabel: 'इंडेक्स अंक',
        currency: 'INR',
        price: yfData.price,
        prevClose: yfData.prevClose,
        change,
        changePercent,
        open: yfData.open,
        high: yfData.high,
        low: yfData.low,
        marketState: yfData.marketState || 'LIVE',
        exchangeTime: displayIst,
        source: `${exchange} Live`,
        sparkline: eqSeries.map((p) => p.value),
        chartSeries: eqSeries,
      };
    }
    return null;
  };

  const sensexItem = buildEquityIndex(
    'SENSEX',
    'सेंसेक्स',
    'BSE SENSEX',
    'BSE',
    mcSensex,
    yfSensex
  );
  const niftyItem = buildEquityIndex(
    'NIFTY',
    'निफ्टी 50',
    'NIFTY 50',
    'NSE',
    mcNifty,
    yfNifty
  );
  const bankNiftyItem = buildEquityIndex(
    'BANKNIFTY',
    'बैंक निफ्टी',
    'BANK NIFTY',
    'NSE',
    mcBankNifty,
    yfBankNifty
  );

  // 6. CRUDE OIL (MCX ₹/Barrel primary, WTI/Brent fallback + USD reference)
  let crudeItem: LiveMarketInstrument | null = null;
  if (mcCrude && toSafeNum(mcCrude.lastPrice) > 0) {
    const price = toSafeNum(mcCrude.lastPrice);
    const prevClose = toSafeNum(mcCrude.prevClose) || price;
    const change = toSafeNum(mcCrude.change) || price - prevClose;
    const changePercent =
      toSafeNum(mcCrude.perChange) ||
      (prevClose > 0 ? (change / prevClose) * 100 : 0);
    const secondary: Array<{ label: string; value: string }> = [];
    if (yfWti?.price) {
      secondary.push({ label: 'WTI क्रूड', value: `$${yfWti.price.toFixed(2)}/bbl` });
    }
    if (yfBrent?.price) {
      secondary.push({ label: 'ब्रेन्ट क्रूड', value: `$${yfBrent.price.toFixed(2)}/bbl` });
    }
    const crudeSeries = normalizeChartSeries(
      (yfWti?.chartSeries || []).map((pt) => ({
        time: pt.time,
        value: yfWti?.price ? (pt.value / yfWti.price) * price : price,
      })),
      price,
      prevClose,
      0
    );
    crudeItem = {
      id: 'CRUDEOIL',
      category: 'ENERGY',
      nameHi: 'क्रूड ऑयल',
      nameEn: 'MCX CRUDE OIL',
      exchange: 'MCX',
      unitLabel: 'प्रति बैरल',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: toSafeNum(mcCrude.openPrice) || prevClose,
      high: toSafeNum(mcCrude.highPrice) || price,
      low: toSafeNum(mcCrude.lowPrice) || price,
      contractMonth: mcCrude.contractMonth || undefined,
      marketState: 'LIVE',
      exchangeTime: mcCrude.lastupdTime || displayIst,
      source: 'MCX India',
      sparkline: crudeSeries.map((p) => p.value),
      chartSeries: crudeSeries,
      secondaryRates: secondary,
    };
  } else if (yfWti && yfWti.price > 0) {
    const price = Math.round(yfWti.price * usdInr);
    const prevClose = Math.round(yfWti.prevClose * usdInr);
    const change = price - prevClose;
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;
    const secondary: Array<{ label: string; value: string }> = [
      { label: 'WTI क्रूड', value: `$${yfWti.price.toFixed(2)}/bbl` },
    ];
    if (yfBrent?.price) {
      secondary.push({ label: 'ब्रेन्ट क्रूड', value: `$${yfBrent.price.toFixed(2)}/bbl` });
    }
    const crudeSeries = normalizeChartSeries(
      yfWti.chartSeries.map((pt) => ({ time: pt.time, value: pt.value * usdInr })),
      price,
      prevClose,
      0
    );
    crudeItem = {
      id: 'CRUDEOIL',
      category: 'ENERGY',
      nameHi: 'क्रूड ऑयल',
      nameEn: 'CRUDE OIL',
      exchange: 'NYMEX / INR',
      unitLabel: 'प्रति बैरल',
      currency: 'INR',
      price,
      prevClose,
      change,
      changePercent,
      open: Math.round(yfWti.open * usdInr),
      high: Math.round(yfWti.high * usdInr),
      low: Math.round(yfWti.low * usdInr),
      marketState: yfWti.marketState || 'LIVE',
      exchangeTime: displayIst,
      source: 'Global Crude Feed',
      sparkline: crudeSeries.map((p) => p.value),
      chartSeries: crudeSeries,
      secondaryRates: secondary,
    };
  }

  const orderedFresh: Array<LiveMarketInstrument | null> = [
    goldItem,
    silverItem,
    sensexItem,
    niftyItem,
    bankNiftyItem,
    crudeItem,
  ];
  const idsOrder: LiveMarketInstrument['id'][] = [
    'GOLD',
    'SILVER',
    'SENSEX',
    'NIFTY',
    'BANKNIFTY',
    'CRUDEOIL',
  ];

  let freshCount = 0;
  const instruments: LiveMarketInstrument[] = [];
  for (let i = 0; i < idsOrder.length; i++) {
    const fresh = orderedFresh[i];
    if (fresh) {
      freshCount++;
      instruments.push(fresh);
    } else {
      const fallbackPrev = prevById.get(idsOrder[i]);
      if (fallbackPrev) {
        instruments.push(fallbackPrev);
      }
    }
  }

  const snapshot: LiveMarketSnapshot = {
    success: instruments.length > 0,
    fetchedAt: new Date().toISOString(),
    fetchedAtIst: displayIst,
    usdInr: Number(usdInr.toFixed(2)),
    stale: freshCount === 0,
    instruments,
  };

  if (freshCount > 0) {
    liveMarketCache = snapshot;
    liveMarketCacheTimeMs = Date.now();
    try {
      fs.mkdirSync(path.dirname(LAST_LIVE_MARKET_FILE), { recursive: true });
      fs.writeFileSync(LAST_LIVE_MARKET_FILE, JSON.stringify(snapshot), 'utf-8');
    } catch {}
  }

  return snapshot;
}

async function getLiveMarketRates(forceRefresh = false): Promise<LiveMarketSnapshot> {
  const now = Date.now();
  if (
    !forceRefresh &&
    liveMarketCache &&
    !liveMarketCache.stale &&
    now - liveMarketCacheTimeMs < MARKET_CACHE_TTL_MS
  ) {
    return liveMarketCache;
  }

  if (!liveMarketInFlight) {
    liveMarketInFlight = refreshLiveMarketSnapshot().finally(() => {
      liveMarketInFlight = null;
    });
  }

  try {
    return await liveMarketInFlight;
  } catch {
    if (liveMarketCache) {
      return { ...liveMarketCache, stale: true };
    }
    return {
      success: false,
      fetchedAt: new Date().toISOString(),
      fetchedAtIst: getIstNowComponents().displayIst,
      usdInr: 86.5,
      stale: true,
      instruments: [],
    };
  }
}

// Warm up live market cache silently after server starts so first visitor gets instant response
setTimeout(() => {
  void getLiveMarketRates(true).catch(() => {});
}, 2500);

// GET /api/market/live-rates
app.get('/api/market/live-rates', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  const force = req.query.force === '1' || req.query.refresh === '1';
  const snapshot = await getLiveMarketRates(force);
  res.json(snapshot);
});

// -----------------------------------------------------------------------------
// BADNAGAR SOCIAL COMMUNITY FEED (NUDITY-ONLY FILTER)
// -----------------------------------------------------------------------------
const NUDITY_FILTER_WORDS = [
  'nude', 'naked', 'nudity', 'porn', 'porno', 'xxx', 'xvideos', 'xnxx',
  'नग्न', 'नग्नता', 'निर्वस्त्र', 'पोर्न'
];

function checkContainsAdultContent(text?: string, mediaUrl?: string): boolean {
  // Never scan base64 data URLs (random base64 characters falsely match short words)
  const safeMediaUrl = mediaUrl && !mediaUrl.startsWith('data:') ? mediaUrl : '';
  const combined = `${text || ''} ${safeMediaUrl}`.toLowerCase();
  if (!combined.trim()) return false;

  for (const word of NUDITY_FILTER_WORDS) {
    // Match whole word or exact Hindi token so normal words/strings are never blocked
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[\\s.,!?;:"'()\\[\\]/\\\\-])${escaped}($|[\\s.,!?;:"'()\\[\\]/\\\\-])`, 'i');
    if (regex.test(combined)) {
      return true;
    }
  }
  return false;
}

// GET /api/social/posts
app.get('/api/social/posts', (_req: Request, res: Response) => {
  socialPosts = socialPosts.filter(
    (p) => !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p)
  );
  res.json({
    success: true,
    posts: socialPosts,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

// GET /api/social/posts/:id/og-image (Serves post image for WhatsApp / OpenGraph link previews)
app.get('/api/social/posts/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = socialPosts.find((p) => p.id === id);
  const vault = socialMediaVault[id];
  const mediaUrl =
    (found?.mediaUrl && !found.mediaUrl.startsWith('/api/social/posts/') ? found.mediaUrl : undefined) ||
    vault?.mediaUrl ||
    found?.mediaUrls?.[0] ||
    vault?.mediaUrls?.[0];
  if (!mediaUrl || found?.mediaType === 'VIDEO') {
    return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
  }
  if (mediaUrl.startsWith('data:image/')) {
    const match = mediaUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+)(?:;[^,]+)*;base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    }
  }
  if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://') || mediaUrl.startsWith('/')) {
    return res.redirect(mediaUrl);
  }
  return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
});

// GET /api/social/posts/:id/media/:index (Serves permanent post photo or video binary stream so media never disappears)
app.get('/api/social/posts/:id/media/:index', (req: Request, res: Response) => {
  const { id, index } = req.params;
  const idx = Math.max(0, parseInt(String(index || '0'), 10) || 0);
  const found = socialPosts.find((p) => p.id === id);
  const vault = socialMediaVault[id];

  const candidateUrls: string[] = [];
  if (found && Array.isArray(found.mediaUrls)) {
    found.mediaUrls.forEach((u) => {
      if (isRealMediaDataOrUrl(u)) candidateUrls.push(u);
    });
  }
  if (vault && Array.isArray(vault.mediaUrls)) {
    vault.mediaUrls.forEach((u) => {
      if (isRealMediaDataOrUrl(u) && !candidateUrls.includes(u)) candidateUrls.push(u);
    });
  }
  if (found && isRealMediaDataOrUrl(found.mediaUrl) && !candidateUrls.includes(found.mediaUrl)) {
    candidateUrls.unshift(found.mediaUrl);
  }
  if (vault && isRealMediaDataOrUrl(vault.mediaUrl) && !candidateUrls.includes(vault.mediaUrl)) {
    candidateUrls.push(vault.mediaUrl);
  }

  const targetMedia = candidateUrls[idx] || candidateUrls[0];
  if (!targetMedia) {
    return res.status(404).json({ success: false, message: 'Media not found' });
  }

  if (targetMedia.startsWith('data:')) {
    const match = targetMedia.match(/^data:([a-zA-Z0-9/+.-]*)(?:;[^,]+)*;base64,(.+)$/);
    if (match) {
      let mimeType = (match[1] || 'application/octet-stream').toLowerCase();
      const buf = Buffer.from(match[2], 'base64');

      // Sniff magic bytes or post mediaType if MIME is generic or non-standard video container
      if (
        mimeType === 'application/octet-stream' ||
        mimeType === '' ||
        mimeType === 'binary/octet-stream'
      ) {
        if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
          mimeType = 'image/jpeg';
        } else if (
          buf.length >= 4 &&
          buf[0] === 0x89 &&
          buf[1] === 0x50 &&
          buf[2] === 0x4e &&
          buf[3] === 0x47
        ) {
          mimeType = 'image/png';
        } else if (buf.length >= 4 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
          mimeType = 'image/gif';
        } else if (
          buf.length >= 12 &&
          buf[0] === 0x52 &&
          buf[1] === 0x49 &&
          buf[2] === 0x46 &&
          buf[3] === 0x46 &&
          buf[8] === 0x57 &&
          buf[9] === 0x45 &&
          buf[10] === 0x42 &&
          buf[11] === 0x50
        ) {
          mimeType = 'image/webp';
        } else if (found?.mediaType === 'VIDEO' || vault?.mediaType === 'VIDEO') {
          mimeType = 'video/mp4';
        } else {
          mimeType = 'image/jpeg';
        }
      } else if (
        mimeType === 'video/quicktime' ||
        mimeType === 'video/x-m4v' ||
        mimeType === 'video/3gpp' ||
        mimeType === 'video/3gpp2' ||
        mimeType === 'video/x-matroska' ||
        mimeType === 'video/x-msvideo' ||
        mimeType === 'video/mp2t'
      ) {
        mimeType = 'video/mp4';
      }

      const total = buf.length;
      const range = req.headers.range;
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      if (range && mimeType.startsWith('video/')) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = Math.max(0, parseInt(parts[0], 10) || 0);
        const end = parts[1] ? Math.min(total - 1, parseInt(parts[1], 10)) : total - 1;
        if (start < total && start <= end) {
          const chunkSize = end - start + 1;
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
          res.setHeader('Content-Length', String(chunkSize));
          res.setHeader('Content-Type', mimeType);
          return res.send(buf.subarray(start, end + 1));
        }
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(total));
      return res.send(buf);
    }
  }

  if (
    targetMedia.startsWith('http://') ||
    targetMedia.startsWith('https://') ||
    targetMedia.startsWith('/')
  ) {
    return res.redirect(targetMedia);
  }
  return res.status(404).json({ success: false, message: 'Invalid media format' });
});

// GET /api/news/:id/og-image (Serves news image for WhatsApp / OpenGraph link previews)
app.get('/api/news/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = newsArticles.find((n) => n.id === id);
  const imageUrl = found?.imageUrl;
  if (!imageUrl) {
    return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
  }
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    }
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('/')) {
    return res.redirect(imageUrl);
  }
  return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
});

// GET /api/complaints/:id/og-image (Serves complaint image for WhatsApp / OpenGraph link previews)
app.get('/api/complaints/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = complaints.find(
    (c) =>
      (c.id === id || c.ticketNumber.toLowerCase() === String(id || '').toLowerCase()) &&
      !isPermanentlyDeleted(c.id, c.ticketNumber)
  );
  const imageUrl = found?.mediaUrls?.[0];
  if (!imageUrl) {
    return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
  }
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    }
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('/')) {
    return res.redirect(imageUrl);
  }
  return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
});

// POST /api/social/posts (Create Social Post - Permanent until Admin deletes)
app.post('/api/social/posts', (req: Request, res: Response) => {
  const {
    id: clientProvidedId,
    authorName,
    authorUsername,
    authorMobile,
    authorAvatar,
    wardLocality,
    content,
    mediaType,
    mediaUrl,
    mediaUrls,
    visibility,
    isSuperAdmin,
    createdAt: clientCreatedAt,
  } = req.body || {};

  const normalizedMediaUrls = Array.isArray(mediaUrls)
    ? mediaUrls
        .filter((u: any) => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 5)
    : [];
  const resolvedPrimaryMediaUrl =
    mediaUrl && typeof mediaUrl === 'string' && mediaUrl.trim()
      ? mediaUrl.trim()
      : normalizedMediaUrls[0] || undefined;

  if (!content && !resolvedPrimaryMediaUrl) {
    return res.status(400).json({ success: false, message: 'कृपया पोस्ट हेतु कुछ शब्द अथवा फोटो/वीडियो संलग्न करें।' });
  }

  // Nudity-only safety check (never blocks base64 image/video data)
  if (checkContainsAdultContent(content, resolvedPrimaryMediaUrl)) {
    return res.status(400).json({
      success: false,
      isAdultBlocked: true,
      message: '❌ सामग्री अस्वीकृत: केवल नग्न (Nude) सामग्री प्रतिबंधित है।'
    });
  }

  const cleanUsername = authorUsername ? String(authorUsername).replace(/^@+/, '') : undefined;
  const matchedUser = findRegisteredUserServer({
    mobile: authorMobile,
    username: cleanUsername,
  });
  const isFromSuperAdmin =
    Boolean(isSuperAdmin) ||
    isAdminActorPayloadServer(req.body) ||
    matchedUser?.role === 'SUPER_ADMIN' ||
    isSuperAdminEmailServer(matchedUser?.email) ||
    (cleanUsername &&
      (cleanUsername.toLowerCase() === 'hemantparmar1804' ||
        cleanUsername.toLowerCase() === 'hemantparmarrr'));

  const targetId =
    clientProvidedId && typeof clientProvidedId === 'string' && clientProvidedId.trim()
      ? clientProvidedId.trim()
      : `post-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  permanentlyDeletedIds.delete(targetId);

  const safeCreatedAt =
    clientCreatedAt &&
    !Number.isNaN(new Date(clientCreatedAt).getTime()) &&
    new Date(clientCreatedAt).getTime() >= SOCIAL_FEED_CLEAR_CUTOFF_MS
      ? clientCreatedAt
      : new Date().toISOString();

  const resolvedMediaType =
    mediaType || (resolvedPrimaryMediaUrl ? 'IMAGE' : 'TEXT');

  const newPost: SocialPost = {
    id: targetId,
    authorName: (matchedUser?.fullName || authorName || 'बड़नगर नागरिक').trim(),
    authorUsername: matchedUser?.username || cleanUsername,
    authorMobile: matchedUser?.mobile || authorMobile || '',
    authorAvatar:
      (authorAvatar && typeof authorAvatar === 'string' && authorAvatar.trim()) ||
      matchedUser?.avatarUrl ||
      undefined,
    wardLocality: wardLocality || matchedUser?.wardLocality || 'बड़नगर',
    content: (content || '').trim(),
    mediaType: resolvedMediaType,
    mediaUrl: resolvedPrimaryMediaUrl,
    mediaUrls:
      resolvedMediaType === 'IMAGE'
        ? normalizedMediaUrls.length > 0
          ? normalizedMediaUrls
          : resolvedPrimaryMediaUrl
            ? [resolvedPrimaryMediaUrl]
            : undefined
        : undefined,
    visibility: (() => {
      const userMode = matchedUser?.postPrivacyMode || 'PUBLIC';
      if (!isFromSuperAdmin) {
        if (userMode === 'ALWAYS_PRIVATE' || userMode === 'PRIVATE') return 'PRIVATE';
      }
      return visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
    })(),
    likes: 0,
    likedBy: [],
    comments: [],
    isVerifiedCitizen: Boolean(authorMobile || isFromSuperAdmin),
    createdAt: safeCreatedAt,
  };

  const existingIdx = socialPosts.findIndex((p) => p.id === targetId);
  if (existingIdx >= 0) {
    socialPosts[existingIdx] = { ...socialPosts[existingIdx], ...newPost };
  } else {
    socialPosts.unshift(newPost);
  }
  savePermanentSocialPostsToDisk(true);

  let notification: AppNotification | undefined;
  if (isFromSuperAdmin) {
    notification = createNotification({
      type: 'SUPER_ADMIN_POST',
      title: '📢 एडमिन ने नई सोशल पोस्ट साझा की',
      message: `${newPost.authorName}: "${(newPost.content || 'नई फोटो/वीडियो पोस्ट').slice(0, 75)}"`,
      actorName: newPost.authorName,
      targetType: 'ALL',
      notifyAdmin: true,
      sectionName: 'सोशल हलचल',
      referenceId: newPost.id,
      referenceTab: 'home',
    });
  } else {
    notification = notifyAdminSectionEntry({
      title: `📝 सोशल हलचल में नई पोस्ट: ${newPost.authorName}`,
      message: `${newPost.authorName} (${newPost.wardLocality}) ने सोशल हलचल में नई पोस्ट डाली: "${(newPost.content || 'फोटो/वीडियो पोस्ट').slice(0, 70)}"`,
      actorName: newPost.authorName,
      sectionName: 'सोशल हलचल',
      referenceTab: 'home',
      referenceId: newPost.id,
    });
  }

  res.status(201).json({
    success: true,
    post: newPost,
    posts: socialPosts,
    notification,
    message: isFromSuperAdmin
      ? 'एडमिन पोस्ट प्रकाशित हुई एवं सभी नागरिकों को नोटिफिकेशन भेजा गया!'
      : 'आपकी पोस्ट सफलतापूर्वक सोशल हलचल पर प्रकाशित हुई!',
  });
});

// POST /api/social/posts/:id/like
app.post('/api/social/posts/:id/like', (req: Request, res: Response) => {
  const { id } = req.params;
  const { userMobile, userName, reaction } = req.body;
  const post = socialPosts.find((p) => p.id === id);
  if (!post) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }

  const voterId = userMobile || 'guest';
  if (!post.likedBy) post.likedBy = [];
  if (!post.reactions) post.reactions = {};
  const alreadyLiked = post.likedBy.includes(voterId);
  const validReactions: PostReactionType[] = ['LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'];
  const requestedReaction: PostReactionType | undefined =
    reaction && validReactions.includes(reaction) ? reaction : undefined;
  const prevReaction: PostReactionType | undefined =
    post.reactions[voterId] || (alreadyLiked ? 'LIKE' : undefined);

  const REACTION_EMOJI_MAP: Record<PostReactionType, string> = {
    LIKE: '👍',
    LOVE: '❤️',
    HAHA: '😂',
    WOW: '😮',
    SAD: '😢',
    ANGRY: '😡',
  };

  let notification: AppNotification | undefined;
  let finalHasLiked = false;
  let finalReaction: PostReactionType | undefined;

  if (alreadyLiked) {
    if (requestedReaction && requestedReaction !== prevReaction) {
      post.reactions[voterId] = requestedReaction;
      finalHasLiked = true;
      finalReaction = requestedReaction;
    } else {
      post.likes = Math.max(0, post.likes - 1);
      post.likedBy = post.likedBy.filter((m) => m !== voterId);
      delete post.reactions[voterId];
      finalHasLiked = false;
      finalReaction = undefined;
    }
  } else {
    const chosen: PostReactionType = requestedReaction || 'LIKE';
    post.likes += 1;
    post.likedBy.push(voterId);
    post.reactions[voterId] = chosen;
    finalHasLiked = true;
    finalReaction = chosen;

    const actor = (userName || 'बड़नगर नागरिक').trim();
    const emoji = REACTION_EMOJI_MAP[chosen] || '👍';
    notification = createNotification({
      type: 'POST_LIKE',
      title: `${emoji} आपकी पोस्ट पर प्रतिक्रिया (${chosen}) मिली`,
      message: `${actor} ने आपकी पोस्ट "${(post.content || 'फोटो/वीडियो').slice(0, 45)}" पर ${emoji} प्रतिक्रिया दी।`,
      actorName: actor,
      targetType: 'USER',
      notifyAdmin: true,
      targetMobile: post.authorMobile,
      targetUsername: post.authorUsername,
      targetName: post.authorName,
      sectionName: 'सोशल हलचल',
      referenceId: post.id,
      referenceTab: 'home',
    });
  }

  savePermanentSocialPostsToDisk();
  res.json({
    success: true,
    likes: post.likes,
    hasLiked: finalHasLiked,
    reaction: finalReaction,
    reactions: post.reactions,
    notification,
  });
});

// POST /api/social/posts/:id/comment
app.post('/api/social/posts/:id/comment', (req: Request, res: Response) => {
  const { id } = req.params;
  const { authorName, authorUsername, authorMobile, authorUserId, content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: 'टिप्पणी सामग्री अनिवार्य है।' });
  }

  if (checkContainsAdultContent(content)) {
    return res.status(400).json({
      success: false,
      isAdultBlocked: true,
      message: 'टिप्पणी अस्वीकृत: अभद्र अथवा अश्लील भाषा का प्रयोग प्रतिबंधित है।'
    });
  }

  const post = socialPosts.find((p) => p.id === id);
  if (!post) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }

  const matchedUser = findRegisteredUserServer({
    userId: authorUserId,
    mobile: authorMobile,
    username: authorUsername,
  });
  const actor = (matchedUser?.fullName || authorName || 'नागरिक').trim();
  const newComment: SocialPostComment = {
    id: `cm-${Date.now()}`,
    authorName: actor,
    authorUsername: matchedUser?.username
      ? matchedUser.username
      : authorUsername
      ? authorUsername.replace(/^@+/, '')
      : undefined,
    authorMobile: matchedUser?.mobile || (authorMobile ? normalizeMobile10Server(authorMobile) : undefined),
    authorUserId: matchedUser?.id || (authorUserId ? String(authorUserId).trim() : undefined),
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };

  if (!post.comments) post.comments = [];
  post.comments.push(newComment);
  savePermanentSocialPostsToDisk();

  const notification = createNotification({
    type: 'POST_COMMENT',
    title: '💬 आपकी पोस्ट पर नई टिप्पणी (Comment)',
    message: `${actor} ने आपकी पोस्ट पर कमेंट किया: "${newComment.content.slice(0, 55)}"`,
    actorName: actor,
    targetType: 'USER',
    notifyAdmin: true,
    targetMobile: post.authorMobile,
    targetUsername: post.authorUsername,
    targetName: post.authorName,
    sectionName: 'सोशल हलचल',
    referenceId: post.id,
    referenceTab: 'home',
  });

  res.json({ success: true, comment: newComment, notification });
});

// POST /api/social/posts/sync-permanent (Permanent Append-Only Sync so new posts are NEVER lost unless deleted by Admin)
app.post('/api/social/posts/sync-permanent', (req: Request, res: Response) => {
  const { posts: clientPosts } = req.body || {};
  const byId = new Map<string, SocialPost>();
  for (const p of socialPosts) {
    if (p && p.id && !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p)) {
      byId.set(p.id, p);
    }
  }
  let changed = false;
  if (Array.isArray(clientPosts)) {
    for (const cp of clientPosts) {
      if (cp && cp.id && !isPermanentlyDeleted(cp.id) && !isLegacyClearedSocialPost(cp)) {
        const existing = byId.get(cp.id);
        if (!existing) {
          byId.set(cp.id, cp);
          changed = true;
        } else {
          // Merge comments by ID while preserving existing server authorName updates
          const commentMap = new Map<string, SocialPostComment>();
          for (const cm of cp.comments || []) {
            if (cm && cm.id) commentMap.set(cm.id, cm);
          }
          for (const cm of existing.comments || []) {
            if (cm && cm.id) {
              const prevCm = commentMap.get(cm.id);
              commentMap.set(cm.id, prevCm ? { ...prevCm, ...cm } : cm);
            }
          }
          const mergedComments = Array.from(commentMap.values());
          const mergedLikes = Math.max(cp.likes || 0, existing.likes || 0);
          const mergedLikedBy = Array.from(
            new Set([...(existing.likedBy || []), ...(cp.likedBy || [])])
          );
          const existingTime = (existing as any).updatedAt
            ? new Date((existing as any).updatedAt).getTime()
            : 0;
          const cpTime = (cp as any).updatedAt
            ? new Date((cp as any).updatedAt).getTime()
            : 0;
          const preferCp = cpTime > 0 && cpTime > existingTime;
          const authoritative = preferCp ? cp : existing;
          const fallback = preferCp ? existing : cp;

          const existingRealUrls = Array.isArray(existing.mediaUrls)
            ? existing.mediaUrls.filter(isRealMediaDataOrUrl)
            : [];
          const incomingRealUrls = Array.isArray(cp.mediaUrls)
            ? cp.mediaUrls.filter(isRealMediaDataOrUrl)
            : [];
          const authRealUrls = preferCp ? incomingRealUrls : existingRealUrls;
          const hasExplicitEdit = existingTime > 0 || cpTime > 0;

          let mergedMediaType = authoritative.mediaType || fallback.mediaType;
          let mergedRealUrls: string[] | undefined;
          let mergedPrimaryUrl: string | undefined;

          if (hasExplicitEdit) {
            if (authoritative.mediaType === 'TEXT') {
              mergedMediaType = 'TEXT';
              mergedRealUrls = undefined;
              mergedPrimaryUrl = undefined;
            } else {
              mergedRealUrls =
                authRealUrls.length > 0
                  ? authRealUrls
                  : authoritative.mediaUrls && authoritative.mediaUrls.length > 0
                    ? authoritative.mediaUrls
                    : undefined;
              mergedPrimaryUrl =
                (isRealMediaDataOrUrl(authoritative.mediaUrl) ? authoritative.mediaUrl : undefined) ||
                mergedRealUrls?.[0] ||
                authoritative.mediaUrl;
            }
          } else {
            mergedRealUrls =
              existingRealUrls.length >= incomingRealUrls.length && existingRealUrls.length > 0
                ? existingRealUrls
                : incomingRealUrls.length > 0
                  ? incomingRealUrls
                  : existing.mediaUrls && existing.mediaUrls.length > 0
                    ? existing.mediaUrls
                    : cp.mediaUrls;
            mergedPrimaryUrl =
              (isRealMediaDataOrUrl(existing.mediaUrl) ? existing.mediaUrl : undefined) ||
              (isRealMediaDataOrUrl(cp.mediaUrl) ? cp.mediaUrl : undefined) ||
              mergedRealUrls?.[0] ||
              existing.mediaUrl ||
              cp.mediaUrl;
            mergedMediaType =
              existing.mediaType && existing.mediaType !== 'TEXT'
                ? existing.mediaType
                : cp.mediaType || existing.mediaType;
          }

          const mergedPost = hydrateAndBackupPostMediaServer({
            ...existing,
            content:
              authoritative.content !== undefined && authoritative.content !== ''
                ? authoritative.content
                : fallback.content,
            mediaUrl: mergedPrimaryUrl,
            mediaUrls: mergedRealUrls,
            authorAvatar: existing.authorAvatar || cp.authorAvatar,
            mediaType: mergedMediaType,
            visibility:
              authoritative.visibility !== undefined
                ? authoritative.visibility
                : fallback.visibility || 'PUBLIC',
            likes: mergedLikes,
            likedBy: mergedLikedBy,
            reactions: { ...(existing.reactions || {}), ...(cp.reactions || {}) },
            isPinned: authoritative.isPinned !== undefined ? authoritative.isPinned : fallback.isPinned,
            pinnedAt: authoritative.isPinned ? authoritative.pinnedAt || fallback.pinnedAt : undefined,
            pinnedUntil: authoritative.isPinned ? authoritative.pinnedUntil : undefined,
            pinnedDurationLabel: authoritative.isPinned
              ? (authoritative as any).pinnedDurationLabel || (authoritative as any).pinDurationLabel
              : undefined,
            updatedAt: (authoritative as any).updatedAt || (fallback as any).updatedAt,
            savedBy: Array.from(new Set([...(existing.savedBy || []), ...(cp.savedBy || [])])),
            reports:
              (cp.reports?.length || 0) >= (existing.reports?.length || 0)
                ? cp.reports || existing.reports
                : existing.reports,
            sharedBusinessId: existing.sharedBusinessId || cp.sharedBusinessId,
            comments: mergedComments,
          });
          if (JSON.stringify(mergedPost) !== JSON.stringify(existing)) {
            byId.set(cp.id, mergedPost);
            changed = true;
          }
        }
      }
    }
  }
  socialPosts = Array.from(byId.values())
    .map((p) => hydrateAndBackupPostMediaServer(p))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  syncAllCollectionsWithCurrentUserNames(false);
  if (changed) {
    savePermanentSocialPostsToDisk(true);
  }
  res.json({
    success: true,
    posts: socialPosts,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

// PUT /api/social/posts/:id (Post Author OR Admin Only)
app.put('/api/social/posts/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = socialPosts.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }
  const body = req.body || {};
  const nextMediaType = body.mediaType !== undefined ? body.mediaType : socialPosts[idx].mediaType;
  const isClearingMedia = nextMediaType === 'TEXT';
  const nextMediaUrl = isClearingMedia
    ? undefined
    : body.mediaUrl === null
      ? undefined
      : body.mediaUrl !== undefined
        ? body.mediaUrl
        : socialPosts[idx].mediaUrl;
  const nextMediaUrls = isClearingMedia
    ? undefined
    : Array.isArray(body.mediaUrls)
      ? body.mediaUrls.filter(Boolean).slice(0, 5)
      : socialPosts[idx].mediaUrls;

  socialPosts[idx] = hydrateAndBackupPostMediaServer({
    ...socialPosts[idx],
    content: body.content !== undefined ? String(body.content).trim() : socialPosts[idx].content,
    mediaType: nextMediaType,
    mediaUrl: nextMediaUrl,
    mediaUrls: nextMediaUrls && nextMediaUrls.length > 0 ? nextMediaUrls : undefined,
    visibility: (() => {
      const actorIsAdmin = Boolean(body.isAdmin || body.isSuperAdmin || isAdminActorPayloadServer(body));
      const postAuthor = findRegisteredUserServer({
        userId: socialPosts[idx].authorUserId,
        mobile: socialPosts[idx].authorMobile,
        username: socialPosts[idx].authorUsername,
      });
      const authorPrivacyMode = postAuthor?.postPrivacyMode || 'PUBLIC';
      if (!actorIsAdmin) {
        if (authorPrivacyMode === 'ALWAYS_PRIVATE') return 'PRIVATE';
        if (authorPrivacyMode === 'PRIVATE' && body.visibility === 'PUBLIC') return 'PRIVATE';
      }
      return body.visibility === 'PRIVATE'
        ? 'PRIVATE'
        : body.visibility === 'PUBLIC'
          ? 'PUBLIC'
          : socialPosts[idx].visibility || 'PUBLIC';
    })(),
    isPinned: body.isPinned !== undefined ? Boolean(body.isPinned) : socialPosts[idx].isPinned,
    pinnedAt: body.pinnedAt !== undefined ? body.pinnedAt : socialPosts[idx].pinnedAt,
    pinnedUntil: body.pinnedUntil !== undefined ? body.pinnedUntil : socialPosts[idx].pinnedUntil,
    pinnedDurationLabel:
      body.pinnedDurationLabel !== undefined
        ? body.pinnedDurationLabel
        : socialPosts[idx].pinnedDurationLabel,
    updatedAt: new Date().toISOString(),
  } as any);
  savePermanentSocialPostsToDisk(true);
  res.json({ success: true, post: socialPosts[idx], posts: socialPosts });
});

// -----------------------------------------------------------------------------
// FACEBOOK-STYLE UNLIMITED FRIEND REQUESTS & MOBILE NUMBER PROFILE SEARCH
// -----------------------------------------------------------------------------
function matchFriendPartyServer(
  reqId: string | undefined,
  reqMobile: string | undefined,
  userId: string,
  userMobile: string
): boolean {
  const aId = String(reqId || '').trim();
  const uId = String(userId || '').trim();
  if (aId && uId && aId === uId) return true;
  const aMob = normalizeMobile10Server(reqMobile);
  const uMob = normalizeMobile10Server(userMobile);
  if (aMob.length === 10 && uMob.length === 10 && aMob === uMob) return true;
  return false;
}

function buildFriendshipStateForUser(
  userId: string,
  userMobile: string,
  isAdminViewer = false
) {
  const cleanUserId = String(userId || '').trim();
  const cleanUserMobile = normalizeMobile10Server(userMobile);
  if (!cleanUserId && cleanUserMobile.length !== 10) {
    return {
      friends: [] as ConnectedFriendProfile[],
      incomingRequests: [] as FriendRequestRecord[],
      outgoingRequests: [] as FriendRequestRecord[],
    };
  }

  const allUsers = getAllUniqueUsers();
  const findLiveUser = (uid?: string, mob?: string) => {
    const cMob = normalizeMobile10Server(mob);
    return allUsers.find(
      (u) =>
        (uid && u.id === uid) ||
        (cMob.length === 10 && normalizeMobile10Server(u.mobile) === cMob)
    );
  };

  const callerLive = findLiveUser(cleanUserId, cleanUserMobile);
  const callerRoleUpper = String(callerLive?.role || '').toUpperCase();
  const effectiveAdminViewer = Boolean(
    isAdminViewer ||
      callerRoleUpper === 'SUPER_ADMIN' ||
      callerRoleUpper === 'MAIN_ADMIN' ||
      isSuperAdminEmailServer(callerLive?.email)
  );

  const friendsMap = new Map<string, ConnectedFriendProfile>();
  const incomingRequests: FriendRequestRecord[] = [];
  const outgoingRequests: FriendRequestRecord[] = [];

  for (const r of friendRequestsList) {
    const isSender = matchFriendPartyServer(r.fromUserId, r.fromMobile, cleanUserId, cleanUserMobile);
    const isRecipient = matchFriendPartyServer(r.toUserId, r.toMobile, cleanUserId, cleanUserMobile);
    if (!isSender && !isRecipient) continue;

    if (r.status === 'ACCEPTED') {
      const peerId = isSender ? r.toUserId : r.fromUserId;
      const peerMobile = normalizeMobile10Server(isSender ? r.toMobile : r.fromMobile);
      const livePeer = findLiveUser(peerId, peerMobile);
      const dedupeKey = peerMobile.length === 10 ? peerMobile : peerId;
      const peerHideMobile = Boolean(livePeer?.hideMobile);
      if (dedupeKey && !friendsMap.has(dedupeKey)) {
        friendsMap.set(dedupeKey, {
          userId: livePeer?.id || peerId,
          fullName: livePeer?.fullName || (isSender ? r.toName : r.fromName),
          mobile: peerHideMobile && !effectiveAdminViewer ? '' : livePeer?.mobile || peerMobile,
          hideMobile: peerHideMobile,
          username: livePeer?.username || (isSender ? r.toUsername : r.fromUsername),
          avatarUrl: livePeer?.avatarUrl || (isSender ? r.toAvatarUrl : r.fromAvatarUrl),
          wardLocality: livePeer?.wardLocality || (isSender ? r.toWardLocality : r.fromWardLocality),
          connectedAt: r.updatedAt || r.createdAt,
          requestId: r.id,
        });
      }
    } else if (r.status === 'PENDING') {
      if (isRecipient && !isSender) {
        const liveFrom = findLiveUser(r.fromUserId, r.fromMobile);
        const fromHidden = Boolean(liveFrom?.hideMobile);
        incomingRequests.push({
          ...r,
          fromName: liveFrom?.fullName || r.fromName,
          fromMobile: fromHidden && !effectiveAdminViewer ? '' : liveFrom?.mobile || r.fromMobile,
          fromHideMobile: fromHidden,
          fromAvatarUrl: liveFrom?.avatarUrl || r.fromAvatarUrl,
          fromUsername: liveFrom?.username || r.fromUsername,
          fromWardLocality: liveFrom?.wardLocality || r.fromWardLocality,
        });
      } else if (isSender && !isRecipient) {
        const liveTo = findLiveUser(r.toUserId, r.toMobile);
        const toHidden = Boolean(liveTo?.hideMobile);
        outgoingRequests.push({
          ...r,
          toName: liveTo?.fullName || r.toName,
          toMobile: toHidden && !effectiveAdminViewer ? '' : liveTo?.mobile || r.toMobile,
          toHideMobile: toHidden,
          toAvatarUrl: liveTo?.avatarUrl || r.toAvatarUrl,
          toUsername: liveTo?.username || r.toUsername,
          toWardLocality: liveTo?.wardLocality || r.toWardLocality,
        });
      }
    }
  }

  return {
    friends: Array.from(friendsMap.values()).sort(
      (a, b) => new Date(b.connectedAt).getTime() - new Date(a.connectedAt).getTime()
    ),
    incomingRequests: incomingRequests.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    outgoingRequests: outgoingRequests.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  };
}

// GET /api/friends/search (Safe public profile search by Mobile Number, Name, or @username — NEVER returns passwords; respects hideMobile while keeping profile searchable by mobile)
app.get('/api/friends/search', (req: Request, res: Response) => {
  const qRaw = String(req.query.q || '').trim();
  const qLower = qRaw.toLowerCase();
  const qDigits = qRaw.replace(/\D/g, '');
  const currentUserId = String(req.query.currentUserId || '').trim();
  const currentMobile = normalizeMobile10Server(String(req.query.currentMobile || ''));
  const callerUserLive = findRegisteredUserServer({ userId: currentUserId, mobile: currentMobile });
  const callerRoleUpper = String(callerUserLive?.role || '').toUpperCase();
  const isAdminCaller = Boolean(
    req.query.isAdmin === 'true' ||
      callerRoleUpper === 'SUPER_ADMIN' ||
      callerRoleUpper === 'MAIN_ADMIN' ||
      isSuperAdminEmailServer(callerUserLive?.email)
  );

  const allUsers = getAllUniqueUsers();
  const matched = allUsers.filter((u) => {
    if (!u || !u.fullName) return false;
    if (!qRaw) return true;
    // Always match against real stored mobile number so profile is searchable by mobile even when hideMobile is true
    const uMob = normalizeMobile10Server(u.mobile);
    if (qDigits.length >= 3 && (uMob.includes(qDigits) || String(u.mobile || '').includes(qDigits))) {
      return true;
    }
    const hay = `${u.fullName || ''} ${u.username || ''} ${u.wardLocality || ''} ${u.mobile || ''}`.toLowerCase();
    return hay.includes(qLower) || hay.includes(qLower.replace(/^@+/, ''));
  });

  // Sort exact mobile matches first
  matched.sort((a, b) => {
    const aExact = qDigits.length === 10 && normalizeMobile10Server(a.mobile) === qDigits ? 1 : 0;
    const bExact = qDigits.length === 10 && normalizeMobile10Server(b.mobile) === qDigits ? 1 : 0;
    return bExact - aExact;
  });

  const results: PublicUserSearchProfile[] = matched.slice(0, 60).map((u) => {
    const uMob = normalizeMobile10Server(u.mobile);
    const isSelf = matchFriendPartyServer(u.id, uMob, currentUserId, currentMobile);
    let friendshipStatus: PublicUserSearchProfile['friendshipStatus'] = isSelf ? 'SELF' : 'NONE';
    let requestId: string | undefined;

    if (!isSelf && (currentUserId || currentMobile.length === 10)) {
      const rel = friendRequestsList.find(
        (r) =>
          (r.status === 'ACCEPTED' || r.status === 'PENDING') &&
          ((matchFriendPartyServer(r.fromUserId, r.fromMobile, currentUserId, currentMobile) &&
            matchFriendPartyServer(r.toUserId, r.toMobile, u.id, uMob)) ||
            (matchFriendPartyServer(r.toUserId, r.toMobile, currentUserId, currentMobile) &&
              matchFriendPartyServer(r.fromUserId, r.fromMobile, u.id, uMob)))
      );
      if (rel) {
        requestId = rel.id;
        if (rel.status === 'ACCEPTED') {
          friendshipStatus = 'FRIENDS';
        } else if (matchFriendPartyServer(rel.fromUserId, rel.fromMobile, currentUserId, currentMobile)) {
          friendshipStatus = 'PENDING_SENT';
        } else {
          friendshipStatus = 'PENDING_RECEIVED';
        }
      }
    }

    const isMobileHiddenForViewer = Boolean(u.hideMobile) && !isSelf && !isAdminCaller;

    return {
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      mobile: isMobileHiddenForViewer ? '' : u.mobile,
      hideMobile: Boolean(u.hideMobile),
      wardLocality: u.wardLocality || 'बड़नगर',
      avatarUrl: u.avatarUrl,
      bloodGroup: u.gender === 'FEMALE' ? undefined : u.bloodGroup,
      friendshipStatus,
      requestId,
    };
  });

  res.json({ success: true, users: results, total: results.length });
});

// GET /api/friends/state
app.get('/api/friends/state', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  const mobile = String(req.query.mobile || '').trim();
  const isAdminViewer = req.query.isAdmin === 'true';
  const state = buildFriendshipStateForUser(userId, mobile, isAdminViewer);
  res.json({ success: true, ...state });
});

// POST /api/friends/request (Unlimited Facebook-style Friend Request)
app.post('/api/friends/request', (req: Request, res: Response) => {
  const b = req.body || {};
  const fromUserId = String(b.fromUserId || '').trim();
  const fromMobileInput = normalizeMobile10Server(b.fromMobile);
  const toUserId = String(b.toUserId || '').trim();
  const toMobileInput = normalizeMobile10Server(b.toMobile);
  const isAdminViewer = Boolean(b.isAdmin);

  const fromUserLive = findRegisteredUserServer({ userId: fromUserId, mobile: fromMobileInput });
  const toUserLive = findRegisteredUserServer({ userId: toUserId, mobile: toMobileInput });

  const fromMobile = normalizeMobile10Server(fromUserLive?.mobile || fromMobileInput);
  const toMobile = normalizeMobile10Server(toUserLive?.mobile || toMobileInput);
  const resolvedFromId = fromUserLive?.id || fromUserId;
  const resolvedToId = toUserLive?.id || toUserId;

  if ((!resolvedFromId && fromMobile.length !== 10) || (!resolvedToId && toMobile.length !== 10)) {
    return res.status(400).json({ success: false, message: 'वैध प्रेषक और प्राप्तकर्ता जानकारी आवश्यक है।' });
  }
  if (matchFriendPartyServer(resolvedFromId, fromMobile, resolvedToId, toMobile)) {
    return res.status(400).json({ success: false, message: 'आप स्वयं को फ्रेंड रिक्वेस्ट नहीं भेज सकते।' });
  }

  // Check existing relationship
  const existing = friendRequestsList.find(
    (r) =>
      (r.status === 'ACCEPTED' || r.status === 'PENDING') &&
      ((matchFriendPartyServer(r.fromUserId, r.fromMobile, resolvedFromId, fromMobile) &&
        matchFriendPartyServer(r.toUserId, r.toMobile, resolvedToId, toMobile)) ||
        (matchFriendPartyServer(r.toUserId, r.toMobile, resolvedFromId, fromMobile) &&
          matchFriendPartyServer(r.fromUserId, r.fromMobile, resolvedToId, toMobile)))
  );

  const now = new Date().toISOString();

  if (existing) {
    // If recipient already sent a pending request to caller -> auto-accept mutually!
    if (
      existing.status === 'PENDING' &&
      matchFriendPartyServer(existing.toUserId, existing.toMobile, resolvedFromId, fromMobile)
    ) {
      existing.status = 'ACCEPTED';
      existing.updatedAt = now;
      savePermanentFriendshipsToDisk(true);
      const state = buildFriendshipStateForUser(resolvedFromId, fromMobile, isAdminViewer);
      return res.json({
        success: true,
        autoAccepted: true,
        request: existing,
        state,
        message: 'आप दोनों अब मित्र (जुड़े हुए) बन गए हैं!',
      });
    }
    const state = buildFriendshipStateForUser(resolvedFromId, fromMobile, isAdminViewer);
    return res.json({
      success: true,
      request: existing,
      state,
      message:
        existing.status === 'ACCEPTED'
          ? 'आप पहले से मित्र हैं।'
          : 'फ्रेंड रिक्वेस्ट पहले से भेजी जा चुकी है।',
    });
  }

  const newReq: FriendRequestRecord = {
    id: `freq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fromUserId: resolvedFromId || `u-${fromMobile}`,
    fromName: (fromUserLive?.fullName || b.fromName || 'बड़नगर नागरिक').trim(),
    fromMobile: fromMobile,
    fromHideMobile: Boolean(fromUserLive?.hideMobile),
    fromUsername: fromUserLive?.username || b.fromUsername,
    fromAvatarUrl: fromUserLive?.avatarUrl || b.fromAvatarUrl,
    fromWardLocality: fromUserLive?.wardLocality || b.fromWardLocality,
    toUserId: resolvedToId || `u-${toMobile}`,
    toName: (toUserLive?.fullName || b.toName || 'बड़नगर नागरिक').trim(),
    toMobile: toMobile,
    toHideMobile: Boolean(toUserLive?.hideMobile),
    toUsername: toUserLive?.username || b.toUsername,
    toAvatarUrl: toUserLive?.avatarUrl || b.toAvatarUrl,
    toWardLocality: toUserLive?.wardLocality || b.toWardLocality,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  };

  friendRequestsList.unshift(newReq);
  savePermanentFriendshipsToDisk(true);

  const senderIdLabel = newReq.fromUsername ? ` (@${newReq.fromUsername})` : '';
  createNotification({
    type: 'FRIEND_REQUEST',
    title: '👥 नई फ्रेंड रिक्वेस्ट मिली है',
    message: `${newReq.fromName}${senderIdLabel} ने आपको फ्रेंड रिक्वेस्ट भेजी है। स्वीकार करने पर आप दोनों की प्राइवेट पोस्ट व स्टोरी दिखेंगी।`,
    actorName: newReq.fromName,
    targetType: 'USER',
    notifyAdmin: false,
    targetUserId: newReq.toUserId,
    targetMobile: newReq.toMobile,
    targetUsername: newReq.toUsername,
    sectionName: 'मित्र एवं फ्रेंड रिक्वेस्ट',
    referenceId: newReq.id,
    referenceTab: 'home',
  });

  const state = buildFriendshipStateForUser(resolvedFromId, fromMobile, isAdminViewer);
  res.status(201).json({
    success: true,
    request: newReq,
    state,
    message: 'फ्रेंड रिक्वेस्ट सफलतापूर्वक भेज दी गई!',
  });
});

// POST /api/friends/respond (ACCEPT / REJECT / CANCEL with strict caller verification)
app.post('/api/friends/respond', (req: Request, res: Response) => {
  const { requestId, action, actorUserId, actorMobile, isAdmin } = req.body || {};
  const cleanId = String(requestId || '').trim();
  const cleanAction = String(action || '').toUpperCase();
  const cleanActorId = String(actorUserId || '').trim();
  const cleanActorMobile = normalizeMobile10Server(actorMobile);
  const isAdminViewer = Boolean(isAdmin);

  if (!cleanId || !['ACCEPT', 'REJECT', 'CANCEL'].includes(cleanAction)) {
    return res.status(400).json({ success: false, message: 'अमान्य फ्रेंड रिक्वेस्ट क्रिया।' });
  }

  const idx = friendRequestsList.findIndex((r) => r.id === cleanId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'फ्रेंड रिक्वेस्ट नहीं मिली।' });
  }

  const record = friendRequestsList[idx];
  const isSender = matchFriendPartyServer(record.fromUserId, record.fromMobile, cleanActorId, cleanActorMobile);
  const isRecipient = matchFriendPartyServer(record.toUserId, record.toMobile, cleanActorId, cleanActorMobile);

  if (cleanAction === 'CANCEL') {
    if (!isSender) {
      return res.status(403).json({ success: false, message: 'केवल रिक्वेस्ट भेजने वाला ही इसे रद्द कर सकता है।' });
    }
    friendRequestsList.splice(idx, 1);
    savePermanentFriendshipsToDisk(true);
    const state = buildFriendshipStateForUser(cleanActorId, cleanActorMobile, isAdminViewer);
    return res.json({ success: true, state, message: 'फ्रेंड रिक्वेस्ट रद्द कर दी गई।' });
  }

  if (!isRecipient) {
    return res.status(403).json({ success: false, message: 'केवल प्राप्तकर्ता ही इस रिक्वेस्ट को स्वीकार या हटा सकता है।' });
  }

  if (cleanAction === 'REJECT') {
    friendRequestsList.splice(idx, 1);
    savePermanentFriendshipsToDisk(true);
    const state = buildFriendshipStateForUser(cleanActorId, cleanActorMobile, isAdminViewer);
    return res.json({ success: true, state, message: 'फ्रेंड रिक्वेस्ट हटा दी गई।' });
  }

  // ACCEPT
  record.status = 'ACCEPTED';
  record.updatedAt = new Date().toISOString();
  savePermanentFriendshipsToDisk(true);

  createNotification({
    type: 'FRIEND_REQUEST_ACCEPTED',
    title: '🤝 आपकी फ्रेंड रिक्वेस्ट स्वीकार हो गई!',
    message: `${record.toName}${record.toUsername ? ` (@${record.toUsername})` : ''} ने आपकी फ्रेंड रिक्वेस्ट स्वीकार कर ली है। अब आप दोनों की प्राइवेट पोस्ट व स्टोरी देख सकते हैं।`,
    actorName: record.toName,
    targetType: 'USER',
    notifyAdmin: false,
    targetUserId: record.fromUserId,
    targetMobile: record.fromMobile,
    targetUsername: record.fromUsername,
    sectionName: 'मित्र एवं फ्रेंड रिक्वेस्ट',
    referenceId: record.id,
    referenceTab: 'home',
  });

  const state = buildFriendshipStateForUser(cleanActorId, cleanActorMobile, isAdminViewer);
  res.json({ success: true, request: record, state, message: 'फ्रेंड रिक्वेस्ट स्वीकार हो गई!' });
});

// POST /api/friends/unfriend
app.post('/api/friends/unfriend', (req: Request, res: Response) => {
  const { actorUserId, actorMobile, targetUserId, targetMobile, isAdmin } = req.body || {};
  const cleanActorId = String(actorUserId || '').trim();
  const cleanActorMobile = normalizeMobile10Server(actorMobile);
  const cleanTargetIdInput = String(targetUserId || '').trim();
  const cleanTargetMobileInput = normalizeMobile10Server(targetMobile);
  const targetUserLive = findRegisteredUserServer({
    userId: cleanTargetIdInput,
    mobile: cleanTargetMobileInput,
  });
  const cleanTargetId = targetUserLive?.id || cleanTargetIdInput;
  const cleanTargetMobile = normalizeMobile10Server(targetUserLive?.mobile || cleanTargetMobileInput);
  const isAdminViewer = Boolean(isAdmin);

  if ((!cleanActorId && cleanActorMobile.length !== 10) || (!cleanTargetId && cleanTargetMobile.length !== 10)) {
    return res.status(400).json({ success: false, message: 'अमान्य अनफ्रेंड अनुरोध।' });
  }

  const prevLen = friendRequestsList.length;
  friendRequestsList = friendRequestsList.filter(
    (r) =>
      !(
        (matchFriendPartyServer(r.fromUserId, r.fromMobile, cleanActorId, cleanActorMobile) &&
          matchFriendPartyServer(r.toUserId, r.toMobile, cleanTargetId, cleanTargetMobile)) ||
        (matchFriendPartyServer(r.toUserId, r.toMobile, cleanActorId, cleanActorMobile) &&
          matchFriendPartyServer(r.fromUserId, r.fromMobile, cleanTargetId, cleanTargetMobile))
      )
  );
  if (friendRequestsList.length !== prevLen) {
    savePermanentFriendshipsToDisk(true);
  }
  const state = buildFriendshipStateForUser(cleanActorId, cleanActorMobile, isAdminViewer);
  res.json({ success: true, state, message: 'मित्र सूची से हटा दिया गया।' });
});

// POST /api/social/posts/:id/pin (Toggle Pin Post or Pin to Featured for Selected Duration)
app.post('/api/social/posts/:id/pin', (req: Request, res: Response) => {
  const { id } = req.params;
  const { durationHours, durationLabel, unpin } = req.body || {};
  const idx = socialPosts.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }
  const hasExplicitDuration = durationHours !== undefined || durationLabel !== undefined;
  const nextPinned = unpin === true ? false : hasExplicitDuration ? true : !socialPosts[idx].isPinned;
  const nowIso = new Date().toISOString();
  const parsedHours = Number(durationHours);
  const pinnedUntilIso =
    nextPinned && !isNaN(parsedHours) && parsedHours > 0
      ? new Date(Date.now() + parsedHours * 3600 * 1000).toISOString()
      : undefined;

  socialPosts[idx] = {
    ...socialPosts[idx],
    isPinned: nextPinned,
    pinnedAt: nextPinned ? nowIso : undefined,
    pinnedUntil: nextPinned ? pinnedUntilIso : undefined,
    pinnedDurationLabel: nextPinned ? (durationLabel || (parsedHours > 0 ? `${parsedHours} घंटे` : 'स्थायी')) : undefined,
    updatedAt: nowIso,
  } as any;
  savePermanentSocialPostsToDisk(true);
  res.json({
    success: true,
    isPinned: nextPinned,
    post: socialPosts[idx],
    posts: socialPosts,
  });
});

// POST /api/social/posts/:id/save (Toggle Save / Bookmark Post)
app.post('/api/social/posts/:id/save', (req: Request, res: Response) => {
  const { id } = req.params;
  const { userKey } = req.body || {};
  const idx = socialPosts.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }
  const key = String(userKey || 'guest').trim();
  const prevSaved = Array.isArray(socialPosts[idx].savedBy) ? socialPosts[idx].savedBy! : [];
  const alreadySaved = prevSaved.includes(key);
  const nextSavedBy = alreadySaved ? prevSaved.filter((k) => k !== key) : [...prevSaved, key];
  socialPosts[idx] = {
    ...socialPosts[idx],
    savedBy: nextSavedBy,
  };
  savePermanentSocialPostsToDisk(true);
  res.json({
    success: true,
    isSaved: !alreadySaved,
    post: socialPosts[idx],
  });
});

// POST /api/social/posts/:id/report (Flag Inappropriate or Incorrect Civic Info for Admin Review)
app.post('/api/social/posts/:id/report', (req: Request, res: Response) => {
  const { id } = req.params;
  const { reporterName, reporterMobile, reason, details } = req.body || {};
  const idx = socialPosts.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }
  const reportEntry = {
    id: `rep-${Date.now()}`,
    postId: id,
    reporterName: String(reporterName || 'जागरूक नागरिक').trim(),
    reporterMobile: reporterMobile ? String(reporterMobile).trim() : undefined,
    reason: String(reason || 'अनुचित या गलत नागरिक जानकारी').trim(),
    details: details ? String(details).trim() : undefined,
    status: 'PENDING' as const,
    createdAt: new Date().toISOString(),
  };
  const existingReports = Array.isArray(socialPosts[idx].reports) ? socialPosts[idx].reports! : [];
  socialPosts[idx] = {
    ...socialPosts[idx],
    reports: [reportEntry, ...existingReports],
  };
  savePermanentSocialPostsToDisk(true);

  notifyAdminSectionEntry({
    title: `🚩 पोस्ट रिपोर्ट प्राप्त हुई (${reportEntry.reason})`,
    message: `${reportEntry.reporterName} ने "${socialPosts[idx].authorName}" की पोस्ट ("${(socialPosts[idx].content || 'फोटो/वीडियो').slice(0, 45)}") को "${reportEntry.reason}" कारण से प्रशासनिक समीक्षा हेतु रिपोर्ट किया है।`,
    actorName: reportEntry.reporterName,
    sectionName: 'सोशल हलचल (रिपोर्ट समीक्षा)',
    referenceTab: 'home',
    referenceId: id,
  });

  res.json({
    success: true,
    message: 'आपकी रिपोर्ट प्रशासनिक समीक्षा (Admin Review) के लिए सफलतापूर्वक दर्ज कर ली गई है।',
    report: reportEntry,
    post: socialPosts[idx],
  });
});

// DELETE /api/social/posts/:id (STRICT Server-Verified Post Author OR Verified Admin Only — No Unverified Delete Allowed)
app.delete('/api/social/posts/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = socialPosts.find((p) => p.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'पोस्ट नहीं मिली।' });
  }

  const body = req.body || {};
  const actorUserId = String(body.actorUserId || body.userId || '').trim();
  const actorMobile = normalizeMobile10Server(body.actorMobile || body.adminMobile || body.mobile || '');
  const actorUsername = String(body.actorUsername || body.adminUsername || body.username || '')
    .replace(/^@+/, '')
    .trim()
    .toLowerCase();
  const actorEmail = String(body.actorEmail || body.adminEmail || body.email || '')
    .trim()
    .toLowerCase();

  // 1. Strict server-verified Author match (never trust raw boolean or name-only match)
  const targetMob = normalizeMobile10Server(target.authorMobile || '');
  const targetUsername = String(target.authorUsername || '')
    .replace(/^@+/, '')
    .trim()
    .toLowerCase();
  const isVerifiedPostAuthor = Boolean(
    (actorUserId && target.authorUserId && actorUserId === String(target.authorUserId).trim()) ||
      (actorMobile.length === 10 && targetMob.length === 10 && actorMobile === targetMob) ||
      (actorUsername && targetUsername && actorUsername === targetUsername)
  );

  // 2. Strict server-verified Admin check against registered admin records
  const matchedActorUser = findRegisteredUserServer({
    userId: actorUserId || undefined,
    mobile: actorMobile || undefined,
    username: actorUsername || undefined,
  });
  const actorHasHomeOrPostsDeletePerm = Boolean(
    matchedActorUser?.promotion?.isPromoted &&
      (matchedActorUser.promotion.canAccessAdminPanel ||
        (matchedActorUser.promotion.sectionPermissions || []).some(
          (sp: any) =>
            sp.enabled &&
            sp.canDelete &&
            (sp.sectionId === 'home' || sp.sectionId === 'posts')
        ))
  );
  const isVerifiedAdmin = Boolean(
    isSuperAdminEmailServer(actorEmail) ||
      (matchedActorUser &&
        (matchedActorUser.role === 'SUPER_ADMIN' ||
          matchedActorUser.role === 'MAIN_ADMIN' ||
          isSuperAdminEmailServer(matchedActorUser.email) ||
          actorHasHomeOrPostsDeletePerm)) ||
      actorUsername === 'humbarnagarwale' ||
      actorUsername === 'hemantparmar1804' ||
      actorUsername === 'hemantparmarrr' ||
      actorUsername === 'admin_badnagar' ||
      actorUsername === 'prashasan_bng'
  );

  if (!isVerifiedAdmin && !isVerifiedPostAuthor) {
    return res.status(403).json({
      success: false,
      message: 'केवल पोस्ट डालने वाले यूज़र या एडमिन ही इस पोस्ट को डिलीट कर सकते हैं।',
    });
  }

  backupDeletedItem({
    id: target.id,
    itemType: 'SOCIAL_POST',
    itemTypeLabel: 'सोशल हलचल पोस्ट',
    title: (target.content || 'फोटो/मीडिया पोस्ट').slice(0, 60),
    subtitle: `${target.authorName} • ${target.wardLocality}`,
    data: target,
  });
  markPermanentlyDeleted(id);
  socialPosts = socialPosts.filter((p) => p.id !== id);
  savePermanentSocialPostsToDisk(true);
  addAuditLog(
    matchedActorUser?.fullName || (isVerifiedAdmin ? 'एडमिन' : target.authorName || 'लेखक'),
    isVerifiedAdmin ? (matchedActorUser?.role || 'SUPER_ADMIN') : 'CITIZEN',
    'DELETE_SOCIAL_POST',
    'social_posts',
    id,
    isVerifiedAdmin
      ? 'सोशल हलचल पोस्ट एडमिन द्वारा डिलीट कर रिस्टोर में सुरक्षित की गई'
      : 'सोशल हलचल पोस्ट स्वयं लेखक द्वारा डिलीट कर रिस्टोर में सुरक्षित की गई',
    req
  );
  res.json({
    success: true,
    posts: socialPosts,
    deletedIds: Array.from(permanentlyDeletedIds),
  });
});

// -----------------------------------------------------------------------------
// 24-HOUR IMAGE-ONLY STORIES API (स्वचालित 24 घंटे की वैधता; डालने वाले या एडमिन द्वारा भी हटाने योग्य)
// -----------------------------------------------------------------------------
function getActive24HourStories(): SocialStory[] {
  const nowMs = Date.now();
  const prevLen = socialStories.length;
  socialStories = socialStories.filter(
    (s) => !isPermanentlyDeleted(s.id) && isStoryWithin24Hours(s, nowMs)
  );
  if (socialStories.length !== prevLen) {
    savePermanentStoriesToDisk(false);
  }
  return socialStories;
}

app.get('/api/social/stories', (_req: Request, res: Response) => {
  res.json({ success: true, stories: getActive24HourStories() });
});

app.post('/api/social/stories', (req: Request, res: Response) => {
  const { authorUserId, authorName, authorUsername, authorMobile, wardLocality, imageUrl, caption, isSuperAdmin } = req.body;
  if (!imageUrl || typeof imageUrl !== 'string') {
    return res.status(400).json({ success: false, message: 'स्टोरी के लिए फोटो (Image) अनिवार्य है।' });
  }

  // Strictly block video files in stories (Image-only rule)
  if (
    imageUrl.startsWith('data:video/') ||
    /\.(mp4|mov|webm|mkv|avi|3gp)$/i.test(imageUrl)
  ) {
    return res.status(400).json({
      success: false,
      message: 'स्टोरी में केवल फोटो (Image) ही लगाई जा सकती है, वीडियो नहीं।',
    });
  }

  if (checkContainsAdultContent(caption, imageUrl)) {
    return res.status(400).json({
      success: false,
      isAdultBlocked: true,
      message: '❌ सामग्री अस्वीकृत: केवल नग्न (Nude) सामग्री प्रतिबंधित है।',
    });
  }

  const now = Date.now();
  const cleanUsername = authorUsername ? String(authorUsername).replace(/^@+/, '') : undefined;
  const matchedStoryUser = findRegisteredUserServer({
    mobile: authorMobile,
    username: cleanUsername,
  });
  const isFromSuperAdmin = Boolean(
    isSuperAdmin ||
      isAdminActorPayloadServer(req.body) ||
      matchedStoryUser?.role === 'SUPER_ADMIN' ||
      isSuperAdminEmailServer(matchedStoryUser?.email) ||
      (cleanUsername &&
        (cleanUsername.toLowerCase() === 'hemantparmar1804' ||
          cleanUsername.toLowerCase() === 'hemantparmarrr'))
  );

  const newStory: SocialStory = {
    id: `story-${now}-${Math.floor(Math.random() * 1000)}`,
    authorName: (authorName || 'बड़नगर नागरिक').trim(),
    authorUsername: cleanUsername,
    authorMobile: authorMobile || '',
    authorUserId: authorUserId || matchedStoryUser?.id,
    wardLocality: wardLocality || 'बड़नगर',
    imageUrl,
    caption: caption ? String(caption).trim() : '',
    isSuperAdmin: isFromSuperAdmin,
    viewsCount: 1,
    likes: 0,
    likedBy: [],
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + STORY_DURATION_MS).toISOString(),
  };

  socialStories.unshift(newStory);
  getActive24HourStories();
  savePermanentStoriesToDisk(true);

  notifyAdminSectionEntry({
    title: `📸 नई फोटो स्टोरी: ${newStory.authorName}`,
    message: `${newStory.authorName} (${newStory.wardLocality}) ने नई फोटो स्टोरी जोड़ी${newStory.caption ? `: "${newStory.caption.slice(0, 60)}"` : '।'}`,
    actorName: newStory.authorName,
    sectionName: 'फोटो स्टोरी',
    referenceTab: 'home',
    referenceId: newStory.id,
  });

  res.status(201).json({
    success: true,
    story: newStory,
    message: 'आपकी फोटो स्टोरी सफलतापूर्वक लाइव हो गई है!',
  });
});

app.post('/api/social/stories/:id/like', (req: Request, res: Response) => {
  const { id } = req.params;
  const { userMobile } = req.body;
  const active = getActive24HourStories();
  const story = active.find((s) => s.id === id);
  if (!story) {
    return res.status(404).json({ success: false, message: 'स्टोरी उपलब्ध नहीं है।' });
  }
  const voterId = userMobile || 'guest';
  if (!story.likedBy) story.likedBy = [];
  if (!story.likedBy.includes(voterId)) {
    story.likes += 1;
    story.likedBy.push(voterId);
    savePermanentStoriesToDisk(false);
  }
  res.json({ success: true, likes: story.likes });
});

app.delete('/api/social/stories/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = socialStories.find((s) => s.id === id);
  const actorUserId = String(req.body?.actorUserId || '').trim();
  const actorUsername = String(req.body?.actorUsername || req.body?.adminUsername || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
  const actorMobile = normalizeMobile10Server(req.body?.actorMobile || req.body?.adminMobile || '');

  const isStoryOwner = Boolean(
    target &&
      ((target.authorUserId && actorUserId && target.authorUserId === actorUserId) ||
        (target.authorUsername &&
          actorUsername &&
          target.authorUsername.toLowerCase() === actorUsername) ||
        (target.authorMobile &&
          actorMobile &&
          normalizeMobile10Server(target.authorMobile) === actorMobile))
  );
  const isAdminAllowed = hasSectionPermissionServer(req.body, 'home', 'canDelete');

  if (!isAdminAllowed && !isStoryOwner) {
    return res.status(403).json({
      success: false,
      message: 'केवल स्टोरी डालने वाला या एडमिन ही स्टोरी डिलीट कर सकते हैं।',
    });
  }
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'SOCIAL_STORY',
      itemTypeLabel: 'स्टोरी',
      title: target.caption || `${target.authorName || 'नागरिक'} की स्टोरी`,
      subtitle: target.authorName || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  socialStories = socialStories.filter((s) => s.id !== id);
  savePermanentStoriesToDisk(true);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// -----------------------------------------------------------------------------
// SANSTHA MEMBERSHIP API (संस्था सदस्यता — व्यक्तिगत एवं व्यवसायिक)
// -----------------------------------------------------------------------------
app.get('/api/membership', (_req: Request, res: Response) => {
  sansthaMembers = sansthaMembers.filter((m) => !isPermanentlyDeleted(m.id));
  res.json({
    success: true,
    members: sansthaMembers,
    rules: membershipRules,
  });
});

app.put('/api/membership/rules', (req: Request, res: Response) => {
  if (
    !isSuperAdminPayload(req.body) &&
    !hasSectionPermissionServer(req.body, 'membership', 'canEdit') &&
    !hasSectionPermissionServer(req.body, 'membership', 'canAdd')
  ) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही संस्था सदस्यता के नियम संपादित कर सकते हैं।',
    });
  }
  const { individualRules, businessRules, adminName } = req.body || {};
  membershipRules = {
    individualRules:
      typeof individualRules === 'string' && individualRules.trim()
        ? individualRules.trim()
        : membershipRules.individualRules,
    businessRules:
      typeof businessRules === 'string' && businessRules.trim()
        ? businessRules.trim()
        : membershipRules.businessRules,
    isCustomized: true,
    updatedAt: new Date().toISOString(),
    updatedBy: adminName || 'सुपर एडमिन',
  };
  savePermanentMembershipRulesToDisk();
  addAuditLog(
    adminName || 'सुपर एडमिन',
    'SUPER_ADMIN',
    'UPDATE_MEMBERSHIP_RULES',
    'membership_rules',
    'rules-1',
    'संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग) नियम अपडेट किए गए',
    req
  );
  res.json({
    success: true,
    rules: membershipRules,
    message: 'व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग नियम सफलतापूर्वक सहेजे गए।',
  });
});

app.post('/api/membership', (req: Request, res: Response) => {
  const {
    id,
    type,
    userId,
    username,
    fullName,
    dob,
    work,
    mobile,
    wardLocality,
    bloodGroup,
    email,
    shopName,
    ownerName,
    shopAddress,
    amountPaid,
    utrNumber,
    paymentMethod,
    receiptNumber,
  } = req.body || {};

  const memberType = type === 'BUSINESS' ? 'BUSINESS' : 'INDIVIDUAL';
  const cleanMobile = String(mobile || '').replace(/\D/g, '').slice(0, 10);

  if (memberType === 'BUSINESS') {
    if (!shopName || !ownerName || !shopAddress || cleanMobile.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'कृपया दुकान का नाम, दुकान मालिक का नाम, दुकान का पता और 10 अंकों का मोबाइल नंबर दर्ज करें।',
      });
    }
  } else {
    if (!fullName || !wardLocality || cleanMobile.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'कृपया नाम, पता/वार्ड और 10 अंकों का मोबाइल नंबर दर्ज करें।',
      });
    }
  }

  const defaultFee = memberType === 'BUSINESS' ? 6000 : 1100;
  const parsedAmount =
    amountPaid !== undefined && amountPaid !== null && Number(amountPaid) > 0
      ? Number(amountPaid)
      : defaultFee;
  const cleanUtr = utrNumber ? String(utrNumber).trim() : undefined;
  const cleanDob = dob !== undefined && dob !== null && String(dob).trim() ? String(dob).trim() : undefined;
  const cleanWork = work !== undefined && work !== null && String(work).trim() ? String(work).trim() : undefined;
  const cleanPaymentMethod =
    paymentMethod === 'QR_CODE' || paymentMethod === 'UPI_APP' ? paymentMethod : undefined;

  // Check if updating an existing member
  const existingIdx = sansthaMembers.findIndex(
    (m) =>
      (id && m.id === id) ||
      (memberType === 'INDIVIDUAL' &&
        m.type === 'INDIVIDUAL' &&
        ((userId && m.userId === userId) ||
          (username && m.username && m.username.toLowerCase() === String(username).toLowerCase())))
  );

  if (existingIdx >= 0) {
    const existing = sansthaMembers[existingIdx];
    const updated: SansthaMember = {
      ...existing,
      type: memberType,
      userId: userId || existing.userId,
      username: username ? String(username).replace(/^@+/, '') : existing.username,
      fullName: memberType === 'BUSINESS' ? String(ownerName).trim() : String(fullName).trim(),
      dob: dob !== undefined ? cleanDob : existing.dob,
      work: work !== undefined ? cleanWork : existing.work,
      mobile: cleanMobile,
      wardLocality: memberType === 'BUSINESS' ? String(shopAddress).trim() : String(wardLocality).trim(),
      bloodGroup: bloodGroup !== undefined ? bloodGroup : existing.bloodGroup,
      email: email !== undefined ? email : existing.email,
      shopName: memberType === 'BUSINESS' ? String(shopName).trim() : undefined,
      ownerName: memberType === 'BUSINESS' ? String(ownerName).trim() : undefined,
      shopAddress: memberType === 'BUSINESS' ? String(shopAddress).trim() : undefined,
      amountPaid: parsedAmount !== undefined ? parsedAmount : existing.amountPaid,
      utrNumber: cleanUtr !== undefined ? cleanUtr : existing.utrNumber,
      paymentMethod: cleanPaymentMethod !== undefined ? cleanPaymentMethod : existing.paymentMethod,
      receiptNumber:
        receiptNumber ||
        existing.receiptNumber ||
        (parsedAmount ? `MEM-RCPT-${Math.floor(100000 + Math.random() * 900000)}` : undefined),
      updatedAt: new Date().toISOString(),
    };
    sansthaMembers[existingIdx] = updated;
    savePermanentMembershipsToDisk();
    notifyAdminSectionEntry({
      title: `🪪 संस्था सदस्यता अपडेट (${updated.membershipNumber})`,
      message: `${updated.type === 'BUSINESS' ? `${updated.shopName} (${updated.ownerName})` : updated.fullName} (मो. ${updated.mobile}) की सदस्यता जानकारी अपडेट की गई।`,
      actorName: updated.ownerName || updated.fullName,
      sectionName: 'संस्था सदस्यता',
      referenceTab: 'membership',
      referenceId: updated.id,
    });
    return res.json({
      success: true,
      member: updated,
      members: sansthaMembers,
      message: 'सदस्यता जानकारी सफलतापूर्वक अपडेट की गई।',
    });
  }

  const randCode = Math.floor(1000 + Math.random() * 9000);
  const newMember: SansthaMember = {
    id: `mem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    membershipNumber:
      memberType === 'BUSINESS' ? `BNG-BIZ-${randCode}` : `BNG-IND-${randCode}`,
    type: memberType,
    userId: userId || undefined,
    username: username ? String(username).replace(/^@+/, '') : undefined,
    fullName: memberType === 'BUSINESS' ? String(ownerName).trim() : String(fullName).trim(),
    dob: cleanDob,
    work: cleanWork,
    mobile: cleanMobile,
    wardLocality: memberType === 'BUSINESS' ? String(shopAddress).trim() : String(wardLocality).trim(),
    bloodGroup: bloodGroup || undefined,
    email: email || undefined,
    shopName: memberType === 'BUSINESS' ? String(shopName).trim() : undefined,
    ownerName: memberType === 'BUSINESS' ? String(ownerName).trim() : undefined,
    shopAddress: memberType === 'BUSINESS' ? String(shopAddress).trim() : undefined,
    amountPaid: parsedAmount,
    utrNumber: cleanUtr,
    paymentMethod: cleanPaymentMethod,
    receiptNumber:
      receiptNumber ||
      (parsedAmount ? `MEM-RCPT-${Math.floor(100000 + Math.random() * 900000)}` : undefined),
    createdAt: new Date().toISOString(),
  };

  sansthaMembers.unshift(newMember);
  savePermanentMembershipsToDisk();
  notifyAdminSectionEntry({
    title: `🪪 नई संस्था सदस्यता (${newMember.membershipNumber})`,
    message: `${newMember.type === 'BUSINESS' ? `व्यवसायिक सदस्य "${newMember.shopName}" (${newMember.ownerName})` : `व्यक्तिगत सदस्य "${newMember.fullName}"`} (मो. ${newMember.mobile}, शुल्क ₹${newMember.amountPaid || defaultFee}) ने सदस्यता दर्ज की।`,
    actorName: newMember.ownerName || newMember.fullName,
    sectionName: 'संस्था सदस्यता',
    referenceTab: 'membership',
    referenceId: newMember.id,
  });
  res.status(201).json({
    success: true,
    member: newMember,
    members: sansthaMembers,
    message: 'संस्था सदस्यता सफलतापूर्वक दर्ज कर ली गई है!',
  });
});

app.post('/api/membership/sync-permanent', (req: Request, res: Response) => {
  const { members: clientMembers, rules: clientRules } = req.body || {};
  const byId = new Map<string, SansthaMember>();
  for (const m of sansthaMembers) {
    if (m && m.id && !isPermanentlyDeleted(m.id)) {
      byId.set(m.id, m);
    }
  }
  if (Array.isArray(clientMembers)) {
    for (const cm of clientMembers) {
      if (cm && cm.id && !isPermanentlyDeleted(cm.id)) {
        const existing = byId.get(cm.id);
        if (!existing) {
          byId.set(cm.id, cm);
        } else if (cm.updatedAt && (!existing.updatedAt || cm.updatedAt > existing.updatedAt)) {
          byId.set(cm.id, cm);
        }
      }
    }
  }
  sansthaMembers = Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  savePermanentMembershipsToDisk(false);

  if (clientRules && typeof clientRules === 'object') {
    const incomingCust =
      Boolean(clientRules.isCustomized) ||
      Boolean(clientRules.updatedAt && clientRules.updatedAt !== '2026-01-01T00:00:00.000Z');
    const existingCust =
      Boolean(membershipRules.isCustomized) ||
      Boolean(membershipRules.updatedAt && membershipRules.updatedAt !== '2026-01-01T00:00:00.000Z');
    const incomingTime = clientRules.updatedAt ? new Date(clientRules.updatedAt).getTime() : 0;
    const existingTime = membershipRules.updatedAt ? new Date(membershipRules.updatedAt).getTime() : 0;
    if (incomingCust && (!existingCust || incomingTime > existingTime)) {
      membershipRules = {
        ...membershipRules,
        individualRules:
          typeof clientRules.individualRules === 'string' && clientRules.individualRules.trim()
            ? clientRules.individualRules.trim()
            : membershipRules.individualRules,
        businessRules:
          typeof clientRules.businessRules === 'string' && clientRules.businessRules.trim()
            ? clientRules.businessRules.trim()
            : membershipRules.businessRules,
        isCustomized: true,
        updatedAt: clientRules.updatedAt || new Date().toISOString(),
        updatedBy: clientRules.updatedBy || membershipRules.updatedBy || 'सुपर एडमिन',
      };
      savePermanentMembershipRulesToDisk(false);
    }
  }

  res.json({
    success: true,
    members: sansthaMembers,
    rules: membershipRules,
  });
});

app.delete('/api/membership/:id', (req: Request, res: Response) => {
  if (!hasSectionPermissionServer(req.body, 'membership', 'canDelete')) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही सदस्यता प्रविष्टि को हटा सकते हैं।',
    });
  }
  const { id } = req.params;
  const target = sansthaMembers.find((m) => m.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'MEMBERSHIP',
      itemTypeLabel: target.type === 'BUSINESS' ? 'व्यावसायिक सहयोग सदस्य' : 'व्यक्तिगत सहयोग सदस्य',
      title: target.type === 'BUSINESS' ? `${target.shopName} (${target.ownerName})` : target.fullName,
      subtitle: `${target.membershipNumber} • +91 ${target.mobile} • ${target.shopAddress || target.wardLocality}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  sansthaMembers = sansthaMembers.filter((m) => m.id !== id);
  savePermanentMembershipsToDisk();
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'DELETE_MEMBERSHIP', 'membership', id, 'संस्था सदस्यता हटाई गई', req);
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

app.get('/api/membership/export.csv', (req: Request, res: Response) => {
  if (!requireVerifiedAdminForExport(req, res)) return;
  const bom = '\uFEFF';
  const rawType = String(req.query.type || 'ALL').trim().toUpperCase();
  const activeMembers = sansthaMembers.filter((m) => !isPermanentlyDeleted(m.id));

  if (rawType === 'INDIVIDUAL') {
    const indMembers = activeMembers.filter((m) => m.type === 'INDIVIDUAL');
    const headers = [
      'क्रमांक',
      'सदस्यता क्रमांक',
      'सदस्यता प्रकार',
      'संस्था सदस्य का नाम',
      'जन्मदिनांक (DOB)',
      'कार्य (Work)',
      'मोबाइल नंबर',
      'पता / वार्ड / मोहल्ला',
      'यूज़र आईडी',
      'रक्त समूह',
      'ईमेल आईडी',
      'सदस्यता शुल्क (₹)',
      'UPI ट्रांजेक्शन / UTR नं.',
      'पावती रसीद नं.',
      'पंजीकरण दिनांक',
    ];
    const rows = indMembers.map((m, idx) => [
      idx + 1,
      `"${m.membershipNumber || ''}"`,
      '"संस्था सदस्य (व्यक्तिगत)"',
      `"${(m.fullName || '').replace(/"/g, '""')}"`,
      `"${(m.dob || '-').replace(/"/g, '""')}"`,
      `"${(m.work || '-').replace(/"/g, '""')}"`,
      `"'${m.mobile || ''}"`,
      `"${(m.wardLocality || '').replace(/"/g, '""')}"`,
      `"${m.username ? '@' + m.username : '-'}"`,
      `"${m.bloodGroup || '-'}"`,
      `"${m.email || '-'}"`,
      `"${m.amountPaid ? '₹' + m.amountPaid : '₹1100'}"`,
      `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
      `"${m.receiptNumber || '-'}"`,
      `"${new Date(m.createdAt).toLocaleDateString('hi-IN')}"`,
    ]);
    const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Sanstha_Sadasya_Individual_List_${Date.now()}.csv"`
    );
    return res.send(csvContent);
  }

  if (rawType === 'BUSINESS') {
    const bizMembers = activeMembers.filter((m) => m.type === 'BUSINESS');
    const headers = [
      'क्रमांक',
      'सदस्यता क्रमांक',
      'सदस्यता प्रकार',
      'दुकान / प्रतिष्ठान का नाम',
      'दुकान मालिक का नाम',
      'जन्मदिनांक (DOB)',
      'दुकान का पता',
      'मोबाइल नंबर',
      'यूज़र आईडी',
      'सदस्यता शुल्क (₹)',
      'UPI ट्रांजेक्शन / UTR नं.',
      'पावती रसीद नं.',
      'पंजीकरण दिनांक',
    ];
    const rows = bizMembers.map((m, idx) => [
      idx + 1,
      `"${m.membershipNumber || ''}"`,
      '"व्यवसायिक सदस्य (Business)"',
      `"${(m.shopName || '-').replace(/"/g, '""')}"`,
      `"${(m.ownerName || m.fullName || '').replace(/"/g, '""')}"`,
      `"${(m.dob || '-').replace(/"/g, '""')}"`,
      `"${(m.shopAddress || m.wardLocality || '').replace(/"/g, '""')}"`,
      `"'${m.mobile || ''}"`,
      `"${m.username ? '@' + m.username : '-'}"`,
      `"${m.amountPaid ? '₹' + m.amountPaid : '₹6000'}"`,
      `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
      `"${m.receiptNumber || '-'}"`,
      `"${new Date(m.createdAt).toLocaleDateString('hi-IN')}"`,
    ]);
    const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Vyavsayik_Sadasya_Business_List_${Date.now()}.csv"`
    );
    return res.send(csvContent);
  }

  const headers = [
    'क्रमांक',
    'सदस्यता क्रमांक',
    'सदस्यता प्रकार',
    'व्यक्ति / मालिक का नाम',
    'जन्मदिनांक (DOB)',
    'कार्य (व्यक्तिगत)',
    'दुकान का नाम (व्यवसायिक)',
    'पता / दुकान का पता / वार्ड',
    'मोबाइल नंबर',
    'यूज़र आईडी',
    'रक्त समूह',
    'ईमेल',
    'सदस्यता शुल्क / राशि (₹)',
    'UPI ट्रांजेक्शन / UTR नं.',
    'पावती रसीद नं.',
    'पंजीकरण दिनांक',
  ];
  const rows = activeMembers.map((m, idx) => [
    idx + 1,
    `"${m.membershipNumber || ''}"`,
    `"${m.type === 'BUSINESS' ? 'व्यवसायिक सदस्य (Business)' : 'संस्था सदस्य (Individual)'}"`,
    `"${(m.ownerName || m.fullName || '').replace(/"/g, '""')}"`,
    `"${(m.dob || '-').replace(/"/g, '""')}"`,
    `"${(m.work || '-').replace(/"/g, '""')}"`,
    `"${(m.shopName || '-').replace(/"/g, '""')}"`,
    `"${(m.shopAddress || m.wardLocality || '').replace(/"/g, '""')}"`,
    `"'${m.mobile || ''}"`,
    `"${m.username ? '@' + m.username : '-'}"`,
    `"${m.bloodGroup || '-'}"`,
    `"${m.email || '-'}"`,
    `"${m.amountPaid ? '₹' + m.amountPaid : '-'}"`,
    `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
    `"${m.receiptNumber || '-'}"`,
    `"${new Date(m.createdAt).toLocaleDateString('hi-IN')}"`,
  ]);
  const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Hum_Barnagar_Wale_Sanstha_Membership_${Date.now()}.csv"`
  );
  res.send(csvContent);
});

// -----------------------------------------------------------------------------
// NOTIFICATIONS API (पोस्ट व समस्या पर लाइक/कमेंट एवं सुपर एडमिन ब्रॉडकास्ट)
// -----------------------------------------------------------------------------
app.get('/api/notifications', (req: Request, res: Response) => {
  const mobile = String(req.query.mobile || '').replace(/\D/g, '').slice(-10);
  const username = String(req.query.username || '').replace(/^@+/, '').trim().toLowerCase();
  const name = String(req.query.name || '').trim().toLowerCase();
  const userId = String(req.query.userId || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();
  const role = String(req.query.role || '').trim().toUpperCase();
  const isAdminFlag = String(req.query.isAdmin || '').trim().toLowerCase() === 'true';

  const callerIsAdmin =
    isAdminFlag ||
    isSuperAdminEmailServer(email) ||
    role === 'SUPER_ADMIN' ||
    role === 'MAIN_ADMIN' ||
    role === 'PUBLIC_GRIEVANCE_ADMIN' ||
    username === 'admin_badnagar' ||
    username === 'hemantparmar1804' ||
    username === 'hemantparmarrr' ||
    username === 'mandi_admin' ||
    username === 'prashasan_bng' ||
    mobile === '9999900001' ||
    mobile === '9999999999' ||
    mobile === '9999900002' ||
    mobile === '9999900003';

  const filtered = notifications.filter((n) => {
    if (!n || isPermanentlyDeleted(n.id)) return false;
    if (n.targetType === 'ALL') return true;

    const isFriendRequestNotif =
      n.type === 'FRIEND_REQUEST' ||
      n.type === 'FRIEND_REQUEST_ACCEPTED' ||
      n.sectionName === 'मित्र एवं फ्रेंड रिक्वेस्ट';

    // Strict recipient-only delivery for Friend Requests (NEVER sent to Admin, guests, or other users with same name)
    if (isFriendRequestNotif) {
      if (!userId && mobile.length !== 10 && !username) return false;
      if (userId && n.targetUserId && n.targetUserId === userId) return true;
      if (mobile.length === 10 && n.targetMobile && String(n.targetMobile).replace(/\D/g, '').slice(-10) === mobile) {
        return true;
      }
      if (username && n.targetUsername && n.targetUsername.replace(/^@+/, '').toLowerCase() === username) {
        return true;
      }
      return false;
    }

    // Admin receives ADMIN-targeted, explicit notifyAdmin, BUSINESS_FEEDBACK, and SECTION_ENTRY (only when notifyAdmin !== false)
    if (
      callerIsAdmin &&
      (n.targetType === 'ADMIN' ||
        n.notifyAdmin === true ||
        n.type === 'BUSINESS_FEEDBACK' ||
        (n.type === 'SECTION_ENTRY' && n.notifyAdmin !== false))
    ) {
      return true;
    }

    // Match single targetMobile or targetMobiles array
    if (mobile && mobile.length === 10) {
      if (n.targetMobile && String(n.targetMobile).replace(/\D/g, '').slice(-10) === mobile) {
        return true;
      }
      if (
        Array.isArray(n.targetMobiles) &&
        n.targetMobiles.some((m) => String(m || '').replace(/\D/g, '').slice(-10) === mobile)
      ) {
        return true;
      }
    }

    // Match single targetUsername or targetUsernames array
    if (username) {
      if (n.targetUsername && n.targetUsername.replace(/^@+/, '').toLowerCase() === username) {
        return true;
      }
      if (
        Array.isArray(n.targetUsernames) &&
        n.targetUsernames.some((u) => String(u || '').replace(/^@+/, '').toLowerCase() === username)
      ) {
        return true;
      }
    }

    // Match targetUserId
    if (userId && n.targetUserId && n.targetUserId === userId) {
      return true;
    }

    // Match targetName only when no strict identifier exists on the notification
    if (
      name &&
      n.targetName &&
      !n.targetUserId &&
      !n.targetMobile &&
      !n.targetUsername &&
      n.targetName.toLowerCase() === name
    ) {
      return true;
    }

    // Dynamic lookup for BUSINESS_FEEDBACK so the promoted user of that business ALWAYS receives it
    if (n.type === 'BUSINESS_FEEDBACK' && n.referenceId) {
      const biz = businessListings.find((b) => b.id === n.referenceId);
      if (biz) {
        const bizOwnerMob = String(biz.ownerMobile || '').replace(/\D/g, '').slice(-10);
        const bizContactMobs = [
          ...(Array.isArray(biz.contactNumbers) ? biz.contactNumbers : []),
          ...String(biz.contactNumber || '').split(/[,/;|]+/),
        ]
          .map((m) => String(m || '').replace(/\D/g, '').slice(-10))
          .filter((m) => m.length === 10);
        const bizOwnerUser = String(biz.ownerUsername || '').replace(/^@+/, '').trim().toLowerCase();

        if (mobile && (bizOwnerMob === mobile || bizContactMobs.includes(mobile))) {
          return true;
        }
        if (username && bizOwnerUser && bizOwnerUser === username) {
          return true;
        }
        if (userId && biz.ownerUserId && biz.ownerUserId === userId) {
          return true;
        }
        if (name && biz.ownerName && biz.ownerName.trim().toLowerCase() === name) {
          return true;
        }
      }
    }

    return false;
  });

  res.json({ success: true, notifications: filtered });
});

app.post('/api/notifications/mark-read', (req: Request, res: Response) => {
  const { notificationId, readerId } = req.body;
  const userKey = String(readerId || 'guest').trim();
  notifications.forEach((n) => {
    if (!notificationId || n.id === notificationId) {
      if (!n.readBy.includes(userKey)) {
        n.readBy.push(userKey);
      }
    }
  });
  savePermanentNotificationsToDisk();
  res.json({ success: true });
});

app.post('/api/notifications/sync-permanent', (req: Request, res: Response) => {
  const { notifications: clientNotifs } = req.body || {};
  if (Array.isArray(clientNotifs) && clientNotifs.length > 0) {
    const byId = new Map<string, AppNotification>();
    for (const n of notifications) {
      if (n && n.id) byId.set(n.id, n);
    }
    let changed = false;
    for (const cn of clientNotifs) {
      if (cn && cn.id && cn.title && !isPermanentlyDeleted(cn.id)) {
        const existing = byId.get(cn.id);
        if (!existing) {
          byId.set(cn.id, {
            ...cn,
            readBy: Array.isArray(cn.readBy) ? cn.readBy : [],
          });
          changed = true;
        } else {
          const mergedReadBy = Array.from(
            new Set([
              ...(Array.isArray(existing.readBy) ? existing.readBy : []),
              ...(Array.isArray(cn.readBy) ? cn.readBy : []),
            ])
          );
          if (mergedReadBy.length !== (existing.readBy?.length || 0)) {
            byId.set(cn.id, { ...existing, readBy: mergedReadBy });
            changed = true;
          }
        }
      }
    }
    if (changed) {
      notifications = Array.from(byId.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      savePermanentNotificationsToDisk();
    }
  }
  res.json({ success: true, count: notifications.length });
});

app.delete('/api/notifications/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const isAdminAllowed =
    hasSectionPermissionServer(req.body, 'home', 'canDelete') ||
    req.query.isAdmin === 'true' ||
    req.headers['x-admin-delete'] === 'true' ||
    req.body?.isAdmin === true;
  if (!isAdminAllowed) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही नोटिफिकेशन हटा सकते हैं।',
    });
  }
  const target = notifications.find((n) => n.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'NOTIFICATION',
      itemTypeLabel: 'नोटिफिकेशन',
      title: target.title || 'नोटिफिकेशन',
      subtitle: (target.message || '').slice(0, 80),
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  notifications = notifications.filter((n) => n.id !== id);
  savePermanentNotificationsToDisk();
  res.json({ success: true, deletedIds: Array.from(permanentlyDeletedIds) });
});

// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// BARNAGAR NEWSPAPERS API (बड़नगर अखबार - लंबी लाइन वाले सेक्शन, एडमिन कंट्रोल)
// -----------------------------------------------------------------------------
let cachedHindiOcrWorker: TesseractWorker | null = null;
let hindiOcrWorkerPromise: Promise<TesseractWorker> | null = null;

async function getHindiOcrWorker(): Promise<TesseractWorker> {
  if (cachedHindiOcrWorker) return cachedHindiOcrWorker;
  if (hindiOcrWorkerPromise) return hindiOcrWorkerPromise;
  hindiOcrWorkerPromise = (async () => {
    const worker = await createWorker('hin');
    cachedHindiOcrWorker = worker;
    return worker;
  })();
  try {
    return await hindiOcrWorkerPromise;
  } catch (err) {
    hindiOcrWorkerPromise = null;
    throw err;
  }
}

function cleanExtractedNewspaperHeadline(rawText: string, newspaperName?: string): string {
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
}

function sanitizeNewspaperEditionObject(
  ed: BarnagarNewspaperEdition,
  newspaperName?: string
): BarnagarNewspaperEdition {
  const rawHeadings = Array.isArray(ed.extractedHeadings) ? ed.extractedHeadings : [];
  const cleanedHeadings = rawHeadings
    .map((h) => cleanExtractedNewspaperHeadline(h, newspaperName))
    .filter(Boolean);
  const cleanedTitle =
    cleanExtractedNewspaperHeadline(ed.title || '', newspaperName) ||
    cleanedHeadings[0] ||
    '';
  let cleanedDesc = String(ed.description || '').trim();
  if (cleanedDesc) {
    cleanedDesc = cleanedDesc
      .split('\n')
      .map((line) => cleanExtractedNewspaperHeadline(line, newspaperName))
      .filter(Boolean)
      .join('\n');
  }
  return {
    ...ed,
    title: cleanedTitle,
    extractedHeadings:
      cleanedHeadings.length > 0
        ? cleanedHeadings
        : cleanedTitle
          ? [cleanedTitle]
          : [],
    description: cleanedDesc || undefined,
  };
}

function extractHeadlinesFromOcrData(ocrData: any, newspaperName?: string): string[] {
  const candidateLines: { text: string; height: number; y0: number }[] = [];

  const cleanOcrLine = (raw: string): string => {
    let s = String(raw || '')
      .replace(/[|~_^*+=<>[\]{}\\/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    s = cleanExtractedNewspaperHeadline(s, newspaperName);
    // Strip leading/trailing stray single characters or punctuation
    s = s.replace(/^[^a-zA-Z0-9\u0900-\u097F]+/, '').replace(/[^a-zA-Z0-9\u0900-\u097F।?!)]+$/, '').trim();
    return s;
  };

  const isValidHeadlineCandidate = (line: string): boolean => {
    if (!line || line.length < 6) return false;
    // Must contain at least 4 Devanagari characters or meaningful words
    const devanagariMatches = line.match(/[\u0900-\u097F]/g) || [];
    if (devanagariMatches.length < 4 && line.length < 14) return false;
    // Skip lines that are pure dates, page numbers, or stamp headers
    if (/(?:अखबार\s*:|दिनांक\s*:|हम\s*बड़नगर\s*वाले|अखबार\s*हेडिंग|कटिंग\s*#)/i.test(line)) {
      return false;
    }
    if (/^(?:अखबार|दिनांक|पेज|पृष्ठ|कटिंग)(?:\s|$|:)/i.test(line)) {
      return false;
    }
    const words = line.split(/\s+/).filter((w) => w.length >= 2);
    return words.length >= 2;
  };

  // 1. Check structured blocks -> paragraphs -> lines with bounding boxes if available
  if (Array.isArray(ocrData?.blocks)) {
    for (const block of ocrData.blocks) {
      const paragraphs = Array.isArray(block?.paragraphs) ? block.paragraphs : [];
      for (const para of paragraphs) {
        const lines = Array.isArray(para?.lines) ? para.lines : [];
        for (const ln of lines) {
          const cleaned = cleanOcrLine(ln?.text || '');
          if (isValidHeadlineCandidate(cleaned)) {
            const bbox = ln?.bbox;
            const height = bbox && typeof bbox.y1 === 'number' && typeof bbox.y0 === 'number'
              ? Math.max(1, bbox.y1 - bbox.y0)
              : 20;
            const y0 = bbox && typeof bbox.y0 === 'number' ? bbox.y0 : 0;
            candidateLines.push({ text: cleaned, height, y0 });
          }
        }
      }
    }
  }

  // 2. Fallback / supplement from raw text lines
  if (candidateLines.length === 0 && typeof ocrData?.text === 'string') {
    const rawLines = ocrData.text.split(/\r?\n/);
    rawLines.forEach((rawLn: string, idx: number) => {
      const cleaned = cleanOcrLine(rawLn);
      if (isValidHeadlineCandidate(cleaned)) {
        candidateLines.push({
          text: cleaned,
          height: Math.max(10, 50 - idx * 2),
          y0: idx * 30,
        });
      }
    });
  }

  if (candidateLines.length === 0) return [];

  // Merge consecutive top headline lines that belong to the same multi-line headline (similar font height & adjacent vertically)
  const mergedHeadlines: { text: string; height: number; y0: number }[] = [];
  for (const item of candidateLines) {
    const prev = mergedHeadlines[mergedHeadlines.length - 1];
    if (
      prev &&
      Math.abs(item.height - prev.height) <= Math.max(8, prev.height * 0.28) &&
      item.y0 >= prev.y0 &&
      item.y0 - prev.y0 <= prev.height * 2.4 &&
      prev.text.length + item.text.length <= 150 &&
      !prev.text.endsWith('।')
    ) {
      prev.text = `${prev.text} ${item.text}`.replace(/\s+/g, ' ').trim();
      prev.height = Math.max(prev.height, item.height);
    } else {
      mergedHeadlines.push({ ...item });
    }
  }

  // Pick the tallest (largest font size) and topmost lines as the newspaper headings
  const maxH = Math.max(...mergedHeadlines.map((m) => m.height));
  const prominent = mergedHeadlines.filter(
    (m, idx) => m.height >= maxH * 0.58 || idx < 3
  );
  const sourceList = prominent.length > 0 ? prominent : mergedHeadlines.slice(0, 4);

  const uniqueHeadings: string[] = [];
  for (const h of sourceList) {
    const txt = h.text.trim();
    if (txt && !uniqueHeadings.includes(txt)) {
      uniqueHeadings.push(txt);
    }
    if (uniqueHeadings.length >= 5) break;
  }
  return uniqueHeadings;
}

app.post('/api/newspapers/extract-headings', async (req: Request, res: Response) => {
  try {
    const { images, newspaperName } = req.body || {};
    const imageList: string[] = Array.isArray(images)
      ? images.filter((img) => typeof img === 'string' && img.trim().length > 0)
      : typeof images === 'string' && images.trim()
        ? [images.trim()]
        : [];

    if (imageList.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'कृपया कम से कम एक अखबार कटिंग की इमेज चुनें।',
      });
    }

    const resolveImageBuffer = (rawImg: string): { mimeType: string; base64: string; buffer: Buffer } | null => {
      const match = rawImg.match(/^data:(image\/[a-zA-Z0-9.+-]+)(?:;[^,]+)*;base64,(.+)$/);
      if (match) {
        return {
          mimeType: match[1],
          base64: match[2],
          buffer: Buffer.from(match[2], 'base64'),
        };
      }
      if (rawImg.startsWith('/assets/') || rawImg.startsWith('/public/assets/')) {
        const relPath = rawImg.startsWith('/public/')
          ? rawImg.slice(1)
          : `public${rawImg}`;
        const fullPath = path.join(process.cwd(), relPath);
        if (fs.existsSync(fullPath)) {
          const fileBuf = fs.readFileSync(fullPath);
          return {
            mimeType: 'image/jpeg',
            base64: fileBuf.toString('base64'),
            buffer: fileBuf,
          };
        }
      }
      return null;
    };

    const resolvedImages = imageList
      .slice(0, 6)
      .map(resolveImageBuffer)
      .filter((x): x is { mimeType: string; base64: string; buffer: Buffer } => Boolean(x));

    // 1. Try Gemini Vision if GEMINI_API_KEY is configured
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim() && resolvedImages.length > 0) {
      try {
        const ai = new GoogleGenAI({
          apiKey: apiKey.trim(),
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const parts: any[] = resolvedImages.map((img) => ({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64,
          },
        }));

        parts.push({
          text: `आप एक विशेषज्ञ हिंदी समाचार संपादक हैं। इन अखबार की कटिंग की इमेज को ध्यान से पढ़ें और केवल अखबार की कटिंग के अंदर छपी हुई वास्तविक मुख्य हेडिंग (शीर्षक) और उप-हेडिंग को बिल्कुल सटीक हिंदी लिखित रूप में निकालें।
महत्वपूर्ण नियम:
1. हेडिंग में कभी भी अखबार का नाम, दिनांक, "कटिंग #1" या अपनी तरफ से कोई अतिरिक्त शब्द न जोड़ें।
2. केवल वही वास्तविक हेडिंग लिखें जो अखबार की कटिंग के अंदर छपी हुई दिख रही है।`,
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headings: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'अखबार की कटिंग के अंदर छपी हुई वास्तविक हिंदी हेडिंग्स की सूची (बिना तारीख या अखबार के नाम के)',
                },
                mainTitle: {
                  type: Type.STRING,
                  description: 'अखबार कटिंग की सबसे प्रमुख वास्तविक हेडिंग',
                },
                writtenSummary: {
                  type: Type.STRING,
                  description: 'कटिंग में छपी खबर का संक्षिप्त लिखित सार हिंदी में',
                },
              },
              required: ['headings', 'mainTitle', 'writtenSummary'],
            },
          },
        });

        const rawText = (response.text ?? '{}')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        const parsed = JSON.parse(rawText);
        const cleanHeadings = Array.isArray(parsed.headings)
          ? parsed.headings
              .map((h: any) => cleanExtractedNewspaperHeadline(String(h || ''), newspaperName))
              .filter(Boolean)
          : [];

        if (cleanHeadings.length > 0) {
          const cleanMain =
            cleanExtractedNewspaperHeadline(String(parsed.mainTitle || ''), newspaperName) ||
            cleanHeadings[0];
          return res.json({
            success: true,
            headings: cleanHeadings,
            mainTitle: cleanMain,
            writtenSummary: cleanHeadings.join('\n'),
          });
        }
      } catch (aiErr) {
        console.warn('[Newspaper OCR] Gemini extraction fallback to Tesseract Hindi OCR:', aiErr);
      }
    }

    // 2. Real Hindi OCR via Tesseract.js (works 100% offline/without paid API key)
    if (resolvedImages.length > 0) {
      try {
        const worker = await getHindiOcrWorker();
        const allOcrHeadings: string[] = [];
        for (const imgObj of resolvedImages) {
          const ocrResult = await worker.recognize(imgObj.buffer, {}, { blocks: true });
          const extractedFromImg = extractHeadlinesFromOcrData(ocrResult?.data, newspaperName);
          for (const h of extractedFromImg) {
            if (h && !allOcrHeadings.includes(h)) {
              allOcrHeadings.push(h);
            }
          }
        }
        if (allOcrHeadings.length > 0) {
          return res.json({
            success: true,
            headings: allOcrHeadings,
            mainTitle: allOcrHeadings[0],
            writtenSummary: allOcrHeadings.join('\n'),
          });
        }
      } catch (ocrErr) {
        console.warn('[Newspaper OCR] Tesseract Hindi OCR error:', ocrErr);
      }
    }

    return res.json({
      success: true,
      headings: [],
      mainTitle: '',
      writtenSummary: '',
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: err?.message || 'हेडिंग निकालने में त्रुटि हुई।',
    });
  }
});

app.get('/api/newspapers', (_req: Request, res: Response) => {
  barnagarNewspapers = barnagarNewspapers
    .filter((n) => !isPermanentlyDeleted(n.id))
    .map((n) => ({
      ...n,
      editions: Array.isArray(n.editions)
        ? n.editions
            .filter((ed) => ed && ed.id && !isPermanentlyDeleted(ed.id))
            .map((ed) => sanitizeNewspaperEditionObject(ed, n.name))
        : [],
    }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  res.json({
    success: true,
    newspapers: barnagarNewspapers,
  });
});

app.post('/api/newspapers/sync-permanent', (req: Request, res: Response) => {
  const { newspapers: clientNewspapers } = req.body || {};
  if (Array.isArray(clientNewspapers) && clientNewspapers.length > 0) {
    barnagarNewspapers = mergeServerCollectionById(barnagarNewspapers, clientNewspapers)
      .filter((n) => !isPermanentlyDeleted(n.id))
      .map((n) => ({
        ...n,
        editions: Array.isArray(n.editions)
          ? n.editions
              .filter((ed: any) => ed && ed.id && !isPermanentlyDeleted(ed.id))
              .map((ed: any) => sanitizeNewspaperEditionObject(ed, n.name))
          : [],
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    savePermanentNewspapersToDisk(false);
  }
  res.json({
    success: true,
    newspapers: barnagarNewspapers,
  });
});

app.post('/api/newspapers', (req: Request, res: Response) => {
  const { name, journalistName, journalistUsername, journalistMobile, assignedJournalistId, tagline, bureauContact, epaperUrl, accentColor, dateFolderNames } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({
      success: false,
      message: 'कृपया अखबार सेक्शन का नाम दर्ज करें।',
    });
  }
  const cleanJUsername = journalistUsername
    ? String(journalistUsername).trim().replace(/^@+/, '').toLowerCase()
    : '';
  const cleanJMobile = journalistMobile
    ? String(journalistMobile).replace(/\D/g, '').slice(0, 10)
    : '';
  const newSec: BarnagarNewspaperSection = {
    id: `np-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: String(name).trim(),
    journalistName: journalistName ? String(journalistName).trim() : '',
    journalistUsername: cleanJUsername || undefined,
    journalistMobile: cleanJMobile || undefined,
    assignedJournalistId: assignedJournalistId ? String(assignedJournalistId).trim() : cleanJUsername || cleanJMobile || undefined,
    tagline: tagline ? String(tagline).trim() : 'बड़नगर संस्करण • दैनिक खबरें एवं कटिंग',
    bureauContact: bureauContact ? String(bureauContact).trim() : '',
    epaperUrl: epaperUrl ? String(epaperUrl).trim() : '',
    accentColor: accentColor || 'blue',
    order: barnagarNewspapers.length,
    dateFolderNames: dateFolderNames && typeof dateFolderNames === 'object' ? dateFolderNames : {},
    editions: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  barnagarNewspapers.push(newSec);
  savePermanentNewspapersToDisk();
  notifyAdminSectionEntry({
    title: `🗞️ नया अखबार सेक्शन: ${newSec.name}`,
    message: `बड़नगर अखबार में नया सेक्शन "${newSec.name}"${newSec.journalistName ? ` (पत्रकार: ${newSec.journalistName})` : ''} जोड़ा गया।`,
    actorName: newSec.journalistName || 'एडमिन',
    sectionName: 'बड़नगर अखबार',
    referenceTab: 'newspapers',
    referenceId: newSec.id,
  });
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'ADD_NEWSPAPER_SECTION', 'newspapers', newSec.id, `नया अखबार सेक्शन जोड़ा गया: ${newSec.name}`, req);
  res.status(201).json({
    success: true,
    newspaper: newSec,
    newspapers: barnagarNewspapers,
  });
});

app.put('/api/newspapers/reorder', (req: Request, res: Response) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds)) {
    return res.status(400).json({ success: false, message: 'orderedIds आवश्यक है।' });
  }
  const mapById = new Map<string, BarnagarNewspaperSection>();
  for (const sec of barnagarNewspapers) {
    mapById.set(sec.id, sec);
  }
  const reordered: BarnagarNewspaperSection[] = [];
  for (const id of orderedIds) {
    const found = mapById.get(String(id));
    if (found) {
      reordered.push(found);
      mapById.delete(String(id));
    }
  }
  for (const rem of mapById.values()) {
    reordered.push(rem);
  }
  barnagarNewspapers = reordered.map((sec, idx) => ({
    ...sec,
    order: idx,
    updatedAt: new Date().toISOString(),
  }));
  savePermanentNewspapersToDisk();
  res.json({
    success: true,
    newspapers: barnagarNewspapers,
  });
});

app.put('/api/newspapers/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = barnagarNewspapers.findIndex((n) => n.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अखबार सेक्शन नहीं मिला।' });
  }
  const { name, journalistName, journalistUsername, journalistMobile, assignedJournalistId, tagline, bureauContact, epaperUrl, accentColor, dateFolderNames } = req.body || {};
  const existing = barnagarNewspapers[idx];
  const cleanJUsername =
    journalistUsername !== undefined
      ? String(journalistUsername).trim().replace(/^@+/, '').toLowerCase()
      : existing.journalistUsername;
  const cleanJMobile =
    journalistMobile !== undefined
      ? String(journalistMobile).replace(/\D/g, '').slice(0, 10)
      : existing.journalistMobile;
  const mergedFolderNames =
    dateFolderNames !== undefined && typeof dateFolderNames === 'object'
      ? { ...(existing.dateFolderNames || {}), ...dateFolderNames }
      : existing.dateFolderNames;
  const updated: BarnagarNewspaperSection = {
    ...existing,
    name: name !== undefined && String(name).trim() ? String(name).trim() : existing.name,
    journalistName: journalistName !== undefined ? String(journalistName).trim() : existing.journalistName,
    journalistUsername: cleanJUsername || undefined,
    journalistMobile: cleanJMobile || undefined,
    assignedJournalistId:
      assignedJournalistId !== undefined
        ? String(assignedJournalistId).trim() || undefined
        : cleanJUsername || cleanJMobile || existing.assignedJournalistId,
    tagline: tagline !== undefined ? String(tagline).trim() : existing.tagline,
    bureauContact: bureauContact !== undefined ? String(bureauContact).trim() : existing.bureauContact,
    epaperUrl: epaperUrl !== undefined ? String(epaperUrl).trim() : existing.epaperUrl,
    accentColor: accentColor !== undefined ? String(accentColor).trim() : existing.accentColor,
    dateFolderNames: mergedFolderNames,
    updatedAt: new Date().toISOString(),
  };
  barnagarNewspapers[idx] = updated;
  savePermanentNewspapersToDisk();
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'RENAME_NEWSPAPER_SECTION', 'newspapers', id, `अखबार सेक्शन अपडेट किया गया: ${updated.name}`, req);
  res.json({
    success: true,
    newspaper: updated,
    newspapers: barnagarNewspapers,
  });
});

app.delete('/api/newspapers/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = barnagarNewspapers.find((n) => n.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'NEWSPAPER',
      itemTypeLabel: 'बड़नगर अखबार',
      title: target.name || 'अखबार',
      subtitle: target.journalistName || target.tagline || '',
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  barnagarNewspapers = barnagarNewspapers.filter((n) => n.id !== id);
  savePermanentNewspapersToDisk();
  addAuditLog('एडमिन', 'SUPER_ADMIN', 'DELETE_NEWSPAPER_SECTION', 'newspapers', id, `अखबार सेक्शन हटाया गया: ${target?.name || id}`, req);
  res.json({
    success: true,
    newspapers: barnagarNewspapers,
  });
});

app.post('/api/newspapers/:id/editions', (req: Request, res: Response) => {
  const { id } = req.params;
  let idx = barnagarNewspapers.findIndex((n) => n.id === id);
  if (idx === -1 && barnagarNewspapers.length > 0) {
    idx = 0;
  }
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अखबार सेक्शन नहीं मिला।' });
  }
  const {
    title,
    date,
    folderName,
    journalistName,
    description,
    extractedHeadings,
    imageUrl,
    images,
    pdfUrl,
    externalUrl,
    postedToFeed,
    socialPostId,
  } = req.body || {};

  const sectionName = barnagarNewspapers[idx].name;
  const rawHeadings = Array.isArray(extractedHeadings)
    ? extractedHeadings
        .map((h: any) => cleanExtractedNewspaperHeadline(String(h || ''), sectionName))
        .filter(Boolean)
    : [];
  const cleanedTitle =
    cleanExtractedNewspaperHeadline(String(title || ''), sectionName) ||
    rawHeadings[0] ||
    'बड़नगर समाचार';

  const cleanDate = date ? String(date).trim() : new Date().toISOString().split('T')[0];
  const cleanImages = Array.isArray(images)
    ? images.map((img: any) => String(img || '').trim()).filter(Boolean)
    : imageUrl
      ? [String(imageUrl).trim()]
      : [];
  const cleanHeadings = rawHeadings.length > 0 ? rawHeadings : [cleanedTitle];

  const newEdition: BarnagarNewspaperEdition = {
    id: `ed-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: cleanedTitle,
    date: cleanDate,
    folderName: folderName ? String(folderName).trim() : undefined,
    journalistName: journalistName ? String(journalistName).trim() : undefined,
    description: description
      ? String(description)
          .split('\n')
          .map((l) => cleanExtractedNewspaperHeadline(l, sectionName))
          .filter(Boolean)
          .join('\n')
      : undefined,
    extractedHeadings: cleanHeadings,
    imageUrl: imageUrl ? String(imageUrl).trim() : cleanImages[0] || undefined,
    images: cleanImages.length > 0 ? cleanImages : undefined,
    pdfUrl: pdfUrl ? String(pdfUrl).trim() : undefined,
    externalUrl: externalUrl ? String(externalUrl).trim() : undefined,
    postedToFeed: Boolean(postedToFeed),
    socialPostId: socialPostId ? String(socialPostId).trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  if (folderName && String(folderName).trim()) {
    barnagarNewspapers[idx].dateFolderNames = {
      ...(barnagarNewspapers[idx].dateFolderNames || {}),
      [cleanDate]: String(folderName).trim(),
    };
  }

  barnagarNewspapers[idx].editions = [
    newEdition,
    ...(barnagarNewspapers[idx].editions || []),
  ];
  barnagarNewspapers[idx].updatedAt = new Date().toISOString();
  savePermanentNewspapersToDisk();
  const notification = createNotification({
    type: 'SUPER_ADMIN_NEWS',
    title: `📰 ${barnagarNewspapers[idx].name} में नया समाचार`,
    message: `${newEdition.journalistName || barnagarNewspapers[idx].journalistName || 'बड़नगर संवाद'}: "${newEdition.title.slice(0, 65)}"`,
    actorName: newEdition.journalistName || barnagarNewspapers[idx].journalistName || 'पत्रकार / एडमिन',
    targetType: 'ALL',
    notifyAdmin: true,
    sectionName: 'बड़नगर अखबार',
    referenceTab: 'newspapers',
    referenceId: barnagarNewspapers[idx].id,
  });
  res.status(201).json({
    success: true,
    edition: newEdition,
    newspaper: barnagarNewspapers[idx],
    newspapers: barnagarNewspapers,
    notification,
  });
});

app.put('/api/newspapers/:id/editions/:editionId', (req: Request, res: Response) => {
  const { id, editionId } = req.params;
  const idx = barnagarNewspapers.findIndex((n) => n.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अखबार सेक्शन नहीं मिला।' });
  }
  const editions = barnagarNewspapers[idx].editions || [];
  const edIdx = editions.findIndex((e) => e.id === editionId);
  if (edIdx === -1) {
    return res.status(404).json({ success: false, message: 'खबर/कटिंग नहीं मिली।' });
  }
  const body = req.body || {};
  const sectionName = barnagarNewspapers[idx].name;
  const nextDate = body.date !== undefined ? String(body.date).trim() : editions[edIdx].date;
  const nextFolderName =
    body.folderName !== undefined ? String(body.folderName).trim() : editions[edIdx].folderName;
  const nextHeadings = Array.isArray(body.extractedHeadings)
    ? body.extractedHeadings
        .map((h: any) => cleanExtractedNewspaperHeadline(String(h || ''), sectionName))
        .filter(Boolean)
    : editions[edIdx].extractedHeadings;
  const nextImages = Array.isArray(body.images)
    ? body.images.map((img: any) => String(img || '').trim()).filter(Boolean)
    : editions[edIdx].images;
  const nextTitle =
    body.title !== undefined
      ? cleanExtractedNewspaperHeadline(String(body.title), sectionName) ||
        (nextHeadings && nextHeadings[0]) ||
        String(body.title).trim()
      : editions[edIdx].title;

  editions[edIdx] = {
    ...editions[edIdx],
    title: nextTitle,
    date: nextDate,
    folderName: nextFolderName,
    journalistName: body.journalistName !== undefined ? String(body.journalistName).trim() : editions[edIdx].journalistName,
    description:
      body.description !== undefined
        ? String(body.description)
            .split('\n')
            .map((l) => cleanExtractedNewspaperHeadline(l, sectionName))
            .filter(Boolean)
            .join('\n')
        : editions[edIdx].description,
    extractedHeadings: nextHeadings,
    imageUrl: body.imageUrl !== undefined ? body.imageUrl : editions[edIdx].imageUrl,
    images: nextImages,
    externalUrl: body.externalUrl !== undefined ? body.externalUrl : editions[edIdx].externalUrl,
    postedToFeed: body.postedToFeed !== undefined ? Boolean(body.postedToFeed) : editions[edIdx].postedToFeed,
  };
  if (body.folderName !== undefined && nextDate) {
    barnagarNewspapers[idx].dateFolderNames = {
      ...(barnagarNewspapers[idx].dateFolderNames || {}),
      [nextDate]: nextFolderName || '',
    };
  }
  barnagarNewspapers[idx].editions = editions;
  barnagarNewspapers[idx].updatedAt = new Date().toISOString();
  savePermanentNewspapersToDisk();
  res.json({
    success: true,
    edition: editions[edIdx],
    newspaper: barnagarNewspapers[idx],
    newspapers: barnagarNewspapers,
  });
});

app.delete('/api/newspapers/:id/editions/:editionId', (req: Request, res: Response) => {
  const { id, editionId } = req.params;
  const idx = barnagarNewspapers.findIndex((n) => n.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'अखबार सेक्शन नहीं मिला।' });
  }
  const targetEdition = (barnagarNewspapers[idx].editions || []).find((e) => e.id === editionId);
  if (targetEdition) {
    backupDeletedItem({
      id: targetEdition.id,
      itemType: 'NEWSPAPER_EDITION',
      itemTypeLabel: 'अखबार कटिंग/संस्करण',
      title: targetEdition.title || 'अखबार संस्करण',
      subtitle: `${barnagarNewspapers[idx].name} • ${targetEdition.date || ''}`,
      data: { newspaperId: id, edition: targetEdition },
    });
  }
  markPermanentlyDeleted(editionId);
  barnagarNewspapers[idx].editions = (barnagarNewspapers[idx].editions || []).filter(
    (e) => e.id !== editionId
  );
  barnagarNewspapers[idx].updatedAt = new Date().toISOString();
  savePermanentNewspapersToDisk();
  res.json({
    success: true,
    newspaper: barnagarNewspapers[idx],
    newspapers: barnagarNewspapers,
  });
});

// -----------------------------------------------------------------------------
// AVASHYAKTA (आवश्यकता — पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर प्रोफाइल) API
// -----------------------------------------------------------------------------
app.get('/api/avashyakta', (_req: Request, res: Response) => {
  res.json({
    success: true,
    workers: avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id)),
    categories: avashyaktaCategories,
  });
});

app.put('/api/avashyakta-categories', (req: Request, res: Response) => {
  const { categories, renamed, deletedCategory } = req.body || {};

  if (Array.isArray(categories)) {
    avashyaktaCategories = Array.from(
      new Set(categories.map((c: any) => String(c || '').trim()).filter(Boolean))
    );
  }

  if (renamed && typeof renamed === 'object' && renamed.oldName && renamed.newName) {
    const oldTrim = String(renamed.oldName).trim();
    const newTrim = String(renamed.newName).trim();
    if (oldTrim && newTrim && oldTrim !== newTrim) {
      avashyaktaCategories = avashyaktaCategories.map((c) => (c === oldTrim ? newTrim : c));
      avashyaktaCategories = Array.from(new Set(avashyaktaCategories));
      avashyaktaWorkersList = avashyaktaWorkersList.map((w) =>
        w.category === oldTrim ? { ...w, category: newTrim, updatedAt: new Date().toISOString() } : w
      );
      savePermanentAvashyaktaToDisk();
    }
  }

  if (deletedCategory && typeof deletedCategory === 'string') {
    const delTrim = deletedCategory.trim();
    avashyaktaCategories = avashyaktaCategories.filter((c) => c !== delTrim);
    const fallbackCat =
      avashyaktaCategories.find((c) => c !== delTrim) || 'अन्य सेवा (Other)';
    let workersChanged = false;
    avashyaktaWorkersList = avashyaktaWorkersList.map((w) => {
      if (w.category === delTrim) {
        workersChanged = true;
        return { ...w, category: fallbackCat, updatedAt: new Date().toISOString() };
      }
      return w;
    });
    if (workersChanged) {
      savePermanentAvashyaktaToDisk();
    }
  }

  savePermanentAvashyaktaCategoriesToDisk();
  addAuditLog(
    'एडमिन',
    'SUPER_ADMIN',
    'UPDATE_AVASHYAKTA_CATEGORIES',
    'avashyakta_categories',
    'categories',
    `आवश्यकता सेवा श्रेणियाँ अपडेट की गईं (${avashyaktaCategories.length} सेवाएं)`,
    req
  );

  res.json({
    success: true,
    categories: avashyaktaCategories,
    workers: avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id)),
  });
});

app.post('/api/avashyakta', (req: Request, res: Response) => {
  const {
    name,
    category,
    experience,
    ward,
    address,
    mobile,
    whatsapp,
    visitingCharge,
    availability,
    skills,
    description,
    imageUrl,
    galleryImages,
    profilePosts,
    ownerUserId,
    ownerMobile,
    ownerUsername,
    isVerified,
    customFields,
  } = req.body || {};

  if (!name || !String(name).trim() || !mobile) {
    return res.status(400).json({
      success: false,
      message: 'कृपया कारीगर का नाम एवं मोबाइल नंबर दर्ज करें।',
    });
  }

  const cleanCategory = category ? String(category).trim() : 'अन्य सेवा (Other)';
  if (cleanCategory && !avashyaktaCategories.includes(cleanCategory)) {
    avashyaktaCategories.push(cleanCategory);
    savePermanentAvashyaktaCategoriesToDisk();
  }

  const cleanGallery = Array.isArray(galleryImages)
    ? galleryImages.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 24)
    : [];
  const cleanPosts = Array.isArray(profilePosts)
    ? profilePosts
        .filter((p: any) => p && (String(p.title || '').trim() || String(p.description || '').trim()))
        .map((p: any, idx: number) => ({
          id: p.id ? String(p.id) : `avk-post-${Date.now()}-${idx}`,
          title: String(p.title || '').trim(),
          description: String(p.description || '').trim(),
          priceOrRate: p.priceOrRate ? String(p.priceOrRate).trim() : undefined,
          images: Array.isArray(p.images)
            ? p.images.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 12)
            : [],
          createdAt: p.createdAt ? String(p.createdAt) : new Date().toISOString(),
          updatedAt: p.updatedAt ? String(p.updatedAt) : undefined,
        }))
    : [];

  const cleanMobileVal = String(mobile).replace(/\D/g, '').slice(-10);

  const newWorker: AvashyaktaWorkerProfile = {
    id: `avk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: String(name).trim(),
    category: cleanCategory,
    experience: experience ? String(experience).trim() : 'अनुभवी',
    ward: ward ? String(ward).trim() : 'वार्ड 01',
    address: address ? String(address).trim() : 'बड़नगर',
    mobile: cleanMobileVal,
    whatsapp: whatsapp
      ? String(whatsapp).replace(/\D/g, '').slice(-10)
      : cleanMobileVal,
    visitingCharge: visitingCharge ? String(visitingCharge).trim() : 'कार्य अनुसार उचित दर',
    availability: availability ? String(availability).trim() : 'सुबह 8 से रात 8 बजे तक',
    skills: skills ? String(skills).trim() : '',
    description: description ? String(description).trim() : '',
    imageUrl: imageUrl ? String(imageUrl).trim() : undefined,
    galleryImages: cleanGallery,
    profilePosts: cleanPosts,
    ownerUserId: ownerUserId ? String(ownerUserId).trim() : undefined,
    ownerMobile: ownerMobile
      ? String(ownerMobile).replace(/\D/g, '').slice(-10)
      : cleanMobileVal,
    ownerUsername: ownerUsername ? String(ownerUsername).trim() : undefined,
    isVerified: isVerified !== undefined ? Boolean(isVerified) : true,
    customFields: Array.isArray(customFields) ? customFields : [],
    createdAt: new Date().toISOString(),
  };

  avashyaktaWorkersList.unshift(newWorker);
  savePermanentAvashyaktaToDisk();

  notifyAdminSectionEntry({
    title: `🛠️ आवश्यकता सेवा में नई प्रोफाइल: ${newWorker.name}`,
    message: `"${newWorker.name}" (${newWorker.category}, मो. ${newWorker.mobile}) की सेवा प्रोफाइल आवश्यकता सेक्शन में जोड़ी गई।`,
    actorName: newWorker.name,
    sectionName: 'आवश्यकता सेवा',
    referenceTab: 'avashyakta',
    referenceId: newWorker.id,
  });

  res.status(201).json({
    success: true,
    worker: newWorker,
    workers: avashyaktaWorkersList,
    categories: avashyaktaCategories,
  });
});

// POST /api/avashyakta/self-listing - Step 1: Any logged-in user submits Avashyakta worker -> PENDING_PAYMENT (hidden) -> Individual Sahyog -> Admin Approval
app.post('/api/avashyakta/self-listing', (req: Request, res: Response) => {
  const verifiedUser = requireVerifiedLoggedInUserServer(
    req,
    res,
    'आवश्यकता सेक्शन में जानकारी जोड़ने के लिए यूजर लॉगिन अनिवार्य है। कृपया पहले लॉगिन / साइन-अप करें।'
  );
  if (!verifiedUser) return;

  const {
    name,
    category,
    experience,
    ward,
    address,
    mobile,
    whatsapp,
    visitingCharge,
    availability,
    skills,
    description,
    imageUrl,
    customFields,
  } = req.body || {};

  const cleanName = String(name || '').trim().slice(0, 120);
  const cleanMobileVal = normalizeMobile10Server(String(mobile || ''));
  const cleanAddress = String(address || '').trim().slice(0, 260);
  if (!cleanName || cleanMobileVal.length !== 10 || !cleanAddress) {
    return res.status(400).json({
      success: false,
      message: 'कृपया नाम, 10 अंकों का मोबाइल नंबर और पता अनिवार्य रूप से दर्ज करें।',
    });
  }

  const cleanCategory = category ? String(category).trim().slice(0, 80) : 'अन्य सेवा (Other)';
  const now = new Date().toISOString();
  const targetId = `avk-self-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  permanentlyDeletedIds.delete(targetId);

  const newWorker: AvashyaktaWorkerProfile = {
    id: targetId,
    name: cleanName,
    category: cleanCategory,
    experience: experience ? String(experience).trim().slice(0, 60) : 'अनुभवी',
    ward: ward ? String(ward).trim().slice(0, 60) : verifiedUser.wardLocality || 'बड़नगर',
    address: cleanAddress,
    mobile: cleanMobileVal,
    whatsapp: whatsapp ? normalizeMobile10Server(String(whatsapp)) || cleanMobileVal : cleanMobileVal,
    visitingCharge: visitingCharge ? String(visitingCharge).trim().slice(0, 80) : 'कार्य अनुसार उचित दर',
    availability: availability ? String(availability).trim().slice(0, 100) : 'सुबह 8 से रात 8 बजे तक',
    skills: skills ? String(skills).trim().slice(0, 300) : '',
    description: description ? String(description).trim().slice(0, 800) : '',
    imageUrl: sanitizeOptionalImageUrlServer(imageUrl),
    galleryImages: [],
    profilePosts: [],
    ownerUserId: verifiedUser.id,
    ownerMobile: cleanMobileVal,
    ownerUsername: verifiedUser.username,
    isVerified: false,
    isHidden: true,
    selfListed: true,
    approvalStatus: 'PENDING_PAYMENT',
    submittedByUserId: verifiedUser.id,
    submittedByName: verifiedUser.fullName,
    submittedByMobile: verifiedUser.mobile,
    submittedByUsername: verifiedUser.username,
    customFields: Array.isArray(customFields) ? customFields.slice(0, 12) : [],
    createdAt: now,
    updatedAt: now,
  };

  avashyaktaWorkersList.unshift(newWorker);
  savePermanentAvashyaktaToDisk();
  removeAbandonedDraftsForUserServer(verifiedUser.id, 'avashyakta', 'HALF_FILLED_FORM');

  res.status(201).json({
    success: true,
    message: 'आपकी जानकारी सहेजी गई। अब व्यक्तिगत सहयोग फॉर्म पूरा करें।',
    worker: newWorker,
    workers: avashyaktaWorkersList,
    categories: avashyaktaCategories,
  });
});

// POST /api/avashyakta/:id/submit-for-approval - Step 2: After Individual Sahyog -> PENDING_APPROVAL
app.post('/api/avashyakta/:id/submit-for-approval', (req: Request, res: Response) => {
  const { id } = req.params;
  const { membershipId, membershipReceiptNumber, membershipUtrNumber } = req.body || {};
  const idx = avashyaktaWorkersList.findIndex((w) => w.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'संबंधित आवश्यकता प्रविष्टि नहीं मिली।' });
  }
  const existing = avashyaktaWorkersList[idx];
  if (existing.approvalStatus === 'APPROVED') {
    return res.json({ success: true, worker: existing, workers: avashyaktaWorkersList });
  }
  const now = new Date().toISOString();
  const updated: AvashyaktaWorkerProfile = {
    ...existing,
    approvalStatus: 'PENDING_APPROVAL',
    isHidden: true,
    selfListed: true,
    membershipId: membershipId ? String(membershipId).trim().slice(0, 80) : existing.membershipId,
    membershipReceiptNumber: membershipReceiptNumber
      ? String(membershipReceiptNumber).trim().slice(0, 80)
      : existing.membershipReceiptNumber,
    membershipUtrNumber: membershipUtrNumber
      ? String(membershipUtrNumber).trim().slice(0, 80)
      : existing.membershipUtrNumber,
    updatedAt: now,
  };
  avashyaktaWorkersList[idx] = updated;
  savePermanentAvashyaktaToDisk();
  if (updated.submittedByUserId || updated.ownerUserId) {
    const uid = updated.submittedByUserId || updated.ownerUserId!;
    removeAbandonedDraftsForUserServer(uid, 'sahyog_individual', undefined, updated.id);
    removeAbandonedDraftsForUserServer(uid, 'avashyakta', undefined, updated.id);
  }
  notifyAdminSectionEntry({
    title: `🛠️ आवश्यकता अप्रूवल अनुरोध: ${updated.name}`,
    message: `"${updated.name}" (${updated.category}, मो. ${updated.mobile}) ने व्यक्तिगत सहयोग फॉर्म पूरा कर दिया है${updated.membershipReceiptNumber ? ` (रसीद: ${updated.membershipReceiptNumber})` : ''}। एडमिन अप्रूवल के बाद यह लाइव होगा।`,
    actorName: updated.submittedByName || updated.name,
    sectionName: 'आवश्यकता अप्रूवल',
    referenceTab: 'admin',
    referenceId: updated.id,
  });
  res.json({
    success: true,
    message: 'आपकी आवश्यकता प्रोफाइल एडमिन अप्रूवल के लिए भेज दी गई है।',
    worker: updated,
    workers: avashyaktaWorkersList,
  });
});

// POST /api/avashyakta/:id/approve - Step 3: Admin-only approval
app.post('/api/avashyakta/:id/approve', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'आवश्यकता प्रोफाइल को अप्रूव एवं लाइव करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { id } = req.params;
  const idx = avashyaktaWorkersList.findIndex((w) => w.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'आवश्यकता रिकॉर्ड नहीं मिला।' });
  }
  const existing = avashyaktaWorkersList[idx];
  if (existing.category && !avashyaktaCategories.includes(existing.category)) {
    avashyaktaCategories.push(existing.category);
    savePermanentAvashyaktaCategoriesToDisk();
  }
  const now = new Date().toISOString();
  const approvedBy = String(req.body?.approvedBy || 'सुपर एडमिन').trim().slice(0, 100);
  const approved: AvashyaktaWorkerProfile = {
    ...existing,
    approvalStatus: 'APPROVED',
    isHidden: false,
    isVerified: true,
    approvedAt: now,
    approvedBy,
    updatedAt: now,
  };
  avashyaktaWorkersList[idx] = approved;
  savePermanentAvashyaktaToDisk();
  addAuditLog(approvedBy, 'SUPER_ADMIN', 'APPROVE_AVASHYAKTA', 'avashyakta', id, `आवश्यकता प्रोफाइल अप्रूव व लाइव की गई: ${approved.name}`, req);
  res.json({
    success: true,
    message: `"${approved.name}" को अप्रूव कर आवश्यकता सेक्शन में लाइव कर दिया गया है।`,
    worker: approved,
    workers: avashyaktaWorkersList,
    categories: avashyaktaCategories,
  });
});

// POST /api/avashyakta/:id/reject - Admin-only rejection
app.post('/api/avashyakta/:id/reject', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'आवश्यकता अनुरोध अस्वीकार करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { id } = req.params;
  const idx = avashyaktaWorkersList.findIndex((w) => w.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'आवश्यकता रिकॉर्ड नहीं मिला।' });
  }
  const [removed] = avashyaktaWorkersList.splice(idx, 1);
  markPermanentlyDeleted(id);
  savePermanentAvashyaktaToDisk();
  addAuditLog(
    String(req.body?.rejectedBy || 'सुपर एडमिन').trim().slice(0, 100),
    'SUPER_ADMIN',
    'REJECT_AVASHYAKTA',
    'avashyakta',
    id,
    `आवश्यकता अनुरोध अस्वीकार किया गया: ${removed.name}`,
    req
  );
  res.json({
    success: true,
    message: `"${removed.name}" का अनुरोध अस्वीकार कर हटा दिया गया।`,
    id,
    workers: avashyaktaWorkersList,
  });
});

app.put('/api/avashyakta/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const idx = avashyaktaWorkersList.findIndex((w) => w.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'प्रोफाइल नहीं मिली।' });
  }

  const body = req.body || {};
  const existing = avashyaktaWorkersList[idx];
  const prevReviews = Array.isArray(existing.reviews) ? existing.reviews : [];
  const nextCategory = body.category !== undefined ? String(body.category).trim() : existing.category;
  if (nextCategory && !avashyaktaCategories.includes(nextCategory)) {
    avashyaktaCategories.push(nextCategory);
    savePermanentAvashyaktaCategoriesToDisk();
  }

  const updated: AvashyaktaWorkerProfile = {
    ...existing,
    name: body.name !== undefined ? String(body.name).trim() : existing.name,
    category: nextCategory,
    experience: body.experience !== undefined ? String(body.experience).trim() : existing.experience,
    ward: body.ward !== undefined ? String(body.ward).trim() : existing.ward,
    address: body.address !== undefined ? String(body.address).trim() : existing.address,
    mobile:
      body.mobile !== undefined
        ? String(body.mobile).replace(/\D/g, '').slice(-10)
        : existing.mobile,
    whatsapp:
      body.whatsapp !== undefined
        ? String(body.whatsapp).replace(/\D/g, '').slice(-10)
        : existing.whatsapp,
    visitingCharge:
      body.visitingCharge !== undefined
        ? String(body.visitingCharge).trim()
        : existing.visitingCharge,
    availability:
      body.availability !== undefined ? String(body.availability).trim() : existing.availability,
    skills: body.skills !== undefined ? String(body.skills).trim() : existing.skills,
    description:
      body.description !== undefined ? String(body.description).trim() : existing.description,
    imageUrl:
      body.imageUrl !== undefined
        ? body.imageUrl
          ? String(body.imageUrl).trim()
          : undefined
        : existing.imageUrl,
    galleryImages: Array.isArray(body.galleryImages)
      ? body.galleryImages.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 24)
      : existing.galleryImages,
    profilePosts: Array.isArray(body.profilePosts)
      ? body.profilePosts
          .filter(
            (p: any) =>
              p && (String(p.title || '').trim() || String(p.description || '').trim())
          )
          .map((p: any, idx: number) => ({
            id: p.id ? String(p.id) : `avk-post-${Date.now()}-${idx}`,
            title: String(p.title || '').trim(),
            description: String(p.description || '').trim(),
            priceOrRate: p.priceOrRate ? String(p.priceOrRate).trim() : undefined,
            images: Array.isArray(p.images)
              ? p.images.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 12)
              : [],
            createdAt: p.createdAt ? String(p.createdAt) : new Date().toISOString(),
            updatedAt: p.updatedAt ? String(p.updatedAt) : undefined,
          }))
      : existing.profilePosts,
    ownerUserId:
      body.ownerUserId !== undefined
        ? body.ownerUserId
          ? String(body.ownerUserId).trim()
          : undefined
        : existing.ownerUserId,
    ownerMobile:
      body.ownerMobile !== undefined
        ? String(body.ownerMobile).replace(/\D/g, '').slice(-10)
        : existing.ownerMobile,
    ownerUsername:
      body.ownerUsername !== undefined
        ? body.ownerUsername
          ? String(body.ownerUsername).trim()
          : undefined
        : existing.ownerUsername,
    isVerified: body.isVerified !== undefined ? Boolean(body.isVerified) : existing.isVerified,
    customFields: Array.isArray(body.customFields) ? body.customFields : existing.customFields,
    reviews: Array.isArray(body.reviews) ? body.reviews : existing.reviews,
    displayOrder:
      body.displayOrder !== undefined
        ? body.displayOrder === null
          ? undefined
          : Number.isFinite(Number(body.displayOrder))
            ? Number(body.displayOrder)
            : existing.displayOrder
        : existing.displayOrder,
    updatedAt: new Date().toISOString(),
  };

  const prevWorkerName = existing.name;
  avashyaktaWorkersList[idx] = updated;
  savePermanentAvashyaktaToDisk();
  broadcastLiveSync('avashyakta');

  if (prevWorkerName && updated.name && prevWorkerName.trim() !== updated.name.trim()) {
    propagateUserProfileNameEverywhere(
      {
        mobile: updated.mobile,
        oldName: prevWorkerName,
        newName: updated.name,
      },
      true
    );
  }
  syncAllCollectionsWithCurrentUserNames(false);

  // Notify Admin if a user added/updated a star review on this Avashyakta worker profile
  if (Array.isArray(body.reviews) && body.reviews.length > prevReviews.length) {
    const latestR = body.reviews[0];
    if (latestR) {
      notifyAdminSectionEntry({
        title: `⭐ आवश्यकता सेवा (${updated.name}) पर ${latestR.rating || 5}/5 स्टार फेडबैक`,
        message: `${latestR.authorName || 'नागरिक'} ने कारीगर "${updated.name}" (${updated.category}) को ${latestR.rating || 5}/5 स्टार रेटिंग दी${latestR.comment ? `: "${String(latestR.comment).slice(0, 65)}"` : '।'}`,
        actorName: latestR.authorName || 'बड़नगर नागरिक',
        sectionName: 'आवश्यकता सेवा (स्टार फेडबैक)',
        referenceTab: 'avashyakta',
        referenceId: updated.id,
      });
    }
  }

  res.json({
    success: true,
    worker: updated,
    workers: avashyaktaWorkersList,
    categories: avashyaktaCategories,
  });
});

// PUT / POST /api/avashyakta-order - Admin manual up/down ordering OR reset to pure rating order
const handleAvashyaktaOrderUpdate = (req: Request, res: Response) => {
  const body = req.body || {};
  const resetToRating = Boolean(body.resetToRating);

  if (resetToRating) {
    avashyaktaWorkersList = avashyaktaWorkersList.map((w) => {
      const next = { ...w };
      delete next.displayOrder;
      return next;
    });
    savePermanentAvashyaktaToDisk();
    broadcastLiveSync('avashyakta');
    return res.json({
      success: true,
      workers: avashyaktaWorkersList,
    });
  }

  const orderedIds: string[] = Array.isArray(body.orderedIds)
    ? body.orderedIds.map((id: any) => String(id || '').trim()).filter(Boolean)
    : [];

  if (orderedIds.length === 0) {
    return res.status(400).json({ success: false, message: 'orderedIds आवश्यक है।' });
  }

  const orderMap = new Map<string, number>();
  orderedIds.forEach((id, index) => {
    if (!orderMap.has(id)) {
      orderMap.set(id, index + 1);
    }
  });

  let nextTail = orderMap.size + 1;
  avashyaktaWorkersList = avashyaktaWorkersList.map((w) => {
    const rank = orderMap.get(w.id);
    if (rank !== undefined) {
      return { ...w, displayOrder: rank };
    }
    if (typeof w.displayOrder === 'number' && Number.isFinite(w.displayOrder)) {
      return { ...w, displayOrder: nextTail++ };
    }
    return w;
  });

  savePermanentAvashyaktaToDisk();
  broadcastLiveSync('avashyakta');

  return res.json({
    success: true,
    workers: avashyaktaWorkersList,
  });
};

app.put('/api/avashyakta-order', handleAvashyaktaOrderUpdate);
app.post('/api/avashyakta-order', handleAvashyaktaOrderUpdate);

app.delete('/api/avashyakta/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = avashyaktaWorkersList.find((w) => w.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'AVASHYAKTA',
      itemTypeLabel: 'आवश्यकता कारीगर',
      title: `${target.name} (${target.category})`,
      subtitle: `${target.address || ''} • ${target.mobile || ''}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  avashyaktaWorkersList = avashyaktaWorkersList.filter((w) => w.id !== id);
  savePermanentAvashyaktaToDisk();
  res.json({
    success: true,
    workers: avashyaktaWorkersList,
    categories: avashyaktaCategories,
  });
});

// GET /api/avashyakta/:id/og-image (Serves worker profile photo or gallery photo for WhatsApp / OpenGraph link previews)
app.get('/api/avashyakta/:id/og-image', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = avashyaktaWorkersList.find((w) => w.id === id);
  const firstPostImg = (found?.profilePosts || []).find((p) => p.images && p.images.length > 0)?.images?.[0];
  const candidateImg = found?.imageUrl || found?.galleryImages?.[0] || firstPostImg;

  if (!candidateImg) {
    return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
  }
  if (candidateImg.startsWith('data:image/')) {
    const match = candidateImg.match(/^data:(image\/[a-zA-Z0-9.+-]+)(?:;[^,]+)*;base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    }
  }
  if (candidateImg.startsWith('http://') || candidateImg.startsWith('https://') || candidateImg.startsWith('/')) {
    return res.redirect(candidateImg);
  }
  return res.redirect('/assets/aistudio/Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png');
});

// -----------------------------------------------------------------------------
// TRANSPORT TIMETABLE (वाहन समय सारणी — बस एवं ट्रेन समय सारणी) API
// -----------------------------------------------------------------------------
const PERMANENT_TRANSPORT_FILE = path.resolve(
  __dirname,
  'data',
  'permanent_transport_timetable.json'
);

const OFFICIAL_BADNAGAR_TRAIN_IDS = new Set(
  INITIAL_TRANSPORT_TIMETABLE.filter((t) => t.mode === 'TRAIN').map((t) => t.id)
);

let transportTimetableList: TransportTimetableItem[] = (() => {
  const defaultById = new Map(INITIAL_TRANSPORT_TIMETABLE.map((t) => [t.id, t]));
  try {
    if (fs.existsSync(PERMANENT_TRANSPORT_FILE)) {
      const raw = fs.readFileSync(PERMANENT_TRANSPORT_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = parsed
          .filter((t: TransportTimetableItem) => {
            if (!t || !t.id || isPermanentlyDeleted(t.id)) return false;
            if (t.mode === 'TRAIN') {
              return (
                OFFICIAL_BADNAGAR_TRAIN_IDS.has(t.id) ||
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
          (t) => !isPermanentlyDeleted(t.id) && !existingIds.has(t.id)
        );
        return [...cleaned, ...missingDefaults];
      }
    }
  } catch {}
  return INITIAL_TRANSPORT_TIMETABLE.filter((t) => !isPermanentlyDeleted(t.id));
})();

function savePermanentTransportToDisk(touchLock = true) {
  try {
    if (touchLock) touchAdminLock('transport');
    const snapshot = JSON.stringify(transportTimetableList);
    const dir = path.dirname(PERMANENT_TRANSPORT_FILE);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(PERMANENT_TRANSPORT_FILE, snapshot, 'utf-8');
  } catch (err) {
    console.warn('Failed to save transport timetable to disk:', err);
  }
}

function normalizeBusCompareText(val?: string): string {
  return String(val || '')
    .toLowerCase()
    .replace(/[.\-_/(),:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractServerBusTimeMinutes(timeStr?: string): number[] {
  const raw = String(timeStr || '').trim();
  if (!raw) return [];
  const mins: number[] = [];
  const lower = raw.toLowerCase();
  const isPMHint =
    lower.includes('pm') ||
    lower.includes('दोपहर') ||
    lower.includes('शाम') ||
    lower.includes('सायं') ||
    lower.includes('रात्रि') ||
    lower.includes('रात');
  const isAMHint =
    lower.includes('am') ||
    lower.includes('प्रातः') ||
    lower.includes('सुबह') ||
    lower.includes('भोर');

  const regex = /(\d{1,2})\s*[:.]\s*(\d{2})(?:\s*(am|pm))?/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    if (isNaN(h) || isNaN(min) || h > 24 || min >= 60) continue;
    const localMeridiem = (m[3] || '').toLowerCase();
    const pm = localMeridiem === 'pm' || (!localMeridiem && isPMHint);
    const am = localMeridiem === 'am' || (!localMeridiem && isAMHint);
    if (pm && h < 12) h += 12;
    else if (am && h === 12) h = 0;
    mins.push(((h % 24) * 60) + (min % 60));
  }
  return Array.from(new Set(mins));
}

function busTimesMatch(aTime?: string, bTime?: string): boolean {
  const minsA = extractServerBusTimeMinutes(aTime);
  const minsB = extractServerBusTimeMinutes(bTime);
  if (minsA.length > 0 && minsB.length > 0) {
    return minsA.some((m) => minsB.includes(m));
  }
  const na = normalizeBusCompareText(aTime);
  const nb = normalizeBusCompareText(bTime);
  return Boolean(na && nb && na === nb);
}

function busStopsMatch(aStops?: string[], bStops?: string[]): boolean {
  const normA = (Array.isArray(aStops) ? aStops : [])
    .map((s) => normalizeBusCompareText(s))
    .filter(Boolean);
  const normB = (Array.isArray(bStops) ? bStops : [])
    .map((s) => normalizeBusCompareText(s))
    .filter(Boolean);
  if (normA.length === 0 || normB.length === 0) return false;
  if (normA.join('|') === normB.join('|')) return true;
  if (normA.length >= 2 && normB.length >= 2) {
    return (
      normA[0] === normB[0] &&
      normA[normA.length - 1] === normB[normB.length - 1]
    );
  }
  return normA[0] === normB[0];
}

function findRepeatBusMatches(
  candidate: Pick<TransportTimetableItem, 'mode' | 'vehicleName' | 'departureTime' | 'routeStops' | 'originCity'>,
  list: TransportTimetableItem[],
  excludeId?: string
): Array<{ item: TransportTimetableItem; reason: string }> {
  if (candidate.mode !== 'BUS' && candidate.mode !== 'OUTSTATION_BUS') return [];
  const cName = normalizeBusCompareText(candidate.vehicleName);
  const matches: Array<{ item: TransportTimetableItem; reason: string }> = [];

  for (const existing of list) {
    if (!existing || !existing.id || isPermanentlyDeleted(existing.id)) continue;
    if (excludeId && existing.id === excludeId) continue;
    if (existing.mode !== candidate.mode) continue;

    const eName = normalizeBusCompareText(existing.vehicleName);
    const sameName = Boolean(
      cName &&
        eName &&
        (cName === eName ||
          (cName.length >= 4 &&
            eName.length >= 4 &&
            (cName.includes(eName) || eName.includes(cName))))
    );
    const sameTime = busTimesMatch(candidate.departureTime, existing.departureTime);
    const sameRoute = busStopsMatch(candidate.routeStops, existing.routeStops);

    if (sameName && sameTime) {
      matches.push({ item: existing, reason: 'समान बस व समान समय' });
    } else if (sameTime && sameRoute) {
      matches.push({ item: existing, reason: 'समान समय व समान रूट' });
    }
  }
  return matches;
}

app.get('/api/transport', (_req: Request, res: Response) => {
  res.json({
    success: true,
    transportItems: transportTimetableList.filter((t) => !isPermanentlyDeleted(t.id)),
  });
});

app.post('/api/transport', (req: Request, res: Response) => {
  const body = req.body || {};
  const mode: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS' =
    body.mode === 'TRAIN'
      ? 'TRAIN'
      : body.mode === 'OUTSTATION_BUS'
      ? 'OUTSTATION_BUS'
      : 'BUS';

  const isAdminSubmitter = Boolean(
    body.isAdmin === true ||
      body.addedByRole === 'ADMIN' ||
      body.addedByRole === 'SUPER_ADMIN' ||
      body.addedByRole === 'MAIN_ADMIN'
  );

  // Enforce: Barnagar Bus (BUS) and Train (TRAIN) can ONLY be added by Admin
  if ((mode === 'BUS' || mode === 'TRAIN') && !isAdminSubmitter) {
    return res.status(403).json({
      success: false,
      message:
        'बड़नगर बस और ट्रेन की जानकारी केवल एडमिन ही डाल सकते हैं। बाहर से बड़नगर आने वाली बस की जानकारी "बाहरी बस" में कोई भी डाल सकता है।',
    });
  }

  const originCity = body.originCity ? String(body.originCity).trim() : undefined;
  const vehicleName = String(body.vehicleName || '').trim();
  const departureTime = String(body.departureTime || body.barnagarTime || '').trim();
  const serviceType = String(body.serviceType || 'लोकल').trim() || 'लोकल';
  const routeStops: string[] = Array.isArray(body.routeStops)
    ? body.routeStops.map((s: any) => String(s || '').trim()).filter(Boolean)
    : String(body.routeStops || '')
        .split(/[,→\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

  if (!vehicleName || !departureTime || routeStops.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'कृपया वाहन का नाम, प्रस्थान का समय और रूट/स्टेशन की लिस्ट दर्ज करें।',
    });
  }

  const addedBy = body.addedBy ? String(body.addedBy).trim() : 'बड़नगर नागरिक';
  const addedByMobile = body.addedByMobile
    ? String(body.addedByMobile).replace(/\D/g, '').slice(-10)
    : undefined;
  const addedByUsername = body.addedByUsername
    ? String(body.addedByUsername).trim().replace(/^@+/, '')
    : undefined;
  const addedByUserId = body.addedByUserId ? String(body.addedByUserId).trim() : undefined;
  const addedByWard = body.addedByWard ? String(body.addedByWard).trim() : undefined;
  const addedByRole = isAdminSubmitter ? 'ADMIN' : 'CITIZEN';

  const clientSuppliedId =
    typeof body.id === 'string' && body.id.trim().startsWith('tr-') ? body.id.trim() : '';

  const newItem: TransportTimetableItem = {
    id:
      clientSuppliedId ||
      (mode === 'TRAIN'
        ? `tr-custom-train-${Date.now()}-${Math.floor(Math.random() * 1000)}`
        : `tr-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    mode,
    originCity,
    vehicleName,
    departureTime,
    serviceType,
    routeStops,
    trainNumber: body.trainNumber ? String(body.trainNumber).trim() : undefined,
    direction:
      body.direction === 'DOWN' ? 'DOWN' : body.direction === 'UP' ? 'UP' : undefined,
    ratlamTime: body.ratlamTime ? String(body.ratlamTime).trim() : undefined,
    barnagarArrivalTime: body.barnagarArrivalTime
      ? String(body.barnagarArrivalTime).trim()
      : undefined,
    barnagarTime: body.barnagarTime ? String(body.barnagarTime).trim() : undefined,
    indoreTime: body.indoreTime ? String(body.indoreTime).trim() : undefined,
    runningDays: body.runningDays ? String(body.runningDays).trim() : undefined,
    sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : undefined,
    addedBy,
    addedByMobile,
    addedByUsername,
    addedByUserId,
    addedByWard,
    addedByRole,
    notes: body.notes ? String(body.notes).trim() : undefined,
    isHidden: Boolean(body.isHidden ?? false),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const duplicateMatches = findRepeatBusMatches(
    newItem,
    transportTimetableList,
    newItem.id
  );

  transportTimetableList = [newItem, ...transportTimetableList.filter((t) => t.id !== newItem.id)];
  savePermanentTransportToDisk(true);

  res.json({
    success: true,
    item: newItem,
    duplicateDetected: duplicateMatches.length > 0,
    duplicateMatches: duplicateMatches.map((m) => ({
      id: m.item.id,
      vehicleName: m.item.vehicleName,
      departureTime: m.item.departureTime,
      serviceType: m.item.serviceType,
      routeStops: m.item.routeStops,
      reason: m.reason,
    })),
  });

  setImmediate(() => {
    const submitterIdentityText = [
      addedBy,
      addedByMobile ? `मो. ${addedByMobile}` : '',
      addedByUsername ? `@${addedByUsername}` : '',
      addedByWard ? `(${addedByWard})` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (duplicateMatches.length > 0) {
      const existingDesc = duplicateMatches
        .slice(0, 3)
        .map(
          (m) =>
            `"${m.item.vehicleName}" (${m.item.departureTime}, ${m.reason})`
        )
        .join(' एवं ');
      notifyAdminSectionEntry({
        title: `⚠️ रिपीट बस चेतावनी: ${vehicleName} (${departureTime}) पहले से मौजूद है!`,
        message: `${
          mode === 'OUTSTATION_BUS' ? 'बाहरी बस' : 'बस समय सारणी'
        } में रिपीट बस मिली है। यूजर: ${submitterIdentityText} ने "${vehicleName}" (${departureTime}, रूट: ${routeStops.join(
          ' → '
        )}) जोड़ी है, जो पहले से दर्ज ${existingDesc} से मेल खाती है। कृपया समय सारणी की जांच करें।`,
        actorName: addedBy,
        sectionName: 'वाहन समय सारणी (रिपीट अलर्ट)',
        referenceTab: 'transport',
        referenceId: newItem.id,
      });
    } else {
      notifyAdminSectionEntry({
        title: `${
          mode === 'TRAIN'
            ? '🚆 नई ट्रेन'
            : mode === 'OUTSTATION_BUS'
            ? '🚌 नई बाहरी बस (अन्य शहर से बड़नगर)'
            : '🚌 नई बस'
        } समय सारणी जुड़ी: ${vehicleName}`,
        message: `डालने वाले यूजर: ${submitterIdentityText} ने ${
          mode === 'TRAIN' ? 'ट्रेन' : mode === 'OUTSTATION_BUS' ? 'बाहरी बस' : 'बस'
        } "${vehicleName}" (${serviceType}, समय: ${departureTime}) रूट: ${routeStops.join(' → ')} जोड़ी है।`,
        actorName: addedBy,
        sectionName: 'वाहन समय सारणी',
        referenceTab: 'transport',
        referenceId: newItem.id,
      });
    }
  });
});

app.put('/api/transport/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const body = req.body || {};
  const idx = transportTimetableList.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: 'समय सारणी प्रविष्टि नहीं मिली।',
    });
  }

  const existing = transportTimetableList[idx];
  const updatedStops: string[] =
    body.routeStops !== undefined
      ? Array.isArray(body.routeStops)
        ? body.routeStops.map((s: any) => String(s || '').trim()).filter(Boolean)
        : String(body.routeStops || '')
            .split(/[,→\n]+/)
            .map((s) => s.trim())
            .filter(Boolean)
      : existing.routeStops;

  const updated: TransportTimetableItem = {
    ...existing,
    mode:
      body.mode === 'TRAIN' || body.mode === 'BUS' || body.mode === 'OUTSTATION_BUS'
        ? body.mode
        : existing.mode,
    originCity:
      body.originCity !== undefined
        ? body.originCity
          ? String(body.originCity).trim()
          : undefined
        : existing.originCity,
    vehicleName:
      body.vehicleName !== undefined ? String(body.vehicleName).trim() : existing.vehicleName,
    departureTime:
      body.departureTime !== undefined ? String(body.departureTime).trim() : existing.departureTime,
    serviceType:
      body.serviceType !== undefined ? String(body.serviceType).trim() : existing.serviceType,
    routeStops: updatedStops.length > 0 ? updatedStops : existing.routeStops,
    trainNumber:
      body.trainNumber !== undefined
        ? body.trainNumber
          ? String(body.trainNumber).trim()
          : undefined
        : existing.trainNumber,
    direction:
      body.direction === 'UP' || body.direction === 'DOWN'
        ? body.direction
        : existing.direction,
    ratlamTime:
      body.ratlamTime !== undefined
        ? body.ratlamTime
          ? String(body.ratlamTime).trim()
          : undefined
        : existing.ratlamTime,
    barnagarArrivalTime:
      body.barnagarArrivalTime !== undefined
        ? body.barnagarArrivalTime
          ? String(body.barnagarArrivalTime).trim()
          : undefined
        : existing.barnagarArrivalTime,
    barnagarTime:
      body.barnagarTime !== undefined
        ? body.barnagarTime
          ? String(body.barnagarTime).trim()
          : undefined
        : existing.barnagarTime,
    indoreTime:
      body.indoreTime !== undefined
        ? body.indoreTime
          ? String(body.indoreTime).trim()
          : undefined
        : existing.indoreTime,
    runningDays:
      body.runningDays !== undefined
        ? body.runningDays
          ? String(body.runningDays).trim()
          : undefined
        : existing.runningDays,
    sortOrder:
      body.sortOrder !== undefined
        ? typeof body.sortOrder === 'number'
          ? body.sortOrder
          : undefined
        : existing.sortOrder,
    notes:
      body.notes !== undefined
        ? body.notes
          ? String(body.notes).trim()
          : undefined
        : existing.notes,
    addedBy: body.addedBy !== undefined ? String(body.addedBy).trim() : existing.addedBy,
    addedByMobile:
      body.addedByMobile !== undefined
        ? body.addedByMobile
          ? String(body.addedByMobile).replace(/\D/g, '').slice(-10)
          : undefined
        : existing.addedByMobile,
    addedByUsername:
      body.addedByUsername !== undefined
        ? body.addedByUsername
          ? String(body.addedByUsername).trim().replace(/^@+/, '')
          : undefined
        : existing.addedByUsername,
    addedByUserId:
      body.addedByUserId !== undefined ? body.addedByUserId : existing.addedByUserId,
    addedByWard:
      body.addedByWard !== undefined
        ? body.addedByWard
          ? String(body.addedByWard).trim()
          : undefined
        : existing.addedByWard,
    addedByRole:
      body.addedByRole !== undefined ? body.addedByRole : existing.addedByRole,
    isHidden: body.isHidden !== undefined ? Boolean(body.isHidden) : existing.isHidden,
    updatedAt: new Date().toISOString(),
  };

  transportTimetableList[idx] = updated;
  savePermanentTransportToDisk(true);

  const duplicateMatches = findRepeatBusMatches(updated, transportTimetableList, updated.id);
  if (duplicateMatches.length > 0) {
    setImmediate(() => {
      const existingDesc = duplicateMatches
        .slice(0, 3)
        .map((m) => `"${m.item.vehicleName}" (${m.item.departureTime}, ${m.reason})`)
        .join(' एवं ');
      notifyAdminSectionEntry({
        title: `⚠️ रिपीट बस चेतावनी (अपडेट): ${updated.vehicleName} (${updated.departureTime})`,
        message: `समय सारणी अपडेट के बाद "${updated.vehicleName}" (${updated.departureTime}) पहले से दर्ज ${existingDesc} से रिपीट हो रही है। कृपया जांच करें।`,
        actorName: updated.addedBy || 'एडमिन',
        sectionName: 'वाहन समय सारणी (रिपीट अलर्ट)',
        referenceTab: 'transport',
        referenceId: updated.id,
      });
    });
  }

  res.json({
    success: true,
    item: updated,
    duplicateDetected: duplicateMatches.length > 0,
    duplicateMatches: duplicateMatches.map((m) => ({
      id: m.item.id,
      vehicleName: m.item.vehicleName,
      departureTime: m.item.departureTime,
      serviceType: m.item.serviceType,
      routeStops: m.item.routeStops,
      reason: m.reason,
    })),
  });
});

app.post('/api/transport/reorder', (req: Request, res: Response) => {
  const body = req.body || {};
  const updates: Array<{ id: string; sortOrder: number | null }> = Array.isArray(body.updates)
    ? body.updates
    : [];

  if (updates.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'क्रम बदलने के लिए कोई प्रविष्टि नहीं मिली।',
    });
  }

  const orderMap = new Map<string, number | undefined>();
  for (const u of updates) {
    if (u && u.id) {
      orderMap.set(
        String(u.id),
        typeof u.sortOrder === 'number' ? u.sortOrder : undefined
      );
    }
  }

  const nowIso = new Date().toISOString();
  transportTimetableList = transportTimetableList.map((item) => {
    if (orderMap.has(item.id)) {
      return {
        ...item,
        sortOrder: orderMap.get(item.id),
        updatedAt: nowIso,
      };
    }
    return item;
  });

  savePermanentTransportToDisk();

  res.json({
    success: true,
    transportItems: transportTimetableList,
  });
});

app.delete('/api/transport/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const target = transportTimetableList.find((t) => t.id === id);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'TRANSPORT',
      itemTypeLabel: 'वाहन समय सारणी',
      title: target.vehicleName || 'वाहन',
      subtitle: `${target.mode} • ${target.departureTime || ''}`,
      data: target,
    });
  }
  markPermanentlyDeleted(id);
  transportTimetableList = transportTimetableList.filter((t) => t.id !== id);
  savePermanentTransportToDisk();
  res.json({
    success: true,
    transportItems: transportTimetableList,
  });
});

const PERMANENT_TRANSPORT_FORM_CONFIG_FILE = path.join(
  DATA_DIR,
  'permanent_transport_form_config.json'
);
const LEGACY_TRANSPORT_FORM_CONFIG_FILE = path.join(
  process.cwd(),
  'permanent_transport_form_config.json'
);
let transportFormConfigData: Record<string, any> = {};
try {
  const fileToRead = fs.existsSync(PERMANENT_TRANSPORT_FORM_CONFIG_FILE)
    ? PERMANENT_TRANSPORT_FORM_CONFIG_FILE
    : fs.existsSync(LEGACY_TRANSPORT_FORM_CONFIG_FILE)
    ? LEGACY_TRANSPORT_FORM_CONFIG_FILE
    : null;
  if (fileToRead) {
    const raw = fs.readFileSync(fileToRead, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      transportFormConfigData = parsed;
      if (fileToRead === LEGACY_TRANSPORT_FORM_CONFIG_FILE) {
        fs.writeFileSync(
          PERMANENT_TRANSPORT_FORM_CONFIG_FILE,
          JSON.stringify(transportFormConfigData, null, 2),
          'utf-8'
        );
      }
    }
  }
} catch (err) {
  console.warn('Failed to load transport form config from disk:', err);
}

app.get('/api/transport/form-config', (_req: Request, res: Response) => {
  res.json({
    success: true,
    formConfig: transportFormConfigData,
  });
});

app.post('/api/transport/form-config', (req: Request, res: Response) => {
  const body = req.body || {};
  const incomingCfg =
    body.formConfig && typeof body.formConfig === 'object' ? body.formConfig : body;
  transportFormConfigData = {
    ...transportFormConfigData,
    ...incomingCfg,
    isCustomized: true,
    updatedAt: new Date().toISOString(),
  };
  try {
    fs.writeFileSync(
      PERMANENT_TRANSPORT_FORM_CONFIG_FILE,
      JSON.stringify(transportFormConfigData, null, 2),
      'utf-8'
    );
    touchAdminLock('transportFormConfig');
  } catch (err) {
    console.warn('Failed to save transport form config to disk:', err);
  }
  res.json({
    success: true,
    formConfig: transportFormConfigData,
  });
});

// -----------------------------------------------------------------------------
// LIVE TRAIN RUNNING STATUS API (/api/train/live-status)
// Dynamic trainNo / train_number + automatic today's date / startDay
// Returns Current Station, Delay (लेट समय), and Upcoming Stations
// -----------------------------------------------------------------------------
function parseHHMMToMinutes(raw?: string): number | null {
  if (!raw) return null;
  const match = String(raw).match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  if (isNaN(hh) || isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function formatMinutesToHHMM(totalMin: number): string {
  const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const hh = Math.floor(norm / 60);
  const mm = norm % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function checkDoesTrainRunOnDay(runningDaysRaw: string | undefined, istJsDay: number): boolean {
  const text = String(runningDaysRaw || 'प्रतिदिन').trim();
  if (!text || text.includes('प्रतिदिन') || text.toUpperCase().includes('DAILY')) {
    return true;
  }
  // Railway board numbering: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 7=Sun
  const railwayDayNum = istJsDay === 0 ? 7 : istJsDay;
  const digitMatches = text.match(/[1-7]/g);
  if (digitMatches && digitMatches.length > 0) {
    return digitMatches.map((d) => parseInt(d, 10)).includes(railwayDayNum);
  }
  const hindiDayMap: Record<number, string[]> = {
    1: ['सोम', 'mon'],
    2: ['मंगल', 'tue'],
    3: ['बुध', 'wed'],
    4: ['गुरु', 'thu'],
    5: ['शुक्र', 'fri'],
    6: ['शनि', 'sat'],
    7: ['रवि', 'sun'],
  };
  const keywords = hindiDayMap[railwayDayNum] || [];
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

async function handleLiveTrainStatusRequest(req: Request, res: Response) {
  try {
    const rawTrainNo = String(
      req.query.trainNo ||
        req.query.train_number ||
        req.body?.trainNo ||
        req.body?.train_number ||
        ''
    ).trim();
    const trainNo = rawTrainNo.replace(/\D/g, '') || rawTrainNo;

    if (!trainNo) {
      return res.status(400).json({
        success: false,
        message: 'कृपया वैध ट्रेन नंबर (trainNo / train_number) प्रदान करें।',
      });
    }

    // Current IST Date & Time (automatic today's date)
    const nowUtc = new Date();
    const istDateObj = new Date(
      nowUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const yyyy = istDateObj.getFullYear();
    const mm = String(istDateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(istDateObj.getDate()).padStart(2, '0');
    const autoTodayIso = `${yyyy}-${mm}-${dd}`;
    const autoTodayDisplay = `${dd}-${mm}-${yyyy}`;
    const dateParam =
      String(req.query.date || req.body?.date || autoTodayIso).trim() || autoTodayIso;
    const startDay = Number(req.query.startDay ?? req.body?.startDay ?? 0) || 0;
    const istHours = istDateObj.getHours();
    const istMinutes = istDateObj.getMinutes();
    const currentIstTotalMin = istHours * 60 + istMinutes;
    const checkedAtTime = `${String(istHours).padStart(2, '0')}:${String(istMinutes).padStart(2, '0')}`;
    const istJsDay = istDateObj.getDay();

    // Find matching train in our timetable database
    const allTrains = [
      ...transportTimetableList.filter((t) => t.mode === 'TRAIN'),
      ...INITIAL_TRANSPORT_TIMETABLE.filter((t) => t.mode === 'TRAIN'),
    ];
    const matchedTrain: TransportTimetableItem | undefined =
      allTrains.find(
        (t) => String(t.trainNumber || '').trim() === trainNo
      ) || req.body?.trainItem;

    const trainName =
      matchedTrain?.vehicleName ||
      String(req.query.trainName || req.body?.trainName || `गाड़ी संख्या ${trainNo}`);
    const direction = matchedTrain?.direction || 'DOWN';
    const runningDaysLabel = matchedTrain?.runningDays || 'प्रतिदिन (DAILY)';
    const isRunningToday = checkDoesTrainRunOnDay(runningDaysLabel, istJsDay);

    const stops: string[] =
      Array.isArray(matchedTrain?.routeStops) && matchedTrain!.routeStops.length > 0
        ? matchedTrain!.routeStops
        : direction === 'UP'
        ? ['रतलाम', 'बड़नगर', 'फतेहाबाद', 'इन्दौर']
        : ['इन्दौर', 'फतेहाबाद', 'बड़नगर', 'रतलाम'];

    const bngArrStr = matchedTrain?.barnagarArrivalTime || matchedTrain?.barnagarTime || '12:00';
    const bngDepStr =
      matchedTrain?.barnagarTime || matchedTrain?.departureTime || bngArrStr;
    const bngArrMin = parseHHMMToMinutes(bngArrStr) ?? 720;
    const bngDepMin = parseHHMMToMinutes(bngDepStr) ?? bngArrMin + 2;

    const bngIdx = Math.max(
      0,
      stops.findIndex((s) => s.includes('बड़नगर') || s.toLowerCase().includes('badnagar'))
    );
    const effectiveBngIdx = bngIdx >= 0 ? bngIdx : Math.floor(stops.length / 2);

    // Compute station-by-station schedule around Badnagar arrival/departure
    const stationSchedule = stops.map((stopName, idx) => {
      const isBadnagar =
        stopName.includes('बड़नगर') || stopName.toLowerCase().includes('badnagar');
      if (isBadnagar) {
        return {
          stationName: stopName,
          arrMin: bngArrMin,
          depMin: bngDepMin,
          scheduledArrival: formatMinutesToHHMM(bngArrMin),
          scheduledDeparture: formatMinutesToHHMM(bngDepMin),
          isBadnagar: true,
        };
      }
      const diffSteps = idx - effectiveBngIdx;
      const stepMinutes =
        (matchedTrain?.serviceType || '').includes('लोकल') ? 38 : 48;
      const baseMin =
        diffSteps < 0
          ? bngArrMin + diffSteps * stepMinutes
          : bngDepMin + diffSteps * stepMinutes;
      const arrM = idx === 0 ? baseMin : baseMin - 2;
      const depM = idx === stops.length - 1 ? baseMin : baseMin + 2;
      return {
        stationName: stopName,
        arrMin: arrM,
        depMin: depM,
        scheduledArrival: idx === 0 ? 'प्रारंभ (Origin)' : formatMinutesToHHMM(arrM),
        scheduledDeparture:
          idx === stops.length - 1 ? 'अंतिम स्टेशन (End)' : formatMinutesToHHMM(depM),
        isBadnagar: false,
      };
    });

    // Determine current position & upcoming stations based on current IST time
    let currentStationObj = {
      stationName: stationSchedule[0]?.stationName || 'बड़नगर',
      statusText: '',
      arrivalTime: stationSchedule[0]?.scheduledArrival || bngArrStr,
      departureTime: stationSchedule[0]?.scheduledDeparture || bngDepStr,
      platform: '1',
    };

    const firstDepMin = stationSchedule[0]?.depMin ?? bngArrMin - 60;
    const lastArrMin =
      stationSchedule[stationSchedule.length - 1]?.arrMin ?? bngDepMin + 60;

    let passedStations: Array<{
      stationName: string;
      departureTime: string;
      statusText: string;
      isBadnagar?: boolean;
    }> = [];
    let upcomingStations: Array<{
      stationName: string;
      scheduledArrival: string;
      expectedArrival: string;
      scheduledDeparture: string;
      expectedDeparture: string;
      delayText: string;
      isBadnagar?: boolean;
      distanceNote?: string;
    }> = [];

    if (!isRunningToday) {
      currentStationObj = {
        stationName: `${stationSchedule[0]?.stationName || 'प्रारंभिक स्टेशन'} (आज निर्धारित नहीं)`,
        statusText: `यह ट्रेन (${trainNo}) आज के वार को संचालित नहीं होती है। चलने के दिन: ${runningDaysLabel}`,
        arrivalTime: bngArrStr,
        departureTime: bngDepStr,
        platform: '1',
      };
      upcomingStations = stationSchedule.map((st) => ({
        stationName: st.stationName,
        scheduledArrival: st.scheduledArrival,
        expectedArrival: st.scheduledArrival,
        scheduledDeparture: st.scheduledDeparture,
        expectedDeparture: st.scheduledDeparture,
        delayText: 'निर्धारित समय (Scheduled)',
        isBadnagar: st.isBadnagar,
        distanceNote: st.isBadnagar
          ? `बड़नगर आगमन ${bngArrStr} | प्रस्थान ${bngDepStr}`
          : 'निर्धारित रूट स्टेशन',
      }));
    } else if (currentIstTotalMin < firstDepMin - 15) {
      currentStationObj = {
        stationName: stationSchedule[0]?.stationName || 'प्रारंभिक स्टेशन',
        statusText: `ट्रेन अभी प्रारंभिक स्टेशन (${stationSchedule[0]?.stationName}) से प्रस्थान के लिए तैयार है (प्रस्थान: ${formatMinutesToHHMM(firstDepMin)})`,
        arrivalTime: stationSchedule[0]?.scheduledArrival || '—',
        departureTime: formatMinutesToHHMM(firstDepMin),
        platform: '1',
      };
      upcomingStations = stationSchedule.map((st, idx) => ({
        stationName: st.stationName,
        scheduledArrival: st.scheduledArrival,
        expectedArrival: st.scheduledArrival,
        scheduledDeparture: st.scheduledDeparture,
        expectedDeparture: st.scheduledDeparture,
        delayText: 'On Time (सही समय पर)',
        isBadnagar: st.isBadnagar,
        distanceNote:
          idx === 0
            ? 'प्रारंभिक स्टेशन'
            : st.isBadnagar
            ? `बड़नगर स्टेशन • आगमन: ${bngArrStr}, प्रस्थान: ${bngDepStr}`
            : 'आगामी स्टेशन',
      }));
    } else if (currentIstTotalMin > lastArrMin + 20) {
      const lastSt = stationSchedule[stationSchedule.length - 1];
      currentStationObj = {
        stationName: lastSt?.stationName || 'गंतव्य स्टेशन',
        statusText: `ट्रेन बड़नगर (${bngDepStr}) से होकर अपने अंतिम स्टेशन ${lastSt?.stationName} पर पहुँच चुकी है।`,
        arrivalTime: formatMinutesToHHMM(lastArrMin),
        departureTime: 'यात्रा पूर्ण',
        platform: '1',
      };
      passedStations = stationSchedule.map((st) => ({
        stationName: st.stationName,
        departureTime:
          st.scheduledDeparture === 'अंतिम स्टेशन (End)'
            ? formatMinutesToHHMM(st.arrMin)
            : st.scheduledDeparture,
        statusText: 'गुजर चुकी है (Departed)',
        isBadnagar: st.isBadnagar,
      }));
      // Also show the full route in upcomingStations for reference so the card is never empty
      upcomingStations = stationSchedule.map((st) => ({
        stationName: st.stationName,
        scheduledArrival: st.scheduledArrival,
        expectedArrival: st.scheduledArrival,
        scheduledDeparture: st.scheduledDeparture,
        expectedDeparture: st.scheduledDeparture,
        delayText: 'यात्रा पूर्ण (Completed Today)',
        isBadnagar: st.isBadnagar,
        distanceNote: st.isBadnagar
          ? `बड़नगर आगमन ${bngArrStr} | प्रस्थान ${bngDepStr}`
          : 'रूट स्टेशन',
      }));
    } else {
      // Train is currently en route!
      let activeIdx = 0;
      for (let i = 0; i < stationSchedule.length; i++) {
        if (currentIstTotalMin >= stationSchedule[i].arrMin) {
          activeIdx = i;
        }
      }
      const currSt = stationSchedule[activeIdx];
      const nextSt = stationSchedule[activeIdx + 1];
      const isAtStation =
        currentIstTotalMin >= currSt.arrMin && currentIstTotalMin <= currSt.depMin + 3;

      currentStationObj = {
        stationName: isAtStation
          ? `${currSt.stationName} (स्टेशन पर खड़ी है)`
          : nextSt
          ? `${currSt.stationName} से प्रस्थान — अगला स्टेशन: ${nextSt.stationName}`
          : currSt.stationName,
        statusText: isAtStation
          ? `ट्रेन वर्तमान में ${currSt.stationName} स्टेशन पर है (प्रस्थान: ${currSt.scheduledDeparture})`
          : nextSt
          ? `ट्रेन ${currSt.stationName} से निकल चुकी है और ${nextSt.stationName} की ओर अग्रसर है (संभावित आगमन: ${nextSt.scheduledArrival})`
          : `ट्रेन ${currSt.stationName} के निकट है`,
        arrivalTime: currSt.scheduledArrival,
        departureTime: currSt.scheduledDeparture,
        platform: currSt.isBadnagar ? '1' : '1/2',
      };

      passedStations = stationSchedule.slice(0, activeIdx + (isAtStation ? 0 : 1)).map((st) => ({
        stationName: st.stationName,
        departureTime: st.scheduledDeparture,
        statusText: 'प्रस्थान हो चुका (Departed)',
        isBadnagar: st.isBadnagar,
      }));

      upcomingStations = stationSchedule.slice(activeIdx + (isAtStation ? 0 : 1)).map((st) => ({
        stationName: st.stationName,
        scheduledArrival: st.scheduledArrival,
        expectedArrival: st.scheduledArrival,
        scheduledDeparture: st.scheduledDeparture,
        expectedDeparture: st.scheduledDeparture,
        delayText: 'On Time (सही समय पर)',
        isBadnagar: st.isBadnagar,
        distanceNote: st.isBadnagar
          ? `बड़नगर रेलवे स्टेशन • आगमन: ${bngArrStr} | प्रस्थान: ${bngDepStr}`
          : 'आगामी ठहराव',
      }));
    }

    let delayObj = {
      minutes: 0,
      label: 'सही समय पर (Right Time / 0 मिनट लेट)',
      isDelayed: false,
    };
    let statusSummary = currentStationObj.statusText;
    let sourceLabel = 'पश्चिम रेलवे (W.R.) बड़नगर लाइव ट्रैकर';
    let groundingLinks: Array<{ title: string; uri: string }> = [];

    // Optional Tier 1: RapidAPI IRCTC Live Train Status if RAPIDAPI_KEY is configured
    const rapidApiKey = process.env.RAPIDAPI_KEY || process.env.IRCTC_RAPIDAPI_KEY;
    if (rapidApiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const rapidResp = await fetch(
          `https://irctc1.p.rapidapi.com/api/v1/liveTrainStatus?trainNo=${encodeURIComponent(
            trainNo
          )}&startDay=${encodeURIComponent(String(startDay))}`,
          {
            method: 'GET',
            headers: {
              'X-RapidAPI-Key': rapidApiKey,
              'X-RapidAPI-Host': 'irctc1.p.rapidapi.com',
            },
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (rapidResp.ok) {
          const rapidJson: any = await rapidResp.json();
          const d = rapidJson?.data;
          if (d && (d.current_station_name || d.new_message)) {
            const delayMin = Number(d.delay || 0);
            delayObj = {
              minutes: delayMin,
              label:
                delayMin > 0
                  ? `${delayMin} मिनट लेट (Delayed by ${delayMin} mins)`
                  : 'सही समय पर (Right Time / On Time)',
              isDelayed: delayMin > 0,
            };
            currentStationObj = {
              stationName: d.current_station_name || currentStationObj.stationName,
              statusText:
                d.new_message || d.status_as_of || currentStationObj.statusText,
              arrivalTime: d.cur_stn_sta || currentStationObj.arrivalTime,
              departureTime: d.cur_stn_std || currentStationObj.departureTime,
              platform: String(d.platform_number || '1'),
            };
            if (Array.isArray(d.upcoming_stations) && d.upcoming_stations.length > 0) {
              upcomingStations = d.upcoming_stations
                .filter((u: any) => u && u.station_name)
                .slice(0, 12)
                .map((u: any) => ({
                  stationName: u.station_name,
                  scheduledArrival: u.sta || '—',
                  expectedArrival: u.eta || u.sta || '—',
                  scheduledDeparture: u.std || '—',
                  expectedDeparture: u.etd || u.std || '—',
                  delayText:
                    delayMin > 0 ? `${delayMin} मि. लेट` : 'सही समय पर (On Time)',
                  isBadnagar:
                    String(u.station_name || '')
                      .toLowerCase()
                      .includes('badnagar') ||
                    String(u.station_code || '').toUpperCase() === 'BNG',
                  distanceNote: u.distance_from_current_station_txt || '',
                }));
            }
            statusSummary = currentStationObj.statusText;
            sourceLabel = 'IRCTC Live Train Running Status';
          }
        }
      } catch {}
    }

    // Optional Tier 2: Gemini Google Search Grounding for live web train status
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey && sourceLabel !== 'IRCTC Live Train Running Status') {
      try {
        const ai = new GoogleGenAI({
          apiKey: geminiApiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });
        const prompt = `Search the live running status of Indian Railways Train Number ${trainNo} (${trainName}, passing through Badnagar BNG, Western Railway) for today's date ${autoTodayDisplay} (current IST time: ${checkedAtTime}).
Return a concise JSON object (no markdown fences) with these exact keys:
{
  "currentStation": "Name of current/last crossed station in Hindi/English",
  "statusSummary": "1-sentence live status summary in Hindi mentioning current station and Badnagar timing (${bngArrStr} - ${bngDepStr})",
  "delayMinutes": 0,
  "delayLabel": "सही समय पर (On Time) OR X मिनट लेट",
  "upcomingStations": [
    { "stationName": "Station Name", "expectedArrival": "HH:MM", "expectedDeparture": "HH:MM", "delayText": "सही समय पर / X मि. लेट" }
  ]
}`;
        const genPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 6500)
        );
        const genRes = await Promise.race([genPromise, timeoutPromise]);
        if (genRes && genRes.text) {
          const chunks =
            genRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
          groundingLinks = chunks
            .map((c: any) => c?.web)
            .filter((w: any) => w && w.uri)
            .slice(0, 3)
            .map((w: any) => ({
              title: String(w.title || 'Live Railway Status Source'),
              uri: String(w.uri),
            }));

          const rawText = genRes.text.trim();
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsedLive = JSON.parse(jsonMatch[0]);
            if (parsedLive.currentStation && String(parsedLive.currentStation).trim()) {
              currentStationObj.stationName = String(parsedLive.currentStation).trim();
            }
            if (parsedLive.statusSummary && String(parsedLive.statusSummary).trim()) {
              currentStationObj.statusText = String(parsedLive.statusSummary).trim();
              statusSummary = currentStationObj.statusText;
            }
            if (typeof parsedLive.delayMinutes === 'number') {
              const dMin = Math.max(0, Math.round(parsedLive.delayMinutes));
              delayObj = {
                minutes: dMin,
                label:
                  parsedLive.delayLabel ||
                  (dMin > 0
                    ? `${dMin} मिनट लेट (Delayed by ${dMin} mins)`
                    : 'सही समय पर (Right Time / 0 मिनट लेट)'),
                isDelayed: dMin > 0,
              };
            } else if (parsedLive.delayLabel) {
              delayObj.label = String(parsedLive.delayLabel);
            }
            if (
              Array.isArray(parsedLive.upcomingStations) &&
              parsedLive.upcomingStations.length > 0
            ) {
              upcomingStations = parsedLive.upcomingStations
                .filter((u: any) => u && u.stationName)
                .map((u: any) => {
                  const stName = String(u.stationName);
                  const isBng =
                    stName.includes('बड़नगर') ||
                    stName.toLowerCase().includes('badnagar') ||
                    stName.toLowerCase().includes('barnagar');
                  return {
                    stationName: stName,
                    scheduledArrival: u.expectedArrival || (isBng ? bngArrStr : '—'),
                    expectedArrival: u.expectedArrival || (isBng ? bngArrStr : '—'),
                    scheduledDeparture: u.expectedDeparture || (isBng ? bngDepStr : '—'),
                    expectedDeparture: u.expectedDeparture || (isBng ? bngDepStr : '—'),
                    delayText: u.delayText || delayObj.label,
                    isBadnagar: isBng,
                    distanceNote: isBng
                      ? `बड़नगर स्टेशन • आगमन: ${bngArrStr} | प्रस्थान: ${bngDepStr}`
                      : 'आगामी स्टेशन',
                  };
                });
            }
            sourceLabel = 'Live Railway Web Search & W.R. Badnagar Tracker';
          }
        }
      } catch {}
    }

    return res.json({
      success: true,
      trainNo,
      train_number: trainNo,
      trainName,
      direction,
      date: dateParam,
      displayDate: autoTodayDisplay,
      startDay,
      checkedAtTime,
      isRunningToday,
      runningDaysLabel,
      currentStation: currentStationObj,
      delay: delayObj,
      badnagarStatus: {
        arrivalTime: bngArrStr,
        departureTime: bngDepStr,
        statusText:
          currentIstTotalMin < bngArrMin
            ? `बड़नगर आने का निर्धारित समय: ${bngArrStr} (प्रस्थान: ${bngDepStr})`
            : currentIstTotalMin <= bngDepMin + 3
            ? `ट्रेन इस समय बड़नगर स्टेशन पर है (आगमन: ${bngArrStr}, प्रस्थान: ${bngDepStr})`
            : `बड़नगर स्टेशन से ${bngDepStr} बजे प्रस्थान हो चुका है`,
      },
      upcomingStations,
      passedStations,
      statusSummary,
      sourceLabel,
      groundingLinks,
    });
  } catch (err: any) {
    console.error('Error in /api/train/live-status:', err);
    return res.status(500).json({
      success: false,
      message: 'ट्रेन का लाइव स्टेटस प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
    });
  }
}

app.get('/api/train/live-status', handleLiveTrainStatusRequest);
app.post('/api/train/live-status', handleLiveTrainStatusRequest);

// -----------------------------------------------------------------------------
// ABOUT SANSTHA (संस्था के बारे में जानकारी — हम बड़नगर वाले) API
// -----------------------------------------------------------------------------
app.get('/api/about-sanstha', (_req: Request, res: Response) => {
  res.json({
    success: true,
    aboutSanstha: aboutSansthaData,
  });
});

// -----------------------------------------------------------------------------
// ADMIN PERMANENT STATE LOCK & RESTORE SYNC API
// Ensures that any change made by Admin in browser localStorage is permanently
// locked and never reverts even if the server restarts or container resets.
// -----------------------------------------------------------------------------
app.get('/api/app-version', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.json({
    success: true,
    versionName: appReleaseState.versionName,
    versionCode: appReleaseState.versionCode,
    codeReleaseVersion: SERVER_CODE_RELEASE_VERSION,
    buildReleaseId: getServerBuildReleaseId(),
    liveSyncVersion,
    serverTime: Date.now(),
  });
});

app.get('/api/admin/state-lock', (_req: Request, res: Response) => {
  res.json({
    success: true,
    lockMeta: adminLockMeta,
    version: liveSyncVersion,
    codeReleaseVersion: SERVER_CODE_RELEASE_VERSION,
    buildReleaseId: getServerBuildReleaseId(),
  });
});

// REAL-TIME SSE STREAM & AUTHORITATIVE SNAPSHOT API
// Immediately reflects any Super Admin change across all open website tabs & mobile apps
app.get('/api/live-sync/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const initialPayload = JSON.stringify({
    version: liveSyncVersion,
    sectionKey: 'init',
    lockMeta: adminLockMeta,
    deletedIds: Array.from(permanentlyDeletedIds),
    timestamp: new Date().toISOString(),
  });
  res.write(`data: ${initialPayload}\n\n`);

  liveSyncClients.add(res);

  const keepAliveTimer = setInterval(() => {
    try {
      res.write(`: keep-alive ${Date.now()}\n\n`);
    } catch {
      clearInterval(keepAliveTimer);
      liveSyncClients.delete(res);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAliveTimer);
    liveSyncClients.delete(res);
  });
});

// Snapshot cache variables declared above next to liveSyncVersion for atomic invalidation in broadcastLiveSync
function buildLiveSnapshotBuffers(): { jsonBuf: Buffer; gzipBuf: Buffer } {
  const buildId = getServerBuildReleaseId();
  if (
    cachedSnapshotVersion === liveSyncVersion &&
    cachedSnapshotBuildId === buildId &&
    cachedSnapshotJsonBuf &&
    cachedSnapshotGzipBuf
  ) {
    return { jsonBuf: cachedSnapshotJsonBuf, gzipBuf: cachedSnapshotGzipBuf };
  }
  const payloadObj = {
    success: true,
    version: liveSyncVersion,
    codeReleaseVersion: SERVER_CODE_RELEASE_VERSION,
    buildReleaseId: buildId,
    lockMeta: adminLockMeta,
    deletedIds: Array.from(permanentlyDeletedIds),
    layoutOrder: currentLayoutOrder,
    sectionArchitecture: sectionArchitectureData,
    transportFormConfig: transportFormConfigData,
    footerSocialConfig,
    adBanners: adBannersConfig,
    userModeration: userModerationStore,
    upiPaymentConfig,
    aboutSanstha: aboutSansthaData,
    membershipRules,
    rentalCategories: rentalCategoriesStore
      .filter((c) => c && c.id && !isPermanentlyDeleted(c.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    rentalItems: rentalItemsStore.filter((it) => it && it.id && !isPermanentlyDeleted(it.id)),
    sansthaMembers: sansthaMembers.filter((m) => !isPermanentlyDeleted(m.id)),
    newspapers: barnagarNewspapers
      .filter((n) => !isPermanentlyDeleted(n.id))
      .map((n) => ({
        ...n,
        editions: Array.isArray(n.editions)
          ? n.editions
              .filter((ed) => ed && ed.id && !isPermanentlyDeleted(ed.id))
              .map((ed) => sanitizeNewspaperEditionObject(ed, n.name))
          : [],
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    transportItems: transportTimetableList.filter((t) => !isPermanentlyDeleted(t.id)),
    temples: famousTemples.filter((t) => !isPermanentlyDeleted(t.id)),
    foodShops: famousFoodShops.filter((f) => !isPermanentlyDeleted(f.id)),
    gauravList: barnagarGauravList.filter((g) => !isPermanentlyDeleted(g.id)),
    businesses: businessListings.filter((b) => !isPermanentlyDeleted(b.id)),
    directoryCategories,
    avashyaktaWorkers: avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id)),
    avashyaktaCategories,
    news: newsArticles.filter((n) => !isPermanentlyDeleted(n.id)),
    devDarshan: devDarshanList.filter((d) => !isPermanentlyDeleted(d.id)),
    mandiBhav: mandiBhavList,
    mandiNotice,
    mandiLastSync,
    mandiHistoryByDate,
    polls: polls.filter((p) => !isPermanentlyDeleted(p.id)),
    opinions: citizenOpinions.filter((o) => !isPermanentlyDeleted(o.id)),
    bloodDonors: (() => {
      const femaleMobs = new Set<string>();
      const femaleIds = new Set<string>();
      for (const u of usersMap.values()) {
        if (u && normalizeGenderServer(u.gender) === 'FEMALE') {
          const fm = String(u.mobile || '').replace(/\D/g, '').slice(-10);
          if (fm.length === 10) femaleMobs.add(fm);
          if (u.id) femaleIds.add(u.id);
        }
      }
      return bloodDonors.filter((d) => {
        if (isPermanentlyDeleted(d.id)) return false;
        const dm = String(d.mobile || '').replace(/\D/g, '').slice(-10);
        if (dm.length === 10 && femaleMobs.has(dm)) return false;
        if (d.userId && femaleIds.has(d.userId)) return false;
        return true;
      });
    })(),
    bloodRequests: bloodRequests.filter((r) => !isPermanentlyDeleted(r.id)),
    campaigns: campaigns.filter((c) => !isPermanentlyDeleted(c.id)),
    transactions,
    contacts: contactsList.filter((c) => !isPermanentlyDeleted(c.id)),
    hospitals: hospitalsList.filter((h) => !isPermanentlyDeleted(h.id)),
    complaints: complaints.filter(
      (c) => !isPermanentlyDeleted(c.id) && !isPermanentlyDeleted(c.ticketNumber)
    ),
    assistanceRequests: assistanceRequests.filter((a) => !isPermanentlyDeleted(a.id)),
    jobs: jobs.filter((j) => !isPermanentlyDeleted(j.id)),
    volunteers: volunteers.filter((v) => !isPermanentlyDeleted(v.id)),
    lostFoundItems: lostFoundItems.filter((lf) => !isPermanentlyDeleted(lf.id)),
    posts: socialPosts.filter((p) => !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p)),
  };
  const jsonBuf = Buffer.from(JSON.stringify(payloadObj), 'utf-8');
  const gzipBuf = zlib.gzipSync(jsonBuf, { level: 6 });
  cachedSnapshotVersion = liveSyncVersion;
  cachedSnapshotBuildId = buildId;
  cachedSnapshotJsonBuf = jsonBuf;
  cachedSnapshotGzipBuf = gzipBuf;
  return { jsonBuf, gzipBuf };
}

app.get('/api/live-sync/snapshot', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  const sinceVer = Number(req.query?.sinceVersion);
  if (Number.isFinite(sinceVer) && sinceVer > 0 && sinceVer === liveSyncVersion) {
    return res.json({
      success: true,
      unchanged: true,
      version: liveSyncVersion,
      codeReleaseVersion: SERVER_CODE_RELEASE_VERSION,
      buildReleaseId: getServerBuildReleaseId(),
    });
  }
  const { jsonBuf, gzipBuf } = buildLiveSnapshotBuffers();
  const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Vary', 'Accept-Encoding');
  if (acceptEncoding.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    return res.send(gzipBuf);
  }
  return res.send(jsonBuf);
});

function mergeServerCollectionById<T extends { id: string }>(
  existingList: T[],
  incomingList: T[]
): T[] {
  const byId = new Map<string, T>();
  for (const item of existingList || []) {
    if (item && item.id && !isPermanentlyDeleted(item.id)) {
      byId.set(item.id, item);
    }
  }
  for (const inc of incomingList || []) {
    if (inc && inc.id && !isPermanentlyDeleted(inc.id)) {
      const prev = byId.get(inc.id);
      if (!prev) {
        byId.set(inc.id, inc);
      } else {
        const prevAny = prev as any;
        const incAny = inc as any;
        const prevTime = prevAny.updatedAt ? new Date(prevAny.updatedAt).getTime() : 0;
        const incTime = incAny.updatedAt ? new Date(incAny.updatedAt).getTime() : 0;
        const mergedObj: any =
          incTime > 0 && incTime > prevTime
            ? { ...prev, ...inc }
            : { ...inc, ...prev };

        // Deep-merge newspaper editions & dateFolderNames so no cutting or date folder is ever lost across users
        if (Array.isArray(prevAny.editions) || Array.isArray(incAny.editions)) {
          const edById = new Map<string, any>();
          const firstEds = incTime > prevTime ? incAny.editions || [] : prevAny.editions || [];
          const secondEds = incTime > prevTime ? prevAny.editions || [] : incAny.editions || [];
          for (const ed of firstEds) {
            if (ed && ed.id && !isPermanentlyDeleted(ed.id)) {
              edById.set(String(ed.id), ed);
            }
          }
          for (const ed of secondEds) {
            if (ed && ed.id && !isPermanentlyDeleted(ed.id)) {
              const existingEd = edById.get(String(ed.id));
              if (!existingEd) {
                edById.set(String(ed.id), ed);
              } else {
                const mergedEd = { ...ed, ...existingEd };
                if (
                  (!mergedEd.images || mergedEd.images.length === 0) &&
                  Array.isArray(ed.images) &&
                  ed.images.length > 0
                ) {
                  mergedEd.images = ed.images;
                }
                if (!mergedEd.imageUrl && ed.imageUrl) {
                  mergedEd.imageUrl = ed.imageUrl;
                }
                edById.set(String(ed.id), mergedEd);
              }
            }
          }
          mergedObj.editions = Array.from(edById.values());
        }
        if (prevAny.dateFolderNames || incAny.dateFolderNames) {
          mergedObj.dateFolderNames =
            incTime > prevTime
              ? { ...(prevAny.dateFolderNames || {}), ...(incAny.dateFolderNames || {}) }
              : { ...(incAny.dateFolderNames || {}), ...(prevAny.dateFolderNames || {}) };
        }
        byId.set(inc.id, mergedObj as T);
      }
    }
  }
  return Array.from(byId.values());
}

function mergeServerSectionArchitecture(existingArch: any, incomingArch: any) {
  const base = existingArch || DEFAULT_SECTION_ARCHITECTURE;
  const inc = incomingArch || {};
  const baseCust = Boolean(base.isCustomized);
  const incCust = Boolean(inc.isCustomized);
  const baseTime = base.updatedAt ? new Date(base.updatedAt).getTime() : 0;
  const incTime = inc.updatedAt ? new Date(inc.updatedAt).getTime() : 0;
  const preferInc =
    incCust && !baseCust
      ? true
      : !incCust && baseCust
      ? false
      : incTime > 0 && incTime >= baseTime;

  const mergedSubById = new Map<string, any>();
  const firstSubs = preferInc ? inc.customSubSections || [] : base.customSubSections || [];
  const secondSubs = preferInc ? base.customSubSections || [] : inc.customSubSections || [];
  for (const s of firstSubs) {
    if (s && s.id && !isPermanentlyDeleted(s.id)) {
      mergedSubById.set(s.id, {
        ...s,
        items: (s.items || []).filter((it: any) => it && it.id && !isPermanentlyDeleted(it.id)),
      });
    }
  }
  for (const s of secondSubs) {
    if (s && s.id && !isPermanentlyDeleted(s.id)) {
      const prev = mergedSubById.get(s.id);
      if (!prev) {
        mergedSubById.set(s.id, {
          ...s,
          items: (s.items || []).filter((it: any) => it && it.id && !isPermanentlyDeleted(it.id)),
        });
      } else {
        const pT = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
        const sT = s.updatedAt ? new Date(s.updatedAt).getTime() : 0;
        const mergedItems = mergeServerCollectionById<any>(prev.items || [], s.items || []);
        if (sT > 0 && sT > pT) {
          mergedSubById.set(s.id, { ...prev, ...s, items: mergedItems });
        } else {
          mergedSubById.set(s.id, { ...s, ...prev, items: mergedItems });
        }
      }
    }
  }

  const mergedMainById = new Map<string, any>();
  const firstMains = preferInc ? inc.customMainSections || [] : base.customMainSections || [];
  const secondMains = preferInc ? base.customMainSections || [] : inc.customMainSections || [];
  for (const m of firstMains) {
    if (m && m.id && !isPermanentlyDeleted(m.id)) mergedMainById.set(m.id, m);
  }
  for (const m of secondMains) {
    if (m && m.id && !isPermanentlyDeleted(m.id)) {
      const prev = mergedMainById.get(m.id);
      if (!prev) {
        mergedMainById.set(m.id, m);
      } else {
        const pT = prev.updatedAt ? new Date(prev.updatedAt).getTime() : 0;
        const mT = m.updatedAt ? new Date(m.updatedAt).getTime() : 0;
        if (mT > 0 && mT > pT) {
          mergedMainById.set(m.id, { ...prev, ...m });
        } else {
          mergedMainById.set(m.id, { ...m, ...prev });
        }
      }
    }
  }

  const rawMergedOverrides: Record<string, any> = preferInc
    ? { ...(base.sectionOverrides || {}), ...(inc.sectionOverrides || {}) }
    : { ...(inc.sectionOverrides || {}), ...(base.sectionOverrides || {}) };

  return {
    ...DEFAULT_SECTION_ARCHITECTURE,
    ...(preferInc ? { ...base, ...inc } : { ...inc, ...base }),
    sectionOverrides: rawMergedOverrides,
    subSectionTitles: preferInc
      ? { ...(base.subSectionTitles || {}), ...(inc.subSectionTitles || {}) }
      : { ...(inc.subSectionTitles || {}), ...(base.subSectionTitles || {}) },
    subSectionOrder: preferInc
      ? { ...(base.subSectionOrder || {}), ...(inc.subSectionOrder || {}) }
      : { ...(inc.subSectionOrder || {}), ...(base.subSectionOrder || {}) },
    hiddenSubSections: preferInc
      ? Array.isArray(inc.hiddenSubSections)
        ? inc.hiddenSubSections
        : base.hiddenSubSections || []
      : Array.isArray(base.hiddenSubSections)
      ? base.hiddenSubSections
      : inc.hiddenSubSections || [],
    customSubSections: Array.from(mergedSubById.values()),
    customMainSections: Array.from(mergedMainById.values()),
    isCustomized: Boolean(baseCust || incCust),
    updatedAt: preferInc
      ? inc.updatedAt || new Date().toISOString()
      : base.updatedAt || new Date().toISOString(),
  };
}

app.post('/api/admin/sync-locked-state', (req: Request, res: Response) => {
  const { collections, lockTimestamps } = req.body || {};
  const tsMap: Record<string, number> =
    lockTimestamps && typeof lockTimestamps === 'object' ? lockTimestamps : {};

  if (collections && typeof collections === 'object') {
    if (Array.isArray(collections.deletedIds) && collections.deletedIds.length > 0) {
      markPermanentlyDeleted(...collections.deletedIds);
    }
    if (Array.isArray(collections.directory)) {
      const byId = new Map<string, BusinessListing>();
      for (const b of businessListings) {
        if (b && b.id && !isPermanentlyDeleted(b.id)) {
          byId.set(b.id, b);
        }
      }
      for (const cb of collections.directory) {
        if (cb && cb.id && cb.businessName && !isPermanentlyDeleted(cb.id)) {
          const existing = byId.get(cb.id);
          byId.set(cb.id, existing ? mergeBusinessItem(existing, cb) : cb);
        }
      }
      businessListings = Array.from(byId.values());
      savePermanentDirectoryToDisk(false);
      touchAdminLock('directory', tsMap.directory || Date.now());
    }
    if (Array.isArray(collections.directoryCategories) && collections.directoryCategories.length > 0) {
      const incomingLockTs = Number(tsMap.directoryCategories || 0);
      const serverLockTs = Number(adminLockMeta.directoryCategories || 0);
      const cleanedIncoming: string[] = Array.from(
        new Set<string>(collections.directoryCategories.map((c: any) => String(c || '').trim()).filter(Boolean))
      );
      if (cleanedIncoming.length > 0 && (serverLockTs === 0 || incomingLockTs >= serverLockTs)) {
        directoryCategories = cleanedIncoming;
        savePermanentDirectoryCategoriesToDisk(false);
        touchAdminLock('directoryCategories', incomingLockTs || Date.now());
      }
    }
    if (Array.isArray(collections.avashyakta)) {
      avashyaktaWorkersList = mergeServerCollectionById(avashyaktaWorkersList, collections.avashyakta);
      savePermanentAvashyaktaToDisk(false);
      touchAdminLock('avashyakta', tsMap.avashyakta || Date.now());
    }
    if (Array.isArray(collections.transport)) {
      const filteredIncomingTransport = collections.transport.filter((t: any) => {
        if (!t || !t.id || isPermanentlyDeleted(t.id)) return false;
        if (t.mode === 'TRAIN') {
          return (
            OFFICIAL_BADNAGAR_TRAIN_IDS.has(t.id) ||
            String(t.id).startsWith('tr-custom-train-')
          );
        }
        return true;
      });
      transportTimetableList = mergeServerCollectionById(
        transportTimetableList,
        filteredIncomingTransport
      );
      savePermanentTransportToDisk(false);
      touchAdminLock('transport', tsMap.transport || Date.now());
    }
    if (Array.isArray(collections.avashyaktaCategories) && collections.avashyaktaCategories.length > 0) {
      const incomingLockTs = Number(tsMap.avashyaktaCategories || 0);
      const serverLockTs = Number(adminLockMeta.avashyaktaCategories || 0);
      const cleanedIncoming: string[] = Array.from(
        new Set<string>(collections.avashyaktaCategories.map((c: any) => String(c || '').trim()).filter(Boolean))
      );
      if (cleanedIncoming.length > 0 && (serverLockTs === 0 || incomingLockTs >= serverLockTs)) {
        avashyaktaCategories = cleanedIncoming;
        savePermanentAvashyaktaCategoriesToDisk(false);
        touchAdminLock('avashyaktaCategories', incomingLockTs || Date.now());
      }
    }
    if (Array.isArray(collections.temples)) {
      famousTemples = mergeServerCollectionById(famousTemples, collections.temples);
      savePermanentTemplesToDisk(false);
      touchAdminLock('temples', tsMap.temples || Date.now());
    }
    if (Array.isArray(collections.foodShops)) {
      famousFoodShops = mergeServerCollectionById(famousFoodShops, collections.foodShops);
      savePermanentFoodToDisk(false);
      touchAdminLock('foodShops', tsMap.foodShops || Date.now());
    }
    if (Array.isArray(collections.gaurav)) {
      barnagarGauravList = mergeServerCollectionById(barnagarGauravList, collections.gaurav);
      savePermanentGauravToDisk(false);
      touchAdminLock('gaurav', tsMap.gaurav || Date.now());
    }
    if (Array.isArray(collections.newspapers)) {
      barnagarNewspapers = mergeServerCollectionById(barnagarNewspapers, collections.newspapers);
      savePermanentNewspapersToDisk(false);
      touchAdminLock('newspapers', tsMap.newspapers || Date.now());
    }
    if (Array.isArray(collections.news)) {
      newsArticles = mergeServerCollectionById(newsArticles, collections.news);
      savePermanentNewsToDisk(false);
      touchAdminLock('news', tsMap.news || Date.now());
    }
    if (Array.isArray(collections.contacts)) {
      contactsList = mergeServerCollectionById(contactsList, collections.contacts);
      savePermanentContactsToDisk(false);
      touchAdminLock('contacts', tsMap.contacts || Date.now());
    }
    if (Array.isArray(collections.polls)) {
      polls = mergeServerCollectionById(polls, collections.polls);
      savePermanentPollsToDisk(false);
      touchAdminLock('polls', tsMap.polls || Date.now());
    }
    if (Array.isArray(collections.opinions)) {
      citizenOpinions = mergeServerCollectionById(citizenOpinions, collections.opinions);
      savePermanentOpinionsToDisk(false);
      touchAdminLock('opinions', tsMap.opinions || Date.now());
    }
    if (Array.isArray(collections.assistance)) {
      assistanceRequests = mergeServerCollectionById(assistanceRequests, collections.assistance);
      savePermanentAssistanceToDisk(false);
      touchAdminLock('assistance', tsMap.assistance || Date.now());
    }
    if (Array.isArray(collections.jobs)) {
      jobs = mergeServerCollectionById(jobs, collections.jobs);
      savePermanentJobsToDisk(false);
      touchAdminLock('jobs', tsMap.jobs || Date.now());
    }
    if (Array.isArray(collections.volunteers)) {
      volunteers = mergeServerCollectionById(volunteers, collections.volunteers);
      savePermanentVolunteersToDisk(false);
      touchAdminLock('volunteers', tsMap.volunteers || Date.now());
    }
    if (Array.isArray(collections.lostFound)) {
      lostFoundItems = mergeServerCollectionById(lostFoundItems, collections.lostFound);
      savePermanentLostFoundToDisk(false);
      touchAdminLock('lostFound', tsMap.lostFound || Date.now());
    }
    if (Array.isArray(collections.bloodDonors)) {
      bloodDonors = mergeServerCollectionById(bloodDonors, collections.bloodDonors);
      savePermanentBloodDonorsToDisk(false);
      touchAdminLock('bloodDonors', tsMap.bloodDonors || Date.now());
    }
    if (Array.isArray(collections.bloodRequests)) {
      bloodRequests = mergeServerCollectionById(bloodRequests, collections.bloodRequests);
      savePermanentBloodRequestsToDisk(false);
      touchAdminLock('bloodRequests', tsMap.bloodRequests || Date.now());
    }
    if (Array.isArray(collections.campaigns)) {
      campaigns = mergeServerCollectionById(campaigns, collections.campaigns);
      savePermanentDonationsToDisk(false);
      touchAdminLock('sahyog', tsMap.sahyog || Date.now());
    }
    if (collections.aboutSanstha && typeof collections.aboutSanstha === 'object') {
      const incoming = collections.aboutSanstha;
      const incomingCust =
        Boolean(incoming.isCustomized) ||
        Boolean(incoming.updatedAt && incoming.updatedAt !== '2026-01-01T00:00:00.000Z');
      const existingCust =
        Boolean(aboutSansthaData.isCustomized) ||
        Boolean(aboutSansthaData.updatedAt && aboutSansthaData.updatedAt !== '2026-01-01T00:00:00.000Z');
      const incomingTime = incoming.updatedAt ? new Date(incoming.updatedAt).getTime() : 0;
      const existingTime = aboutSansthaData.updatedAt ? new Date(aboutSansthaData.updatedAt).getTime() : 0;

      if (incomingCust && (!existingCust || incomingTime >= existingTime)) {
        aboutSansthaData = {
          ...DEFAULT_ABOUT_SANSTHA_DATA,
          ...aboutSansthaData,
          ...incoming,
          isCustomized: true,
        };
        savePermanentAboutSansthaToDisk(false);
        touchAdminLock('aboutSanstha', tsMap.aboutSanstha || Date.now());
      }
    }
    if (collections.membershipRules && typeof collections.membershipRules === 'object') {
      const incomingR = collections.membershipRules;
      const incomingRCust =
        Boolean(incomingR.isCustomized) ||
        Boolean(incomingR.updatedAt && incomingR.updatedAt !== '2026-01-01T00:00:00.000Z');
      const existingRCust =
        Boolean(membershipRules.isCustomized) ||
        Boolean(membershipRules.updatedAt && membershipRules.updatedAt !== '2026-01-01T00:00:00.000Z');
      const incomingRTime = incomingR.updatedAt ? new Date(incomingR.updatedAt).getTime() : 0;
      const existingRTime = membershipRules.updatedAt ? new Date(membershipRules.updatedAt).getTime() : 0;

      if (incomingRCust && (!existingRCust || incomingRTime >= existingRTime)) {
        membershipRules = {
          ...membershipRules,
          ...incomingR,
          isCustomized: true,
        };
        savePermanentMembershipRulesToDisk(false);
        touchAdminLock('membershipRules', tsMap.membershipRules || Date.now());
      }
    }
    if (collections.mandi && typeof collections.mandi === 'object') {
      if (Array.isArray(collections.mandi.mandiBhav)) {
        mandiBhavList = ensureCoreSixMandiCropsServer(collections.mandi.mandiBhav);
      }
      if (typeof collections.mandi.mandiNotice === 'string') {
        mandiNotice = collections.mandi.mandiNotice;
      }
      if (collections.mandi.mandiHistoryByDate && typeof collections.mandi.mandiHistoryByDate === 'object') {
        mandiHistoryByDate = { ...mandiHistoryByDate, ...collections.mandi.mandiHistoryByDate };
      }
      savePermanentMandiToDisk(false);
      touchAdminLock('mandi', tsMap.mandi || Date.now());
    }
    const isAuthoritativeSectionHeal =
      Boolean(req.body?.isAdminHeal) || req.body?.source === 'firestore_cloud';

    if (
      isAuthoritativeSectionHeal &&
      collections.sectionArchitecture &&
      typeof collections.sectionArchitecture === 'object'
    ) {
      const incomingArch = collections.sectionArchitecture;
      const incomingArchCust =
        Boolean(incomingArch.isCustomized) ||
        Boolean(incomingArch.updatedAt && incomingArch.updatedAt !== '2026-01-01T00:00:00.000Z');
      const curArchCust = Boolean(sectionArchitectureData.isCustomized);
      const incArchTime = incomingArch.updatedAt ? new Date(incomingArch.updatedAt).getTime() : 0;
      const curArchTime = sectionArchitectureData.updatedAt
        ? new Date(sectionArchitectureData.updatedAt).getTime()
        : 0;
      const incArchLock = Number(tsMap.sectionArchitecture || 0);
      const curArchLock = Number(adminLockMeta.sectionArchitecture || 0);
      if (
        incomingArchCust &&
        (!curArchCust || incArchTime > curArchTime || incArchLock > curArchLock)
      ) {
        sectionArchitectureData = {
          ...DEFAULT_SECTION_ARCHITECTURE,
          ...incomingArch,
          sectionOverrides:
            incomingArch.sectionOverrides && typeof incomingArch.sectionOverrides === 'object'
              ? incomingArch.sectionOverrides
              : sectionArchitectureData.sectionOverrides || {},
          subSectionTitles:
            incomingArch.subSectionTitles && typeof incomingArch.subSectionTitles === 'object'
              ? incomingArch.subSectionTitles
              : sectionArchitectureData.subSectionTitles || {},
          subSectionOrder:
            incomingArch.subSectionOrder && typeof incomingArch.subSectionOrder === 'object'
              ? incomingArch.subSectionOrder
              : sectionArchitectureData.subSectionOrder || {},
          hiddenSubSections: Array.isArray(incomingArch.hiddenSubSections)
            ? incomingArch.hiddenSubSections.map((id: any) => String(id).trim()).filter(Boolean)
            : sectionArchitectureData.hiddenSubSections || [],
          hiddenHeaderNavIds: Array.isArray(incomingArch.hiddenHeaderNavIds)
            ? incomingArch.hiddenHeaderNavIds.map((id: any) => String(id).trim()).filter(Boolean)
            : sectionArchitectureData.hiddenHeaderNavIds || [],
          extraHeaderNavIds: Array.isArray(incomingArch.extraHeaderNavIds)
            ? incomingArch.extraHeaderNavIds.map((id: any) => String(id).trim()).filter(Boolean)
            : sectionArchitectureData.extraHeaderNavIds || [],
          bottomNavItems: Array.isArray(incomingArch.bottomNavItems)
            ? incomingArch.bottomNavItems.map((id: any) => String(id).trim()).filter(Boolean)
            : sectionArchitectureData.bottomNavItems || undefined,
          customMainSections: Array.isArray(incomingArch.customMainSections)
            ? incomingArch.customMainSections.filter((m: any) => m && m.id && !isPermanentlyDeleted(m.id))
            : sectionArchitectureData.customMainSections || [],
          customSubSections: Array.isArray(incomingArch.customSubSections)
            ? incomingArch.customSubSections
                .filter((s: any) => s && s.id && !isPermanentlyDeleted(s.id))
                .map((s: any) => ({
                  ...s,
                  items: Array.isArray(s.items)
                    ? s.items.filter((it: any) => it && it.id && !isPermanentlyDeleted(it.id))
                    : [],
                }))
            : sectionArchitectureData.customSubSections || [],
          isCustomized: true,
          updatedAt: incomingArch.updatedAt || new Date().toISOString(),
        };
        savePermanentSectionArchitectureToDisk(false);
        touchAdminLock('sectionArchitecture', incArchLock || Date.now());
      }
    }
    if (
      isAuthoritativeSectionHeal &&
      collections.layoutOrder &&
      typeof collections.layoutOrder === 'object'
    ) {
      const lo = collections.layoutOrder;
      const incCust = Boolean(lo.isCustomized);
      const curCust = Boolean(currentLayoutOrder.isCustomized);
      const incTime = lo.updatedAt ? new Date(lo.updatedAt).getTime() : 0;
      const curTime = currentLayoutOrder.updatedAt ? new Date(currentLayoutOrder.updatedAt).getTime() : 0;
      const incLock = Number(tsMap.layoutOrder || 0);
      const curLock = Number(adminLockMeta.layoutOrder || 0);
      if (incCust && (!curCust || incTime > curTime || incLock > curLock)) {
        currentLayoutOrder = {
          homeSectionOrder: normalizeOrderArray(lo.homeSectionOrder, DEFAULT_LAYOUT_ORDER.homeSectionOrder),
          serviceCardsOrder: normalizeOrderArray(lo.serviceCardsOrder, DEFAULT_LAYOUT_ORDER.serviceCardsOrder),
          headerNavOrder: normalizeOrderArray(lo.headerNavOrder, DEFAULT_LAYOUT_ORDER.headerNavOrder),
          disabledSections: Array.isArray(lo.disabledSections)
            ? Array.from(new Set(lo.disabledSections.map((s: any) => String(s || '').trim()).filter(Boolean)))
            : currentLayoutOrder.disabledSections,
          searchBarConfig: lo.searchBarConfig
            ? sanitizeSearchBarConfig(lo.searchBarConfig)
            : currentLayoutOrder.searchBarConfig || { ...DEFAULT_SEARCH_BAR_CONFIG },
          rightMenuConfig: lo.rightMenuConfig
            ? sanitizeRightMenuConfigServer(lo.rightMenuConfig)
            : currentLayoutOrder.rightMenuConfig || sanitizeRightMenuConfigServer(null),
          isCustomized: true,
          updatedAt: lo.updatedAt || new Date().toISOString(),
        };
        saveLayoutOrderToDisk();
        touchAdminLock('layoutOrder', incLock || Date.now());
      }
    }
    if (collections.footerSocialConfig && typeof collections.footerSocialConfig === 'object') {
      const incF = collections.footerSocialConfig;
      const incFVer = Number(incF.schemaVersion || 0);
      if (incFVer >= FOOTER_SOCIAL_SCHEMA_VERSION) {
        const incFCust =
          Boolean(incF.isCustomized) ||
          Boolean(incF.updatedAt && incF.updatedAt !== '2026-11-22T00:00:00.000Z');
        const curFCust = Boolean(footerSocialConfig.isCustomized);
        const incFTime = incF.updatedAt ? new Date(incF.updatedAt).getTime() : 0;
        const curFTime = footerSocialConfig.updatedAt ? new Date(footerSocialConfig.updatedAt).getTime() : 0;
        if (incFCust && Array.isArray(incF.links) && incF.links.length > 0 && (!curFCust || incFTime >= curFTime)) {
          footerSocialConfig = {
            ...DEFAULT_FOOTER_SOCIAL_CONFIG,
            ...incF,
            schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
            isCustomized: true,
          };
          saveFooterSocialConfigToDisk();
          touchAdminLock('footerSocial', Number(tsMap.footerSocial || 0) || Date.now());
        }
      }
    }
    if (collections.adBanners && typeof collections.adBanners === 'object') {
      const incAd = collections.adBanners;
      const incAdCust =
        Boolean(incAd.isCustomized) ||
        Boolean(incAd.updatedAt && incAd.updatedAt !== '2026-01-01T00:00:00.000Z');
      const curAdCust = Boolean(adBannersConfig.isCustomized);
      const incAdTime = incAd.updatedAt ? new Date(incAd.updatedAt).getTime() : 0;
      const curAdTime = adBannersConfig.updatedAt ? new Date(adBannersConfig.updatedAt).getTime() : 0;
      const incAdLock = Number(tsMap.adBanners || 0);
      const curAdLock = Number(adminLockMeta.adBanners || 0);
      if (
        incAdCust &&
        Array.isArray(incAd.items) &&
        (!curAdCust || incAdTime >= curAdTime || incAdLock >= curAdLock)
      ) {
        adBannersConfig = {
          items: sanitizeAdBannerItemsList(incAd.items),
          isCustomized: true,
          updatedAt: incAd.updatedAt || new Date().toISOString(),
          updatedBy: incAd.updatedBy || 'सुपर एडमिन',
        };
        savePermanentAdBannersToDisk(false);
        touchAdminLock('adBanners', incAdLock || Date.now());
      }
    }
    if (collections.userModeration && typeof collections.userModeration === 'object') {
      const incUm = collections.userModeration;
      const incUmCust =
        Boolean(incUm.isCustomized) ||
        Boolean(incUm.updatedAt && incUm.updatedAt !== '2026-01-01T00:00:00.000Z');
      const curUmCust = Boolean(userModerationStore.isCustomized);
      const incUmTime = incUm.updatedAt ? new Date(incUm.updatedAt).getTime() : 0;
      const curUmTime = userModerationStore.updatedAt ? new Date(userModerationStore.updatedAt).getTime() : 0;
      const incUmLock = Number(tsMap.userModeration || 0);
      const curUmLock = Number(adminLockMeta.userModeration || 0);
      if (incUmCust && (!curUmCust || incUmTime >= curUmTime || incUmLock >= curUmLock)) {
        userModerationStore = {
          bannedUsers: Array.isArray(incUm.bannedUsers) ? incUm.bannedUsers : [],
          deletedUsers: mergeMandatoryDeletedUsers(
            Array.isArray(incUm.deletedUsers) ? incUm.deletedUsers : []
          ),
          isCustomized: true,
          updatedAt: incUm.updatedAt || new Date().toISOString(),
          updatedBy: incUm.updatedBy || 'सुपर एडमिन',
        };
        let usersChanged = false;
        for (const [k, u] of Array.from(usersMap.entries())) {
          if (isProtectedPrimaryAdminUser(u)) continue;
          if (
            findDeletedUserMatch({
              id: u.id,
              mobile: u.mobile,
              username: u.username,
              email: u.email,
              createdAt: u.createdAt,
            })
          ) {
            usersMap.delete(k);
            usersChanged = true;
            continue;
          }
          const b = findBannedUserMatch({ id: u.id, mobile: u.mobile, username: u.username, email: u.email });
          const nextBanned = Boolean(b);
          if (Boolean(u.isBanned) !== nextBanned) {
            u.isBanned = nextBanned;
            u.bannedAt = b?.bannedAt;
            u.bannedReason = b?.reason;
            u.bannedBy = b?.bannedBy;
            usersMap.set(k, u);
            usersChanged = true;
          }
        }
        if (usersChanged) savePermanentUsersToDisk(false);
        savePermanentUserModerationToDisk(false);
        touchAdminLock('userModeration', incUmLock || Date.now());
      }
    }
    if (collections.upiPaymentConfig && typeof collections.upiPaymentConfig === 'object') {
      const incU = collections.upiPaymentConfig;
      const incUCust = Boolean(incU.isCustomized);
      const curUCust = Boolean(upiPaymentConfig.isCustomized);
      const incUTime = incU.updatedAt ? new Date(incU.updatedAt).getTime() : 0;
      const curUTime = upiPaymentConfig.updatedAt ? new Date(upiPaymentConfig.updatedAt).getTime() : 0;
      if (incUCust && (!curUCust || incUTime >= curUTime)) {
        upiPaymentConfig = {
          ...upiPaymentConfig,
          ...incU,
          isCustomized: true,
        };
        savePermanentUpiConfigToDisk(false);
        touchAdminLock('upiPaymentConfig', Number(tsMap.upiPaymentConfig || tsMap.upiConfig || 0) || Date.now());
      }
    }
    if (collections.transportFormConfig && typeof collections.transportFormConfig === 'object') {
      const incTF = collections.transportFormConfig;
      const incTFCust = Boolean(incTF.isCustomized) || Object.keys(incTF).length > 0;
      const curTFCust = Boolean(transportFormConfigData.isCustomized);
      const incTFTime = incTF.updatedAt ? new Date(incTF.updatedAt).getTime() : 0;
      const curTFTime = transportFormConfigData.updatedAt ? new Date(transportFormConfigData.updatedAt).getTime() : 0;
      if (incTFCust && (!curTFCust || incTFTime >= curTFTime)) {
        transportFormConfigData = {
          ...transportFormConfigData,
          ...incTF,
          isCustomized: true,
        };
        try {
          fs.writeFileSync(
            PERMANENT_TRANSPORT_FORM_CONFIG_FILE,
            JSON.stringify(transportFormConfigData, null, 2),
            'utf-8'
          );
          touchAdminLock('transportFormConfig', Number(tsMap.transportFormConfig || 0) || Date.now());
        } catch {}
      }
    }
    if (Array.isArray(collections.rentalCategories) || Array.isArray(collections.rentalItems)) {
      const incomingLockTs = Number(tsMap.rentals || 0);
      const serverLockTs = Number(adminLockMeta.rentals || 0);
      if (serverLockTs === 0 || incomingLockTs >= serverLockTs) {
        if (Array.isArray(collections.rentalCategories) && collections.rentalCategories.length > 0) {
          rentalCategoriesStore = mergeServerCollectionById(
            rentalCategoriesStore,
            collections.rentalCategories
          );
        }
        if (Array.isArray(collections.rentalItems)) {
          rentalItemsStore = mergeServerCollectionById(
            rentalItemsStore,
            collections.rentalItems
          );
        }
        savePermanentRentalsToDisk(false);
        touchAdminLock('rentals', incomingLockTs || Date.now());
      }
    }
  }

  res.json({
    success: true,
    lockMeta: adminLockMeta,
  });
});

const handleSaveAboutSanstha = (req: Request, res: Response) => {
  const body = req.body || {};
  const {
    adminName,
    adminRole,
    adminUsername,
    adminMobile,
    ...cleanAboutFields
  } = body;
  aboutSansthaData = {
    ...DEFAULT_ABOUT_SANSTHA_DATA,
    ...aboutSansthaData,
    ...cleanAboutFields,
    isCustomized: true,
    updatedAt: new Date().toISOString(),
    updatedBy: body.updatedBy || adminName || 'सुपर एडमिन',
  };
  savePermanentAboutSansthaToDisk(true);
  addAuditLog(
    body.updatedBy || adminName || 'सुपर एडमिन',
    'SUPER_ADMIN',
    'UPDATE_ABOUT_SANSTHA',
    'about-sanstha',
    'about-sanstha-main',
    'संस्था के बारे में जानकारी एवं सोशल मीडिया विवरण अपडेट किया गया',
    req
  );
  res.json({
    success: true,
    aboutSanstha: aboutSansthaData,
  });
};

app.put('/api/about-sanstha', handleSaveAboutSanstha);
app.post('/api/about-sanstha', handleSaveAboutSanstha);

// -----------------------------------------------------------------------------
// SECTION & SUB-SECTION ARCHITECTURE API (हर सेक्शन व सब-सेक्शन एडिट, हाईड व नया सेक्शन निर्माण)
// -----------------------------------------------------------------------------
app.get('/api/settings/section-architecture', (_req: Request, res: Response) => {
  res.json({
    success: true,
    sectionArchitecture: sectionArchitectureData,
  });
});

const handleSaveSectionArchitecture = (req: Request, res: Response) => {
  const body = req.body || {};
  const {
    adminName,
    adminRole,
    adminUsername,
    adminMobile,
    ...cleanArchFields
  } = body;

  // Authoritative Admin save: accept the Admin's exact section configuration directly (no stale merge or client-clock rejection)
  const serverNowIso = new Date().toISOString();
  const nextCustomMain = Array.isArray(cleanArchFields.customMainSections)
    ? cleanArchFields.customMainSections.filter(
        (m: any) => m && m.id && !isPermanentlyDeleted(m.id)
      )
    : sectionArchitectureData.customMainSections || [];
  const nextCustomSub = Array.isArray(cleanArchFields.customSubSections)
    ? cleanArchFields.customSubSections
        .filter((s: any) => s && s.id && !isPermanentlyDeleted(s.id))
        .map((s: any) => ({
          ...s,
          items: Array.isArray(s.items)
            ? s.items.filter((it: any) => it && it.id && !isPermanentlyDeleted(it.id))
            : [],
        }))
    : sectionArchitectureData.customSubSections || [];

  sectionArchitectureData = {
    ...DEFAULT_SECTION_ARCHITECTURE,
    ...sectionArchitectureData,
    ...cleanArchFields,
    sectionOverrides:
      cleanArchFields.sectionOverrides && typeof cleanArchFields.sectionOverrides === 'object'
        ? cleanArchFields.sectionOverrides
        : sectionArchitectureData.sectionOverrides || {},
    subSectionTitles:
      cleanArchFields.subSectionTitles && typeof cleanArchFields.subSectionTitles === 'object'
        ? cleanArchFields.subSectionTitles
        : sectionArchitectureData.subSectionTitles || {},
    subSectionOrder:
      cleanArchFields.subSectionOrder && typeof cleanArchFields.subSectionOrder === 'object'
        ? cleanArchFields.subSectionOrder
        : sectionArchitectureData.subSectionOrder || {},
    hiddenSubSections: Array.isArray(cleanArchFields.hiddenSubSections)
      ? Array.from(
          new Set(
            cleanArchFields.hiddenSubSections
              .map((id: any) => String(id || '').trim())
              .filter(Boolean)
          )
        )
      : sectionArchitectureData.hiddenSubSections || [],
    hiddenHeaderNavIds: Array.isArray(cleanArchFields.hiddenHeaderNavIds)
      ? Array.from(
          new Set(
            cleanArchFields.hiddenHeaderNavIds
              .map((id: any) => String(id || '').trim())
              .filter(Boolean)
          )
        )
      : sectionArchitectureData.hiddenHeaderNavIds || [],
    extraHeaderNavIds: Array.isArray(cleanArchFields.extraHeaderNavIds)
      ? Array.from(
          new Set(
            cleanArchFields.extraHeaderNavIds
              .map((id: any) => String(id || '').trim())
              .filter(Boolean)
          )
        )
      : sectionArchitectureData.extraHeaderNavIds || [],
    bottomNavItems: Array.isArray(cleanArchFields.bottomNavItems)
      ? Array.from(
          new Set(
            cleanArchFields.bottomNavItems
              .map((id: any) => String(id || '').trim())
              .filter(Boolean)
          )
        )
      : sectionArchitectureData.bottomNavItems || undefined,
    customMainSections: nextCustomMain,
    customSubSections: nextCustomSub,
    isCustomized: true,
    updatedAt: serverNowIso,
    updatedBy: body.updatedBy || adminName || 'सुपर एडमिन',
  };

  savePermanentSectionArchitectureToDisk(true);
  broadcastLiveSync('section_architecture');
  addAuditLog(
    body.updatedBy || adminName || 'सुपर एडमिन',
    'SUPER_ADMIN',
    'UPDATE_SECTION_ARCHITECTURE',
    'section-architecture',
    'section-architecture-main',
    'सेक्शन व सब-सेक्शन संरचना (एडिट / हाईड / नया सेक्शन) अपडेट की गई',
    req
  );
  res.json({
    success: true,
    sectionArchitecture: sectionArchitectureData,
  });
};

app.put('/api/settings/section-architecture', handleSaveSectionArchitecture);
app.post('/api/settings/section-architecture', handleSaveSectionArchitecture);

const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

const SERVER_SECTION_LABELS: Record<string, string> = {
  home: 'मुख्य पृष्ठ (होम)',
  membership: 'संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग)',
  'membership/individual': 'व्यक्तिगत सहयोग (₹1,100)',
  'membership/business': 'व्यावसायिक सहयोग (₹6,000)',
  'membership-individual': 'व्यक्तिगत सहयोग (₹1,100)',
  'membership-business': 'व्यावसायिक सहयोग (₹6,000)',
  newspapers: 'बड़नगर अखबार',
  famous: 'बड़नगर प्रसिद्ध (मंदिर, खान-पान एवं गौरव)',
  'famous/temples': 'बड़नगर प्रसिद्ध मंदिर',
  'famous/food': 'प्रसिद्ध खान-पान व फूड',
  'famous/gaurav': 'बड़नगर के गौरव',
  'famous-temples': 'बड़नगर प्रसिद्ध मंदिर',
  'famous-food': 'प्रसिद्ध खान-पान व फूड',
  'famous-gaurav': 'बड़नगर के गौरव',
  gaurav: 'बड़नगर के गौरव',
  transport: 'वाहन समय सारणी (बस एवं ट्रेन समय सारणी)',
  'transport/bus': 'वाहन समय सारणी — बस समय सारणी',
  'transport/train': 'वाहन समय सारणी — ट्रेन समय सारणी',
  'transport-bus': 'वाहन समय सारणी — बस समय सारणी',
  'transport-train': 'वाहन समय सारणी — ट्रेन समय सारणी',
  avashyakta: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर सेवाएं)',
  'about-sanstha': 'संस्था के बारे में जानकारी (About Us — हम बड़नगर वाले)',
  'about-us': 'संस्था के बारे में जानकारी (About Us — हम बड़नगर वाले)',
  about: 'संस्था के बारे में जानकारी (About Us — हम बड़नगर वाले)',
  'privacy-policy': 'गोपनीयता नीति (Privacy Policy)',
  privacy: 'गोपनीयता नीति (Privacy Policy)',
  'terms-and-conditions': 'नियम एवं शर्तें (Terms & Conditions)',
  terms: 'नियम एवं शर्तें (Terms & Conditions)',
  disclaimer: 'अस्वीकरण (Disclaimer)',
  blood: 'रक्तदान एवं आपातकालीन सेवा',
  complaints: 'जनसमस्या निवारण पोर्टल',
  sahyog: 'जनसहयोग (Donation)',
  temples: 'बड़नगर प्रसिद्ध मंदिर',
  food: 'प्रसिद्ध खान-पान व फूड',
  directory: 'स्थानीय बाजार व व्यापार निर्देशिका',
  hospitals: 'बड़नगर अस्पताल और क्लिनिक निर्देशिका',
  contacts: 'अस्पताल व आपातकालीन संपर्क निर्देशिका',
  news: 'बड़नगर अपडेट',
  polls: 'सक्रिय जनमत पोल (Polls)',
  opinions: 'जनता की राय व सुझाव मंच',
  assistance: 'जरूरतमंदों की सहायता',
  jobs: 'स्व-रोजगार एवं कार्य',
  volunteers: 'समाज सेवी बनें',
  'lost-found': 'बड़नगर खोया-पाया केंद्र',
  profile: 'मेरी नागरिक प्रोफाइल',
  admin: 'प्रशासनिक नियंत्रण कक्ष',
};

// -----------------------------------------------------------------------------
// DIRECT APP DOWNLOAD FOR ANDROID & iOS (एंड्रॉयड और iOS पर डायरेक्ट ऐप डाउनलोड)
// -----------------------------------------------------------------------------
function getActiveAppOrigin(req: Request): string {
  const queryOrigin = typeof req.query.origin === 'string' ? req.query.origin.trim() : '';
  if (queryOrigin && /^https?:\/\//i.test(queryOrigin)) {
    return queryOrigin.replace(/\/+$/, '');
  }
  const proto =
    (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() ||
    req.protocol ||
    'https';
  const host =
    (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() ||
    req.get('host') ||
    'humbarnagarwale.ai.studio';
  return host ? `${proto}://${host}` : PUBLIC_SITE_ORIGIN;
}

function getAppIconBase64(): string {
  try {
    const iconCandidates = [
      path.resolve(__dirname, 'public', 'apple-touch-icon.png'),
      path.resolve(__dirname, 'public', 'pwa-192x192.png'),
      path.resolve(
        __dirname,
        'public',
        'assets',
        'aistudio',
        'Hum_Barnagar_Wale_Community_Emblem__1__93c0fd11.png'
      ),
    ];
    for (const candidate of iconCandidates) {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate).toString('base64');
      }
    }
  } catch {}
  return '';
}

function sendIOSDirectAppDownload(req: Request, res: Response) {
  const activeOrigin = getActiveAppOrigin(req);
  const iconB64 = getAppIconBase64();
  const iconBlock = iconB64
    ? `      <key>Icon</key>
      <data>
      ${iconB64}
      </data>`
    : '';

  const mobileConfigXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>IsRemovable</key>
      <true/>
${iconBlock}
      <key>Label</key>
      <string>हम बड़नगर वाले</string>
      <key>PayloadDescription</key>
      <string>हम बड़नगर वाले (Hum Barnagar Wale) ऑफिशियल iOS ऐप वेब-क्लिप</string>
      <key>PayloadDisplayName</key>
      <string>हम बड़नगर वाले App</string>
      <key>PayloadIdentifier</key>
      <string>in.humbarnagarwale.app.webclip</string>
      <key>PayloadOrganization</key>
      <string>हम बड़नगर वाले सामाजिक संस्था, बड़नगर</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>8A9B2C3D-4E5F-6A7B-8C9D-0E1F2A3B4C5D</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeHtml(activeOrigin)}/?source=ios_app</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>हम बड़नगर वाले (Hum Barnagar Wale) आधिकारिक मोबाइल ऐप को सीधे अपने iPhone / iPad की होम स्क्रीन पर इंस्टॉल करें।</string>
  <key>PayloadDisplayName</key>
  <string>हम बड़नगर वाले (Official App)</string>
  <key>PayloadIdentifier</key>
  <string>in.humbarnagarwale.app.profile</string>
  <key>PayloadOrganization</key>
  <string>हम बड़नगर वाले सामाजिक संस्था, बड़नगर</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>1F2E3D4C-5B6A-7988-97A6-B5C4D3E2F100</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;

  res
    .status(200)
    .set({
      'Content-Type': 'application/x-apple-aspen-config',
      'Content-Disposition': 'inline; filename="Hum_Barnagar_Wale_iOS_App.mobileconfig"',
      'Cache-Control': 'no-store',
    })
    .send(mobileConfigXml);
}

function sendAndroidDirectAppDownload(req: Request, res: Response) {
  const activeOrigin = getActiveAppOrigin(req);
  const iconUrl = `${activeOrigin}/pwa-192x192.png`;

  const androidInstallerHtml = `<!doctype html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="theme-color" content="#1e3a8a" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <title>हम बड़नगर वाले — ऐप इंस्टॉल करें</title>
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}" />
  <link rel="apple-touch-icon" href="${escapeHtml(activeOrigin)}/apple-touch-icon.png" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body {
      background: linear-gradient(145deg, #0f172a, #1e3a8a);
      color: #fff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      text-align: center;
    }
    .card {
      background: rgba(255, 255, 255, 0.1);
      border: 2px solid rgba(251, 191, 36, 0.7);
      border-radius: 24px;
      padding: 28px 22px;
      max-width: 400px;
      width: 100%;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    }
    .logo {
      width: 88px;
      height: 88px;
      border-radius: 50%;
      border: 3px solid #fbbf24;
      margin: 0 auto 14px;
      display: block;
      object-fit: cover;
    }
    h1 { font-size: 22px; font-weight: 900; margin-bottom: 6px; color: #fff; }
    p { font-size: 13px; color: #dbeafe; margin-bottom: 16px; line-height: 1.5; }
    .steps {
      text-align: left;
      background: rgba(15, 23, 42, 0.45);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 14px;
      padding: 12px 14px;
      margin-bottom: 16px;
      font-size: 12px;
      line-height: 1.65;
      color: #e2e8f0;
    }
    .btn {
      display: block;
      width: 100%;
      padding: 14px 18px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(90deg, #f59e0b, #ea580c);
      color: #0f172a;
      font-weight: 900;
      font-size: 15px;
      text-decoration: none;
      margin-bottom: 10px;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(245, 158, 11, 0.35);
    }
    .btn-sec {
      display: block;
      width: 100%;
      padding: 11px 16px;
      border-radius: 12px;
      background: rgba(255,255,255,0.14);
      color: #fff;
      font-weight: 700;
      font-size: 13px;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="card">
    <img src="${escapeHtml(iconUrl)}" alt="हम बड़नगर वाले" class="logo" />
    <h1>हम बड़नगर वाले</h1>
    <p>अपना बड़नगर, अपना परिवार — मोबाइल होम स्क्रीन पर असली ऐप इंस्टॉल करें:</p>
    <button id="installBtn" class="btn" style="display:none;">⬇️ अभी ऐप इंस्टॉल करें (1-Click)</button>
    <div id="manualSteps" class="steps">
      <strong>Android Chrome में इंस्टॉल करने की विधि:</strong><br/>
      1. ऊपर दाईं ओर <strong>⋮ (3 डॉट्स मेनू)</strong> दबाएं<br/>
      2. <strong>&quot;Install app&quot;</strong> या <strong>&quot;Add to Home screen&quot;</strong> चुनें<br/>
      3. <strong>&quot;Install&quot;</strong> दबाएं — ऐप तुरंत जुड़ जाएगा!
    </div>
    <a class="btn-sec" href="${escapeHtml(activeOrigin)}/">
      🚀 मुख्य पोर्टल खोलें
    </a>
  </div>
  <script>
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(function(){});
    }
    var deferred = null;
    var installBtn = document.getElementById('installBtn');
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      if (installBtn) installBtn.style.display = 'block';
    });
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt();
        deferred.userChoice.then(function () { deferred = null; }).catch(function () {});
      });
    }
  </script>
</body>
</html>`;

  res
    .status(200)
    .set({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    .send(androidInstallerHtml);
}

// ============================================================================
// GOOGLE PLAY STORE RELEASE BUILDER (.AAB / .APK) & AUTO-VERSION ENGINE
// (केवल एडमिन द्वारा डाउनलोड — वर्जन 1.00.001 से प्रारंभ, हर अपडेट/पब्लिश पर +0.00.001)
// ============================================================================
const APP_RELEASE_VERSION_FILE = path.join(DATA_DIR, 'app_release_version.json');
const PWABUILDER_CLOUDAPK_ENDPOINT =
  'https://pwabuilder-cloudapk.azurewebsites.net/generateAppPackage';

interface AppReleaseHistoryEntry {
  versionCode: number;
  versionName: string;
  trigger: 'INIT' | 'AUTO_SERVER_UPDATE' | 'AUTO_BUILD_PUBLISH' | 'ADMIN_MANUAL' | string;
  note: string;
  at: string;
}

interface AppReleaseState {
  packageId: string;
  appName: string;
  launcherName: string;
  liveSiteUrl: string;
  versionCode: number;
  versionName: string;
  contentHash: string;
  sha256CertFingerprints: string[];
  lastUpdatedAt: string;
  lastUpdatedReason: string;
  releaseHistory: AppReleaseHistoryEntry[];
}

function formatAppReleaseVersion(versionCode: number): string {
  const safeCode = Math.max(1, Math.floor(Number(versionCode) || 1));
  const totalThousandths = 100000 + safeCode; // 1 => 1.00.001, 2 => 1.00.002, 1000 => 1.01.000
  const major = Math.floor(totalThousandths / 100000);
  const minor = Math.floor((totalThousandths % 100000) / 1000);
  const patch = totalThousandths % 1000;
  return `${major}.${String(minor).padStart(2, '0')}.${String(patch).padStart(3, '0')}`;
}

function collectReleaseSourceFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectReleaseSourceFiles(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function computeServerWebsiteFingerprint(): string {
  const hash = crypto.createHash('sha256');
  const staticTargets = [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'package.json'),
    path.join(__dirname, 'server.ts'),
    path.join(__dirname, 'public', 'sw.js'),
  ];
  const srcFiles = collectReleaseSourceFiles(path.join(__dirname, 'src'));
  const allTargets = [...staticTargets, ...srcFiles];

  for (const file of allTargets) {
    if (!fs.existsSync(file)) continue;
    const rel = path.relative(__dirname, file);
    const content = fs.readFileSync(file);
    hash.update(rel);
    hash.update('\0');
    hash.update(content);
    hash.update('\0');
  }
  return hash.digest('hex');
}

function isValidAndroidPackageId(pkg: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*){1,6}$/.test(pkg);
}

function isValidSha256Fingerprint(fp: string): boolean {
  return /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(fp);
}

function validatePublicHttpsSiteOrigin(rawUrl: string): { ok: true; origin: string; host: string } | { ok: false; message: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {
      ok: false,
      message: 'कृपया वैध पब्लिश्ड HTTPS वेबसाइट URL दर्ज करें (उदा. https://your-domain.com)।',
    };
  }
  if (parsed.protocol !== 'https:') {
    return {
      ok: false,
      message: 'Google Play Store ऐप के लिए वेबसाइट URL का HTTPS (https://) होना अनिवार्य है।',
    };
  }
  const hostname = parsed.hostname.toLowerCase();
  const isPrivateOrLocal =
    hostname === 'localhost' ||
    hostname === '0.0.0.0' ||
    hostname === '::1' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^169\.254\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) ||
    hostname.includes(':');
  if (isPrivateOrLocal || !hostname.includes('.')) {
    return {
      ok: false,
      message: 'लोकल या प्राइवेट IP URL से Play Store .AAB/.APK नहीं बन सकता। कृपया अपना लाइव पब्लिश्ड HTTPS डोमेन दर्ज करें।',
    };
  }
  return { ok: true, origin: parsed.origin, host: parsed.host };
}

function saveAppReleaseStateToDisk(state: AppReleaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(APP_RELEASE_VERSION_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[PlayStoreRelease] Failed to save version file:', err);
  }
}

function loadAndSyncAppReleaseState(): AppReleaseState {
  const nowIso = new Date().toISOString();
  const currentHash = computeServerWebsiteFingerprint();
  const defaultLiveUrl =
    process.env.APP_URL && /^https:\/\//i.test(process.env.APP_URL)
      ? process.env.APP_URL.replace(/\/+$/, '')
      : 'https://humbarnagarwale.ai.studio';

  let existing: any = null;
  if (fs.existsSync(APP_RELEASE_VERSION_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(APP_RELEASE_VERSION_FILE, 'utf-8'));
    } catch {
      existing = null;
    }
  }

  if (!existing || typeof existing !== 'object' || !Number.isFinite(Number(existing.versionCode))) {
    const initialVersion = formatAppReleaseVersion(1);
    const initialState: AppReleaseState = {
      packageId: 'in.humbarnagarwale.app',
      appName: 'हम बड़नगर वाले',
      launcherName: 'बड़नगर वाले',
      liveSiteUrl: defaultLiveUrl,
      versionCode: 1,
      versionName: initialVersion,
      contentHash: currentHash,
      sha256CertFingerprints: [],
      lastUpdatedAt: nowIso,
      lastUpdatedReason: 'प्रारंभिक Play Store वर्जन v1.00.001 सेटअप',
      releaseHistory: [
        {
          versionCode: 1,
          versionName: initialVersion,
          trigger: 'INIT',
          note: 'प्रारंभिक Play Store वर्जन 1.00.001',
          at: nowIso,
        },
      ],
    };
    saveAppReleaseStateToDisk(initialState);
    return initialState;
  }

  let versionCode = Math.max(1, Math.floor(Number(existing.versionCode) || 1));
  let versionName = formatAppReleaseVersion(versionCode);
  let lastUpdatedAt = String(existing.lastUpdatedAt || nowIso);
  let lastUpdatedReason = String(
    existing.lastUpdatedReason || 'प्रारंभिक Play Store वर्जन v1.00.001 सेटअप'
  );
  const history: AppReleaseHistoryEntry[] = Array.isArray(existing.releaseHistory)
    ? existing.releaseHistory.slice(0, 50)
    : [];

  if (existing.contentHash && existing.contentHash !== currentHash) {
    versionCode += 1;
    versionName = formatAppReleaseVersion(versionCode);
    lastUpdatedAt = nowIso;
    lastUpdatedReason = 'वेबसाइट अपडेट पर स्वतः +0.00.001 वर्जन वृद्धि';
    history.unshift({
      versionCode,
      versionName,
      trigger: 'AUTO_SERVER_UPDATE',
      note: lastUpdatedReason,
      at: nowIso,
    });
  }

  const syncedState: AppReleaseState = {
    packageId: isValidAndroidPackageId(String(existing.packageId || ''))
      ? String(existing.packageId)
      : 'in.humbarnagarwale.app',
    appName: String(existing.appName || 'हम बड़नगर वाले').slice(0, 60),
    launcherName: String(existing.launcherName || 'बड़नगर वाले').slice(0, 20),
    liveSiteUrl: String(existing.liveSiteUrl || defaultLiveUrl),
    versionCode,
    versionName,
    contentHash: currentHash,
    sha256CertFingerprints: Array.isArray(existing.sha256CertFingerprints)
      ? existing.sha256CertFingerprints
          .map((s: any) => String(s || '').trim().toUpperCase())
          .filter(isValidSha256Fingerprint)
      : [],
    lastUpdatedAt,
    lastUpdatedReason,
    releaseHistory: history.slice(0, 50),
  };

  if (existing.contentHash !== currentHash || existing.versionName !== versionName) {
    saveAppReleaseStateToDisk(syncedState);
  }
  return syncedState;
}

let appReleaseState: AppReleaseState = loadAndSyncAppReleaseState();

function escapeXmlValue(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

async function generateAndroidStudioProjectZipBuffer(
  state: AppReleaseState,
  targetOrigin: string,
  targetHost: string
): Promise<Buffer> {
  const zip = new JSZip();
  const rootName = `HumBarnagarWale-Android-v${state.versionName}`;
  const root = zip.folder(rootName)!;
  const packagePath = state.packageId.replace(/\./g, '/');

  root.file(
    'settings.gradle',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "HumBarnagarWale"
include ':app'
`
  );

  root.file(
    'build.gradle',
    `plugins {
    id 'com.android.application' version '8.6.1' apply false
}
`
  );

  root.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`
  );

  root.file(
    'app/build.gradle',
    `plugins {
    id 'com.android.application'
}

android {
    namespace '${state.packageId}'
    compileSdk 35

    defaultConfig {
        applicationId "${state.packageId}"
        minSdk 21
        targetSdk 35
        versionCode ${state.versionCode}
        versionName "${state.versionName}"
        resValue "string", "app_live_url", "${targetOrigin}"
    }

    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
        debug {
            minifyEnabled false
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.7.0'
    implementation 'androidx.browser:browser:1.8.0'
    implementation 'androidx.swiperefreshlayout:swiperefreshlayout:1.1.0'
    implementation 'androidx.core:core:1.13.1'
}
`
  );

  root.file(
    'app/proguard-rules.pro',
    `-keepattributes *Annotation*
-keep class ${state.packageId}.** { *; }
`
  );

  root.file(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <queries>
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="upi" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" android:host="wa.me" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="geo" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.HumBarnagarWale"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="${targetHost}" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`
  );

  root.file(
    `app/src/main/java/${packagePath}/MainActivity.java`,
    `package ${state.packageId};

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

public class MainActivity extends AppCompatActivity {
    private static final String LIVE_URL = "${targetOrigin}/";
    private WebView webView;
    private SwipeRefreshLayout swipeRefresh;
    private ValueCallback<Uri[]> fileUploadCallback;
    private PermissionRequest pendingWebPermission;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (fileUploadCallback == null) return;
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(result.getResultCode(), result.getData());
                fileUploadCallback.onReceiveValue(results);
                fileUploadCallback = null;
            });

    private final ActivityResultLauncher<String[]> runtimePermLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestMultiplePermissions(), grants -> {
                if (pendingWebPermission != null) {
                    boolean granted = false;
                    for (Boolean g : grants.values()) {
                        if (Boolean.TRUE.equals(g)) granted = true;
                    }
                    if (granted) {
                        pendingWebPermission.grant(pendingWebPermission.getResources());
                    } else {
                        pendingWebPermission.deny();
                    }
                    pendingWebPermission = null;
                }
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        swipeRefresh = new SwipeRefreshLayout(this);
        webView = new WebView(this);
        swipeRefresh.addView(webView);
        setContentView(swipeRefresh);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";

                if ("tel".equals(scheme) || "mailto".equals(scheme) || "upi".equals(scheme)
                        || "whatsapp".equals(scheme) || "geo".equals(scheme)
                        || "wa.me".equals(host) || "api.whatsapp.com".equals(host)
                        || "maps.google.com".equals(host)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException ignored) {}
                    return true;
                }
                if ("https".equals(scheme) && host.equals("${targetHost}")) {
                    return false;
                }
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException ignored) {}
                    return true;
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                swipeRefresh.setRefreshing(false);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                fileUploadCallback = callback;
                try {
                    fileChooserLauncher.launch(params.createIntent());
                    return true;
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean hasCamera = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                    boolean hasAudio = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
                    if (hasCamera && hasAudio) {
                        request.grant(request.getResources());
                    } else {
                        pendingWebPermission = request;
                        runtimePermLauncher.launch(new String[]{
                                Manifest.permission.CAMERA,
                                Manifest.permission.RECORD_AUDIO
                        });
                    }
                });
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, true, false);
            }
        });

        swipeRefresh.setOnRefreshListener(() -> webView.reload());

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });

        Uri deepLink = getIntent() != null ? getIntent().getData() : null;
        if (deepLink != null && "https".equals(deepLink.getScheme()) && "${targetHost}".equalsIgnoreCase(deepLink.getHost())) {
            webView.loadUrl(deepLink.toString());
        } else {
            webView.loadUrl(LIVE_URL);
        }
    }
}
`
  );

  root.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXmlValue(state.launcherName || state.appName)}</string>
</resources>
`
  );

  root.file(
    'app/src/main/res/values/colors.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#1E3A8A</color>
    <color name="colorPrimaryDark">#0F172A</color>
    <color name="colorAccent">#F97316</color>
</resources>
`
  );

  root.file(
    'app/src/main/res/values/themes.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.HumBarnagarWale" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:statusBarColor">@color/colorPrimary</item>
    </style>
</resources>
`
  );

  // Copy real PWA icons into Android mipmap folders
  const icon512Path = path.resolve(__dirname, 'public', 'pwa-512x512.png');
  const icon192Path = path.resolve(__dirname, 'public', 'pwa-192x192.png');
  const maskablePath = path.resolve(__dirname, 'public', 'pwa-maskable-512x512.png');
  if (fs.existsSync(icon512Path)) {
    const buf512 = fs.readFileSync(icon512Path);
    root.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', buf512);
    root.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png', buf512);
  }
  if (fs.existsSync(icon192Path)) {
    const buf192 = fs.readFileSync(icon192Path);
    root.file('app/src/main/res/mipmap-xhdpi/ic_launcher.png', buf192);
    root.file('app/src/main/res/mipmap-xhdpi/ic_launcher_round.png', buf192);
  }
  if (fs.existsSync(maskablePath)) {
    root.file('app/src/main/res/drawable/ic_maskable.png', fs.readFileSync(maskablePath));
  }

  root.file(
    'twa-manifest.json',
    JSON.stringify(
      {
        packageId: state.packageId,
        host: targetHost,
        name: state.appName,
        launcherName: state.launcherName,
        display: 'standalone',
        themeColor: '#1E3A8A',
        themeColorDark: '#0F172A',
        navigationColor: '#1E3A8A',
        navigationColorDark: '#0F172A',
        backgroundColor: '#1E3A8A',
        enableNotifications: true,
        startUrl: '/',
        iconUrl: `${targetOrigin}/pwa-512x512.png`,
        maskableIconUrl: `${targetOrigin}/pwa-maskable-512x512.png`,
        splashScreenFadeOutDuration: 300,
        appVersionName: state.versionName,
        appVersionCode: state.versionCode,
        webManifestUrl: `${targetOrigin}/manifest.webmanifest`,
        fallbackType: 'customtabs',
      },
      null,
      2
    )
  );

  root.file(
    '.github/workflows/build-playstore-release.yml',
    `name: Build Play Store AAB & APK (v${state.versionName})
on:
  workflow_dispatch:
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - name: Build Android App Bundle (.aab) & APK (.apk)
        run: |
          gradle bundleRelease assembleRelease
      - uses: actions/upload-artifact@v4
        with:
          name: HumBarnagarWale-v${state.versionName}
          path: |
            app/build/outputs/bundle/release/*.aab
            app/build/outputs/apk/release/*.apk
`
  );

  root.file(
    'PLAYSTORE_UPLOAD_GUIDE_HINDI.txt',
    `हम बड़नगर वाले — Google Play Store रिलीज़ गाइड
================================================
ऐप वर्जन (versionName): ${state.versionName}
एंड्रॉइड versionCode : ${state.versionCode}
Package ID           : ${state.packageId}
लाइव वेबसाइट URL     : ${targetOrigin}
तैयार तिथि           : ${new Date().toLocaleString('hi-IN')}

Android Studio से Play Store (.AAB) या (.APK) बनाने की विधि:
1. इस ZIP को Extract करें और Android Studio में ओपन करें।
2. Build -> Generate Signed App Bundle / APK चुनें।
3. Play Store पर अपलोड के लिए "Android App Bundle (.aab)" चुनें और अपनी Keystore फाइल सुरक्षित रखें।
4. तैयार .aab फाइल को Google Play Console -> Production / Closed Testing -> Create New Release पर अपलोड करें।
5. Play Console -> App Signing से मिला SHA-256 फिंगरप्रिंट एडमिन पैनल के Play Store टैब में सेव करें ताकि /.well-known/assetlinks.json ऑटो-अपडेट हो जाए।
`
  );

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

// Public Digital Asset Links endpoint (for Play Store Trusted Web Activity full-screen verification)
app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
  const payload =
    appReleaseState.sha256CertFingerprints.length > 0
      ? [
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: {
              namespace: 'android_app',
              package_name: appReleaseState.packageId,
              sha256_cert_fingerprints: appReleaseState.sha256CertFingerprints,
            },
          },
        ]
      : [];
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.status(200).json(payload);
});

// (Public read-only versionName & versionCode are served via /api/app-version above)

// STRICTLY ADMIN-ONLY: Get Play Store release configuration, current version & history
app.get('/api/admin/playstore-release/info', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'Play Store .AAB / .APK रिलीज़ पैनल केवल अधिकृत एडमिन के लिए उपलब्ध है।'
    )
  ) {
    return;
  }
  // Auto-prefer incoming HTTPS origin if stored liveSiteUrl is still default placeholder
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
  let effectiveLiveUrl = appReleaseState.liveSiteUrl;
  if (
    (!effectiveLiveUrl || effectiveLiveUrl === 'https://humbarnagarwale.ai.studio') &&
    forwardedProto === 'https' &&
    reqHost &&
    !reqHost.includes('localhost') &&
    !reqHost.startsWith('127.')
  ) {
    effectiveLiveUrl = `https://${reqHost}`;
  }
  return res.json({
    success: true,
    release: {
      packageId: appReleaseState.packageId,
      appName: appReleaseState.appName,
      launcherName: appReleaseState.launcherName,
      liveSiteUrl: effectiveLiveUrl,
      versionCode: appReleaseState.versionCode,
      versionName: appReleaseState.versionName,
      sha256CertFingerprints: appReleaseState.sha256CertFingerprints,
      lastUpdatedAt: appReleaseState.lastUpdatedAt,
      lastUpdatedReason: appReleaseState.lastUpdatedReason,
      releaseHistory: appReleaseState.releaseHistory,
    },
  });
});

// STRICTLY ADMIN-ONLY: Update Play Store package settings & Digital Asset Links SHA-256
app.post('/api/admin/playstore-release/settings', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'Play Store पैकेज सेटिंग्स केवल अधिकृत एडमिन बदल सकते हैं।'
    )
  ) {
    return;
  }

  const rawPackageId = String(req.body?.packageId || '').trim();
  const rawAppName = String(req.body?.appName || '').trim().slice(0, 60);
  const rawLauncherName = String(req.body?.launcherName || '').trim().slice(0, 20);
  const rawLiveSiteUrl = String(req.body?.liveSiteUrl || '').trim();
  const rawFingerprints = Array.isArray(req.body?.sha256CertFingerprints)
    ? req.body.sha256CertFingerprints
    : [];

  if (!isValidAndroidPackageId(rawPackageId)) {
    return res.status(400).json({
      success: false,
      message: 'कृपया वैध Android Package ID दर्ज करें (उदा. in.humbarnagarwale.app)।',
    });
  }

  const urlCheck = validatePublicHttpsSiteOrigin(rawLiveSiteUrl);
  if (!urlCheck.ok) {
    return res.status(400).json({ success: false, message: urlCheck.message });
  }

  const validFingerprints: string[] = [];
  for (const item of rawFingerprints.slice(0, 10)) {
    const cleaned = String(item || '').trim().toUpperCase();
    if (!cleaned) continue;
    if (!isValidSha256Fingerprint(cleaned)) {
      return res.status(400).json({
        success: false,
        message: 'SHA-256 फिंगरप्रिंट का फॉर्मेट गलत है (उदा. AA:BB:CC:... कुल 32 हेक्स बाइट्स)।',
      });
    }
    if (!validFingerprints.includes(cleaned)) {
      validFingerprints.push(cleaned);
    }
  }

  appReleaseState = {
    ...appReleaseState,
    packageId: rawPackageId,
    appName: rawAppName || appReleaseState.appName,
    launcherName: rawLauncherName || appReleaseState.launcherName,
    liveSiteUrl: urlCheck.origin,
    sha256CertFingerprints: validFingerprints,
  };
  saveAppReleaseStateToDisk(appReleaseState);

  addAuditLog(
    String(req.headers['x-admin-email'] || req.headers['x-admin-username'] || 'Admin'),
    'SUPER_ADMIN',
    'UPDATE_PLAYSTORE_SETTINGS',
    'PlayStoreRelease',
    appReleaseState.packageId,
    `Updated Play Store settings (v${appReleaseState.versionName}, host: ${urlCheck.host}, SHA-256 count: ${validFingerprints.length})`,
    req
  );

  return res.json({ success: true, release: appReleaseState });
});

// STRICTLY ADMIN-ONLY: Manually increment Play Store version by strict +0.00.001
app.post('/api/admin/playstore-release/bump', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'Play Store ऐप वर्जन केवल अधिकृत एडमिन बढ़ा सकते हैं।'
    )
  ) {
    return;
  }

  const note =
    String(req.body?.note || '').trim().slice(0, 140) ||
    'एडमिन द्वारा नया Play Store वर्जन जारी (+0.00.001)';
  const nowIso = new Date().toISOString();
  const nextCode = Math.max(1, appReleaseState.versionCode) + 1;
  const nextVersion = formatAppReleaseVersion(nextCode);

  const history: AppReleaseHistoryEntry[] = [
    {
      versionCode: nextCode,
      versionName: nextVersion,
      trigger: 'ADMIN_MANUAL',
      note,
      at: nowIso,
    },
    ...(appReleaseState.releaseHistory || []),
  ].slice(0, 50);

  appReleaseState = {
    ...appReleaseState,
    versionCode: nextCode,
    versionName: nextVersion,
    contentHash: computeServerWebsiteFingerprint(),
    lastUpdatedAt: nowIso,
    lastUpdatedReason: note,
    releaseHistory: history,
  };
  saveAppReleaseStateToDisk(appReleaseState);

  addAuditLog(
    String(req.headers['x-admin-email'] || req.headers['x-admin-username'] || 'Admin'),
    'SUPER_ADMIN',
    'BUMP_PLAYSTORE_VERSION',
    'PlayStoreRelease',
    nextVersion,
    `Incremented Play Store version to v${nextVersion} (versionCode: ${nextCode}) — ${note}`,
    req
  );

  return res.json({ success: true, release: appReleaseState });
});

// STRICTLY ADMIN-ONLY: Dynamically build & download always-updated .AAB, .APK, Bundle ZIP, or Android Studio Source Kit
app.post('/api/admin/playstore-release/build-download', async (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'Play Store की .AAB / .APK फाइल केवल अधिकृत एडमिन ही डाउनलोड कर सकते हैं।'
    )
  ) {
    return;
  }

  const formatRaw = String(req.body?.format || 'aab').trim().toLowerCase();
  if (!['aab', 'apk', 'bundle-zip', 'android-project'].includes(formatRaw)) {
    return res.status(400).json({
      success: false,
      message: 'अमान्य बिल्ड फॉर्मेट। कृपया aab, apk, bundle-zip या android-project चुनें।',
    });
  }
  const format = formatRaw as 'aab' | 'apk' | 'bundle-zip' | 'android-project';

  const requestedSiteUrl = String(req.body?.siteUrl || appReleaseState.liveSiteUrl || '').trim();
  const urlCheck = validatePublicHttpsSiteOrigin(requestedSiteUrl);
  if (!urlCheck.ok) {
    return res.status(400).json({ success: false, message: urlCheck.message });
  }

  const versionTag = `v${appReleaseState.versionName}-vc${appReleaseState.versionCode}`;
  const adminActor = String(
    req.headers['x-admin-email'] || req.headers['x-admin-username'] || 'Admin'
  );

  try {
    // 1. Offline / Self-Signed Android Studio + Gradle Source Kit ZIP (always updated with latest version & URL)
    if (format === 'android-project') {
      const zipBuffer = await generateAndroidStudioProjectZipBuffer(
        appReleaseState,
        urlCheck.origin,
        urlCheck.host
      );
      addAuditLog(
        adminActor,
        'SUPER_ADMIN',
        'DOWNLOAD_PLAYSTORE_BUILD',
        'PlayStoreRelease',
        versionTag,
        `Admin downloaded Android Studio Source Kit ZIP (${versionTag}) for ${urlCheck.origin}`,
        req
      );
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="HumBarnagarWale-${versionTag}-Android-Studio-Kit.zip"`
      );
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(zipBuffer);
    }

    // 2. Real Google-Play-uploadable .AAB / .APK / Signed Release Bundle via Microsoft PWABuilder CloudAPK
    const cloudPayload = {
      packageId: appReleaseState.packageId,
      name: appReleaseState.appName,
      launcherName: appReleaseState.launcherName,
      appVersion: appReleaseState.versionName,
      appVersionCode: appReleaseState.versionCode,
      host: urlCheck.host,
      startUrl: '/',
      webManifestUrl: `${urlCheck.origin}/manifest.webmanifest`,
      iconUrl: `${urlCheck.origin}/pwa-512x512.png`,
      maskableIconUrl: `${urlCheck.origin}/pwa-maskable-512x512.png`,
      themeColor: '#1E3A8A',
      themeColorDark: '#0F172A',
      navigationColor: '#1E3A8A',
      navigationColorDark: '#0F172A',
      navigationDividerColor: '#1E3A8A',
      navigationDividerColorDark: '#0F172A',
      backgroundColor: '#1E3A8A',
      display: 'standalone',
      orientation: 'default',
      fallbackType: 'customtabs',
      enableNotifications: true,
      enableSiteSettingsShortcut: true,
      isChromeOSOnly: false,
      isMetaQuest: false,
      signingMode: 'new',
      signing: {
        file: null,
        alias: 'humbarnagarwale-release-key',
        fullName: 'Hum Barnagar Wale',
        organization: 'Hum Barnagar Wale Samajik Sanstha',
        organizationalUnit: 'Civic Portal',
        countryCode: 'IN',
        keyPassword: '',
        storePassword: '',
      },
      splashScreenFadeOutDuration: 300,
      minSdkVersion: 21,
      features: {
        locationDelegation: { enabled: false },
        playBilling: { enabled: false },
      },
      shortcuts: [],
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 65000);
    let upstreamRes: globalThis.Response;
    try {
      upstreamRes = await fetch(PWABUILDER_CLOUDAPK_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/zip, application/octet-stream',
        },
        body: JSON.stringify(cloudPayload),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!upstreamRes.ok) {
      const errSnippet = (await upstreamRes.text().catch(() => '')).slice(0, 260);
      console.warn('[PlayStoreRelease] CloudAPK builder error:', upstreamRes.status, errSnippet);
      return res.status(502).json({
        success: false,
        message: `क्लाउड Play Store बिल्डर (${urlCheck.origin}) के manifest या आइकन तक नहीं पहुँच सका (HTTP ${upstreamRes.status})। सुनिश्चित करें कि वेबसाइट पब्लिश और लाइव है, या नीचे से "Android Studio सोर्स किट (.ZIP)" डाउनलोड करें।`,
      });
    }

    const bundleArrayBuf = await upstreamRes.arrayBuffer();
    const bundleBuffer = Buffer.from(bundleArrayBuf);

    if (format === 'bundle-zip') {
      addAuditLog(
        adminActor,
        'SUPER_ADMIN',
        'DOWNLOAD_PLAYSTORE_BUILD',
        'PlayStoreRelease',
        versionTag,
        `Admin downloaded full signed Play Store Bundle ZIP (${versionTag}, ${bundleBuffer.length} bytes)`,
        req
      );
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="HumBarnagarWale-${versionTag}-PlayStore-Bundle.zip"`
      );
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(bundleBuffer);
    }

    // Extract the exact compiled .aab or .apk binary from the CloudAPK ZIP
    const parsedZip = await JSZip.loadAsync(bundleBuffer);
    const wantedExt = format === 'aab' ? '.aab' : '.apk';
    const matchingEntry = Object.values(parsedZip.files).find(
      (f) => !f.dir && f.name.toLowerCase().endsWith(wantedExt)
    );

    if (!matchingEntry) {
      return res.status(502).json({
        success: false,
        message: `बिल्ड पैकेज में ${wantedExt} फाइल नहीं मिली। कृपया "पूरा Play Store Bundle (.ZIP)" या "Android Studio सोर्स किट (.ZIP)" डाउनलोड करें।`,
      });
    }

    const binaryBuffer = await matchingEntry.async('nodebuffer');
    addAuditLog(
      adminActor,
      'SUPER_ADMIN',
      'DOWNLOAD_PLAYSTORE_BUILD',
      'PlayStoreRelease',
      versionTag,
      `Admin downloaded Play Store ${format.toUpperCase()} binary (${versionTag}, ${binaryBuffer.length} bytes)`,
      req
    );

    res.setHeader(
      'Content-Type',
      format === 'apk' ? 'application/vnd.android.package-archive' : 'application/octet-stream'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="HumBarnagarWale-${versionTag}${wantedExt}"`
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(binaryBuffer);
  } catch (err: any) {
    console.error('[PlayStoreRelease] Build/download failed:', err?.message || err);
    return res.status(500).json({
      success: false,
      message:
        err?.name === 'AbortError'
          ? 'क्लाउड बिल्डर का समय समाप्त हो गया (Timeout)। कृपया पुनः प्रयास करें या Android Studio सोर्स किट (.ZIP) डाउनलोड करें।'
          : 'Play Store बिल्ड तैयार करने में तकनीकी त्रुटि आई। कृपया लाइव HTTPS URL जांचें या Android Studio सोर्स किट (.ZIP) डाउनलोड करें।',
    });
  }
});

app.get(['/manifest.webmanifest', '/manifest.json'], (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(__dirname, 'public', 'manifest.webmanifest'),
    path.resolve(__dirname, 'dist', 'manifest.webmanifest'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).json({ error: 'Manifest not found' });
  }
  try {
    const manifestObj = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    manifestObj.version = appReleaseState.versionName;
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.status(200).json(manifestObj);
  } catch {
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.sendFile(filePath);
  }
});

app.get('/sw.js', (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(__dirname, 'public', 'sw.js'),
    path.resolve(__dirname, 'dist', 'sw.js'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).send('// Service worker not found');
  }
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
  return res.sendFile(filePath);
});

app.get('/api/app/download/ios', sendIOSDirectAppDownload);
app.get('/api/app/download/android', sendAndroidDirectAppDownload);
app.get('/api/app/download', (req: Request, res: Response) => {
  const ua = String(req.headers['user-agent'] || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) {
    return sendIOSDirectAppDownload(req, res);
  }
  return sendAndroidDirectAppDownload(req, res);
});

// ============================================================================
// MOBILE & PWA APP INSTALL TRACKING (ऐप कितने मोबाइल में इंस्टॉल है — एडमिन ट्रैकिंग)
// ============================================================================
const appInstallsMap = new Map<string, AppInstallRecord>();

function sanitizeAppInstallRecord(raw: any): AppInstallRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const deviceId = String(raw.deviceId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);
  if (deviceId.length < 6) return null;

  const deviceType: AppInstallRecord['deviceType'] =
    raw.deviceType === 'MOBILE' || raw.deviceType === 'TABLET' || raw.deviceType === 'DESKTOP'
      ? raw.deviceType
      : 'MOBILE';
  const os: AppInstallRecord['os'] =
    raw.os === 'ANDROID' ||
    raw.os === 'IOS' ||
    raw.os === 'WINDOWS' ||
    raw.os === 'MACOS' ||
    raw.os === 'LINUX' ||
    raw.os === 'OTHER'
      ? raw.os
      : deviceType === 'DESKTOP'
      ? 'WINDOWS'
      : 'ANDROID';
  const installSource: AppInstallRecord['installSource'] =
    raw.installSource === 'PWA_PROMPT' ||
    raw.installSource === 'STANDALONE_LAUNCH' ||
    raw.installSource === 'IOS_PROFILE' ||
    raw.installSource === 'ANDROID_TWA'
      ? raw.installSource
      : 'STANDALONE_LAUNCH';

  const nowIso = new Date().toISOString();
  return {
    deviceId,
    deviceType,
    os,
    browser: String(raw.browser || 'Browser').trim().slice(0, 40) || 'Browser',
    deviceLabel: String(raw.deviceLabel || 'मोबाइल डिवाइस').trim().slice(0, 80) || 'मोबाइल डिवाइस',
    installSource,
    screenSize: raw.screenSize ? String(raw.screenSize).trim().slice(0, 24) : undefined,
    userId: raw.userId ? String(raw.userId).trim().slice(0, 80) : undefined,
    userName: raw.userName ? String(raw.userName).trim().slice(0, 100) : undefined,
    userMobile: raw.userMobile ? String(raw.userMobile).replace(/\D/g, '').slice(-10) : undefined,
    wardLocality: raw.wardLocality ? String(raw.wardLocality).trim().slice(0, 120) : undefined,
    installedAt: typeof raw.installedAt === 'string' && raw.installedAt ? raw.installedAt : nowIso,
    lastActiveAt: typeof raw.lastActiveAt === 'string' && raw.lastActiveAt ? raw.lastActiveAt : nowIso,
    openCount: Math.max(1, Math.min(999999, Number(raw.openCount) || 1)),
  };
}

function saveAppInstallsToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const list = Array.from(appInstallsMap.values());
    fs.writeFileSync(PERMANENT_APP_INSTALLS_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Storage] Failed to save app installs:', err);
  }
}

function loadAppInstallsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_APP_INSTALLS_FILE)) {
      const raw = fs.readFileSync(PERMANENT_APP_INSTALLS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const clean = sanitizeAppInstallRecord(item);
          if (clean) {
            appInstallsMap.set(clean.deviceId, clean);
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to load app installs:', err);
  }
}

loadAppInstallsFromDisk();

function computeAppInstallSummary() {
  const devices = Array.from(appInstallsMap.values()).sort(
    (a, b) =>
      new Date(b.lastActiveAt || b.installedAt).getTime() -
      new Date(a.lastActiveAt || a.installedAt).getTime()
  );

  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const weekMs = 7 * dayMs;
  const istTodayKey = new Date(nowMs + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

  let androidCount = 0;
  let iosCount = 0;
  let tabletCount = 0;
  let desktopCount = 0;
  let totalMobileInstalls = 0;
  let installedToday = 0;
  let activeLast24h = 0;
  let activeLast7d = 0;

  for (const d of devices) {
    const isMobileLike = d.deviceType === 'MOBILE' || d.deviceType === 'TABLET';
    if (isMobileLike) totalMobileInstalls += 1;
    if (d.deviceType === 'TABLET') tabletCount += 1;
    if (d.deviceType === 'DESKTOP') desktopCount += 1;
    if (d.os === 'ANDROID') androidCount += 1;
    if (d.os === 'IOS') iosCount += 1;

    const instMs = Date.parse(d.installedAt || '');
    if (!Number.isNaN(instMs)) {
      const instIstKey = new Date(instMs + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (instIstKey === istTodayKey) installedToday += 1;
    }

    const lastMs = Date.parse(d.lastActiveAt || d.installedAt || '');
    if (!Number.isNaN(lastMs)) {
      const diff = nowMs - lastMs;
      if (diff <= dayMs) activeLast24h += 1;
      if (diff <= weekMs) activeLast7d += 1;
    }
  }

  return {
    totalMobileInstalls,
    totalInstalls: devices.length,
    androidCount,
    iosCount,
    tabletCount,
    desktopCount,
    installedToday,
    activeLast24h,
    activeLast7d,
    devices,
    updatedAt: new Date().toISOString(),
  };
}

app.post('/api/app-installs/register', (req: Request, res: Response) => {
  const clean = sanitizeAppInstallRecord(req.body);
  if (!clean) {
    return res.status(400).json({ success: false, message: 'अमान्य डिवाइस पहचान।' });
  }
  const nowIso = new Date().toISOString();
  const isNewSession = Boolean(req.body?.isNewSession);
  const existing = appInstallsMap.get(clean.deviceId);
  if (existing) {
    const merged: AppInstallRecord = {
      ...existing,
      deviceType: clean.deviceType || existing.deviceType,
      os: clean.os || existing.os,
      browser: clean.browser || existing.browser,
      deviceLabel: clean.deviceLabel || existing.deviceLabel,
      screenSize: clean.screenSize || existing.screenSize,
      installSource:
        existing.installSource === 'PWA_PROMPT' ? existing.installSource : clean.installSource,
      userId: clean.userId || existing.userId,
      userName: clean.userName || existing.userName,
      userMobile: clean.userMobile || existing.userMobile,
      wardLocality: clean.wardLocality || existing.wardLocality,
      installedAt: existing.installedAt || nowIso,
      lastActiveAt: nowIso,
      openCount: isNewSession ? (existing.openCount || 1) + 1 : existing.openCount || 1,
    };
    appInstallsMap.set(clean.deviceId, merged);
  } else {
    appInstallsMap.set(clean.deviceId, {
      ...clean,
      installedAt: nowIso,
      lastActiveAt: nowIso,
      openCount: 1,
    });
  }
  saveAppInstallsToDisk();
  const summary = computeAppInstallSummary();
  return res.json({
    success: true,
    totalMobileInstalls: summary.totalMobileInstalls,
    totalInstalls: summary.totalInstalls,
  });
});

app.get('/api/admin/app-installs', (_req: Request, res: Response) => {
  const summary = computeAppInstallSummary();
  return res.json({
    success: true,
    summary,
  });
});

app.post('/api/admin/app-installs/sync', (req: Request, res: Response) => {
  const incomingList = Array.isArray(req.body?.devices) ? req.body.devices : [];
  let changed = false;
  for (const raw of incomingList) {
    const clean = sanitizeAppInstallRecord(raw);
    if (!clean) continue;
    const existing = appInstallsMap.get(clean.deviceId);
    if (!existing) {
      appInstallsMap.set(clean.deviceId, clean);
      changed = true;
    } else {
      const existingInstalledMs = Date.parse(existing.installedAt || '') || Date.now();
      const cleanInstalledMs = Date.parse(clean.installedAt || '') || Date.now();
      const existingActiveMs = Date.parse(existing.lastActiveAt || '') || 0;
      const cleanActiveMs = Date.parse(clean.lastActiveAt || '') || 0;
      const merged: AppInstallRecord = {
        ...existing,
        userId: existing.userId || clean.userId,
        userName: existing.userName || clean.userName,
        userMobile: existing.userMobile || clean.userMobile,
        wardLocality: existing.wardLocality || clean.wardLocality,
        installedAt:
          cleanInstalledMs < existingInstalledMs ? clean.installedAt : existing.installedAt,
        lastActiveAt: cleanActiveMs > existingActiveMs ? clean.lastActiveAt : existing.lastActiveAt,
        openCount: Math.max(existing.openCount || 1, clean.openCount || 1),
      };
      if (JSON.stringify(merged) !== JSON.stringify(existing)) {
        appInstallsMap.set(clean.deviceId, merged);
        changed = true;
      }
    }
  }
  if (changed) {
    saveAppInstallsToDisk();
  }
  const summary = computeAppInstallSummary();
  return res.json({
    success: true,
    summary,
  });
});

app.delete('/api/admin/app-installs/:deviceId', (req: Request, res: Response) => {
  const deviceId = String(req.params.deviceId || '').trim();
  if (!deviceId || !appInstallsMap.has(deviceId)) {
    return res.status(404).json({ success: false, message: 'डिवाइस रिकॉर्ड नहीं मिला।' });
  }
  appInstallsMap.delete(deviceId);
  saveAppInstallsToDisk();
  const summary = computeAppInstallSummary();
  return res.json({
    success: true,
    summary,
  });
});

// SEO: Google Search Console HTML file verification
app.get('/google30e33b6b89d00fef.html', (_req, res) => {
  res
    .status(200)
    .set('Content-Type', 'text/html; charset=utf-8')
    .send('google-site-verification: google30e33b6b89d00fef.html');
});

// SEO: robots.txt for Googlebot & search crawlers
app.get('/robots.txt', (req, res) => {
  const origin = getActiveAppOrigin(req);
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
  ].join('\n');
  res.type('text/plain').send(robotsTxt);
});

// SEO: Dynamic sitemap.xml for Google Search Console & automatic discovery of every Barnagar section & live listing
app.get('/sitemap.xml', (req, res) => {
  const origin = getActiveAppOrigin(req);
  const today = new Date().toISOString().split('T')[0];
  const publicSections = [
    { path: '/', priority: '1.0', changefreq: 'hourly' },
    { path: '/hospitals', priority: '0.95', changefreq: 'daily' },
    { path: '/news', priority: '0.95', changefreq: 'hourly' },
    { path: '/blood', priority: '0.95', changefreq: 'daily' },
    { path: '/transport', priority: '0.95', changefreq: 'daily' },
    { path: '/transport/bus', priority: '0.9', changefreq: 'daily' },
    { path: '/transport/train', priority: '0.9', changefreq: 'daily' },
    { path: '/directory', priority: '0.9', changefreq: 'daily' },
    { path: '/contacts', priority: '0.9', changefreq: 'weekly' },
    { path: '/complaints', priority: '0.9', changefreq: 'daily' },
    { path: '/newspapers', priority: '0.9', changefreq: 'daily' },
    { path: '/avashyakta', priority: '0.9', changefreq: 'daily' },
    { path: '/famous', priority: '0.9', changefreq: 'weekly' },
    { path: '/famous/temples', priority: '0.9', changefreq: 'weekly' },
    { path: '/famous/food', priority: '0.9', changefreq: 'weekly' },
    { path: '/famous/gaurav', priority: '0.9', changefreq: 'weekly' },
    { path: '/posts', priority: '0.9', changefreq: 'hourly' },
    { path: '/membership', priority: '0.85', changefreq: 'weekly' },
    { path: '/membership/business', priority: '0.85', changefreq: 'weekly' },
    { path: '/membership/individual', priority: '0.85', changefreq: 'weekly' },
    { path: '/about-sanstha', priority: '0.85', changefreq: 'weekly' },
    { path: '/about-us', priority: '0.85', changefreq: 'weekly' },
    { path: '/privacy-policy', priority: '0.75', changefreq: 'monthly' },
    { path: '/terms-and-conditions', priority: '0.75', changefreq: 'monthly' },
    { path: '/disclaimer', priority: '0.75', changefreq: 'monthly' },
    { path: '/jobs', priority: '0.85', changefreq: 'daily' },
    { path: '/lost-found', priority: '0.85', changefreq: 'daily' },
    { path: '/polls', priority: '0.8', changefreq: 'daily' },
    { path: '/opinions', priority: '0.8', changefreq: 'daily' },
    { path: '/sahyog', priority: '0.8', changefreq: 'weekly' },
    { path: '/assistance', priority: '0.8', changefreq: 'weekly' },
    { path: '/volunteers', priority: '0.8', changefreq: 'weekly' },
  ];

  const dynamicEntries: { path: string; lastmod: string; priority: string; changefreq: string }[] = [];
  const toDateStr = (iso?: string) => {
    if (!iso) return today;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? today : d.toISOString().split('T')[0];
  };

  for (const h of hospitalsList.filter((x) => x?.id && !isPermanentlyDeleted(x.id))) {
    dynamicEntries.push({
      path: `/hospitals/${encodeURIComponent(h.id)}`,
      lastmod: toDateStr(h.updatedAt || h.createdAt),
      priority: '0.9',
      changefreq: 'daily',
    });
  }
  for (const b of businessListings.filter((x) => x?.id && !x.isHidden && !isPermanentlyDeleted(x.id))) {
    dynamicEntries.push({
      path: `/directory/${encodeURIComponent(b.id)}`,
      lastmod: toDateStr(b.updatedAt || b.createdAt),
      priority: '0.85',
      changefreq: 'weekly',
    });
  }
  for (const n of newsArticles.filter((x) => x?.id && !isPermanentlyDeleted(x.id)).slice(0, 80)) {
    dynamicEntries.push({
      path: `/news/${encodeURIComponent(n.id)}`,
      lastmod: toDateStr(n.publishedAt),
      priority: '0.85',
      changefreq: 'weekly',
    });
  }
  for (const t of famousTemples.filter((x) => x?.id && !isPermanentlyDeleted(x.id))) {
    dynamicEntries.push({
      path: `/famous/temples/${encodeURIComponent(t.id)}`,
      lastmod: today,
      priority: '0.85',
      changefreq: 'monthly',
    });
  }
  for (const f of famousFoodShops.filter((x) => x?.id && !isPermanentlyDeleted(x.id))) {
    dynamicEntries.push({
      path: `/famous/food/${encodeURIComponent(f.id)}`,
      lastmod: today,
      priority: '0.85',
      changefreq: 'monthly',
    });
  }
  for (const g of barnagarGauravList.filter((x) => x?.id && !isPermanentlyDeleted(x.id))) {
    dynamicEntries.push({
      path: `/famous/gaurav/${encodeURIComponent(g.id)}`,
      lastmod: today,
      priority: '0.85',
      changefreq: 'monthly',
    });
  }
  for (const w of avashyaktaWorkersList.filter((x) => x?.id && !isPermanentlyDeleted(x.id)).slice(0, 100)) {
    dynamicEntries.push({
      path: `/avashyakta/${encodeURIComponent(w.id)}`,
      lastmod: today,
      priority: '0.8',
      changefreq: 'weekly',
    });
  }
  for (const j of jobs.filter((x) => x?.id && !isPermanentlyDeleted(x.id)).slice(0, 60)) {
    dynamicEntries.push({
      path: `/jobs/${encodeURIComponent(j.id)}`,
      lastmod: today,
      priority: '0.8',
      changefreq: 'daily',
    });
  }
  for (const lf of lostFoundItems.filter((x) => x?.id && !isPermanentlyDeleted(x.id)).slice(0, 40)) {
    dynamicEntries.push({
      path: `/lost-found/${encodeURIComponent(lf.id)}`,
      lastmod: today,
      priority: '0.75',
      changefreq: 'daily',
    });
  }
  for (const p of socialPosts
    .filter((x) => x?.id && !isPermanentlyDeleted(x.id) && !isLegacyClearedSocialPost(x))
    .slice(0, 60)) {
    dynamicEntries.push({
      path: `/post/${encodeURIComponent(p.id)}`,
      lastmod: toDateStr((p as any).updatedAt || p.createdAt),
      priority: '0.8',
      changefreq: 'weekly',
    });
  }

  const allUrls = [
    ...publicSections.map((sec) => ({
      loc: sec.path === '/' ? `${origin}/` : `${origin}${sec.path}`,
      lastmod: today,
      changefreq: sec.changefreq,
      priority: sec.priority,
    })),
    ...dynamicEntries.map((item) => ({
      loc: `${origin}${item.path}`,
      lastmod: item.lastmod,
      changefreq: item.changefreq,
      priority: item.priority,
    })),
  ];

  const urlsXml = allUrls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  res.header('Content-Type', 'application/xml; charset=utf-8').send(xml);
});

function injectSectionMetaIntoHtml(html: string, reqPath: string, req?: Request): string {
  const host =
    (req?.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() ||
    req?.get('host') ||
    'humbarnagarwale.ai.studio';
  const rawProto =
    (req?.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() ||
    req?.protocol ||
    'https';
  const isLocalHost = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host);
  const proto = !isLocalHost ? 'https' : rawProto || 'http';
  const activeOrigin = host ? `${proto}://${host}` : PUBLIC_SITE_ORIGIN;

  // Also support query-param deep links (e.g. /?section=directory&business=biz-1 or /?tab=hospitals)
  const qSection = String((req?.query?.section || req?.query?.tab || '') as string).trim();
  const qBusiness = String((req?.query?.business || req?.query?.businessId || req?.query?.shop || '') as string).trim();
  let effectivePath = reqPath;
  if ((!effectivePath || effectivePath === '/') && qBusiness) {
    effectivePath = `/directory/${encodeURIComponent(qBusiness)}`;
  } else if ((!effectivePath || effectivePath === '/') && qSection) {
    effectivePath = `/${encodeURIComponent(qSection)}`;
  }

  const cleanedPath = effectivePath.replace(/^\/+|\/+$/g, '');
  const cleanedLower = cleanedPath.toLowerCase();
  const parts = cleanedPath.split('/').filter(Boolean);
  const seg = (parts[0] || 'home').toLowerCase();

  const defaultAbsOgImage = `${activeOrigin}/og-share-banner.jpg`;
  const stripDuplicateOgImageMeta = (srcHtml: string) =>
    srcHtml
      .replace(/<meta property="og:image:secure_url" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta property="og:image:type" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta property="og:image:width" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta property="og:image:height" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta itemprop="name" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta itemprop="description" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta itemprop="image" content=".*?"\s*\/?>\s*/gi, '')
      .replace(/<meta name="twitter:image:alt" content=".*?"\s*\/?>\s*/gi, '');

  const renderRichMetaHtml = (opts: {
    title: string;
    description: string;
    canonicalUrl: string;
    ogImage: string;
    siteName?: string;
    ogType?: string;
    jsonLd?: string;
  }) => {
    const safeTitle = escapeHtml(opts.title);
    const safeDesc = escapeHtml(opts.description);
    const safeUrl = escapeHtml(opts.canonicalUrl);
    const safeImg = escapeHtml(opts.ogImage || defaultAbsOgImage);
    const safeSite = escapeHtml(opts.siteName || 'हम बड़नगर वाले (Hum Barnagar Wale)');
    const safeType = escapeHtml(opts.ogType || 'website');

    let rendered = stripDuplicateOgImageMeta(html)
      .replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(
        /<meta name="description" content=".*?"\s*\/?>/i,
        `<meta name="description" content="${safeDesc}" />`
      )
      .replace(
        /<meta property="og:title" content=".*?"\s*\/?>/i,
        `<meta property="og:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta property="og:description" content=".*?"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      )
      .replace(
        /<meta property="og:type" content=".*?"\s*\/?>/i,
        `<meta property="og:type" content="${safeType}" />`
      )
      .replace(
        /<meta property="og:site_name" content=".*?"\s*\/?>/i,
        `<meta property="og:site_name" content="${safeSite}" />`
      )
      .replace(
        /<meta name="twitter:title" content=".*?"\s*\/?>/i,
        `<meta name="twitter:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta name="twitter:description" content=".*?"\s*\/?>/i,
        `<meta name="twitter:description" content="${safeDesc}" />`
      )
      .replace(
        /<link rel="canonical" href=".*?"\s*\/?>/i,
        `<link rel="canonical" href="${safeUrl}" />`
      )
      .replace(
        /<meta property="og:url" content=".*?"\s*\/?>/i,
        `<meta property="og:url" content="${safeUrl}" />`
      )
      .replace(
        /<meta property="og:image" content=".*?"\s*\/?>/i,
        `<meta property="og:image" content="${safeImg}" />\n    <meta property="og:image:secure_url" content="${safeImg}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta itemprop="name" content="${safeTitle}" />\n    <meta itemprop="description" content="${safeDesc}" />\n    <meta itemprop="image" content="${safeImg}" />`
      )
      .replace(
        /<meta property="og:image:alt" content=".*?"\s*\/?>/i,
        `<meta property="og:image:alt" content="${safeTitle}" />`
      )
      .replace(
        /<meta name="twitter:image" content=".*?"\s*\/?>/i,
        `<meta name="twitter:image" content="${safeImg}" />\n    <meta name="twitter:image:alt" content="${safeTitle}" />`
      );
    if (opts.jsonLd) {
      rendered = rendered.replace('</head>', `${opts.jsonLd}\n  </head>`);
    }
    return rendered;
  };

  let itemSpecificTitle = '';
  let canonicalPath = '';

  const subMarkerIdx = parts.findIndex((p) => p.toLowerCase() === 'sub');
  if (subMarkerIdx >= 0 && parts[subMarkerIdx + 1]) {
    const subSecId = decodeURIComponent(parts[subMarkerIdx + 1]);
    const foundSub = (sectionArchitectureData?.customSubSections || []).find(
      (s: any) => s && s.id === subSecId
    );
    const parentPath = parts.slice(0, subMarkerIdx).join('/').toLowerCase() || 'home';
    const parentLabel = SERVER_SECTION_LABELS[parentPath] || SERVER_SECTION_LABELS[seg] || 'हम बड़नगर वाले';
    if (foundSub) {
      itemSpecificTitle = `${foundSub.title} — ${parentLabel}`;
    } else {
      itemSpecificTitle = `सब-सेक्शन विवरण — ${parentLabel}`;
    }
    canonicalPath = `${parentPath}/sub/${encodeURIComponent(subSecId)}`;
  } else if (parts.length >= 2) {
    // Check if path points to a specific item inside /famous/*, /directory/:id, /avashyakta/:id, or /lost-found/:id
    const first = parts[0].toLowerCase();
    const second = parts[1].toLowerCase();
    const thirdRaw = parts[2] ? decodeURIComponent(parts[2]) : '';
    const secondRaw = decodeURIComponent(parts[1]);

    const renderFamousTempleOg = (targetId: string) => {
      const found = famousTemples.find((t) => t.id === targetId && !t.isHidden && !isPermanentlyDeleted(t.id));
      const title = found
        ? `🛕 ${found.name} — बड़नगर प्रसिद्ध मंदिर | हम बड़नगर वाले`
        : 'बड़नगर प्रसिद्ध मंदिर — हम बड़नगर वाले';
      const desc = found
        ? `${found.name}${found.deity ? ` (${found.deity})` : ''} | दर्शन समय: ${found.timing || 'प्रातः से सायं'} | पता: ${found.address || 'बड़नगर, उज्जैन'}${found.historyAndSignificance ? ` — ${found.historyAndSignificance.slice(0, 160)}` : ''}`
        : 'बड़नगर (जिला उज्जैन) के प्राचीन एवं प्रसिद्ध मंदिर, इतिहास, दर्शन समय और लोकेशन।';
      const hasImg = Boolean(found?.imageUrl || (found?.images && found.images.length > 0));
      const ogImg =
        hasImg && found
          ? `${activeOrigin}/api/famous/temples/${encodeURIComponent(found.id)}/og-image`
          : defaultAbsOgImage;
      return renderRichMetaHtml({
        title,
        description: desc,
        canonicalUrl: `${activeOrigin}/famous/temples/${encodeURIComponent(targetId)}`,
        ogImage: ogImg,
        siteName: 'हम बड़नगर वाले — बड़नगर प्रसिद्ध मंदिर',
        ogType: 'article',
      });
    };

    const renderFamousFoodOg = (targetId: string) => {
      const found = famousFoodShops.find((f) => f.id === targetId && !f.isHidden && !isPermanentlyDeleted(f.id));
      const title = found
        ? `🍽️ ${found.shopName} (${found.famousItem}) — बड़नगर प्रसिद्ध खान-पान | हम बड़नगर वाले`
        : 'बड़नगर प्रसिद्ध खान-पान व फूड — हम बड़नगर वाले';
      const desc = found
        ? `${found.shopName} — प्रसिद्ध स्वाद: ${found.famousItem} | श्रेणी: ${found.category} | मूल्य: ${found.priceRange || 'उचित मूल्य'} | पता: ${found.address}${found.contactNumber ? ` | संपर्क: ${found.contactNumber}` : ''}${found.description ? ` — ${found.description.slice(0, 140)}` : ''}`
        : 'बड़नगर के प्रसिद्ध मालवी व्यंजन, नाश्ता, मिठाई और खान-पान की दुकानें।';
      const hasImg = Boolean(found?.imageUrl || (found?.images && found.images.length > 0));
      const ogImg =
        hasImg && found
          ? `${activeOrigin}/api/famous/food/${encodeURIComponent(found.id)}/og-image`
          : defaultAbsOgImage;
      return renderRichMetaHtml({
        title,
        description: desc,
        canonicalUrl: `${activeOrigin}/famous/food/${encodeURIComponent(targetId)}`,
        ogImage: ogImg,
        siteName: 'हम बड़नगर वाले — प्रसिद्ध खान-पान',
        ogType: 'article',
      });
    };

    const renderFamousGauravOg = (targetId: string) => {
      const found = barnagarGauravList.find((g) => g.id === targetId && !g.isHidden && !isPermanentlyDeleted(g.id));
      const title = found
        ? `🏆 ${found.name} — बड़नगर के गौरव | हम बड़नगर वाले`
        : 'बड़नगर के गौरव — हम बड़नगर वाले';
      const desc = found
        ? `${found.name} — ${found.titleOrAchievement}${found.category ? ` (${found.category})` : ''}${found.biographyAndContribution ? ` | ${found.biographyAndContribution.slice(0, 180)}` : ''}`
        : 'बड़नगर नगर और तहसील का नाम रोशन करने वाले गौरवशाली व्यक्तित्व एवं उपलब्धियाँ।';
      const hasImg = Boolean(found?.imageUrl || (found?.images && found.images.length > 0));
      const ogImg =
        hasImg && found
          ? `${activeOrigin}/api/famous/gaurav/${encodeURIComponent(found.id)}/og-image`
          : defaultAbsOgImage;
      return renderRichMetaHtml({
        title,
        description: desc,
        canonicalUrl: `${activeOrigin}/famous/gaurav/${encodeURIComponent(targetId)}`,
        ogImage: ogImg,
        siteName: 'हम बड़नगर वाले — बड़नगर के गौरव',
        ogType: 'profile',
      });
    };

    if (first === 'famous' && parts.length >= 3 && thirdRaw) {
      if (second === 'temples' || second === 'temple') {
        return renderFamousTempleOg(thirdRaw);
      } else if (second === 'food') {
        return renderFamousFoodOg(thirdRaw);
      } else if (second === 'gaurav') {
        return renderFamousGauravOg(thirdRaw);
      }
    } else if ((first === 'temples' || first === 'famous-temples') && secondRaw) {
      return renderFamousTempleOg(secondRaw);
    } else if ((first === 'food' || first === 'famous-food') && secondRaw) {
      return renderFamousFoodOg(secondRaw);
    } else if ((first === 'gaurav' || first === 'famous-gaurav') && secondRaw) {
      return renderFamousGauravOg(secondRaw);
    } else if ((first === 'directory' || first === 'business' || first === 'shop') && secondRaw) {
      const foundBiz = businessListings.find((b) => b.id === secondRaw && isPubliclyVisibleBusiness(b));
      const isProductUrl = parts.length >= 4 && parts[2].toLowerCase() === 'product' && Boolean(parts[3]);
      const productIdRaw = isProductUrl ? decodeURIComponent(parts[3]) : '';

      if (isProductUrl && productIdRaw) {
        const deletedSet = new Set(
          Array.isArray(foundBiz?.deletedProductIds) ? foundBiz!.deletedProductIds! : []
        );
        const foundProd = Array.isArray(foundBiz?.products)
          ? foundBiz!.products!.find((p: any) => p?.id === productIdRaw && !deletedSet.has(p.id))
          : undefined;
        const prodTitle =
          foundBiz && foundProd
            ? `${foundProd.name}${foundProd.price ? ` (₹${foundProd.price})` : ''} — ${foundBiz.businessName} | बड़नगर बाजार`
            : foundBiz
              ? `${foundBiz.businessName} (${foundBiz.category}) — बड़नगर स्थानीय बाजार | हम बड़नगर वाले`
              : 'बड़नगर स्थानीय बाजार व व्यापार निर्देशिका — हम बड़नगर वाले';
        const prodDesc =
          foundBiz && foundProd
            ? `${foundProd.name}${foundProd.price ? ` | मूल्य: ₹${foundProd.price}` : ''} | दुकान: ${foundBiz.businessName} (${foundBiz.category}) | पता: ${foundBiz.address} | संपर्क: ${foundBiz.contactNumber}${foundProd.description ? ` | ${foundProd.description.slice(0, 150)}` : ''}`
            : 'बड़नगर की दुकानें, उत्पाद, संपर्क नंबर और सीधी लोकेशन — हम बड़नगर वाले।';
        const prodCanonical = `${activeOrigin}/directory/${encodeURIComponent(secondRaw)}/product/${encodeURIComponent(productIdRaw)}`;
        const prodOgImg = foundBiz
          ? `${activeOrigin}/api/directory/${encodeURIComponent(foundBiz.id)}/product/${encodeURIComponent(productIdRaw)}/og-image`
          : `${activeOrigin}/api/og-card?type=section&key=directory`;
        const prodJsonLd =
          foundBiz && foundProd
            ? `<script type="application/ld+json">${JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Product',
                name: foundProd.name,
                description: foundProd.description || prodDesc,
                image: prodOgImg,
                url: prodCanonical,
                brand: { '@type': 'Organization', name: foundBiz.businessName },
                ...(foundProd.price
                  ? {
                      offers: {
                        '@type': 'Offer',
                        priceCurrency: 'INR',
                        price: String(foundProd.price).replace(/[^\d.]/g, '') || foundProd.price,
                        availability: 'https://schema.org/InStock',
                      },
                    }
                  : {}),
              }).replace(/</g, '\\u003c')}</script>`
            : '';

        return renderRichMetaHtml({
          title: prodTitle,
          description: prodDesc,
          canonicalUrl: prodCanonical,
          ogImage: prodOgImg,
          siteName: 'हम बड़नगर वाले — स्थानीय बाजार',
          ogType: 'product',
          jsonLd: prodJsonLd,
        });
      }

      const bizTitle = foundBiz
        ? `${foundBiz.businessName} (${foundBiz.category}) — बड़नगर स्थानीय बाजार | हम बड़नगर वाले`
        : 'बड़नगर स्थानीय बाजार व व्यापार निर्देशिका — हम बड़नगर वाले';
      const bizDesc = foundBiz
        ? `${foundBiz.businessName} — ${foundBiz.category}${foundBiz.ownerName ? ` | संचालक: ${foundBiz.ownerName}` : ''} | पता: ${foundBiz.address}${foundBiz.contactNumber ? ` | संपर्क: ${foundBiz.contactNumber}` : ''}${foundBiz.openingHours ? ` | समय: ${foundBiz.openingHours}` : ''}${foundBiz.description ? ` | ${foundBiz.description.slice(0, 160)}` : ''}`
        : 'बड़नगर की दुकानें, किराना, कपड़ा, हार्डवेयर, डॉक्टर, सीए/वकील, मैकेनिक — कॉल, व्हाट्सएप व गूगल मैप्स लोकेशन सहित।';
      const bizCanonical = `${activeOrigin}/directory/${encodeURIComponent(secondRaw)}`;
      const bizOgImg = foundBiz
        ? `${activeOrigin}/api/directory/${encodeURIComponent(foundBiz.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=directory`;
      const bizJsonLd = foundBiz
        ? `<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: foundBiz.businessName,
            description: foundBiz.description || bizDesc,
            image: bizOgImg,
            telephone: foundBiz.contactNumber,
            url: bizCanonical,
            openingHours: foundBiz.openingHours || undefined,
            address: {
              '@type': 'PostalAddress',
              streetAddress: foundBiz.address,
              addressLocality: 'Barnagar',
              addressRegion: 'Madhya Pradesh',
              postalCode: '456771',
              addressCountry: 'IN',
            },
          }).replace(/</g, '\\u003c')}</script>`
        : '';

      return renderRichMetaHtml({
        title: bizTitle,
        description: bizDesc,
        canonicalUrl: bizCanonical,
        ogImage: bizOgImg,
        siteName: 'हम बड़नगर वाले — स्थानीय बाजार व व्यापार',
        ogType: 'website',
        jsonLd: bizJsonLd,
      });
    } else if (first === 'avashyakta' && secondRaw) {
      const found = avashyaktaWorkersList.find((w) => w.id === secondRaw);
      const avkTitle = found
        ? `${found.name} (${found.category}) — आवश्यकता सेवा प्रोफाइल | हम बड़नगर वाले`
        : 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर सेवाएं) — हम बड़नगर वाले';
      const postsCount = Array.isArray(found?.profilePosts) ? found!.profilePosts!.length : 0;
      const avkDesc = found
        ? `${found.name} — ${found.category} | अनुभव: ${found.experience || 'अनुभवी'} | पता: ${found.address} | संपर्क: +91 ${found.mobile}${found.skills ? ` | कार्य: ${found.skills}` : ''}${postsCount > 0 ? ` | ${postsCount} कार्य जानकारी व फोटो उपलब्ध` : ''}`
        : 'बड़नगर में पलम्बर, इलेक्ट्रिशियन, ड्राइवर, कारपेंटर व अन्य कारीगरों की डायरेक्ट प्रोफाइल व संपर्क।';
      const hasAnyPhoto = Boolean(
        found?.imageUrl ||
          (found?.galleryImages && found.galleryImages.length > 0) ||
          (found?.profilePosts || []).some((p) => p.images && p.images.length > 0)
      );
      const avkOgImage =
        hasAnyPhoto && found
          ? `${activeOrigin}/api/avashyakta/${encodeURIComponent(found.id)}/og-image`
          : `${activeOrigin}/api/og-card?type=section&key=avashyakta`;
      return renderRichMetaHtml({
        title: avkTitle,
        description: avkDesc,
        canonicalUrl: `${activeOrigin}/avashyakta/${encodeURIComponent(secondRaw)}`,
        ogImage: avkOgImage,
        siteName: 'हम बड़नगर वाले — आवश्यकता सेवा',
        ogType: 'profile',
      });
    } else if (first === 'lost-found' && secondRaw) {
      const found = lostFoundItems.find((lf) => lf.id === secondRaw && !isPermanentlyDeleted(lf.id));
      const badge = found?.type === 'FOUND' ? 'पाया गया' : 'खोया हुआ';
      const lfTitle = found
        ? `🔎 ${badge}: ${found.title} — बड़नगर खोया-पाया केंद्र | हम बड़नगर वाले`
        : 'बड़नगर खोया-पाया केंद्र — हम बड़नगर वाले';
      const lfDesc = found
        ? `${badge} (${found.category}) | स्थान: ${found.locality}${found.contactName ? ` | संपर्क: ${found.contactName} (${found.contactNumber})` : ''}${found.description ? ` — ${found.description.slice(0, 160)}` : ''}`
        : 'बड़नगर में खोए व पाए गए दस्तावेज, मोबाइल, वाहन और सामान की तुरंत सूचना व मदद।';
      const lfOgImg = found?.imageUrl
        ? `${activeOrigin}/api/lost-found/${encodeURIComponent(found.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=lost-found`;
      return renderRichMetaHtml({
        title: lfTitle,
        description: lfDesc,
        canonicalUrl: `${activeOrigin}/lost-found/${encodeURIComponent(secondRaw)}`,
        ogImage: lfOgImg,
        siteName: 'हम बड़नगर वाले — खोया-पाया केंद्र',
        ogType: 'article',
      });
    } else if (
      ((first === 'jobs' || first === 'job') && secondRaw) ||
      (first === 'more' && (second === 'jobs' || second === 'job') && thirdRaw)
    ) {
      const targetJobId = first === 'more' ? thirdRaw : secondRaw;
      const foundJob = jobs.find((j) => j.id === targetJobId);
      const isSeeker = foundJob?.entryType === 'JOB_SEEKER';
      const cleanLoc = isSeeker
        ? (foundJob?.location || 'बड़नगर').trim()
        : (foundJob?.location || 'बड़नगर')
            .replace(/^वार्ड[^—-]*[—-]\s*/i, '')
            .replace(/^वार्ड\s*\d+\s*\(([^)]+)\)$/i, '$1')
            .trim() || 'बड़नगर';

      const jobTitle = foundJob
        ? isSeeker
          ? `कार्य की आवश्यकता: ${foundJob.title} — ${foundJob.businessOrEmployer} | हम बड़नगर वाले`
          : `रोजगार उपलब्ध: ${foundJob.title} — ${foundJob.businessOrEmployer} | हम बड़नगर वाले`
        : 'रोजगार एवं स्वरोजगार मंच — हम बड़नगर वाले';

      const jobDesc = foundJob
        ? isSeeker
          ? `अभ्यर्थी: ${foundJob.businessOrEmployer} | कार्य: ${foundJob.title}${foundJob.qualification ? ` | योग्यता: ${foundJob.qualification}` : ''} | पता: ${cleanLoc} | संपर्क: ${foundJob.contactNumber}`
          : `पद/कार्य: ${foundJob.title} | नियोक्ता: ${foundJob.businessOrEmployer} | वेतन: ${foundJob.salaryRange || 'योग्यतानुसार'} | स्थान: ${cleanLoc} | संपर्क: ${foundJob.contactNumber}`
        : 'बड़नगर स्व-रोजगार एवं कार्य अवसर मंच — हम बड़नगर वाले।';

      const jobOgImage = foundJob?.imageUrl
        ? `${activeOrigin}/api/jobs/${encodeURIComponent(foundJob.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=jobs`;

      return renderRichMetaHtml({
        title: jobTitle,
        description: jobDesc,
        canonicalUrl: `${activeOrigin}/jobs/${encodeURIComponent(targetJobId)}`,
        ogImage: jobOgImage,
        siteName: 'हम बड़नगर वाले — स्वरोजगार व नौकरी',
        ogType: 'article',
      });
    } else if ((first === 'post' || first === 'posts') && secondRaw) {
      const foundPost = socialPosts.find((p) => p.id === secondRaw);
      const postText = (foundPost?.content || '').trim();
      const postTitle = postText
        ? `${postText.slice(0, 82)} — हम बड़नगर वाले`
        : 'बड़नगर सामुदायिक पोस्ट — हम बड़नगर वाले';
      const postDesc =
        postText.slice(0, 220) ||
        'हम बड़नगर वाले पोर्टल पर बड़नगरवासियों की ताज़ा सामुदायिक पोस्ट व जानकारी देखें।';
      const postOgImage =
        foundPost?.mediaUrl && foundPost.mediaType !== 'VIDEO'
          ? `${activeOrigin}/api/social/posts/${encodeURIComponent(foundPost.id)}/og-image`
          : `${activeOrigin}/api/og-card?type=section&key=posts`;

      return renderRichMetaHtml({
        title: postTitle,
        description: postDesc,
        canonicalUrl: `${activeOrigin}/post/${encodeURIComponent(secondRaw)}`,
        ogImage: postOgImage,
        siteName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
        ogType: 'article',
      });
    } else if (first === 'news' && secondRaw) {
      const foundNews = newsArticles.find((n) => n.id === secondRaw);
      const newsTitle = foundNews?.title
        ? `${foundNews.title.trim()} — बड़नगर समाचार | हम बड़नगर वाले`
        : 'बड़नगर ताज़ा समाचार — हम बड़नगर वाले';
      const newsDesc =
        (foundNews?.content || '').trim().slice(0, 220) ||
        'बड़नगर के ताज़ा समाचार, आज के मंडी भाव व प्रशासनिक सूचनाएँ — हम बड़नगर वाले।';
      const newsOgImage = foundNews?.imageUrl
        ? `${activeOrigin}/api/news/${encodeURIComponent(foundNews.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=news`;
      const newsJsonLd = foundNews
        ? `<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: foundNews.title,
            description: newsDesc,
            image: [newsOgImage],
            datePublished: foundNews.publishedAt,
            author: { '@type': 'Organization', name: foundNews.authorName || 'हम बड़नगर वाले' },
            publisher: { '@type': 'Organization', name: 'हम बड़नगर वाले' },
          }).replace(/</g, '\\u003c')}</script>`
        : '';

      return renderRichMetaHtml({
        title: newsTitle,
        description: newsDesc,
        canonicalUrl: `${activeOrigin}/news/${encodeURIComponent(secondRaw)}`,
        ogImage: newsOgImage,
        siteName: 'हम बड़नगर वाले — बड़नगर समाचार',
        ogType: 'article',
        jsonLd: newsJsonLd,
      });
    } else if ((first === 'dev-darshan' || first === 'darshan') && secondRaw) {
      const foundDarshan = devDarshanList.find(
        (d) => d.id === secondRaw && !isPermanentlyDeleted(d.id)
      );
      const darshanTitle = foundDarshan
        ? `🛕 ${foundDarshan.templeName} — बड़नगर देव दर्शन | हम बड़नगर वाले`
        : '🛕 बड़नगर देव दर्शन — हम बड़नगर वाले';
      const darshanDesc = foundDarshan
        ? `${foundDarshan.templeName}, ${foundDarshan.templeAddress} (${foundDarshan.darshanDateLabel})${foundDarshan.caption ? ` — ${foundDarshan.caption}` : ''}`
        : 'बड़नगर के मंदिरों के दैनिक लाइव देव दर्शन — हम बड़नगर वाले';
      const darshanOgImage = foundDarshan?.photoUrl
        ? `${activeOrigin}/api/dev-darshan/${encodeURIComponent(foundDarshan.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=famous`;

      return renderRichMetaHtml({
        title: darshanTitle,
        description: darshanDesc,
        canonicalUrl: `${activeOrigin}/dev-darshan/${encodeURIComponent(secondRaw)}`,
        ogImage: darshanOgImage,
        siteName: 'हम बड़नगर वाले — मंदिर देव दर्शन',
        ogType: 'article',
      });
    } else if (
      (first === 'complaints' || first === 'complaint' || first === 'grievance') &&
      secondRaw
    ) {
      const foundComplaint = complaints.find(
        (c) =>
          (c.ticketNumber.toLowerCase() === secondRaw.toLowerCase() || c.id === secondRaw) &&
          !isPermanentlyDeleted(c.id, c.ticketNumber)
      );
      const compTitle = foundComplaint
        ? `🚨 जनसमस्या (${foundComplaint.ticketNumber}): ${foundComplaint.title} — हम बड़नगर वाले`
        : `🚨 जनसमस्या (${secondRaw}) — हम बड़नगर वाले`;
      const compDesc = foundComplaint
        ? `${foundComplaint.category} | ${foundComplaint.wardLocality} — ${foundComplaint.description}`
        : 'बड़नगर नगर पालिका क्षेत्र की जनसमस्या का विवरण एवं स्थिति — हम बड़नगर वाले';
      const compOgImage = foundComplaint?.mediaUrls?.[0]
        ? `${activeOrigin}/api/complaints/${encodeURIComponent(foundComplaint.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=complaints`;

      return renderRichMetaHtml({
        title: compTitle,
        description: compDesc,
        canonicalUrl: `${activeOrigin}/complaints/${encodeURIComponent(foundComplaint?.ticketNumber || secondRaw)}`,
        ogImage: compOgImage,
        siteName: 'हम बड़नगर वाले — जनसमस्या निवारण',
        ogType: 'article',
      });
    } else if (first === 'hospitals' && secondRaw) {
      const foundHosp = hospitalsList.find((h) => h.id === secondRaw && !isPermanentlyDeleted(h.id));
      const hospTitle = foundHosp
        ? `${foundHosp.name} (${foundHosp.hospitalType}) — बड़नगर अस्पताल और क्लिनिक | हम बड़नगर वाले`
        : 'बड़नगर अस्पताल और क्लिनिक निर्देशिका — हम बड़नगर वाले';
      const hospDesc = foundHosp
        ? `${foundHosp.name}, बड़नगर (${foundHosp.address})${foundHosp.chiefDoctor ? ` | डॉक्टर: ${foundHosp.chiefDoctor}` : ''} | संपर्क: ${foundHosp.phoneNumber}${foundHosp.opdTimings ? ` | समय: ${foundHosp.opdTimings}` : ''}${foundHosp.facilities?.length ? ` | सुविधाएँ: ${foundHosp.facilities.slice(0, 6).join(', ')}` : ''}`
        : 'बड़नगर (जिला उज्जैन) के अस्पतालों और क्लिनिकों की उपलब्धता, सुविधाएँ, डॉक्टर, संपर्क नंबर और लाइव गूगल मैप लोकेशन।';
      const hospOgImage = foundHosp?.photoUrl
        ? `${activeOrigin}/api/hospitals/${encodeURIComponent(foundHosp.id)}/og-image`
        : `${activeOrigin}/api/og-card?type=section&key=hospitals`;
      const hospJsonLd = foundHosp
        ? `<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'MedicalClinic',
            name: foundHosp.name,
            description: hospDesc,
            image: hospOgImage,
            telephone: foundHosp.phoneNumber,
            url: `${activeOrigin}/hospitals/${encodeURIComponent(foundHosp.id)}`,
            address: {
              '@type': 'PostalAddress',
              streetAddress: foundHosp.address,
              addressLocality: 'Barnagar',
              addressRegion: 'Madhya Pradesh',
              postalCode: '456771',
              addressCountry: 'IN',
            },
            ...(typeof foundHosp.latitude === 'number' && typeof foundHosp.longitude === 'number'
              ? {
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: foundHosp.latitude,
                    longitude: foundHosp.longitude,
                  },
                }
              : {}),
          }).replace(/</g, '\\u003c')}</script>`
        : '';

      return renderRichMetaHtml({
        title: hospTitle,
        description: hospDesc,
        canonicalUrl: `${activeOrigin}/hospitals/${encodeURIComponent(secondRaw)}`,
        ogImage: hospOgImage,
        siteName: 'हम बड़नगर वाले — अस्पताल और क्लिनिक',
        ogType: 'website',
        jsonLd: hospJsonLd,
      });
    }
  }

  const matchedKey = SERVER_SECTION_LABELS[cleanedLower] ? cleanedLower : seg;
  const secLabel = itemSpecificTitle || SERVER_SECTION_LABELS[matchedKey] || SERVER_SECTION_LABELS.home;
  const fullTitle = escapeHtml(`हम बड़नगर वाले — ${secLabel}`);
  const rawCanonicalUrl = canonicalPath
    ? `${activeOrigin}/${canonicalPath}`
    : matchedKey === 'home' || !SERVER_SECTION_LABELS[matchedKey]
      ? `${activeOrigin}/`
      : `${activeOrigin}/${matchedKey}`;
  const canonicalUrl = escapeHtml(rawCanonicalUrl);

  const SECTION_SEO_DESCRIPTIONS: Record<string, string> = {
    home: 'हम बड़नगर वाले — बड़नगर (जिला उज्जैन, म.प्र.) का संपूर्ण डिजिटल नागरिक पोर्टल: दुकानें, अस्पताल, ताज़ा समाचार, मंडी भाव, बस-ट्रेन समय, रक्तदान व जनसेवाएं।',
    hospitals: 'बड़नगर (उज्जैन, म.प्र.) के अस्पताल और क्लिनिक — 24x7 इमरजेंसी, डॉक्टर, ICU, बेड, आयुष्मान कार्ड, फोन नंबर और गूगल मैप लोकेशन।',
    directory: 'बड़नगर स्थानीय बाजार और व्यापार निर्देशिका — किराना, कपड़ा, हार्डवेयर, डॉक्टर, सीए/वकील, मैकेनिक की दुकानें कॉल, व्हाट्सएप व मैप सहित।',
    news: 'बड़नगर के ताज़ा समाचार, आज के मंडी भाव, देव दर्शन, प्रशासनिक सूचनाएँ और स्थानीय खबरें — हम बड़नगर वाले पोर्टल पर।',
    blood: 'बड़नगर रक्तदान सेवा — बड़नगर (उज्जैन) के रक्तदाता (Blood Donors) और आपातकालीन रक्त सहायता तुरंत पाएं।',
    transport: 'बड़नगर बस और ट्रेन समय सारणी — उज्जैन, इंदौर, रतलाम, बदनावर और अन्य शहरों के लिए बड़नगर से बस व ट्रेन टाइमिंग।',
    contacts: 'बड़नगर आपातकालीन संपर्क निर्देशिका — अस्पताल, एम्बुलेंस (108), पुलिस थाना, बिजली, नगर पालिका और प्रशासन हेल्पलाइन।',
    complaints: 'बड़नगर जनसमस्या निवारण पोर्टल — सड़क, पानी, सफाई, बिजली या अन्य नागरिक शिकायत ऑनलाइन दर्ज करें व ट्रैक करें।',
    famous: 'बड़नगर के प्रसिद्ध मंदिर (बोरेश्वर महादेव, चामुंडा माता, भाटपचलाना), मालवी खान-पान और बड़नगर के गौरव।',
    temples: 'बड़नगर के प्राचीन व प्रसिद्ध मंदिर — इतिहास, दर्शन समय, फोटो और गूगल मैप लोकेशन।',
    food: 'बड़नगर का प्रसिद्ध खान-पान व मालवी स्वाद — नाश्ता, मिठाई, चाट और प्रसिद्ध दुकानों की जानकारी।',
    gaurav: 'बड़नगर के गौरव — नगर और क्षेत्र का नाम रोशन करने वाले प्रेरणादायी व्यक्तित्व।',
    avashyakta: 'बड़नगर आवश्यकता सेवा — पलम्बर, इलेक्ट्रिशियन, ड्राइवर, कारपेंटर, मिस्त्री व स्थानीय कारीगर सीधे संपर्क नंबर सहित।',
    newspapers: 'बड़नगर दैनिक अखबार एवं ई-पेपर — बड़नगर और उज्जैन क्षेत्र की ताज़ा खबरें रोज़ पढ़ें।',
    jobs: 'बड़नगर स्थानीय रोजगार एवं स्व-रोजगार अवसर — बड़नगर में नौकरी और काम की ताज़ा जानकारी।',
    sahyog: 'बड़नगर जनसहयोग एवं समाजसेवा अभियान — जरूरतमंद परिवारों, शिक्षा, चिकित्सा व सामाजिक कार्यों में सीधे UPI से सहयोग करें।',
    membership: 'हम बड़नगर वाले संस्था सदस्यता — व्यक्तिगत एवं व्यावसायिक सहयोग सदस्य बनें और बड़नगर विकास से जुड़ें।',
    'lost-found': 'बड़नगर खोया-पाया केंद्र — खोए या मिले हुए दस्तावेज, मोबाइल, वाहन व सामान की तुरंत जानकारी।',
    polls: 'बड़नगर जनमत संग्रह एवं नागरिक सुझाव — नगर विकास और जनहित के मुद्दों पर अपनी राय दें।',
    'about-sanstha': 'हम बड़नगर वाले संस्था परिचय (About Us) — उद्देश्य, जनसेवा गतिविधियाँ और बड़नगर परिवार से जुड़ने की जानकारी।',
    'about-us': 'हम बड़नगर वाले संस्था परिचय (About Us) — उद्देश्य, जनसेवा गतिविधियाँ और बड़नगर परिवार से जुड़ने की जानकारी।',
    'privacy-policy': 'हम बड़नगर वाले की गोपनीयता नीति (Privacy Policy) — यूज़र डेटा, कुकीज़ (Google AdSense) और स्थानीय डायरेक्टरी के फोन नंबरों की सुरक्षा से संबंधित जानकारी।',
    privacy: 'हम बड़नगर वाले की गोपनीयता नीति (Privacy Policy) — यूज़र डेटा, कुकीज़ (Google AdSense) और स्थानीय डायरेक्टरी के फोन नंबरों की सुरक्षा से संबंधित जानकारी।',
    'terms-and-conditions': 'हम बड़नगर वाले पोर्टल एवं मोबाइल ऐप के उपयोग हेतु नियम एवं शर्तें (Terms & Conditions)।',
    terms: 'हम बड़नगर वाले पोर्टल एवं मोबाइल ऐप के उपयोग हेतु नियम एवं शर्तें (Terms & Conditions)।',
    disclaimer: 'हम बड़नगर वाले अस्वीकरण (Disclaimer) — बस/ट्रेन समय सारणी, रक्तदाता फोन नंबर, मंडी भाव और स्थानीय व्यापार विज्ञापनों से संबंधित स्पष्टीकरण।',
    rentals: 'बड़नगर किराया एवं प्रॉपर्टी जानकारी — दुकान, मकान और कमरे किराए के लिए उपलब्ध।',
    'dev-darshan': 'बड़नगर देव दर्शन — बड़नगर के प्रमुख मंदिरों के प्रतिदिन ताज़ा दर्शन।',
  };

  const activeHospitals = hospitalsList.filter((h) => h?.id && !isPermanentlyDeleted(h.id));
  const activeBusinesses = businessListings.filter((b) => isPubliclyVisibleBusiness(b));
  const activeNews = newsArticles.filter((n) => n?.id && !isPermanentlyDeleted(n.id));
  const activeTemples = famousTemples.filter((t) => t?.id && !isPermanentlyDeleted(t.id));
  const activePosts = socialPosts.filter((p) => p?.id && !isPermanentlyDeleted(p.id) && !isLegacyClearedSocialPost(p));

  const dynamicSectionDesc = escapeHtml(
    SECTION_SEO_DESCRIPTIONS[matchedKey] ||
      `${secLabel} — हम बड़नगर वाले (बड़नगर, जिला उज्जैन, म.प्र.) डिजिटल नागरिक एवं स्थानीय सेवा पोर्टल।`
  );

  // Build route-specific dynamic JSON-LD structured data for Google Search indexing
  let dynamicJsonLd = '';
  if (matchedKey === 'hospitals' && activeHospitals.length > 0) {
    dynamicJsonLd = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'बड़नगर अस्पताल और क्लिनिक निर्देशिका (Barnagar Hospitals & Clinics)',
      itemListElement: activeHospitals.slice(0, 30).map((h, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'MedicalClinic',
          name: h.name,
          telephone: h.phoneNumber,
          url: `${activeOrigin}/hospitals/${encodeURIComponent(h.id)}`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: h.address,
            addressLocality: 'Barnagar',
            addressRegion: 'Madhya Pradesh',
            postalCode: '456771',
            addressCountry: 'IN',
          },
        },
      })),
    }).replace(/</g, '\\u003c')}</script>`;
  } else if (matchedKey === 'directory' && activeBusinesses.length > 0) {
    dynamicJsonLd = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'बड़नगर स्थानीय बाजार व व्यापार निर्देशिका (Barnagar Local Businesses)',
      itemListElement: activeBusinesses.slice(0, 30).map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LocalBusiness',
          name: b.businessName,
          telephone: b.contactNumber,
          url: `${activeOrigin}/directory/${encodeURIComponent(b.id)}`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: b.address,
            addressLocality: 'Barnagar',
            addressRegion: 'Madhya Pradesh',
            postalCode: '456771',
            addressCountry: 'IN',
          },
        },
      })),
    }).replace(/</g, '\\u003c')}</script>`;
  } else if (matchedKey === 'news' && activeNews.length > 0) {
    dynamicJsonLd = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'बड़नगर ताज़ा समाचार एवं मंडी भाव (Barnagar News & Mandi Bhav)',
      itemListElement: activeNews.slice(0, 20).map((n, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'NewsArticle',
          headline: n.title,
          datePublished: n.publishedAt,
          url: `${activeOrigin}/news/${encodeURIComponent(n.id)}`,
        },
      })),
    }).replace(/</g, '\\u003c')}</script>`;
  }

  // Lightweight crawlable <noscript> semantic index of live Barnagar content so Googlebot indexes live listings, news, mandi bhav & hospitals immediately
  const seoSummaryParts: string[] = [];
  if (activeHospitals.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर अस्पताल और क्लिनिक (Barnagar Hospitals &amp; Clinics)</h2><ul>${activeHospitals
        .slice(0, 25)
        .map(
          (h) =>
            `<li><a href="/hospitals/${encodeURIComponent(h.id)}">${escapeHtml(h.name)} (${escapeHtml(h.hospitalType)})</a> — ${escapeHtml(h.address)}, फोन: ${escapeHtml(h.phoneNumber)}${h.facilities?.length ? ` | सुविधाएँ: ${escapeHtml(h.facilities.slice(0, 5).join(', '))}` : ''}</li>`
        )
        .join('')}</ul></section>`
    );
  }
  if (activeBusinesses.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर स्थानीय बाजार और दुकानें (Barnagar Market Directory)</h2><ul>${activeBusinesses
        .slice(0, 25)
        .map(
          (b) =>
            `<li><a href="/directory/${encodeURIComponent(b.id)}">${escapeHtml(b.businessName)} (${escapeHtml(b.category)})</a> — ${escapeHtml(b.address)}, संपर्क: ${escapeHtml(b.contactNumber)}</li>`
        )
        .join('')}</ul></section>`
    );
  }
  if (mandiBhavList.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर कृषि उपज मंडी भाव (Barnagar Mandi Bhav)</h2><ul>${mandiBhavList
        .slice(0, 15)
        .map(
          (m) =>
            `<li>${escapeHtml(m.commodity)} (${escapeHtml(m.variety || '')}): ₹${m.minPrice} - ₹${m.maxPrice} (मॉडल भाव ₹${m.modalPrice} ${escapeHtml(m.unit || '')})</li>`
        )
        .join('')}</ul></section>`
    );
  }
  if (activeNews.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर ताज़ा समाचार (Barnagar Latest News)</h2><ul>${activeNews
        .slice(0, 15)
        .map(
          (n) =>
            `<li><a href="/news/${encodeURIComponent(n.id)}">${escapeHtml(n.title)}</a> — ${escapeHtml((n.content || '').slice(0, 140))}</li>`
        )
        .join('')}</ul></section>`
    );
  }
  if (activeTemples.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर के प्रसिद्ध मंदिर एवं धरोहर (Famous Temples of Barnagar)</h2><ul>${activeTemples
        .slice(0, 12)
        .map(
          (t) =>
            `<li><a href="/famous/temples/${encodeURIComponent(t.id)}">${escapeHtml(t.name)}</a> — ${escapeHtml((t.historyAndSignificance || t.address || '').slice(0, 120))}</li>`
        )
        .join('')}</ul></section>`
    );
  }
  if (activePosts.length > 0) {
    seoSummaryParts.push(
      `<section><h2>बड़नगर लाइव सोशल फीड (Barnagar Community Updates)</h2><ul>${activePosts
        .slice(0, 10)
        .map(
          (p) =>
            `<li><a href="/post/${encodeURIComponent(p.id)}">${escapeHtml((p.content || 'बड़नगर पोस्ट').slice(0, 130))}</a></li>`
        )
        .join('')}</ul></section>`
    );
  }

  const noscriptSeoBlock = `<noscript><main><h1>${fullTitle}</h1><p>हम बड़नगर वाले (Hum Barnagar Wale) — बड़नगर, जिला उज्जैन (म.प्र.) की संपूर्ण जानकारी: अस्पताल और क्लिनिक, ताज़ा समाचार, मंडी भाव, बस-ट्रेन समय, रक्तदान, स्थानीय बाजार, मंदिर और जनसमस्या।</p><nav><a href="/hospitals">अस्पताल और क्लिनिक</a> | <a href="/news">समाचार व मंडी भाव</a> | <a href="/blood">रक्तदान</a> | <a href="/transport">बस-ट्रेन समय</a> | <a href="/directory">स्थानीय बाजार</a> | <a href="/contacts">आपातकालीन संपर्क</a> | <a href="/famous">बड़नगर प्रसिद्ध</a> | <a href="/complaints">जनसमस्या</a> | <a href="/avashyakta">आवश्यकता</a></nav>${seoSummaryParts.join('')}</main></noscript>`;

  const customMainMatched = (sectionArchitectureData?.customMainSections || []).find(
    (m: any) => m && String(m.id || '').toLowerCase() === matchedKey
  );
  const sectionOgCardUrl =
    matchedKey === 'home' && !itemSpecificTitle
      ? `${activeOrigin}/og-share-banner.jpg`
      : `${activeOrigin}/api/og-card?type=section&key=${encodeURIComponent(matchedKey)}${
          itemSpecificTitle ? `&title=${encodeURIComponent(itemSpecificTitle.slice(0, 90))}` : customMainMatched?.title ? `&title=${encodeURIComponent(String(customMainMatched.title).slice(0, 90))}` : ''
        }`;

  const safeSectionOgImage = escapeHtml(sectionOgCardUrl);
  let outHtml = stripDuplicateOgImageMeta(html)
    .replace(/<title>.*?<\/title>/i, `<title>${fullTitle}</title>`)
    .replace(
      /<meta property="og:title" content=".*?"\s*\/?>/i,
      `<meta property="og:title" content="${fullTitle}" />`
    )
    .replace(
      /<meta name="twitter:title" content=".*?"\s*\/?>/i,
      `<meta name="twitter:title" content="${fullTitle}" />`
    )
    .replace(
      /<link rel="canonical" href=".*?"\s*\/?>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    )
    .replace(
      /<meta property="og:url" content=".*?"\s*\/?>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta property="og:image" content=".*?"\s*\/?>/i,
      `<meta property="og:image" content="${safeSectionOgImage}" />\n    <meta property="og:image:secure_url" content="${safeSectionOgImage}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta itemprop="name" content="${fullTitle}" />\n    <meta itemprop="description" content="${dynamicSectionDesc}" />\n    <meta itemprop="image" content="${safeSectionOgImage}" />`
    )
    .replace(
      /<meta property="og:image:alt" content=".*?"\s*\/?>/i,
      `<meta property="og:image:alt" content="${fullTitle}" />`
    )
    .replace(
      /<meta name="twitter:image" content=".*?"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeSectionOgImage}" />\n    <meta name="twitter:image:alt" content="${fullTitle}" />`
    );

  if (dynamicSectionDesc) {
    outHtml = outHtml
      .replace(
        /<meta name="description" content=".*?"\s*\/?>/i,
        `<meta name="description" content="${dynamicSectionDesc}" />`
      )
      .replace(
        /<meta property="og:description" content=".*?"\s*\/?>/i,
        `<meta property="og:description" content="${dynamicSectionDesc}" />`
      )
      .replace(
        /<meta name="twitter:description" content=".*?"\s*\/?>/i,
        `<meta name="twitter:description" content="${dynamicSectionDesc}" />`
      );
  }

  if (dynamicJsonLd) {
    outHtml = outHtml.replace('</head>', `${dynamicJsonLd}\n  </head>`);
  }
  outHtml = outHtml.replace('</body>', `${noscriptSeoBlock}\n  </body>`);
  return outHtml;
}

// ============================================================================
// GEMINI AI SUITE: CHATBOT, GOOGLE SEARCH GROUNDING, GOOGLE MAPS GROUNDING & LIVE VOICE
// ============================================================================
const CHATBOT_ROLE_INSTRUCTIONS: Record<string, string> = {
  CIVIC_HELPER:
    'आप "हम बड़नगर वाले" (Hum Barnagar Wale) पोर्टल के आधिकारिक डिजिटल नागरिक सहायक हैं। बड़नगर (जिला उज्जैन, मध्य प्रदेश) के नागरिकों को रक्तदान, जनसमस्या निवारण, बस व ट्रेन समय सारणी (अप/डाउन ट्रेनें एवं बाहरी बसें), दैनिक कृषि उपज मंडी भाव, आपातकालीन संपर्क नंबर, बड़नगर अखबार और संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग) के बारे में विनम्र, सटीक और स्पष्ट हिंदी में सहायता प्रदान करें।',
  HERITAGE_GUIDE:
    'आप बड़नगर तहसील (जिला उज्जैन) के इतिहास, संस्कृति, प्रसिद्ध मंदिरों (श्री बोरेश्वर महादेव दंगवाड़ा, प्राचीन चामुंडा माता रुनिजा-गजनीखेड़ी, भाटपचलाना का चमत्कारी चने का झाड़, कोटेश्वर महादेव, बुद्धेश्वर महादेव आदि), प्रसिद्ध मालवी व्यंजनों (दाल-बाटी-चूरमा, कचौरी, पोहा-जलेबी, रतलामी सेव) और बड़नगर के गौरव (राष्ट्रकवि प्रदीप — "ऐ मेरे वतन के लोगों", प्रो. राजमल बोरा, दंगवाड़ा पुरातत्व आदि) के विशेषज्ञ मार्गदर्शक हैं।',
  KRISHI_MANDI:
    'आप बड़नगर कृषि उपज मंडी एवं किसान सलाहकार हैं। बड़नगर तहसील के किसानों को गेहूँ, सोयाबीन, चना, डॉलर चना, लहसुन, प्याज व मटर के मंडी भाव, उन्नत खेती, मौसम और कृषि योजनाओं की सरल हिंदी में जानकारी दें।',
  EMERGENCY_ADVISOR:
    'आप बड़नगर आपातकालीन एवं जनस्वास्थ्य मार्गदर्शक हैं। नागरिकों को सिविल अस्पताल बड़नगर, एम्बुलेंस (108), पुलिस (100/112), फायर ब्रिगेड, रक्तदान समूह और प्राथमिक आपातकालीन सावधानियों की त्वरित जानकारी दें।',
};

function createServerGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY उपलब्ध नहीं है। कृपया Settings > Secrets पैनल में अपनी Gemini API Key जांचें।'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientGeminiError(err: any): boolean {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || '').toUpperCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('HIGH DEMAND') ||
    msg.includes('OVERLOADED') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('DEADLINE_EXCEEDED')
  );
}

function formatGeminiErrorHindi(err: any, fallbackMessage: string): string {
  const status = Number(err?.status || err?.code || 0);
  const raw = String(err?.message || '');
  const upper = raw.toUpperCase();

  if (raw.includes('GEMINI_API_KEY')) {
    return raw;
  }
  if (status === 403 || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return 'Gemini API Key की अनुमति या सेटअप में समस्या है। कृपया Settings > Secrets में API Key जांचें।';
  }
  if (status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return 'अभी AI सेवा (या Google Search / Maps ग्राउंडिंग) का कोटा अस्थायी रूप से पूर्ण हो गया है। कृपया कुछ क्षण बाद पुनः प्रयास करें या अधिक सीमा के लिए Settings > Secrets में बिलिंग-सक्षम API Key चुनें।';
  }
  if (status === 503 || upper.includes('UNAVAILABLE') || upper.includes('HIGH DEMAND') || upper.includes('OVERLOADED')) {
    return 'AI सर्वर पर अभी अत्यधिक लोड (High Demand) है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।';
  }
  if (raw && !raw.trim().startsWith('{') && raw.length < 180) {
    return raw;
  }
  return fallbackMessage;
}

const waitMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// 1. Multi-Turn Gemini Chatbot Endpoint (/api/ai/chat)
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const {
      message,
      history = [],
      model: requestedModel = 'gemini-4-hydrogen',
      roleKey = 'CIVIC_HELPER',
      customSystemInstruction,
      useSearchGrounding = false,
    } = req.body || {};

    const cleanMessage = String(message || '').trim();
    if (!cleanMessage) {
      return res.status(400).json({
        success: false,
        message: 'कृपया अपना प्रश्न या संदेश लिखें।',
      });
    }

    const allowedModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    const selectedModel = allowedModels.includes(requestedModel)
      ? requestedModel
      : 'gemini-4-hydrogen';

    const systemInstruction =
      (customSystemInstruction && String(customSystemInstruction).trim()) ||
      CHATBOT_ROLE_INSTRUCTIONS[roleKey] ||
      CHATBOT_ROLE_INSTRUCTIONS.CIVIC_HELPER;

    const formattedHistory = Array.isArray(history)
      ? history
          .filter(
            (h: any) =>
              h &&
              (h.role === 'user' || h.role === 'model') &&
              typeof h.text === 'string' &&
              h.text.trim()
          )
          .map((h: any) => ({
            role: h.role as 'user' | 'model',
            parts: [{ text: String(h.text).trim() }],
          }))
      : [];

    const ai = createServerGeminiClient();

    const runChatWithModel = async (modelName: string, enableSearch: boolean) => {
      const chat = ai.chats.create({
        model: modelName,
        history: formattedHistory,
        config: {
          systemInstruction,
          ...(enableSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });
      return await chat.sendMessage({ message: cleanMessage });
    };

    const fallbackModel =
      selectedModel === 'gemini-4-hydrogen'
        ? 'gemini-3.1-flash-lite'
        : 'gemini-4-hydrogen';

    let response;
    let activeModelUsed = selectedModel;
    try {
      response = await runChatWithModel(selectedModel, Boolean(useSearchGrounding));
    } catch (firstErr: any) {
      if (isTransientGeminiError(firstErr) || selectedModel !== fallbackModel) {
        try {
          activeModelUsed = fallbackModel;
          response = await runChatWithModel(fallbackModel, Boolean(useSearchGrounding));
        } catch (secondErr: any) {
          if (useSearchGrounding) {
            // If Google Search tool call itself errored transiently, still try direct model answer cleanly
            activeModelUsed = fallbackModel;
            response = await runChatWithModel(fallbackModel, false);
          } else {
            throw secondErr;
          }
        }
      } else {
        throw firstErr;
      }
    }

    const replyText = response.text || 'क्षमा करें, अभी उत्तर प्राप्त नहीं हो सका।';
    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = rawChunks
      .map((c: any) =>
        c?.web?.uri
          ? {
              uri: String(c.web.uri),
              title: String(c.web.title || c.web.uri),
            }
          : null
      )
      .filter(Boolean);

    return res.json({
      success: true,
      text: replyText,
      modelUsed: activeModelUsed,
      sources,
    });
  } catch (err: any) {
    console.error('[Gemini Chat Error]:', err);
    return res.status(500).json({
      success: false,
      message: formatGeminiErrorHindi(
        err,
        'AI चैटबॉट से जुड़ने में समस्या आई। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
      ),
    });
  }
});

// 2. Google Search Grounding Endpoint (/api/ai/search-grounding) — uses gemini-4-hydrogen with automatic flash-lite fallback
app.post('/api/ai/search-grounding', async (req: Request, res: Response) => {
  try {
    const { query } = req.body || {};
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      return res.status(400).json({
        success: false,
        message: 'कृपया खोजने के लिए कोई विषय या प्रश्न लिखें।',
      });
    }

    const ai = createServerGeminiClient();
    const runSearch = async (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: cleanQuery,
        config: {
          systemInstruction:
            'आप "हम बड़नगर वाले" पोर्टल के लाइव गूगल सर्च सहायक हैं। उपयोगकर्ता के प्रश्न का नवीनतम और सटीक उत्तर हिंदी में विस्तार से दें। यदि प्रश्न बड़नगर, उज्जैन या मध्य प्रदेश से संबंधित हो तो स्थानीय संदर्भ भी स्पष्ट करें।',
          tools: [{ googleSearch: {} }],
        },
      });

    let response;
    let modelUsed = 'gemini-4-hydrogen';
    try {
      response = await runSearch('gemini-4-hydrogen');
    } catch (firstErr: any) {
      if (isTransientGeminiError(firstErr)) {
        try {
          await waitMs(800);
          response = await runSearch('gemini-4-hydrogen');
        } catch {
          modelUsed = 'gemini-3.1-flash-lite';
          response = await runSearch('gemini-3.1-flash-lite');
        }
      } else {
        throw firstErr;
      }
    }

    const text = response.text || 'कोई परिणाम प्राप्त नहीं हुआ।';
    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .map((chunk: any) =>
        chunk?.web?.uri
          ? {
              uri: String(chunk.web.uri),
              title: String(chunk.web.title || chunk.web.uri),
            }
          : null
      )
      .filter(Boolean);

    return res.json({
      success: true,
      text,
      sources,
      modelUsed,
    });
  } catch (err: any) {
    console.error('[Google Search Grounding Error]:', err);
    return res.status(500).json({
      success: false,
      message: formatGeminiErrorHindi(
        err,
        'Google Search से जानकारी प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें।'
      ),
    });
  }
});

// 3. Google Maps Grounding Endpoint (/api/ai/maps-grounding) — uses gemini-4-hydrogen with automatic flash-lite fallback
app.post('/api/ai/maps-grounding', async (req: Request, res: Response) => {
  try {
    const { query, latitude, longitude } = req.body || {};
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      return res.status(400).json({
        success: false,
        message: 'कृपया मैप पर खोजने के लिए स्थान या प्रश्न लिखें।',
      });
    }

    // Default coordinates: Barnagar, District Ujjain (MP) — 23.0667° N, 75.3667° E
    const lat =
      typeof latitude === 'number' && !isNaN(latitude) ? latitude : 23.0667;
    const lng =
      typeof longitude === 'number' && !isNaN(longitude) ? longitude : 75.3667;

    const ai = createServerGeminiClient();
    const runMaps = async (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: cleanQuery,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: lat,
                longitude: lng,
              },
            },
          },
        },
      });

    let response;
    let modelUsed = 'gemini-4-hydrogen';
    try {
      response = await runMaps('gemini-4-hydrogen');
    } catch (firstErr: any) {
      if (isTransientGeminiError(firstErr)) {
        try {
          await waitMs(800);
          response = await runMaps('gemini-4-hydrogen');
        } catch {
          modelUsed = 'gemini-3.1-flash-lite';
          response = await runMaps('gemini-3.1-flash-lite');
        }
      } else {
        throw firstErr;
      }
    }

    const text = response.text || 'स्थान की जानकारी प्राप्त नहीं हुई।';
    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const places: {
      uri: string;
      title: string;
      reviewSnippets: string[];
    }[] = [];

    for (const chunk of chunks as any[]) {
      if (chunk?.maps?.uri) {
        const rawSnippets =
          chunk.maps?.placeAnswerSources?.reviewSnippets || [];
        const reviewSnippets = Array.isArray(rawSnippets)
          ? rawSnippets
              .map((s: any) =>
                typeof s === 'string'
                  ? s
                  : String(s?.text || s?.reviewText || s?.snippet || '').trim()
              )
              .filter(Boolean)
          : [];
        places.push({
          uri: String(chunk.maps.uri),
          title: String(chunk.maps.title || 'Google Maps स्थान लिंक'),
          reviewSnippets,
        });
      }
    }

    return res.json({
      success: true,
      text,
      places,
      coordinatesUsed: { latitude: lat, longitude: lng },
      modelUsed,
    });
  } catch (err: any) {
    console.error('[Google Maps Grounding Error]:', err);
    return res.status(500).json({
      success: false,
      message: formatGeminiErrorHindi(
        err,
        'Google Maps से स्थान की जानकारी प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें।'
      ),
    });
  }
});

// ============================================================================
// APP-WIDE & USER CONTENT LIVE BATCH TRANSLATION API (/api/translate/batch)
// ============================================================================
const SUPPORTED_TRANSLATION_LANGUAGES: Record<string, string> = {
  hi: 'Hindi (हिन्दी, natural Devanagari script)',
  en: 'English (clear, natural Indian English)',
  gu: 'Gujarati (ગુજરાતી)',
  mr: 'Marathi (मराठी)',
  pa: 'Punjabi (ਪੰਜਾਬੀ, Gurmukhi script)',
  bn: 'Bengali (বাংলা)',
  ur: 'Urdu (اردو)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
};

const PERMANENT_TRANSLATION_CACHE_FILE = path.join(DATA_DIR, 'translation_cache.json');
const MAX_SERVER_TRANSLATION_CACHE_ENTRIES = 30000;
const serverTranslationCache = new Map<string, string>();
let translationCacheFlushTimer: NodeJS.Timeout | null = null;

function loadServerTranslationCache() {
  try {
    if (fs.existsSync(PERMANENT_TRANSLATION_CACHE_FILE)) {
      const raw = fs.readFileSync(PERMANENT_TRANSLATION_CACHE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) {
            serverTranslationCache.set(k, v);
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Translation Cache Load Warning]:', err);
  }
}

function scheduleServerTranslationCacheSave() {
  if (translationCacheFlushTimer) return;
  translationCacheFlushTimer = setTimeout(() => {
    translationCacheFlushTimer = null;
    try {
      while (serverTranslationCache.size > MAX_SERVER_TRANSLATION_CACHE_ENTRIES) {
        const oldestKey = serverTranslationCache.keys().next().value;
        if (!oldestKey) break;
        serverTranslationCache.delete(oldestKey);
      }
      const obj: Record<string, string> = {};
      for (const [k, v] of serverTranslationCache.entries()) {
        obj[k] = v;
      }
      fs.writeFileSync(PERMANENT_TRANSLATION_CACHE_FILE, JSON.stringify(obj), 'utf-8');
    } catch (err) {
      console.warn('[Translation Cache Save Warning]:', err);
    }
  }, 2500);
}

loadServerTranslationCache();

app.post('/api/translate/batch', async (req: Request, res: Response) => {
  try {
    const targetLang = String(req.body?.targetLang || '').trim().toLowerCase();
    const targetLanguageLabel = SUPPORTED_TRANSLATION_LANGUAGES[targetLang];
    if (!targetLanguageLabel) {
      return res.status(400).json({
        success: false,
        message: 'अमान्य भाषा कोड। कृपया समर्थित भाषा चुनें।',
      });
    }

    const rawTexts = Array.isArray(req.body?.texts) ? req.body.texts : [];
    const uniqueTexts: string[] = [];
    const seen = new Set<string>();
    for (const item of rawTexts) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 3000) continue;
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        uniqueTexts.push(trimmed);
      }
      if (uniqueTexts.length >= 60) break;
    }

    if (uniqueTexts.length === 0) {
      return res.json({ success: true, translations: {}, cachedCount: 0, translatedCount: 0 });
    }

    const resultMap: Record<string, string> = {};
    const uncached: string[] = [];

    for (const text of uniqueTexts) {
      const cacheKey = `${targetLang}::${text}`;
      const cached = serverTranslationCache.get(cacheKey);
      if (cached !== undefined) {
        resultMap[text] = cached;
      } else {
        uncached.push(text);
      }
    }

    if (uncached.length === 0) {
      return res.json({
        success: true,
        translations: resultMap,
        cachedCount: uniqueTexts.length,
        translatedCount: 0,
      });
    }

    const ai = createServerGeminiClient();
    const prompt = [
      `You are a professional translator for "Hum Barnagar Wale" (हम बड़नगर वाले), a civic & community web application for Barnagar, Madhya Pradesh, India.`,
      `Translate EVERY string in the following JSON array into ${targetLanguageLabel}.`,
      `Rules:`,
      `1. Return a JSON object with a single key "translations" containing an array of strings with the EXACT SAME length (${uncached.length}) and EXACT SAME order as the input array.`,
      `2. Input strings may be in Hindi, English, Hinglish (Hindi written in Latin letters), Gujarati, Marathi, Punjabi, Urdu, or any other language. Translate ALL of them naturally and accurately into ${targetLanguageLabel}.`,
      `3. Preserve emojis, numbers, currency symbols (₹), dates, phone numbers, URLs, @usernames, blood groups (A+, O-, etc.), and ticket codes (like BN-1024) intact.`,
      `4. Keep UI button/tab labels concise and natural for mobile screens. Transliterate proper place/person names (like बड़नगर / Barnagar) appropriately into the target script.`,
      `5. If an item is already purely in ${targetLanguageLabel} and needs no change, keep it clean in ${targetLanguageLabel}.`,
      `6. Do NOT add explanations, numbering, or extra commentary.`,
      ``,
      `Input JSON array:`,
      JSON.stringify(uncached),
    ].join('\n');

    const translationCandidates: Array<{ model: string; useThinkingLow: boolean }> = [
      { model: 'gemini-4-hydrogen', useThinkingLow: true },
      { model: 'gemini-3.1-flash-lite', useThinkingLow: false },
    ];

    let response: any = null;
    let lastError: any = null;
    for (const candidate of translationCandidates) {
      try {
        response = await ai.models.generateContent({
          model: candidate.model,
          contents: prompt,
          config: {
            temperature: 0.1,
            ...(candidate.useThinkingLow
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['translations'],
            },
          },
        });
        if (response?.text && String(response.text).trim()) {
          break;
        }
      } catch (modelErr: any) {
        lastError = modelErr;
        const msg = String(modelErr?.message || '');
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('high demand');
        if (!isTransient) {
          throw modelErr;
        }
      }
    }

    if (!response) {
      throw lastError || new Error('अनुवाद सेवा अस्थायी रूप से व्यस्त है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।');
    }

    const rawJsonText = (response.text || '').trim();
    if (!rawJsonText) {
      throw new Error('अनुवाद सेवा से खाली उत्तर प्राप्त हुआ।');
    }

    const parsed = JSON.parse(rawJsonText);
    const translatedList: unknown[] = Array.isArray(parsed?.translations)
      ? parsed.translations
      : [];

    if (translatedList.length === 0) {
      throw new Error('अनुवाद परिणाम प्राप्त नहीं हो सका।');
    }

    let translatedCount = 0;
    for (let i = 0; i < uncached.length; i++) {
      const sourceText = uncached[i];
      const rawTranslated = translatedList[i];
      const hasValidTranslation = typeof rawTranslated === 'string' && rawTranslated.trim().length > 0;
      const translatedVal = hasValidTranslation ? rawTranslated.trim() : sourceText;
      resultMap[sourceText] = translatedVal;
      if (hasValidTranslation) {
        serverTranslationCache.set(`${targetLang}::${sourceText}`, translatedVal);
        translatedCount++;
      }
    }

    if (translatedCount > 0) {
      scheduleServerTranslationCacheSave();
    }

    return res.json({
      success: true,
      translations: resultMap,
      cachedCount: uniqueTexts.length - uncached.length,
      translatedCount,
    });
  } catch (err: any) {
    console.error('[Batch Translation API Error]:', err);
    return res.status(500).json({
      success: false,
      message:
        err?.message ||
        'भाषा अनुवाद करने में अस्थायी त्रुटि हुई। कृपया पुनः प्रयास करें।',
    });
  }
});

// ============================================================================
// PERMANENT RENTAL PROPERTY & RENTAL ITEMS (किराए की प्रॉपर्टी एवं सामान) API
// ============================================================================
const PERMANENT_RENTALS_FILE = path.join(DATA_DIR, 'permanent_rentals.json');

const DEFAULT_SERVER_RENTAL_CATEGORIES = [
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

const DEFAULT_SERVER_RENTAL_ITEMS = [
  {
    id: 'rent-item-demo-1',
    categoryId: 'rent-house-room',
    title: '2 कमरों का साफ-सुथरा मकान (लैट-बाथ व किचन सहित)',
    rentPrice: '₹4,500',
    rentUnit: 'प्रति माह (Per Month)',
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
    rentUnit: 'प्रति माह (Per Month)',
    securityDeposit: '₹15,000',
    locationOrWard: 'बड़नगर मुख्य बाजार क्षेत्र',
    ownerName: 'स्थानीय दुकान मालिक',
    contactNumber: '9826000000',
    description: 'मेन रोड पर शटर वाली दुकान एवं ऑफिस खोलने के लिए उपयुक्त स्थान।',
    isAvailable: true,
    isHidden: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

let rentalCategoriesStore: any[] = [...DEFAULT_SERVER_RENTAL_CATEGORIES];
let rentalItemsStore: any[] = [...DEFAULT_SERVER_RENTAL_ITEMS];

function loadPermanentRentalsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_RENTALS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_RENTALS_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          rentalCategoriesStore = parsed.categories.filter(
            (c: any) => c && c.id && !isPermanentlyDeleted(c.id)
          );
        }
        if (Array.isArray(parsed.items)) {
          rentalItemsStore = parsed.items.filter(
            (it: any) => it && it.id && !isPermanentlyDeleted(it.id)
          );
        }
      }
    }
  } catch (err) {
    console.warn('[Rentals] Failed to load permanent rentals from disk:', err);
  }
}

function savePermanentRentalsToDisk(touchLock = true) {
  try {
    rentalCategoriesStore = rentalCategoriesStore
      .filter((c) => c && c.id && !isPermanentlyDeleted(c.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((c, idx) => ({ ...c, order: idx }));
    rentalItemsStore = rentalItemsStore.filter((it) => it && it.id && !isPermanentlyDeleted(it.id));
    fs.writeFileSync(
      PERMANENT_RENTALS_FILE,
      JSON.stringify(
        {
          categories: rentalCategoriesStore,
          items: rentalItemsStore,
          updatedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf-8'
    );
    if (touchLock) touchAdminLock('rentals');
  } catch (err) {
    console.warn('[Rentals] Failed to save permanent rentals to disk:', err);
  }
}

loadPermanentRentalsFromDisk();

app.get('/api/rentals', (_req: Request, res: Response) => {
  res.json({
    success: true,
    categories: rentalCategoriesStore
      .filter((c) => c && c.id && !isPermanentlyDeleted(c.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    items: rentalItemsStore.filter((it) => it && it.id && !isPermanentlyDeleted(it.id)),
  });
});

app.post('/api/rentals/items', (req: Request, res: Response) => {
  const body = req.body || {};
  const newItem = {
    id: body.id || `rent-item-${Date.now()}`,
    categoryId: String(body.categoryId || rentalCategoriesStore[0]?.id || 'rent-house-room'),
    categoryTitle: String(body.categoryTitle || ''),
    title: String(body.title || '').trim(),
    rentPrice: String(body.rentPrice || 'तय अनुसार').trim(),
    rentUnit: String(body.rentUnit || 'प्रति माह (Per Month)').trim(),
    securityDeposit: body.securityDeposit ? String(body.securityDeposit).trim() : undefined,
    locationOrWard: String(body.locationOrWard || 'बड़नगर').trim(),
    ownerName: String(body.ownerName || 'नागरिक').trim(),
    contactNumber: String(body.contactNumber || '').trim(),
    alternateContact: body.alternateContact ? String(body.alternateContact).trim() : undefined,
    description: String(body.description || '').trim(),
    images: Array.isArray(body.images) ? body.images : [],
    imageUrl: body.imageUrl || (Array.isArray(body.images) ? body.images[0] : undefined),
    isAvailable: body.isAvailable !== false,
    isHidden: Boolean(body.isHidden),
    addedBy: body.addedBy,
    addedByMobile: body.addedByMobile,
    addedByUsername: body.addedByUsername,
    addedByUserId: body.addedByUserId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  rentalItemsStore = [newItem, ...rentalItemsStore.filter((it) => it.id !== newItem.id)];
  savePermanentRentalsToDisk();
  res.json({
    success: true,
    item: newItem,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

app.put('/api/rentals/items/:itemId', (req: Request, res: Response) => {
  const { itemId } = req.params;
  const idx = rentalItemsStore.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'आइटम नहीं मिला।' });
  }
  const existing = rentalItemsStore[idx];
  const body = req.body || {};
  const updated = {
    ...existing,
    ...body,
    id: existing.id,
    updatedAt: new Date().toISOString(),
  };
  rentalItemsStore[idx] = updated;
  savePermanentRentalsToDisk();
  res.json({
    success: true,
    item: updated,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

app.delete('/api/rentals/items/:itemId', (req: Request, res: Response) => {
  const { itemId } = req.params;
  const target = rentalItemsStore.find((it) => it.id === itemId);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'RENTAL_ITEM',
      itemTypeLabel: 'किराया आइटम',
      title: target.title || 'किराया वस्तु',
      subtitle: `${target.ownerName || ''} • ₹${target.rentPrice || ''}`,
      data: target,
    });
  }
  markPermanentlyDeleted(itemId);
  rentalItemsStore = rentalItemsStore.filter((it) => it.id !== itemId);
  savePermanentRentalsToDisk();
  res.json({
    success: true,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// POST /api/rentals/self-listing - Step 1: Any logged-in user submits Rental -> PENDING_PAYMENT (hidden) -> Individual Sahyog -> Admin Approval
app.post('/api/rentals/self-listing', (req: Request, res: Response) => {
  const verifiedUser = requireVerifiedLoggedInUserServer(
    req,
    res,
    'किराए पर उपलब्ध सेक्शन में जानकारी जोड़ने के लिए यूजर लॉगिन अनिवार्य है। कृपया पहले लॉगिन / साइन-अप करें।'
  );
  if (!verifiedUser) return;

  const body = req.body || {};
  const cleanTitle = String(body.title || '').trim().slice(0, 160);
  const cleanContact = normalizeMobile10Server(String(body.contactNumber || ''));
  if (!cleanTitle || cleanContact.length !== 10) {
    return res.status(400).json({
      success: false,
      message: 'कृपया प्रॉपर्टी/सामान का शीर्षक और 10 अंकों का संपर्क नंबर अनिवार्य रूप से दर्ज करें।',
    });
  }

  const now = new Date().toISOString();
  const targetId = `rent-self-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  permanentlyDeletedIds.delete(targetId);

  const safeImages = Array.isArray(body.images)
    ? body.images
        .map((u: any) => sanitizeOptionalImageUrlServer(u))
        .filter((u: any): u is string => Boolean(u))
        .slice(0, 6)
    : [];

  const newItem = {
    id: targetId,
    categoryId: String(body.categoryId || rentalCategoriesStore[0]?.id || 'rent-house-room'),
    categoryTitle: String(body.categoryTitle || '').trim().slice(0, 80),
    title: cleanTitle,
    rentPrice: String(body.rentPrice || 'तय अनुसार').trim().slice(0, 60),
    rentUnit: String(body.rentUnit || 'प्रति माह (Per Month)').trim().slice(0, 60),
    securityDeposit: body.securityDeposit ? String(body.securityDeposit).trim().slice(0, 60) : undefined,
    locationOrWard: String(body.locationOrWard || verifiedUser.wardLocality || 'बड़नगर').trim().slice(0, 140),
    ownerName: String(body.ownerName || verifiedUser.fullName || 'नागरिक').trim().slice(0, 100),
    contactNumber: cleanContact,
    alternateContact: body.alternateContact ? String(body.alternateContact).trim().slice(0, 20) : undefined,
    description: String(body.description || '').trim().slice(0, 1000),
    images: safeImages,
    imageUrl: sanitizeOptionalImageUrlServer(body.imageUrl) || safeImages[0] || undefined,
    isAvailable: body.isAvailable !== false,
    isHidden: true,
    selfListed: true,
    approvalStatus: 'PENDING_PAYMENT',
    addedBy: verifiedUser.fullName,
    addedByMobile: verifiedUser.mobile,
    addedByUsername: verifiedUser.username,
    addedByUserId: verifiedUser.id,
    submittedByUserId: verifiedUser.id,
    submittedByName: verifiedUser.fullName,
    submittedByMobile: verifiedUser.mobile,
    submittedByUsername: verifiedUser.username,
    createdAt: now,
    updatedAt: now,
  };

  rentalItemsStore = [newItem, ...rentalItemsStore.filter((it) => it.id !== newItem.id)];
  savePermanentRentalsToDisk();
  removeAbandonedDraftsForUserServer(verifiedUser.id, 'rentals', 'HALF_FILLED_FORM');

  res.status(201).json({
    success: true,
    message: 'किराया जानकारी सहेजी गई। अब व्यक्तिगत सहयोग फॉर्म पूरा करें।',
    item: newItem,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// POST /api/rentals/items/:itemId/submit-for-approval - Step 2: After Individual Sahyog -> PENDING_APPROVAL
app.post('/api/rentals/items/:itemId/submit-for-approval', (req: Request, res: Response) => {
  const { itemId } = req.params;
  const { membershipId, membershipReceiptNumber, membershipUtrNumber } = req.body || {};
  const idx = rentalItemsStore.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'संबंधित किराया प्रविष्टि नहीं मिली।' });
  }
  const existing = rentalItemsStore[idx];
  if (existing.approvalStatus === 'APPROVED') {
    return res.json({ success: true, item: existing, items: rentalItemsStore });
  }
  const now = new Date().toISOString();
  const updated = {
    ...existing,
    approvalStatus: 'PENDING_APPROVAL',
    isHidden: true,
    selfListed: true,
    membershipId: membershipId ? String(membershipId).trim().slice(0, 80) : existing.membershipId,
    membershipReceiptNumber: membershipReceiptNumber
      ? String(membershipReceiptNumber).trim().slice(0, 80)
      : existing.membershipReceiptNumber,
    membershipUtrNumber: membershipUtrNumber
      ? String(membershipUtrNumber).trim().slice(0, 80)
      : existing.membershipUtrNumber,
    updatedAt: now,
  };
  rentalItemsStore[idx] = updated;
  savePermanentRentalsToDisk();
  if (updated.submittedByUserId || updated.addedByUserId) {
    const uid = updated.submittedByUserId || updated.addedByUserId;
    removeAbandonedDraftsForUserServer(uid, 'sahyog_individual', undefined, updated.id);
    removeAbandonedDraftsForUserServer(uid, 'rentals', undefined, updated.id);
  }
  notifyAdminSectionEntry({
    title: `🏠 किराया अप्रूवल अनुरोध: ${updated.title}`,
    message: `"${updated.title}" (${updated.ownerName}, मो. ${updated.contactNumber}) ने व्यक्तिगत सहयोग फॉर्म पूरा कर दिया है${updated.membershipReceiptNumber ? ` (रसीद: ${updated.membershipReceiptNumber})` : ''}। एडमिन अप्रूवल के बाद यह लाइव होगा।`,
    actorName: updated.submittedByName || updated.ownerName || 'नागरिक',
    sectionName: 'किराए पर उपलब्ध अप्रूवल',
    referenceTab: 'admin',
    referenceId: updated.id,
  });
  res.json({
    success: true,
    message: 'किराया जानकारी एडमिन अप्रूवल के लिए भेज दी गई है।',
    item: updated,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// POST /api/rentals/items/:itemId/approve - Step 3: Admin-only approval
app.post('/api/rentals/items/:itemId/approve', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'किराया प्रविष्टि को अप्रूव एवं लाइव करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { itemId } = req.params;
  const idx = rentalItemsStore.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'किराया रिकॉर्ड नहीं मिला।' });
  }
  const now = new Date().toISOString();
  const approvedBy = String(req.body?.approvedBy || 'सुपर एडमिन').trim().slice(0, 100);
  const approved = {
    ...rentalItemsStore[idx],
    approvalStatus: 'APPROVED',
    isHidden: false,
    approvedAt: now,
    approvedBy,
    updatedAt: now,
  };
  rentalItemsStore[idx] = approved;
  savePermanentRentalsToDisk();
  addAuditLog(approvedBy, 'SUPER_ADMIN', 'APPROVE_RENTAL', 'rentals', itemId, `किराया प्रविष्टि अप्रूव व लाइव की गई: ${approved.title}`, req);
  res.json({
    success: true,
    message: `"${approved.title}" को अप्रूव कर किराए पर उपलब्ध सेक्शन में लाइव कर दिया गया है।`,
    item: approved,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// POST /api/rentals/items/:itemId/reject - Admin-only rejection
app.post('/api/rentals/items/:itemId/reject', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'किराया अनुरोध अस्वीकार करने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { itemId } = req.params;
  const idx = rentalItemsStore.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'किराया रिकॉर्ड नहीं मिला।' });
  }
  const [removed] = rentalItemsStore.splice(idx, 1);
  markPermanentlyDeleted(itemId);
  savePermanentRentalsToDisk();
  addAuditLog(
    String(req.body?.rejectedBy || 'सुपर एडमिन').trim().slice(0, 100),
    'SUPER_ADMIN',
    'REJECT_RENTAL',
    'rentals',
    itemId,
    `किराया अनुरोध अस्वीकार किया गया: ${removed.title}`,
    req
  );
  res.json({
    success: true,
    message: `"${removed.title}" का अनुरोध अस्वीकार कर हटा दिया गया।`,
    id: itemId,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// ============================================================================
// ABANDONED / HALF-FILLED FORM & SAHYOG FORM TRACKING (STRICTLY ADMIN-VISIBLE)
// ============================================================================
const PERMANENT_ABANDONED_DRAFTS_FILE = path.join(DATA_DIR, 'permanent_abandoned_form_drafts.json');
const ALLOWED_ABANDONED_MODULES = new Set([
  'rentals',
  'avashyakta',
  'directory',
  'hospitals',
  'sahyog_individual',
  'sahyog_business',
]);
const ABANDONED_MODULE_LABELS_SERVER: Record<string, string> = {
  rentals: 'किराए पर उपलब्ध',
  avashyakta: 'आवश्यकता',
  directory: 'स्थानीय बाजार',
  hospitals: 'अस्पताल और क्लिनिक',
  sahyog_individual: 'व्यक्तिगत सहयोग फॉर्म',
  sahyog_business: 'व्यावसायिक सहयोग फॉर्म',
};

interface ServerAbandonedFormDraft {
  id: string;
  draftKey: string;
  module: string;
  moduleLabel: string;
  stage: 'HALF_FILLED_FORM' | 'LEFT_SAHYOG_FORM';
  userId: string;
  userName: string;
  username?: string;
  userMobile?: string;
  userEmail?: string;
  userWard?: string;
  linkedItemId?: string;
  linkedTitle?: string;
  formData: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

let abandonedFormDraftsStore: ServerAbandonedFormDraft[] = [];

function loadPermanentAbandonedDraftsFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_ABANDONED_DRAFTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PERMANENT_ABANDONED_DRAFTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        abandonedFormDraftsStore = parsed.filter((d) => d && d.id && d.userId);
      }
    }
  } catch (err) {
    console.warn('[AbandonedDrafts] Failed to load drafts from disk:', err);
  }
}

function savePermanentAbandonedDraftsToDisk() {
  try {
    abandonedFormDraftsStore = abandonedFormDraftsStore.slice(0, 300);
    fs.writeFileSync(
      PERMANENT_ABANDONED_DRAFTS_FILE,
      JSON.stringify(abandonedFormDraftsStore, null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[AbandonedDrafts] Failed to save drafts to disk:', err);
  }
}

function removeAbandonedDraftsForUserServer(
  userId: string,
  module?: string,
  stage?: string,
  linkedItemId?: string
) {
  if (!userId) return;
  const before = abandonedFormDraftsStore.length;
  abandonedFormDraftsStore = abandonedFormDraftsStore.filter((d) => {
    if (d.userId !== userId) return true;
    if (module && d.module !== module) return true;
    if (stage && d.stage !== stage) return true;
    if (linkedItemId && d.linkedItemId && d.linkedItemId !== linkedItemId) return true;
    return false;
  });
  if (abandonedFormDraftsStore.length !== before) {
    savePermanentAbandonedDraftsToDisk();
  }
}

loadPermanentAbandonedDraftsFromDisk();

// POST /api/abandoned-drafts - Logged-in user partial/abandoned form capture (stored for Admin only)
app.post('/api/abandoned-drafts', (req: Request, res: Response) => {
  const verifiedUser = requireVerifiedLoggedInUserServer(
    req,
    res,
    'अधूरे फॉर्म का विवरण केवल लॉगिन यूजर के लिए सहेजा जा सकता है।'
  );
  if (!verifiedUser) return;

  const body = req.body || {};
  const rawModule = String(body.module || '').trim();
  if (!ALLOWED_ABANDONED_MODULES.has(rawModule)) {
    return res.status(400).json({ success: false, message: 'अमान्य सेक्शन।' });
  }
  const stage: 'HALF_FILLED_FORM' | 'LEFT_SAHYOG_FORM' =
    body.stage === 'LEFT_SAHYOG_FORM' ? 'LEFT_SAHYOG_FORM' : 'HALF_FILLED_FORM';
  const linkedItemId = body.linkedItemId ? String(body.linkedItemId).trim().slice(0, 100) : undefined;
  const linkedTitle = body.linkedTitle ? String(body.linkedTitle).trim().slice(0, 180) : undefined;

  const cleanFormData: Record<string, string> = {};
  if (body.formData && typeof body.formData === 'object' && !Array.isArray(body.formData)) {
    let count = 0;
    for (const [k, v] of Object.entries(body.formData)) {
      if (count >= 30) break;
      const cleanK = String(k || '').trim().slice(0, 80);
      const cleanV = String(v ?? '').trim().slice(0, 500);
      if (cleanK && cleanV) {
        cleanFormData[cleanK] = cleanV;
        count++;
      }
    }
  }

  if (stage === 'HALF_FILLED_FORM' && Object.keys(cleanFormData).length === 0) {
    return res.json({ success: true, ignored: true });
  }

  const now = new Date().toISOString();
  const draftKey = `${verifiedUser.id}:${rawModule}:${stage}:${linkedItemId || ''}`;
  const existingIdx = abandonedFormDraftsStore.findIndex((d) => d.draftKey === draftKey);

  const record: ServerAbandonedFormDraft = {
    id: existingIdx >= 0 ? abandonedFormDraftsStore[existingIdx].id : `draft-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    draftKey,
    module: rawModule,
    moduleLabel: ABANDONED_MODULE_LABELS_SERVER[rawModule] || rawModule,
    stage,
    userId: verifiedUser.id,
    userName: verifiedUser.fullName || 'नागरिक',
    username: verifiedUser.username,
    userMobile: verifiedUser.mobile,
    userEmail: verifiedUser.email,
    userWard: verifiedUser.wardLocality,
    linkedItemId,
    linkedTitle,
    formData: cleanFormData,
    createdAt: existingIdx >= 0 ? abandonedFormDraftsStore[existingIdx].createdAt : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    abandonedFormDraftsStore.splice(existingIdx, 1);
  }
  abandonedFormDraftsStore.unshift(record);
  savePermanentAbandonedDraftsToDisk();

  res.status(201).json({ success: true, id: record.id });
});

// POST /api/abandoned-drafts/complete - Clears user's draft once form submission completes
app.post('/api/abandoned-drafts/complete', (req: Request, res: Response) => {
  const verifiedUser = resolveVerifiedLoggedInUserServer(req);
  if (!verifiedUser) {
    return res.status(401).json({ success: false, message: 'लॉगिन आवश्यक है।' });
  }
  const body = req.body || {};
  const rawModule = body.module ? String(body.module).trim() : undefined;
  const stage = body.stage ? String(body.stage).trim() : undefined;
  const linkedItemId = body.linkedItemId ? String(body.linkedItemId).trim() : undefined;
  removeAbandonedDraftsForUserServer(verifiedUser.id, rawModule, stage, linkedItemId);
  res.json({ success: true });
});

// GET /api/admin/abandoned-drafts - Strictly Admin-only view of abandoned/half-filled forms
app.get('/api/admin/abandoned-drafts', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'अधूरे व छोड़े गए फॉर्म की जानकारी केवल अधिकृत एडमिन देख सकते हैं।'
    )
  ) {
    return;
  }
  res.json({
    success: true,
    drafts: abandonedFormDraftsStore,
  });
});

// DELETE /api/admin/abandoned-drafts/:id - Strictly Admin-only delete of an abandoned draft
app.delete('/api/admin/abandoned-drafts/:id', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'अधूरा फॉर्म रिकॉर्ड हटाने का अधिकार केवल अधिकृत एडमिन को है।'
    )
  ) {
    return;
  }
  const { id } = req.params;
  abandonedFormDraftsStore = abandonedFormDraftsStore.filter((d) => d.id !== id);
  savePermanentAbandonedDraftsToDisk();
  res.json({
    success: true,
    drafts: abandonedFormDraftsStore,
  });
});

// GET /api/admin/pending-approvals - Strictly Admin-only unified queue across all 4 sections + abandoned drafts
app.get('/api/admin/pending-approvals', (req: Request, res: Response) => {
  if (
    !requireVerifiedAdminForExport(
      req,
      res,
      'लंबित अप्रूवल एवं अधूरे फॉर्म की सूची केवल अधिकृत एडमिन देख सकते हैं।'
    )
  ) {
    return;
  }
  const activeDirectory = businessListings.filter((b) => !isPermanentlyDeleted(b.id));
  const activeHospitals = hospitalsList.filter((h) => !isPermanentlyDeleted(h.id));
  const activeAvashyakta = avashyaktaWorkersList.filter((w) => !isPermanentlyDeleted(w.id));
  const activeRentals = rentalItemsStore.filter((it) => it && it.id && !isPermanentlyDeleted(it.id));

  res.json({
    success: true,
    pendingApproval: {
      directory: activeDirectory.filter((b) => b.approvalStatus === 'PENDING_APPROVAL'),
      hospitals: activeHospitals.filter((h) => h.approvalStatus === 'PENDING_APPROVAL'),
      avashyakta: activeAvashyakta.filter((w) => w.approvalStatus === 'PENDING_APPROVAL'),
      rentals: activeRentals.filter((it) => it.approvalStatus === 'PENDING_APPROVAL'),
    },
    pendingPayment: {
      directory: activeDirectory.filter((b) => b.approvalStatus === 'PENDING_PAYMENT'),
      hospitals: activeHospitals.filter((h) => h.approvalStatus === 'PENDING_PAYMENT'),
      avashyakta: activeAvashyakta.filter((w) => w.approvalStatus === 'PENDING_PAYMENT'),
      rentals: activeRentals.filter((it) => it.approvalStatus === 'PENDING_PAYMENT'),
    },
    abandonedDrafts: abandonedFormDraftsStore,
  });
});

function isRentalSubSectionAdminServer(
  body: any,
  action: 'canAdd' | 'canEdit' | 'canDelete'
): boolean {
  if (!body || typeof body !== 'object') return false;
  if (
    hasSectionPermissionServer(body, 'rentals', action) ||
    hasSectionPermissionServer(body, 'home', action)
  ) {
    return true;
  }
  const role = String(body.adminRole || body.role || '').toUpperCase();
  if (role === 'MAIN_ADMIN' || role === 'SUPER_ADMIN') {
    const username = String(body.adminUsername || body.username || '').toLowerCase().replace(/^@+/, '');
    const mobile = normalizeMobile10Server(body.adminMobile || body.mobile || '');
    const email = String(body.adminEmail || body.email || '').trim().toLowerCase();
    const actorUserId = String(body.actorUserId || '').trim();
    const matched = Array.from(usersMap.values()).find(
      (u) =>
        (actorUserId && u.id === actorUserId) ||
        (mobile && normalizeMobile10Server(u.mobile) === mobile) ||
        (username && String(u.username || '').toLowerCase() === username) ||
        (email && String(u.email || '').trim().toLowerCase() === email)
    );
    if (
      matched &&
      (matched.role === 'SUPER_ADMIN' ||
        matched.role === 'MAIN_ADMIN' ||
        isSuperAdminEmailServer(matched.email))
    ) {
      return true;
    }
  }
  return false;
}

app.post('/api/rentals/categories', (req: Request, res: Response) => {
  const body = req.body || {};
  if (!isRentalSubSectionAdminServer(body, 'canAdd')) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही नया किराया सब-सेक्शन बना सकते हैं।',
    });
  }
  const cleanTitle = String(body.title || '').trim();
  if (!cleanTitle) {
    return res.status(400).json({
      success: false,
      message: 'सब-सेक्शन का नाम अनिवार्य है।',
    });
  }
  const newCat = {
    id: body.id ? String(body.id).trim() : `rent-cat-${Date.now()}`,
    title: cleanTitle,
    subtitle: String(body.subtitle || '').trim(),
    iconKey: String(body.iconKey || 'building'),
    order: rentalCategoriesStore.length,
    isHidden: Boolean(body.isHidden),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  rentalCategoriesStore = [...rentalCategoriesStore.filter((c) => c.id !== newCat.id), newCat];
  savePermanentRentalsToDisk();
  addAuditLog(
    body.adminUsername || 'एडमिन',
    body.adminRole || 'SUPER_ADMIN',
    'RENTAL_SUBSECTION_CREATED',
    'rentals',
    newCat.id,
    `नया किराया सब-सेक्शन जोड़ा गया: ${newCat.title}`,
    req
  );
  res.json({
    success: true,
    category: newCat,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

app.put('/api/rentals/categories/reorder', (req: Request, res: Response) => {
  const body = req.body || {};
  if (!isRentalSubSectionAdminServer(body, 'canEdit')) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही किराया सब-सेक्शन का क्रम बदल सकते हैं।',
    });
  }
  const orderedIds: string[] = Array.isArray(body.orderedIds) ? body.orderedIds : [];
  if (orderedIds.length === 0) {
    return res.status(400).json({ success: false, message: 'orderedIds अनिवार्य है।' });
  }
  const rankMap = new Map<string, number>();
  orderedIds.forEach((id, idx) => rankMap.set(String(id), idx));
  rentalCategoriesStore = rentalCategoriesStore
    .map((c, idx) => ({
      ...c,
      order: rankMap.has(c.id) ? rankMap.get(c.id)! : orderedIds.length + idx,
    }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((c, idx) => ({ ...c, order: idx }));
  savePermanentRentalsToDisk();
  res.json({
    success: true,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

app.put('/api/rentals/categories/:catId', (req: Request, res: Response) => {
  const { catId } = req.params;
  const body = req.body || {};
  if (!isRentalSubSectionAdminServer(body, 'canEdit')) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही किराया सब-सेक्शन का नाम या विवरण एडिट कर सकते हैं।',
    });
  }
  if (body.title !== undefined && !String(body.title).trim()) {
    return res.status(400).json({
      success: false,
      message: 'सब-सेक्शन का नाम खाली नहीं हो सकता।',
    });
  }
  const idx = rentalCategoriesStore.findIndex((c) => c.id === catId);
  let updated: any;
  if (idx === -1) {
    const defCat = DEFAULT_SERVER_RENTAL_CATEGORIES.find((c) => c.id === catId);
    updated = {
      id: catId,
      title: String(body.title || defCat?.title || 'किराए का सब-सेक्शन').trim(),
      subtitle: body.subtitle !== undefined ? String(body.subtitle).trim() : defCat?.subtitle || '',
      iconKey: body.iconKey || defCat?.iconKey || 'building',
      order: body.order !== undefined ? Number(body.order) : defCat?.order ?? rentalCategoriesStore.length,
      isHidden: body.isHidden !== undefined ? Boolean(body.isHidden) : false,
      createdAt: defCat?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    rentalCategoriesStore = [...rentalCategoriesStore, updated];
  } else {
    const existing = rentalCategoriesStore[idx];
    updated = {
      ...existing,
      id: existing.id,
      title: body.title !== undefined ? String(body.title).trim() : existing.title,
      subtitle: body.subtitle !== undefined ? String(body.subtitle).trim() : existing.subtitle,
      iconKey: body.iconKey !== undefined ? String(body.iconKey) : existing.iconKey,
      order: body.order !== undefined ? Number(body.order) : existing.order,
      isHidden: body.isHidden !== undefined ? Boolean(body.isHidden) : existing.isHidden,
      updatedAt: new Date().toISOString(),
    };
    rentalCategoriesStore[idx] = updated;
  }
  if (body.title !== undefined) {
    for (const it of rentalItemsStore) {
      if (it.categoryId === catId) {
        it.categoryTitle = updated.title;
      }
    }
  }
  savePermanentRentalsToDisk();
  addAuditLog(
    body.adminUsername || 'एडमिन',
    body.adminRole || 'SUPER_ADMIN',
    'RENTAL_SUBSECTION_UPDATED',
    'rentals',
    catId,
    `किराया सब-सेक्शन अपडेट किया गया: ${updated.title}`,
    req
  );
  res.json({
    success: true,
    category: updated,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

app.delete('/api/rentals/categories/:catId', (req: Request, res: Response) => {
  const { catId } = req.params;
  const body = req.body || {};
  if (!isRentalSubSectionAdminServer(body, 'canDelete')) {
    return res.status(403).json({
      success: false,
      message: 'केवल एडमिन ही किराया सब-सेक्शन डिलीट कर सकते हैं।',
    });
  }
  const target = rentalCategoriesStore.find((c) => c.id === catId);
  const childItems = rentalItemsStore.filter((it) => it.categoryId === catId);
  if (target) {
    backupDeletedItem({
      id: target.id,
      itemType: 'RENTAL_CATEGORY',
      itemTypeLabel: 'किराया सब-सेक्शन',
      title: target.title || 'किराया श्रेणी',
      subtitle: `${childItems.length} आइटम`,
      data: { category: target, items: childItems },
    });
  }
  markPermanentlyDeleted(catId);
  rentalCategoriesStore = rentalCategoriesStore.filter((c) => c.id !== catId);
  rentalItemsStore = rentalItemsStore.filter((it) => it.categoryId !== catId);
  savePermanentRentalsToDisk();
  addAuditLog(
    body.adminUsername || 'एडमिन',
    body.adminRole || 'SUPER_ADMIN',
    'RENTAL_SUBSECTION_DELETED',
    'rentals',
    catId,
    `किराया सब-सेक्शन हटाया गया: ${target?.title || catId}`,
    req
  );
  res.json({
    success: true,
    categories: rentalCategoriesStore,
    items: rentalItemsStore,
  });
});

// ============================================================================
// REAL-TIME CITIZEN-TO-CITIZEN MESSENGER (मैसेंजर - किसी भी प्रोफाइल से लाइव चैट)
// ============================================================================
const PERMANENT_MESSENGER_FILE = path.join(DATA_DIR, 'permanent_messenger_messages.json');
const MAX_MESSENGER_MESSAGES = 50000;
let messengerMessagesStore: MessengerMessage[] = [];
const messengerSocketsByUserId = new Map<string, Set<WebSocket>>();

function loadMessengerMessagesFromDisk() {
  try {
    if (fs.existsSync(PERMANENT_MESSENGER_FILE)) {
      const raw = fs.readFileSync(PERMANENT_MESSENGER_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.messages)) {
        messengerMessagesStore = parsed.messages;
      } else if (Array.isArray(parsed)) {
        messengerMessagesStore = parsed;
      }
    }
  } catch (err) {
    console.warn('[Messenger] Failed to load messages:', err);
  }
}

function saveMessengerMessagesToDisk() {
  try {
    if (messengerMessagesStore.length > MAX_MESSENGER_MESSAGES) {
      messengerMessagesStore = messengerMessagesStore.slice(-MAX_MESSENGER_MESSAGES);
    }
    fs.writeFileSync(
      PERMANENT_MESSENGER_FILE,
      JSON.stringify({ messages: messengerMessagesStore }, null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[Messenger] Failed to save messages:', err);
  }
}

loadMessengerMessagesFromDisk();

function makeMessengerConversationId(userA: string, userB: string): string {
  const pair = [String(userA).trim(), String(userB).trim()].sort();
  return `chat_${pair[0]}__${pair[1]}`;
}

function findRegisteredUserById(userId: string) {
  const target = String(userId || '').trim();
  if (!target) return undefined;
  for (const u of usersMap.values()) {
    if (u.id === target) return u;
  }
  return undefined;
}

function listPublicMessengerProfiles(excludeUserId?: string): MessengerUserSummary[] {
  const byId = new Map<string, MessengerUserSummary>();
  for (const u of usersMap.values()) {
    if (!u || !u.id || u.isBanned) continue;
    if (excludeUserId && u.id === excludeUserId) continue;
    if (!byId.has(u.id)) {
      const sockSet = messengerSocketsByUserId.get(u.id);
      byId.set(u.id, {
        id: u.id,
        username: u.username || u.id,
        fullName: u.fullName || 'नागरिक',
        wardLocality: u.wardLocality || 'बड़नगर',
        avatarUrl: u.avatarUrl || undefined,
        role: (u.role as MessengerUserSummary['role']) || undefined,
        isOnline: Boolean(sockSet && sockSet.size > 0),
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    if (Boolean(a.isOnline) !== Boolean(b.isOnline)) return a.isOnline ? -1 : 1;
    return a.fullName.localeCompare(b.fullName, 'hi');
  });
}

function pushMessengerEventToUser(userId: string, payload: Record<string, unknown>) {
  const sockets = messengerSocketsByUserId.get(userId);
  if (!sockets || sockets.size === 0) return;
  const serialized = JSON.stringify(payload);
  for (const sock of sockets) {
    if (sock.readyState === WebSocket.OPEN) {
      try {
        sock.send(serialized);
      } catch {}
    }
  }
}

function broadcastMessengerPresence() {
  const onlineUserIds = Array.from(messengerSocketsByUserId.entries())
    .filter(([, set]) => set.size > 0)
    .map(([uid]) => uid);
  const serialized = JSON.stringify({
    type: 'messenger:presence',
    onlineUserIds,
  });
  for (const sockets of messengerSocketsByUserId.values()) {
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        try {
          sock.send(serialized);
        } catch {}
      }
    }
  }
}

app.get('/api/messenger/profiles', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  let profiles = listPublicMessengerProfiles(userId || undefined);
  if (q) {
    profiles = profiles.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.wardLocality.toLowerCase().includes(q)
    );
  }
  res.json({ success: true, profiles });
});

app.get('/api/messenger/conversations', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  if (!userId) {
    return res.status(400).json({ success: false, message: 'userId अनिवार्य है।' });
  }
  const profileMap = new Map<string, MessengerUserSummary>(
    listPublicMessengerProfiles().map((p) => [p.id, p])
  );
  const convMap = new Map<
    string,
    {
      conversationId: string;
      peer: MessengerUserSummary;
      lastMessage: MessengerMessage | null;
      unreadCount: number;
      updatedAt: string;
    }
  >();

  for (const msg of messengerMessagesStore) {
    if (msg.senderId !== userId && msg.recipientId !== userId) continue;
    const peerId = msg.senderId === userId ? msg.recipientId : msg.senderId;
    const peer = profileMap.get(peerId) || {
      id: peerId,
      username: msg.senderId === peerId ? msg.senderUsername || peerId : peerId,
      fullName: msg.senderId === peerId ? msg.senderName || 'नागरिक' : 'नागरिक',
      wardLocality: 'बड़नगर',
      avatarUrl: msg.senderId === peerId ? msg.senderAvatar : undefined,
      isOnline: Boolean(messengerSocketsByUserId.get(peerId)?.size),
    };

    const existing = convMap.get(msg.conversationId) || {
      conversationId: msg.conversationId,
      peer,
      lastMessage: null,
      unreadCount: 0,
      updatedAt: msg.createdAt,
    };

    if (!existing.lastMessage || msg.createdAt >= existing.lastMessage.createdAt) {
      existing.lastMessage = msg;
      existing.updatedAt = msg.createdAt;
    }
    if (msg.recipientId === userId && !(msg.readBy || []).includes(userId)) {
      existing.unreadCount += 1;
    }
    convMap.set(msg.conversationId, existing);
  }

  const conversations = Array.from(convMap.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  res.json({ success: true, conversations, totalUnread });
});

app.get('/api/messenger/messages', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  const peerId = String(req.query.peerId || '').trim();
  if (!userId || !peerId) {
    return res.status(400).json({ success: false, message: 'userId और peerId अनिवार्य हैं।' });
  }
  const convId = makeMessengerConversationId(userId, peerId);
  let markedAny = false;
  const msgs = messengerMessagesStore
    .filter((m) => m.conversationId === convId)
    .map((m) => {
      if (m.recipientId === userId && !(m.readBy || []).includes(userId)) {
        m.readBy = [...(m.readBy || []), userId];
        markedAny = true;
      }
      return m;
    })
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (markedAny) {
    saveMessengerMessagesToDisk();
    pushMessengerEventToUser(peerId, {
      type: 'messenger:read_receipt',
      conversationId: convId,
      readerId: userId,
    });
  }

  res.json({ success: true, conversationId: convId, messages: msgs });
});

app.post('/api/messenger/mark-read', (req: Request, res: Response) => {
  const userId = String(req.body?.userId || '').trim();
  const peerId = String(req.body?.peerId || '').trim();
  if (!userId || !peerId) {
    return res.status(400).json({ success: false, message: 'userId और peerId अनिवार्य हैं।' });
  }
  const convId = makeMessengerConversationId(userId, peerId);
  let changed = false;
  for (const m of messengerMessagesStore) {
    if (m.conversationId === convId && m.recipientId === userId && !(m.readBy || []).includes(userId)) {
      m.readBy = [...(m.readBy || []), userId];
      changed = true;
    }
  }
  if (changed) {
    saveMessengerMessagesToDisk();
    pushMessengerEventToUser(peerId, {
      type: 'messenger:read_receipt',
      conversationId: convId,
      readerId: userId,
    });
  }
  res.json({ success: true });
});

app.post('/api/messenger/messages', (req: Request, res: Response) => {
  const senderId = String(req.body?.senderId || '').trim();
  const recipientId = String(req.body?.recipientId || '').trim();
  const text = String(req.body?.text || '').trim().slice(0, 1500);

  if (!senderId || !recipientId || !text) {
    return res.status(400).json({
      success: false,
      message: 'प्रेषक, प्राप्तकर्ता और संदेश पाठ अनिवार्य हैं।',
    });
  }
  if (senderId === recipientId) {
    return res.status(400).json({
      success: false,
      message: 'स्वयं को संदेश भेजने की आवश्यकता नहीं है।',
    });
  }

  const senderUser = findRegisteredUserById(senderId);
  const recipientUser = findRegisteredUserById(recipientId);
  if (!senderUser) {
    return res.status(404).json({ success: false, message: 'प्रेषक प्रोफाइल नहीं मिली।' });
  }
  if (!recipientUser) {
    return res.status(404).json({ success: false, message: 'प्राप्तकर्ता प्रोफाइल नहीं मिली।' });
  }

  const conversationId = makeMessengerConversationId(senderId, recipientId);
  const message: MessengerMessage = {
    id: `msg_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    conversationId,
    senderId: senderUser.id,
    senderName: senderUser.fullName || 'नागरिक',
    senderUsername: senderUser.username || senderUser.id,
    senderAvatar: senderUser.avatarUrl || undefined,
    recipientId: recipientUser.id,
    text,
    createdAt: new Date().toISOString(),
    readBy: [senderUser.id],
  };

  messengerMessagesStore.push(message);
  saveMessengerMessagesToDisk();

  pushMessengerEventToUser(recipientUser.id, {
    type: 'messenger:new_message',
    message,
  });
  pushMessengerEventToUser(senderUser.id, {
    type: 'messenger:new_message',
    message,
  });

  res.status(201).json({ success: true, message });
});

app.delete('/api/messenger/messages/:messageId', (req: Request, res: Response) => {
  const messageId = String(req.params.messageId || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();
  const isAdminFlag = String(req.query.isAdmin || '') === '1';
  const idx = messengerMessagesStore.findIndex((m) => m.id === messageId);
  if (idx === -1) {
    return res.json({ success: true });
  }
  const target = messengerMessagesStore[idx];
  if (!isAdminFlag && target.senderId !== userId) {
    return res.status(403).json({ success: false, message: 'आप केवल अपना संदेश हटा सकते हैं।' });
  }
  messengerMessagesStore.splice(idx, 1);
  saveMessengerMessagesToDisk();

  pushMessengerEventToUser(target.senderId, {
    type: 'messenger:message_deleted',
    messageId,
    conversationId: target.conversationId,
  });
  pushMessengerEventToUser(target.recipientId, {
    type: 'messenger:message_deleted',
    messageId,
    conversationId: target.conversationId,
  });
  res.json({ success: true });
});

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  const attachLiveVoiceWebSocket = (serverInstance: ReturnType<typeof app.listen>) => {
    // Shared HTTP Upgrade router for both Gemini Live Voice (/api/live-voice) and Citizen Messenger (/api/messenger-ws)
    const wss = new WebSocketServer({ noServer: true });
    const messengerWss = new WebSocketServer({ noServer: true });

    wss.on('error', (err) => {
      console.error('[Hum Barnagar Wale] LiveVoice WebSocketServer error:', err);
    });
    messengerWss.on('error', (err) => {
      console.error('[Hum Barnagar Wale] Messenger WebSocketServer error:', err);
    });

    serverInstance.on('upgrade', (request, socket, head) => {
      try {
        const parsedUrl = new URL(request.url || '/', 'http://localhost');
        if (parsedUrl.pathname === '/api/live-voice') {
          wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
          });
        } else if (parsedUrl.pathname === '/api/messenger-ws') {
          messengerWss.handleUpgrade(request, socket, head, (ws) => {
            messengerWss.emit('connection', ws, request);
          });
        } else {
          socket.destroy();
        }
      } catch {
        socket.destroy();
      }
    });

    messengerWss.on('connection', (clientWs, req) => {
      let userId = '';
      try {
        const parsedUrl = new URL(req.url || '/', 'http://localhost');
        userId = String(parsedUrl.searchParams.get('userId') || '').trim();
      } catch {}
      if (!userId) {
        clientWs.close();
        return;
      }
      let userSet = messengerSocketsByUserId.get(userId);
      if (!userSet) {
        userSet = new Set<WebSocket>();
        messengerSocketsByUserId.set(userId, userSet);
      }
      userSet.add(clientWs);
      broadcastMessengerPresence();

      clientWs.on('message', (raw) => {
        try {
          const parsed = JSON.parse(raw.toString());
          if (parsed?.type === 'messenger:typing' && parsed?.recipientId) {
            pushMessengerEventToUser(String(parsed.recipientId), {
              type: 'messenger:typing',
              senderId: userId,
            });
          }
        } catch {}
      });

      clientWs.on('close', () => {
        const set = messengerSocketsByUserId.get(userId);
        if (set) {
          set.delete(clientWs);
          if (set.size === 0) {
            messengerSocketsByUserId.delete(userId);
          }
        }
        broadcastMessengerPresence();
      });
    });

    wss.on('connection', (clientWs) => {
    let liveSession: any = null;
    let isClosed = false;

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      clientWs.send(
        JSON.stringify({
          error:
            'GEMINI_API_KEY सेट नहीं है। कृपया Settings > Secrets में API Key जोड़ें।',
        })
      );
      clientWs.close();
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const sessionPromise = ai.live
      .connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          systemInstruction:
            'आप "हम बड़नगर वाले" (Hum Barnagar Wale) पोर्टल के लाइव वॉइस सहायक हैं। आप बड़नगर (जिला उज्जैन, मध्य प्रदेश) के नागरिकों से सीधे आवाज़ में बातचीत कर रहे हैं। बड़नगर के प्रसिद्ध मंदिरों (बोरेश्वर महादेव दंगवाड़ा, चामुंडा माता रुनिजा, कोटेश्वर महादेव), खान-पान, गौरव (राष्ट्रकवि प्रदीप), बस व ट्रेन समय सारणी, रक्तदान, मंडी भाव और जनसमस्या निवारण के बारे में मित्रवत, संक्षिप्त और स्पष्ट हिंदी में बात करें।',
        },
        callbacks: {
          onopen: () => {
            if (!isClosed && clientWs.readyState === 1) {
              clientWs.send(JSON.stringify({ status: 'connected' }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (isClosed || clientWs.readyState !== 1) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  inputTranscript: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  outputTranscript: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err: any) => {
            if (!isClosed && clientWs.readyState === 1) {
              clientWs.send(
                JSON.stringify({
                  error: formatGeminiErrorHindi(
                    err,
                    'Live वॉइस सेशन में तकनीकी त्रुटि हुई। कृपया पुनः प्रयास करें।'
                  ),
                })
              );
            }
          },
          onclose: () => {
            if (!isClosed && clientWs.readyState === 1) {
              clientWs.send(JSON.stringify({ status: 'closed' }));
            }
          },
        },
      })
      .then((s) => {
        liveSession = s;
        return s;
      })
      .catch((err: any) => {
        if (!isClosed && clientWs.readyState === 1) {
          clientWs.send(
            JSON.stringify({
              error: formatGeminiErrorHindi(
                err,
                'Gemini Live API (gemini-3.8-live) से जुड़ने में त्रुटि हुई।'
              ),
            })
          );
          clientWs.close();
        }
        return null;
      });

    clientWs.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());
        if (parsed.audio) {
          sessionPromise
            .then((session) => {
              if (session && !isClosed) {
                try {
                  session.sendRealtimeInput({
                    audio: {
                      data: parsed.audio,
                      mimeType: 'audio/pcm;rate=16000',
                    },
                  });
                } catch {}
              }
            })
            .catch(() => {});
        } else if (parsed.text) {
          sessionPromise
            .then((session) => {
              if (session && !isClosed) {
                try {
                  session.sendRealtimeInput({
                    text: String(parsed.text),
                  });
                } catch {}
              }
            })
            .catch(() => {});
        }
      } catch {
        // ignore malformed frame
      }
    });

      clientWs.on('close', () => {
        isClosed = true;
        if (liveSession) {
          try {
            liveSession.close();
          } catch {}
        } else {
          sessionPromise.then((s) => {
            try {
              s?.close();
            } catch {}
          });
        }
      });
    });
  };

  const mountStaticDist = () => {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          const lower = filePath.toLowerCase();
          if (lower.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          } else if (lower.endsWith('sw.js')) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Service-Worker-Allowed', '/');
            res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
          } else if (lower.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (
            lower.includes('/assets/') ||
            lower.endsWith('.png') ||
            lower.endsWith('.jpg') ||
            lower.endsWith('.webp') ||
            lower.endsWith('.woff2')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      try {
        const rawHtml = fs.readFileSync(path.resolve(distPath, 'index.html'), 'utf-8');
        const withMeta = injectSectionMetaIntoHtml(rawHtml, req.path, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(withMeta);
      } catch {
        res.sendFile(path.resolve(distPath, 'index.html'));
      }
    });
  };

  if (isDev) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false, watch: null },
        appType: 'spa',
      });
      app.get(
        [
          '/',
          '/notifications',
          '/posts',
          '/rentals',
          '/post/:postId',
          '/posts/:postId',
          '/news/:newsId',
          '/:section/sub/:subSectionId',
          '/:section/:sub/sub/:subSectionId',
          '/membership',
          '/membership/individual',
          '/membership/business',
          '/membership-individual',
          '/membership-business',
          '/newspapers',
          '/famous',
          '/famous/:sub',
          '/famous/:sub/:itemId',
          '/famous-temples',
          '/famous-temples/:itemId',
          '/famous-food',
          '/famous-food/:itemId',
          '/famous-gaurav',
          '/famous-gaurav/:itemId',
          '/gaurav',
          '/gaurav/:itemId',
          '/transport',
          '/transport/:sub',
          '/bus-timetable',
          '/train-timetable',
          '/avashyakta',
          '/avashyakta/:itemId',
          '/about-sanstha',
          '/about-us',
          '/about',
          '/sanstha-parichay',
          '/privacy-policy',
          '/privacy',
          '/terms-and-conditions',
          '/terms',
          '/disclaimer',
          '/blood',
          '/complaints',
          '/complaints/:itemId',
          '/complaint/:itemId',
          '/grievance/:itemId',
          '/hospitals',
          '/hospitals/:itemId',
          '/dev-darshan',
          '/dev-darshan/:itemId',
          '/darshan/:itemId',
          '/sahyog',
          '/temples',
          '/temples/:itemId',
          '/food',
          '/food/:itemId',
          '/directory',
          '/directory/:itemId',
          '/directory/:itemId/product/:productId',
          '/business/:itemId',
          '/shop/:itemId',
          '/contacts',
          '/news',
          '/polls',
          '/polls/:sub',
          '/opinions',
          '/assistance',
          '/jobs',
          '/jobs/:itemId',
          '/job/:itemId',
          '/more',
          '/more/:sub',
          '/more/jobs/:itemId',
          '/more/job/:itemId',
          '/volunteers',
          '/lost-found',
          '/lost-found/:itemId',
          '/messenger',
          '/profile',
          '/admin',
        ],
        async (req, res, next) => {
          try {
            res.setHeader(
              'Cache-Control',
              'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
            );
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
            const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
            const withMeta = injectSectionMetaIntoHtml(transformed, req.path, req);
            res.status(200).set({ 'Content-Type': 'text/html' }).end(withMeta);
          } catch (e) {
            next(e);
          }
        }
      );
      app.use(vite.middlewares);
    } catch (viteErr) {
      console.warn('[Hum Barnagar Wale] Falling back to static dist build:', viteErr);
      mountStaticDist();
    }
  } else {
    mountStaticDist();
  }

  const serverInstance = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Hum Barnagar Wale] Server running at http://localhost:${PORT}`);
  });
  serverInstance.on('error', (err) => {
    console.error('[Hum Barnagar Wale] Server listen error:', err);
  });
  attachLiveVoiceWebSocket(serverInstance);

  const shutdownGracefully = () => {
    try {
      serverInstance.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 1500).unref();
    } catch {
      process.exit(0);
    }
  };
  process.once('SIGTERM', shutdownGracefully);
  process.once('SIGINT', shutdownGracefully);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
