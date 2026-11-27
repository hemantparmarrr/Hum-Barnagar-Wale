import { RightMenuBlockId, RightMenuDrawerConfig } from '../types';

export const DEFAULT_RIGHT_MENU_ORDER: RightMenuBlockId[] = [
  'search',
  'profile',
  'view_mode',
  'messenger',
  'ai_hub',
  'favorites',
];

export interface FavoritableSectionItem {
  id: string;
  label: string;
  subtitle: string;
  emoji: string;
  targetTab: string;
  targetMoreSection?: string;
}

export const ALL_FAVORITABLE_SECTIONS: FavoritableSectionItem[] = [
  { id: 'posts', label: 'बड़नगर उपयोगी', subtitle: 'मुख्य नागरिक सेवाएँ एवं विभाग', emoji: '🏛️', targetTab: 'posts' },
  { id: 'blood', label: 'रक्तदान सेवा', subtitle: 'रक्तदाता व अनुरोध', emoji: '🩸', targetTab: 'blood' },
  { id: 'complaints', label: 'जनसमस्या पोर्टल', subtitle: 'शिकायत दर्ज व ट्रैक', emoji: '📢', targetTab: 'complaints' },
  { id: 'transport', label: 'वाहन समय सारणी', subtitle: 'बस व ट्रेन टाइमिंग', emoji: '🚌', targetTab: 'transport' },
  { id: 'directory', label: 'स्थानीय बाजार', subtitle: 'दुकानें व व्यापार', emoji: '🏪', targetTab: 'directory' },
  { id: 'sahyog', label: 'जनसहयोग', subtitle: 'दान व सामाजिक मदद', emoji: '🤝', targetTab: 'sahyog' },
  { id: 'hospitals', label: 'अस्पताल और क्लिनिक', subtitle: 'अस्पताल, क्लिनिक, सुविधाएँ व लोकेशन', emoji: '🏥', targetTab: 'hospitals' },
  { id: 'contacts', label: 'आपातकालीन संपर्क', subtitle: 'अस्पताल, पुलिस, मदद', emoji: '📞', targetTab: 'contacts' },
  { id: 'avashyakta', label: 'आवश्यकता है', subtitle: 'कारीगर व स्थानीय सेवा', emoji: '🛠️', targetTab: 'avashyakta' },
  { id: 'famous', label: 'बड़नगर प्रसिद्ध', subtitle: 'मंदिर, खान-पान, गौरव', emoji: '🛕', targetTab: 'famous' },
  { id: 'news', label: 'बड़नगर अपडेट', subtitle: 'बड़नगर देव दर्शन व ताज़ा खबरें', emoji: '📰', targetTab: 'news' },
  { id: 'newspapers', label: 'बड़नगर अखबार', subtitle: 'दैनिक ई-पेपर', emoji: '🗞️', targetTab: 'newspapers' },
  { id: 'rentals', label: 'किराए की प्रॉपर्टी', subtitle: 'मकान, दुकान व सामान', emoji: '🏠', targetTab: 'rentals' },
  { id: 'membership', label: 'संस्था सदस्यता', subtitle: 'सदस्य बनें व पहचान पत्र', emoji: '🪪', targetTab: 'membership' },
  { id: 'polls', label: 'जनमत व पोल', subtitle: 'राय और वोटिंग', emoji: '📊', targetTab: 'polls' },
  { id: 'jobs', label: 'स्थानीय रोजगार', subtitle: 'नौकरी व काम के अवसर', emoji: '💼', targetTab: 'more', targetMoreSection: 'jobs' },
  { id: 'assistance', label: 'सहायता मांगे', subtitle: 'सहायता अनुरोध व खोया-पाया केंद्र', emoji: '🙏', targetTab: 'more', targetMoreSection: 'assistance' },
  { id: 'volunteers', label: 'स्वयंसेवक जुड़ें', subtitle: 'सेवा दल पंजीकरण', emoji: '🙋', targetTab: 'more', targetMoreSection: 'volunteers' },
  { id: 'notifications', label: 'नोटिफिकेशन केंद्र', subtitle: 'सभी अलर्ट व अपडेट', emoji: '🔔', targetTab: 'notifications' },
  { id: 'about-sanstha', label: 'संस्था के बारे में', subtitle: 'उद्देश्य व पदाधिकारी', emoji: '🏛️', targetTab: 'about-sanstha' },
];

export const DEFAULT_FAVORITE_SECTIONS: string[] = [
  'posts',
  'blood',
  'complaints',
  'transport',
  'directory',
  'sahyog',
];

export const DEFAULT_RIGHT_MENU_CONFIG: RightMenuDrawerConfig = {
  enabled: true,
  menuTitle: 'मेनू एवं त्वरित विकल्प',
  itemOrder: [...DEFAULT_RIGHT_MENU_ORDER],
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
  defaultFavoriteSections: [...DEFAULT_FAVORITE_SECTIONS],
  allowUserCustomFavorites: true,
  maxFavorites: 8,
};

const VALID_BLOCK_SET = new Set<RightMenuBlockId>(DEFAULT_RIGHT_MENU_ORDER);
const VALID_FAV_SET = new Set<string>(ALL_FAVORITABLE_SECTIONS.map((s) => s.id));

export function sanitizeRightMenuConfig(input?: Partial<RightMenuDrawerConfig> | null): RightMenuDrawerConfig {
  if (!input || typeof input !== 'object') {
    return {
      ...DEFAULT_RIGHT_MENU_CONFIG,
      itemOrder: [...DEFAULT_RIGHT_MENU_ORDER],
      defaultFavoriteSections: [...DEFAULT_FAVORITE_SECTIONS],
    };
  }

  const orderSeen = new Set<RightMenuBlockId>();
  const itemOrder: RightMenuBlockId[] = [];
  if (Array.isArray(input.itemOrder)) {
    for (const raw of input.itemOrder) {
      const id = String(raw || '').trim() as RightMenuBlockId;
      if (VALID_BLOCK_SET.has(id) && !orderSeen.has(id)) {
        orderSeen.add(id);
        itemOrder.push(id);
      }
    }
  }
  for (const defId of DEFAULT_RIGHT_MENU_ORDER) {
    if (!orderSeen.has(defId)) {
      orderSeen.add(defId);
      itemOrder.push(defId);
    }
  }

  let defaultFavoriteSections: string[] = [];
  if (Array.isArray(input.defaultFavoriteSections)) {
    const seenFav = new Set<string>();
    for (const rawId of input.defaultFavoriteSections) {
      const cleanId = String(rawId || '').trim();
      if ((VALID_FAV_SET.has(cleanId) || cleanId.startsWith('custom-')) && !seenFav.has(cleanId)) {
        seenFav.add(cleanId);
        defaultFavoriteSections.push(cleanId);
      }
    }
  } else {
    defaultFavoriteSections = [...DEFAULT_FAVORITE_SECTIONS];
  }

  const maxFavoritesRaw = Number(input.maxFavorites);
  const maxFavorites = Number.isFinite(maxFavoritesRaw)
    ? Math.max(2, Math.min(16, Math.round(maxFavoritesRaw)))
    : DEFAULT_RIGHT_MENU_CONFIG.maxFavorites;

  return {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    menuTitle:
      typeof input.menuTitle === 'string' && input.menuTitle.trim()
        ? input.menuTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.menuTitle,
    itemOrder,
    showSearch: input.showSearch !== undefined ? Boolean(input.showSearch) : true,
    searchTitle:
      typeof input.searchTitle === 'string' && input.searchTitle.trim()
        ? input.searchTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.searchTitle,
    showProfile: input.showProfile !== undefined ? Boolean(input.showProfile) : true,
    profileTitle:
      typeof input.profileTitle === 'string' && input.profileTitle.trim()
        ? input.profileTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.profileTitle,
    showViewMode: input.showViewMode !== undefined ? Boolean(input.showViewMode) : true,
    viewModeTitle:
      typeof input.viewModeTitle === 'string' && input.viewModeTitle.trim()
        ? input.viewModeTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.viewModeTitle,
    showMessenger: input.showMessenger !== undefined ? Boolean(input.showMessenger) : true,
    messengerTitle:
      typeof input.messengerTitle === 'string' && input.messengerTitle.trim()
        ? input.messengerTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.messengerTitle,
    showAiHub: input.showAiHub !== undefined ? Boolean(input.showAiHub) : true,
    aiHubTitle:
      typeof input.aiHubTitle === 'string' && input.aiHubTitle.trim()
        ? input.aiHubTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.aiHubTitle,
    showFavorites: input.showFavorites !== undefined ? Boolean(input.showFavorites) : true,
    favoritesTitle:
      typeof input.favoritesTitle === 'string' && input.favoritesTitle.trim()
        ? input.favoritesTitle.trim().slice(0, 60)
        : DEFAULT_RIGHT_MENU_CONFIG.favoritesTitle,
    defaultFavoriteSections,
    allowUserCustomFavorites:
      input.allowUserCustomFavorites !== undefined ? Boolean(input.allowUserCustomFavorites) : true,
    maxFavorites,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : undefined,
  };
}

export function getUserFavoriteStorageKey(userId?: string | null): string {
  return `bn_user_favorites_v1_${userId || 'guest'}`;
}

export function loadUserCustomFavorites(userId?: string | null): string[] | null {
  try {
    const raw = localStorage.getItem(getUserFavoriteStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((id) => String(id || '').trim()).filter(Boolean);
  } catch {
    return null;
  }
}

export function saveUserCustomFavorites(userId: string | null | undefined, ids: string[] | null): void {
  try {
    const key = getUserFavoriteStorageKey(userId);
    if (ids === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {}
}
