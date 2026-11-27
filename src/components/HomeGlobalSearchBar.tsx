import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  ArrowUpRight,
  RotateCcw,
  Save,
  Eye,
  EyeOff,
  Check,
  Mic,
  MicOff,
} from 'lucide-react';
import {
  HomeSearchBarConfig,
  BusinessListing,
  HospitalListing,
  AvashyaktaWorkerProfile,
  BloodDonor,
  BloodRequest,
  TransportTimetableItem,
  FamousTemple,
  FamousFoodShop,
  BarnagarGaurav,
  ImportantContact,
  NewsArticle,
  DevDarshanEntry,
  MandiBhavItem,
  BarnagarNewspaperSection,
  SocialPost,
  CivicComplaint,
  JobListing,
  LostFoundItem,
  DonationCampaign,
  CivicPoll,
  CitizenOpinion,
  SocialAssistanceRequest,
  VolunteerRegistration,
  SansthaMember,
  SectionArchitectureConfig,
} from '../types';

export const DEFAULT_HOME_SEARCH_BAR_CONFIG: HomeSearchBarConfig = {
  enabled: true,
  placeholder: 'पूरी ऐप में कुछ भी खोजें (दुकान, डॉक्टर, बस, ट्रेन, रक्तदान, समाचार...)',
  size: 'COMPACT',
  width: 'FULL',
  align: 'CENTER',
  theme: 'BLUE',
};

export interface GlobalSearchDataset {
  businesses: BusinessListing[];
  hospitals?: HospitalListing[];
  avashyaktaList: AvashyaktaWorkerProfile[];
  bloodDonors: BloodDonor[];
  bloodRequests: BloodRequest[];
  transportItems: TransportTimetableItem[];
  temples: FamousTemple[];
  foodShops: FamousFoodShop[];
  gauravList: BarnagarGaurav[];
  contacts: ImportantContact[];
  news: NewsArticle[];
  devDarshanItems?: DevDarshanEntry[];
  mandiBhav: MandiBhavItem[];
  newspapers: BarnagarNewspaperSection[];
  socialPosts: SocialPost[];
  complaints: CivicComplaint[];
  jobs: JobListing[];
  lostFoundItems: LostFoundItem[];
  campaigns: DonationCampaign[];
  polls: CivicPoll[];
  opinions: CitizenOpinion[];
  assistanceRequests: SocialAssistanceRequest[];
  volunteers: VolunteerRegistration[];
  sansthaMembers: SansthaMember[];
  sectionArchitecture?: SectionArchitectureConfig;
  disabledSections?: string[];
}

export interface GlobalSearchResultItem {
  id: string;
  categoryKey: string;
  categoryLabel: string;
  badgeClass: string;
  title: string;
  subtitle?: string;
  meta?: string;
  targetTab: string;
  targetMoreSection?: string;
  targetItemId?: string;
  targetProductId?: string;
  targetFamousSubTab?: 'TEMPLES' | 'FOOD' | 'GAURAV';
  targetTransportSubTab?: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS';
  targetPollsSubTab?: 'OPINIONS' | 'POLLS';
  targetTicketNumber?: string;
  targetPostId?: string;
  targetNewspaperId?: string;
  score: number;
}

interface HomeGlobalSearchBarProps {
  config: HomeSearchBarConfig;
  isAdmin: boolean;
  onUpdateConfig?: (next: HomeSearchBarConfig) => Promise<void> | void;
  dataset: GlobalSearchDataset;
  onSelectResult: (result: GlobalSearchResultItem) => void;
}

const APP_SECTION_SHORTCUTS: Array<{
  id: string;
  title: string;
  subtitle: string;
  keywords: string;
  targetTab: string;
  targetMoreSection?: string;
}> = [
  {
    id: 'sec-blood',
    title: 'रक्तदान एवं आपातकालीन सेवा',
    subtitle: 'रक्तदाता सूची, रक्त अनुरोध एवं आपातकालीन मदद',
    keywords: 'blood donor raktdaan rakt khoon रक्तदान रक्तदाता खून ब्लड ग्रुप a+ b+ o+ ab+',
    targetTab: 'blood',
  },
  {
    id: 'sec-complaints',
    title: 'जनसमस्या निवारण पोर्टल',
    subtitle: 'सड़क, पानी, बिजली, सफाई शिकायत दर्ज करें व ट्रैक करें',
    keywords: 'complaint grievance jansamasya shikayat ticket जनसमस्या शिकायत सड़क पानी बिजली नाली सफाई',
    targetTab: 'complaints',
  },
  {
    id: 'sec-directory',
    title: 'स्थानीय बाजार व व्यापार निर्देशिका',
    subtitle: 'दुकानें, प्रोडक्ट्स, मेडिकल, किराना, सेवाएँ',
    keywords: 'directory market shop business bazar dukan store बाजार दुकान व्यापार मार्केट प्रोडक्ट',
    targetTab: 'directory',
  },
  {
    id: 'sec-avashyakta',
    title: 'आवश्यकता (कारीगर व सेवाएँ)',
    subtitle: 'पलम्बर, इलेक्ट्रिशियन, ड्राइवर, मिस्त्री, कारीगर',
    keywords: 'avashyakta plumber electrician driver mistri worker आवश्यकता पलम्बर इलेक्ट्रिशियन ड्राइवर कारीगर मिस्त्री',
    targetTab: 'avashyakta',
  },
  {
    id: 'sec-transport',
    title: 'वाहन समय सारणी (बस एवं ट्रेन)',
    subtitle: 'बड़नगर बस, लोकल व बाहरी बसें, अप/डाउन ट्रेनें',
    keywords: 'transport bus train timetable rail schedule वाहन बस ट्रेन रेल समय सारणी इंदौर उज्जैन रतलाम',
    targetTab: 'transport',
  },
  {
    id: 'sec-famous',
    title: 'बड़नगर प्रसिद्ध (मंदिर, खान-पान एवं गौरव)',
    subtitle: 'प्रसिद्ध मंदिर, स्वाद, संस्कृति एवं बड़नगर गौरव',
    keywords: 'famous temple mandir food khana gaurav culture प्रसिद्ध मंदिर खानपान खाना भोजन गौरव संस्कृति',
    targetTab: 'famous',
  },
  {
    id: 'sec-hospitals',
    title: 'अस्पताल और क्लिनिक निर्देशिका',
    subtitle: 'बड़नगर के अस्पताल, डॉक्टर, मेडिकल, ICU व 24x7 इमरजेंसी',
    keywords: 'hospital clinic doctor medical emergency icu dawai अस्पताल हॉस्पिटल क्लिनिक क्लीनिक डॉक्टर डाक्टर दवाखाना मेडिकल इलाज',
    targetTab: 'hospitals',
  },
  {
    id: 'sec-contacts',
    title: 'आपातकालीन संपर्क एवं हेल्पलाइन',
    subtitle: 'पुलिस, एम्बुलेंस (108), फायर, बिजली, नगर पालिका व प्रशासन',
    keywords: 'contacts hospital doctor police ambulance helpline emergency संपर्क पुलिस एम्बुलेंस हेल्पलाइन फायर बिजली थाना',
    targetTab: 'contacts',
  },
  {
    id: 'sec-news',
    title: 'बड़नगर अपडेट (देव दर्शन, मंडी भाव व समाचार)',
    subtitle: 'ताजा बड़नगर अपडेट, देव दर्शन व कृषि मंडी भाव (सोयाबीन, गेहूं, चना, डॉलर चना, लहसुन, प्याज)',
    keywords: 'news mandi bhav rate crop samachar dev darshan समाचार सूचना मंडी भाव गेहूं गेहूँ सोयाबीन प्याज लहसुन चना डॉलर चना देव दर्शन बड़नगर अपडेट',
    targetTab: 'news',
  },
  {
    id: 'sec-newspapers',
    title: 'बड़नगर अखबार (दैनिक ई-पेपर)',
    subtitle: 'रोजाना के स्थानीय समाचार पत्र पढ़ें',
    keywords: 'newspaper epaper akhbar paper अखबार समाचार पत्र पेपर',
    targetTab: 'newspapers',
  },
  {
    id: 'sec-sahyog',
    title: 'जनसहयोग (Donation & प्रमाण-पत्र)',
    subtitle: 'सामाजिक सहयोग अभियान, दान रसीद एवं प्रमाण-पत्र',
    keywords: 'sahyog donation daan fund certificate जनसहयोग दान सहयोग रसीद प्रमाण पत्र',
    targetTab: 'sahyog',
  },
  {
    id: 'sec-membership',
    title: 'संस्था सदस्यता (व्यक्तिगत एवं व्यावसायिक)',
    subtitle: 'हम बड़नगर वाले संस्था से जुड़ें',
    keywords: 'membership sadasyata individual business vyaktigat vyavsayik सदस्यता व्यक्तिगत व्यावसायिक संस्था',
    targetTab: 'membership',
  },
  {
    id: 'sec-posts',
    title: 'बड़नगर उपयोगी (मुख्य नागरिक सेवाएँ)',
    subtitle: 'सभी प्रमुख नागरिक सेवाएँ एवं विभाग कार्ड्स',
    keywords: 'badnagar upyogi mukhya nagrik sevayen services departments बड़नगर उपयोगी मुख्य नागरिक सेवाएं विभाग',
    targetTab: 'posts',
  },
  {
    id: 'sec-rentals',
    title: 'किराए पर उपलब्ध (मकान, दुकान, सामान)',
    subtitle: 'रूम, घर, दुकान, गाड़ी व अन्य सामान किराए पर',
    keywords: 'rental rent room house shop flat kiraya किराया मकान कमरा दुकान किराए',
    targetTab: 'rentals',
  },
  {
    id: 'sec-jobs',
    title: 'स्व-रोजगार एवं कार्य (Jobs)',
    subtitle: 'नौकरी, काम, कर्मचारी आवश्यकता एवं रोजगार अवसर',
    keywords: 'jobs job work employment naukri rojgar karya नौकरी कार्य रोजगार काम भर्ती कर्मचारी',
    targetTab: 'more',
    targetMoreSection: 'jobs',
  },
  {
    id: 'sec-lost-found',
    title: 'खोया-पाया केंद्र (सहायता मांगे)',
    subtitle: 'सहायता मांगे का सब-सेक्शन — गुम हुई या मिली वस्तुओं व दस्तावेजों की सूचना',
    keywords: 'lost found khoya paya gumshuda खोया पाया गुमशुदा मिला दस्तावेज सहायता',
    targetTab: 'more',
    targetMoreSection: 'lost-found',
  },
  {
    id: 'sec-assistance',
    title: 'सहायता मांगे',
    subtitle: 'आर्थिक, चिकित्सा, शिक्षा सहायता अनुरोध एवं खोया-पाया केंद्र',
    keywords: 'assistance help needy sahayata जरूरतमंद सहायता मांगे मदद चिकित्सा शिक्षा खोया पाया',
    targetTab: 'more',
    targetMoreSection: 'assistance',
  },
  {
    id: 'sec-volunteers',
    title: 'समाज सेवी बनें (Volunteers)',
    subtitle: 'स्वयंसेवक पंजीकरण एवं जनसेवा टीम',
    keywords: 'volunteer samaj sevi team समाजसेवी स्वयंसेवक वॉलंटियर',
    targetTab: 'more',
    targetMoreSection: 'volunteers',
  },
  {
    id: 'sec-polls',
    title: 'जनता की राय एवं पोल',
    subtitle: 'नगर विकास पर मतदान एवं नागरिकों के विचार',
    keywords: 'poll vote opinion ray vichar पोल वोट मतदान जनता की राय विचार',
    targetTab: 'polls',
  },
  {
    id: 'sec-about',
    title: 'संस्था के बारे में (हम बड़नगर वाले)',
    subtitle: 'संस्था का उद्देश्य, पदाधिकारी व संपर्क जानकारी',
    keywords: 'about sanstha hum barnagar wale संस्था के बारे में उद्देश्य पदाधिकारी',
    targetTab: 'about-sanstha',
  },
];

const VOICE_STOP_WORDS = new Set([
  'में',
  'का',
  'की',
  'के',
  'को',
  'से',
  'पर',
  'है',
  'हैं',
  'हूं',
  'हूँ',
  'था',
  'थी',
  'थे',
  'और',
  'ओर',
  'या',
  'करो',
  'करें',
  'करना',
  'दिखाओ',
  'दिखाइए',
  'दिखाएं',
  'बताओ',
  'बताइए',
  'बताएं',
  'खोजो',
  'खोजें',
  'खोजना',
  'सर्च',
  'चाहिए',
  'कहां',
  'कहाँ',
  'कब',
  'कौन',
  'क्या',
  'मुझे',
  'मेरा',
  'हमारा',
  'जानकारी',
  'बड़नगर',
  'बडनगर',
  'barnagar',
  'badnagar',
  'show',
  'find',
  'search',
  'me',
  'for',
  'in',
  'of',
  'the',
  'is',
  'are',
  'please',
  'open',
  'chahiye',
  'dikhao',
  'batao',
  'kahan',
  'kab',
]);

const VOICE_TOKEN_SYNONYMS: Record<string, string[]> = {
  हॉस्पिटल: ['अस्पताल', 'hospital', 'क्लिनिक'],
  अस्पताल: ['हॉस्पिटल', 'hospital', 'क्लिनिक'],
  क्लीनिक: ['क्लिनिक', 'clinic', 'अस्पताल'],
  दवाखाना: ['अस्पताल', 'क्लिनिक', 'मेडिकल'],
  डाक्टर: ['डॉक्टर', 'doctor', 'अस्पताल'],
  डॉक्टर: ['doctor', 'अस्पताल', 'क्लिनिक'],
  प्लंबर: ['पलम्बर', 'plumber'],
  पलम्बर: ['प्लंबर', 'plumber'],
  इलेक्ट्रीशियन: ['इलेक्ट्रिशियन', 'electrician'],
  इलेक्ट्रिशियन: ['इलेक्ट्रीशियन', 'electrician'],
  ब्लड: ['रक्त', 'blood', 'रक्तदान'],
  खून: ['रक्त', 'blood', 'रक्तदान'],
  जॉब: ['नौकरी', 'रोजगार', 'job'],
  जॉब्स: ['नौकरी', 'रोजगार', 'job'],
  गेहूँ: ['गेहूं', 'wheat'],
  गेहूं: ['गेहूँ', 'wheat'],
  बस: ['bus', 'वाहन'],
  ट्रेन: ['train', 'रेल'],
  रेल: ['train', 'ट्रेन'],
  दुकान: ['बाजार', 'shop', 'store'],
  मार्केट: ['बाजार', 'market', 'directory'],
  मंदिर: ['temple', 'दर्शन'],
  समाचार: ['news', 'खबर'],
  अखबार: ['newspaper', 'पेपर'],
  मंडी: ['mandi', 'भाव'],
  किराया: ['किराए', 'rent', 'rental'],
  किराए: ['किराया', 'rent', 'rental'],
  शिकायत: ['जनसमस्या', 'complaint'],
};

function expandVoiceSearchToken(token: string): string[] {
  const variants = new Set<string>([token]);
  const syn = VOICE_TOKEN_SYNONYMS[token];
  if (syn) {
    for (const s of syn) variants.add(s);
  }
  return Array.from(variants);
}

function buildSearchTokens(rawQuery: string): string[] {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[।,?!.;:'"()\[\]{}]/g, ' ')
    .trim();
  if (!cleaned) return [];
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);
  const meaningful = rawTokens.filter((t) => !VOICE_STOP_WORDS.has(t));
  return meaningful.length > 0 ? meaningful : rawTokens;
}

function computeMatchScore(tokens: string[], primaryText: string, secondaryText: string): number {
  const p = primaryText.toLowerCase();
  const s = secondaryText.toLowerCase();
  const combined = `${p} ${s}`;

  let score = 0;
  for (const token of tokens) {
    const variants = expandVoiceSearchToken(token);
    let bestTokenScore = 0;
    for (const v of variants) {
      if (!combined.includes(v)) continue;
      if (p.startsWith(v)) {
        bestTokenScore = Math.max(bestTokenScore, 40);
      } else if (p.includes(v)) {
        bestTokenScore = Math.max(bestTokenScore, 25);
      } else {
        bestTokenScore = Math.max(bestTokenScore, 10);
      }
    }
    if (bestTokenScore === 0) {
      return 0;
    }
    score += bestTokenScore;
  }
  return score;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const THEME_STYLES: Record<
  HomeSearchBarConfig['theme'],
  {
    wrapper: string;
    icon: string;
    input: string;
    button: string;
  }
> = {
  BLUE: {
    wrapper: 'bg-white border-blue-200 focus-within:border-[#1e3a8a] focus-within:ring-2 focus-within:ring-blue-500/20 shadow-xs',
    icon: 'text-[#1e3a8a]',
    input: 'text-slate-900 placeholder:text-slate-400',
    button: 'bg-[#1e3a8a] hover:bg-blue-900 text-white',
  },
  ORANGE: {
    wrapper: 'bg-white border-orange-300 focus-within:border-orange-600 focus-within:ring-2 focus-within:ring-orange-500/20 shadow-xs',
    icon: 'text-orange-600',
    input: 'text-slate-900 placeholder:text-slate-400',
    button: 'bg-orange-600 hover:bg-orange-700 text-white',
  },
  EMERALD: {
    wrapper: 'bg-white border-emerald-300 focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-500/20 shadow-xs',
    icon: 'text-emerald-700',
    input: 'text-slate-900 placeholder:text-slate-400',
    button: 'bg-emerald-700 hover:bg-emerald-800 text-white',
  },
  DARK: {
    wrapper: 'bg-slate-900 border-slate-700 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/25 shadow-sm',
    icon: 'text-amber-400',
    input: 'text-white placeholder:text-slate-400',
    button: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
  },
};

export const HomeGlobalSearchBar: React.FC<HomeGlobalSearchBarProps> = ({
  config,
  isAdmin,
  onUpdateConfig,
  dataset,
  onSelectResult,
}) => {
  const effectiveConfig: HomeSearchBarConfig = {
    ...DEFAULT_HOME_SEARCH_BAR_CONFIG,
    ...(config || {}),
  };

  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  // Voice Search (Web Speech API — Hindi / Hinglish + English)
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN'>('hi-IN');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceMessage, setVoiceMessage] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceMessageTimerRef = useRef<number | null>(null);

  // Admin adjustment panel state
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [draftConfig, setDraftConfig] = useState<HomeSearchBarConfig>(effectiveConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const showTempVoiceMessage = (type: 'info' | 'error', text: string, durationMs = 4500) => {
    setVoiceMessage({ type, text });
    if (voiceMessageTimerRef.current) {
      window.clearTimeout(voiceMessageTimerRef.current);
    }
    voiceMessageTimerRef.current = window.setTimeout(() => {
      setVoiceMessage(null);
      voiceMessageTimerRef.current = null;
    }, durationMs);
  };

  const stopVoiceSearch = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  };

  const startVoiceSearch = (overrideLang?: 'hi-IN' | 'en-IN') => {
    const SpeechRecCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecCtor) {
      showTempVoiceMessage(
        'error',
        'आपका ब्राउज़र वॉइस सर्च सपोर्ट नहीं करता — कृपया Chrome / Edge या मोबाइल ब्राउज़र का उपयोग करें।',
        5500
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }

    const activeLang = overrideLang || voiceLang;
    setVoiceMessage(null);
    setInterimTranscript('');

    try {
      const recognition = new SpeechRecCtor();
      recognition.lang = activeLang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceMessage(null);
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript || '';
          if (res?.isFinal) {
            finalStr += text;
          } else {
            interimStr += text;
          }
        }
        const combined = (finalStr || interimStr).trim();
        setInterimTranscript(interimStr.trim());
        if (combined) {
          setQuery(combined);
          setIsDropdownOpen(true);
        }
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showTempVoiceMessage(
            'error',
            'माइक्रोफोन की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक की अनुमति (Allow) दें और पुनः प्रयास करें।',
            5500
          );
        } else if (event.error === 'no-speech') {
          showTempVoiceMessage(
            'info',
            'कोई आवाज़ सुनाई नहीं दी। कृपया माइक के पास स्पष्ट बोलकर पुनः प्रयास करें।',
            4000
          );
        } else if (event.error === 'audio-capture') {
          showTempVoiceMessage(
            'error',
            'डिवाइस में माइक्रोफोन उपलब्ध नहीं है या किसी अन्य ऐप द्वारा उपयोग में है।',
            5000
          );
        } else if (event.error !== 'aborted') {
          showTempVoiceMessage(
            'error',
            'आवाज़ पहचानने में समस्या आई। कृपया पुनः प्रयास करें।',
            4000
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      showTempVoiceMessage(
        'error',
        'वॉइस सर्च शुरू नहीं हो सकी। कृपया माइक्रोफोन अनुमति जांचें और पुनः प्रयास करें।',
        4500
      );
    }
  };

  const handleToggleVoiceSearch = () => {
    if (isListening) {
      stopVoiceSearch();
    } else {
      startVoiceSearch();
    }
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      if (voiceMessageTimerRef.current) {
        window.clearTimeout(voiceMessageTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isEditingConfig) {
      setDraftConfig({
        ...DEFAULT_HOME_SEARCH_BAR_CONFIG,
        ...(config || {}),
      });
    }
  }, [config, isEditingConfig]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
        if (isListening) stopVoiceSearch();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isListening]);

  const disabledSet = useMemo(
    () => new Set(dataset.disabledSections || []),
    [dataset.disabledSections]
  );

  const isTabAllowed = (tabId: string) => isAdmin || !disabledSet.has(tabId);

  const allMatches = useMemo<GlobalSearchResultItem[]>(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return [];
    const tokens = buildSearchTokens(clean);
    if (tokens.length === 0) return [];

    const results: GlobalSearchResultItem[] = [];

    // 1. Built-in & Custom App Sections
    for (const sec of APP_SECTION_SHORTCUTS) {
      if (!isTabAllowed(sec.targetTab)) continue;
      const score = computeMatchScore(tokens, sec.title, `${sec.subtitle} ${sec.keywords}`);
      if (score > 0) {
        results.push({
          id: sec.id,
          categoryKey: 'SECTIONS',
          categoryLabel: '📌 सेक्शन',
          badgeClass: 'bg-blue-100 text-blue-900',
          title: sec.title,
          subtitle: sec.subtitle,
          targetTab: sec.targetTab,
          targetMoreSection: sec.targetMoreSection,
          score: score + 15,
        });
      }
    }

    for (const cms of dataset.sectionArchitecture?.customMainSections || []) {
      if (!isAdmin && cms.isHidden) continue;
      const score = computeMatchScore(tokens, cms.title, `${cms.subtitle || ''} ${cms.navLabel || ''}`);
      if (score > 0) {
        results.push({
          id: `cms-${cms.id}`,
          categoryKey: 'SECTIONS',
          categoryLabel: '📌 सेक्शन',
          badgeClass: 'bg-blue-100 text-blue-900',
          title: cms.title,
          subtitle: cms.subtitle || 'कस्टम नागरिक सेक्शन',
          targetTab: cms.id,
          score: score + 12,
        });
      }
    }

    // 2. Directory Businesses & Products
    if (isTabAllowed('directory')) {
      for (const b of dataset.businesses || []) {
        if (!isAdmin && b.isHidden) continue;
        const bScore = computeMatchScore(
          tokens,
          `${b.businessName} ${b.category || ''}`,
          `${b.ownerName || ''} ${b.address || ''} ${b.wardLocality || ''} ${b.contactNumber || ''} ${b.description || ''}`
        );
        if (bScore > 0) {
          results.push({
            id: `biz-${b.id}`,
            categoryKey: 'DIRECTORY',
            categoryLabel: '🏪 बाजार',
            badgeClass: 'bg-emerald-100 text-emerald-900',
            title: b.businessName,
            subtitle: [b.category, b.address || b.wardLocality].filter(Boolean).join(' • '),
            meta: b.contactNumber ? `📞 ${b.contactNumber}` : undefined,
            targetTab: 'directory',
            targetItemId: b.id,
            score: bScore + 8,
          });
        }
        for (const p of b.products || []) {
          if (!isAdmin && p.isHidden) continue;
          const pScore = computeMatchScore(
            tokens,
            `${p.name} ${b.businessName}`,
            `${p.description || ''} ${p.price || ''} ${p.category || ''} ${b.category || ''}`
          );
          if (pScore > 0) {
            results.push({
              id: `prod-${b.id}-${p.id}`,
              categoryKey: 'DIRECTORY',
              categoryLabel: '🛍️ प्रोडक्ट',
              badgeClass: 'bg-teal-100 text-teal-900',
              title: p.name,
              subtitle: `${b.businessName}${p.price ? ` • ₹${p.price}` : ''}`,
              targetTab: 'directory',
              targetItemId: b.id,
              targetProductId: p.id,
              score: pScore + 6,
            });
          }
        }
      }
    }

    // 2B. Hospitals & Clinics
    if (isTabAllowed('hospitals')) {
      for (const h of dataset.hospitals || []) {
        if (!isAdmin && (h.isHidden || (h.approvalStatus && h.approvalStatus !== 'APPROVED'))) continue;
        const doctorsText = (h.doctors || [])
          .map((d) => `${d.name} ${d.specialty || ''} ${d.degree || ''}`)
          .join(' ');
        const facilitiesText = [...(h.facilities || []), ...(h.specialties || [])].join(' ');
        const score = computeMatchScore(
          tokens,
          `${h.name} ${h.hospitalType || ''} ${h.chiefDoctor || ''} अस्पताल क्लिनिक hospital clinic`,
          `${h.address || ''} ${h.area || ''} ${h.landmark || ''} ${h.phoneNumber || ''} ${doctorsText} ${facilitiesText} डॉक्टर doctor`
        );
        if (score > 0) {
          results.push({
            id: `hosp-${h.id}`,
            categoryKey: 'HOSPITALS',
            categoryLabel: '🏥 अस्पताल',
            badgeClass: 'bg-rose-100 text-rose-900',
            title: h.name,
            subtitle: [h.hospitalType, h.address].filter(Boolean).join(' • '),
            meta: h.phoneNumber ? `📞 ${h.phoneNumber}` : undefined,
            targetTab: 'hospitals',
            targetItemId: h.id,
            score: score + 9,
          });
        }
      }
    }

    // 3. Avashyakta Workers (Plumber, Electrician, Driver, etc.)
    if (isTabAllowed('avashyakta')) {
      for (const w of dataset.avashyaktaList || []) {
        const customText = (w.customFields || []).map((f) => `${f.label} ${f.value}`).join(' ');
        const score = computeMatchScore(
          tokens,
          `${w.name} ${w.category || ''}`,
          `${w.address || ''} ${w.ward || ''} ${w.mobile || ''} ${w.skills || ''} ${w.description || ''} ${w.experience || ''} ${customText}`
        );
        if (score > 0) {
          results.push({
            id: `av-${w.id}`,
            categoryKey: 'AVASHYAKTA',
            categoryLabel: '🛠️ आवश्यकता',
            badgeClass: 'bg-amber-100 text-amber-900',
            title: `${w.name} (${w.category})`,
            subtitle: w.address || w.skills || w.description || 'स्थानीय कारीगर / सेवा',
            meta: w.mobile ? `📞 ${w.mobile}` : undefined,
            targetTab: 'avashyakta',
            targetItemId: w.id,
            score: score + 7,
          });
        }
      }
    }

    // 4. Transport Timetable (Bus, Train, Outstation Bus)
    if (isTabAllowed('transport')) {
      for (const t of dataset.transportItems || []) {
        if (!isAdmin && t.isHidden) continue;
        const stopsText = Array.isArray(t.routeStops) ? t.routeStops.join(' ') : '';
        const score = computeMatchScore(
          tokens,
          `${t.vehicleName || ''} ${t.originCity || ''} ${stopsText}`,
          `${t.trainNumber || ''} ${t.operatorOrNumber || ''} ${t.departureTime || ''} ${t.barnagarTime || ''} ${t.serviceType || ''} ${t.notes || ''} ${t.mode}`
        );
        if (score > 0) {
          const modeLabel =
            t.mode === 'TRAIN'
              ? '🚆 ट्रेन'
              : t.mode === 'OUTSTATION_BUS'
              ? '🚌 बाहरी बस'
              : '🚌 बस';
          const timeText = t.barnagarTime || t.departureTime || '';
          const routeSummary = stopsText
            ? t.routeStops.slice(0, 4).join(' → ')
            : t.originCity
            ? `${t.originCity} → बड़नगर`
            : t.serviceType;
          results.push({
            id: `tr-${t.id}`,
            categoryKey: 'TRANSPORT',
            categoryLabel: modeLabel,
            badgeClass: 'bg-indigo-100 text-indigo-900',
            title: t.vehicleName || (t.originCity ? `${t.originCity} → बड़नगर बस` : 'वाहन समय सारणी'),
            subtitle: [routeSummary, timeText].filter(Boolean).join(' • '),
            meta: t.trainNumber || t.operatorOrNumber || undefined,
            targetTab: 'transport',
            targetTransportSubTab:
              t.mode === 'TRAIN'
                ? 'TRAIN'
                : t.mode === 'OUTSTATION_BUS'
                ? 'OUTSTATION_BUS'
                : 'BUS',
            score: score + 7,
          });
        }
      }
    }

    // 5. Blood Donors & Urgent Blood Requests
    if (isTabAllowed('blood')) {
      for (const d of dataset.bloodDonors || []) {
        const score = computeMatchScore(
          tokens,
          `${d.fullName} ${d.bloodGroup}`,
          `${d.wardLocality || ''} रक्तदान blood donor`
        );
        if (score > 0) {
          results.push({
            id: `bd-${d.id}`,
            categoryKey: 'BLOOD',
            categoryLabel: `🩸 ${d.bloodGroup}`,
            badgeClass: 'bg-red-100 text-red-800',
            title: `${d.fullName} (${d.bloodGroup})`,
            subtitle: d.wardLocality || 'बड़नगर रक्तदाता',
            meta: d.isAvailable ? 'उपलब्ध' : undefined,
            targetTab: 'blood',
            score: score + 6,
          });
        }
      }
      for (const r of dataset.bloodRequests || []) {
        const score = computeMatchScore(
          tokens,
          `${r.patientName} ${r.bloodGroup}`,
          `${r.hospitalName || ''} ${r.hospitalLocality || ''} ${r.contactNumber || ''} ${r.requesterName || ''} रक्त अनुरोध blood request`
        );
        if (score > 0) {
          results.push({
            id: `br-${r.id}`,
            categoryKey: 'BLOOD',
            categoryLabel: '🚨 रक्त अनुरोध',
            badgeClass: 'bg-rose-100 text-rose-900',
            title: `${r.patientName} — ${r.bloodGroup} रक्त आवश्यक`,
            subtitle: r.hospitalName || r.hospitalLocality || 'आपातकालीन रक्त अनुरोध',
            targetTab: 'blood',
            score: score + 7,
          });
        }
      }
    }

    // 6. Emergency & Hospital Contacts
    if (isTabAllowed('contacts')) {
      for (const c of dataset.contacts || []) {
        const score = computeMatchScore(
          tokens,
          `${c.organizationName} ${c.department || ''} ${c.category || ''}`,
          `${c.phoneNumber || ''} ${c.alternatePhone || ''} ${c.address || ''}`
        );
        if (score > 0) {
          results.push({
            id: `ct-${c.id}`,
            categoryKey: 'CONTACTS',
            categoryLabel: '🏥 संपर्क',
            badgeClass: 'bg-red-100 text-red-900',
            title: c.organizationName,
            subtitle: [c.department || c.category, c.address].filter(Boolean).join(' • '),
            meta: c.phoneNumber ? `📞 ${c.phoneNumber}` : undefined,
            targetTab: 'contacts',
            score: score + 8,
          });
        }
      }
    }

    // 7. Famous Culture: Temples, Food Shops & Barnagar Gaurav
    if (isTabAllowed('famous')) {
      for (const tm of dataset.temples || []) {
        if (!isAdmin && tm.isHidden) continue;
        const score = computeMatchScore(
          tokens,
          `${tm.name} ${tm.deity || ''}`,
          `${tm.address || ''} ${tm.historyAndSignificance || ''} ${tm.timing || ''} ${tm.specialFestivals || ''} मंदिर temple`
        );
        if (score > 0) {
          results.push({
            id: `tm-${tm.id}`,
            categoryKey: 'FAMOUS',
            categoryLabel: '🛕 मंदिर',
            badgeClass: 'bg-orange-100 text-orange-900',
            title: tm.name,
            subtitle: tm.address || tm.historyAndSignificance?.slice(0, 70),
            targetTab: 'famous',
            targetFamousSubTab: 'TEMPLES',
            targetItemId: tm.id,
            score: score + 5,
          });
        }
      }
      for (const fd of dataset.foodShops || []) {
        if (!isAdmin && fd.isHidden) continue;
        const score = computeMatchScore(
          tokens,
          `${fd.shopName} ${fd.famousItem || ''}`,
          `${fd.address || ''} ${fd.category || ''} ${fd.description || ''} ${fd.priceRange || ''} खानपान food`
        );
        if (score > 0) {
          results.push({
            id: `fd-${fd.id}`,
            categoryKey: 'FAMOUS',
            categoryLabel: '🍽️ खान-पान',
            badgeClass: 'bg-amber-100 text-amber-900',
            title: fd.shopName,
            subtitle: [fd.famousItem, fd.address].filter(Boolean).join(' • '),
            targetTab: 'famous',
            targetFamousSubTab: 'FOOD',
            targetItemId: fd.id,
            score: score + 5,
          });
        }
      }
      for (const gv of dataset.gauravList || []) {
        if (!isAdmin && gv.isHidden) continue;
        const score = computeMatchScore(
          tokens,
          `${gv.name} ${gv.titleOrAchievement || ''}`,
          `${gv.category || ''} ${gv.biographyAndContribution || ''} ${gv.wardOrLocation || ''} गौरव gaurav`
        );
        if (score > 0) {
          results.push({
            id: `gv-${gv.id}`,
            categoryKey: 'FAMOUS',
            categoryLabel: '🏆 बड़नगर गौरव',
            badgeClass: 'bg-yellow-100 text-yellow-900',
            title: gv.name,
            subtitle: gv.titleOrAchievement || gv.category,
            targetTab: 'famous',
            targetFamousSubTab: 'GAURAV',
            targetItemId: gv.id,
            score: score + 5,
          });
        }
      }
    }

    // 8. News & Mandi Bhav
    if (isTabAllowed('news')) {
      for (const m of dataset.mandiBhav || []) {
        const score = computeMatchScore(
          tokens,
          `${m.commodity} मंडी भाव mandi rate`,
          `${m.variety || ''} ${m.minPrice} ${m.maxPrice} ${m.modalPrice} ${m.unit || ''}`
        );
        if (score > 0) {
          results.push({
            id: `mb-${m.id || m.commodity}`,
            categoryKey: 'NEWS',
            categoryLabel: '🌾 मंडी भाव',
            badgeClass: 'bg-lime-100 text-lime-900',
            title: `${m.commodity}${m.variety ? ` (${m.variety})` : ''}`,
            subtitle: `न्यूनतम ₹${m.minPrice} • अधिकतम ₹${m.maxPrice} • मॉडल ₹${m.modalPrice}/${m.unit || 'क्विंटल'}`,
            targetTab: 'news',
            score: score + 7,
          });
        }
      }
      for (const n of dataset.news || []) {
        const score = computeMatchScore(
          tokens,
          n.title,
          `${n.content || ''} ${n.category || ''} ${n.authorName || ''}`
        );
        if (score > 0) {
          results.push({
            id: `nw-${n.id}`,
            categoryKey: 'NEWS',
            categoryLabel: '📰 समाचार',
            badgeClass: 'bg-sky-100 text-sky-900',
            title: n.title,
            subtitle: (n.content || '').slice(0, 80),
            targetTab: 'news',
            score: score + 4,
          });
        }
      }
      for (const dd of dataset.devDarshanItems || []) {
        const score = computeMatchScore(
          tokens,
          `${dd.templeName} देव दर्शन dev darshan मंदिर`,
          `${dd.templeAddress || ''} ${dd.caption || ''} ${dd.uploadedByName || ''}`
        );
        if (score > 0) {
          results.push({
            id: `dd-${dd.id}`,
            categoryKey: 'NEWS',
            categoryLabel: '🛕 देव दर्शन',
            badgeClass: 'bg-orange-100 text-orange-900',
            title: dd.templeName,
            subtitle: [dd.templeAddress, dd.caption?.slice(0, 65)].filter(Boolean).join(' • '),
            targetTab: 'news',
            targetItemId: dd.id,
            score: score + 6,
          });
        }
      }
    }

    // 9. Newspapers
    if (isTabAllowed('newspapers')) {
      for (const np of dataset.newspapers || []) {
        const editionsText = (np.editions || [])
          .slice(0, 6)
          .map((ed) => `${ed.title || ''} ${(ed.extractedHeadings || []).join(' ')}`)
          .join(' ');
        const score = computeMatchScore(
          tokens,
          np.name,
          `${np.tagline || ''} ${np.journalistName || ''} ${editionsText} अखबार newspaper epaper`
        );
        if (score > 0) {
          results.push({
            id: `np-${np.id}`,
            categoryKey: 'NEWSPAPERS',
            categoryLabel: '🗞️ अखबार',
            badgeClass: 'bg-slate-200 text-slate-900',
            title: np.name,
            subtitle: np.tagline || np.journalistName || 'दैनिक समाचार पत्र',
            targetTab: 'newspapers',
            targetNewspaperId: np.id,
            score: score + 5,
          });
        }
      }
    }

    // 10. Social Posts
    if (isTabAllowed('home') || isTabAllowed('posts')) {
      for (const p of dataset.socialPosts || []) {
        const score = computeMatchScore(
          tokens,
          `${p.authorName || ''} ${(p.content || '').slice(0, 70)}`,
          `${p.content || ''} ${p.authorUsername || ''} ${p.wardLocality || ''}`
        );
        if (score > 0) {
          const rawPostText = String(p.content || 'नागरिक पोस्ट').trim();
          const postPreviewLines = rawPostText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 3)
            .join('\n');
          const safeTitle =
            postPreviewLines.length <= 180
              ? postPreviewLines
              : `${postPreviewLines.slice(0, 180).replace(/\s+\S*$/, '').trim()}…`;
          results.push({
            id: `sp-${p.id}`,
            categoryKey: 'POSTS',
            categoryLabel: '💬 सोशल पोस्ट',
            badgeClass: 'bg-pink-100 text-pink-900',
            title: safeTitle || 'नागरिक पोस्ट',
            subtitle: `द्वारा: ${p.authorName || 'नागरिक'}`,
            targetTab: 'home',
            targetPostId: p.id,
            score: score + 3,
          });
        }
      }
    }

    // 11. Civic Complaints
    if (isTabAllowed('complaints')) {
      for (const c of dataset.complaints || []) {
        const score = computeMatchScore(
          tokens,
          `${c.ticketNumber} ${c.title || c.category}`,
          `${c.description || ''} ${c.wardLocality || ''} ${c.userName || ''}`
        );
        if (score > 0) {
          results.push({
            id: `cp-${c.id}`,
            categoryKey: 'COMPLAINTS',
            categoryLabel: '⚠️ जनसमस्या',
            badgeClass: 'bg-orange-100 text-orange-900',
            title: `${c.ticketNumber} — ${c.title || c.category}`,
            subtitle: `${c.wardLocality || ''} • ${c.status}`,
            targetTab: 'complaints',
            targetTicketNumber: c.ticketNumber,
            score: score + 5,
          });
        }
      }
    }

    // 12. Jobs (स्व-रोजगार एवं कार्य)
    if (isTabAllowed('jobs')) {
      for (const j of dataset.jobs || []) {
        const score = computeMatchScore(
          tokens,
          `${j.title} ${j.businessOrEmployer || ''}`,
          `${j.description || ''} ${j.location || ''} ${j.salaryRange || ''} ${j.contactNumber || ''} ${j.jobType || ''} ${j.qualification || ''} कार्य नौकरी job`
        );
        if (score > 0) {
          results.push({
            id: `jb-${j.id}`,
            categoryKey: 'JOBS',
            categoryLabel: '💼 कार्य / नौकरी',
            badgeClass: 'bg-violet-100 text-violet-900',
            title: j.title,
            subtitle: [j.businessOrEmployer, j.salaryRange, j.location].filter(Boolean).join(' • '),
            meta: j.contactNumber ? `📞 ${j.contactNumber}` : undefined,
            targetTab: 'more',
            targetMoreSection: 'jobs',
            targetItemId: j.id,
            score: score + 7,
          });
        }
      }
    }

    // 13. Lost & Found
    if (isTabAllowed('lost-found')) {
      for (const lf of dataset.lostFoundItems || []) {
        const score = computeMatchScore(
          tokens,
          `${lf.title} ${lf.category || ''}`,
          `${lf.description || ''} ${lf.locality || ''} ${lf.address || ''} ${lf.contactName || ''} ${lf.contactNumber || ''}`
        );
        if (score > 0) {
          results.push({
            id: `lf-${lf.id}`,
            categoryKey: 'LOST_FOUND',
            categoryLabel: lf.type === 'FOUND' ? '🔍 मिला सामान' : '🔍 खोया सामान',
            badgeClass: 'bg-cyan-100 text-cyan-900',
            title: lf.title,
            subtitle: [lf.locality || lf.address, lf.contactName].filter(Boolean).join(' • '),
            targetTab: 'more',
            targetMoreSection: 'lost-found',
            targetItemId: lf.id,
            score: score + 5,
          });
        }
      }
    }

    // 14. Donation Campaigns
    if (isTabAllowed('sahyog')) {
      for (const camp of dataset.campaigns || []) {
        const score = computeMatchScore(
          tokens,
          `${camp.title} ${camp.beneficiaryName || ''}`,
          `${camp.description || ''} ${camp.wardLocality || ''} दान जनसहयोग donation`
        );
        if (score > 0) {
          results.push({
            id: `camp-${camp.id}`,
            categoryKey: 'SAHYOG',
            categoryLabel: '🤝 जनसहयोग',
            badgeClass: 'bg-amber-100 text-amber-900',
            title: camp.title,
            subtitle: (camp.description || camp.beneficiaryName || '').slice(0, 75),
            targetTab: 'sahyog',
            score: score + 5,
          });
        }
      }
    }

    // 15. Polls & Opinions
    if (isTabAllowed('polls')) {
      for (const pl of dataset.polls || []) {
        const optText = (pl.options || []).map((o) => o.text).join(' ');
        const score = computeMatchScore(tokens, pl.question, `${pl.category || ''} ${optText}`);
        if (score > 0) {
          results.push({
            id: `pl-${pl.id}`,
            categoryKey: 'POLLS',
            categoryLabel: '📊 पोल',
            badgeClass: 'bg-purple-100 text-purple-900',
            title: pl.question,
            subtitle: pl.category || 'जनता की राय व मतदान',
            targetTab: 'polls',
            targetPollsSubTab: 'POLLS',
            score: score + 4,
          });
        }
      }
      for (const op of dataset.opinions || []) {
        const score = computeMatchScore(
          tokens,
          op.topic || op.opinion.slice(0, 60),
          `${op.opinion} ${op.authorName} ${op.wardLocality || ''}`
        );
        if (score > 0) {
          results.push({
            id: `op-${op.id}`,
            categoryKey: 'POLLS',
            categoryLabel: '🗣️ विचार',
            badgeClass: 'bg-indigo-100 text-indigo-900',
            title: op.topic || op.opinion.slice(0, 65),
            subtitle: `द्वारा: ${op.authorName}`,
            targetTab: 'polls',
            targetPollsSubTab: 'OPINIONS',
            score: score + 3,
          });
        }
      }
    }

    // 16. Assistance Requests & Volunteers
    if (isTabAllowed('assistance')) {
      for (const a of dataset.assistanceRequests || []) {
        const score = computeMatchScore(
          tokens,
          `${a.requesterName} ${a.assistanceType || ''}`,
          `${a.description || ''} ${a.wardLocality || ''} ${a.address || ''}`
        );
        if (score > 0) {
          results.push({
            id: `as-${a.id}`,
            categoryKey: 'MORE',
            categoryLabel: '🤲 सहायता',
            badgeClass: 'bg-emerald-100 text-emerald-900',
            title: `${a.requesterName} — ${a.assistanceType}`,
            subtitle: [a.wardLocality, a.description?.slice(0, 55)].filter(Boolean).join(' • '),
            targetTab: 'more',
            targetMoreSection: 'assistance',
            score: score + 4,
          });
        }
      }
    }
    if (isTabAllowed('volunteers')) {
      for (const v of dataset.volunteers || []) {
        const sevaText = Array.isArray(v.preferredSeva) ? v.preferredSeva.join(', ') : '';
        const score = computeMatchScore(
          tokens,
          v.fullName,
          `${sevaText} ${v.wardLocality || ''} ${v.availability || ''} ${v.pastExperience || ''}`
        );
        if (score > 0) {
          results.push({
            id: `vl-${v.id}`,
            categoryKey: 'MORE',
            categoryLabel: '🙋 समाजसेवी',
            badgeClass: 'bg-blue-100 text-blue-900',
            title: v.fullName,
            subtitle: [sevaText, v.wardLocality].filter(Boolean).join(' • '),
            targetTab: 'more',
            targetMoreSection: 'volunteers',
            score: score + 3,
          });
        }
      }
    }

    // 17. Sanstha Members (Membership)
    if (isTabAllowed('membership')) {
      for (const mem of dataset.sansthaMembers || []) {
        const score = computeMatchScore(
          tokens,
          `${mem.shopName || ''} ${mem.fullName || ''} ${mem.work || ''}`,
          `${mem.wardLocality || ''} ${mem.shopAddress || ''} ${mem.membershipNumber || ''}`
        );
        if (score > 0) {
          results.push({
            id: `mem-${mem.id}`,
            categoryKey: 'MEMBERSHIP',
            categoryLabel: '🪪 सदस्यता',
            badgeClass: 'bg-blue-100 text-blue-900',
            title: mem.shopName ? `${mem.shopName} (${mem.ownerName || mem.fullName})` : mem.fullName,
            subtitle: [mem.work, mem.wardLocality || mem.shopAddress].filter(Boolean).join(' • '),
            targetTab: 'membership',
            score: score + 3,
          });
        }
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, 40);
  }, [query, dataset, isAdmin, disabledSet]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const r of allMatches) {
      const existing = map.get(r.categoryKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(r.categoryKey, { label: r.categoryLabel, count: 1 });
      }
    }
    return Array.from(map.entries());
  }, [allMatches]);

  const visibleMatches = useMemo(() => {
    if (selectedCategoryFilter === 'ALL') return allMatches;
    return allMatches.filter((m) => m.categoryKey === selectedCategoryFilter);
  }, [allMatches, selectedCategoryFilter]);

  useEffect(() => {
    setSelectedCategoryFilter('ALL');
  }, [query]);

  // Hide for non-admins if admin disabled search bar
  if (!effectiveConfig.enabled && !isAdmin) {
    return null;
  }

  const sizeStyles =
    effectiveConfig.size === 'LARGE'
      ? { box: 'h-12 px-3.5 text-sm rounded-2xl', icon: 'w-4.5 h-4.5', clearBtn: 'p-1.5' }
      : effectiveConfig.size === 'MEDIUM'
      ? { box: 'h-10.5 px-3 text-xs sm:text-sm rounded-xl', icon: 'w-4 h-4', clearBtn: 'p-1' }
      : { box: 'h-9 px-2.5 text-xs rounded-xl', icon: 'w-3.5 h-3.5', clearBtn: 'p-1' };

  const widthClass =
    effectiveConfig.width === 'COMPACT'
      ? 'max-w-[300px]'
      : effectiveConfig.width === 'MEDIUM'
      ? 'max-w-[390px]'
      : 'w-full';

  const alignClass =
    effectiveConfig.align === 'LEFT'
      ? 'mr-auto'
      : effectiveConfig.align === 'RIGHT'
      ? 'ml-auto'
      : 'mx-auto';

  const theme = THEME_STYLES[effectiveConfig.theme] || THEME_STYLES.BLUE;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateConfig) return;
    setSavingConfig(true);
    try {
      await onUpdateConfig({
        ...draftConfig,
        placeholder:
          draftConfig.placeholder.trim() || DEFAULT_HOME_SEARCH_BAR_CONFIG.placeholder,
        updatedAt: new Date().toISOString(),
      });
      setIsEditingConfig(false);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2600);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetConfig = async () => {
    setDraftConfig({ ...DEFAULT_HOME_SEARCH_BAR_CONFIG });
    if (onUpdateConfig) {
      await onUpdateConfig({
        ...DEFAULT_HOME_SEARCH_BAR_CONFIG,
        updatedAt: new Date().toISOString(),
      });
    }
    setIsEditingConfig(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2600);
  };

  const handlePickResult = (item: GlobalSearchResultItem) => {
    setIsDropdownOpen(false);
    setQuery('');
    onSelectResult(item);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className={`w-full ${widthClass} ${alignClass}`}>
        <div className="flex items-center gap-1.5">
          {/* Compact Global Search Bar */}
          <div
            className={`flex-1 flex items-center gap-2 border transition-all ${sizeStyles.box} ${theme.wrapper} ${
              !effectiveConfig.enabled ? 'opacity-55 border-dashed border-rose-400' : ''
            }`}
          >
            <Search className={`${sizeStyles.icon} ${theme.icon} shrink-0`} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && visibleMatches.length > 0) {
                  e.preventDefault();
                  handlePickResult(visibleMatches[0]);
                }
              }}
              placeholder={effectiveConfig.placeholder}
              aria-label="संपूर्ण ऐप सर्च बार"
              className={`w-full bg-transparent outline-none font-medium truncate ${theme.input}`}
            />
            {query.trim() && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="खोज साफ करें"
                className={`${sizeStyles.clearBtn} rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/70 transition cursor-pointer shrink-0`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Voice Search Microphone Button */}
            <button
              type="button"
              onClick={handleToggleVoiceSearch}
              aria-label={isListening ? 'वॉइस सर्च बंद करें' : 'बोलकर खोजें (वॉइस सर्च)'}
              aria-pressed={isListening}
              title={
                isListening
                  ? 'सुनना बंद करें'
                  : 'बोलकर खोजें (हिंदी / English वॉइस सर्च)'
              }
              className={`relative ${sizeStyles.clearBtn} rounded-lg transition cursor-pointer shrink-0 flex items-center justify-center ${
                isListening
                  ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-300 animate-pulse'
                  : effectiveConfig.theme === 'DARK'
                    ? 'text-amber-400 hover:bg-slate-800 hover:text-amber-300'
                    : `${theme.icon} hover:bg-blue-50`
              }`}
            >
              {isListening ? (
                <MicOff className={sizeStyles.icon} />
              ) : (
                <Mic className={sizeStyles.icon} />
              )}
            </button>
          </div>

          {/* Admin Quick Adjust Button */}
          {isAdmin && onUpdateConfig && (
            <button
              type="button"
              onClick={() => setIsEditingConfig((prev) => !prev)}
              title="सर्च बार को अपने हिसाब से एडजस्ट करें (एडमिन)"
              className={`inline-flex items-center gap-1 px-2.5 rounded-xl border text-[11px] font-bold transition shrink-0 cursor-pointer ${
                effectiveConfig.size === 'LARGE'
                  ? 'h-12'
                  : effectiveConfig.size === 'MEDIUM'
                  ? 'h-10.5'
                  : 'h-9'
              } ${
                isEditingConfig
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden min-[360px]:inline">एडजस्ट</span>
            </button>
          )}
        </div>

        {/* Live Voice Listening Status Strip */}
        {isListening && (
          <div className="mt-1.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600" />
              </span>
              <span className="text-[11px] font-bold truncate">
                {interimTranscript
                  ? `सुना गया: "${interimTranscript}"`
                  : voiceLang === 'hi-IN'
                    ? 'सुन रहे हैं... बोलिए (अस्पताल, मंडी भाव, बस, पलम्बर, दुकान...)'
                    : 'Listening... Speak (hospital, mandi bhav, bus, plumber, shop...)'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextLang = voiceLang === 'hi-IN' ? 'en-IN' : 'hi-IN';
                  setVoiceLang(nextLang);
                  startVoiceSearch(nextLang);
                }}
                className="px-2 py-0.5 rounded-md bg-white border border-rose-200 text-[10px] font-extrabold text-rose-900 hover:bg-rose-100 transition cursor-pointer"
                title="आवाज़ की भाषा बदलें"
              >
                {voiceLang === 'hi-IN' ? 'हिंदी → EN' : 'EN → हिंदी'}
              </button>
              <button
                type="button"
                onClick={stopVoiceSearch}
                className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold transition cursor-pointer"
              >
                रोकें
              </button>
            </div>
          </div>
        )}

        {/* Friendly Inline Voice Error / Guidance Message */}
        {voiceMessage && !isListening && (
          <div
            className={`mt-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 ${
              voiceMessage.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <MicOff className="w-3.5 h-3.5 shrink-0" />
              <span>{voiceMessage.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setVoiceMessage(null)}
              aria-label="बंद करें"
              className="p-0.5 rounded hover:bg-black/5 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {!effectiveConfig.enabled && isAdmin && (
          <p className="text-[10px] font-bold text-rose-700 mt-1 px-1">
            🔴 यह सर्च बार अभी नागरिकों के लिए छुपा हुआ है (केवल एडमिन को दिख रहा है)
          </p>
        )}

        {savedBanner && isAdmin && (
          <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>सर्च बार सेटिंग स्थायी रूप से सेव हो गई!</span>
          </div>
        )}
      </div>

      {/* Live Whole-App Search Results Dropdown */}
      {isDropdownOpen && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700">
              {allMatches.length > 0
                ? `पूरी ऐप में ${allMatches.length} परिणाम मिले`
                : 'कोई परिणाम नहीं मिला'}
            </span>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(false)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              बंद करें ✕
            </button>
          </div>

          {categoryCounts.length > 1 && (
            <div className="flex items-center gap-1.5 px-2.5 py-2 border-b border-slate-100 overflow-x-auto no-scrollbar bg-white">
              <button
                type="button"
                onClick={() => setSelectedCategoryFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  selectedCategoryFilter === 'ALL'
                    ? 'bg-[#1e3a8a] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                सभी ({allMatches.length})
              </button>
              {categoryCounts.map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(key)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    selectedCategoryFilter === key
                      ? 'bg-[#1e3a8a] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {info.label} ({info.count})
                </button>
              ))}
            </div>
          )}

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
            {visibleMatches.length === 0 ? (
              <div className="p-5 text-center space-y-1.5">
                <Search className="w-6 h-6 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">
                  &quot;{query.trim()}&quot; से संबंधित कोई रिकॉर्ड नहीं मिला
                </p>
                <p className="text-[11px] text-slate-500">
                  दुकान का नाम, डॉक्टर, बस/ट्रेन, रक्त ग्रुप (O+, B+), मंडी फसल, समाचार या किसी सेक्शन का नाम लिखकर खोजें।
                </p>
              </div>
            ) : (
              visibleMatches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePickResult(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-blue-50/70 transition flex items-start justify-between gap-2.5 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${item.badgeClass}`}
                      >
                        {item.categoryLabel}
                      </span>
                      <span className="text-xs font-bold text-slate-900 break-words whitespace-pre-line leading-snug">
                        {item.title}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-[11px] text-slate-500 break-words leading-snug">{item.subtitle}</p>
                    )}
                    {item.meta && (
                      <p className="text-[10px] font-semibold text-blue-700">{item.meta}</p>
                    )}
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Admin Search Bar Adjustment Panel */}
      {isAdmin && isEditingConfig && onUpdateConfig && (
        <form
          onSubmit={handleSaveConfig}
          className="mt-2 p-3.5 rounded-2xl bg-white border-2 border-amber-400 shadow-lg space-y-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="font-black text-slate-900 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-amber-600" />
              <span>सर्च बार एडमिन सेटिंग (अपने हिसाब से एडजस्ट करें)</span>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingConfig(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Visibility Toggle */}
          <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-800">होम पेज पर सर्च बार स्थिति:</span>
            <button
              type="button"
              onClick={() => setDraftConfig((p) => ({ ...p, enabled: !p.enabled }))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-[11px] cursor-pointer transition ${
                draftConfig.enabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {draftConfig.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{draftConfig.enabled ? 'दिखाएं (सक्रिय)' : 'छुपाएं (निष्क्रिय)'}</span>
            </button>
          </div>

          {/* 2. Size (Height) */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">सर्च बार साइज (ऊंचाई):</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'COMPACT', label: 'छोटा (Compact)' },
                  { id: 'MEDIUM', label: 'मध्यम (Medium)' },
                  { id: 'LARGE', label: 'बड़ा (Large)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftConfig((p) => ({ ...p, size: opt.id }))}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    draftConfig.size === opt.id
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Width */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">चौड़ाई (Width):</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'FULL', label: 'पूरी चौड़ाई' },
                  { id: 'MEDIUM', label: 'मध्यम' },
                  { id: 'COMPACT', label: 'छोटा' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftConfig((p) => ({ ...p, width: opt.id }))}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    draftConfig.width === opt.id
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Alignment */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">एलाइनमेंट (स्थान):</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'LEFT', label: '⬅️ बाएँ' },
                  { id: 'CENTER', label: '↔️ बीच में' },
                  { id: 'RIGHT', label: '➡️ दाएँ' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftConfig((p) => ({ ...p, align: opt.id }))}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    draftConfig.align === opt.id
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Theme */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">रंग थीम:</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'BLUE', label: 'नीला' },
                  { id: 'ORANGE', label: 'केसरिया' },
                  { id: 'EMERALD', label: 'हरा' },
                  { id: 'DARK', label: 'डार्क' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftConfig((p) => ({ ...p, theme: opt.id }))}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    draftConfig.theme === opt.id
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Placeholder Text */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">
              सर्च बॉक्स में दिखने वाला टेक्स्ट (Placeholder):
            </label>
            <input
              type="text"
              value={draftConfig.placeholder}
              onChange={(e) => setDraftConfig((p) => ({ ...p, placeholder: e.target.value }))}
              className="w-full p-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:border-[#1e3a8a]"
              placeholder="पूरी ऐप में कुछ भी खोजें..."
            />
          </div>

          <p className="text-[10px] text-slate-500">
            नोट: सर्च बार को होम पेज पर ऊपर-नीचे शिफ्ट करने के लिए ऊपर दिए गए <strong>⬆️ ऊपर / ⬇️ नीचे</strong> बटन का उपयोग करें।
          </p>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={handleResetConfig}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>डिफ़ॉल्ट</span>
            </button>
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white font-black text-[11px] shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingConfig ? 'सेव हो रहा है...' : 'स्थायी सेव करें'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
