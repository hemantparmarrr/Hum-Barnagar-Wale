import React, { useState, useEffect, useRef } from 'react';
import { downloadAdminCsv } from '../utils/adminExport';
import { formatSocialPostDate } from '../utils/hindiDateFormatter';
import {
  Droplet,
  AlertTriangle,
  Store,
  HandHeart,
  GraduationCap,
  Megaphone,
  Building2,
  Hospital,
  Vote,
  HeartHandshake,
  Users2,
  HelpCircle,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  MessageSquareShare,
  Heart,
  MessageCircle,
  Image as ImageIcon,
  Video as VideoIcon,
  Send,
  RefreshCw,
  Trash2,
  AlertCircle,
  X,
  Wheat,
  FileSpreadsheet,
  Edit3,
  CheckCircle2,
  Plus,
  Clock,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  SlidersHorizontal,
  RotateCcw,
  Newspaper,
  Wrench,
  Info,
  Eye,
  EyeOff,
  Layers,
  Save,
  Share2,
  Copy,
  Check,
  Link2,
  MoreVertical,
  MoreHorizontal,
  Bus,
  ThumbsUp,
  Globe,
  Smile,
  Tag,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Pin,
  Flag,
  Search,
  Lock,
  UserPlus,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  SocialPostDraft,
  getSocialPostDraftKey,
  readDraft,
  writeDraft,
  clearDraft,
  formatDraftSavedTime,
} from '../utils/draftStorage';
import {
  DonationCampaign,
  CivicComplaint,
  User as UserType,
  SocialPost,
  PostReactionType,
  SocialStory,
  SectionArchitectureConfig,
  BusinessListing,
  HomeSearchBarConfig,
  FriendshipState,
  UserPostPrivacyMode,
} from '../types';
import {
  HomeGlobalSearchBar,
  DEFAULT_HOME_SEARCH_BAR_CONFIG,
  GlobalSearchDataset,
  GlobalSearchResultItem,
} from './HomeGlobalSearchBar';

interface HomeViewProps {
  mode?: 'HOME' | 'POSTS';
  onSelectService: (serviceId: string) => void;
  featuredCampaign: DonationCampaign | null;
  onOpenContributeModal: (campaign: DonationCampaign) => void;
  complaints: CivicComplaint[];
  onTrackTicket: (ticketNumber: string) => void;
  currentUser: UserType | null;
  onOpenAuthModal: (mode?: 'SIGNIN' | 'SIGNUP') => void;
  isAdmin?: boolean;
  isSuperOrMainAdmin?: boolean;
  socialPosts: SocialPost[];
  stories?: SocialStory[];
  onCreateStory?: (story: { imageUrl: string; caption?: string }) => Promise<void>;
  onLikeStory?: (storyId: string) => Promise<void>;
  onDeleteStory?: (storyId: string) => Promise<void>;
  onCreateSocialPost: (post: {
    content: string;
    mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
    mediaUrl?: string;
    mediaUrls?: string[];
    visibility?: 'PUBLIC' | 'PRIVATE';
  }) => Promise<SocialPost | void>;
  onLikeSocialPost: (postId: string, reaction?: PostReactionType) => Promise<void>;
  onCommentSocialPost?: (postId: string, comment: string) => Promise<void>;
  onUpdateSocialPost?: (
    postId: string,
    data: {
      content: string;
      mediaType?: 'TEXT' | 'IMAGE' | 'VIDEO';
      mediaUrl?: string;
      mediaUrls?: string[];
      visibility?: 'PUBLIC' | 'PRIVATE';
    }
  ) => Promise<void>;
  onDeleteSocialPost?: (postId: string) => Promise<void>;
  onRefreshSocialFeed?: () => Promise<void>;
  isRefreshingSocial?: boolean;
  onOpenAdminPortal?: () => void;
  homeSectionOrder?: string[];
  serviceCardsOrder?: string[];
  headerNavOrder?: string[];
  disabledSections?: string[];
  sectionArchitecture?: SectionArchitectureConfig;
  onUpdateSectionArchitecture?: (next: SectionArchitectureConfig) => Promise<void> | void;
  onUpdateLayoutOrder?: (payload: {
    homeSectionOrder?: string[];
    serviceCardsOrder?: string[];
    headerNavOrder?: string[];
    disabledSections?: string[];
    reset?: boolean;
  }) => Promise<void>;
  selectedPostId?: string;
  onSelectPost?: (postId: string | null) => void;
  businesses?: BusinessListing[];
  savedPostIds?: string[];
  onToggleSavePost?: (postId: string) => void;
  onTogglePinPost?: (
    postId: string,
    options?: { durationHours?: number; durationLabel?: string; unpin?: boolean }
  ) => Promise<void> | void;
  onReportPost?: (postId: string, reason: string, details?: string) => Promise<void> | void;
  onShareBusinessToPost?: (biz: BusinessListing) => Promise<void> | void;
  onOpenNewspaperFolder?: (newspaperId?: string, dateKey?: string) => void;
  middleAdSlot?: React.ReactNode;
  searchBarConfig?: HomeSearchBarConfig;
  onUpdateSearchBarConfig?: (next: HomeSearchBarConfig) => Promise<void> | void;
  globalSearchDataset?: GlobalSearchDataset;
  onSelectGlobalSearchResult?: (item: GlobalSearchResultItem) => void;
  friendshipState?: FriendshipState;
  onOpenFriendsModal?: (tab?: 'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT') => void;
  onSendFriendRequest?: (target: {
    toUserId: string;
    toName: string;
    toMobile: string;
    toUsername?: string;
    toAvatarUrl?: string;
    toWardLocality?: string;
  }) => Promise<void>;
  onRespondFriendRequest?: (
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'CANCEL'
  ) => Promise<void>;
  onUpdateUserPostPrivacy?: (payload: {
    targetUserId?: string;
    targetMobile?: string;
    targetUsername?: string;
    mode: UserPostPrivacyMode;
  }) => Promise<{ success?: boolean; message?: string } | void>;
}

// Nudity-Only Filter List (केवल नग्न ही रोकें)
const NUDITY_KEYWORDS = [
  'nude', 'naked', 'nudity', 'porn', 'porno', 'xxx', 'xvideos', 'xnxx',
  'नग्न', 'नग्नता', 'निर्वस्त्र', 'पोर्न'
];

function containsAdultContent(text?: string, fileName?: string): boolean {
  const combined = `${text || ''} ${fileName || ''}`.toLowerCase();
  if (!combined.trim()) return false;
  for (const word of NUDITY_KEYWORDS) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[\\s.,!?;:"'()\\[\\]/\\\\_-])${escaped}($|[\\s.,!?;:"'()\\[\\]/\\\\_-])`, 'i');
    if (regex.test(combined)) {
      return true;
    }
  }
  return false;
}

// Helper: Read any file (video or image) as Data URL via Promise
function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('फाइल पढ़ने में त्रुटि हुई।'));
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        resolve(result);
      } else {
        reject(new Error('फाइल डेटा खाली है।'));
      }
    };
    reader.readAsDataURL(file);
  });
}

const ALL_IMAGE_ACCEPT =
  'image/*,.jpg,.jpeg,.png,.gif,.webp,.avif,.heic,.heif,.bmp,.svg,.svgz,.tiff,.tif,.ico,.cur,.jfif,.pjpeg,.pjp,.apng,.raw,.dng,.cr2,.nef,.arw,.orf,.rw2,.psd,.jp2,.j2k,.jxl,.tga,.ppm,*/*';
const ALL_VIDEO_ACCEPT =
  'video/*,.mp4,.m4v,.mov,.qt,.webm,.mkv,.mk3d,.3gp,.3g2,.3gpp,.3gpp2,.avi,.divx,.flv,.f4v,.wmv,.asf,.mpeg,.mpg,.mpe,.m1v,.m2v,.mpv,.ogv,.ogg,.ts,.mts,.m2ts,.vob,.rm,.rmvb,*/*';
const ALL_MEDIA_ACCEPT = 'image/*,video/*,*/*';

const VIDEO_EXT_REGEX =
  /\.(mp4|m4v|mov|qt|webm|mkv|mk3d|mks|3gp|3g2|3gpp|3gpp2|avi|divx|flv|f4v|f4p|wmv|asf|mpeg|mpg|mpe|m1v|m2v|mp2|mpv|ogv|ogg|ts|mts|m2ts|vob|rm|rmvb|vcd|svcd|drc|gifv|mng|yuv|amv|mxf|roq|nsv)$/i;

const IMAGE_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  pjpeg: 'image/jpeg',
  pjp: 'image/jpeg',
  png: 'image/png',
  apng: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  svgz: 'image/svg+xml',
  heic: 'image/heic',
  heif: 'image/heif',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  ico: 'image/x-icon',
  cur: 'image/x-icon',
  jp2: 'image/jp2',
  j2k: 'image/jp2',
  jxl: 'image/jxl',
};

const VIDEO_MIME_MAP: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/mp4',
  qt: 'video/mp4',
  '3gp': 'video/mp4',
  '3g2': 'video/mp4',
  '3gpp': 'video/mp4',
  '3gpp2': 'video/mp4',
  mkv: 'video/webm',
  mk3d: 'video/webm',
  webm: 'video/webm',
  ogv: 'video/ogg',
  ogg: 'video/ogg',
  avi: 'video/mp4',
  divx: 'video/mp4',
  flv: 'video/mp4',
  f4v: 'video/mp4',
  wmv: 'video/mp4',
  asf: 'video/mp4',
  mpeg: 'video/mp4',
  mpg: 'video/mp4',
  mpe: 'video/mp4',
  ts: 'video/mp4',
  mts: 'video/mp4',
  m2ts: 'video/mp4',
  vob: 'video/mp4',
};

function isVideoFile(file: File, forcedType?: 'IMAGE' | 'VIDEO'): boolean {
  if (forcedType === 'VIDEO') return true;
  if (forcedType === 'IMAGE') return false;
  if (file.type && file.type.toLowerCase().startsWith('video/')) return true;
  return VIDEO_EXT_REGEX.test(file.name || '');
}

// Sniff magic bytes from first 16 bytes of a File to detect true image/video kind and MIME even when file.type is empty or application/octet-stream
async function sniffFileMagicKindAndMime(
  file: File,
  forcedType?: 'IMAGE' | 'VIDEO'
): Promise<{ kind: 'IMAGE' | 'VIDEO'; mime: string }> {
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const rawType = (file.type || '').toLowerCase().trim();

  try {
    const slice = file.slice(0, 24);
    const buf = new Uint8Array(await slice.arrayBuffer());
    if (buf.length >= 4) {
      // JPEG: FF D8 FF
      if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return { kind: 'IMAGE', mime: 'image/jpeg' };
      }
      // PNG: 89 50 4E 47
      if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        return { kind: 'IMAGE', mime: 'image/png' };
      }
      // GIF: 47 49 46 38
      if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
        return { kind: 'IMAGE', mime: 'image/gif' };
      }
      // BMP: 42 4D
      if (buf[0] === 0x42 && buf[1] === 0x4d) {
        return { kind: 'IMAGE', mime: 'image/bmp' };
      }
      // TIFF: 49 49 2A 00 or 4D 4D 00 2A
      if (
        (buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0x00) ||
        (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0x00 && buf[3] === 0x2a)
      ) {
        return { kind: 'IMAGE', mime: 'image/tiff' };
      }
      // RIFF container: WEBP vs AVI
      if (
        buf.length >= 12 &&
        buf[0] === 0x52 &&
        buf[1] === 0x49 &&
        buf[2] === 0x46 &&
        buf[3] === 0x46
      ) {
        if (buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) {
          return { kind: 'IMAGE', mime: 'image/webp' };
        }
        if (buf[8] === 0x41 && buf[9] === 0x56 && buf[10] === 0x49 && buf[11] === 0x20) {
          return { kind: 'VIDEO', mime: 'video/mp4' };
        }
      }
      // EBML (WebM / MKV): 1A 45 DF A3
      if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
        return { kind: 'VIDEO', mime: 'video/webm' };
      }
      // Ogg: 4F 67 67 53
      if (buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) {
        return { kind: 'VIDEO', mime: 'video/ogg' };
      }
      // FLV: 46 4C 56 01
      if (buf[0] === 0x46 && buf[1] === 0x4c && buf[2] === 0x56 && buf[3] === 0x01) {
        return { kind: 'VIDEO', mime: 'video/mp4' };
      }
      // ISO Base Media File Format (ftyp at bytes 4..7): MP4 / MOV / 3GP / M4V vs AVIF / HEIC
      if (
        buf.length >= 12 &&
        buf[4] === 0x66 &&
        buf[5] === 0x74 &&
        buf[6] === 0x79 &&
        buf[7] === 0x70
      ) {
        const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]).toLowerCase();
        if (brand === 'avif' || brand === 'avis') {
          return { kind: 'IMAGE', mime: 'image/avif' };
        }
        if (
          brand === 'heic' ||
          brand === 'heix' ||
          brand === 'hevc' ||
          brand === 'heim' ||
          brand === 'heis' ||
          brand === 'mif1' ||
          brand === 'msf1'
        ) {
          if (forcedType === 'VIDEO' || rawType.startsWith('video/') || VIDEO_EXT_REGEX.test(file.name || '')) {
            return { kind: 'VIDEO', mime: 'video/mp4' };
          }
          return { kind: 'IMAGE', mime: 'image/heic' };
        }
        return { kind: 'VIDEO', mime: 'video/mp4' };
      }
    }
  } catch {}

  if (forcedType === 'VIDEO' || rawType.startsWith('video/') || VIDEO_EXT_REGEX.test(file.name || '')) {
    const vMime =
      VIDEO_MIME_MAP[ext] ||
      (rawType.startsWith('video/') &&
      !['video/quicktime', 'video/x-matroska', 'video/x-msvideo', 'video/3gpp', 'video/3gpp2'].includes(
        rawType
      )
        ? rawType
        : 'video/mp4');
    return { kind: 'VIDEO', mime: vMime };
  }

  const iMime =
    IMAGE_MIME_MAP[ext] || (rawType.startsWith('image/') ? rawType : 'image/jpeg');
  return { kind: 'IMAGE', mime: iMime };
}

// Helper: Validate video duration in seconds via offscreen HTML5 video element
function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    try {
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      };
      const timeoutId = window.setTimeout(() => {
        cleanup();
        resolve(0);
      }, 6000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timeoutId);
        const dur = Number(video.duration);
        cleanup();
        resolve(Number.isFinite(dur) && dur > 0 ? dur : 0);
      };
      video.onerror = () => {
        window.clearTimeout(timeoutId);
        cleanup();
        resolve(0);
      };
      video.src = objectUrl;
    } catch {
      resolve(0);
    }
  });
}

function normalizeImageDataUrlMime(dataUrl: string, file: File, detectedMime?: string): string {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const targetMime =
    detectedMime && detectedMime.startsWith('image/')
      ? detectedMime
      : IMAGE_MIME_MAP[ext] ||
        (file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg');

  const base64Idx = dataUrl.indexOf(';base64,');
  if (base64Idx !== -1) {
    return `data:${targetMime}${dataUrl.slice(base64Idx)}`;
  }
  return dataUrl;
}

function normalizeVideoDataUrlMime(dataUrl: string, file: File, detectedMime?: string): string {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  let targetMime =
    detectedMime && detectedMime.startsWith('video/')
      ? detectedMime
      : VIDEO_MIME_MAP[ext] ||
        (file.type && file.type.startsWith('video/') ? file.type.toLowerCase() : 'video/mp4');

  if (
    targetMime === 'video/quicktime' ||
    targetMime === 'video/x-m4v' ||
    targetMime === 'video/3gpp' ||
    targetMime === 'video/3gpp2' ||
    targetMime === 'video/x-msvideo' ||
    targetMime === 'video/mp2t' ||
    targetMime === 'video/x-flv' ||
    targetMime === 'video/x-ms-wmv'
  ) {
    targetMime = 'video/mp4';
  } else if (targetMime === 'video/x-matroska') {
    targetMime = 'video/webm';
  }

  const base64Idx = dataUrl.indexOf(';base64,');
  if (base64Idx !== -1) {
    return `data:${targetMime}${dataUrl.slice(base64Idx)}`;
  }
  return dataUrl;
}

function isCanvasBlankOrBlack(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): boolean {
  try {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return true;
    const samplePoints = [
      [Math.floor(w * 0.5), Math.floor(h * 0.5)],
      [Math.floor(w * 0.25), Math.floor(h * 0.25)],
      [Math.floor(w * 0.75), Math.floor(h * 0.25)],
      [Math.floor(w * 0.25), Math.floor(h * 0.75)],
      [Math.floor(w * 0.75), Math.floor(h * 0.75)],
      [Math.floor(w * 0.5), Math.floor(h * 0.2)],
      [Math.floor(w * 0.5), Math.floor(h * 0.8)],
    ];
    let nonBlackCount = 0;
    for (const [sx, sy] of samplePoints) {
      const pixel = ctx.getImageData(Math.max(0, sx), Math.max(0, sy), 1, 1).data;
      if (pixel[0] > 3 || pixel[1] > 3 || pixel[2] > 3) {
        nonBlackCount++;
      }
    }
    return nonBlackCount === 0;
  } catch {
    return false;
  }
}

// Helper: Compress & normalize any image format (JPG, PNG, WEBP, GIF, AVIF, BMP, TIFF, SVG, HEIC, ICO, RAW, etc.) for 100% browser preview
async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.85
): Promise<string> {
  const { mime: detectedMime } = await sniffFileMagicKindAndMime(file, 'IMAGE');
  const rawDataUrl = await readFileAsDataUrl(file);
  const dataUrl = normalizeImageDataUrlMime(rawDataUrl, file, detectedMime);

  // Keep animated GIF and vector SVG untouched so animation/vector quality is preserved
  if (
    detectedMime === 'image/gif' ||
    detectedMime === 'image/svg+xml' ||
    /\.(gif|svg|svgz)$/i.test(file.name || '')
  ) {
    return dataUrl;
  }

  // Try modern createImageBitmap first (handles BMP, ICO, WEBP, AVIF, PNG, JPEG, and browser-supported HEIC/TIFF)
  if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
    const needsConversionOrResize =
      file.size > 2.2 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(detectedMime);

    if (needsConversionOrResize) {
      try {
        const bitmap = await createImageBitmap(file);
        let width = bitmap.width;
        let height = bitmap.height;
        if (width > 0 && height > 0) {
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
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(bitmap, 0, 0, width, height);
            if (typeof bitmap.close === 'function') bitmap.close();
            if (!isCanvasBlankOrBlack(canvas, ctx)) {
              const out = canvas.toDataURL('image/jpeg', quality);
              if (out && out.length > 512) return out;
            }
          } else if (typeof bitmap.close === 'function') {
            bitmap.close();
          }
        }
      } catch {}
    } else {
      return dataUrl;
    }
  } else if (
    file.size <= 2.2 * 1024 * 1024 &&
    ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(detectedMime)
  ) {
    return dataUrl;
  }

  // Fallback to HTMLImageElement + ObjectURL decoding
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const cleanup = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
    };

    const img = new Image();
    img.onerror = () => {
      cleanup();
      resolve(dataUrl);
    };
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          try {
            await img.decode();
          } catch {}
        }
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          cleanup();
          resolve(dataUrl);
          return;
        }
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
          cleanup();
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        if (isCanvasBlankOrBlack(canvas, ctx)) {
          cleanup();
          resolve(dataUrl);
          return;
        }

        const compressed = canvas.toDataURL('image/jpeg', quality);
        cleanup();
        if (!compressed || compressed.length < 512) {
          resolve(dataUrl);
          return;
        }
        resolve(compressed);
      } catch {
        cleanup();
        resolve(dataUrl);
      }
    };
    img.src = objectUrl;
  });
}

// Convert any base64 data URL into a Blob Object URL for reliable browser preview of large/non-standard media
function dataUrlToBlobUrl(dataUrl: string, overrideMime?: string): string | null {
  try {
    if (!dataUrl || !dataUrl.startsWith('data:')) return null;
    const base64Marker = ';base64,';
    const base64Idx = dataUrl.indexOf(base64Marker);
    if (base64Idx === -1) return null;
    const header = dataUrl.slice(5, base64Idx);
    const rawMime = header.split(';')[0] || 'application/octet-stream';
    const finalMime = overrideMime || rawMime;
    const b64Data = dataUrl.slice(base64Idx + base64Marker.length);
    const byteChars = atob(b64Data);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      bytes[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([bytes.buffer], { type: finalMime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

// Universal Image Renderer with automatic Blob URL & MIME fallback so every image format previews reliably
const UniversalPostImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void;
}> = ({ src, alt, className, onClick }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [triedBlobFallback, setTriedBlobFallback] = useState(false);

  useEffect(() => {
    setTriedBlobFallback(false);
    if (
      src &&
      src.startsWith('data:') &&
      !src.startsWith('data:image/') &&
      src.includes(';base64,')
    ) {
      const idx = src.indexOf(';base64,');
      setResolvedSrc(`data:image/jpeg${src.slice(idx)}`);
    } else {
      setResolvedSrc(src);
    }
  }, [src]);

  useEffect(() => {
    return () => {
      if (resolvedSrc && resolvedSrc.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(resolvedSrc);
        } catch {}
      }
    };
  }, [resolvedSrc]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onClick={onClick}
      onError={() => {
        if (!triedBlobFallback && src && src.startsWith('data:')) {
          setTriedBlobFallback(true);
          const blobUrl = dataUrlToBlobUrl(src, 'image/jpeg');
          if (blobUrl) {
            setResolvedSrc(blobUrl);
          }
        }
      }}
      className={className}
    />
  );
};

// Universal Video Player that converts base64 data URLs to Blob Object URLs with multi-source & auto-pause on scroll out of view
const UniversalPostVideo: React.FC<{
  src: string;
  className?: string;
}> = ({ src, className }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoSrc, setVideoSrc] = useState<string>(src);
  const [mp4BlobSrc, setMp4BlobSrc] = useState<string | null>(null);
  const [webmBlobSrc, setWebmBlobSrc] = useState<string | null>(null);

  useEffect(() => {
    let createdMp4: string | null = null;
    let createdWebm: string | null = null;

    if (src && src.startsWith('data:')) {
      createdMp4 = dataUrlToBlobUrl(src, 'video/mp4');
      createdWebm = dataUrlToBlobUrl(src, 'video/webm');
      setMp4BlobSrc(createdMp4);
      setWebmBlobSrc(createdWebm);
      setVideoSrc(createdMp4 || src);
    } else {
      setMp4BlobSrc(null);
      setWebmBlobSrc(null);
      setVideoSrc(src);
    }

    return () => {
      if (createdMp4) {
        try {
          URL.revokeObjectURL(createdMp4);
        } catch {}
      }
      if (createdWebm) {
        try {
          URL.revokeObjectURL(createdWebm);
        } catch {}
      }
    };
  }, [src]);

  // Auto-pause video when scrolled out of visible viewport
  useEffect(() => {
    const vidEl = videoRef.current;
    if (!vidEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && !vidEl.paused) {
            try {
              vidEl.pause();
            } catch {}
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(vidEl);
    return () => {
      observer.disconnect();
    };
  }, [videoSrc]);

  return (
    <video
      ref={videoRef}
      key={videoSrc}
      controls
      playsInline
      preload="metadata"
      onPlay={(e) => {
        const currentVid = e.currentTarget;
        document.querySelectorAll('video').forEach((otherVid) => {
          if (otherVid !== currentVid && !otherVid.paused) {
            try {
              otherVid.pause();
            } catch {}
          }
        });
      }}
      onLoadedData={(e) => {
        const vid = e.currentTarget;
        if (vid.currentTime === 0) {
          try {
            vid.currentTime = 0.05;
          } catch {}
        }
      }}
      className={className}
    >
      {mp4BlobSrc && <source src={mp4BlobSrc} type="video/mp4" />}
      {webmBlobSrc && <source src={webmBlobSrc} type="video/webm" />}
      <source src={videoSrc} type="video/mp4" />
      <source src={videoSrc} type="video/webm" />
      <source src={videoSrc} type="video/ogg" />
      <source src={videoSrc} />
      आपका ब्राउज़र इस वीडियो फॉर्मेट को सपोर्ट नहीं करता है।
    </video>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  mode = 'HOME',
  onSelectService,
  featuredCampaign,
  onOpenContributeModal,
  currentUser,
  onOpenAuthModal,
  isAdmin = false,
  isSuperOrMainAdmin = false,
  socialPosts,
  stories = [],
  onCreateStory,
  onLikeStory,
  onDeleteStory,
  onCreateSocialPost,
  onLikeSocialPost,
  onCommentSocialPost,
  onUpdateSocialPost,
  onDeleteSocialPost,
  onRefreshSocialFeed,
  isRefreshingSocial = false,
  onOpenAdminPortal,
  homeSectionOrder: propHomeSectionOrder,
  serviceCardsOrder: propServiceCardsOrder,
  headerNavOrder: propHeaderNavOrder,
  disabledSections = [],
  sectionArchitecture,
  onUpdateSectionArchitecture,
  onUpdateLayoutOrder,
  selectedPostId,
  onSelectPost,
  businesses = [],
  savedPostIds = [],
  onToggleSavePost,
  onTogglePinPost,
  onReportPost,
  onShareBusinessToPost,
  onOpenNewspaperFolder,
  middleAdSlot,
  searchBarConfig,
  onUpdateSearchBarConfig,
  globalSearchDataset,
  onSelectGlobalSearchResult,
  friendshipState = { friends: [], incomingRequests: [], outgoingRequests: [] },
  onOpenFriendsModal,
  onSendFriendRequest,
  onRespondFriendRequest,
  onUpdateUserPostPrivacy,
}) => {
  const [showSectionOrderPanel, setShowSectionOrderPanel] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingServiceTitle, setEditingServiceTitle] = useState('');
  const [privacyBusyKey, setPrivacyBusyKey] = useState<string | null>(null);
  const [adminPrivacyNotice, setAdminPrivacyNotice] = useState<string | null>(null);
  // Social Post Creation & Editing State (with Auto-Save Draft)
  const socialDraftKey = getSocialPostDraftKey(currentUser?.id);
  const initialSocialDraft = readDraft<SocialPostDraft>(socialDraftKey) || (currentUser?.id ? readDraft<SocialPostDraft>(getSocialPostDraftKey(null)) : null);
  const hasInitialSocialDraft = Boolean(
    initialSocialDraft &&
      (initialSocialDraft.postContent?.trim() ||
        initialSocialDraft.selectedFeeling ||
        (initialSocialDraft.selectedTags && initialSocialDraft.selectedTags.length > 0))
  );
  const currentUserPrivacyMode: UserPostPrivacyMode = !isAdmin
    ? (currentUser?.postPrivacyMode || 'PUBLIC')
    : 'PUBLIC';
  const isCurrentUserLockedPrivate =
    !isAdmin &&
    (currentUserPrivacyMode === 'PRIVATE' || currentUserPrivacyMode === 'ALWAYS_PRIVATE');
  const [postContent, setPostContent] = useState(
    hasInitialSocialDraft ? initialSocialDraft?.postContent || '' : ''
  );
  const [postVisibility, setPostVisibility] = useState<'PUBLIC' | 'PRIVATE'>(
    isCurrentUserLockedPrivate ? 'PRIVATE' : 'PUBLIC'
  );
  useEffect(() => {
    if (isCurrentUserLockedPrivate && postVisibility !== 'PRIVATE') {
      setPostVisibility('PRIVATE');
    }
  }, [isCurrentUserLockedPrivate, postVisibility]);
  const [mediaType, setMediaType] = useState<'TEXT' | 'IMAGE' | 'VIDEO'>('TEXT');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [mediaFileName, setMediaFileName] = useState<string | null>(null);
  const [showMediaInput, setShowMediaInput] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostContent, setEditingPostContent] = useState('');
  const [editingPostVisibility, setEditingPostVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [editingPostMediaType, setEditingPostMediaType] = useState<'TEXT' | 'IMAGE' | 'VIDEO'>('TEXT');
  const [editingPostMediaUrl, setEditingPostMediaUrl] = useState('');
  const [editingPostMediaUrls, setEditingPostMediaUrls] = useState<string[]>([]);
  const [isUploadingEditMedia, setIsUploadingEditMedia] = useState(false);
  const [savingPostEdit, setSavingPostEdit] = useState(false);
  const [quickFriendBusyKey, setQuickFriendBusyKey] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [postSuccessNotice, setPostSuccessNotice] = useState<string | null>(null);
  const [createdSharePost, setCreatedSharePost] = useState<SocialPost | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [copiedDirectUrlPostId, setCopiedDirectUrlPostId] = useState<string | null>(null);
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  // Facebook-Style Post Composer & Feed Enhancements
  const [isComposerExpanded, setIsComposerExpanded] = useState(hasInitialSocialDraft);
  const [selectedFeeling, setSelectedFeeling] = useState<string | null>(
    hasInitialSocialDraft ? initialSocialDraft?.selectedFeeling || null : null
  );
  const [showFeelingPicker, setShowFeelingPicker] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    hasInitialSocialDraft && Array.isArray(initialSocialDraft?.selectedTags)
      ? initialSocialDraft.selectedTags
      : []
  );
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [customTagInput, setCustomTagInput] = useState('');
  const [socialDraftSavedAt, setSocialDraftSavedAt] = useState<string | null>(
    hasInitialSocialDraft ? initialSocialDraft?.savedAt || null : null
  );
  const [socialDraftRestored, setSocialDraftRestored] = useState<boolean>(hasInitialSocialDraft);
  const [isSavingSocialDraft, setIsSavingSocialDraft] = useState<boolean>(false);
  const latestSocialDraftRef = useRef<{
    key: string;
    postContent: string;
    selectedFeeling: string | null;
    selectedTags: string[];
  }>({
    key: socialDraftKey,
    postContent: hasInitialSocialDraft ? initialSocialDraft?.postContent || '' : '',
    selectedFeeling: hasInitialSocialDraft ? initialSocialDraft?.selectedFeeling || null : null,
    selectedTags:
      hasInitialSocialDraft && Array.isArray(initialSocialDraft?.selectedTags)
        ? initialSocialDraft.selectedTags
        : [],
  });
  const socialDraftHydratedKeyRef = useRef<string>(socialDraftKey);
  const skipNextSocialDraftSaveRef = useRef<boolean>(hasInitialSocialDraft);

  // Restore saved draft if user session hydrates after initial mount
  useEffect(() => {
    if (socialDraftHydratedKeyRef.current === socialDraftKey) return;
    socialDraftHydratedKeyRef.current = socialDraftKey;
    const currentHasText =
      Boolean(latestSocialDraftRef.current.postContent.trim()) ||
      Boolean(latestSocialDraftRef.current.selectedFeeling) ||
      latestSocialDraftRef.current.selectedTags.length > 0;
    if (currentHasText) return;
    const saved = readDraft<SocialPostDraft>(socialDraftKey);
    if (
      saved &&
      (saved.postContent?.trim() ||
        saved.selectedFeeling ||
        (Array.isArray(saved.selectedTags) && saved.selectedTags.length > 0))
    ) {
      skipNextSocialDraftSaveRef.current = true;
      setPostContent(saved.postContent || '');
      setSelectedFeeling(saved.selectedFeeling || null);
      setSelectedTags(Array.isArray(saved.selectedTags) ? saved.selectedTags : []);
      setSocialDraftSavedAt(saved.savedAt || null);
      setSocialDraftRestored(true);
      setIsComposerExpanded(true);
    }
  }, [socialDraftKey]);

  // Keep ref in sync and auto-save draft (debounced 350ms)
  useEffect(() => {
    latestSocialDraftRef.current = {
      key: socialDraftKey,
      postContent,
      selectedFeeling,
      selectedTags,
    };

    if (skipNextSocialDraftSaveRef.current) {
      skipNextSocialDraftSaveRef.current = false;
      return;
    }

    const hasContent =
      Boolean(postContent.trim()) || Boolean(selectedFeeling) || selectedTags.length > 0;

    if (!hasContent) {
      clearDraft(socialDraftKey);
      if (currentUser?.id) clearDraft(getSocialPostDraftKey(null));
      setSocialDraftSavedAt(null);
      setSocialDraftRestored(false);
      setIsSavingSocialDraft(false);
      return;
    }

    setIsSavingSocialDraft(true);
    const timer = window.setTimeout(() => {
      const nowIso = new Date().toISOString();
      const ok = writeDraft<SocialPostDraft>(socialDraftKey, {
        postContent,
        selectedFeeling,
        selectedTags,
        savedAt: nowIso,
      });
      if (ok) {
        setSocialDraftSavedAt(nowIso);
        setSocialDraftRestored(false);
      }
      setIsSavingSocialDraft(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [postContent, selectedFeeling, selectedTags, socialDraftKey, currentUser?.id]);

  // Flush draft immediately on page reload / tab close / background
  useEffect(() => {
    const flushSocialDraft = () => {
      const cur = latestSocialDraftRef.current;
      const hasContent =
        Boolean(cur.postContent.trim()) ||
        Boolean(cur.selectedFeeling) ||
        cur.selectedTags.length > 0;
      if (hasContent) {
        writeDraft<SocialPostDraft>(cur.key, {
          postContent: cur.postContent,
          selectedFeeling: cur.selectedFeeling,
          selectedTags: cur.selectedTags,
          savedAt: new Date().toISOString(),
        });
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushSocialDraft();
    };
    window.addEventListener('beforeunload', flushSocialDraft);
    window.addEventListener('pagehide', flushSocialDraft);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flushSocialDraft);
      window.removeEventListener('pagehide', flushSocialDraft);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleClearSocialPostDraft = () => {
    setPostContent('');
    setSelectedFeeling(null);
    setSelectedTags([]);
    setShowFeelingPicker(false);
    setShowTagPicker(false);
    setSocialDraftSavedAt(null);
    setSocialDraftRestored(false);
    setIsSavingSocialDraft(false);
    clearDraft(socialDraftKey);
    clearDraft(getSocialPostDraftKey(null));
  };

  const POST_PAGE_SIZE = 10;
  const [visiblePostLimit, setVisiblePostLimit] = useState<number>(POST_PAGE_SIZE);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [activeHashtagFilter, setActiveHashtagFilter] = useState<string | null>(null);
  const [feedSearchQuery, setFeedSearchQuery] = useState('');
  const [feedCategoryFilter, setFeedCategoryFilter] = useState<'ALL' | 'PINNED' | 'MARKET' | 'CIVIC_BLOOD' | 'MEDIA' | 'SAVED'>('ALL');
  const [showBusinessSharePicker, setShowBusinessSharePicker] = useState(false);
  const [businessPickerSearch, setBusinessPickerSearch] = useState('');
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>('भ्रामक या गलत नागरिक जानकारी');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [postShareCounts, setPostShareCounts] = useState<Record<string, number>>({});
  const [commentInputsByPost, setCommentInputsByPost] = useState<Record<string, string>>({});
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Facebook-Style Reaction Bar State & Timers (Hover + Long-Press)
  const [openReactionBarPostId, setOpenReactionBarPostId] = useState<string | null>(null);
  const [hoveredReactionType, setHoveredReactionType] = useState<PostReactionType | null>(null);
  const reactionHoverOpenTimerRef = useRef<number | null>(null);
  const reactionHoverCloseTimerRef = useRef<number | null>(null);
  const reactionLongPressTimerRef = useRef<number | null>(null);
  const reactionLongPressTriggeredRef = useRef<boolean>(false);

  const FB_REACTIONS: {
    type: PostReactionType;
    emoji: string;
    label: string;
    shortLabel: string;
    activeTextClass: string;
    activeBgClass: string;
    badgeBgClass: string;
  }[] = [
    {
      type: 'LIKE',
      emoji: '👍',
      label: 'पसंद किया (Liked)',
      shortLabel: 'Like',
      activeTextClass: 'text-[#1877F2]',
      activeBgClass: 'bg-blue-50/80',
      badgeBgClass: 'bg-[#1877F2]',
    },
    {
      type: 'LOVE',
      emoji: '❤️',
      label: 'प्यार (Love)',
      shortLabel: 'Love',
      activeTextClass: 'text-[#F33E58]',
      activeBgClass: 'bg-rose-50/80',
      badgeBgClass: 'bg-[#F33E58]',
    },
    {
      type: 'HAHA',
      emoji: '😂',
      label: 'हाहा (Haha)',
      shortLabel: 'Haha',
      activeTextClass: 'text-[#D97706]',
      activeBgClass: 'bg-amber-50/80',
      badgeBgClass: 'bg-[#F7B125]',
    },
    {
      type: 'WOW',
      emoji: '😮',
      label: 'वाह (Wow)',
      shortLabel: 'Wow',
      activeTextClass: 'text-[#D97706]',
      activeBgClass: 'bg-amber-50/80',
      badgeBgClass: 'bg-[#F7B125]',
    },
    {
      type: 'SAD',
      emoji: '😢',
      label: 'दुःखी (Sad)',
      shortLabel: 'Sad',
      activeTextClass: 'text-[#CA8A04]',
      activeBgClass: 'bg-yellow-50/80',
      badgeBgClass: 'bg-[#EAA823]',
    },
    {
      type: 'ANGRY',
      emoji: '😡',
      label: 'गुस्सा (Angry)',
      shortLabel: 'Angry',
      activeTextClass: 'text-[#EA580C]',
      activeBgClass: 'bg-orange-50/80',
      badgeBgClass: 'bg-[#E9710F]',
    },
  ];

  useEffect(() => {
    if (!openReactionBarPostId) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('.fb-reaction-bar-container')) {
        setOpenReactionBarPostId(null);
        setHoveredReactionType(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [openReactionBarPostId]);

  const handleReactionTriggerMouseEnter = (postId: string) => {
    if (reactionHoverCloseTimerRef.current) {
      window.clearTimeout(reactionHoverCloseTimerRef.current);
      reactionHoverCloseTimerRef.current = null;
    }
    if (openReactionBarPostId === postId) return;
    if (reactionHoverOpenTimerRef.current) {
      window.clearTimeout(reactionHoverOpenTimerRef.current);
    }
    reactionHoverOpenTimerRef.current = window.setTimeout(() => {
      setOpenReactionBarPostId(postId);
    }, 180);
  };

  const handleReactionTriggerMouseLeave = () => {
    if (reactionHoverOpenTimerRef.current) {
      window.clearTimeout(reactionHoverOpenTimerRef.current);
      reactionHoverOpenTimerRef.current = null;
    }
    if (reactionHoverCloseTimerRef.current) {
      window.clearTimeout(reactionHoverCloseTimerRef.current);
    }
    reactionHoverCloseTimerRef.current = window.setTimeout(() => {
      setOpenReactionBarPostId(null);
      setHoveredReactionType(null);
    }, 280);
  };

  const handleLikeTouchStart = (postId: string) => {
    reactionLongPressTriggeredRef.current = false;
    if (reactionLongPressTimerRef.current) {
      window.clearTimeout(reactionLongPressTimerRef.current);
    }
    reactionLongPressTimerRef.current = window.setTimeout(() => {
      reactionLongPressTriggeredRef.current = true;
      setOpenReactionBarPostId(postId);
      try {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(25);
        }
      } catch {}
    }, 360);
  };

  const handleLikeTouchEnd = () => {
    if (reactionLongPressTimerRef.current) {
      window.clearTimeout(reactionLongPressTimerRef.current);
      reactionLongPressTimerRef.current = null;
    }
  };

  const handleSelectReaction = (postId: string, reactionType: PostReactionType) => {
    if (reactionHoverOpenTimerRef.current) {
      window.clearTimeout(reactionHoverOpenTimerRef.current);
      reactionHoverOpenTimerRef.current = null;
    }
    if (reactionHoverCloseTimerRef.current) {
      window.clearTimeout(reactionHoverCloseTimerRef.current);
      reactionHoverCloseTimerRef.current = null;
    }
    setOpenReactionBarPostId(null);
    setHoveredReactionType(null);
    onLikeSocialPost(postId, reactionType);
  };

  const FEELING_OPTIONS = [
    { emoji: '😊', label: 'खुश (Happy)' },
    { emoji: '🎉', label: 'उत्सव मना रहे हैं (Celebrating)' },
    { emoji: '🙏', label: 'आभारी (Blessed)' },
    { emoji: '🚩', label: 'गर्वित (Proud)' },
    { emoji: '📢', label: 'महत्वपूर्ण सूचना (Announcement)' },
    { emoji: '🤝', label: 'जनसेवा (Helping)' },
  ];

  const QUICK_TAG_OPTIONS = [
    '#हम_बड़नगर_वाले',
    '#बड़नगर_समाचार',
    '#जनसेवा_बड़नगर',
    '#बड़नगर_विकास',
    '#बड़नगर_गौरव',
    '@बड़नगर_नगरपालिका',
  ];

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

  const getPostDirectUrl = (post: SocialPost): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/post/${encodeURIComponent(post.id)}`;
  };

  const ensurePostSyncedForPreview = (post: SocialPost) => {
    try {
      fetch('/api/social/posts/sync-permanent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: [post] }),
      }).catch(() => {});
    } catch {}
  };

  const handleCopyPostDirectLink = async (post: SocialPost) => {
    const directUrl = getPostDirectUrl(post);
    ensurePostSyncedForPreview(post);
    if (onSelectPost) {
      onSelectPost(post.id);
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
    setCopiedDirectUrlPostId(post.id);
    setTimeout(() => setCopiedDirectUrlPostId(null), 2500);
  };

  const handleSharePostItem = async (post: SocialPost) => {
    const directUrl = getPostDirectUrl(post);
    ensurePostSyncedForPreview(post);
    if (onSelectPost) {
      onSelectPost(post.id);
    }
    setPostShareCounts((prev) => ({
      ...prev,
      [post.id]: (prev[post.id] || 0) + 1,
    }));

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
    setCopiedPostId(post.id);
    setTimeout(() => setCopiedPostId(null), 2500);
  };

  // 24-Hour Image-Only Story State
  const [showStoryUploadModal, setShowStoryUploadModal] = useState(false);
  const [storyImageUrl, setStoryImageUrl] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [storyError, setStoryError] = useState<string | null>(null);
  const [uploadingStoryImage, setUploadingStoryImage] = useState(false);
  const [submittingStory, setSubmittingStory] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [storyClockNow, setStoryClockNow] = useState<number>(() => Date.now());
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeStoryIndex === null) return;
    setStoryClockNow(Date.now());
    const timer = window.setInterval(() => {
      setStoryClockNow(Date.now());
    }, 30000);
    return () => window.clearInterval(timer);
  }, [activeStoryIndex]);

  const formatStoryTimeAgo = (createdAt?: string, expiresAt?: string): { ago: string; exactTime: string } => {
    let createdMs = createdAt ? new Date(createdAt).getTime() : NaN;
    if (!Number.isFinite(createdMs) && expiresAt) {
      const expMs = new Date(expiresAt).getTime();
      if (Number.isFinite(expMs)) {
        createdMs = expMs - 24 * 60 * 60 * 1000;
      }
    }
    if (!Number.isFinite(createdMs)) {
      return { ago: 'अभी-अभी', exactTime: '' };
    }
    const diffMs = Math.max(0, storyClockNow - createdMs);
    const totalMins = Math.floor(diffMs / 60000);
    const hours = Math.floor(totalMins / 60);
    const remMins = totalMins % 60;

    let ago: string;
    if (totalMins < 1) {
      ago = 'अभी-अभी';
    } else if (totalMins < 60) {
      ago = `${totalMins} मिनट पहले`;
    } else if (hours < 24) {
      ago =
        remMins > 0 && hours < 6
          ? `${hours} घंटे ${remMins} मिनट पहले`
          : hours === 1
          ? '1 घंटा पहले'
          : `${hours} घंटे पहले`;
    } else {
      ago = '24 घंटे पहले';
    }

    const exactTime = new Date(createdMs).toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return { ago, exactTime };
  };

  // Friendship & Visibility Helpers (Private posts & Stories visible ONLY to connected friends, author, or Admin)
  const normMobile10Helper = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);

  const isSelfIdentity = React.useCallback(
    (authorUserId?: string, authorMobile?: string, authorUsername?: string, authorName?: string): boolean => {
      if (!currentUser) return false;
      const myMob = normMobile10Helper(currentUser.mobile);
      const aMob = normMobile10Helper(authorMobile);
      if (authorUserId && currentUser.id && authorUserId === currentUser.id) return true;
      if (myMob.length === 10 && aMob.length === 10 && myMob === aMob) return true;
      if (
        authorUsername &&
        currentUser.username &&
        authorUsername.replace(/^@+/, '').toLowerCase() ===
          currentUser.username.replace(/^@+/, '').toLowerCase()
      ) {
        return true;
      }
      if (
        !aMob &&
        !authorUserId &&
        authorName &&
        currentUser.fullName &&
        authorName.trim() === currentUser.fullName.trim()
      ) {
        return true;
      }
      return false;
    },
    [currentUser]
  );

  const getFriendRelForAuthor = React.useCallback(
    (
      authorUserId?: string,
      authorMobile?: string,
      authorUsername?: string,
      authorName?: string
    ): {
      status: 'SELF' | 'FRIENDS' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'NONE';
      requestId?: string;
    } => {
      if (isSelfIdentity(authorUserId, authorMobile, authorUsername, authorName)) {
        return { status: 'SELF' };
      }
      if (!currentUser) return { status: 'NONE' };
      const aMob = normMobile10Helper(authorMobile);
      const aUser = String(authorUsername || '').replace(/^@+/, '').toLowerCase();
      const aId = String(authorUserId || '').trim();

      const matchEntry = (uid?: string, mob?: string, uname?: string) => {
        if (aId && uid && aId === uid) return true;
        const eMob = normMobile10Helper(mob);
        if (aMob.length === 10 && eMob.length === 10 && aMob === eMob) return true;
        const eUser = String(uname || '').replace(/^@+/, '').toLowerCase();
        if (aUser && eUser && aUser === eUser) return true;
        return false;
      };

      const friendHit = (friendshipState?.friends || []).find((f) =>
        matchEntry(f.userId, f.mobile, f.username)
      );
      if (friendHit) return { status: 'FRIENDS', requestId: friendHit.requestId };

      const sentHit = (friendshipState?.outgoingRequests || []).find((r) =>
        matchEntry(r.toUserId, r.toMobile, r.toUsername)
      );
      if (sentHit) return { status: 'PENDING_SENT', requestId: sentHit.id };

      const recHit = (friendshipState?.incomingRequests || []).find((r) =>
        matchEntry(r.fromUserId, r.fromMobile, r.fromUsername)
      );
      if (recHit) return { status: 'PENDING_RECEIVED', requestId: recHit.id };

      return { status: 'NONE' };
    },
    [currentUser, friendshipState, isSelfIdentity]
  );

  const isSuperOrMainAdminViewer = Boolean(
    isSuperOrMainAdmin ||
      currentUser?.role === 'SUPER_ADMIN' ||
      currentUser?.role === 'MAIN_ADMIN' ||
      String(currentUser?.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com' ||
      currentUser?.username?.toLowerCase() === 'humbarnagarwale' ||
      currentUser?.username?.toLowerCase() === 'admin_badnagar' ||
      currentUser?.username?.toLowerCase() === 'hemantparmar1804' ||
      currentUser?.username?.toLowerCase() === 'hemantparmarrr' ||
      currentUser?.mobile === '9999900001' ||
      currentUser?.mobile === '9999999999'
  );

  const canViewConnectedOnlyContent = React.useCallback(
    (authorUserId?: string, authorMobile?: string, authorUsername?: string, authorName?: string): boolean => {
      if (isSuperOrMainAdminViewer) return true;
      if (isSelfIdentity(authorUserId, authorMobile, authorUsername, authorName)) return true;
      const rel = getFriendRelForAuthor(authorUserId, authorMobile, authorUsername, authorName);
      return rel.status === 'FRIENDS';
    },
    [isSuperOrMainAdminViewer, isSelfIdentity, getFriendRelForAuthor]
  );

  // Stories remain active strictly for 24 hours AND are visible ONLY to connected friends (plus author / Admin)
  const activeStories = React.useMemo(() => {
    const nowMs = Date.now();
    const maxAgeMs = 24 * 60 * 60 * 1000;
    return stories.filter((st) => {
      if (!st || !st.id) return false;
      const createdMs = st.createdAt ? new Date(st.createdAt).getTime() : NaN;
      let isWithin24h = false;
      if (Number.isFinite(createdMs)) {
        const hardExpiry = createdMs + maxAgeMs;
        const declaredExpiry = st.expiresAt ? new Date(st.expiresAt).getTime() : NaN;
        const effectiveExpiry = Number.isFinite(declaredExpiry)
          ? Math.min(hardExpiry, declaredExpiry)
          : hardExpiry;
        isWithin24h = nowMs < effectiveExpiry;
      } else {
        const expMs = st.expiresAt ? new Date(st.expiresAt).getTime() : NaN;
        isWithin24h = Number.isFinite(expMs) && nowMs < expMs;
      }
      if (!isWithin24h) return false;
      return canViewConnectedOnlyContent(
        st.authorUserId,
        st.authorMobile,
        st.authorUsername,
        st.authorName
      );
    });
  }, [stories, canViewConnectedOnlyContent]);

  const handleStoryImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStoryError(null);

    if (!file.type.startsWith('image/')) {
      setStoryError('⚠️ स्टोरी में केवल फोटो (Image) ही अपलोड की जा सकती है, वीडियो या अन्य फाइल नहीं।');
      e.target.value = '';
      return;
    }

    if (containsAdultContent('', file.name)) {
      setStoryError('⚠️ सामग्री अस्वीकृत: केवल नग्न (Nude) फोटो प्रतिबंधित हैं।');
      e.target.value = '';
      return;
    }

    setUploadingStoryImage(true);
    try {
      const compressed = await compressImageFile(file, 1080, 0.82);
      setStoryImageUrl(compressed);
    } catch {
      setStoryError('फोटो लोड करने में त्रुटि हुई।');
    } finally {
      setUploadingStoryImage(false);
      e.target.value = '';
    }
  };

  const handleCreateStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyImageUrl) {
      setStoryError('कृपया पहले स्टोरी के लिए एक फोटो (Image) चुनें।');
      return;
    }
    if (storyImageUrl.startsWith('data:video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(storyImageUrl)) {
      setStoryError('स्टोरी में केवल फोटो (Image) ही लगाई जा सकती है।');
      return;
    }
    if (containsAdultContent(storyCaption)) {
      setStoryError('⚠️ सामग्री अस्वीकृत: केवल नग्न (Nude) सामग्री प्रतिबंधित है।');
      return;
    }
    if (!onCreateStory) return;

    setSubmittingStory(true);
    setStoryError(null);
    try {
      await onCreateStory({ imageUrl: storyImageUrl, caption: storyCaption.trim() });
      setStoryImageUrl('');
      setStoryCaption('');
      setShowStoryUploadModal(false);
      setPostSuccessNotice('✅ आपकी फोटो स्टोरी लाइव हो गई है!');
      setTimeout(() => setPostSuccessNotice(null), 4000);
    } catch (err: any) {
      setStoryError(err?.message || 'स्टोरी अपलोड करने में त्रुटि हुई।');
    } finally {
      setSubmittingStory(false);
    }
  };

  // Hero editable description state for Super Admin (Synced permanently with sectionArchitecture.sectionOverrides.home + localStorage)
  const [heroTitle, setHeroTitle] = useState(() => {
    const overrideTitle = sectionArchitecture?.sectionOverrides?.home?.title;
    if (overrideTitle && overrideTitle.trim()) return overrideTitle;
    return localStorage.getItem('bn_hero_title') || 'अपना बड़नगर, अपना परिवार';
  });
  const [heroSubtitle, setHeroSubtitle] = useState(() => {
    const overrideSubtitle = sectionArchitecture?.sectionOverrides?.home?.subtitle;
    if (overrideSubtitle && overrideSubtitle.trim()) return overrideSubtitle;
    return (
      localStorage.getItem('bn_hero_subtitle') ||
      'नगर के समग्र विकास, नागरिक संवाद, आपातकालीन रक्तदान एवं पारदर्शी सामाजिक सहायता का आधिकारिक डिजिटल मंच।'
    );
  });
  const [isEditingHero, setIsEditingHero] = useState(false);

  useEffect(() => {
    const overrideTitle = sectionArchitecture?.sectionOverrides?.home?.title;
    const overrideSubtitle = sectionArchitecture?.sectionOverrides?.home?.subtitle;
    if (overrideTitle && overrideTitle.trim() && !isEditingHero) {
      setHeroTitle(overrideTitle);
    }
    if (overrideSubtitle && overrideSubtitle.trim() && !isEditingHero) {
      setHeroSubtitle(overrideSubtitle);
    }
  }, [
    sectionArchitecture?.sectionOverrides?.home?.title,
    sectionArchitecture?.sectionOverrides?.home?.subtitle,
    isEditingHero,
  ]);

  const postInputRef = useRef<HTMLTextAreaElement | null>(null);
  const heroImageInputRef = useRef<HTMLInputElement | null>(null);
  const heroVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Comments state
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Adaptive, smoothness-aware background social feed refresh (live updates also arrive via SSE)
  const refreshSocialRef = useRef(onRefreshSocialFeed);
  refreshSocialRef.current = onRefreshSocialFeed;
  useEffect(() => {
    if (!refreshSocialRef.current) return;
    let cancelled = false;
    let timerId: number | null = null;

    const scheduleNext = () => {
      if (cancelled) return;
      import('../utils/autoSmoothnessGuard')
        .then(({ getAdaptiveIntervalMs, shouldDeferBackgroundWork, scheduleWhenSmooth }) => {
          if (cancelled) return;
          const waitMs = getAdaptiveIntervalMs(65000);
          timerId = window.setTimeout(() => {
            if (cancelled) return;
            if (!shouldDeferBackgroundWork() && refreshSocialRef.current) {
              scheduleWhenSmooth(() => {
                if (!cancelled && refreshSocialRef.current) {
                  refreshSocialRef.current().catch(() => {});
                }
              });
            }
            scheduleNext();
          }, waitMs);
        })
        .catch(() => {});
    };

    scheduleNext();
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  const [isEditingPostBanner, setIsEditingPostBanner] = useState(false);
  const rawPostOverrideTitle = sectionArchitecture?.sectionOverrides?.posts?.title?.trim() || '';
  const postSectionTitle =
    rawPostOverrideTitle &&
    rawPostOverrideTitle !== 'पोस्ट' &&
    rawPostOverrideTitle !== 'सोशल पोस्ट' &&
    !rawPostOverrideTitle.includes('बड़नगर पोस्ट') &&
    !rawPostOverrideTitle.includes('अलग सेक्शन')
      ? rawPostOverrideTitle
      : 'बड़नगर उपयोगी';
  const rawPostOverrideSubtitle =
    sectionArchitecture?.sectionOverrides?.posts?.subtitle?.trim() || '';
  const postSectionSubtitle =
    rawPostOverrideSubtitle && !rawPostOverrideSubtitle.includes('सोशल पोस्ट यहाँ देखें')
      ? rawPostOverrideSubtitle
      : 'मुख्य नागरिक सेवाएँ एवं बड़नगर के सभी प्रमुख विभाग एक स्थान पर';
  const [draftPostSectionTitle, setDraftPostSectionTitle] = useState(postSectionTitle);
  const [draftPostSectionSubtitle, setDraftPostSectionSubtitle] = useState(postSectionSubtitle);

  useEffect(() => {
    if (!isEditingPostBanner) {
      setDraftPostSectionTitle(postSectionTitle);
      setDraftPostSectionSubtitle(postSectionSubtitle);
    }
  }, [postSectionTitle, postSectionSubtitle, isEditingPostBanner]);

  const handleSavePostBannerMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draftPostSectionTitle.trim() || 'बड़नगर उपयोगी';
    const cleanSub =
      draftPostSectionSubtitle.trim() ||
      'मुख्य नागरिक सेवाएँ एवं बड़नगर के सभी प्रमुख विभाग एक स्थान पर';
    if (onUpdateSectionArchitecture && sectionArchitecture) {
      await onUpdateSectionArchitecture({
        ...sectionArchitecture,
        sectionOverrides: {
          ...(sectionArchitecture.sectionOverrides || {}),
          posts: {
            ...(sectionArchitecture.sectionOverrides?.posts || {}),
            title: cleanTitle,
            navLabel: cleanTitle,
            subtitle: cleanSub,
          },
        },
        subSectionTitles: {
          ...(sectionArchitecture.subSectionTitles || {}),
          posts_banner: cleanTitle,
        },
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
    }
    setIsEditingPostBanner(false);
  };

  const rawBaseServices = [
    { id: 'posts', title: 'बड़नगर उपयोगी', icon: Layers, color: 'text-pink-700 bg-pink-50 border-pink-300' },
    { id: 'rentals', title: 'किराए पर उपलब्ध', icon: Building2, color: 'text-emerald-800 bg-emerald-50 border-emerald-300' },
    { id: 'about-sanstha', title: 'संस्था के बारे में जानकारी', icon: Info, color: 'text-blue-900 bg-blue-50 border-blue-300' },
    { id: 'membership', title: 'संस्था सदस्यता', icon: ShieldCheck, color: 'text-blue-800 bg-blue-50 border-blue-300' },
    { id: 'newspapers', title: 'बड़नगर अखबार', icon: Newspaper, color: 'text-indigo-800 bg-indigo-50 border-indigo-300' },
    { id: 'famous', title: 'बड़नगर प्रसिद्ध', icon: Sparkles, color: 'text-amber-800 bg-amber-50 border-amber-300' },
    { id: 'transport', title: 'वाहन समय सारणी (बस एवं ट्रेन)', icon: Bus, color: 'text-sky-800 bg-sky-50 border-sky-300' },
    { id: 'avashyakta', title: 'आवश्यकता (कारीगर व सेवाएं)', icon: Wrench, color: 'text-orange-700 bg-orange-50 border-orange-300' },
    { id: 'blood', title: 'रक्तदान एवं आपातकालीन', icon: Droplet, color: 'text-red-600 bg-red-50 border-red-200' },
    { id: 'complaints', title: 'जनसमस्या समाधान', icon: AlertTriangle, color: 'text-orange-600 bg-orange-50 border-orange-200' },
    { id: 'sahyog', title: 'जनसहयोग (Donation)', icon: HeartHandshake, color: 'text-emerald-700 bg-emerald-50 border-emerald-300' },
    { id: 'directory', title: 'स्थानीय बाजार व व्यापार', icon: Store, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
    { id: 'hospitals', title: 'अस्पताल और क्लिनिक', icon: Hospital, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { id: 'contacts', title: 'अस्पताल व जरूरी संपर्क', icon: Building2, color: 'text-cyan-600 bg-cyan-50 border-cyan-200' },
    { id: 'news', title: 'बड़नगर अपडेट', icon: Megaphone, color: 'text-purple-600 bg-purple-50 border-purple-200' },
    { id: 'assistance', title: 'सहायता मांगे', icon: HandHeart, color: 'text-rose-600 bg-rose-50 border-rose-200' },
    { id: 'jobs', title: 'स्व-रोजगार एवं कार्य', icon: GraduationCap, color: 'text-blue-600 bg-blue-50 border-blue-200' },
    { id: 'polls', title: 'जनता की राय व पोल', icon: Vote, color: 'text-teal-600 bg-teal-50 border-teal-200' },
    { id: 'volunteers', title: 'समाज सेवी बनें', icon: Users2, color: 'text-amber-700 bg-amber-50 border-amber-200' },
  ];

  const customGridServices = (sectionArchitecture?.customMainSections || [])
    .filter((cms) => cms.showInHomeGrid !== false)
    .map((cms) => ({
      id: cms.id,
      title: cms.title,
      icon: Layers,
      color: 'text-indigo-800 bg-indigo-50 border-indigo-300',
      isCustomHidden: Boolean(cms.isHidden),
    }));

  const baseServices = [
    ...rawBaseServices.map((svc) => {
      const ov = sectionArchitecture?.sectionOverrides?.[svc.id];
      const rawTitle = ov?.title?.trim() || svc.title;
      const normalizedTitle =
        svc.id === 'posts' &&
        (rawTitle === 'पोस्ट' ||
          rawTitle === 'सोशल पोस्ट' ||
          rawTitle.includes('बड़नगर पोस्ट') ||
          rawTitle.includes('अलग सेक्शन'))
          ? 'बड़नगर उपयोगी'
          : svc.id === 'rentals' && rawTitle.includes('रेंटेड प्रॉपर्टी')
            ? 'किराए पर उपलब्ध'
            : rawTitle;
      return {
        ...svc,
        title: normalizedTitle,
        isCustomHidden: Boolean(ov?.isHidden),
      };
    }),
    ...customGridServices,
  ];

  const DEFAULT_HOME_SECTIONS = [
    'hero',
    'stories',
    'posts_banner',
    'social_feed',
    'services_grid',
  ];
  const HOME_SECTION_LABELS: Record<string, string> = {
    hero:
      sectionArchitecture?.subSectionTitles?.hero ||
      'मुख्य स्वागत बैनर (अपना बड़नगर, अपना परिवार)',
    stories:
      sectionArchitecture?.subSectionTitles?.stories ||
      'नागरिक फोटो स्टोरी सेक्शन (Stories)',
    posts_banner: postSectionTitle,
    social_feed:
      sectionArchitecture?.subSectionTitles?.social_feed ||
      'सोशल पोस्ट फीड',
    services_grid:
      sectionArchitecture?.subSectionTitles?.services_grid ||
      'मुख्य नागरिक सेवाएँ (विभाग कार्ड्स)',
  };

  const DEFAULT_HEADER_NAV = [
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
    'more',
  ];
  const HEADER_NAV_LABELS: Record<string, string> = {
    home: 'होम',
    posts: 'बड़नगर उपयोगी',
    rentals: 'किराए पर उपलब्ध',
    'about-sanstha': 'संस्था के बारे में जानकारी',
    membership: 'संस्था सदस्यता',
    newspapers: 'बड़नगर अखबार',
    famous: 'बड़नगर प्रसिद्ध (मंदिर व खान-पान)',
    transport: 'वाहन समय सारणी (बस एवं ट्रेन समय सारणी)',
    avashyakta: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर)',
    complaints: 'जनसमस्या',
    blood: 'रक्तदान',
    sahyog: 'जनसहयोग (Donation)',
    directory: 'बाजार',
    news: 'समाचार',
    hospitals: 'अस्पताल और क्लिनिक',
    contacts: 'अस्पताल व जरूरी संपर्क',
    polls: 'पोल',
    more: 'अन्य सेवाएँ',
  };

  const isSectionHiddenCheck = (secId: string): boolean => {
    if ((disabledSections || []).includes(secId)) return true;
    if ((sectionArchitecture?.hiddenSubSections || []).includes(secId)) return true;
    if (sectionArchitecture?.sectionOverrides?.[secId]?.isHidden) return true;
    const customMain = (sectionArchitecture?.customMainSections || []).find((m) => m.id === secId);
    if (customMain?.isHidden) return true;
    return false;
  };

  const handleToggleSectionHidden = async (secId: string) => {
    const currentlyHidden = isSectionHiddenCheck(secId);
    if (onUpdateLayoutOrder) {
      const nextDisabled = currentlyHidden
        ? (disabledSections || []).filter((id) => id !== secId)
        : Array.from(new Set([...(disabledSections || []), secId]));
      await onUpdateLayoutOrder({ disabledSections: nextDisabled });
    }
    if (onUpdateSectionArchitecture && sectionArchitecture) {
      const isHomeSub = DEFAULT_HOME_SECTIONS.includes(secId);
      const nextHiddenSubs = isHomeSub
        ? currentlyHidden
          ? (sectionArchitecture.hiddenSubSections || []).filter((id) => id !== secId)
          : Array.from(new Set([...(sectionArchitecture.hiddenSubSections || []), secId]))
        : (sectionArchitecture.hiddenSubSections || []).filter((id) => id !== secId);

      const customMainExists = (sectionArchitecture.customMainSections || []).some(
        (m) => m.id === secId
      );
      const nextCustomMains = customMainExists
        ? (sectionArchitecture.customMainSections || []).map((m) =>
            m.id === secId ? { ...m, isHidden: !currentlyHidden } : m
          )
        : sectionArchitecture.customMainSections || [];

      const nextOverrides = { ...(sectionArchitecture.sectionOverrides || {}) };
      if (!isHomeSub && !customMainExists) {
        nextOverrides[secId] = {
          ...(nextOverrides[secId] || {}),
          isHidden: !currentlyHidden,
        };
      }

      await onUpdateSectionArchitecture({
        ...sectionArchitecture,
        hiddenSubSections: nextHiddenSubs,
        customMainSections: nextCustomMains,
        sectionOverrides: nextOverrides,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveServiceTitle = async (secId: string) => {
    const clean = editingServiceTitle.trim();
    if (!clean || !onUpdateSectionArchitecture || !sectionArchitecture) {
      setEditingServiceId(null);
      return;
    }
    const isCustomMain = (sectionArchitecture.customMainSections || []).some((m) => m.id === secId);
    if (isCustomMain) {
      const nextCustomMains = (sectionArchitecture.customMainSections || []).map((m) =>
        m.id === secId ? { ...m, title: clean, navLabel: clean } : m
      );
      await onUpdateSectionArchitecture({
        ...sectionArchitecture,
        customMainSections: nextCustomMains,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await onUpdateSectionArchitecture({
        ...sectionArchitecture,
        sectionOverrides: {
          ...(sectionArchitecture.sectionOverrides || {}),
          [secId]: {
            ...(sectionArchitecture.sectionOverrides?.[secId] || {}),
            title: clean,
            navLabel: clean,
          },
        },
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
    }
    setEditingServiceId(null);
  };

  const fullHomeSectionOrder = (() => {
    const base = propHomeSectionOrder && propHomeSectionOrder.length > 0 ? propHomeSectionOrder : DEFAULT_HOME_SECTIONS;
    const merged = [...base.filter((id) => DEFAULT_HOME_SECTIONS.includes(id))];
    for (const defId of DEFAULT_HOME_SECTIONS) {
      if (!merged.includes(defId)) {
        merged.push(defId);
      }
    }
    return merged;
  })();

  const activeHomeSectionOrder = (() => {
    if (mode === 'POSTS') {
      // "बड़नगर उपयोगी" टैब के अंदर मुख्य नागरिक सेवाएँ (विभाग कार्ड्स) दिखती हैं
      return ['services_grid'];
    }
    // होम पेज पर पूरा सोशल पोस्ट फीड (hero + stories + बड़नगर उपयोगी बैनर + social_feed) दिखता है
    const homeOnly = fullHomeSectionOrder.filter((id) => id !== 'services_grid');
    if (!isAdmin) {
      return homeOnly.filter((id) => !isSectionHiddenCheck(id));
    }
    return homeOnly;
  })();

  const fullServicesList = (() => {
    let list = [...baseServices];
    if (propServiceCardsOrder && propServiceCardsOrder.length > 0) {
      list = [...baseServices].sort((a, b) => {
        const idxA = propServiceCardsOrder.indexOf(a.id);
        const idxB = propServiceCardsOrder.indexOf(b.id);
        return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
      });
    }
    return list;
  })();

  const services = (() => {
    if (!isAdmin) {
      return fullServicesList.filter((s) => !isSectionHiddenCheck(s.id));
    }
    return fullServicesList;
  })();

  const activeHeaderNavOrder = (() => {
    const base = propHeaderNavOrder && propHeaderNavOrder.length > 0 ? propHeaderNavOrder : DEFAULT_HEADER_NAV;
    const merged = [...base.filter((id) => DEFAULT_HEADER_NAV.includes(id))];
    for (const defId of DEFAULT_HEADER_NAV) {
      if (!merged.includes(defId)) merged.push(defId);
    }
    return merged;
  })();

  const moveHomeSection = async (sectionId: string, direction: 'UP' | 'DOWN') => {
    const visible = [...activeHomeSectionOrder];
    const index = visible.indexOf(sectionId);
    if (index === -1) return;
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= visible.length) return;
    const temp = visible[index];
    visible[index] = visible[targetIndex];
    visible[targetIndex] = temp;
    // Rebuild full order preserving any non-rendered sections (e.g. social_feed moved to Posts tab)
    const remaining = fullHomeSectionOrder.filter((id) => !visible.includes(id));
    const nextFullOrder = [...visible, ...remaining];
    if (onUpdateLayoutOrder) {
      await onUpdateLayoutOrder({ homeSectionOrder: nextFullOrder });
    }
  };

  const moveServiceCard = async (serviceId: string, direction: 'LEFT' | 'RIGHT') => {
    const current = fullServicesList.map((s) => s.id);
    const index = current.indexOf(serviceId);
    if (index === -1) return;
    const targetIndex = direction === 'LEFT' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= current.length) return;
    const temp = current[index];
    current[index] = current[targetIndex];
    current[targetIndex] = temp;
    if (onUpdateLayoutOrder) {
      await onUpdateLayoutOrder({ serviceCardsOrder: current });
    }
  };

  const moveHeaderNavTab = async (tabId: string, direction: 'LEFT' | 'RIGHT') => {
    const current = [...activeHeaderNavOrder];
    const index = current.indexOf(tabId);
    if (index === -1) return;
    const targetIndex = direction === 'LEFT' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= current.length) return;
    const temp = current[index];
    current[index] = current[targetIndex];
    current[targetIndex] = temp;
    if (onUpdateLayoutOrder) {
      await onUpdateLayoutOrder({ headerNavOrder: current });
    }
  };

  const renderSectionMoveControls = (sectionId: string, label: string) => {
    if (!isAdmin) return null;
    const idx = activeHomeSectionOrder.indexOf(sectionId);
    const isHiddenBlock = isSectionHiddenCheck(sectionId);
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] border ${
          isHiddenBlock
            ? 'bg-rose-50 border-rose-300 text-rose-950'
            : 'bg-amber-50/90 border-amber-300 text-amber-950'
        }`}
      >
        <span className="font-bold flex items-center gap-1.5 flex-wrap">
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
          <span>सेक्शन क्रम #{idx + 1}: {HOME_SECTION_LABELS[sectionId] || label}</span>
          {isHiddenBlock && (
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
              🔴 नागरिकों के लिए हाईड (Hidden)
            </span>
          )}
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleToggleSectionHidden(sectionId)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer transition border ${
              isHiddenBlock
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-300'
            }`}
            title={isHiddenBlock ? 'इस सेक्शन को अनहाईड (दिखाएं) करें' : 'इस सेक्शन को हाईड (छुपाएं) करें'}
          >
            {isHiddenBlock ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{isHiddenBlock ? 'दिखाएं (Unhide)' : 'हाईड करें'}</span>
          </button>
          <button
            type="button"
            disabled={idx <= 0}
            onClick={() => moveHomeSection(sectionId, 'UP')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold disabled:opacity-40 cursor-pointer transition"
            title="इस सेक्शन को ऊपर करें"
          >
            <ArrowUp className="w-3 h-3" />
            <span>ऊपर</span>
          </button>
          <button
            type="button"
            disabled={idx === -1 || idx >= activeHomeSectionOrder.length - 1}
            onClick={() => moveHomeSection(sectionId, 'DOWN')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold disabled:opacity-40 cursor-pointer transition"
            title="इस सेक्शन को नीचे करें"
          >
            <ArrowDown className="w-3 h-3" />
            <span>नीचे</span>
          </button>
        </div>
      </div>
    );
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: 'IMAGE' | 'VIDEO'
  ) => {
    const inputEl = e.target;
    const selectedFiles = Array.from(inputEl.files || []);
    if (selectedFiles.length === 0) return;
    setModerationError(null);
    setPostSuccessNotice(null);

    for (const file of selectedFiles) {
      if (containsAdultContent('', file.name)) {
        setModerationError('⚠️ सामग्री अस्वीकृत: केवल नग्न (Nude) फोटो/वीडियो प्रतिबंधित हैं।');
        inputEl.value = '';
        return;
      }
    }

    const firstFile = selectedFiles[0];
    const hasVideoFile = selectedFiles.some((f) => isVideoFile(f, forcedType));

    setIsUploadingMedia(true);

    try {
      // Detect true file types via magic byte sniffing + extension + MIME so every image/video format works
      const fileInfos = await Promise.all(
        selectedFiles.map(async (f) => ({
          file: f,
          info: await sniffFileMagicKindAndMime(f, forcedType),
        }))
      );
      const videoEntry = fileInfos.find((item) => item.info.kind === 'VIDEO');

      if (videoEntry) {
        const videoFile = videoEntry.file;
        const maxVideoBytes = 120 * 1024 * 1024;
        if (videoFile.size > maxVideoBytes) {
          setModerationError('⚠️ कृपया 120 MB से छोटा वीडियो चुनें।');
          inputEl.value = '';
          setIsUploadingMedia(false);
          return;
        }

        const durationSec = await getVideoDurationSeconds(videoFile);
        if (durationSec > 60.9) {
          const roundedSec = Math.round(durationSec);
          setModerationError(
            `⚠️ कृपया अधिकतम 1 मिनट (60 सेकंड) तक का वीडियो ही अपलोड करें। (चयनित वीडियो: ${roundedSec} सेकंड)`
          );
          inputEl.value = '';
          setIsUploadingMedia(false);
          return;
        }

        const rawVideoDataUrl = await readFileAsDataUrl(videoFile);
        const videoDataUrl = normalizeVideoDataUrlMime(
          rawVideoDataUrl,
          videoFile,
          videoEntry.info.mime
        );
        setMediaUrl(videoDataUrl);
        setMediaUrls([]);
        setMediaType('VIDEO');
        setMediaFileName(videoFile.name);
        setShowMediaInput(true);
      } else {
        const existingImages =
          mediaType === 'IMAGE'
            ? mediaUrls.length > 0
              ? mediaUrls
              : mediaUrl
                ? [mediaUrl]
                : []
            : [];

        if (existingImages.length >= 5) {
          setModerationError('⚠️ एक पोस्ट में अधिकतम 5 फोटो ही अपलोड किए जा सकते हैं।');
          inputEl.value = '';
          setIsUploadingMedia(false);
          return;
        }

        const remainingSlots = 5 - existingImages.length;
        const filesToProcess = selectedFiles.slice(0, remainingSlots);
        if (selectedFiles.length > remainingSlots) {
          setModerationError(
            `⚠️ एक पोस्ट में अधिकतम 5 फोटो ही जोड़े जा सकते हैं। प्रथम ${remainingSlots} फोटो जोड़े गए हैं।`
          );
        }

        const uploadedImages: string[] = [];
        for (const imgFile of filesToProcess) {
          if (imgFile.size > 50 * 1024 * 1024) {
            setModerationError('⚠️ कृपया 50 MB से छोटी फोटो चुनें।');
            continue;
          }
          const compressedDataUrl = await compressImageFile(imgFile);
          uploadedImages.push(compressedDataUrl);
        }

        if (uploadedImages.length > 0) {
          const combined = [...existingImages, ...uploadedImages].slice(0, 5);
          setMediaUrls(combined);
          setMediaUrl(combined[0]);
          setMediaType('IMAGE');
          setMediaFileName(
            combined.length > 1
              ? `${combined.length} फोटो चयनित`
              : firstFile.name
          );
          setShowMediaInput(true);
        }
      }
    } catch (err: any) {
      setModerationError(err?.message || 'फोटो/वीडियो लोड करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setIsUploadingMedia(false);
      inputEl.value = '';
    }
  };

  const handleEditPostFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: 'IMAGE' | 'VIDEO'
  ) => {
    const inputEl = e.target;
    const selectedFiles = Array.from(inputEl.files || []);
    if (selectedFiles.length === 0) return;

    setIsUploadingEditMedia(true);

    try {
      const fileInfos = await Promise.all(
        selectedFiles.map(async (f) => ({
          file: f,
          info: await sniffFileMagicKindAndMime(f, forcedType),
        }))
      );
      const videoEntry = fileInfos.find((item) => item.info.kind === 'VIDEO');

      if (videoEntry) {
        const videoFile = videoEntry.file;
        const durationSec = await getVideoDurationSeconds(videoFile);
        if (durationSec > 60.9) {
          setModerationError(
            `⚠️ कृपया अधिकतम 1 मिनट (60 सेकंड) तक का वीडियो ही अपलोड करें। (चयनित वीडियो: ${Math.round(durationSec)} सेकंड)`
          );
          inputEl.value = '';
          setIsUploadingEditMedia(false);
          return;
        }
        const rawVideoDataUrl = await readFileAsDataUrl(videoFile);
        const videoDataUrl = normalizeVideoDataUrlMime(
          rawVideoDataUrl,
          videoFile,
          videoEntry.info.mime
        );
        setEditingPostMediaType('VIDEO');
        setEditingPostMediaUrl(videoDataUrl);
        setEditingPostMediaUrls([]);
      } else {
        const existingImages =
          editingPostMediaType === 'IMAGE'
            ? editingPostMediaUrls.length > 0
              ? editingPostMediaUrls
              : editingPostMediaUrl
                ? [editingPostMediaUrl]
                : []
            : [];
        const remainingSlots = Math.max(1, 5 - existingImages.length);
        const filesToProcess = selectedFiles.slice(0, remainingSlots);
        const uploadedImages: string[] = [];
        for (const imgFile of filesToProcess) {
          const compressedDataUrl = await compressImageFile(imgFile);
          uploadedImages.push(compressedDataUrl);
        }
        if (uploadedImages.length > 0) {
          const combined = [...existingImages, ...uploadedImages].slice(0, 5);
          setEditingPostMediaType('IMAGE');
          setEditingPostMediaUrls(combined);
          setEditingPostMediaUrl(combined[0]);
        }
      }
    } catch {
      setModerationError('फोटो/वीडियो जोड़ने में त्रुटि हुई।');
    } finally {
      setIsUploadingEditMedia(false);
      inputEl.value = '';
    }
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModerationError(null);
    setPostSuccessNotice(null);

    const baseText = postContent.trim();
    const feelingPrefix = selectedFeeling ? `— ${selectedFeeling} महसूस कर रहे हैं\n` : '';
    const tagsSuffix =
      selectedTags.length > 0
        ? `\n${selectedTags.filter((t) => !baseText.includes(t)).join(' ')}`
        : '';
    const trimmedContent = `${feelingPrefix}${baseText}${tagsSuffix}`.trim();

    const activeImages =
      mediaType === 'IMAGE'
        ? mediaUrls.length > 0
          ? mediaUrls.slice(0, 5)
          : mediaUrl
            ? [mediaUrl]
            : []
        : [];
    const primaryMediaUrl =
      mediaType === 'IMAGE' ? activeImages[0] || '' : mediaUrl;

    if (!trimmedContent && !primaryMediaUrl) {
      setModerationError('कृपया पोस्ट में कुछ शब्द लिखें अथवा फोटो/वीडियो चुनें।');
      return;
    }

    // Nudity-only check on text
    if (containsAdultContent(trimmedContent, mediaFileName || undefined)) {
      setModerationError(
        '⚠️ सामग्री अस्वीकृत: केवल नग्न (Nude) सामग्री प्रतिबंधित है।'
      );
      return;
    }

    setSubmittingPost(true);
    try {
      const effectiveVisibility: 'PUBLIC' | 'PRIVATE' = isCurrentUserLockedPrivate
        ? 'PRIVATE'
        : postVisibility;
      const created = await onCreateSocialPost({
        content: trimmedContent,
        mediaType: primaryMediaUrl ? mediaType : 'TEXT',
        mediaUrl: primaryMediaUrl || undefined,
        mediaUrls: mediaType === 'IMAGE' && activeImages.length > 0 ? activeImages : undefined,
        visibility: effectiveVisibility,
      });
      if (created && typeof created === 'object' && 'id' in created) {
        setCreatedSharePost(created);
        if (onSelectPost) {
          onSelectPost(created.id);
        }
      }
      setPostContent('');
      setPostVisibility(isCurrentUserLockedPrivate ? 'PRIVATE' : 'PUBLIC');
      setMediaUrl('');
      setMediaUrls([]);
      setMediaFileName(null);
      setShowMediaInput(false);
      setMediaType('TEXT');
      setSelectedFeeling(null);
      setShowFeelingPicker(false);
      setSelectedTags([]);
      setShowTagPicker(false);
      setIsComposerExpanded(false);
      setSocialDraftSavedAt(null);
      setSocialDraftRestored(false);
      setIsSavingSocialDraft(false);
      clearDraft(socialDraftKey);
      clearDraft(getSocialPostDraftKey(null));
      setPostSuccessNotice(
        effectiveVisibility === 'PRIVATE'
          ? '🔒 आपकी प्राइवेट पोस्ट प्रकाशित हुई — यह केवल आपके जुड़े हुए मित्रों व एडमिन को दिखेगी!'
          : 'आपकी पोस्ट (फोटो/वीडियो) सोशल हलचल पर सफलतापूर्वक प्रकाशित हो गई है!'
      );
      setTimeout(() => setPostSuccessNotice(null), 4000);
    } catch (err: any) {
      setModerationError(err?.message || 'पोस्ट प्रकाशित करने में त्रुटि हुई।');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleAddComment = async (postId: string) => {
    const rawText = (commentInputsByPost[postId] ?? commentInput).trim();
    if (!rawText || !onCommentSocialPost) return;

    if (containsAdultContent(rawText)) {
      setModerationError('⚠️ टिप्पणी अस्वीकृत: नग्न सामग्री प्रतिबंधित है।');
      return;
    }

    setSubmittingComment(true);
    try {
      await onCommentSocialPost(postId, rawText);
      setCommentInputsByPost((prev) => ({ ...prev, [postId]: '' }));
      setCommentInput('');
      setActiveCommentPostId(postId);
    } catch {
      setModerationError('टिप्पणी जोड़ने में त्रुटि हुई।');
    } finally {
      setSubmittingComment(false);
    }
  };

  const parseNewspaperPostMeta = (rawText?: string): {
    isNewspaperPost: boolean;
    newspaperId?: string;
    dateKey?: string;
    cleanedBody: string;
  } => {
    const text = rawText || '';
    const isNewspaperPost =
      text.includes('#बड़नगर_अखबार') ||
      text.includes('अखबार पढ़ने के लिए क्लिक करे') ||
      text.includes('/newspapers?') ||
      (text.includes('📰') && text.includes('📁 फोल्डर:'));

    if (!isNewspaperPost) {
      return { isNewspaperPost: false, cleanedBody: text };
    }

    let newspaperId: string | undefined;
    let dateKey: string | undefined;

    const urlMatch = text.match(/\/newspapers\?([^\s\n]+)/i);
    if (urlMatch && urlMatch[1]) {
      const params = new URLSearchParams(urlMatch[1]);
      newspaperId = params.get('newspaperId') || undefined;
      dateKey = params.get('date') || undefined;
    }

    if (!dateKey) {
      const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
      if (isoMatch) {
        dateKey = isoMatch[1];
      } else {
        const hindiMonths = [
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
        const hindiDateMatch = text.match(
          new RegExp(`(\\d{1,2})\\s+(${hindiMonths.join('|')})\\s+(20\\d{2})`)
        );
        if (hindiDateMatch) {
          const day = String(parseInt(hindiDateMatch[1], 10)).padStart(2, '0');
          const mIdx = hindiMonths.indexOf(hindiDateMatch[2]) + 1;
          const month = String(mIdx).padStart(2, '0');
          const year = hindiDateMatch[3];
          dateKey = `${year}-${month}-${day}`;
        }
      }
    }

    if (!newspaperId) {
      const npLineMatch = text.match(/📰\s*([^\n(]+)/);
      if (npLineMatch && npLineMatch[1]) {
        newspaperId = npLineMatch[1].replace(/\*/g, '').trim();
      }
    }

    // Remove raw URL line and any legacy newspaper name/date header lines so only written newspaper headings appear
    const cleanedLines = text
      .split('\n')
      .map((ln) =>
        ln
          .replace(/^([•\-*]\s*)?\[[^\]]+\]\s*/g, '$1')
          .replace(/कटिंग\s*#\d+\s*[:—-]?\s*/gi, '')
          .trim()
      )
      .filter((ln) => {
        if (!ln) return false;
        if (ln.startsWith('👉 अखबार पढ़ने के लिए क्लिक करे')) return false;
        if (ln.startsWith('📰')) return false;
        if (ln.startsWith('📁')) return false;
        if (ln.startsWith('📌 मुख्य शीर्षक:')) return false;
        if (ln.startsWith('📝') && ln.includes('हेडिंग')) return false;
        if (ln.startsWith('#बड़नगर_अखबार')) return false;
        if (/बड़नगर नगर एवं क्षेत्र की प्रमुख खबर/.test(ln)) return false;
        if (/की प्रमुख खबरें?$/.test(ln)) return false;
        return true;
      })
      .join('\n')
      .replace(/^\n+/, '');

    return {
      isNewspaperPost: true,
      newspaperId,
      dateKey,
      cleanedBody: cleanedLines,
    };
  };

  const renderFormattedPostContent = (text: string) => {
    if (!text) return null;
    const tokenRegex = /(https?:\/\/[^\s]+|#[\w\u0900-\u097F_]+|@[\w\u0900-\u097F_]+)/g;
    const lines = text.split('\n');
    return lines.map((line, lineIdx) => {
      const parts = line.split(tokenRegex);
      return (
        <React.Fragment key={lineIdx}>
          {parts.map((part, partIdx) => {
            if (!part) return null;
            if (/^https?:\/\//i.test(part)) {
              if (part.includes('/newspapers')) {
                return (
                  <button
                    key={partIdx}
                    type="button"
                    onClick={() => {
                      try {
                        const u = new URL(part);
                        const npId = u.searchParams.get('newspaperId') || undefined;
                        const dt = u.searchParams.get('date') || undefined;
                        if (onOpenNewspaperFolder) {
                          onOpenNewspaperFolder(npId, dt);
                        } else {
                          onSelectService('newspapers');
                        }
                      } catch {
                        if (onOpenNewspaperFolder) {
                          onOpenNewspaperFolder();
                        } else {
                          onSelectService('newspapers');
                        }
                      }
                    }}
                    className="text-[#1877F2] hover:underline font-black break-all cursor-pointer"
                  >
                    अखबार पढ़ने के लिए क्लिक करे
                  </button>
                );
              }
              return (
                <a
                  key={partIdx}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1877F2] hover:underline font-medium break-all"
                >
                  {part}
                </a>
              );
            }
            if (part.startsWith('#') || part.startsWith('@')) {
              return (
                <button
                  key={partIdx}
                  type="button"
                  onClick={() =>
                    setActiveHashtagFilter(activeHashtagFilter === part ? null : part)
                  }
                  className="text-[#1877F2] hover:underline font-semibold inline cursor-pointer"
                >
                  {part}
                </button>
              );
            }
            return <span key={partIdx}>{part}</span>;
          })}
          {lineIdx < lines.length - 1 && <br />}
        </React.Fragment>
      );
    });
  };

  const handleSaveHeroText = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = heroTitle.trim() || 'अपना बड़नगर, अपना परिवार';
    const cleanSubtitle =
      heroSubtitle.trim() ||
      'नगर के समग्र विकास, नागरिक संवाद, आपातकालीन रक्तदान एवं पारदर्शी सामाजिक सहायता का आधिकारिक डिजिटल मंच।';
    try {
      localStorage.setItem('bn_hero_title', cleanTitle);
      localStorage.setItem('bn_hero_subtitle', cleanSubtitle);
    } catch {}
    setHeroTitle(cleanTitle);
    setHeroSubtitle(cleanSubtitle);
    setIsEditingHero(false);
    if (onUpdateSectionArchitecture && sectionArchitecture) {
      const existingHome = sectionArchitecture.sectionOverrides?.home || { sectionId: 'home' };
      await onUpdateSectionArchitecture({
        ...sectionArchitecture,
        sectionOverrides: {
          ...(sectionArchitecture.sectionOverrides || {}),
          home: {
            ...existingHome,
            sectionId: 'home',
            title: cleanTitle,
            subtitle: cleanSubtitle,
          },
        },
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const campaignPercent = featuredCampaign
    ? Math.min(100, Math.round((featuredCampaign.collectedAmount / featuredCampaign.targetAmount) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {/* Dedicated Separate Posts Section Header */}
      {mode === 'POSTS' && !selectedPostId && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-slate-900 text-white p-4 sm:p-6 border border-blue-800 shadow-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onSelectService('home')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>होम पर वापस जाएं</span>
                  </button>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                    ✨ {postSectionTitle}
                  </span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight">
                  {postSectionTitle} — मुख्य नागरिक सेवाएँ
                </h1>
                <p className="text-xs text-blue-100 leading-relaxed max-w-2xl">
                  {postSectionSubtitle}
                </p>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsEditingPostBanner((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditingPostBanner ? 'एडिट बंद करें' : 'शीर्षक एडिट करें'}</span>
                  </button>
                </div>
              )}
            </div>

            {isAdmin && isEditingPostBanner && (
              <form
                onSubmit={handleSavePostBannerMeta}
                className="mt-4 p-3.5 rounded-2xl bg-slate-950/90 border border-amber-400/60 space-y-2.5 text-xs"
              >
                <div className="font-black text-amber-300">
                  बड़नगर उपयोगी सेक्शन का नाम व विवरण संपादित करें (एडमिन):
                </div>
                <input
                  type="text"
                  value={draftPostSectionTitle}
                  onChange={(e) => setDraftPostSectionTitle(e.target.value)}
                  className="w-full p-2 rounded-lg bg-white text-slate-900 font-bold"
                  placeholder="बड़नगर उपयोगी"
                />
                <input
                  type="text"
                  value={draftPostSectionSubtitle}
                  onChange={(e) => setDraftPostSectionSubtitle(e.target.value)}
                  className="w-full p-2 rounded-lg bg-white text-slate-900"
                  placeholder="मुख्य नागरिक सेवाएँ एवं बड़नगर के सभी प्रमुख विभाग एक स्थान पर"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingPostBanner(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer"
                  >
                    सहेजें
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Super Admin Quick Control, Excel Download & Section Order Manager Bar */}
      {isAdmin && mode === 'HOME' && !selectedPostId && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-600 text-white shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-black text-amber-950">
                    सुपर एडमिन नियंत्रण कक्ष (@{currentUser?.username || 'admin_badnagar'})
                  </h3>
                  <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                    सुपर एडमिन ID सक्रिय
                  </span>
                </div>
                <p className="text-[11px] text-amber-900 mt-0.5">
                  आप किसी भी सेक्शन को अपने हिसाब से <strong>ऊपर-नीचे (⬆️⬇️)</strong> व <strong>आगे-पीछे (⬅️➡️)</strong> सेट कर सकते हैं और साइन-अप का स्थायी Excel डाउनलोड कर सकते हैं।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSectionOrderPanel(!showSectionOrderPanel)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition cursor-pointer ${
                  showSectionOrderPanel
                    ? 'bg-orange-600 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{showSectionOrderPanel ? 'सेक्शन क्रम पैनल बंद करें' : 'सेक्शन आगे-पीछे / ऊपर-नीचे करें'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadAdminCsv(
                    '/api/users/export.csv',
                    currentUser,
                    `Hum_Barnagar_Wale_SignUp_Citizens_${Date.now()}.csv`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>साइन-अप Excel डाउनलोड (.CSV)</span>
              </button>

              {onOpenAdminPortal && (
                <button
                  type="button"
                  onClick={onOpenAdminPortal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>प्रशासनिक नियंत्रण कक्ष</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Super Admin Section Reorder Panel (ऊपर-नीचे / आगे-पीछे) */}
          {showSectionOrderPanel && (
            <div className="bg-white rounded-2xl border-2 border-amber-400 p-4 space-y-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-orange-600" />
                    <span>सुपर एडमिन सेक्शन क्रम प्रबंधन (आगे-पीछे एवं ऊपर-नीचे)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    यहाँ किया गया बदलाव तुरंत सेव हो जाता है और सभी नागरिकों को इसी क्रम में दिखाई देगा।
                  </p>
                </div>
                {onUpdateLayoutOrder && (
                  <button
                    type="button"
                    onClick={() => onUpdateLayoutOrder({ reset: true })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>डिफ़ॉल्ट क्रम रीसेट करें</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 1. Home Page Vertical Sections (ऊपर / नीचे) */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                  <div className="text-xs font-black text-slate-900">
                    1. होम पेज के मुख्य सेक्शन (ऊपर ⬆️ / नीचे ⬇️ करें)
                  </div>
                  <div className="space-y-1.5">
                    {activeHomeSectionOrder.map((secId, idx) => (
                      <div
                        key={secId}
                        className="flex items-center justify-between gap-2 bg-white p-2 rounded-xl border border-slate-200 text-xs"
                      >
                        <span className="font-bold text-slate-800">
                          <span className="inline-block w-5 h-5 rounded-md bg-blue-100 text-blue-900 text-center font-mono text-[11px] leading-5 mr-1.5">
                            {idx + 1}
                          </span>
                          {HOME_SECTION_LABELS[secId] || secId}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHomeSection(secId, 'UP')}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 font-bold text-[11px] disabled:opacity-30 cursor-pointer flex items-center gap-0.5"
                          >
                            <ArrowUp className="w-3 h-3" />
                            <span>ऊपर</span>
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeHomeSectionOrder.length - 1}
                            onClick={() => moveHomeSection(secId, 'DOWN')}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 font-bold text-[11px] disabled:opacity-30 cursor-pointer flex items-center gap-0.5"
                          >
                            <ArrowDown className="w-3 h-3" />
                            <span>नीचे</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Top Header Menu & 14 Service Sections (आगे / पीछे) */}
                <div className="space-y-3">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                    <div className="text-xs font-black text-slate-900">
                      2. टॉप मेनू बार के सेक्शन (आगे ⬅️ / पीछे ➡️ करें)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeHeaderNavOrder.map((tabId, idx) => (
                        <div
                          key={tabId}
                          className="flex items-center gap-1 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
                        >
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHeaderNavTab(tabId, 'LEFT')}
                            className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="आगे करें"
                          >
                            <ArrowLeft className="w-3 h-3 text-blue-700" />
                          </button>
                          <span className="font-bold text-slate-800 text-[11px]">
                            {idx + 1}. {HEADER_NAV_LABELS[tabId] || tabId}
                          </span>
                          <button
                            type="button"
                            disabled={idx === activeHeaderNavOrder.length - 1}
                            onClick={() => moveHeaderNavTab(tabId, 'RIGHT')}
                            className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            title="पीछे करें"
                          >
                            <ArrowRight className="w-3 h-3 text-blue-700" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                    <div className="text-xs font-black text-slate-900">
                      3. मुख्य 14 नागरिक सेवा सेक्शन (आगे ⬅️ / पीछे ➡️ / ऊपर-नीचे करें)
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                      {services.map((svc, idx) => (
                        <div
                          key={svc.id}
                          className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        >
                          <span className="font-bold text-slate-800 truncate">
                            {idx + 1}. {svc.title}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveServiceCard(svc.id, 'LEFT')}
                              className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-600 hover:text-white text-slate-700 font-bold text-[10px] disabled:opacity-30 cursor-pointer"
                            >
                              ⬅️ आगे / ऊपर
                            </button>
                            <button
                              type="button"
                              disabled={idx === services.length - 1}
                              onClick={() => moveServiceCard(svc.id, 'RIGHT')}
                              className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-600 hover:text-white text-slate-700 font-bold text-[10px] disabled:opacity-30 cursor-pointer"
                            >
                              पीछे / नीचे ➡️
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Render Home Sections dynamically according to Super Admin's chosen order (or ONLY social_feed when focused on a shared /post/:id) */}
      {(selectedPostId ? ['social_feed'] : activeHomeSectionOrder).map((sectionId) => {
        if (sectionId === 'hero') {
          return (
            <div key="hero" className="space-y-1.5">
              {renderSectionMoveControls('hero', 'मुख्य स्वागत बैनर')}
              <div className="relative rounded-2xl bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] text-white p-5 md:p-8 shadow-sm overflow-hidden">
                <div className="relative z-10 max-w-2xl space-y-3.5">
                  <div className="flex flex-col items-center justify-center text-center gap-2">
                    <span className="px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold tracking-wide">
                      बड़नगर वाले सामाजिक संस्था द्वारा संचालित
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectService('sahyog')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs font-black tracking-wide shadow-md transition-all hover:scale-105 cursor-pointer"
                    >
                      <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                      <span>संस्था को दान देने के लिए यहां क्लिक करे</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src="/emblem-256.png"
                        alt="Hum Barnagar Wale"
                        decoding="async"
                        className="w-12 h-12 rounded-full object-cover sm:hidden border-2 border-amber-300 shrink-0 shadow-md"
                      />
                      <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-tight">
                        {heroTitle}
                      </h1>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setIsEditingHero(!isEditingHero)}
                        className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-amber-200 text-[11px] font-bold flex items-center gap-1 shrink-0 transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>संपादित करें</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs md:text-sm text-blue-100 font-normal leading-relaxed">
                    {heroSubtitle}
                  </p>

                  {isAdmin && isEditingHero && (
                    <form onSubmit={handleSaveHeroText} className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-400/50 space-y-2.5 text-xs">
                      <div className="font-bold text-amber-300">होम पेज बैनर शीर्षक व संदेश संपादित करें (Super Admin):</div>
                      <input
                        type="text"
                        value={heroTitle}
                        onChange={(e) => setHeroTitle(e.target.value)}
                        className="w-full p-2 rounded-lg bg-white text-slate-900 font-bold"
                        placeholder="मुख्य शीर्षक"
                      />
                      <textarea
                        rows={2}
                        value={heroSubtitle}
                        onChange={(e) => setHeroSubtitle(e.target.value)}
                        className="w-full p-2 rounded-lg bg-white text-slate-900"
                        placeholder="उप-शीर्षक संदेश"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingHero(false)}
                          className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-semibold"
                        >
                          रद्द करें
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
                        >
                          सहेजें
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <div className="hidden sm:block absolute -right-6 -bottom-6 pointer-events-none opacity-25">
                  <img
                    src="/emblem-256.png"
                    alt="Hum Barnagar Wale Logo"
                    loading="lazy"
                    decoding="async"
                    className="w-64 h-64 rounded-full object-cover"
                  />
                </div>
              </div>
            </div>
          );
        }

        if (sectionId === 'citizen_strip') {
          return null;
        }

        if (sectionId === 'stories') {
          return (
            <div key="stories" className="space-y-1.5">
              {renderSectionMoveControls('stories', 'नागरिक फोटो स्टोरी (Stories)')}
              <div className="bg-gradient-to-r from-pink-50/70 via-amber-50/50 to-orange-50/70 rounded-2xl p-3.5 border border-pink-100 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-600" />
                      <span>नागरिक स्टोरी (Stories)</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onOpenFriendsModal && (
                      <button
                        type="button"
                        onClick={() => onOpenFriendsModal('SEARCH')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white hover:bg-blue-50 text-[#1877F2] border border-blue-200 text-[11px] font-bold transition shadow-2xs cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>मित्र जोड़ें</span>
                        {friendshipState.incomingRequests.length > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[9px] font-black">
                            {friendshipState.incomingRequests.length}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setStoryError(null);
                        setShowStoryUploadModal(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-pink-600 to-orange-500 hover:from-pink-700 hover:to-orange-600 text-white text-[11px] font-bold transition shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>स्टोरी लगाएं</span>
                    </button>
                  </div>
                </div>

                {/* Round (Circular) Add Story & Stories Strip */}
                <div className="flex items-start gap-4 overflow-x-auto pb-1.5 pt-1 px-1">
                  {/* Round Add Story Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setStoryError(null);
                      setShowStoryUploadModal(true);
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer w-20"
                  >
                    <div className="relative w-20 h-20 rounded-full p-[3px] bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 shadow-sm group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-full bg-white border-2 border-dashed border-pink-300 group-hover:bg-pink-50 flex flex-col items-center justify-center transition">
                        <ImageIcon className="w-6 h-6 text-pink-600" />
                        <span className="text-[8px] font-bold text-pink-700 mt-0.5">फोटो जोड़ें</span>
                      </div>
                      <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-pink-600 text-white border-2 border-white flex items-center justify-center shadow-xs">
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 leading-tight text-center truncate w-full">
                      अपनी स्टोरी
                    </span>
                  </button>

                  {/* Round Active Citizen Stories */}
                  {activeStories.map((story, idx) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setActiveStoryIndex(idx)}
                      className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer w-20 text-center"
                    >
                      <div className="relative w-20 h-20 rounded-full p-[3px] bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 shadow-md group-hover:scale-105 transition-transform">
                        <div className="w-full h-full rounded-full overflow-hidden border-2 border-white bg-slate-900 relative">
                          <img
                            src={story.imageUrl}
                            alt={story.authorName}
                            className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-300"
                          />
                        </div>

                        {story.isSuperAdmin && (
                          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[8px] font-black px-1.5 py-0.5 rounded-full border border-white whitespace-nowrap shadow-2xs">
                            सुपर एडमिन
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] font-bold text-slate-800 truncate w-full leading-tight mt-0.5">
                        {story.authorName}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        }

        if (sectionId === 'social_feed') {
          return (
            <div key="social_feed" className="space-y-1.5">
              {!selectedPostId && renderSectionMoveControls('social_feed', 'सोशल हलचल')}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
                {!selectedPostId && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-pink-100 text-pink-700">
                      <MessageSquareShare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-black text-slate-900">
                          सोशल हलचल
                        </h2>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          चलती लाइव फीड
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        बड़नगर के नागरिक अपने विचार, फोटो, वीडियो एवं नगर के उत्सव सीधे यहाँ साझा कर सकते हैं।
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {onOpenFriendsModal && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenFriendsModal(
                            friendshipState.incomingRequests.length > 0 ? 'REQUESTS' : 'SEARCH'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                        title="मोबाइल नंबर से प्रोफाइल खोजें व फ्रेंड रिक्वेस्ट भेजें"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>मित्र खोजें / रिक्वेस्ट</span>
                        {friendshipState.incomingRequests.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black">
                            {friendshipState.incomingRequests.length}
                          </span>
                        )}
                      </button>
                    )}
                    {onRefreshSocialFeed && (
                      <button
                        type="button"
                        onClick={() => onRefreshSocialFeed()}
                        disabled={isRefreshingSocial}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition shadow-2xs"
                        title="लाइव रीफ्रेश करें"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingSocial ? 'animate-spin text-pink-600' : 'text-slate-500'}`} />
                        <span>{isRefreshingSocial ? 'अपडेट जारी...' : 'लाइव रीफ्रेश'}</span>
                      </button>
                    )}
                  </div>
                </div>
                )}

        {/* 1. Facebook-Style Create Post Card */}
        {!selectedPostId && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3.5">
          {/* Top Row: User Profile Avatar + Expandable "What's on your mind?" Textarea */}
          <div className="flex items-start gap-3">
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.fullName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 shadow-2xs"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                {currentUser?.fullName?.charAt(0) || 'न'}
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-2">
              {/* Active Feeling & Tags Display above Textarea */}
              {(selectedFeeling || selectedTags.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span className="font-bold text-slate-900">
                    {currentUser?.fullName || 'नागरिक'}
                  </span>
                  {selectedFeeling && (
                    <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                      <span>— {selectedFeeling} महसूस कर रहे हैं</span>
                      <button
                        type="button"
                        onClick={() => setSelectedFeeling(null)}
                        className="text-slate-400 hover:text-red-600 ml-0.5 cursor-pointer"
                        title="हटाएं"
                      >
                        ✕
                      </button>
                    </span>
                  )}
                  {selectedTags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 text-[#1877F2] font-semibold"
                    >
                      <span>{tg}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedTags((prev) => prev.filter((item) => item !== tg))
                        }
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        title="टैग हटाएं"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <textarea
                ref={postInputRef}
                rows={isComposerExpanded || postContent.length > 60 || showMediaInput ? 4 : 2}
                value={postContent}
                onFocus={() => setIsComposerExpanded(true)}
                onChange={(e) => {
                  setPostContent(e.target.value);
                  if (socialDraftRestored) setSocialDraftRestored(false);
                  if (moderationError) setModerationError(null);
                }}
                placeholder={
                  currentUser
                    ? `What's on your mind, ${currentUser.fullName}? (बड़नगर के विचार, समाचार या फोटो/वीडियो साझा करें...)`
                    : "What's on your mind? (बड़नगर के बारे में अपने विचार, समाचार या फोटो/वीडियो साझा करें...)"
                }
                className="w-full text-sm px-4 py-3 rounded-2xl border border-slate-200 bg-[#F0F2F5] hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1877F2] transition resize-y leading-relaxed text-slate-900 placeholder:text-slate-500"
              />

              {(postContent.trim() || selectedFeeling || selectedTags.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-[11px] text-emerald-900">
                  <div className="flex items-center gap-1.5 font-semibold min-w-0">
                    <Save className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {isSavingSocialDraft
                        ? 'ड्राफ्ट सुरक्षित हो रहा है...'
                        : socialDraftRestored
                          ? `पिछला अधूरा ड्राफ्ट पुनः लोड किया गया${socialDraftSavedAt ? ` (${formatDraftSavedTime(socialDraftSavedAt)})` : ''}`
                          : `ऑटो-सेव ड्राफ्ट सुरक्षित${socialDraftSavedAt ? ` (${formatDraftSavedTime(socialDraftSavedAt)})` : ''}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearSocialPostDraft}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-[10px] transition cursor-pointer shrink-0"
                    title="सहेजा गया ड्राफ्ट हटाएं"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>ड्राफ्ट हटाएं</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Feeling/Activity Picker Drawer */}
          {showFeelingPicker && (
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-950">
                <span className="flex items-center gap-1.5">
                  <Smile className="w-4 h-4 text-amber-500" />
                  <span>अपनी भावना या गतिविधि चुनें (Feeling / Activity):</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowFeelingPicker(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FEELING_OPTIONS.map((f) => {
                  const fullVal = `${f.emoji} ${f.label}`;
                  const isSelected = selectedFeeling === fullVal;
                  return (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => {
                        setSelectedFeeling(isSelected ? null : fullVal);
                        setShowFeelingPicker(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-white hover:bg-amber-100 text-slate-800 border-amber-200'
                      }`}
                    >
                      {fullVal}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tag / Hashtag Picker Drawer */}
          {showTagPicker && (
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-blue-950">
                <span className="flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-[#1877F2]" />
                  <span>लोगों या विषय को टैग करें (Tag People / Topic):</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowTagPicker(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAG_OPTIONS.map((tg) => {
                  const active = selectedTags.includes(tg);
                  return (
                    <button
                      key={tg}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tg) ? prev.filter((item) => item !== tg) : [...prev, tg]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-[#1877F2] text-white border-[#1877F2]'
                          : 'bg-white hover:bg-blue-100 text-[#1877F2] border-blue-200'
                      }`}
                    >
                      {tg}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customTagInput.trim()) {
                      e.preventDefault();
                      const formatted =
                        customTagInput.trim().startsWith('#') ||
                        customTagInput.trim().startsWith('@')
                          ? customTagInput.trim()
                          : `@${customTagInput.trim().replace(/\s+/g, '_')}`;
                      if (!selectedTags.includes(formatted)) {
                        setSelectedTags((prev) => [...prev, formatted]);
                      }
                      setCustomTagInput('');
                    }
                  }}
                  placeholder="नाम या हैशटैग लिखें (उदा. @राम_शर्मा या #बड़नगर)..."
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-blue-200 bg-white focus:outline-none focus:border-[#1877F2]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customTagInput.trim()) return;
                    const formatted =
                      customTagInput.trim().startsWith('#') ||
                      customTagInput.trim().startsWith('@')
                        ? customTagInput.trim()
                        : `@${customTagInput.trim().replace(/\s+/g, '_')}`;
                    if (!selectedTags.includes(formatted)) {
                      setSelectedTags((prev) => [...prev, formatted]);
                    }
                    setCustomTagInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-bold cursor-pointer"
                >
                  टैग जोड़ें
                </button>
              </div>
            </div>
          )}

          {/* Uploading Indicator */}
          {isUploadingMedia && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 font-semibold flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#1877F2]" />
              <span>फोटो / वीडियो तैयार किया जा रहा है, कृपया प्रतीक्षा करें...</span>
            </div>
          )}

          {/* Image / Video Upload Preview with Remove Button */}
          {showMediaInput && (mediaUrls.length > 0 || mediaUrl) && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  {mediaType === 'VIDEO' ? (
                    <>
                      <VideoIcon className="w-4 h-4 text-emerald-600" />
                      <span>
                        {mediaFileName
                          ? `चयनित वीडियो (1 मिनट तक): ${mediaFileName}`
                          : 'वीडियो प्रीव्यू (अधिकतम 1 मिनट)'}
                      </span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4 text-emerald-600" />
                      <span>
                        {mediaUrls.length > 0
                          ? `चयनित फोटो प्रीव्यू (${mediaUrls.length}/5)`
                          : 'फोटो प्रीव्यू'}
                      </span>
                    </>
                  )}
                </span>

                <div className="flex items-center gap-1.5">
                  {mediaType === 'IMAGE' && mediaUrls.length > 0 && mediaUrls.length < 5 && (
                    <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" />
                      <span>और फोटो जोड़ें ({mediaUrls.length}/5)</span>
                      <input
                        type="file"
                        accept={ALL_IMAGE_ACCEPT}
                        multiple
                        onChange={(e) => handleFileUpload(e, 'IMAGE')}
                        className="hidden"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMediaInput(false);
                      setMediaUrl('');
                      setMediaUrls([]);
                      setMediaFileName(null);
                      setMediaType('TEXT');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>हटाएं (Remove)</span>
                  </button>
                </div>
              </div>

              {mediaType === 'VIDEO' && mediaUrl && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 max-h-72 bg-slate-950 flex items-center justify-center">
                  <UniversalPostVideo
                    src={mediaUrl}
                    className="max-h-72 rounded-lg w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowMediaInput(false);
                      setMediaUrl('');
                      setMediaUrls([]);
                      setMediaFileName(null);
                      setMediaType('TEXT');
                    }}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center shadow-md cursor-pointer transition"
                    title="वीडियो हटाएं"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {mediaType === 'IMAGE' && (mediaUrls.length > 0 || mediaUrl) && (
                <div
                  className={`grid gap-2 ${
                    (mediaUrls.length || 1) === 1
                      ? 'grid-cols-1'
                      : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                  }`}
                >
                  {(mediaUrls.length > 0 ? mediaUrls : [mediaUrl])
                    .filter((u) => typeof u === 'string' && u.trim().length > 0)
                    .map((imgUrl, idx) => (
                      <div
                        key={`${idx}-${imgUrl.slice(0, 24)}`}
                        className={`relative group rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center ${
                          (mediaUrls.length || 1) === 1 ? 'max-h-72' : 'h-32'
                        }`}
                      >
                        <UniversalPostImage
                          src={imgUrl}
                          alt={`Preview ${idx + 1}`}
                          onClick={() => setLightboxImageUrl(imgUrl)}
                          className={
                            (mediaUrls.length || 1) === 1
                              ? 'w-full max-h-72 object-contain cursor-pointer'
                              : 'w-full h-full object-cover cursor-pointer'
                          }
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const currentList = mediaUrls.length > 0 ? mediaUrls : [mediaUrl];
                            const nextList = currentList.filter((_, i) => i !== idx);
                            setMediaUrls(nextList);
                            setMediaUrl(nextList[0] || '');
                            if (nextList.length === 0) {
                              setShowMediaInput(false);
                              setMediaFileName(null);
                              setMediaType('TEXT');
                            } else {
                              setMediaFileName(`${nextList.length} फोटो चयनित`);
                            }
                          }}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 hover:bg-red-600 text-white flex items-center justify-center shadow-md cursor-pointer transition"
                          title="यह फोटो हटाएं"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* Adult Moderation / Validation Error Alert */}
          {moderationError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{moderationError}</span>
            </div>
          )}

          {/* Post Success Notice */}
          {postSuccessNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{postSuccessNotice}</span>
            </div>
          )}

          {/* Public / Private Audience Selector */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-600">यह पोस्ट कौन देख सकता है?</span>
              <div className="inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  disabled={isCurrentUserLockedPrivate}
                  onClick={() => {
                    if (!isCurrentUserLockedPrivate) setPostVisibility('PUBLIC');
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                    isCurrentUserLockedPrivate
                      ? 'opacity-45 cursor-not-allowed text-slate-500'
                      : postVisibility === 'PUBLIC'
                      ? 'bg-[#1877F2] text-white shadow-2xs cursor-pointer'
                      : 'text-slate-700 hover:bg-white cursor-pointer'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>पब्लिक (सभी को)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPostVisibility('PRIVATE')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    postVisibility === 'PRIVATE' || isCurrentUserLockedPrivate
                      ? 'bg-indigo-700 text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>प्राइवेट (केवल जुड़े हुए मित्र)</span>
                </button>
              </div>
            </div>
            {isCurrentUserLockedPrivate && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-950 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  {currentUserPrivacyMode === 'ALWAYS_PRIVATE'
                    ? 'एडमिन द्वारा आपका अकाउंट "हमेशा प्राइवेट" मोड पर है — आप पब्लिक पोस्ट नहीं कर सकते (आपकी पोस्ट केवल जुड़े हुए मित्र व एडमिन देख सकेंगे)।'
                    : 'एडमिन द्वारा आपका अकाउंट "प्राइवेट मोड" पर किया गया है — जब तक एडमिन पुनः पब्लिक नहीं करते, आपकी सभी पोस्ट प्राइवेट रहेंगी।'}
                </span>
              </div>
            )}
          </div>

          {/* Facebook-Style Action Bar: Photo/Video (Green), Feeling/Activity (Yellow), Tag (Blue) + Post Submit Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-200">
            <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 flex-wrap">
              {/* 1. Photo/Video (Green) */}
              <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 text-xs font-bold transition">
                <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="truncate">फोटो/वीडियो (Photo/Video)</span>
                <input
                  type="file"
                  accept={ALL_MEDIA_ACCEPT}
                  multiple
                  onChange={(e) => handleFileUpload(e)}
                  className="hidden"
                />
              </label>

              {/* 2. Feeling/Activity (Yellow) */}
              <button
                type="button"
                onClick={() => {
                  setShowFeelingPicker((prev) => !prev);
                  setShowTagPicker(false);
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedFeeling || showFeelingPicker
                    ? 'bg-amber-50 text-amber-800'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Smile className="w-5 h-5 text-amber-500 shrink-0" />
                <span className="truncate">भावना/गतिविधि (Feeling)</span>
              </button>

              {/* 3. Tag (Blue) */}
              <button
                type="button"
                onClick={() => {
                  setShowTagPicker((prev) => !prev);
                  setShowFeelingPicker(false);
                  setShowBusinessSharePicker(false);
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedTags.length > 0 || showTagPicker
                    ? 'bg-blue-50 text-[#1877F2]'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Tag className="w-5 h-5 text-[#1877F2] shrink-0" />
                <span className="truncate">टैग करें (Tag)</span>
              </button>

              {/* 4. Share Market Establishment to Post (सभी यूजर के लिए) */}
              <button
                type="button"
                onClick={() => {
                  setShowBusinessSharePicker((prev) => !prev);
                  setShowFeelingPicker(false);
                  setShowTagPicker(false);
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  showBusinessSharePicker
                    ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                    : 'hover:bg-indigo-50 text-indigo-800 border border-indigo-100'
                }`}
                title="बाजार में जोड़ा गया कोई भी प्रतिष्ठान सीधे पोस्ट में शेयर करें"
              >
                <Store className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="truncate">🏪 प्रतिष्ठान शेयर करें</span>
              </button>
            </div>

            {/* Post Submit Button (Disabled when text and image/video are empty) */}
            <button
              type="button"
              onClick={handlePostSubmit}
              disabled={
                submittingPost ||
                isUploadingMedia ||
                (!postContent.trim() && !mediaUrl && mediaUrls.length === 0)
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs sm:text-sm font-bold transition shadow-xs disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submittingPost ? 'पोस्ट हो रहा है...' : 'पोस्ट करें (Post)'}</span>
            </button>
          </div>

          {/* 🏪 Share Market Establishment Picker inside Create Post Card (सभी यूजर के लिए) */}
          {showBusinessSharePicker && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-indigo-600" />
                    <span>बाजार का प्रतिष्ठान पोस्ट में शेयर करें (सभी यूजर के लिए)</span>
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    नीचे किसी भी दुकान/प्रतिष्ठान को चुनें — उसका विवरण और फोटो आपकी पोस्ट में जुड़ जाएगा या सीधे शेयर हो जाएगा।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBusinessSharePicker(false)}
                  className="p-1 rounded-lg hover:bg-indigo-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                value={businessPickerSearch}
                onChange={(e) => setBusinessPickerSearch(e.target.value)}
                placeholder="प्रतिष्ठान का नाम, श्रेणी या संचालक खोजें..."
                className="w-full text-xs p-2 rounded-xl border border-indigo-200 bg-white focus:outline-none focus:border-indigo-600"
              />

              <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                {businesses
                  .filter((b) => {
                    if (!businessPickerSearch.trim()) return true;
                    const q = businessPickerSearch.toLowerCase();
                    return (
                      b.businessName.toLowerCase().includes(q) ||
                      b.ownerName.toLowerCase().includes(q) ||
                      b.category.toLowerCase().includes(q) ||
                      b.address.toLowerCase().includes(q)
                    );
                  })
                  .slice(0, 16)
                  .map((biz) => {
                    const bizImg =
                      biz.imageUrl ||
                      biz.images?.[0] ||
                      biz.products?.[0]?.imageUrl ||
                      biz.products?.[0]?.images?.[0] ||
                      '';
                    return (
                      <div
                        key={biz.id}
                        className="p-2.5 rounded-xl bg-white border border-indigo-200 flex items-center justify-between gap-2 hover:border-indigo-500 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-slate-900 break-words leading-snug">
                            🏪 {biz.businessName}
                          </div>
                          <div className="text-[10px] text-slate-500 break-words leading-snug">
                            {biz.category} • {biz.ownerName} • {biz.address}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const shareText = `🏪 बड़नगर स्थानीय बाजार प्रतिष्ठान:\n*${biz.businessName}* (${biz.category})\n👤 संचालक: ${biz.ownerName}\n📍 पता: ${biz.address}\n📞 संपर्क: ${biz.contactNumber}${biz.description ? `\n✨ विवरण: ${biz.description}` : ''}\n#बड़नगर_बाजार #HumBarnagarWale`;
                              setPostContent(shareText);
                              setIsComposerExpanded(true);
                              if (bizImg) {
                                setMediaType('IMAGE');
                                setMediaUrl(bizImg);
                                setMediaUrls([bizImg]);
                                setShowMediaInput(true);
                              }
                              setShowBusinessSharePicker(false);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer"
                          >
                            पोस्ट में जोड़ें
                          </button>
                          {onShareBusinessToPost && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onShareBusinessToPost(biz);
                                setShowBusinessSharePicker(false);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                            >
                              तुरंत शेयर
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
        )}

        {/* 🔍 Social Feed Search Bar & Category Filters at the top of the social feed */}
        {!selectedPostId && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={feedSearchQuery}
              onChange={(e) => {
                setFeedSearchQuery(e.target.value);
                setVisiblePostLimit(e.target.value.trim() ? Math.max(socialPosts.length, POST_PAGE_SIZE) : POST_PAGE_SIZE);
              }}
              placeholder="बड़नगर कम्युनिटी फीड में पोस्ट, #हैशटैग, नागरिक या विषय खोजें..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-[#1877F2]"
            />
            {feedSearchQuery && (
              <button
                type="button"
                onClick={() => setFeedSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: 'ALL', label: '🌐 सभी पोस्ट' },
              { id: 'MEDIA', label: '📸 फोटो / वीडियो' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFeedCategoryFilter(cat.id as any);
                  setVisiblePostLimit(POST_PAGE_SIZE);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                  feedCategoryFilter === cat.id
                    ? 'bg-[#1877F2] text-white border-[#1877F2] shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
        )}

        {/* Newly Created Post Share Banner (Share Only) */}
        {createdSharePost && (
          <div className="rounded-2xl border border-emerald-400 bg-emerald-50/90 p-3.5 shadow-2xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  आपकी पोस्ट सफलतापूर्वक प्रकाशित हो गई है!
                </h3>
                <p className="text-[11px] text-slate-600 truncate">
                  इसे अपने मित्रों एवं बड़नगर समूह में सीधे शेयर करें
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSharePostItem(createdSharePost)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>शेयर करें</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedSharePost(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Active Hashtag / Tag Filter Bar */}
        {activeHashtagFilter && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#1877F2]">
              फ़िल्टर सक्रिय: {activeHashtagFilter}
            </span>
            <button
              type="button"
              onClick={() => setActiveHashtagFilter(null)}
              className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 font-bold hover:bg-blue-100 cursor-pointer"
            >
              फ़िल्टर हटाएं ✕
            </button>
          </div>
        )}

        {/* Selected Post Focused Header Bar (when opened via /post/:id — shows ONLY this post) */}
        {selectedPostId && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {onSelectPost && (
                <button
                  type="button"
                  onClick={() => onSelectPost(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 text-slate-900 text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-amber-800" />
                  <span>सभी पोस्ट देखें</span>
                </button>
              )}
              <span className="text-xs font-bold text-amber-950">
                {socialPosts.find((p) => p.id === selectedPostId)?.authorName
                  ? `चयनित पोस्ट: ${socialPosts.find((p) => p.id === selectedPostId)?.authorName}`
                  : 'चयनित पोस्ट'}
              </span>
            </div>
          </div>
        )}

        {/* 2. Facebook-Style Feed Post Cards (Shows ONLY selectedPostId when opened via direct link; otherwise 10 posts + See More) */}
        <div className="space-y-4 pt-1">
          {(() => {
            const sortedPosts = [...socialPosts]
              .filter((p) => {
                // Focused single-post mode when opened via direct /post/:id link
                if (selectedPostId) {
                  if (p.id !== selectedPostId) return false;
                  if (
                    p.visibility === 'PRIVATE' &&
                    !canViewConnectedOnlyContent(
                      p.authorUserId,
                      p.authorMobile,
                      p.authorUsername,
                      p.authorName
                    )
                  ) {
                    return false;
                  }
                  return true;
                }
                // Privacy enforcement: PRIVATE posts visible ONLY to author, connected friends, or Admin
                if (
                  p.visibility === 'PRIVATE' &&
                  !canViewConnectedOnlyContent(
                    p.authorUserId,
                    p.authorMobile,
                    p.authorUsername,
                    p.authorName
                  )
                ) {
                  return false;
                }
                if (activeHashtagFilter) {
                  if (!(p.content || '').toLowerCase().includes(activeHashtagFilter.toLowerCase())) {
                    return false;
                  }
                }
                if (feedSearchQuery.trim()) {
                  const q = feedSearchQuery.toLowerCase().trim();
                  const matchContent = (p.content || '').toLowerCase().includes(q);
                  const matchAuthor = (p.authorName || '').toLowerCase().includes(q);
                  const matchWard = (p.wardLocality || '').toLowerCase().includes(q);
                  if (!matchContent && !matchAuthor && !matchWard) return false;
                }
                if (feedCategoryFilter === 'PINNED') {
                  return Boolean(
                    p.isPinned && (!p.pinnedUntil || new Date(p.pinnedUntil).getTime() > Date.now())
                  );
                }
                if (feedCategoryFilter === 'MARKET') {
                  const txt = (p.content || '').toLowerCase();
                  return (
                    Boolean(p.sharedBusinessId) ||
                    txt.includes('बाजार') ||
                    txt.includes('प्रतिष्ठान') ||
                    txt.includes('दुकान') ||
                    txt.includes('🏪')
                  );
                }
                if (feedCategoryFilter === 'CIVIC_BLOOD') {
                  const txt = (p.content || '').toLowerCase();
                  return (
                    txt.includes('रक्त') ||
                    txt.includes('blood') ||
                    txt.includes('सेवा') ||
                    txt.includes('जनसमस्या') ||
                    txt.includes('अपील')
                  );
                }
                if (feedCategoryFilter === 'MEDIA') {
                  return Boolean(
                    p.mediaUrl || (Array.isArray(p.mediaUrls) && p.mediaUrls.length > 0)
                  );
                }
                if (feedCategoryFilter === 'SAVED') {
                  return savedPostIds.includes(p.id);
                }
                return true;
              })
              .sort((a, b) => {
                if (selectedPostId) {
                  if (a.id === selectedPostId) return -1;
                  if (b.id === selectedPostId) return 1;
                }
                const aPinnedActive = Boolean(
                  a.isPinned && (!a.pinnedUntil || new Date(a.pinnedUntil).getTime() > Date.now())
                );
                const bPinnedActive = Boolean(
                  b.isPinned && (!b.pinnedUntil || new Date(b.pinnedUntil).getTime() > Date.now())
                );
                if (aPinnedActive !== bPinnedActive) {
                  return aPinnedActive ? -1 : 1;
                }
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
              });

            if (sortedPosts.length === 0) {
              return (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2.5">
                  <MessageSquareShare className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    {selectedPostId
                      ? 'यह पोस्ट उपलब्ध नहीं है या हटा दी गई है'
                      : 'अभी तक कोई सोशल पोस्ट नहीं है'}
                  </p>
                  {selectedPostId && onSelectPost ? (
                    <button
                      type="button"
                      onClick={() => onSelectPost(null)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>सभी पोस्ट देखें</span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      ऊपर दिए गए बॉक्स में बड़नगर का पहला सामाजिक विचार या फोटो साझा करें!
                    </p>
                  )}
                </div>
              );
            }

            const visiblePosts = sortedPosts.slice(0, visiblePostLimit);
            const remainingCount = Math.max(0, sortedPosts.length - visiblePostLimit);

            return (
              <>
                {visiblePosts.map((post) => {
                  const isSelectedPost = selectedPostId === post.id;
                  const currentUserKey = currentUser ? currentUser.mobile : 'guest';
                  const hasLiked = Boolean(post.likedBy?.includes(currentUserKey));
                  const userReactionType: PostReactionType | undefined =
                    post.reactions?.[currentUserKey] || (hasLiked ? 'LIKE' : undefined);
                  const activeReactionMeta = userReactionType
                    ? FB_REACTIONS.find((r) => r.type === userReactionType) || FB_REACTIONS[0]
                    : null;
                  const isReactionBarOpen = openReactionBarPostId === post.id;
                  const normMobile = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
                  const cleanUserMobile = normMobile(currentUser?.mobile);
                  const isPostOwner = Boolean(
                    currentUser &&
                      ((post.authorUserId &&
                        currentUser.id &&
                        post.authorUserId === currentUser.id) ||
                        (post.authorUsername &&
                          currentUser.username &&
                          post.authorUsername.replace(/^@+/, '').toLowerCase() ===
                            currentUser.username.replace(/^@+/, '').toLowerCase()) ||
                        (cleanUserMobile.length === 10 &&
                          normMobile(post.authorMobile) === cleanUserMobile))
                  );
                  const canManagePost = Boolean(isAdmin || isPostOwner);
                  const isMenuOpen = openMenuPostId === post.id;
                  const likeCount = post.likes || 0;
                  const commentCount = post.comments?.length || 0;
                  const shareCount = postShareCounts[post.id] || 0;
                  const isCommentsOpen =
                    activeCommentPostId === post.id || commentCount > 0;
                  const postCommentText = commentInputsByPost[post.id] ?? '';

                  // Compute distinct reactions on this post for the Facebook-style stats row
                  const reactionCountsMap: Partial<Record<PostReactionType, number>> = {};
                  if (post.reactions) {
                    Object.values(post.reactions).forEach((rType) => {
                      if (rType) {
                        reactionCountsMap[rType] = (reactionCountsMap[rType] || 0) + 1;
                      }
                    });
                  }
                  const activePostReactions = FB_REACTIONS.filter(
                    (r) => (reactionCountsMap[r.type] || 0) > 0
                  ).sort(
                    (a, b) => (reactionCountsMap[b.type] || 0) - (reactionCountsMap[a.type] || 0)
                  );
                  const displayReactionBadges =
                    activePostReactions.length > 0
                      ? activePostReactions.slice(0, 4)
                      : [FB_REACTIONS[0]];

                  return (
                    <article
                      key={post.id}
                      className={`bg-white rounded-2xl border shadow-xs transition ${
                        isSelectedPost
                          ? 'border-2 border-[#1877F2] ring-2 ring-blue-200'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Post Header: User Avatar, Author Name, Timestamp + Public Globe Icon, 3-Dots Menu */}
                      <div className="p-4 pb-3 flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {post.authorAvatar || (isPostOwner && currentUser?.avatarUrl) ? (
                            <img
                              src={post.authorAvatar || currentUser?.avatarUrl}
                              alt={post.authorName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#1877F2] to-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                              {post.authorName ? post.authorName.charAt(0) : 'न'}
                            </div>
                          )}

                          <div className="min-w-0">
                            {(() => {
                              const isSuperAdminAuthor =
                                post.authorUsername === 'humbarnagarwale' ||
                                post.authorUsername === 'admin_badnagar' ||
                                post.authorUsername === 'hemantparmar1804' ||
                                post.authorMobile === '9999900001' ||
                                /^मुख्य प्रशासक|सुपर एडमिन/i.test(post.authorName || '');
                              const displayAuthorName = isSuperAdminAuthor
                                ? 'हम बड़नगर वाले'
                                : post.authorName;
                              const displayAuthorUsername = isSuperAdminAuthor
                                ? 'humbarnagarwale'
                                : post.authorUsername;
                              const cleanLocality =
                                (post.wardLocality || 'बड़नगर')
                                  .replace(/^वार्ड\s*(क्र\.?|क्रमांक)?\s*\d+\s*[-–—:()]*\s*/gi, '')
                                  .trim() || 'बड़नगर';

                              const authorFriendRel = getFriendRelForAuthor(
                                post.authorUserId,
                                post.authorMobile,
                                post.authorUsername,
                                post.authorName
                              );
                              const canOfferFriendAction = Boolean(
                                !isPostOwner &&
                                  !isSuperAdminAuthor &&
                                  (post.authorUserId || normMobile10Helper(post.authorMobile).length === 10) &&
                                  onSendFriendRequest
                              );
                              const isPrivatePost = post.visibility === 'PRIVATE';

                              return (
                                <>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-sm text-slate-900 leading-snug">
                                      {displayAuthorName}
                                    </span>
                                    {(post.isVerifiedCitizen || isSuperAdminAuthor) && (
                                      <span title="सत्यापित" className="inline-flex">
                                        <ShieldCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
                                      </span>
                                    )}
                                    {displayAuthorUsername && (
                                      <span className="text-xs text-slate-500 font-normal">
                                        @{displayAuthorUsername.replace(/^@+/, '')}
                                      </span>
                                    )}

                                    {/* Inline Facebook-Style Friend Request Action */}
                                    {canOfferFriendAction && authorFriendRel.status === 'NONE' && (
                                      <button
                                        type="button"
                                        disabled={quickFriendBusyKey === post.id}
                                        onClick={async () => {
                                          if (!currentUser) {
                                            onOpenAuthModal('SIGNIN');
                                            return;
                                          }
                                          setQuickFriendBusyKey(post.id);
                                          try {
                                            await onSendFriendRequest!({
                                              toUserId:
                                                post.authorUserId ||
                                                `u-${normMobile10Helper(post.authorMobile)}`,
                                              toName: displayAuthorName,
                                              toMobile: normMobile10Helper(post.authorMobile),
                                              toUsername: displayAuthorUsername,
                                              toAvatarUrl: post.authorAvatar,
                                              toWardLocality: post.wardLocality,
                                            });
                                          } finally {
                                            setQuickFriendBusyKey(null);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 hover:bg-[#1877F2] text-[#1877F2] hover:text-white border border-blue-200 text-[10px] font-bold transition cursor-pointer"
                                      >
                                        <UserPlus className="w-3 h-3" />
                                        <span>{quickFriendBusyKey === post.id ? 'भेज रहे...' : 'मित्र जोड़ें'}</span>
                                      </button>
                                    )}
                                    {canOfferFriendAction && authorFriendRel.status === 'PENDING_SENT' && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                        <Clock className="w-3 h-3" />
                                        <span>रिक्वेस्ट भेजी</span>
                                      </span>
                                    )}
                                    {canOfferFriendAction &&
                                      authorFriendRel.status === 'PENDING_RECEIVED' &&
                                      authorFriendRel.requestId &&
                                      onRespondFriendRequest && (
                                        <button
                                          type="button"
                                          disabled={quickFriendBusyKey === post.id}
                                          onClick={async () => {
                                            setQuickFriendBusyKey(post.id);
                                            try {
                                              await onRespondFriendRequest(
                                                authorFriendRel.requestId!,
                                                'ACCEPT'
                                              );
                                            } finally {
                                              setQuickFriendBusyKey(null);
                                            }
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1877F2] hover:bg-blue-700 text-white text-[10px] font-bold transition cursor-pointer"
                                        >
                                          <Check className="w-3 h-3" />
                                          <span>स्वीकार करें</span>
                                        </button>
                                      )}
                                    {canOfferFriendAction && authorFriendRel.status === 'FRIENDS' && (
                                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                        <UserCheck className="w-3 h-3" />
                                        <span>मित्र</span>
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 flex-wrap">
                                    <span>
                                      {formatSocialPostDate(post.createdAt, { includeTime: true })}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{cleanLocality}</span>
                                    <span aria-hidden="true">·</span>
                                    {isPrivatePost ? (
                                      <span
                                        title="प्राइवेट — केवल जुड़े हुए मित्रों व एडमिन को दिखती है"
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold"
                                      >
                                        <Lock className="w-3 h-3 shrink-0" />
                                        <span>प्राइवेट • केवल मित्र व एडमिन</span>
                                      </span>
                                    ) : (
                                      <span
                                        title="सार्वजनिक (Public)"
                                        className="inline-flex items-center gap-1 text-[11px] text-slate-500"
                                      >
                                        <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                        <span>पब्लिक</span>
                                      </span>
                                    )}
                                  </div>
                                  {isAdmin && (
                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                      {onUpdateSocialPost && (
                                        <button
                                          type="button"
                                          disabled={privacyBusyKey === `post-${post.id}`}
                                          onClick={async () => {
                                            setPrivacyBusyKey(`post-${post.id}`);
                                            try {
                                              await onUpdateSocialPost(post.id, {
                                                content: post.content,
                                                mediaType: post.mediaType,
                                                mediaUrl: post.mediaUrl,
                                                mediaUrls: post.mediaUrls,
                                                visibility: isPrivatePost ? 'PUBLIC' : 'PRIVATE',
                                              });
                                            } finally {
                                              setPrivacyBusyKey(null);
                                            }
                                          }}
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black border transition cursor-pointer ${
                                            isPrivatePost
                                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-300'
                                          }`}
                                          title="एडमिन: इस पोस्ट को तुरंत पब्लिक या प्राइवेट करें"
                                        >
                                          {isPrivatePost ? (
                                            <>
                                              <Globe className="w-3 h-3" />
                                              <span>पोस्ट पब्लिक करें</span>
                                            </>
                                          ) : (
                                            <>
                                              <Lock className="w-3 h-3" />
                                              <span>पोस्ट प्राइवेट करें</span>
                                            </>
                                          )}
                                        </button>
                                      )}
                                      {onUpdateUserPostPrivacy &&
                                        !(
                                          isSuperOrMainAdmin &&
                                          currentUser?.id &&
                                          post.authorUserId === currentUser.id
                                        ) &&
                                        (post.authorUserId || post.authorMobile || post.authorUsername) && (
                                          <div className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg px-1.5 py-0.5">
                                            <span className="text-[9px] font-black text-slate-600">
                                              यूज़र:
                                            </span>
                                            {(
                                              [
                                                { mode: 'PUBLIC' as const, label: 'पब्लिक', cls: 'bg-white hover:bg-emerald-600 hover:text-white text-emerald-800 border-emerald-300' },
                                                { mode: 'PRIVATE' as const, label: 'प्राइवेट', cls: 'bg-white hover:bg-indigo-600 hover:text-white text-indigo-800 border-indigo-300' },
                                                { mode: 'ALWAYS_PRIVATE' as const, label: 'हमेशा प्राइवेट', cls: 'bg-white hover:bg-rose-600 hover:text-white text-rose-800 border-rose-300' },
                                              ]
                                            ).map((opt) => (
                                              <button
                                                key={opt.mode}
                                                type="button"
                                                disabled={privacyBusyKey === `user-${post.id}-${opt.mode}`}
                                                onClick={async () => {
                                                  setPrivacyBusyKey(`user-${post.id}-${opt.mode}`);
                                                  try {
                                                    const res = await onUpdateUserPostPrivacy({
                                                      targetUserId: post.authorUserId,
                                                      targetMobile: post.authorMobile,
                                                      targetUsername: post.authorUsername,
                                                      mode: opt.mode,
                                                    });
                                                    if (res && res.message) {
                                                      setAdminPrivacyNotice(res.message);
                                                      setTimeout(() => setAdminPrivacyNotice(null), 4000);
                                                    }
                                                  } finally {
                                                    setPrivacyBusyKey(null);
                                                  }
                                                }}
                                                className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black transition cursor-pointer disabled:opacity-50 ${opt.cls}`}
                                              >
                                                {opt.label}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Top-Right Bookmark + Pinned Badge + 3-Dots Menu */}
                        <div className="relative flex items-center gap-1.5 shrink-0">
                          {post.isPinned &&
                            (!post.pinnedUntil ||
                              new Date(post.pinnedUntil).getTime() > Date.now()) && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black shadow-2xs">
                                <Pin className="w-3 h-3 fill-current text-amber-700" />
                                <span>
                                  फ़ीचर्ड पिन{post.pinnedDurationLabel ? ` (${post.pinnedDurationLabel})` : ''}
                                </span>
                              </span>
                            )}
                          {onToggleSavePost && (
                            <button
                              type="button"
                              onClick={() => onToggleSavePost(post.id)}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                                savedPostIds.includes(post.id)
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                              }`}
                              title={savedPostIds.includes(post.id) ? 'सहेजी गई पोस्ट से हटाएं' : 'पोस्ट सेव करें (Save Post)'}
                            >
                              <Bookmark
                                className={`w-4 h-4 ${savedPostIds.includes(post.id) ? 'fill-current' : ''}`}
                              />
                            </button>
                          )}
                          {copiedPostId === post.id && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                              <Check className="w-3 h-3" />
                              <span>शेयर तैयार!</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setOpenMenuPostId(isMenuOpen ? null : post.id)}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            title="पोस्ट विकल्प (Pin to Featured, Edit, Delete, Save, Report)"
                          >
                            <MoreHorizontal className="w-5 h-5" />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 top-10 z-30 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 space-y-1.5 text-xs">
                              {/* 1. Pin to Featured with Selectable Duration */}
                              {onTogglePinPost && (
                                <div className="p-2 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-black text-amber-950 flex items-center gap-1.5 text-[11px]">
                                      <Pin className="w-3.5 h-3.5 text-amber-600 shrink-0 fill-current" />
                                      <span>फ़ीचर्ड में पिन करें (Pin to Featured)</span>
                                    </span>
                                    {post.isPinned && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          setOpenMenuPostId(null);
                                          await onTogglePinPost(post.id, { unpin: true });
                                        }}
                                        className="px-2 py-0.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-[10px] font-bold cursor-pointer"
                                      >
                                        अनपिन करें
                                      </button>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-amber-800">
                                    चयनित अवधि के लिए पोस्ट को कम्युनिटी फीड में सबसे ऊपर पिन करें:
                                  </p>
                                  <div className="grid grid-cols-3 gap-1">
                                    {[
                                      { hours: 24, label: '24 घंटे' },
                                      { hours: 72, label: '3 दिन' },
                                      { hours: 168, label: '7 दिन' },
                                      { hours: 720, label: '30 दिन' },
                                      { hours: 0, label: 'स्थायी' },
                                    ].map((dur) => (
                                      <button
                                        key={dur.label}
                                        type="button"
                                        onClick={async () => {
                                          setOpenMenuPostId(null);
                                          await onTogglePinPost(post.id, {
                                            durationHours: dur.hours,
                                            durationLabel: dur.label,
                                            unpin: false,
                                          });
                                        }}
                                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                          post.isPinned && post.pinnedDurationLabel === dur.label
                                            ? 'bg-amber-600 text-white border-amber-600'
                                            : 'bg-white hover:bg-amber-100 text-amber-900 border-amber-300'
                                        }`}
                                      >
                                        📌 {dur.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* 2. Save / Bookmark Post */}
                              {onToggleSavePost && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuPostId(null);
                                    onToggleSavePost(post.id);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-amber-50 text-slate-800 font-bold text-left transition cursor-pointer"
                                >
                                  <Bookmark
                                    className={`w-4 h-4 text-amber-600 shrink-0 ${
                                      savedPostIds.includes(post.id) ? 'fill-current' : ''
                                    }`}
                                  />
                                  <span>
                                    {savedPostIds.includes(post.id)
                                      ? 'सेव से हटाएं (Unsave Post)'
                                      : 'पोस्ट सेव करें (Save Post)'}
                                  </span>
                                </button>
                              )}

                              {/* 3. Edit Post (Strictly Author OR Admin Only) */}
                              {canManagePost && onUpdateSocialPost && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const existingImgs =
                                      post.mediaType !== 'VIDEO'
                                        ? post.mediaUrls && post.mediaUrls.length > 0
                                          ? post.mediaUrls.filter(Boolean)
                                          : post.mediaUrl
                                            ? [post.mediaUrl]
                                            : []
                                        : [];
                                    setEditingPostId(post.id);
                                    setEditingPostContent(post.content || '');
                                    setEditingPostVisibility(
                                      post.visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC'
                                    );
                                    setEditingPostMediaType(
                                      post.mediaType || (post.mediaUrl ? 'IMAGE' : 'TEXT')
                                    );
                                    setEditingPostMediaUrl(
                                      post.mediaUrl || existingImgs[0] || ''
                                    );
                                    setEditingPostMediaUrls(existingImgs);
                                    setOpenMenuPostId(null);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-blue-50 text-blue-900 font-bold text-left transition cursor-pointer border-t border-slate-100"
                                >
                                  <Edit3 className="w-4 h-4 text-[#1877F2] shrink-0" />
                                  <span>पोस्ट एडिट करें (फोटो/वीडियो जोड़ें)</span>
                                </button>
                              )}

                              {/* 4. Delete Post (Strictly Author OR Admin Only — Two-Step Confirmation Guard) */}
                              {canManagePost && onDeleteSocialPost && (
                                confirmDeletePostId === post.id ? (
                                  <div className="p-2 rounded-xl bg-red-50 border border-red-200 space-y-1.5">
                                    <p className="text-[11px] font-black text-red-900">
                                      क्या आप वाकई यह पोस्ट डिलीट करना चाहते हैं? (डिलीट पोस्ट रिस्टोर में सुरक्षित रहेगी)
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmDeletePostId(null);
                                          setOpenMenuPostId(null);
                                          onDeleteSocialPost(post.id);
                                        }}
                                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black transition cursor-pointer"
                                      >
                                        हाँ, डिलीट करें
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeletePostId(null)}
                                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold transition cursor-pointer"
                                      >
                                        रद्द करें
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePostId(post.id)}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-red-50 text-red-600 font-bold text-left transition cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4 text-red-600 shrink-0" />
                                    <span>पोस्ट डिलीट करें (केवल लेखक / एडमिन)</span>
                                  </button>
                                )
                              )}

                              {/* 5. Share Post */}
                              <button
                                type="button"
                                onClick={async () => {
                                  setOpenMenuPostId(null);
                                  await handleSharePostItem(post);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 font-bold text-left transition cursor-pointer border-t border-slate-100"
                              >
                                <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>पोस्ट शेयर करें (Share Post)</span>
                              </button>

                              {/* 6. Report Post for Administrative Review */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuPostId(null);
                                  setReportingPostId(post.id);
                                  setReportReason('भ्रामक या गलत नागरिक जानकारी');
                                  setReportDetails('');
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 font-bold text-left transition cursor-pointer border-t border-slate-100"
                              >
                                <Flag className="w-4 h-4 text-rose-600 shrink-0" />
                                <span>पोस्ट की रिपोर्ट करें (Report Post)</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Inline Report Post Modal / Box when user clicks 'Report Post' in 3-dot menu */}
                      {reportingPostId === post.id && (
                        <div className="mx-4 mb-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-rose-900 flex items-center gap-1.5">
                              <Flag className="w-3.5 h-3.5 text-rose-600" />
                              <span>प्रशासनिक समीक्षा हेतु पोस्ट की रिपोर्ट करें (Report Post)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setReportingPostId(null)}
                              className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                          <select
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            className="w-full text-xs p-2 rounded-xl border border-rose-300 bg-white text-slate-900 font-semibold"
                          >
                            <option value="भ्रामक या गलत नागरिक जानकारी">भ्रामक या गलत नागरिक जानकारी</option>
                            <option value="आपत्तिजनक या अनुचित भाषा/फोटो">आपत्तिजनक या अनुचित भाषा/फोटो</option>
                            <option value="स्पैम या फर्जी प्रचार">स्पैम या फर्जी प्रचार</option>
                            <option value="सामाजिक सौहार्द के विरुद्ध">सामाजिक सौहार्द के विरुद्ध</option>
                          </select>
                          <input
                            type="text"
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                            placeholder="अतिरिक्त विवरण (वैकल्पिक)..."
                            className="w-full text-xs p-2 rounded-xl border border-rose-200 bg-white text-slate-900"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setReportingPostId(null)}
                              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              रद्द करें
                            </button>
                            <button
                              type="button"
                              disabled={submittingReport}
                              onClick={async () => {
                                setSubmittingReport(true);
                                try {
                                  if (onReportPost) {
                                    await onReportPost(post.id, reportReason, reportDetails);
                                  }
                                  setReportingPostId(null);
                                  setPostSuccessNotice(
                                    '✅ आपकी रिपोर्ट प्रशासनिक समीक्षा हेतु एडमिन को भेज दी गई है।'
                                  );
                                } finally {
                                  setSubmittingReport(false);
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {submittingReport ? 'भेजा जा रहा...' : 'रिपोर्ट दर्ज करें'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Post Multi-Line Text Content with Clickable Hashtags/Links (or Inline Edit) */}
                      {editingPostId === post.id ? (
                        <div className="px-4 pb-3">
                          <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-blue-200">
                            <textarea
                              rows={3}
                              value={editingPostContent}
                              onChange={(e) => setEditingPostContent(e.target.value)}
                              placeholder="पोस्ट का विवरण लिखें..."
                              className="w-full text-sm p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#1877F2]"
                            />

                            {/* Media Controls inside Edit Post */}
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer transition">
                                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>
                                    {isUploadingEditMedia
                                      ? 'अपलोड हो रहा...'
                                      : `फोटो जोड़ें/बदलें (${editingPostMediaUrls.length}/5)`}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*,*/*"
                                    multiple
                                    onChange={(e) => handleEditPostFileUpload(e, 'IMAGE')}
                                    className="hidden"
                                  />
                                </label>

                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold cursor-pointer transition">
                                  <VideoIcon className="w-3.5 h-3.5 text-[#1877F2]" />
                                  <span>वीडियो जोड़ें/बदलें (1 मिनट)</span>
                                  <input
                                    type="file"
                                    accept="video/*,*/*"
                                    onChange={(e) => handleEditPostFileUpload(e, 'VIDEO')}
                                    className="hidden"
                                  />
                                </label>
                              </div>

                              {editingPostMediaType === 'VIDEO' && editingPostMediaUrl && (
                                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 max-h-60 flex items-center justify-center">
                                  <UniversalPostVideo
                                    src={editingPostMediaUrl}
                                    className="w-full max-h-60 object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPostMediaUrl('');
                                      setEditingPostMediaUrls([]);
                                      setEditingPostMediaType('TEXT');
                                    }}
                                    className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}

                              {editingPostMediaType === 'IMAGE' &&
                                editingPostMediaUrls.length > 0 && (
                                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {editingPostMediaUrls.map((imgUrl, idx) => (
                                      <div
                                        key={`edit-img-${idx}`}
                                        className="relative h-20 rounded-lg overflow-hidden border border-slate-200 bg-white"
                                      >
                                        <UniversalPostImage
                                          src={imgUrl}
                                          alt={`फोटो ${idx + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextImgs = editingPostMediaUrls.filter(
                                              (_, i) => i !== idx
                                            );
                                            setEditingPostMediaUrls(nextImgs);
                                            setEditingPostMediaUrl(nextImgs[0] || '');
                                            if (nextImgs.length === 0) {
                                              setEditingPostMediaType('TEXT');
                                            }
                                          }}
                                          className="absolute top-1 right-1 p-1 rounded-full bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                                <button
                                  type="button"
                                  disabled={isCurrentUserLockedPrivate}
                                  onClick={() => {
                                    if (!isCurrentUserLockedPrivate) setEditingPostVisibility('PUBLIC');
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                    isCurrentUserLockedPrivate
                                      ? 'opacity-45 cursor-not-allowed text-slate-500'
                                      : editingPostVisibility === 'PUBLIC'
                                      ? 'bg-[#1877F2] text-white cursor-pointer'
                                      : 'text-slate-700 hover:bg-white cursor-pointer'
                                  }`}
                                >
                                  <Globe className="w-3 h-3" />
                                  <span>पब्लिक</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPostVisibility('PRIVATE')}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                    editingPostVisibility === 'PRIVATE' || isCurrentUserLockedPrivate
                                      ? 'bg-indigo-700 text-white'
                                      : 'text-slate-700 hover:bg-white'
                                  }`}
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>प्राइवेट (केवल मित्र)</span>
                                </button>
                              </div>

                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingPostId(null)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                                >
                                  रद्द करें
                                </button>
                                <button
                                  type="button"
                                  disabled={savingPostEdit || isUploadingEditMedia}
                                  onClick={async () => {
                                    if (!onUpdateSocialPost) return;
                                    setSavingPostEdit(true);
                                    try {
                                      const finalUrls =
                                        editingPostMediaType === 'IMAGE'
                                          ? editingPostMediaUrls.filter(Boolean).slice(0, 5)
                                          : undefined;
                                      const finalPrimary =
                                        editingPostMediaType === 'IMAGE'
                                          ? finalUrls?.[0] || ''
                                          : editingPostMediaType === 'VIDEO'
                                            ? editingPostMediaUrl
                                            : '';
                                      await onUpdateSocialPost(post.id, {
                                        content: editingPostContent.trim(),
                                        mediaType: finalPrimary ? editingPostMediaType : 'TEXT',
                                        mediaUrl: finalPrimary || undefined,
                                        mediaUrls: finalUrls,
                                        visibility: isCurrentUserLockedPrivate
                                          ? 'PRIVATE'
                                          : editingPostVisibility,
                                      });
                                      setEditingPostId(null);
                                    } finally {
                                      setSavingPostEdit(false);
                                    }
                                  }}
                                  className="px-3.5 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer"
                                >
                                  {savingPostEdit ? 'सहेज रहे...' : 'बदलाव सहेजें'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        post.content && (() => {
                          const npMeta = parseNewspaperPostMeta(post.content);
                          return (
                            <div className="px-4 pb-3 text-sm text-slate-900 leading-relaxed whitespace-pre-wrap break-words space-y-2">
                              {post.sourceLabel && post.sourceTab && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => onSelectService(post.sourceTab!)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1e3a8a] border border-blue-200 text-[11px] font-black transition cursor-pointer"
                                  >
                                    <Layers className="w-3.5 h-3.5 shrink-0" />
                                    <span>सेक्शन: {post.sourceLabel} खोलें</span>
                                    <ArrowRight className="w-3 h-3 shrink-0" />
                                  </button>
                                </div>
                              )}
                              {npMeta.isNewspaperPost && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onOpenNewspaperFolder) {
                                        onOpenNewspaperFolder(npMeta.newspaperId, npMeta.dateKey);
                                      } else {
                                        onSelectService('newspapers');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-300 text-[#1877F2] font-black text-xs sm:text-sm underline underline-offset-4 cursor-pointer shadow-2xs transition"
                                  >
                                    <span>👉 अखबार पढ़ने के लिए क्लिक करे</span>
                                  </button>
                                </div>
                              )}
                              <div>
                                {renderFormattedPostContent(
                                  npMeta.isNewspaperPost ? npMeta.cleanedBody : post.content
                                )}
                              </div>
                            </div>
                          );
                        })()
                      )}

                      {/* Attached Full-Width Media (Single Image, Multi-Image Album, or 1-Min Video) — Hidden for Newspaper Posts (Text-Only) */}
                      {(() => {
                        const npCheck = parseNewspaperPostMeta(post.content);
                        if (npCheck.isNewspaperPost) {
                          return null;
                        }
                        const rawImages =
                          post.mediaType !== 'VIDEO'
                            ? post.mediaUrls && post.mediaUrls.length > 0
                              ? post.mediaUrls
                              : post.mediaUrl
                                ? [post.mediaUrl]
                                : []
                            : [];
                        const postImages = rawImages.filter(
                          (u) => typeof u === 'string' && u.trim().length > 0
                        );

                        if (post.mediaType === 'VIDEO' && post.mediaUrl) {
                          return (
                            <div className="w-full bg-slate-950 border-y border-slate-100 flex items-center justify-center max-h-[500px] overflow-hidden">
                              <UniversalPostVideo
                                src={post.mediaUrl}
                                className="w-full max-h-[500px] object-contain"
                              />
                            </div>
                          );
                        }

                        if (postImages.length === 1) {
                          return (
                            <div className="w-full bg-slate-100 border-y border-slate-100 flex items-center justify-center max-h-[520px] overflow-hidden">
                              <UniversalPostImage
                                src={postImages[0]}
                                alt={post.authorName}
                                onClick={() => setLightboxImageUrl(postImages[0])}
                                className="w-full max-h-[520px] object-contain cursor-pointer hover:opacity-95 transition"
                              />
                            </div>
                          );
                        }

                        if (postImages.length > 1) {
                          return (
                            <div className="border-y border-slate-100 bg-slate-100">
                              <div
                                className={`grid gap-1 ${
                                  postImages.length === 2
                                    ? 'grid-cols-2'
                                    : postImages.length === 3
                                      ? 'grid-cols-3'
                                      : 'grid-cols-2 sm:grid-cols-3'
                                }`}
                              >
                                {postImages.slice(0, 5).map((imgSrc, imgIdx) => (
                                  <button
                                    key={`${post.id}-img-${imgIdx}`}
                                    type="button"
                                    onClick={() => setLightboxImageUrl(imgSrc)}
                                    className="relative group overflow-hidden bg-slate-200 h-52 sm:h-64 flex items-center justify-center cursor-pointer"
                                  >
                                    <UniversalPostImage
                                      src={imgSrc}
                                      alt={`${post.authorName} फोटो ${imgIdx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                                      {imgIdx + 1}/{postImages.length}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        }

                        return null;
                      })()}

                      {/* Facebook-Style Stats Row: Reaction Badges + Count & Comment/Share Count */}
                      <div className="px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center -space-x-1">
                            {displayReactionBadges.map((rMeta) => (
                              <span
                                key={`${post.id}-badge-${rMeta.type}`}
                                title={`${rMeta.shortLabel} (${reactionCountsMap[rMeta.type] || likeCount})`}
                                className={`w-5 h-5 rounded-full ${rMeta.badgeBgClass} text-white ring-2 ring-white inline-flex items-center justify-center text-[11px] shadow-2xs`}
                              >
                                {rMeta.emoji}
                              </span>
                            ))}
                          </div>
                          <span className="font-semibold text-slate-700 tabular-nums">
                            {likeCount}{' '}
                            {activePostReactions.length > 1
                              ? 'प्रतिक्रियाएं (Reactions)'
                              : likeCount === 1
                                ? 'पसंद (Like)'
                                : 'पसंद (Likes)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 tabular-nums">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCommentPostId(
                                activeCommentPostId === post.id ? null : post.id
                              );
                              setTimeout(() => {
                                commentInputRefs.current[post.id]?.focus();
                              }, 50);
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            {commentCount} टिप्पणियाँ (Comments)
                          </button>
                          <span>·</span>
                          <span>{shareCount} शेयर (Shares)</span>
                        </div>
                      </div>

                      {/* Facebook-Style 3-Button Action Bar: Like (with Hover/Long-Press Reaction Bar), Comment, Share */}
                      <div className="px-2 py-1 border-y border-slate-100 grid grid-cols-3 gap-1 relative">
                        {/* Like Button + Floating Facebook Reaction Bar Container */}
                        <div
                          className="relative fb-reaction-bar-container flex"
                          onMouseEnter={() => handleReactionTriggerMouseEnter(post.id)}
                          onMouseLeave={handleReactionTriggerMouseLeave}
                        >
                          {/* Floating Facebook-Style Reaction Bar (Love, Haha, Wow, Sad, Angry + Like) */}
                          {isReactionBarOpen && (
                            <div
                              role="toolbar"
                              aria-label="प्रतिक्रिया चुनें (Choose a reaction)"
                              onMouseEnter={() => handleReactionTriggerMouseEnter(post.id)}
                              onMouseLeave={handleReactionTriggerMouseLeave}
                              className="absolute bottom-full left-0 mb-2 z-40 bg-white rounded-full shadow-xl border border-slate-200/90 px-2.5 py-1.5 flex items-center gap-1.5 sm:gap-2 select-none animate-in fade-in zoom-in-95 duration-150"
                            >
                              {FB_REACTIONS.map((reactionItem) => {
                                const isCurrentReaction = userReactionType === reactionItem.type;
                                const isHovered = hoveredReactionType === reactionItem.type;
                                return (
                                  <button
                                    key={reactionItem.type}
                                    type="button"
                                    onMouseEnter={() => setHoveredReactionType(reactionItem.type)}
                                    onMouseLeave={() => setHoveredReactionType(null)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelectReaction(post.id, reactionItem.type);
                                    }}
                                    aria-label={reactionItem.shortLabel}
                                    className="relative group/react flex flex-col items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-transform duration-150 hover:scale-130 hover:-translate-y-1.5 active:scale-110 cursor-pointer focus:outline-none"
                                  >
                                    {/* Floating Label Pill on Hover */}
                                    <span
                                      className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-900/90 text-white text-[10px] font-bold whitespace-nowrap shadow-xs transition-opacity duration-150 ${
                                        isHovered ? 'opacity-100' : 'opacity-0 group-hover/react:opacity-100'
                                      }`}
                                    >
                                      {reactionItem.shortLabel}
                                    </span>

                                    <span className="text-2xl sm:text-[26px] leading-none drop-shadow-2xs">
                                      {reactionItem.emoji}
                                    </span>

                                    {isCurrentReaction && (
                                      <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-[#1877F2]" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Main Like / Active Reaction Button */}
                          <button
                            type="button"
                            onTouchStart={() => handleLikeTouchStart(post.id)}
                            onTouchEnd={handleLikeTouchEnd}
                            onTouchCancel={handleLikeTouchEnd}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setOpenReactionBarPostId(post.id);
                            }}
                            onClick={() => {
                              if (reactionLongPressTriggeredRef.current) {
                                reactionLongPressTriggeredRef.current = false;
                                return;
                              }
                              setOpenReactionBarPostId(null);
                              onLikeSocialPost(post.id);
                            }}
                            className={`w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs sm:text-sm font-bold transition select-none cursor-pointer ${
                              activeReactionMeta
                                ? `${activeReactionMeta.activeTextClass} ${activeReactionMeta.activeBgClass}`
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {activeReactionMeta && activeReactionMeta.type !== 'LIKE' ? (
                              <span className="text-base sm:text-lg leading-none">
                                {activeReactionMeta.emoji}
                              </span>
                            ) : (
                              <ThumbsUp
                                className={`w-4 h-4 ${
                                  hasLiked ? 'fill-[#1877F2] text-[#1877F2]' : ''
                                }`}
                              />
                            )}
                            <span>
                              {activeReactionMeta
                                ? activeReactionMeta.label
                                : 'पसंद (Like)'}
                            </span>
                          </button>
                        </div>

                        {/* Comment Button (Focuses Comment Input) */}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCommentPostId(post.id);
                            setTimeout(() => {
                              commentInputRefs.current[post.id]?.focus();
                            }, 50);
                          }}
                          className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>टिप्पणी (Comment)</span>
                        </button>

                        {/* Share Button */}
                        <button
                          type="button"
                          onClick={() => handleSharePostItem(post)}
                          className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>
                            {copiedPostId === post.id ? 'शेयर तैयार!' : 'शेयर करें (Share)'}
                          </span>
                        </button>
                      </div>

                      {/* Interactive Comment Section (Lists Existing Comments + Instant Add Comment Input) */}
                      <div className="p-4 pt-3 bg-slate-50/60 rounded-b-2xl space-y-3">
                        {/* Existing Comments List */}
                        {isCommentsOpen && post.comments && post.comments.length > 0 && (
                          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                            {post.comments.map((cm) => (
                              <div key={cm.id} className="flex items-start gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                                  {cm.authorName ? cm.authorName.charAt(0) : 'न'}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="inline-block max-w-full bg-[#F0F2F5] rounded-2xl px-3.5 py-2 border border-slate-200/70">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-slate-900 text-xs">
                                        {cm.authorName}
                                      </span>
                                      {cm.authorUsername && (
                                        <span className="text-[10px] text-[#1877F2] font-medium">
                                          @{cm.authorUsername}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-800 mt-0.5 break-words leading-relaxed">
                                      {cm.content}
                                    </p>
                                  </div>
                                  {cm.createdAt && (
                                    <div className="text-[10px] text-slate-400 pl-2 mt-0.5">
                                      {formatSocialPostDate(cm.createdAt, { includeTime: true })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Instant Comment Input Row */}
                        <div className="flex items-center gap-2.5">
                          {currentUser?.avatarUrl ? (
                            <img
                              src={currentUser.avatarUrl}
                              alt={currentUser.fullName}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center font-bold text-xs shrink-0">
                              {currentUser?.fullName?.charAt(0) || 'न'}
                            </div>
                          )}

                          <div className="flex-1 flex items-center gap-1.5 bg-[#F0F2F5] rounded-full px-3.5 py-1.5 border border-slate-200 focus-within:bg-white focus-within:border-[#1877F2] transition">
                            <input
                              ref={(el) => {
                                commentInputRefs.current[post.id] = el;
                              }}
                              type="text"
                              value={postCommentText}
                              onChange={(e) =>
                                setCommentInputsByPost((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && postCommentText.trim()) {
                                  e.preventDefault();
                                  handleAddComment(post.id);
                                }
                              }}
                              placeholder="टिप्पणी लिखें (Write a comment)..."
                              className="flex-1 text-xs bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-500"
                            />
                            <button
                              type="button"
                              disabled={submittingComment || !postCommentText.trim()}
                              onClick={() => handleAddComment(post.id)}
                              className="p-1.5 rounded-full text-[#1877F2] hover:bg-blue-50 disabled:text-slate-300 transition cursor-pointer"
                              title="टिप्पणी भेजें"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* "See More" Pagination after every 10 Posts so all older posts can be viewed without making the page too long */}
                {sortedPosts.length > POST_PAGE_SIZE && (
                  <div className="pt-2 space-y-2">
                    <p className="text-center text-[11px] font-bold text-slate-500">
                      दिखाई जा रही पोस्ट: {Math.min(visiblePostLimit, sortedPosts.length)} / {sortedPosts.length}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {remainingCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setVisiblePostLimit((prev) => prev + POST_PAGE_SIZE)}
                          className="w-full sm:w-auto min-w-[250px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
                        >
                          <ChevronDown className="w-4 h-4" />
                          <span>
                            See More — और {Math.min(POST_PAGE_SIZE, remainingCount)} पोस्ट देखें (बाकी: {remainingCount})
                          </span>
                        </button>
                      )}
                      {visiblePostLimit > POST_PAGE_SIZE && (
                        <button
                          type="button"
                          onClick={() => setVisiblePostLimit(POST_PAGE_SIZE)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
                        >
                          <ChevronUp className="w-4 h-4 text-slate-700" />
                          <span>कम पोस्ट दिखाएं</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
              </div>
            </div>
          );
        }

        if (sectionId === 'posts_banner') {
          if (mode !== 'HOME') return null;
          const idxInHome = activeHomeSectionOrder.indexOf('posts_banner');
          return (
            <div key="posts_banner" className="space-y-1.5">
              {renderSectionMoveControls('posts_banner', postSectionTitle)}
              {adminPrivacyNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold">
                  {adminPrivacyNotice}
                </div>
              )}
              <div className="rounded-2xl bg-gradient-to-r from-[#1e3a8a] via-indigo-700 to-blue-700 text-white shadow-sm overflow-hidden border border-blue-400/40">
                <div className="flex items-center justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => onSelectService('posts')}
                    className="flex-1 flex items-center justify-between gap-3 text-left group cursor-pointer min-w-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Layers className="w-6 h-6 text-amber-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base sm:text-lg font-black tracking-tight">
                            ✨ {postSectionTitle} (मुख्य नागरिक सेवाएँ)
                          </span>
                        </div>
                        <p className="text-xs text-blue-100 mt-0.5 truncate">
                          {postSectionSubtitle}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
                  </button>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0 border-l border-white/25 pl-3">
                      <button
                        type="button"
                        disabled={idxInHome <= 0}
                        onClick={() => moveHomeSection('posts_banner', 'UP')}
                        className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white disabled:opacity-35 cursor-pointer"
                        title="बड़नगर उपयोगी बैनर को ऊपर करें"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idxInHome === -1 || idxInHome >= activeHomeSectionOrder.length - 1}
                        onClick={() => moveHomeSection('posts_banner', 'DOWN')}
                        className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white disabled:opacity-35 cursor-pointer"
                        title="बड़नगर उपयोगी बैनर को नीचे करें"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingPostBanner((prev) => !prev)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                        title="बड़नगर उपयोगी का नाम एडिट करें"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट</span>
                      </button>
                    </div>
                  )}
                </div>

                {isAdmin && isEditingPostBanner && (
                  <form
                    onSubmit={handleSavePostBannerMeta}
                    className="p-3.5 bg-slate-950/90 border-t border-white/20 space-y-2.5 text-xs"
                  >
                    <div className="font-black text-amber-300">
                      बड़नगर उपयोगी सेक्शन का नाम व विवरण संपादित करें (एडमिन):
                    </div>
                    <input
                      type="text"
                      value={draftPostSectionTitle}
                      onChange={(e) => setDraftPostSectionTitle(e.target.value)}
                      className="w-full p-2 rounded-lg bg-white text-slate-900 font-bold"
                      placeholder="बड़नगर उपयोगी"
                    />
                    <input
                      type="text"
                      value={draftPostSectionSubtitle}
                      onChange={(e) => setDraftPostSectionSubtitle(e.target.value)}
                      className="w-full p-2 rounded-lg bg-white text-slate-900"
                      placeholder="मुख्य नागरिक सेवाएँ एवं बड़नगर के सभी प्रमुख विभाग एक स्थान पर"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingPostBanner(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold cursor-pointer"
                      >
                        रद्द करें
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer"
                      >
                        सहेजें
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          );
        }

        if (sectionId === 'services_grid') {
          return (
            <div key="services_grid" className="space-y-4">
              {mode === 'HOME' && middleAdSlot}
              {renderSectionMoveControls('services_grid', 'मुख्य नागरिक सेवाएँ')}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {HOME_SECTION_LABELS.services_grid}
                    </h2>
                    <p className="text-xs text-slate-500">
                      बड़नगर नगर क्षेत्र की सभी डिजिटल सेवाएँ एवं समाधान
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {services.filter((s) => !isSectionHiddenCheck(s.id)).length} सक्रिय विभाग
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {services.map((svc, idx) => {
                    const Icon = svc.icon;
                    const isCardDisabled = isSectionHiddenCheck(svc.id);
                    const isEditingThis = editingServiceId === svc.id;
                    return (
                      <div
                        key={svc.id}
                        className={`flex flex-col rounded-xl bg-white border shadow-2xs hover:border-blue-400 hover:shadow-xs transition overflow-hidden relative ${
                          isCardDisabled
                            ? 'border-rose-300 bg-rose-50/40 opacity-85'
                            : 'border-slate-200'
                        }`}
                      >
                        {isAdmin && isCardDisabled && (
                          <span className="absolute top-1.5 right-1.5 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full z-10 shadow-2xs">
                            हाईड (Hidden)
                          </span>
                        )}

                        {isEditingThis ? (
                          <div className="flex-1 flex flex-col justify-center p-2.5 bg-blue-50/60 space-y-2">
                            <span className="text-[10px] font-black text-blue-950">
                              सेक्शन का नाम बदलें:
                            </span>
                            <input
                              type="text"
                              value={editingServiceTitle}
                              onChange={(e) => setEditingServiceTitle(e.target.value)}
                              className="w-full px-2 py-1.5 rounded-lg border border-blue-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                              placeholder="सेक्शन नाम..."
                            />
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSaveServiceTitle(svc.id)}
                                className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                              >
                                <Save className="w-3 h-3" />
                                <span>सेव</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingServiceId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer"
                              >
                                रद्द
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectService(mode === 'POSTS' && svc.id === 'posts' ? 'home' : svc.id)
                            }
                            className="flex-1 flex flex-col items-center justify-center p-3 text-center group min-h-[96px] cursor-pointer"
                          >
                            <div
                              className={`p-2.5 rounded-xl border mb-2 group-hover:scale-105 transition-transform ${svc.color}`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-[11px] font-semibold text-slate-800 leading-tight">
                              {mode === 'POSTS' && svc.id === 'posts'
                                ? 'सोशल पोस्ट (होम फीड)'
                                : svc.title}
                            </span>
                          </button>
                        )}

                        {isAdmin && (
                          <div className="bg-amber-50 border-t border-amber-200 px-1.5 py-1 space-y-1 text-[10px]">
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingServiceId(svc.id);
                                  setEditingServiceTitle(svc.title);
                                }}
                                className="flex-1 inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 cursor-pointer"
                                title="सेक्शन का नाम एडिट करें"
                              >
                                <Edit3 className="w-2.5 h-2.5" />
                                <span>एडिट</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleSectionHidden(svc.id)}
                                className={`flex-1 inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded font-bold border cursor-pointer ${
                                  isCardDisabled
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                                title={
                                  isCardDisabled
                                    ? 'इस सेक्शन को अनहाईड (दिखाएं) करें'
                                    : 'इस सेक्शन को हाईड (छुपाएं) करें'
                                }
                              >
                                {isCardDisabled ? (
                                  <>
                                    <Eye className="w-2.5 h-2.5" />
                                    <span>दिखाएं</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-2.5 h-2.5" />
                                    <span>हाईड</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveServiceCard(svc.id, 'LEFT')}
                                className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-200 text-amber-950 font-bold border border-amber-300 disabled:opacity-30 cursor-pointer"
                                title="इस सेक्शन को ऊपर / आगे करें"
                              >
                                ⬆️ ऊपर
                              </button>
                              <span className="font-mono font-bold text-amber-800">#{idx + 1}</span>
                              <button
                                type="button"
                                disabled={idx === services.length - 1}
                                onClick={() => moveServiceCard(svc.id, 'RIGHT')}
                                className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-200 text-amber-950 font-bold border border-amber-300 disabled:opacity-30 cursor-pointer"
                                title="इस सेक्शन को नीचे / पीछे करें"
                              >
                                नीचे ⬇️
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        }

        return null;
      })}

      {/* Modal: Upload 24-Hour Image-Only Story */}
      {showStoryUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2.5">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-pink-600" />
                  <span>फोटो स्टोरी लगाएं</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  इसमें केवल फोटो (Image) ही डाली जा सकती है
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStoryUploadModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStorySubmit} className="space-y-3.5">
              <input
                ref={storyFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleStoryImageChange}
                className="hidden"
              />

              {!storyImageUrl ? (
                <div className="flex flex-col items-center justify-center py-2">
                  <button
                    type="button"
                    onClick={() => storyFileInputRef.current?.click()}
                    disabled={uploadingStoryImage}
                    className="relative w-40 h-40 rounded-full p-1 bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 shadow-md hover:scale-105 transition-transform cursor-pointer"
                  >
                    <div className="w-full h-full rounded-full border-2 border-dashed border-pink-300 bg-pink-50/70 hover:bg-pink-50 flex flex-col items-center justify-center gap-1.5 text-center p-4">
                      <ImageIcon className="w-8 h-8 text-pink-600" />
                      <span className="text-xs font-bold text-slate-800 leading-tight">
                        {uploadingStoryImage ? 'फोटो तैयार हो रही है...' : 'फोटो (Image) चुनें'}
                      </span>
                      <span className="text-[9px] text-slate-500">
                        JPG, PNG, WEBP
                      </span>
                    </div>
                    <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-pink-600 text-white border-2 border-white flex items-center justify-center shadow-sm">
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </span>
                  </button>
                  <span className="text-[10px] text-slate-500 mt-2">
                    स्टोरी राउंड (गोल) आकार में दिखेगी व खोलने पर पूरी फोटो दिखेगी
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative rounded-2xl overflow-hidden border border-pink-300 bg-slate-950 h-64 flex items-center justify-center p-2">
                    <img
                      src={storyImageUrl}
                      alt="Story Preview"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/75 text-white px-2 py-1 rounded-full border border-white/20">
                      <img
                        src={storyImageUrl}
                        alt="Round Thumbnail"
                        className="w-6 h-6 rounded-full object-cover border border-pink-400"
                      />
                      <span className="text-[10px] font-bold">गोल थंबनेल + पूरी फोटो व्यू</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStoryImageUrl('')}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-bold shadow-xs cursor-pointer"
                    >
                      फोटो बदलें
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  स्टोरी कैप्शन / संदेश (वैकल्पिक)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={storyCaption}
                  onChange={(e) => setStoryCaption(e.target.value)}
                  placeholder="फोटो के साथ संक्षिप्त संदेश लिखें..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-pink-600"
                />
              </div>

              {storyError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                  {storyError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowStoryUploadModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submittingStory || uploadingStoryImage || !storyImageUrl}
                  className="flex-1 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {submittingStory ? 'लगाया जा रहा है...' : 'स्टोरी लाइव करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Full-Screen 24-Hour Story Viewer (Shows Complete Uncropped Image) */}
      {activeStoryIndex !== null && activeStories[activeStoryIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
          onClick={() => setActiveStoryIndex(null)}
        >
          {(() => {
            const currentStory = activeStories[activeStoryIndex];
            const normStoryMob = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
            const cleanStoryMob = normStoryMob(currentUser?.mobile);
            const isStoryOwner = Boolean(
              currentUser &&
                ((currentStory.authorUserId &&
                  currentUser.id &&
                  currentStory.authorUserId === currentUser.id) ||
                  (currentStory.authorUsername &&
                    currentUser.username &&
                    currentStory.authorUsername.toLowerCase() ===
                      currentUser.username.toLowerCase()) ||
                  (cleanStoryMob.length === 10 &&
                    normStoryMob(currentStory.authorMobile) === cleanStoryMob))
            );
            const canDeleteStory = Boolean((isAdmin || isStoryOwner) && onDeleteStory);
            const storyTimeInfo = formatStoryTimeAgo(currentStory.createdAt, currentStory.expiresAt);

            return (
              <div
                className="relative w-full max-w-lg h-[92vh] bg-black rounded-3xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col justify-between"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Story Progress Segments */}
                <div className="px-3 pt-2.5 flex gap-1 bg-slate-950/90">
                  {activeStories.map((st, idx) => (
                    <div
                      key={st.id}
                      onClick={() => setActiveStoryIndex(idx)}
                      className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          idx === activeStoryIndex
                            ? 'w-full bg-gradient-to-r from-amber-400 to-pink-500'
                            : idx < activeStoryIndex
                            ? 'w-full bg-white/70'
                            : 'w-0'
                        }`}
                      />
                    </div>
                  ))}
                </div>

                {/* Story Top Author Bar */}
                <div className="px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800/80 text-white flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 shrink-0">
                      <img
                        src={currentStory.imageUrl}
                        alt={currentStory.authorName}
                        className="w-full h-full rounded-full object-cover border border-black"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-xs font-bold truncate">{currentStory.authorName}</span>
                        {currentStory.isSuperAdmin && (
                          <span className="bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded shrink-0">
                            सुपर एडमिन
                          </span>
                        )}
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-300 bg-white/10 px-1.5 py-0.5 rounded-md shrink-0"
                          title={storyTimeInfo.exactTime ? `डालने का समय: ${storyTimeInfo.exactTime}` : undefined}
                        >
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>{storyTimeInfo.ago}</span>
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-slate-300 mt-0.5">
                        {currentStory.authorUsername && <span>@{currentStory.authorUsername}</span>}
                        {currentStory.wardLocality && (
                          <>
                            {currentStory.authorUsername && <span>•</span>}
                            <span className="text-amber-300 font-semibold">
                              {currentStory.wardLocality}
                            </span>
                          </>
                        )}
                        {storyTimeInfo.exactTime && (
                          <>
                            {(currentStory.authorUsername || currentStory.wardLocality) && <span>•</span>}
                            <span className="text-slate-400">{storyTimeInfo.exactTime}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canDeleteStory && onDeleteStory && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStory(currentStory.id);
                          setActiveStoryIndex(null);
                        }}
                        className="p-2 rounded-full bg-red-600/85 hover:bg-red-600 text-white text-xs cursor-pointer"
                        title="स्टोरी हटाएं"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveStoryIndex(null)}
                      className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                      title="बंद करें"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Full Uncropped Story Image Container (kholne par puri image dikhe) */}
                <div className="relative flex-1 w-full bg-black flex items-center justify-center overflow-hidden p-2">
                  <img
                    src={currentStory.imageUrl}
                    alt={currentStory.authorName}
                    className="w-full h-full object-contain select-none"
                  />

                  {activeStories.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStoryIndex(
                            (activeStoryIndex - 1 + activeStories.length) % activeStories.length
                          )
                        }
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center cursor-pointer shadow-lg"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStoryIndex((activeStoryIndex + 1) % activeStories.length)
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center cursor-pointer shadow-lg"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Story Caption & Like Footer */}
                <div className="p-3.5 bg-slate-950 text-white space-y-2 border-t border-slate-800 shrink-0">
                  {currentStory.caption && (
                    <p className="text-xs text-slate-100 leading-relaxed text-center font-medium">
                      {currentStory.caption}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      स्टोरी {activeStoryIndex + 1} / {activeStories.length}
                    </span>
                    {onLikeStory && (
                      <button
                        type="button"
                        onClick={() => onLikeStory(currentStory.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 fill-current" />
                        <span>पसंद ({currentStory.likes || 0})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Fullscreen Post Photo Lightbox Modal */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setLightboxImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            className="fixed top-4 right-4 z-50 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer border border-white/30"
          >
            <X className="w-5 h-5" />
          </button>
          <UniversalPostImage
            src={lightboxImageUrl}
            alt="Full Preview"
            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
