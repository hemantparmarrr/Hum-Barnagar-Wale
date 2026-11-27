import React, { useState, useRef, useEffect } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Layers,
  FolderPlus,
  Sparkles,
  PhoneCall,
  ExternalLink,
  Image as ImageIcon,
  Save,
  SlidersHorizontal,
  CheckCircle2,
  LayoutGrid,
  Share2,
  Copy,
  Link2,
  ChevronRight,
} from 'lucide-react';
import {
  SectionArchitectureConfig,
  CustomMainSection,
  CustomSubSection,
  CustomSubSectionItem,
  SectionOverrideMeta,
} from '../types';
import { sanitizeImageSrc, sanitizeUrl } from '../utils/security';
import { saveAdminSettingToFirestore } from '../firebase';
import { ListSeeMoreBar } from './ListSeeMoreBar';

export const DEFAULT_SECTION_ARCHITECTURE: SectionArchitectureConfig = {
  sectionOverrides: {},
  hiddenSubSections: [],
  hiddenHeaderNavIds: [],
  subSectionTitles: {},
  customMainSections: [],
  customSubSections: [],
  isCustomized: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

export interface BuiltInSubSectionDef {
  id: string;
  defaultTitle: string;
  description: string;
}

export const BUILT_IN_MAIN_SECTIONS_CATALOG: {
  id: string;
  defaultTitle: string;
  defaultNavLabel: string;
  defaultSubtitle: string;
  defaultBadgeText?: string;
  subSections: BuiltInSubSectionDef[];
}[] = [
  {
    id: 'home',
    defaultTitle: 'अपना बड़नगर, अपना परिवार',
    defaultNavLabel: 'होम',
    defaultSubtitle: 'नगर के समग्र विकास, नागरिक संवाद, आपातकालीन रक्तदान एवं पारदर्शी सामाजिक सहायता का आधिकारिक डिजिटल मंच।',
    defaultBadgeText: 'अपना बड़नगर, अपना परिवार — सेवा, सहयोग और समाधान',
    subSections: [
      { id: 'hero', defaultTitle: 'मुख्य स्वागत बैनर (अपना बड़नगर, अपना परिवार)', description: 'होम पेज का मुख्य हीरो बैनर, फोटो/वीडियो और स्वागत संदेश' },
      { id: 'stories', defaultTitle: 'नागरिक फोटो स्टोरी सेक्शन', description: 'नागरिकों व एडमिन द्वारा डाली गई फोटो स्टोरी' },
      { id: 'social_feed', defaultTitle: 'सोशल हलचल', description: 'नागरिक पोस्ट, फोटो/वीडियो, लाइक एवं कमेंट फीड' },
      { id: 'services_grid', defaultTitle: 'मुख्य नागरिक सेवाएँ (विभाग कार्ड्स ग्रिड)', description: 'बड़नगर की सभी प्रमुख नागरिक सेवाओं के आइकॉन कार्ड्स' },
    ],
  },
  {
    id: 'posts',
    defaultTitle: 'बड़नगर उपयोगी',
    defaultNavLabel: 'बड़नगर उपयोगी',
    defaultSubtitle: 'मुख्य नागरिक सेवाएँ एवं बड़नगर के सभी प्रमुख विभाग एक स्थान पर',
    defaultBadgeText: 'बड़नगर उपयोगी सेवाएँ',
    subSections: [
      { id: 'services_grid', defaultTitle: 'मुख्य नागरिक सेवाएँ (विभाग कार्ड्स)', description: 'बड़नगर के सभी प्रमुख विभागों व नागरिक सेवाओं के आइकॉन कार्ड्स' },
    ],
  },
  {
    id: 'rentals',
    defaultTitle: 'किराए पर उपलब्ध',
    defaultNavLabel: 'किराए पर उपलब्ध',
    defaultSubtitle: 'मकान, कमरा, फ्लैट, दुकान, टेंट, साउंड, वाहन व अन्य सामग्री — एक ही जगह पर स्थायी सूची',
    defaultBadgeText: 'बड़नगर किराया व प्रॉपर्टी सेवा',
    subSections: [],
  },
  {
    id: 'about-sanstha',
    defaultTitle: 'संस्था के बारे में जानकारी',
    defaultNavLabel: 'संस्था के बारे में',
    defaultSubtitle: 'हम बड़नगर वाले सामाजिक एवं जनसेवा संस्था का परिचय, उद्देश्य एवं सोशल मीडिया संचालन',
    defaultBadgeText: 'हम बड़नगर वाले — सामाजिक एवं जनसेवा संस्था',
    subSections: [
      { id: 'about_intro', defaultTitle: '“हम बड़नगर वाले” सामाजिक संस्था का परिचय एवं पृष्ठभूमि', description: 'संस्था का मुख्य परिचय और स्थापना का उद्देश्य' },
      { id: 'about_social', defaultTitle: 'सभी सोशल मीडिया प्लेटफॉर्म्स पर "हम बड़नगर वाले" संचालन', description: 'Facebook, Instagram, YouTube, WhatsApp व X चैनल विवरण' },
      { id: 'about_pillars', defaultTitle: 'संस्था के प्रमुख जनसेवा प्रकल्प एवं कार्यक्षेत्र', description: 'संस्था के 4 मुख्य आधार स्तंभ व प्रकल्प कार्ड्स' },
      { id: 'about_vision', defaultTitle: 'संस्था के उद्देश्य, संकल्प एवं नागरिक सेवाएं', description: 'संस्था के प्रमुख लक्ष्य और संकल्प बिंदु' },
      { id: 'about_appeal', defaultTitle: 'बड़नगर परिवार से जुड़ने का आह्वान एवं संपर्क सूत्र', description: 'नागरिक अपील, कार्यालय पता, हेल्पलाइन व ईमेल' },
    ],
  },
  {
    id: 'membership',
    defaultTitle: 'संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग)',
    defaultNavLabel: 'संस्था सदस्यता',
    defaultSubtitle: 'व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग का शुल्क सीधे संस्था के खाते में UPI / बारकोड के माध्यम से जमा होता है।',
    defaultBadgeText: 'हम बड़नगर वाले सामाजिक संस्था — आधिकारिक सदस्यता पोर्टल',
    subSections: [
      { id: 'membership_individual', defaultTitle: 'व्यक्तिगत सहयोग (Individual)', description: 'व्यक्तिगत सहयोग फॉर्म, शुल्क एवं कार्ड' },
      { id: 'membership_business', defaultTitle: 'व्यावसायिक सहयोग (Business)', description: 'दुकान/प्रतिष्ठान व्यावसायिक सहयोग फॉर्म एवं कार्ड' },
      { id: 'membership_rules', defaultTitle: 'संस्था सदस्यता के नियम एवं शर्तें', description: 'व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग के नियम पट्टी' },
      { id: 'membership_list', defaultTitle: 'पंजीकृत संस्था सदस्य सूची एवं एक्सेल रजिस्टर', description: 'संस्था से जुड़े सदस्यों की सार्वजनिक एवं एडमिन सूची' },
    ],
  },
  {
    id: 'newspapers',
    defaultTitle: '📰 बड़नगर अखबार (Barnagar Newspapers)',
    defaultNavLabel: 'बड़नगर अखबार',
    defaultSubtitle: 'बड़नगर नगर व तहसील के सभी प्रमुख दैनिक समाचार पत्रों, उनके बड़नगर पत्रकार/संवाददाता के नाम, कटिंग एवं ई-पेपर की लंबी लाइन वाली विशेष कतारें।',
    defaultBadgeText: 'बड़नगर डिजिटल प्रेस एवं दैनिक समाचार पत्र पटल',
    subSections: [
      { id: 'newspapers_header', defaultTitle: 'बड़नगर अखबार एवं पत्रकार परिचय बैनर', description: 'अखबार सेक्शन का मुख्य बैनर' },
      { id: 'newspapers_list', defaultTitle: 'दैनिक अखबार सेक्शन एवं ई-पेपर संस्करण सूची', description: 'सभी अखबारों की लंबी लाइनें और दैनिक कटिंग्स' },
    ],
  },
  {
    id: 'famous',
    defaultTitle: '✨ बड़नगर प्रसिद्ध (Barnagar Famous)',
    defaultNavLabel: 'बड़नगर प्रसिद्ध',
    defaultSubtitle: 'बड़नगर के प्रसिद्ध मंदिर, प्रसिद्ध खान-पान व फूड तथा बड़नगर का नाम रोशन करने वाले "बड़नगर के गौरव" — तीनों सेक्शन और उनकी प्रत्येक जानकारी की अलग-अलग लिंक उपलब्ध है।',
    defaultBadgeText: 'बड़नगर की गौरवशाली पहचान, आस्था, स्वाद एवं रत्न',
    subSections: [
      { id: 'famous_temples', defaultTitle: 'प्राचीन एवं प्रसिद्ध मंदिर (Temples)', description: 'बड़नगर के प्रमुख मंदिरों के दर्शन, इतिहास व आरती समय' },
      { id: 'famous_food', defaultTitle: 'प्रसिद्ध खान-पान व व्यंजन (Famous Food)', description: 'बड़नगर की प्रसिद्ध कचौरी, मिठाइयां व व्यंजन' },
      { id: 'famous_gaurav', defaultTitle: 'बड़नगर के गौरव (Barnagar Gaurav)', description: 'बड़नगर का नाम रोशन करने वाली महान विभूतियां व प्रतिभाएं' },
    ],
  },
  {
    id: 'transport',
    defaultTitle: 'वाहन समय सारणी (बस एवं ट्रेन)',
    defaultNavLabel: 'वाहन समय सारणी',
    defaultSubtitle:
      'बड़नगर से चलने वाली सभी बसों एवं ट्रेनों के प्रस्थान का समय, प्रकार (लोकल / फास्ट / स्लीपर) तथा कहाँ-कहाँ जाती हैं उसकी संपूर्ण रूट सूची',
    defaultBadgeText: 'बड़नगर यातायात सुविधा',
    subSections: [
      {
        id: 'transport_bus',
        defaultTitle: '1. बस समय सारणी (Bus Timetable)',
        description: 'बड़नगर से चलने वाली बसों का नाम, प्रस्थान का समय एवं रूट सूची',
      },
      {
        id: 'transport_train',
        defaultTitle: '2. ट्रेन समय सारणी (Train Timetable)',
        description: 'बड़नगर रेलवे स्टेशन की ट्रेनों का नाम, प्रस्थान का समय एवं स्टेशन सूची',
      },
      {
        id: 'transport_outstation_bus',
        defaultTitle: '3. बाहरी बस (अन्य शहरों से बड़नगर के लिए बस)',
        description: 'बड़नगर के लिए अन्य शहरों (उज्जैन, इंदौर, रतलाम, बदनावर आदि) से मिलने वाली बसें',
      },
    ],
  },
  {
    id: 'avashyakta',
    defaultTitle: 'आवश्यकता (पलम्बर, इलेक्ट्रिशियन, ड्राइवर व कारीगर)',
    defaultNavLabel: 'आवश्यकता',
    defaultSubtitle: 'बड़नगर में घरेलू व व्यवसायिक कार्यों हेतु सत्यापित पलम्बर, इलेक्ट्रिशियन, ड्राइवर, कारपेंटर, पेंटर, मैकेनिक एवं अन्य कारीगरों की सीधी प्रोफाइल, संपर्क सूत्र एवं नागरिक स्टार फीडबैक।',
    defaultBadgeText: 'दैनिक आवश्यकता एवं कुशल कारीगर सेवा केंद्र',
    subSections: [
      { id: 'avashyakta_categories', defaultTitle: 'कार्य / सेवा श्रेणी चुनें (पलम्बर, इलेक्ट्रिशियन, ड्राइवर आदि):', description: 'पलम्बर, इलेक्ट्रिशियन, ड्राइवर आदि श्रेणियों के बटन' },
      { id: 'avashyakta_workers', defaultTitle: 'पंजीकृत कारीगर एवं सेवा प्रदाता प्रोफाइल सूची', description: 'कारीगरों के कार्ड्स, संपर्क नंबर व अनुभव विवरण' },
    ],
  },
  {
    id: 'blood',
    defaultTitle: 'रक्तदान एवं आपातकालीन सेवा',
    defaultNavLabel: 'रक्तदान',
    defaultSubtitle: 'बड़नगर व आसपास के रक्तदाताओं से सीधा संपर्क एवं जीवनरक्षक आपातकालीन सहायता',
    subSections: [
      { id: 'blood_requests', defaultTitle: 'आपातकालीन रक्त आवश्यकता अपील (Blood Requests)', description: 'मरीजों के लिए तत्काल रक्त की आवश्यकता की सूची' },
      { id: 'blood_donors', defaultTitle: 'रक्तदाता सूची एवं ब्लड ग्रुप खोज (Blood Donors)', description: 'बड़नगर के रक्तदाताओं की सूची व नया रक्तदाता पंजीकरण' },
    ],
  },
  {
    id: 'complaints',
    defaultTitle: 'जनसमस्या समाधान पोर्टल',
    defaultNavLabel: 'जनसमस्या',
    defaultSubtitle: 'बड़नगर नगर पालिका क्षेत्र की समस्याओं का फोटो सहित पंजीकरण, ट्रैकिंग व स्थायी निराकरण रिकॉर्ड',
    defaultBadgeText: 'स्थायी रिकॉर्ड (कभी डिलीट नहीं होता)',
    subSections: [
      { id: 'complaints_form', defaultTitle: 'नई शिकायत दर्ज करें एवं टिकट स्थिति ट्रैक करें', description: 'शिकायत फॉर्म और टिकट नंबर खोज बॉक्स' },
      { id: 'complaints_feed', defaultTitle: 'सार्वजनिक जनसमस्या एवं समाधान सूची', description: 'नागरिकों द्वारा दर्ज शिकायतें और प्रशासनिक निराकरण' },
    ],
  },
  {
    id: 'sahyog',
    defaultTitle: 'जनसहयोग (Donation)',
    defaultNavLabel: 'जनसहयोग (Donation)',
    defaultSubtitle: 'सीधे अपने मोबाइल के UPI ऐप (PhonePe, Google Pay, Paytm) या QR कोड (बारकोड) स्कैन करके सहयोग करें',
    subSections: [
      { id: 'sahyog_campaigns', defaultTitle: 'सक्रिय जनसहयोग अभियान (Active Campaigns)', description: 'दान एवं सहयोग अभियानों के कार्ड्स व UPI भुगतान' },
      { id: 'sahyog_donors', defaultTitle: 'दानदाताओं की पारदर्शी सूची एवं डिजिटल रसीद', description: 'सहयोग करने वाले नागरिकों की सूची और रसीद डाउनलोड' },
    ],
  },
  {
    id: 'directory',
    defaultTitle: 'स्थानीय बाजार व व्यापार निर्देशिका',
    defaultNavLabel: 'बाजार',
    defaultSubtitle: 'बड़नगर के विश्वसनीय व्यापारी, दुकानदार एवं आवश्यक सेवाओं की सत्यापित सूची। हर प्रतिष्ठान को ⭐ स्टार रेटिंग और फीडबैक दें।',
    defaultBadgeText: 'बड़नगर व्यापार संघ एवं स्थानीय बाजार',
    subSections: [
      { id: 'directory_categories', defaultTitle: 'व्यापार एवं बाजार श्रेणी फिल्टर', description: 'दुकान व व्यापार की श्रेणियां' },
      { id: 'directory_listings', defaultTitle: 'पंजीकृत दुकानें एवं व्यावसायिक प्रतिष्ठान सूची', description: 'व्यापारिक प्रतिष्ठानों के कार्ड्स, फोटो व संपर्क' },
    ],
  },
  {
    id: 'contacts',
    defaultTitle: 'अस्पताल व आपातकालीन संपर्क निर्देशिका',
    defaultNavLabel: 'संपर्क',
    defaultSubtitle: 'बड़नगर, तहसील एवं जिला प्रशासन के सभी आवश्यक व आपातकालीन संपर्क नंबर',
    subSections: [
      { id: 'contacts_emergency', defaultTitle: 'आपातकालीन एवं शासकीय दूरभाष निर्देशिका', description: 'अस्पताल, थाना, नगर पालिका व विद्युत विभाग संपर्क' },
    ],
  },
  {
    id: 'news',
    defaultTitle: 'बड़नगर अपडेट',
    defaultNavLabel: 'बड़नगर अपडेट',
    defaultSubtitle: 'बड़नगर देव दर्शन, स्थानीय समाचार, नगर पालिका सूचनाएँ व लाइव बाज़ार भाव',
    subSections: [
      { id: 'news_dev_darshan', defaultTitle: '🛕 बड़नगर देव दर्शन', description: 'भगवान के पावन दर्शन फोटो, मंदिर का नाम, पता व स्वतः दिनांक' },
      { id: 'news_mandi', defaultTitle: '🌾 कृषि मंडी भाव', description: 'बड़नगर मंडी के दैनिक फसलों के न्यूनतम/अधिकतम भाव' },
      { id: 'news_city', defaultTitle: 'नगर समाचार', description: 'स्थानीय नगर समाचार एवं अपडेट' },
      { id: 'news_admin', defaultTitle: 'प्रशासनिक सूचनाएँ', description: 'नगर पालिका व प्रशासनिक सूचनाएं एवं आदेश' },
      { id: 'news_festivals', defaultTitle: 'मेले व उत्सव', description: 'धार्मिक आयोजन, मेले एवं स्थानीय उत्सव' },
      { id: 'news_live_market', defaultTitle: 'सोना-चांदी व शेयर बाज़ार (लाइव)', description: 'बड़नगर लाइव सोना-चांदी व शेयर बाज़ार भाव' },
    ],
  },
  {
    id: 'polls',
    defaultTitle: 'जनमत पोल (Civic Polls)',
    defaultNavLabel: 'पोल',
    defaultSubtitle: 'बड़नगर के विकास, सुविधाओं व नियमों पर नागरिकों के स्वतंत्र विचार, सुझाव एवं जनमत (दोनों सेक्शन की अलग-अलग लिंक उपलब्ध)',
    subSections: [
      { id: 'polls_voting', defaultTitle: 'जनमत पोल वोटिंग (Civic Polls)', description: 'सक्रिय जनमत पोल और प्रतिशत परिणाम' },
      { id: 'polls_opinions', defaultTitle: 'नागरिकों के खुले विचार एवं सुझाव मंच', description: 'नागरिकों द्वारा लिखे गए विचार व सुझाव' },
    ],
  },
  {
    id: 'more',
    defaultTitle: 'सामाजिक व सामुदायिक सेवाएं',
    defaultNavLabel: 'अन्य सेवाएँ',
    defaultSubtitle: 'जरूरतमंदों की सहायता, स्थानीय स्व-रोजगार, समाज सेवी पंजीकरण एवं खोया-पाया सहायता केंद्र',
    subSections: [
      { id: 'assistance', defaultTitle: 'सहायता मांगे (Social Assistance)', description: 'शिक्षा, चिकित्सा, आकस्मिक सहायता अनुरोध एवं खोया-पाया केंद्र' },
      { id: 'lost-found', defaultTitle: 'खोया-पाया केंद्र (सहायता मांगे का सब-सेक्शन)', description: 'गुमशुदा या मिली हुई वस्तुओं की सूचना' },
      { id: 'jobs', defaultTitle: 'स्व-रोजगार एवं कार्य (Local Jobs)', description: 'स्थानीय रोजगार और काम के अवसर' },
      { id: 'volunteers', defaultTitle: 'समाज सेवी बनें (Volunteers)', description: 'जनसेवा हेतु समाज सेवी पंजीकरण व सूची' },
    ],
  },
];

export function readStoredSectionArchitecture(): SectionArchitectureConfig {
  try {
    const raw = localStorage.getItem('bn_permanent_section_architecture');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const nextOverrides = { ...(parsed.sectionOverrides || {}) };
        const pOv = nextOverrides.posts;
        if (pOv && typeof pOv === 'object') {
          const t = String(pOv.title || '').trim();
          const n = String(pOv.navLabel || '').trim();
          if (t === 'पोस्ट' || t.includes('बड़नगर पोस्ट') || t.includes('अलग सेक्शन') || n === 'पोस्ट') {
            delete nextOverrides.posts;
          }
        }
        return {
          ...DEFAULT_SECTION_ARCHITECTURE,
          ...parsed,
          sectionOverrides: nextOverrides,
          hiddenSubSections: Array.isArray(parsed.hiddenSubSections) ? parsed.hiddenSubSections : [],
          hiddenHeaderNavIds: Array.isArray(parsed.hiddenHeaderNavIds)
            ? parsed.hiddenHeaderNavIds
            : [],
          subSectionTitles: parsed.subSectionTitles || {},
          customMainSections: Array.isArray(parsed.customMainSections)
            ? parsed.customMainSections
            : [],
          customSubSections: Array.isArray(parsed.customSubSections)
            ? parsed.customSubSections
            : [],
        };
      }
    }
  } catch {}
  return DEFAULT_SECTION_ARCHITECTURE;
}

export function broadcastAndPersistSectionArchitecture(
  nextArch: SectionArchitectureConfig
): Promise<void> {
  const nowMs = Date.now();
  const payload: SectionArchitectureConfig = {
    ...nextArch,
    isCustomized: true,
    updatedAt: new Date(nowMs).toISOString(),
  };

  try {
    localStorage.setItem('bn_permanent_section_architecture', JSON.stringify(payload));
    const locksRaw = localStorage.getItem('bn_admin_lock_timestamps');
    const locks = locksRaw ? JSON.parse(locksRaw) : {};
    locks.sectionArchitecture = nowMs;
    localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(locks));
  } catch {}

  try {
    window.dispatchEvent(
      new CustomEvent('bn-section-architecture-updated', { detail: payload })
    );
  } catch {}

  saveAdminSettingToFirestore(
    'sectionArchitecture',
    payload,
    payload.updatedBy || 'सुपर एडमिन',
    nowMs,
    true
  ).catch(() => {});

  return fetch('/api/settings/section-architecture', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
    .then(async (res) => {
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (json?.success && json.sectionArchitecture) {
        const confirmed: SectionArchitectureConfig = {
          ...payload,
          ...json.sectionArchitecture,
          isCustomized: true,
        };
        try {
          localStorage.setItem('bn_permanent_section_architecture', JSON.stringify(confirmed));
        } catch {}
        saveAdminSettingToFirestore(
          'sectionArchitecture',
          confirmed,
          confirmed.updatedBy || 'सुपर एडमिन',
          Date.now(),
          true
        ).catch(() => {});
      }
    })
    .catch(() => undefined);
}

/**
 * Universal hook for permanent Admin-editable section top headings, subtitles, and badges.
 * Automatically syncs with localStorage, server disk (/api/settings/section-architecture),
 * and SectionSubSectionsSuite in real time. Never reverts until Admin edits again.
 */
export function usePermanentSectionHeader(
  sectionId: string,
  defaults: {
    title: string;
    subtitle: string;
    badgeText?: string;
  }
) {
  const [arch, setArch] = useState<SectionArchitectureConfig>(() =>
    readStoredSectionArchitecture()
  );
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const handleArchUpdate = (e: Event) => {
      const customEv = e as CustomEvent<SectionArchitectureConfig>;
      if (customEv.detail && typeof customEv.detail === 'object') {
        setArch(customEv.detail);
      } else {
        setArch(readStoredSectionArchitecture());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'bn_permanent_section_architecture') {
        setArch(readStoredSectionArchitecture());
      }
    };
    window.addEventListener('bn-section-architecture-updated', handleArchUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('bn-section-architecture-updated', handleArchUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const override: SectionOverrideMeta = (arch.sectionOverrides || {})[sectionId] || {
    sectionId,
  };

  const title =
    override.title !== undefined && override.title.trim() !== ''
      ? override.title
      : defaults.title;
  const subtitle =
    override.subtitle !== undefined && override.subtitle.trim() !== ''
      ? override.subtitle
      : defaults.subtitle;
  const badgeText =
    override.badgeText !== undefined && override.badgeText.trim() !== ''
      ? override.badgeText
      : defaults.badgeText || '';

  const getSubSectionTitle = (subId: string, fallbackTitle: string) => {
    const customSubTitle = (arch.subSectionTitles || {})[subId];
    return customSubTitle && customSubTitle.trim() !== '' ? customSubTitle : fallbackTitle;
  };

  const saveHeader = async (next: {
    title: string;
    subtitle: string;
    badgeText?: string;
  }) => {
    const latest = readStoredSectionArchitecture();
    const existingOverride = (latest.sectionOverrides || {})[sectionId] || { sectionId };
    const updatedOverride: SectionOverrideMeta = {
      ...existingOverride,
      sectionId,
      title: next.title.trim() || defaults.title,
      subtitle: next.subtitle.trim() || defaults.subtitle,
      ...(next.badgeText !== undefined
        ? { badgeText: next.badgeText.trim() || defaults.badgeText || '' }
        : {}),
    };
    const nextArch: SectionArchitectureConfig = {
      ...latest,
      sectionOverrides: {
        ...(latest.sectionOverrides || {}),
        [sectionId]: updatedOverride,
      },
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    setArch(nextArch);
    setIsEditing(false);
    await broadcastAndPersistSectionArchitecture(nextArch);
  };

  return {
    title,
    subtitle,
    badgeText,
    isEditing,
    setIsEditing,
    saveHeader,
    getSubSectionTitle,
  };
}

export const SectionHeaderEditButton: React.FC<{
  isEditing: boolean;
  onToggle: () => void;
  variant?: 'dark' | 'light';
}> = ({ isEditing, onToggle, variant = 'dark' }) => {
  if (variant === 'light') {
    return (
      <button
        type="button"
        onClick={onToggle}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border transition cursor-pointer shrink-0 ${
          isEditing
            ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
            : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300 shadow-2xs'
        }`}
        title="ऊपर लिखी सेक्शन हेडिंग व विवरण एडिट करें (स्थायी रूप से सेव होगा)"
      >
        <Edit3 className="w-3.5 h-3.5 text-orange-700" />
        <span>{isEditing ? '✕ हेडिंग एडिट बंद करें' : '✏️ हेडिंग एडिट करें (Admin)'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer shrink-0 ${
        isEditing
          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
          : 'bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border-amber-300/50'
      }`}
      title="ऊपर लिखी सेक्शन हेडिंग व विवरण एडिट करें (स्थायी रूप से सेव होगा)"
    >
      <Edit3 className="w-3.5 h-3.5" />
      <span>{isEditing ? '✕ हेडिंग एडिट बंद करें' : '✏️ हेडिंग एडिट करें (Admin)'}</span>
    </button>
  );
};

export const InlineSectionHeaderEditor: React.FC<{
  initialTitle: string;
  initialSubtitle: string;
  initialBadgeText?: string;
  hasBadge?: boolean;
  onSave: (data: { title: string; subtitle: string; badgeText?: string }) => Promise<void> | void;
  onCancel: () => void;
}> = ({
  initialTitle,
  initialSubtitle,
  initialBadgeText = '',
  hasBadge = false,
  onSave,
  onCancel,
}) => {
  const [titleVal, setTitleVal] = useState(initialTitle);
  const [subtitleVal, setSubtitleVal] = useState(initialSubtitle);
  const [badgeVal, setBadgeVal] = useState(initialBadgeText);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitleVal(initialTitle);
    setSubtitleVal(initialSubtitle);
    setBadgeVal(initialBadgeText);
  }, [initialTitle, initialSubtitle, initialBadgeText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleVal.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: titleVal.trim(),
        subtitle: subtitleVal.trim(),
        ...(hasBadge ? { badgeText: badgeVal.trim() } : {}),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 p-4 rounded-2xl bg-slate-900/95 border-2 border-amber-400 text-white space-y-3 shadow-xl text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2.5">
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs sm:text-sm font-black text-amber-300">
            सेक्शन की मुख्य हेडिंग एवं विवरण एडिट करें (स्थायी सेव — Super Admin)
          </span>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
          🔒 स्थायी लॉक: जब तक एडमिन दोबारा एडिट न करे, यही हेडिंग रहेगी
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {hasBadge && (
          <div>
            <label className="block text-[11px] font-bold text-amber-200 mb-1">
              ऊपरी बैज / टैगलाइन पंक्ति (Top Badge Text):
            </label>
            <input
              type="text"
              value={badgeVal}
              onChange={(e) => setBadgeVal(e.target.value)}
              placeholder="ऊपरी टैगलाइन या बैज टेक्स्ट लिखें..."
              className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold border border-amber-300 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-amber-200 mb-1">
            सेक्शन की मुख्य हेडिंग (Main Heading) *
          </label>
          <input
            type="text"
            required
            value={titleVal}
            onChange={(e) => setTitleVal(e.target.value)}
            placeholder="सेक्शन की मुख्य हेडिंग लिखें..."
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-sm font-black border border-amber-300 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-amber-200 mb-1">
            हेडिंग के नीचे का उप-शीर्षक / विवरण (Subtitle / Description):
          </label>
          <textarea
            rows={2}
            value={subtitleVal}
            onChange={(e) => setSubtitleVal(e.target.value)}
            placeholder="सेक्शन का विवरण लिखें..."
            className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-medium border border-amber-300 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold cursor-pointer"
        >
          रद्द करें
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'सेव हो रहा है...' : '💾 हेडिंग स्थायी रूप से सेव करें'}</span>
        </button>
      </div>
    </form>
  );
};

const ACCENT_THEMES: Record<
  string,
  {
    bg: string;
    border: string;
    badge: string;
    heading: string;
    btn: string;
  }
> = {
  blue: {
    bg: 'bg-blue-50/60',
    border: 'border-blue-200',
    badge: 'bg-blue-100 text-blue-900 border-blue-300',
    heading: 'text-[#1e3a8a]',
    btn: 'bg-[#1e3a8a] hover:bg-blue-900 text-white',
  },
  orange: {
    bg: 'bg-orange-50/60',
    border: 'border-orange-200',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    heading: 'text-orange-900',
    btn: 'bg-orange-600 hover:bg-orange-700 text-white',
  },
  emerald: {
    bg: 'bg-emerald-50/60',
    border: 'border-emerald-200',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    heading: 'text-emerald-900',
    btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  amber: {
    bg: 'bg-amber-50/60',
    border: 'border-amber-200',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    heading: 'text-amber-900',
    btn: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  purple: {
    bg: 'bg-purple-50/60',
    border: 'border-purple-200',
    badge: 'bg-purple-100 text-purple-900 border-purple-300',
    heading: 'text-purple-900',
    btn: 'bg-purple-600 hover:bg-purple-700 text-white',
  },
  rose: {
    bg: 'bg-rose-50/60',
    border: 'border-rose-200',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    heading: 'text-rose-900',
    btn: 'bg-rose-600 hover:bg-rose-700 text-white',
  },
  indigo: {
    bg: 'bg-indigo-50/60',
    border: 'border-indigo-200',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    heading: 'text-indigo-900',
    btn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  teal: {
    bg: 'bg-teal-50/60',
    border: 'border-teal-200',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
    heading: 'text-teal-900',
    btn: 'bg-teal-600 hover:bg-teal-700 text-white',
  },
};

function compressSubSectionImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

interface SectionAdminControlSuiteProps {
  sectionId: string;
  isAdmin: boolean;
  architecture: SectionArchitectureConfig;
  disabledSections: string[];
  onUpdateArchitecture: (next: SectionArchitectureConfig) => Promise<void> | void;
  onToggleMainSectionDisabled: (sectionId: string) => Promise<void> | void;
  onNavigateSection?: (sectionId: string) => void;
  position: 'TOP' | 'BOTTOM';
  selectedSubSectionId?: string;
  onSelectSubSection?: (subSecId: string | undefined) => void;
  onMarkDeleted?: (...ids: (string | undefined)[]) => void;
}

export const SectionSubSectionsSuite: React.FC<SectionAdminControlSuiteProps> = ({
  sectionId,
  isAdmin,
  architecture,
  disabledSections,
  onUpdateArchitecture,
  onToggleMainSectionDisabled,
  onNavigateSection,
  position,
  selectedSubSectionId,
  onSelectSubSection,
  onMarkDeleted,
}) => {
  const [showSectionEditModal, setShowSectionEditModal] = useState(false);
  const [showAddSubSectionModal, setShowAddSubSectionModal] = useState(false);
  const [showCreateMainSectionModal, setShowCreateMainSectionModal] = useState(false);
  const [editingSubSection, setEditingSubSection] = useState<CustomSubSection | null>(null);
  const [addingItemToSubSecId, setAddingItemToSubSecId] = useState<string | null>(null);
  const [editingItemInfo, setEditingItemInfo] = useState<{
    subSecId: string;
    item: CustomSubSectionItem;
  } | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [openedSubSecId, setOpenedSubSecId] = useState<string | null>(
    selectedSubSectionId || null
  );
  const [subSecItemsLimit, setSubSecItemsLimit] = useState<number>(12);
  const [copiedSubSecLinkId, setCopiedSubSecLinkId] = useState<string | null>(null);

  useEffect(() => {
    setSubSecItemsLimit(12);
  }, [openedSubSecId]);
  const [createdSubSecShareInfo, setCreatedSubSecShareInfo] = useState<{
    id: string;
    title: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (selectedSubSectionId) {
      setOpenedSubSecId(selectedSubSectionId);
    } else {
      try {
        const params = new URLSearchParams(window.location.search);
        const subParam = (params.get('sub') || '').trim();
        if (subParam) {
          setOpenedSubSecId(subParam);
          return;
        }
        const parts = window.location.pathname
          .replace(/^\/+|\/+$/g, '')
          .split('/')
          .filter(Boolean)
          .map((p) => decodeURIComponent(p));
        const subIdx = parts.findIndex((p) => p.toLowerCase() === 'sub');
        if (subIdx >= 0 && parts[subIdx + 1]) {
          setOpenedSubSecId(parts[subIdx + 1]);
          return;
        }
      } catch {}
    }
  }, [selectedSubSectionId, sectionId]);

  const getSubSectionShareUrl = (subSecId: string) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://humbarnagarwale.ai.studio';
    const baseSec = sectionId === 'home' ? 'home' : sectionId;
    return `${origin}/${encodeURIComponent(baseSec)}/sub/${encodeURIComponent(subSecId)}`;
  };

  const handleOpenSubSectionDetail = (subSecId: string) => {
    setOpenedSubSecId(subSecId);
    if (onSelectSubSection) {
      onSelectSubSection(subSecId);
    } else {
      try {
        const baseSec = sectionId === 'home' ? 'home' : sectionId;
        const targetPath = `/${encodeURIComponent(baseSec)}/sub/${encodeURIComponent(subSecId)}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState({ section: sectionId, sub: subSecId }, '', targetPath);
        }
      } catch {}
    }
  };

  const handleCloseSubSectionDetail = () => {
    setOpenedSubSecId(null);
    if (onSelectSubSection) {
      onSelectSubSection(undefined);
    } else {
      try {
        const baseSec = sectionId === 'home' ? '' : `/${encodeURIComponent(sectionId)}`;
        window.history.pushState({ section: sectionId }, '', baseSec || '/');
      } catch {}
    }
  };

  const handleCopySubSectionLink = async (subSec: CustomSubSection, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const url = getSubSectionShareUrl(subSec.id);
    const shareText = `📌 ${subSec.title} (${effectiveTitle} — हम बड़नगर वाले)\n${
      subSec.subtitle ? `${subSec.subtitle}\n` : ''
    }🔗 सीधी लिंक: ${url}`;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSubSecLinkId(subSec.id);
    setTimeout(() => setCopiedSubSecLinkId(null), 2500);
  };

  const handleShareSubSectionLink = async (subSec: CustomSubSection, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const url = getSubSectionShareUrl(subSec.id);
    const shareTitle = `${subSec.title} — ${effectiveTitle} | हम बड़नगर वाले`;
    const shareText = `📌 ${subSec.title} (${effectiveTitle} — हम बड़नगर वाले)\n${
      subSec.subtitle ? `${subSec.subtitle}\n` : ''
    }पूरी जानकारी देखने के लिए नीचे दी गई लिंक खोलें:`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url,
        });
        return;
      } catch {}
    }
    await handleCopySubSectionLink(subSec);
  };

  const builtInCatalogEntry = BUILT_IN_MAIN_SECTIONS_CATALOG.find((s) => s.id === sectionId);
  const customMainEntry = (architecture.customMainSections || []).find((s) => s.id === sectionId);
  const override: SectionOverrideMeta = (architecture.sectionOverrides || {})[sectionId] || {
    sectionId,
  };

  const effectiveTitle =
    override.title ||
    customMainEntry?.title ||
    builtInCatalogEntry?.defaultTitle ||
    sectionId;
  const effectiveNavLabel =
    override.navLabel ||
    customMainEntry?.navLabel ||
    builtInCatalogEntry?.defaultNavLabel ||
    effectiveTitle;
  const effectiveSubtitle =
    override.subtitle !== undefined
      ? override.subtitle
      : customMainEntry?.subtitle || builtInCatalogEntry?.defaultSubtitle || '';
  const effectiveBadgeText =
    override.badgeText !== undefined
      ? override.badgeText
      : builtInCatalogEntry?.defaultBadgeText || '';
  const effectiveNotice = override.bannerNotice || '';

  const isMainSectionHidden =
    (disabledSections || []).includes(sectionId) ||
    Boolean(override.isHidden) ||
    Boolean(customMainEntry?.isHidden);

  // Edit Section Form State
  const [secTitleInput, setSecTitleInput] = useState(effectiveTitle);
  const [secNavLabelInput, setSecNavLabelInput] = useState(effectiveNavLabel);
  const [secSubtitleInput, setSecSubtitleInput] = useState(effectiveSubtitle);
  const [secBadgeInput, setSecBadgeInput] = useState(effectiveBadgeText);
  const [secNoticeInput, setSecNoticeInput] = useState(effectiveNotice);
  const [subSecTitleDrafts, setSubSecTitleDrafts] = useState<Record<string, string>>(() => ({
    ...(architecture.subSectionTitles || {}),
  }));

  // New / Edit Sub-Section Form State
  const [subTitle, setSubTitle] = useState('');
  const [subSubtitle, setSubSubtitle] = useState('');
  const [subContent, setSubContent] = useState('');
  const [subPosition, setSubPosition] = useState<'TOP' | 'BOTTOM'>('TOP');
  const [subAccent, setSubAccent] = useState<CustomSubSection['accentColor']>('blue');

  // New / Edit Sub-Section Item Form State
  const [itemTitle, setItemTitle] = useState('');
  const [itemSubtitle, setItemSubtitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPhone, setItemPhone] = useState('');
  const [itemLinkUrl, setItemLinkUrl] = useState('');
  const [itemLinkLabel, setItemLinkLabel] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [previewImageModal, setPreviewImageModal] = useState<{
    src: string;
    title: string;
    description?: string;
  } | null>(null);
  const itemFileRef = useRef<HTMLInputElement | null>(null);

  // New Main Section Form State
  const [newMainTitle, setNewMainTitle] = useState('');
  const [newMainNavLabel, setNewMainNavLabel] = useState('');
  const [newMainSubtitle, setNewMainSubtitle] = useState('');
  const [newMainDesc, setNewMainDesc] = useState('');
  const [newMainAccent, setNewMainAccent] = useState<CustomMainSection['accentColor']>('blue');
  const [newMainShowGrid, setNewMainShowGrid] = useState(true);
  const [newMainShowNav, setNewMainShowNav] = useState(true);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const allSubSectionsForThisSection = (architecture.customSubSections || [])
    .filter((ss) => ss.parentSectionId === sectionId && (ss.position || 'BOTTOM') === position)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const visibleSubSections = isAdmin
    ? allSubSectionsForThisSection
    : allSubSectionsForThisSection.filter(
        (ss) => !ss.isHidden && !(architecture.hiddenSubSections || []).includes(ss.id)
      );

  const handleOpenEditSection = () => {
    setSecTitleInput(effectiveTitle);
    setSecNavLabelInput(effectiveNavLabel);
    setSecSubtitleInput(effectiveSubtitle);
    setSecBadgeInput(effectiveBadgeText);
    setSecNoticeInput(effectiveNotice);
    setSubSecTitleDrafts({ ...(architecture.subSectionTitles || {}) });
    setShowSectionEditModal(true);
  };

  const handleSaveSectionOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextOverrides: Record<string, SectionOverrideMeta> = {
      ...(architecture.sectionOverrides || {}),
      [sectionId]: {
        ...(architecture.sectionOverrides?.[sectionId] || { sectionId }),
        sectionId,
        title: secTitleInput.trim() || effectiveTitle,
        navLabel: secNavLabelInput.trim() || secTitleInput.trim() || effectiveNavLabel,
        subtitle: secSubtitleInput.trim(),
        badgeText: secBadgeInput.trim(),
        bannerNotice: secNoticeInput.trim(),
      },
    };

    let nextCustomMains = [...(architecture.customMainSections || [])];
    if (customMainEntry) {
      nextCustomMains = nextCustomMains.map((m) =>
        m.id === sectionId
          ? {
              ...m,
              title: secTitleInput.trim() || m.title,
              navLabel: secNavLabelInput.trim() || secTitleInput.trim() || m.navLabel,
              subtitle: secSubtitleInput.trim(),
              updatedAt: new Date().toISOString(),
            }
          : m
      );
    }

    const nextArch: SectionArchitectureConfig = {
      ...architecture,
      sectionOverrides: nextOverrides,
      subSectionTitles: {
        ...(architecture.subSectionTitles || {}),
        ...subSecTitleDrafts,
      },
      customMainSections: nextCustomMains,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    await onUpdateArchitecture(nextArch);
    try {
      window.dispatchEvent(
        new CustomEvent('bn-section-architecture-updated', { detail: nextArch })
      );
    } catch {}
    setShowSectionEditModal(false);
    showToast('✅ सेक्शन की मुख्य हेडिंग एवं सब-सेक्शन बदलाव स्थायी रूप से सुरक्षित कर दिए गए हैं!');
  };

  const orderedBuiltInSubSections = React.useMemo(() => {
    if (!builtInCatalogEntry || !Array.isArray(builtInCatalogEntry.subSections)) return [];
    const savedOrder = (architecture.subSectionOrder || {})[sectionId];
    if (!Array.isArray(savedOrder) || savedOrder.length === 0) {
      return builtInCatalogEntry.subSections;
    }
    const orderIdx = new Map<string, number>();
    savedOrder.forEach((id, idx) => orderIdx.set(id, idx));
    return [...builtInCatalogEntry.subSections].sort((a, b) => {
      const idxA = orderIdx.has(a.id) ? orderIdx.get(a.id)! : 999;
      const idxB = orderIdx.has(b.id) ? orderIdx.get(b.id)! : 999;
      return idxA - idxB;
    });
  }, [builtInCatalogEntry, architecture.subSectionOrder, sectionId]);

  const handleMoveBuiltInSubSection = async (subId: string, dir: 'UP' | 'DOWN') => {
    if (!orderedBuiltInSubSections.length) return;
    const currentIds = orderedBuiltInSubSections.map((s) => s.id);
    const idx = currentIds.indexOf(subId);
    if (idx === -1) return;
    const targetIdx = dir === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentIds.length) return;
    [currentIds[idx], currentIds[targetIdx]] = [currentIds[targetIdx], currentIds[idx]];
    const nextArch: SectionArchitectureConfig = {
      ...architecture,
      subSectionOrder: {
        ...(architecture.subSectionOrder || {}),
        [sectionId]: currentIds,
      },
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    await onUpdateArchitecture(nextArch);
    try {
      window.dispatchEvent(
        new CustomEvent('bn-section-architecture-updated', { detail: nextArch })
      );
    } catch {}
    showToast(
      dir === 'UP'
        ? '⬆️ अंदर के सेक्शन का क्रम ऊपर कर दिया गया है!'
        : '⬇️ अंदर के सेक्शन का क्रम नीचे कर दिया गया है!'
    );
  };

  const handleToggleBuiltInSubSectionHidden = async (subId: string) => {
    const currentHidden = architecture.hiddenSubSections || [];
    const exists = currentHidden.includes(subId);
    const nextHidden = exists
      ? currentHidden.filter((id) => id !== subId)
      : [...currentHidden, subId];
    await onUpdateArchitecture({
      ...architecture,
      hiddenSubSections: nextHidden,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
    showToast(
      exists
        ? '🟢 अंदरूनी सेक्शन अब नागरिकों के लिए सक्रिय (Un-hide) कर दिया गया है।'
        : '🔴 अंदरूनी सेक्शन नागरिकों से हाईड (छुपाया) कर दिया गया है।'
    );
  };

  const handleSaveSubSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim()) return;
    const existingList = [...(architecture.customSubSections || [])];

    if (editingSubSection) {
      const updatedList = existingList.map((ss) =>
        ss.id === editingSubSection.id
          ? {
              ...ss,
              title: subTitle.trim(),
              subtitle: subSubtitle.trim(),
              content: subContent.trim(),
              position: subPosition,
              accentColor: subAccent,
              updatedAt: new Date().toISOString(),
            }
          : ss
      );
      await onUpdateArchitecture({
        ...architecture,
        customSubSections: updatedList,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      });
      setEditingSubSection(null);
      setShowAddSubSectionModal(false);
      showToast('✅ सब-सेक्शन सफलतापूर्वक अपडेट कर दिया गया है!');
      return;
    }

    const newSubSec: CustomSubSection = {
      id: `subsec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      parentSectionId: sectionId,
      title: subTitle.trim(),
      subtitle: subSubtitle.trim(),
      content: subContent.trim(),
      position: subPosition,
      accentColor: subAccent,
      isHidden: false,
      order: existingList.filter((s) => s.parentSectionId === sectionId).length,
      items: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await onUpdateArchitecture({
      ...architecture,
      customSubSections: [...existingList, newSubSec],
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
    const newShareUrl = getSubSectionShareUrl(newSubSec.id);
    setCreatedSubSecShareInfo({
      id: newSubSec.id,
      title: newSubSec.title,
      url: newShareUrl,
    });
    setSubTitle('');
    setSubSubtitle('');
    setSubContent('');
    setShowAddSubSectionModal(false);
    showToast('✅ नया सब-सेक्शन सफलतापूर्वक बन गया है और इसकी अलग लिंक तैयार है!');
  };

  const handleToggleCustomSubSectionHidden = async (subSecId: string) => {
    const updatedList = (architecture.customSubSections || []).map((ss) =>
      ss.id === subSecId ? { ...ss, isHidden: !ss.isHidden, updatedAt: new Date().toISOString() } : ss
    );
    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedList,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMoveCustomSubSection = async (subSecId: string, dir: 'UP' | 'DOWN') => {
    const sameBucket = [...allSubSectionsForThisSection];
    const idx = sameBucket.findIndex((s) => s.id === subSecId);
    if (idx === -1) return;
    const targetIdx = dir === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sameBucket.length) return;
    [sameBucket[idx], sameBucket[targetIdx]] = [sameBucket[targetIdx], sameBucket[idx]];
    const orderMap = new Map<string, number>();
    sameBucket.forEach((s, i) => orderMap.set(s.id, i));

    const updatedAll = (architecture.customSubSections || []).map((s) =>
      orderMap.has(s.id) ? { ...s, order: orderMap.get(s.id)! } : s
    );
    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedAll,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteCustomSubSection = async (subSecId: string) => {
    if (!isAdmin) return;
    if (onMarkDeleted) {
      onMarkDeleted(subSecId);
    }
    if (openedSubSecId === subSecId) {
      handleCloseSubSectionDetail();
    }
    const updatedList = (architecture.customSubSections || []).filter((ss) => ss.id !== subSecId);
    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedList,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
    showToast('🗑️ सब-सेक्शन हटाया गया।');
  };

  const handleSaveSubSectionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSubId = editingItemInfo ? editingItemInfo.subSecId : addingItemToSubSecId;
    if (!targetSubId || !itemTitle.trim()) return;

    const updatedList = (architecture.customSubSections || []).map((ss) => {
      if (ss.id !== targetSubId) return ss;
      if (editingItemInfo) {
        return {
          ...ss,
          items: (ss.items || []).map((it) =>
            it.id === editingItemInfo.item.id
              ? {
                  ...it,
                  title: itemTitle.trim(),
                  subtitle: itemSubtitle.trim(),
                  description: itemDesc.trim(),
                  contactPhone: itemPhone.trim(),
                  linkUrl: itemLinkUrl.trim(),
                  linkLabel: itemLinkLabel.trim(),
                  imageUrl: itemImageUrl.trim(),
                }
              : it
          ),
          updatedAt: new Date().toISOString(),
        };
      } else {
        const newItem: CustomSubSectionItem = {
          id: `ssitem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          title: itemTitle.trim(),
          subtitle: itemSubtitle.trim(),
          description: itemDesc.trim(),
          contactPhone: itemPhone.trim(),
          linkUrl: itemLinkUrl.trim(),
          linkLabel: itemLinkLabel.trim(),
          imageUrl: itemImageUrl.trim(),
          isHidden: false,
          createdAt: new Date().toISOString(),
        };
        return {
          ...ss,
          items: [...(ss.items || []), newItem],
          updatedAt: new Date().toISOString(),
        };
      }
    });

    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedList,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });

    setAddingItemToSubSecId(null);
    setEditingItemInfo(null);
    setItemTitle('');
    setItemSubtitle('');
    setItemDesc('');
    setItemPhone('');
    setItemLinkUrl('');
    setItemLinkLabel('');
    setItemImageUrl('');
    showToast('✅ सब-सेक्शन कार्ड/जानकारी सुरक्षित कर दी गई है!');
  };

  const handleToggleItemHidden = async (subSecId: string, itemId: string) => {
    const updatedList = (architecture.customSubSections || []).map((ss) => {
      if (ss.id !== subSecId) return ss;
      return {
        ...ss,
        items: (ss.items || []).map((it) =>
          it.id === itemId ? { ...it, isHidden: !it.isHidden } : it
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedList,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteSubSectionItem = async (subSecId: string, itemId: string) => {
    if (!isAdmin) return;
    if (onMarkDeleted) {
      onMarkDeleted(itemId);
    }
    const updatedList = (architecture.customSubSections || []).map((ss) => {
      if (ss.id !== subSecId) return ss;
      return {
        ...ss,
        items: (ss.items || []).filter((it) => it.id !== itemId),
        updatedAt: new Date().toISOString(),
      };
    });
    await onUpdateArchitecture({
      ...architecture,
      customSubSections: updatedList,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCreateMainSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMainTitle.trim()) return;
    const newSecId = `custom-${Date.now()}`;
    const newMain: CustomMainSection = {
      id: newSecId,
      title: newMainTitle.trim(),
      navLabel: newMainNavLabel.trim() || newMainTitle.trim(),
      subtitle: newMainSubtitle.trim(),
      description: newMainDesc.trim(),
      accentColor: newMainAccent,
      showInHomeGrid: newMainShowGrid,
      showInHeaderNav: newMainShowNav,
      isHidden: false,
      order: (architecture.customMainSections || []).length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextSubSections = [...(architecture.customSubSections || [])];
    if (newMainDesc.trim()) {
      nextSubSections.push({
        id: `subsec-init-${Date.now()}`,
        parentSectionId: newSecId,
        title: `${newMainTitle.trim()} — मुख्य जानकारी`,
        subtitle: newMainSubtitle.trim(),
        content: newMainDesc.trim(),
        position: 'TOP',
        accentColor: newMainAccent,
        isHidden: false,
        order: 0,
        items: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    await onUpdateArchitecture({
      ...architecture,
      customMainSections: [...(architecture.customMainSections || []), newMain],
      customSubSections: nextSubSections,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    });

    setNewMainTitle('');
    setNewMainNavLabel('');
    setNewMainSubtitle('');
    setNewMainDesc('');
    setShowCreateMainSectionModal(false);
    showToast(`✅ नया मुख्य सेक्शन "${newMain.title}" सफलतापूर्वक बना दिया गया है!`);
    if (onNavigateSection) {
      onNavigateSection(newSecId);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Admin Control Bar (Only rendered at position === 'TOP' when isAdmin is true) */}
      {isAdmin && position === 'TOP' && (
        <div className="bg-gradient-to-r from-amber-50 via-orange-50/80 to-amber-50 border-2 border-amber-300 rounded-2xl p-3 sm:p-4 shadow-2xs space-y-2.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-black text-slate-900">
                    एडमिन सेक्शन नियंत्रण: {effectiveTitle}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                      isMainSectionHidden
                        ? 'bg-rose-600 text-white border-rose-700'
                        : 'bg-emerald-600 text-white border-emerald-700'
                    }`}
                  >
                    {isMainSectionHidden
                      ? '🔴 यह सेक्शन जनता से हाईड (Hidden) है'
                      : '🟢 सार्वजनिक रूप से सक्रिय (Visible)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  यहाँ से आप इस सेक्शन या इसके अंदर के किसी भी सब-सेक्शन को एडिट कर सकते हैं, हाईड/अनहाईड कर सकते हैं, अथवा नया सेक्शन/सब-सेक्शन बना सकते हैं।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenEditSection}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>✏️ सेक्शन व अंदर के सेक्शन एडिट/हाईड करें</span>
              </button>

              {sectionId !== 'home' && (
                <button
                  type="button"
                  onClick={() => onToggleMainSectionDisabled(sectionId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shadow-2xs transition cursor-pointer ${
                    isMainSectionHidden
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {isMainSectionHidden ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>👁️ सेक्शन अनहाईड (Show) करें</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>🙈 सेक्शन हाईड (Hide) करें</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setEditingSubSection(null);
                  setSubTitle('');
                  setSubSubtitle('');
                  setSubContent('');
                  setSubPosition('TOP');
                  setSubAccent('blue');
                  setShowAddSubSectionModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>➕ अंदर नया सब-सेक्शन बनाएं</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCreateMainSectionModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold shadow-2xs transition cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>✨ नया मुख्य सेक्शन बनाएं</span>
              </button>
            </div>
          </div>

          {/* Quick Inner Sub-Sections Visibility & Reorder Strip for Built-in Sub-Sections */}
          {orderedBuiltInSubSections.length > 0 && (
            <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-amber-950 mr-1">
                अंदर के सेक्शन (हाईड/अनहाईड व ⬆️⬇️ ऊपर-नीचे एडजस्ट करें):
              </span>
              {orderedBuiltInSubSections.map((sub, subIdx) => {
                const isSubHidden =
                  (architecture.hiddenSubSections || []).includes(sub.id) ||
                  (sectionId === 'home' && (disabledSections || []).includes(sub.id));
                const customSubTitle =
                  (architecture.subSectionTitles || {})[sub.id] || sub.defaultTitle;
                return (
                  <div
                    key={sub.id}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border transition ${
                      isSubHidden
                        ? 'bg-rose-100 text-rose-900 border-rose-300'
                        : 'bg-white text-slate-800 border-amber-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (sectionId === 'home') {
                          onToggleMainSectionDisabled(sub.id);
                        } else {
                          handleToggleBuiltInSubSectionHidden(sub.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 cursor-pointer hover:opacity-80"
                      title={
                        isSubHidden
                          ? 'यह सब-सेक्शन अभी जनता से हाईड है — दिखाने के लिए क्लिक करें'
                          : 'इस सब-सेक्शन को जनता से हाईड करने के लिए क्लिक करें'
                      }
                    >
                      {isSubHidden ? (
                        <EyeOff className="w-3 h-3 text-rose-600 shrink-0" />
                      ) : (
                        <Eye className="w-3 h-3 text-emerald-600 shrink-0" />
                      )}
                      <span className="truncate max-w-[190px]">{customSubTitle}</span>
                      <span className="text-[10px] font-extrabold">
                        {isSubHidden ? '(हाईड)' : '(सक्रिय)'}
                      </span>
                    </button>
                    {orderedBuiltInSubSections.length > 1 && (
                      <div className="inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l border-amber-200">
                        <button
                          type="button"
                          disabled={subIdx === 0}
                          onClick={() => handleMoveBuiltInSubSection(sub.id, 'UP')}
                          className="p-0.5 rounded bg-amber-50 hover:bg-amber-200 text-amber-950 disabled:opacity-30 cursor-pointer"
                          title="ऊपर ले जाएं (Move Up)"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={subIdx === orderedBuiltInSubSections.length - 1}
                          onClick={() => handleMoveBuiltInSubSection(sub.id, 'DOWN')}
                          className="p-0.5 rounded bg-amber-50 hover:bg-amber-200 text-amber-950 disabled:opacity-30 cursor-pointer"
                          title="नीचे ले जाएं (Move Down)"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {statusToast && position === 'TOP' && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* Custom Section Override Banner Notice (if configured by Admin) */}
      {position === 'TOP' && effectiveNotice && (
        <div className="bg-gradient-to-r from-[#1e3a8a] to-blue-900 text-white rounded-2xl p-3.5 sm:p-4 border border-blue-800 shadow-xs flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs sm:text-sm font-black text-amber-300">{effectiveTitle}</p>
            <p className="text-xs sm:text-sm text-blue-50 whitespace-pre-line leading-relaxed">
              {effectiveNotice}
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={handleOpenEditSection}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              ✏️ एडिट
            </button>
          )}
        </div>
      )}

      {/* Newly Created Sub-Section Direct Shareable Link Banner */}
      {createdSubSecShareInfo && position === 'TOP' && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>सब-सेक्शन &ldquo;{createdSubSecShareInfo.title}&rdquo; की अलग शेयर लिंक बन गई है!</span>
            </div>
            <p className="text-[11px] font-mono text-emerald-800 bg-white/80 px-2.5 py-1 rounded-lg border border-emerald-200 truncate">
              {createdSubSecShareInfo.url}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const target = (architecture.customSubSections || []).find(
                  (s) => s.id === createdSubSecShareInfo.id
                );
                if (target) {
                  await handleCopySubSectionLink(target);
                } else {
                  try {
                    await navigator.clipboard.writeText(createdSubSecShareInfo.url);
                  } catch {}
                  setCopiedSubSecLinkId(createdSubSecShareInfo.id);
                  setTimeout(() => setCopiedSubSecLinkId(null), 2500);
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedSubSecLinkId === createdSubSecShareInfo.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>लिंक कॉपी हो गई!</span>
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
              onClick={async () => {
                const target = (architecture.customSubSections || []).find(
                  (s) => s.id === createdSubSecShareInfo.id
                );
                if (target) {
                  await handleShareSubSectionLink(target);
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>शेयर करें</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenSubSectionDetail(createdSubSecShareInfo.id)}
              className="px-3 py-1.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>खोलें</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCreatedSubSecShareInfo(null)}
              className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Render Custom Sub-Sections in Compact / Small Size (छोटी साइज़ में) — Click to Open Full Info */}
      {visibleSubSections.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {visibleSubSections.map((subSec, idx) => {
            const theme = ACCENT_THEMES[subSec.accentColor || 'blue'] || ACCENT_THEMES.blue;
            const isHiddenSub =
              Boolean(subSec.isHidden) ||
              (architecture.hiddenSubSections || []).includes(subSec.id);
            const visibleItems = isAdmin
              ? subSec.items || []
              : (subSec.items || []).filter((it) => !it.isHidden);
            const isCopied = copiedSubSecLinkId === subSec.id;

            return (
              <div
                key={subSec.id}
                onClick={() => handleOpenSubSectionDetail(subSec.id)}
                className={`group rounded-xl border p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isHiddenSub
                    ? 'bg-rose-50/70 border-rose-300'
                    : `bg-white hover:bg-slate-50/80 ${theme.border}`
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${theme.badge}`}
                    >
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className={`text-xs sm:text-sm font-black truncate ${theme.heading}`}>
                          {subSec.title}
                        </h3>
                        {isAdmin && isHiddenSub && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold shrink-0">
                            हाईड
                          </span>
                        )}
                      </div>
                      {subSec.subtitle ? (
                        <p className="text-[11px] font-medium text-slate-600 line-clamp-1">
                          {subSec.subtitle}
                        </p>
                      ) : subSec.content ? (
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {subSec.content}
                        </p>
                      ) : (
                        <p className="text-[10px] text-slate-400">
                          पूरी जानकारी देखने के लिए क्लिक करें
                        </p>
                      )}
                    </div>
                  </div>

                  {visibleItems.length > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${theme.badge}`}
                    >
                      {visibleItems.length} बिंदु
                    </span>
                  )}
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenSubSectionDetail(subSec.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${theme.btn}`}
                    >
                      <span>खोलें / जानकारी देखें</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleCopySubSectionLink(subSec, e)}
                      className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer transition ${
                        isCopied
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200'
                      }`}
                      title="इस सब-सेक्शन की अलग लिंक कॉपी करें"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>कॉपी!</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3 h-3" />
                          <span>लिंक</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleShareSubSectionLink(subSec, e)}
                      className="p-1 rounded-lg bg-slate-50 hover:bg-emerald-50 text-emerald-700 border border-slate-200 cursor-pointer"
                      title="सब-सेक्शन लिंक शेयर करें"
                    >
                      <Share2 className="w-3 h-3" />
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingItemToSubSecId(subSec.id);
                          setEditingItemInfo(null);
                          setItemTitle('');
                          setItemSubtitle('');
                          setItemDesc('');
                          setItemPhone('');
                          setItemLinkUrl('');
                          setItemLinkLabel('');
                          setItemImageUrl('');
                        }}
                        className="p-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                        title="नया कार्ड/बिंदु जोड़ें"
                      >
                        <Plus className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubSection(subSec);
                          setSubTitle(subSec.title);
                          setSubSubtitle(subSec.subtitle || '');
                          setSubContent(subSec.content || '');
                          setSubPosition(subSec.position || 'TOP');
                          setSubAccent(subSec.accentColor || 'blue');
                          setShowAddSubSectionModal(true);
                        }}
                        className="p-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 cursor-pointer"
                        title="सब-सेक्शन एडिट करें"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCustomSubSectionHidden(subSec.id)}
                        className="p-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                        title={isHiddenSub ? 'अनहाईड करें' : 'हाईड करें'}
                      >
                        {isHiddenSub ? (
                          <Eye className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-amber-700" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveCustomSubSection(subSec.id, 'UP')}
                        className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold flex items-center gap-0.5 disabled:opacity-30 cursor-pointer"
                        title="ऊपर करें"
                      >
                        <ArrowUp className="w-3 h-3" />
                        <span>ऊपर</span>
                      </button>

                      <button
                        type="button"
                        disabled={idx === visibleSubSections.length - 1}
                        onClick={() => handleMoveCustomSubSection(subSec.id, 'DOWN')}
                        className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold flex items-center gap-0.5 disabled:opacity-30 cursor-pointer"
                        title="नीचे करें"
                      >
                        <ArrowDown className="w-3 h-3" />
                        <span>नीचे</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteCustomSubSection(subSec.id)}
                        className="p-1 rounded-md bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 cursor-pointer"
                        title="सब-सेक्शन हटाएं"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 0: Opened Sub-Section Full Detail View (उसको खोलने पर उसकी जानकारी दिखे + अलग शेयर लिंक) */}
      {(() => {
        if (!openedSubSecId || position !== 'TOP') return null;
        const openedSubSec = allSubSectionsForThisSection.find((s) => s.id === openedSubSecId);
        if (!openedSubSec) return null;
        const isHiddenSub =
          Boolean(openedSubSec.isHidden) ||
          (architecture.hiddenSubSections || []).includes(openedSubSec.id);
        if (isHiddenSub && !isAdmin) return null;

        const theme = ACCENT_THEMES[openedSubSec.accentColor || 'blue'] || ACCENT_THEMES.blue;
        const visibleItems = isAdmin
          ? openedSubSec.items || []
          : (openedSubSec.items || []).filter((it) => !it.isHidden);
        const subShareUrl = getSubSectionShareUrl(openedSubSec.id);
        const isCopied = copiedSubSecLinkId === openedSubSec.id;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
            <div className="bg-white rounded-2xl w-full max-w-4xl p-4 sm:p-6 space-y-4 shadow-2xl my-6 max-h-[90vh] overflow-y-auto border border-slate-200">
              {/* Top Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${theme.badge}`}
                    >
                      <Layers className="w-3 h-3" />
                      <span>{effectiveTitle} — सब-सेक्शन</span>
                    </span>
                    {isAdmin && isHiddenSub && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
                        🔴 जनता से हाईड (Hidden)
                      </span>
                    )}
                  </div>
                  <h2 className={`text-lg sm:text-xl font-black ${theme.heading}`}>
                    {openedSubSec.title}
                  </h2>
                  {openedSubSec.subtitle && (
                    <p className="text-xs sm:text-sm font-semibold text-slate-600">
                      {openedSubSec.subtitle}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCloseSubSectionDetail}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>बंद करें</span>
                </button>
              </div>

              {/* Direct Shareable Link Bar for this Sub-Section */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Link2 className="w-4 h-4 text-blue-700 shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold text-slate-500">
                      इस सब-सेक्शन की सीधी शेयर लिंक:
                    </span>
                    <span className="block text-xs font-mono font-bold text-blue-900 truncate">
                      {subShareUrl}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleCopySubSectionLink(openedSubSec, e)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition ${
                      isCopied
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white hover:bg-blue-50 text-blue-900 border-blue-200'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>लिंक कॉपी हो गई!</span>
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
                    onClick={(e) => handleShareSubSectionLink(openedSubSec, e)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>शेयर करें</span>
                  </button>
                </div>
              </div>

              {/* Admin / Promoted User Action Controls inside Opened Sub-Section */}
              {isAdmin && (
                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-amber-950">
                    प्रबंधन नियंत्रण (केवल एडमिन एवं अधिकृत सेक्शन प्रभारी):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingItemToSubSecId(openedSubSec.id);
                        setEditingItemInfo(null);
                        setItemTitle('');
                        setItemSubtitle('');
                        setItemDesc('');
                        setItemPhone('');
                        setItemLinkUrl('');
                        setItemLinkLabel('');
                        setItemImageUrl('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>नया कार्ड/बिंदु जोड़ें</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubSection(openedSubSec);
                        setSubTitle(openedSubSec.title);
                        setSubSubtitle(openedSubSec.subtitle || '');
                        setSubContent(openedSubSec.content || '');
                        setSubPosition(openedSubSec.position || 'TOP');
                        setSubAccent(openedSubSec.accentColor || 'blue');
                        setShowAddSubSectionModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>सब-सेक्शन एडिट करें</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleCustomSubSectionHidden(openedSubSec.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        isHiddenSub
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-white text-amber-950 border border-amber-300 hover:bg-amber-100'
                      }`}
                    >
                      {isHiddenSub ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>अनहाईड करें</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>हाईड करें</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCustomSubSection(openedSubSec.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>हटाएं</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Full Content / Article Text */}
              {openedSubSec.content && (
                <div className={`p-4 rounded-xl border ${theme.bg} ${theme.border}`}>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {openedSubSec.content}
                  </p>
                </div>
              )}

              {/* Cards / Items inside Opened Sub-Section */}
              {visibleItems.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                    {visibleItems.slice(0, subSecItemsLimit).map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                        item.isHidden
                          ? 'bg-rose-50/70 border-rose-300'
                          : `${theme.bg} ${theme.border}`
                      }`}
                    >
                      <div className="space-y-2">
                        {item.imageUrl && sanitizeImageSrc(item.imageUrl) && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImageModal({
                                src: sanitizeImageSrc(item.imageUrl || ''),
                                title: item.title,
                                description: item.description,
                              })
                            }
                            className="relative group block w-full rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer text-left"
                            title="पूरी इमेज बड़ा करके देखें"
                          >
                            <img
                              src={sanitizeImageSrc(item.imageUrl)}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-44 object-cover group-hover:scale-[1.02] transition duration-300"
                            />
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
                              पूरी इमेज देखें
                            </span>
                          </button>
                        )}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-black text-slate-900">{item.title}</h4>
                            {item.subtitle && (
                              <p className="text-[11px] font-bold text-orange-700">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                          {isAdmin && item.isHidden && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold shrink-0">
                              हाईड
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-slate-200/70">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.contactPhone && (
                            <a
                              href={`tel:${item.contactPhone.replace(/[^\d+]/g, '')}`}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                            >
                              <PhoneCall className="w-3 h-3" />
                              <span>{item.contactPhone}</span>
                            </a>
                          )}
                          {item.linkUrl && sanitizeUrl(item.linkUrl, '') && (
                            <a
                              href={sanitizeUrl(item.linkUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-blue-900 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                            >
                              <span>{item.linkLabel || 'लिंक खोलें'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {isAdmin && (
                          <div className="flex items-center justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemInfo({ subSecId: openedSubSec.id, item });
                                setAddingItemToSubSecId(null);
                                setItemTitle(item.title);
                                setItemSubtitle(item.subtitle || '');
                                setItemDesc(item.description || '');
                                setItemPhone(item.contactPhone || '');
                                setItemLinkUrl(item.linkUrl || '');
                                setItemLinkLabel(item.linkLabel || '');
                                setItemImageUrl(item.imageUrl || '');
                              }}
                              className="px-2 py-1 rounded bg-white hover:bg-blue-50 text-blue-900 border border-slate-300 text-[10px] font-bold cursor-pointer"
                            >
                              ✏️ एडिट
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleItemHidden(openedSubSec.id, item.id)}
                              className="px-2 py-1 rounded bg-white hover:bg-amber-50 text-amber-900 border border-slate-300 text-[10px] font-bold cursor-pointer"
                            >
                              {item.isHidden ? '👁️ दिखाएं' : '🙈 हाईड'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubSectionItem(openedSubSec.id, item.id)}
                              className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold cursor-pointer"
                            >
                              🗑️ हटाएं
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                  <ListSeeMoreBar
                    visibleCount={Math.min(subSecItemsLimit, visibleItems.length)}
                    totalCount={visibleItems.length}
                    hasMore={subSecItemsLimit < visibleItems.length}
                    canCollapse={subSecItemsLimit > 12 && visibleItems.length > 12}
                    remainingCount={Math.max(0, visibleItems.length - subSecItemsLimit)}
                    step={12}
                    itemLabel="जानकारी"
                    onShowMore={() => setSubSecItemsLimit((c) => c + 12)}
                    onShowAll={() => setSubSecItemsLimit(visibleItems.length)}
                    onShowLess={() => setSubSecItemsLimit(12)}
                  />
                </>
              ) : (
                !openedSubSec.content && (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-600">
                      इस सब-सेक्शन में अभी कोई विवरण या कार्ड नहीं जोड़ा गया है।
                    </p>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingItemToSubSecId(openedSubSec.id);
                          setEditingItemInfo(null);
                          setItemTitle('');
                          setItemSubtitle('');
                          setItemDesc('');
                          setItemPhone('');
                          setItemLinkUrl('');
                          setItemLinkLabel('');
                          setItemImageUrl('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>पहला कार्ड / जानकारी जोड़ें</span>
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          </div>
        );
      })()}

      {/* Full-Screen Lightbox for Sub-Section Card Images */}
      {previewImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => setPreviewImageModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs sm:text-sm font-black truncate">
                {previewImageModal.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImageModal(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex-1 max-h-[70vh] flex items-center justify-center p-2 overflow-auto">
              <img
                src={previewImageModal.src}
                alt={previewImageModal.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[66vh] object-contain"
              />
            </div>
            {previewImageModal.description && (
              <div className="p-3.5 bg-white border-t border-slate-200 text-xs text-slate-700 leading-relaxed max-h-36 overflow-y-auto whitespace-pre-line">
                {previewImageModal.description}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: Edit Section & Inner Sub-Sections */}
      {showSectionEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-5 space-y-4 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#1e3a8a]" />
                  <span>सेक्शन एवं अंदर के सब-सेक्शन एडिट / हाईड करें</span>
                </h3>
                <p className="text-xs text-slate-500">
                  यहाँ किए गए सभी बदलाव स्थायी रूप से सेव रहेंगे और अपने-आप कभी नहीं बदलेंगे।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSectionEditModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSectionOverride} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    सेक्शन का मुख्य नाम (Title) *
                  </label>
                  <input
                    type="text"
                    required
                    value={secTitleInput}
                    onChange={(e) => setSecTitleInput(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    टॉप मेनू बार में संक्षिप्त नाम (Menu Label)
                  </label>
                  <input
                    type="text"
                    value={secNavLabelInput}
                    onChange={(e) => setSecNavLabelInput(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ऊपरी बैज / टैगलाइन पंक्ति (Top Badge / Tagline)
                </label>
                <input
                  type="text"
                  value={secBadgeInput}
                  onChange={(e) => setSecBadgeInput(e.target.value)}
                  placeholder="सेक्शन के मुख्य नाम के ऊपर दिखने वाली छोटी टैगलाइन..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  सेक्शन का उप-शीर्षक / संक्षिप्त विवरण (Subtitle)
                </label>
                <input
                  type="text"
                  value={secSubtitleInput}
                  onChange={(e) => setSecSubtitleInput(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  सेक्शन के ऊपर विशेष सूचना / घोषणा बैनर (वैकल्पिक)
                </label>
                <textarea
                  rows={2}
                  value={secNoticeInput}
                  onChange={(e) => setSecNoticeInput(e.target.value)}
                  placeholder="यदि आप इस सेक्शन में सबसे ऊपर कोई विशेष संदेश या सूचना दिखाना चाहते हैं तो यहाँ लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              {orderedBuiltInSubSections.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-black text-slate-900">
                    इस सेक्शन के अंदर के सब-सेक्शन (नाम बदलें, ऊपर-नीचे एडजस्ट करें या हाईड/अनहाईड करें)
                  </h4>
                  <div className="space-y-2">
                    {orderedBuiltInSubSections.map((sub, subIdx) => {
                      const isSubHidden =
                        (architecture.hiddenSubSections || []).includes(sub.id) ||
                        (sectionId === 'home' && (disabledSections || []).includes(sub.id));
                      return (
                        <div
                          key={sub.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200"
                        >
                          <div className="flex-1 space-y-1">
                            <input
                              type="text"
                              value={subSecTitleDrafts[sub.id] ?? sub.defaultTitle}
                              onChange={(e) =>
                                setSubSecTitleDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              className="w-full p-1.5 text-xs font-bold rounded-lg border border-slate-300"
                            />
                            <p className="text-[10px] text-slate-500">{sub.description}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {orderedBuiltInSubSections.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  disabled={subIdx === 0}
                                  onClick={() => handleMoveBuiltInSubSection(sub.id, 'UP')}
                                  className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 disabled:opacity-30 cursor-pointer border border-slate-300"
                                  title="ऊपर ले जाएं"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                  <span>ऊपर</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={subIdx === orderedBuiltInSubSections.length - 1}
                                  onClick={() => handleMoveBuiltInSubSection(sub.id, 'DOWN')}
                                  className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 disabled:opacity-30 cursor-pointer border border-slate-300"
                                  title="नीचे ले जाएं"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                  <span>नीचे</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (sectionId === 'home') {
                                  onToggleMainSectionDisabled(sub.id);
                                } else {
                                  handleToggleBuiltInSubSectionHidden(sub.id);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1 ${
                                isSubHidden
                                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              {isSubHidden ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>🔴 हाईड है (दिखाएं)</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>🟢 सक्रिय है (हाईड करें)</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSectionEditModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>बदलाव सुरक्षित करें</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Add / Edit Custom Sub-Section inside Current Section */}
      {showAddSubSectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-orange-600" />
                  <span>
                    {editingSubSection
                      ? 'सब-सेक्शन एडिट करें'
                      : `"${effectiveTitle}" के अंदर नया सब-सेक्शन बनाएं`}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  आप इस सेक्शन के अंदर अपनी आवश्यकतानुसार नया सब-सेक्शन और कार्ड्स जोड़ सकते हैं।
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddSubSectionModal(false);
                  setEditingSubSection(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubSection} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  सब-सेक्शन का शीर्षक (Title) *
                </label>
                <input
                  type="text"
                  required
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  placeholder="उदा. विशेष सूचनाएं / प्रमुख पदाधिकारी / नियम एवं जानकारी"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  उप-शीर्षक (Subtitle — वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={subSubtitle}
                  onChange={(e) => setSubSubtitle(e.target.value)}
                  placeholder="संक्षिप्त उप-शीर्षक..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  विस्तृत विवरण / लेख (Content — वैकल्पिक)
                </label>
                <textarea
                  rows={4}
                  value={subContent}
                  onChange={(e) => setSubContent(e.target.value)}
                  placeholder="इस सब-सेक्शन में दिखाई देने वाली जानकारी यहाँ लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    दिखाने का स्थान (Position)
                  </label>
                  <select
                    value={subPosition}
                    onChange={(e) => setSubPosition(e.target.value as 'TOP' | 'BOTTOM')}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="TOP">मुख्य सामग्री के ऊपर (Top)</option>
                    <option value="BOTTOM">मुख्य सामग्री के नीचे (Bottom)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    रंग थीम (Color Theme)
                  </label>
                  <select
                    value={subAccent}
                    onChange={(e) => setSubAccent(e.target.value as any)}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="blue">नीला (Official Blue)</option>
                    <option value="orange">केसरिया (Saffron Orange)</option>
                    <option value="emerald">हरा (Emerald Green)</option>
                    <option value="amber">सुनहरा (Amber Gold)</option>
                    <option value="purple">बैंगनी (Royal Purple)</option>
                    <option value="rose">गुलाबी/लाल (Crimson Rose)</option>
                    <option value="indigo">इंडिगो (Deep Indigo)</option>
                    <option value="teal">टील (Teal)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSubSectionModal(false);
                    setEditingSubSection(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingSubSection ? 'अपडेट करें' : 'सब-सेक्शन बनाएं'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Add / Edit Card Item inside a Custom Sub-Section */}
      {(addingItemToSubSecId || editingItemInfo) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingItemInfo ? 'कार्ड / जानकारी एडिट करें' : 'सब-सेक्शन में नया कार्ड / बिंदु जोड़ें'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAddingItemToSubSecId(null);
                  setEditingItemInfo(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubSectionItem} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  शीर्षक / नाम (Title) *
                </label>
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="शीर्षक या व्यक्ति/सेवा का नाम..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पद / श्रेणी / उप-शीर्षक (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={itemSubtitle}
                  onChange={(e) => setItemSubtitle(e.target.value)}
                  placeholder="उदा. अध्यक्ष / वार्ड 05 / विशेष सेवा"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  विवरण (Description)
                </label>
                <textarea
                  rows={3}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="पूरी जानकारी लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    संपर्क मोबाइल नंबर (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    value={itemPhone}
                    onChange={(e) => setItemPhone(e.target.value)}
                    placeholder="उदा. 98260XXXXX"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    फोटो अपलोड या फोटो URL (वैकल्पिक)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={itemFileRef}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const dataUrl = await compressSubSectionImage(f);
                          setItemImageUrl(dataUrl);
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => itemFileRef.current?.click()}
                      className="px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>फोटो चुनें</span>
                    </button>
                    <input
                      type="text"
                      value={itemImageUrl}
                      onChange={(e) => setItemImageUrl(e.target.value)}
                      placeholder="या URL..."
                      className="w-full p-2 text-xs rounded-xl border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    बाहरी लिंक URL (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    value={itemLinkUrl}
                    onChange={(e) => setItemLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    लिंक बटन का नाम (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    value={itemLinkLabel}
                    onChange={(e) => setItemLinkLabel(e.target.value)}
                    placeholder="उदा. अधिक देखें / फॉर्म खोलें"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setAddingItemToSubSecId(null);
                    setEditingItemInfo(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                  सुरक्षित करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Create Brand-New Main Section */}
      {showCreateMainSectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-orange-600" />
                  <span>नया मुख्य सेक्शन (Main Section) बनाएं</span>
                </h3>
                <p className="text-xs text-slate-500">
                  यह नया सेक्शन होम पेज के सेवा कार्ड्स और टॉप मेनू बार में जुड़ जाएगा तथा इसका अपना स्वतंत्र पेज होगा।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateMainSectionModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMainSection} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    नए सेक्शन का नाम (Title) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newMainTitle}
                    onChange={(e) => setNewMainTitle(e.target.value)}
                    placeholder="उदा. बड़नगर इतिहास / शासकीय योजनाएं"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मेनू में संक्षिप्त नाम (Short Label)
                  </label>
                  <input
                    type="text"
                    value={newMainNavLabel}
                    onChange={(e) => setNewMainNavLabel(e.target.value)}
                    placeholder="उदा. इतिहास / योजनाएं"
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  उप-शीर्षक (Subtitle)
                </label>
                <input
                  type="text"
                  value={newMainSubtitle}
                  onChange={(e) => setNewMainSubtitle(e.target.value)}
                  placeholder="इस सेक्शन का संक्षिप्त परिचय..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  प्रारंभिक विवरण / सामग्री (वैकल्पिक)
                </label>
                <textarea
                  rows={3}
                  value={newMainDesc}
                  onChange={(e) => setNewMainDesc(e.target.value)}
                  placeholder="सेक्शन के अंदर दिखने वाली प्रारंभिक जानकारी लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    रंग थीम
                  </label>
                  <select
                    value={newMainAccent}
                    onChange={(e) => setNewMainAccent(e.target.value as any)}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="blue">नीला (Blue)</option>
                    <option value="orange">केसरिया (Orange)</option>
                    <option value="emerald">हरा (Emerald)</option>
                    <option value="amber">सुनहरा (Amber)</option>
                    <option value="purple">बैंगनी (Purple)</option>
                    <option value="rose">गुलाबी (Rose)</option>
                    <option value="indigo">इंडिगो (Indigo)</option>
                    <option value="teal">टील (Teal)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMainShowGrid}
                    onChange={(e) => setNewMainShowGrid(e.target.checked)}
                    className="w-4 h-4 rounded accent-blue-700"
                  />
                  <span>होम पेज कार्ड में दिखाएं</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMainShowNav}
                    onChange={(e) => setNewMainShowNav(e.target.checked)}
                    className="w-4 h-4 rounded accent-blue-700"
                  />
                  <span>टॉप मेनू बार में दिखाएं</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCreateMainSectionModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>नया सेक्शन बनाएं</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface CustomMainSectionPageViewProps {
  section: CustomMainSection;
  isAdmin: boolean;
  architecture: SectionArchitectureConfig;
  onUpdateArchitecture: (next: SectionArchitectureConfig) => Promise<void> | void;
  onDeleteMainSection?: (sectionId: string) => Promise<void> | void;
}

export const CustomMainSectionPageView: React.FC<CustomMainSectionPageViewProps> = ({
  section,
  isAdmin,
  architecture,
  onUpdateArchitecture,
  onDeleteMainSection,
}) => {
  const override = (architecture.sectionOverrides || {})[section.id];
  const displayTitle = override?.title || section.title;
  const displaySubtitle =
    override?.subtitle !== undefined ? override.subtitle : section.subtitle || '';

  const subSecsCount = (architecture.customSubSections || []).filter(
    (ss) => ss.parentSectionId === section.id && (isAdmin || !ss.isHidden)
  ).length;

  return (
    <div className="space-y-5">
      {/* Custom Main Section Hero Banner */}
      <div className="bg-gradient-to-br from-[#1e3a8a] via-blue-900 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-md border border-blue-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold">
              <LayoutGrid className="w-3.5 h-3.5 text-amber-300" />
              <span>हम बड़नगर वाले — विशेष नागरिक सेक्शन</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">{displayTitle}</h1>
            {displaySubtitle && (
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed max-w-3xl">
                {displaySubtitle}
              </p>
            )}
          </div>

          {isAdmin && onDeleteMainSection && (
            <button
              type="button"
              onClick={() => onDeleteMainSection(section.id)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer self-start"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>यह कस्टम सेक्शन हटाएं</span>
            </button>
          )}
        </div>
      </div>

      {section.description && subSecsCount === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-2">
          <h2 className="text-base font-black text-slate-900">{displayTitle} — विवरण</h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {section.description}
          </p>
        </div>
      )}

      {subSecsCount === 0 && !section.description && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">
            इस सेक्शन में अभी कोई सब-सेक्शन या कार्ड नहीं जोड़ा गया है।
          </p>
          {isAdmin && (
            <p className="text-xs text-slate-500">
              ऊपर दिए गए <strong>&ldquo;➕ अंदर नया सब-सेक्शन बनाएं&rdquo;</strong> बटन पर क्लिक करके इसमें सब-सेक्शन और कार्ड जोड़ें।
            </p>
          )}
        </div>
      )}
    </div>
  );
};
