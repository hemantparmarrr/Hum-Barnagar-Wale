export type NavAccentTone = 'orange' | 'emerald' | 'red' | 'amber' | 'navy';

export interface PortalNavOption {
  id: string;
  label: string;
  shortLabel: string;
  iconKey:
    | 'home'
    | 'store'
    | 'newspaper'
    | 'wheat'
    | 'grid'
    | 'lifebuoy'
    | 'hospital'
    | 'droplet'
    | 'alert'
    | 'bus'
    | 'sparkles'
    | 'wrench'
    | 'building'
    | 'briefcase'
    | 'heart'
    | 'users'
    | 'book'
    | 'vote'
    | 'bell'
    | 'message'
    | 'user'
    | 'flame'
    | 'search'
    | 'utensils'
    | 'award'
    | 'compass';
  tone: NavAccentTone;
  isDefaultTop?: boolean;
  isDefaultBottom?: boolean;
}

export const DEFAULT_BOTTOM_NAV_IDS: string[] = [
  'home',
  'directory',
  'barnagar',
  'service',
  'help',
];

export const DEFAULT_TOP_NAV_IDS: string[] = [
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

export const PORTAL_NAV_CATALOG: PortalNavOption[] = [
  { id: 'home', label: 'होम', shortLabel: 'होम', iconKey: 'home', tone: 'orange', isDefaultTop: true, isDefaultBottom: true },
  { id: 'posts', label: 'बड़नगर उपयोगी', shortLabel: 'उपयोगी', iconKey: 'compass', tone: 'orange', isDefaultTop: true },
  { id: 'directory', label: 'बाजार / डायरेक्ट्री', shortLabel: 'डायरेक्ट्री', iconKey: 'store', tone: 'navy', isDefaultTop: true, isDefaultBottom: true },
  { id: 'barnagar', label: 'बड़नगर अपडेट (समाचार)', shortLabel: 'बड़नगर', iconKey: 'newspaper', tone: 'orange', isDefaultBottom: true },
  { id: 'news', label: 'बड़नगर अपडेट', shortLabel: 'अपडेट', iconKey: 'newspaper', tone: 'orange', isDefaultTop: true },
  { id: 'mandi', label: 'मंडी भाव', shortLabel: 'मंडी', iconKey: 'wheat', tone: 'emerald' },
  { id: 'dev-darshan', label: 'मंदिर देव दर्शन', shortLabel: 'देव दर्शन', iconKey: 'flame', tone: 'orange' },
  { id: 'hospitals', label: 'अस्पताल और क्लिनिक', shortLabel: 'अस्पताल', iconKey: 'hospital', tone: 'red', isDefaultTop: true },
  { id: 'blood', label: 'रक्तदान', shortLabel: 'रक्तदान', iconKey: 'droplet', tone: 'red', isDefaultTop: true },
  { id: 'complaints', label: 'जनसमस्या', shortLabel: 'जनसमस्या', iconKey: 'alert', tone: 'orange', isDefaultTop: true },
  { id: 'transport', label: 'वाहन समय सारणी', shortLabel: 'बस-ट्रेन', iconKey: 'bus', tone: 'navy', isDefaultTop: true },
  { id: 'famous', label: 'बड़नगर प्रसिद्ध', shortLabel: 'प्रसिद्ध', iconKey: 'sparkles', tone: 'amber', isDefaultTop: true },
  { id: 'famous-temples', label: 'प्रसिद्ध मंदिर', shortLabel: 'मंदिर', iconKey: 'flame', tone: 'amber' },
  { id: 'famous-food', label: 'प्रसिद्ध खान-पान', shortLabel: 'खान-पान', iconKey: 'utensils', tone: 'orange' },
  { id: 'famous-gaurav', label: 'बड़नगर के गौरव', shortLabel: 'गौरव', iconKey: 'award', tone: 'amber' },
  { id: 'avashyakta', label: 'आवश्यकता (कारीगर)', shortLabel: 'आवश्यकता', iconKey: 'wrench', tone: 'orange', isDefaultTop: true },
  { id: 'rentals', label: 'किराए पर उपलब्ध', shortLabel: 'किराए पर', iconKey: 'building', tone: 'emerald' },
  { id: 'jobs', label: 'स्वरोजगार व नौकरी', shortLabel: 'स्वरोजगार', iconKey: 'briefcase', tone: 'navy' },
  { id: 'lost-found', label: 'खोया-पाया केंद्र', shortLabel: 'खोया-पाया', iconKey: 'search', tone: 'amber' },
  { id: 'sahyog', label: 'जनसहयोग (Donation)', shortLabel: 'जनसहयोग', iconKey: 'heart', tone: 'emerald', isDefaultTop: true },
  { id: 'membership', label: 'संस्था सदस्यता', shortLabel: 'सदस्यता', iconKey: 'users', tone: 'navy', isDefaultTop: true },
  { id: 'about-sanstha', label: 'संस्था के बारे में', shortLabel: 'संस्था', iconKey: 'award', tone: 'navy', isDefaultTop: true },
  { id: 'newspapers', label: 'बड़नगर अखबार', shortLabel: 'अखबार', iconKey: 'book', tone: 'navy', isDefaultTop: true },
  { id: 'polls', label: 'पोल व जनता की राय', shortLabel: 'पोल', iconKey: 'vote', tone: 'emerald', isDefaultTop: true },
  { id: 'contacts', label: 'संपर्क (आपातकालीन)', shortLabel: 'संपर्क', iconKey: 'lifebuoy', tone: 'red', isDefaultTop: true },
  { id: 'help', label: 'हेल्प (आपातकालीन सहायता)', shortLabel: 'हेल्प', iconKey: 'lifebuoy', tone: 'red', isDefaultBottom: true },
  { id: 'service', label: 'सर्विस मेनू (सभी सेवाएं)', shortLabel: 'सर्विस', iconKey: 'grid', tone: 'amber', isDefaultBottom: true },
  { id: 'more', label: 'अन्य सेवाएँ', shortLabel: 'अन्य', iconKey: 'grid', tone: 'amber', isDefaultTop: true },
  { id: 'messenger', label: 'संदेश / चैट', shortLabel: 'चैट', iconKey: 'message', tone: 'navy' },
  { id: 'notifications', label: 'नोटिफिकेशन सेंटर', shortLabel: 'अलर्ट', iconKey: 'bell', tone: 'orange', isDefaultTop: true },
  { id: 'profile', label: 'मेरी प्रोफाइल', shortLabel: 'प्रोफाइल', iconKey: 'user', tone: 'navy' },
];

export const PORTAL_NAV_BY_ID: Record<string, PortalNavOption> = PORTAL_NAV_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, PortalNavOption>
);
