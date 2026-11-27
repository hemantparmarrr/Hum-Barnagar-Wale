import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  HeartHandshake,
  Users2,
  Share2,
  Check,
  Edit3,
  Plus,
  Trash2,
  Globe,
  PhoneCall,
  Mail,
  MapPin,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  Award,
  BookOpen,
  X,
  Save,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';
import {
  AboutSansthaData,
  SansthaSocialChannel,
  SansthaPillarItem,
  SansthaCustomSection,
} from '../types';
import { sanitizeUrl } from '../utils/security';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';

export const DEFAULT_ABOUT_SANSTHA_DATA: AboutSansthaData = {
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

interface AboutSansthaViewProps {
  data: AboutSansthaData;
  isAdmin?: boolean;
  canEdit?: boolean;
  onUpdateData?: (newData: AboutSansthaData) => Promise<void> | void;
  onNavigateMembership?: () => void;
  externalHiddenSubSections?: string[];
  externalSubSectionTitles?: Record<string, string>;
  externalSubSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => Promise<void> | void;
}

const normalizeAboutBlockId = (rawId: string): string => {
  const map: Record<string, string> = {
    'about-intro': 'about_intro',
    'about-social': 'about_social',
    'about-pillars': 'about_pillars',
    'about-vision': 'about_vision',
    'about-appeal': 'about_appeal',
  };
  return map[rawId] || rawId;
};

export const AboutSansthaView: React.FC<AboutSansthaViewProps> = ({
  data,
  isAdmin = false,
  canEdit = false,
  onUpdateData,
  onNavigateMembership,
  externalHiddenSubSections = [],
  externalSubSectionTitles = {},
  externalSubSectionOrder = [],
  onUpdateSubSectionOrder,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showReorderPanel, setShowReorderPanel] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [quickAddModalOpen, setQuickAddModalOpen] = useState(false);
  const [quickHeading, setQuickHeading] = useState('');
  const [quickContent, setQuickContent] = useState('');

  // Editable Form State
  const [orgName, setOrgName] = useState(data.organizationName);
  const [tagline, setTagline] = useState(data.tagline);
  const [establishedNote, setEstablishedNote] = useState(data.establishedNote);
  const [introParagraph, setIntroParagraph] = useState(data.introParagraph);
  const [detailedHistory, setDetailedHistory] = useState(data.detailedHistoryAndPurpose);
  const [visionPoints, setVisionPoints] = useState<string[]>(data.visionMissionPoints || []);
  const [pillars, setPillars] = useState<SansthaPillarItem[]>(data.pillars || []);
  const [socialHeading, setSocialHeading] = useState(data.socialMediaHeading);
  const [socialDesc, setSocialDesc] = useState(data.socialMediaDescription);
  const [socialChannels, setSocialChannels] = useState<SansthaSocialChannel[]>(
    data.socialChannels || []
  );
  const [appealText, setAppealText] = useState(data.citizenAppealText);
  const [officeAddress, setOfficeAddress] = useState(data.officeAddress);
  const [contactPhone, setContactPhone] = useState(data.contactPhone);
  const [contactEmail, setContactEmail] = useState(data.contactEmail);
  const [customSections, setCustomSections] = useState<SansthaCustomSection[]>(
    data.customSections || []
  );
  const [hiddenBlocks, setHiddenBlocks] = useState<string[]>(data.hiddenBlocks || []);
  const [blockTitles, setBlockTitles] = useState<Record<string, string>>(
    data.blockTitles || {}
  );
  const [blockOrder, setBlockOrder] = useState<string[]>(data.blockOrder || []);

  useEffect(() => {
    if (!isEditing) {
      setOrgName(data.organizationName);
      setTagline(data.tagline);
      setEstablishedNote(data.establishedNote);
      setIntroParagraph(data.introParagraph);
      setDetailedHistory(data.detailedHistoryAndPurpose);
      setVisionPoints(data.visionMissionPoints || []);
      setPillars(data.pillars || []);
      setSocialHeading(data.socialMediaHeading);
      setSocialDesc(data.socialMediaDescription);
      setSocialChannels(data.socialChannels || []);
      setAppealText(data.citizenAppealText);
      setOfficeAddress(data.officeAddress);
      setContactPhone(data.contactPhone);
      setContactEmail(data.contactEmail);
      setCustomSections(data.customSections || []);
      setHiddenBlocks(data.hiddenBlocks || []);
      setBlockTitles(data.blockTitles || {});
      setBlockOrder(data.blockOrder || []);
    }
  }, [data, isEditing]);

  const handleShareSection = async () => {
    const shareUrl = `${PUBLIC_SITE_ORIGIN}/about-sanstha`;
    const shareTitle = `हम बड़नगर वाले — ${data.organizationName}`;
    const shareBody = `${shareTitle}\n"${data.tagline}"\nसभी सोशल मीडिया पर 'हम बड़नगर वाले' के नाम से संचालित जनसेवा संस्था के बारे में संपूर्ण जानकारी:`;
    const shareText = `${shareBody}\n${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareBody,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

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
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(null as any), 2500);
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateData) return;
    setSaving(true);
    try {
      const updatedPayload: AboutSansthaData = {
        organizationName: orgName.trim() || DEFAULT_ABOUT_SANSTHA_DATA.organizationName,
        tagline: tagline.trim() || DEFAULT_ABOUT_SANSTHA_DATA.tagline,
        establishedNote: establishedNote.trim(),
        introParagraph: introParagraph.trim(),
        detailedHistoryAndPurpose: detailedHistory.trim(),
        visionMissionPoints: visionPoints.map((p) => p.trim()).filter(Boolean),
        pillars: pillars
          .map((p) => ({
            id: p.id || `pil-${Date.now()}`,
            title: p.title.trim(),
            description: p.description.trim(),
          }))
          .filter((p) => p.title || p.description),
        socialMediaHeading:
          socialHeading.trim() || DEFAULT_ABOUT_SANSTHA_DATA.socialMediaHeading,
        socialMediaDescription: socialDesc.trim(),
        socialChannels: socialChannels
          .map((sc) => ({
            id: sc.id || `soc-${Date.now()}`,
            platform: sc.platform.trim(),
            pageName: sc.pageName.trim() || 'हम बड़नगर वाले',
            handle: sc.handle.trim(),
            url: sc.url.trim() || 'https://humbarnagarwale.ai.studio',
            description: sc.description.trim(),
          }))
          .filter((sc) => sc.platform || sc.pageName),
        citizenAppealText: appealText.trim(),
        officeAddress: officeAddress.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        customSections: customSections
          .map((cs) => ({
            id: cs.id || `cs-${Date.now()}`,
            heading: cs.heading.trim(),
            content: cs.content.trim(),
            isHidden: Boolean(cs.isHidden),
          }))
          .filter((cs) => cs.heading || cs.content),
        hiddenBlocks,
        blockTitles,
        blockOrder,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(updatedPayload));
      } catch {}
      await onUpdateData(updatedPayload);
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const canAdminEdit = Boolean(isAdmin || canEdit);

  const isBlockHidden = (blockId: string) => {
    const dashedId = blockId.replace(/_/g, '-');
    return (
      (data.hiddenBlocks || []).includes(blockId) ||
      (data.hiddenBlocks || []).includes(dashedId) ||
      (externalHiddenSubSections || []).includes(blockId) ||
      (externalHiddenSubSections || []).includes(dashedId)
    );
  };

  const getBlockTitle = (blockId: string, fallback: string) => {
    const dashedId = blockId.replace(/_/g, '-');
    return (
      (data.blockTitles || {})[blockId] ||
      (data.blockTitles || {})[dashedId] ||
      (externalSubSectionTitles || {})[blockId] ||
      (externalSubSectionTitles || {})[dashedId] ||
      fallback
    );
  };

  // Compute canonical ordered list of all inner sections inside "संस्था के बारे में"
  const customSectionIds = (data.customSections || []).map((cs) => cs.id);
  const defaultBlockIds = [
    'about_intro',
    'about_social',
    'about_pillars',
    'about_vision',
    ...customSectionIds,
    'about_appeal',
  ];
  const validBlockSet = new Set(defaultBlockIds);
  const rawSavedOrder =
    Array.isArray(data.blockOrder) && data.blockOrder.length > 0
      ? data.blockOrder
      : Array.isArray(blockOrder) && blockOrder.length > 0
        ? blockOrder
        : Array.isArray(externalSubSectionOrder) && externalSubSectionOrder.length > 0
          ? externalSubSectionOrder
          : [];

  const orderedBlockIds: string[] = [];
  rawSavedOrder.forEach((rawId) => {
    const norm = normalizeAboutBlockId(rawId);
    if (validBlockSet.has(norm) && !orderedBlockIds.includes(norm)) {
      orderedBlockIds.push(norm);
    }
  });
  defaultBlockIds.forEach((id) => {
    if (!orderedBlockIds.includes(id)) {
      orderedBlockIds.push(id);
    }
  });

  const getInnerBlockLabel = (blockId: string): string => {
    if (blockId === 'about_intro') {
      return getBlockTitle(
        'about_intro',
        '“हम बड़नगर वाले” सामाजिक संस्था का परिचय एवं पृष्ठभूमि'
      );
    }
    if (blockId === 'about_social') {
      return getBlockTitle('about_social', data.socialMediaHeading || 'डिजिटल एवं सोशल मीडिया जनसंपर्क अभियान');
    }
    if (blockId === 'about_pillars') {
      return getBlockTitle('about_pillars', 'संस्था के प्रमुख जनसेवा प्रकल्प एवं कार्यक्षेत्र');
    }
    if (blockId === 'about_vision') {
      return getBlockTitle('about_vision', 'संस्था के उद्देश्य, संकल्प एवं नागरिक सेवाएं');
    }
    if (blockId === 'about_appeal') {
      return getBlockTitle('about_appeal', 'बड़नगर परिवार से जुड़ने का आह्वान एवं संपर्क सूत्र');
    }
    const foundCustom = (data.customSections || []).find((cs) => cs.id === blockId);
    return foundCustom?.heading || 'कस्टम सेक्शन';
  };

  const handleMoveInnerBlock = async (blockId: string, direction: 'UP' | 'DOWN') => {
    if (!onUpdateData) return;
    const currentOrder = [...orderedBlockIds];
    const idx = currentOrder.indexOf(blockId);
    if (idx === -1) return;
    const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentOrder.length) return;

    const nextOrder = [...currentOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);

    setBlockOrder(nextOrder);
    const updated: AboutSansthaData = {
      ...data,
      blockOrder: nextOrder,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(updated));
    } catch {}
    await onUpdateData(updated);
    if (onUpdateSubSectionOrder) {
      await onUpdateSubSectionOrder(nextOrder);
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleToggleBlockVisibility = async (blockId: string) => {
    if (!onUpdateData) return;
    const current = data.hiddenBlocks || [];
    const nextHidden = current.includes(blockId)
      ? current.filter((b) => b !== blockId)
      : [...current, blockId];
    const updated: AboutSansthaData = {
      ...data,
      hiddenBlocks: nextHidden,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    setHiddenBlocks(nextHidden);
    try {
      localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(updated));
    } catch {}
    await onUpdateData(updated);
  };

  const handleToggleCustomSectionVisibility = async (secId: string) => {
    if (!onUpdateData) return;
    const nextCustom = (data.customSections || []).map((cs) =>
      cs.id === secId ? { ...cs, isHidden: !cs.isHidden } : cs
    );
    const updated: AboutSansthaData = {
      ...data,
      customSections: nextCustom,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    setCustomSections(nextCustom);
    try {
      localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(updated));
    } catch {}
    await onUpdateData(updated);
  };

  const handleQuickCreateCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateData || !quickHeading.trim()) return;
    const newSec: SansthaCustomSection = {
      id: `cs-${Date.now()}`,
      heading: quickHeading.trim(),
      content: quickContent.trim(),
      isHidden: false,
    };
    const nextCustom = [...(data.customSections || []), newSec];
    const updated: AboutSansthaData = {
      ...data,
      customSections: nextCustom,
      isCustomized: true,
      updatedAt: new Date().toISOString(),
    };
    setCustomSections(nextCustom);
    try {
      localStorage.setItem('bn_permanent_about_sanstha', JSON.stringify(updated));
    } catch {}
    await onUpdateData(updated);
    setQuickHeading('');
    setQuickContent('');
    setQuickAddModalOpen(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const {
    badgeText: aboutBadge,
    isEditing: isEditingAboutHeader,
    setIsEditing: setIsEditingAboutHeader,
    saveHeader: saveAboutHeader,
  } = usePermanentSectionHeader('about-sanstha', {
    title: data.organizationName,
    subtitle: data.tagline,
    badgeText: 'संस्था के बारे में संपूर्ण जानकारी (About Organization)',
  });

  return (
    <div className="space-y-5">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-br from-[#1e3a8a] via-blue-900 to-indigo-950 rounded-2xl p-4 sm:p-6 text-white shadow-md border border-blue-800">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <img
              src="/emblem-256.png"
              alt="हम बड़नगर वाले"
              loading="lazy"
              decoding="async"
              className="w-14 h-14 sm:w-18 sm:h-18 rounded-full object-cover border-2 border-amber-300 shadow-md shrink-0"
            />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>{aboutBadge}</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-snug">
                {data.organizationName}
              </h1>
              <p className="text-xs sm:text-sm font-bold text-orange-300">
                “{data.tagline}”
              </p>
              {data.establishedNote && (
                <p className="text-[11px] sm:text-xs text-blue-100 leading-relaxed">
                  {data.establishedNote}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canAdminEdit && onUpdateData && (
              <SectionHeaderEditButton
                isEditing={isEditingAboutHeader}
                onToggle={() => setIsEditingAboutHeader(!isEditingAboutHeader)}
                variant="dark"
              />
            )}
            <button
              type="button"
              onClick={handleShareSection}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                copiedLink
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>लिंक कॉपी हो गई!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>संस्था जानकारी शेयर करें</span>
                </>
              )}
            </button>

            {canAdminEdit && onUpdateData && (
              <>
                <button
                  type="button"
                  onClick={() => setShowReorderPanel((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black shadow-xs transition cursor-pointer ${
                    showReorderPanel
                      ? 'bg-orange-500 text-white ring-2 ring-white'
                      : 'bg-white/15 hover:bg-white/25 text-white border border-white/30'
                  }`}
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>↕️ सेक्शन ऊपर-नीचे क्रम बदलें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ नया सेक्शन बनाएं</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditing ? 'एडिट मोड बंद करें' : '✏️ संस्था जानकारी एडिट करें (Admin)'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {canAdminEdit && onUpdateData && isEditingAboutHeader && (
          <InlineSectionHeaderEditor
            initialTitle={data.organizationName}
            initialSubtitle={data.tagline}
            initialBadgeText={aboutBadge}
            hasBadge={true}
            onSave={async (next) => {
              setOrgName(next.title);
              setTagline(next.subtitle);
              await saveAboutHeader(next);
              await onUpdateData({
                ...data,
                organizationName: next.title,
                tagline: next.subtitle,
                isCustomized: true,
                updatedAt: new Date().toISOString(),
              });
              setSaveSuccess(true);
              setTimeout(() => setSaveSuccess(false), 3000);
            }}
            onCancel={() => setIsEditingAboutHeader(false)}
          />
        )}
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>संस्था की जानकारी सफलतापूर्वक अपडेट कर दी गई है!</span>
        </div>
      )}

      {/* ADMIN FULL EDITOR PANEL */}
      {isEditing && canAdminEdit && (
        <form
          onSubmit={handleSaveChanges}
          className="bg-white rounded-2xl border-2 border-amber-400 p-4 sm:p-6 shadow-lg space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-600" />
                <span>संस्था परिचय एवं सोशल मीडिया जानकारी एडिट करें (Admin Editor)</span>
              </h2>
              <p className="text-xs text-slate-500">
                यहाँ से आप संस्था के बारे में लिखी हर जानकारी और सोशल मीडिया विवरण को आवश्यकतानुसार बदल सकते हैं।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Basic Titles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संस्था का मुख्य नाम *
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संस्था का ध्येय वाक्य (Tagline) *
              </label>
              <input
                type="text"
                required
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              उप-शीर्षक / संक्षिप्त पट्टी
            </label>
            <input
              type="text"
              value={establishedNote}
              onChange={(e) => setEstablishedNote(e.target.value)}
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Intro & History */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संस्था का मुख्य परिचय (पैराग्राफ 1)
              </label>
              <textarea
                rows={4}
                value={introParagraph}
                onChange={(e) => setIntroParagraph(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संस्था की पृष्ठभूमि एवं उद्देश्य (पैराग्राफ 2)
              </label>
              <textarea
                rows={4}
                value={detailedHistory}
                onChange={(e) => setDetailedHistory(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Vision & Mission Points */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                संस्था के प्रमुख उद्देश्य एवं संकल्प बिंदु (Vision & Mission)
              </label>
              <button
                type="button"
                onClick={() => setVisionPoints((prev) => [...prev, ''])}
                className="px-2.5 py-1 rounded-lg bg-[#1e3a8a] text-white text-[11px] font-bold cursor-pointer"
              >
                + नया बिंदु जोड़ें
              </button>
            </div>
            {visionPoints.map((pt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 w-5">{idx + 1}.</span>
                <input
                  type="text"
                  value={pt}
                  onChange={(e) =>
                    setVisionPoints((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder="उद्देश्य या कार्य बिंदु लिखें..."
                  className="flex-1 p-2 text-xs rounded-lg border border-slate-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setVisionPoints((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Core Pillars */}
          <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-blue-950">
                संस्था के प्रमुख प्रकल्प (Core Pillars)
              </label>
              <button
                type="button"
                onClick={() =>
                  setPillars((prev) => [
                    ...prev,
                    { id: `pil-${Date.now()}`, title: '', description: '' },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
              >
                + नया प्रकल्प जोड़ें
              </button>
            </div>
            {pillars.map((pil, idx) => (
              <div
                key={pil.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2.5 rounded-xl border border-blue-200 items-start"
              >
                <input
                  type="text"
                  value={pil.title}
                  onChange={(e) =>
                    setPillars((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p))
                    )
                  }
                  placeholder="प्रकल्प का नाम (उदा. रक्तदान अभियान)"
                  className="sm:col-span-4 p-2 text-xs rounded-lg border border-slate-300 font-bold"
                />
                <input
                  type="text"
                  value={pil.description}
                  onChange={(e) =>
                    setPillars((prev) =>
                      prev.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p
                      )
                    )
                  }
                  placeholder="प्रकल्प का विवरण..."
                  className="sm:col-span-7 p-2 text-xs rounded-lg border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() => setPillars((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Social Media Section Editor */}
          <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-black text-orange-950 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-orange-600" />
                <span>
                  सभी सोशल मीडिया पर &quot;हम बड़नगर वाले&quot; संचालन की जानकारी एडिट करें
                </span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setSocialChannels((prev) => [
                    ...prev,
                    {
                      id: `soc-${Date.now()}`,
                      platform: '',
                      pageName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
                      handle: '@humbarnagarwale',
                      url: 'https://',
                      description: '',
                    },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-orange-600 text-white text-[11px] font-bold cursor-pointer"
              >
                + नया सोशल मीडिया प्लेटफॉर्म जोड़ें
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                सोशल मीडिया सेक्शन का शीर्षक
              </label>
              <input
                type="text"
                value={socialHeading}
                onChange={(e) => setSocialHeading(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-orange-300 bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                सोशल मीडिया संचालन का मुख्य विवरण
              </label>
              <textarea
                rows={3}
                value={socialDesc}
                onChange={(e) => setSocialDesc(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-orange-300 bg-white"
              />
            </div>

            <div className="space-y-2.5">
              {socialChannels.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="bg-white p-3 rounded-xl border border-orange-200 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={sc.platform}
                      onChange={(e) =>
                        setSocialChannels((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, platform: e.target.value } : item
                          )
                        )
                      }
                      placeholder="प्लेटफॉर्म (उदा. Facebook / Instagram)"
                      className="p-2 text-xs rounded-lg border border-slate-300 font-bold"
                    />
                    <input
                      type="text"
                      value={sc.pageName}
                      onChange={(e) =>
                        setSocialChannels((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, pageName: e.target.value } : item
                          )
                        )
                      }
                      placeholder="पेज/चैनल नाम (हम बड़नगर वाले)"
                      className="p-2 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      type="text"
                      value={sc.handle}
                      onChange={(e) =>
                        setSocialChannels((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, handle: e.target.value } : item
                          )
                        )
                      }
                      placeholder="हैंडल / आईडी (उदा. @humbarnagarwale)"
                      className="p-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={sc.url}
                      onChange={(e) =>
                        setSocialChannels((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item
                          )
                        )
                      }
                      placeholder="पेज / चैनल लिंक (https://...)"
                      className="sm:col-span-5 p-2 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      type="text"
                      value={sc.description}
                      onChange={(e) =>
                        setSocialChannels((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, description: e.target.value } : item
                          )
                        )
                      }
                      placeholder="विवरण..."
                      className="sm:col-span-6 p-2 text-xs rounded-lg border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSocialChannels((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="sm:col-span-1 p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Extra Sections */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-950">
                अतिरिक्त कस्टम जानकारी सेक्शन (आवश्यकतानुसार नया पैराग्राफ/सेक्शन जोड़ें)
              </label>
              <button
                type="button"
                onClick={() =>
                  setCustomSections((prev) => [
                    ...prev,
                    { id: `cs-${Date.now()}`, heading: '', content: '' },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
              >
                + नया सेक्शन जोड़ें
              </button>
            </div>
            {customSections.map((cs, idx) => (
              <div
                key={cs.id}
                className="bg-white p-3 rounded-xl border border-amber-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={cs.heading}
                    onChange={(e) =>
                      setCustomSections((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, heading: e.target.value } : item
                        )
                      )
                    }
                    placeholder="सेक्शन शीर्षक (उदा. संस्था कार्यकारिणी / आगामी लक्ष्य)"
                    className="flex-1 p-2 text-xs rounded-lg border border-slate-300 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCustomSections((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={cs.content}
                  onChange={(e) =>
                    setCustomSections((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, content: e.target.value } : item
                      )
                    )
                  }
                  placeholder="पूरी जानकारी लिखें..."
                  className="w-full p-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
            ))}
          </div>

          {/* Citizen Appeal & Contact Info */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              नागरिकों से जुड़ने की अपील (Appeal Message)
            </label>
            <textarea
              rows={2}
              value={appealText}
              onChange={(e) => setAppealText(e.target.value)}
              className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संस्था कार्यालय / स्थान पता
              </label>
              <input
                type="text"
                value={officeAddress}
                onChange={(e) => setOfficeAddress(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                संपर्क मोबाइल नंबर
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                आधिकारिक ईमेल आईडी
              </label>
              <input
                type="text"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'सुरक्षित हो रहा है...' : 'संस्था जानकारी सुरक्षित करें'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Quick Add Sub-Section Modal inside AboutSansthaView */}
      {quickAddModalOpen && canAdminEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>संस्था जानकारी में नया अंदरूनी सेक्शन बनाएं</span>
              </h3>
              <button
                type="button"
                onClick={() => setQuickAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleQuickCreateCustomSection} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  नए सेक्शन का शीर्षक (Heading) *
                </label>
                <input
                  type="text"
                  required
                  value={quickHeading}
                  onChange={(e) => setQuickHeading(e.target.value)}
                  placeholder="उदा. संस्था कार्यकारिणी / वार्षिक उपलब्धियां / विशेष प्रकल्प"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  विवरण / सामग्री (Content) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={quickContent}
                  onChange={(e) => setQuickContent(e.target.value)}
                  placeholder="पूरी जानकारी लिखें..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setQuickAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                  सेक्शन जोड़ें व सेव करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN INNER SECTION REORDER PANEL */}
      {canAdminEdit && onUpdateData && showReorderPanel && (
        <div className="bg-indigo-50/90 rounded-2xl border-2 border-indigo-300 p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 pb-2.5">
            <div>
              <h3 className="text-sm sm:text-base font-black text-indigo-950 flex items-center gap-2">
                <ArrowUpDown className="w-4 h-4 text-indigo-700" />
                <span>“संस्था के बारे में” के अंदर के सभी सेक्शन को ऊपर-नीचे (Reorder) करें</span>
              </h3>
              <p className="text-[11px] text-indigo-700 font-medium">
                यहाँ से या सीधे नीचे प्रत्येक सेक्शन कार्ड के कोने में दिए गए ⬆️ ऊपर / ⬇️ नीचे बटन से किसी भी सेक्शन का क्रम बदलें।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowReorderPanel(false)}
              className="px-3 py-1 rounded-lg bg-white text-indigo-900 border border-indigo-200 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
            >
              बंद करें ✕
            </button>
          </div>

          <div className="space-y-2">
            {orderedBlockIds.map((blockId, idx) => {
              const customSec = (data.customSections || []).find((c) => c.id === blockId);
              const hidden = customSec ? Boolean(customSec.isHidden) : isBlockHidden(blockId);
              return (
                <div
                  key={blockId}
                  className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border bg-white shadow-2xs ${
                    hidden ? 'border-rose-300 opacity-75' : 'border-indigo-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#1e3a8a] text-white text-xs font-black flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        {getInnerBlockLabel(blockId)}
                      </p>
                      <span className="text-[10px] font-bold text-slate-500">
                        {customSec ? 'कस्टम सेक्शन' : 'मुख्य संस्था सेक्शन'}
                        {hidden ? ' • 🔴 हाईड (Hidden)' : ' • 🟢 सक्रिय'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveInnerBlock(blockId, 'UP')}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-35 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      title="इस सेक्शन को ऊपर ले जाएं"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>ऊपर</span>
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedBlockIds.length - 1}
                      onClick={() => handleMoveInnerBlock(blockId, 'DOWN')}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-35 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      title="इस सेक्शन को नीचे ले जाएं"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>नीचे</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DYNAMICALLY ORDERED INNER SECTIONS OF "संस्था के बारे में" */}
      {orderedBlockIds.map((blockId, blockIdx) => {
        const isFirstBlock = blockIdx === 0;
        const isLastBlock = blockIdx === orderedBlockIds.length - 1;

        const renderReorderButtons = (darkTheme = false) =>
          canAdminEdit && onUpdateData ? (
            <div
              className={`inline-flex items-center gap-1 rounded-lg p-0.5 ${
                darkTheme
                  ? 'bg-white/15 border border-white/25'
                  : 'bg-indigo-50 border border-indigo-200'
              }`}
            >
              <span
                className={`px-1.5 text-[10px] font-black ${
                  darkTheme ? 'text-amber-300' : 'text-indigo-900'
                }`}
              >
                #{blockIdx + 1}
              </span>
              <button
                type="button"
                disabled={isFirstBlock}
                onClick={() => handleMoveInnerBlock(blockId, 'UP')}
                className={`px-2 py-1 rounded-md text-[11px] font-black flex items-center gap-0.5 disabled:opacity-30 cursor-pointer ${
                  darkTheme
                    ? 'bg-white/20 hover:bg-white/30 text-white'
                    : 'bg-white hover:bg-indigo-100 text-indigo-900 shadow-2xs'
                }`}
                title="इस सेक्शन को ऊपर करें"
              >
                <ArrowUp className="w-3 h-3" />
                <span>ऊपर</span>
              </button>
              <button
                type="button"
                disabled={isLastBlock}
                onClick={() => handleMoveInnerBlock(blockId, 'DOWN')}
                className={`px-2 py-1 rounded-md text-[11px] font-black flex items-center gap-0.5 disabled:opacity-30 cursor-pointer ${
                  darkTheme
                    ? 'bg-white/20 hover:bg-white/30 text-white'
                    : 'bg-white hover:bg-indigo-100 text-indigo-900 shadow-2xs'
                }`}
                title="इस सेक्शन को नीचे करें"
              >
                <ArrowDown className="w-3 h-3" />
                <span>नीचे</span>
              </button>
            </div>
          ) : null;

        // 1. संस्था का परिचय एवं उद्देश्य कार्ड
        if (blockId === 'about_intro') {
          if (!canAdminEdit && isBlockHidden('about_intro')) return null;
          return (
            <div
              key={blockId}
              className={`bg-white rounded-2xl border p-4 sm:p-6 shadow-2xs space-y-4 ${
                isBlockHidden('about_intro') ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#1e3a8a]" />
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    {getBlockTitle(
                      'about_intro',
                      '“हम बड़नगर वाले” सामाजिक संस्था का परिचय एवं पृष्ठभूमि'
                    )}
                  </h2>
                  {canAdminEdit && isBlockHidden('about_intro') && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                      🔴 हाईड (Hidden)
                    </span>
                  )}
                </div>
                {canAdminEdit && onUpdateData && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderReorderButtons(false)}
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>एडिट</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlockVisibility('about_intro')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        isBlockHidden('about_intro')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-950 border border-amber-300'
                      }`}
                    >
                      {isBlockHidden('about_intro') ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>दिखाएं</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>हाईड करें</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                {data.introParagraph}
              </p>

              {data.detailedHistoryAndPurpose && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                  {data.detailedHistoryAndPurpose}
                </p>
              )}
            </div>
          );
        }

        // 2. सभी सोशल मीडिया पर "हम बड़नगर वाले" के नाम से संचालन
        if (blockId === 'about_social') {
          if (!canAdminEdit && isBlockHidden('about_social')) return null;
          return (
            <div
              key={blockId}
              className={`bg-gradient-to-br from-orange-50 via-amber-50/70 to-white rounded-2xl border-2 p-4 sm:p-6 shadow-xs space-y-4 ${
                isBlockHidden('about_social') ? 'border-rose-400 opacity-85' : 'border-orange-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-orange-600 text-white text-[11px] font-black shadow-2xs">
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>डिजिटल एवं सोशल मीडिया जनसंपर्क अभियान</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-xl font-black text-slate-900 leading-snug">
                      {getBlockTitle('about_social', data.socialMediaHeading)}
                    </h2>
                    {canAdminEdit && isBlockHidden('about_social') && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                        🔴 हाईड (Hidden)
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {data.socialMediaDescription}
                  </p>
                </div>
                {canAdminEdit && onUpdateData && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {renderReorderButtons(false)}
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-blue-900 border border-orange-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>एडिट</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlockVisibility('about_social')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        isBlockHidden('about_social')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-amber-950 border border-orange-300'
                      }`}
                    >
                      {isBlockHidden('about_social') ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>दिखाएं</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>हाईड करें</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {(data.socialChannels || []).map((channel) => (
                  <div
                    key={channel.id}
                    className="bg-white rounded-2xl p-4 border border-orange-200 shadow-2xs flex flex-col justify-between gap-3 hover:border-orange-400 transition"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1e3a8a] border border-blue-200 text-[11px] font-extrabold">
                          {channel.platform}
                        </span>
                        {channel.handle && (
                          <span className="text-[11px] font-mono font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                            {channel.handle}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5 pt-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{channel.pageName}</span>
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {channel.description}
                      </p>
                    </div>

                    {channel.url && sanitizeUrl(channel.url, '') && (
                      <a
                        href={sanitizeUrl(channel.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-[#1e3a8a] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>पेज / चैनल से जुड़ें</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        }

        // 3. संस्था के प्रमुख प्रकल्प एवं जनसेवा स्तंभ
        if (blockId === 'about_pillars') {
          if (
            !data.pillars ||
            data.pillars.length === 0 ||
            (!canAdminEdit && isBlockHidden('about_pillars'))
          ) {
            return null;
          }
          return (
            <div
              key={blockId}
              className={`bg-white rounded-2xl border p-4 sm:p-6 shadow-2xs space-y-4 ${
                isBlockHidden('about_pillars') ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-orange-600" />
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    {getBlockTitle(
                      'about_pillars',
                      'संस्था के प्रमुख जनसेवा प्रकल्प एवं कार्यक्षेत्र'
                    )}
                  </h2>
                  {canAdminEdit && isBlockHidden('about_pillars') && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                      🔴 हाईड (Hidden)
                    </span>
                  )}
                </div>
                {canAdminEdit && onUpdateData && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderReorderButtons(false)}
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>एडिट</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlockVisibility('about_pillars')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        isBlockHidden('about_pillars')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-950 border border-amber-300'
                      }`}
                    >
                      {isBlockHidden('about_pillars') ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>दिखाएं</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>हाईड करें</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {data.pillars.map((pillar) => (
                  <div
                    key={pillar.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-1.5"
                  >
                    <h3 className="text-sm font-black text-[#1e3a8a]">{pillar.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        // 4. संस्था के मुख्य उद्देश्य व संकल्प बिंदु
        if (blockId === 'about_vision') {
          if (
            !data.visionMissionPoints ||
            data.visionMissionPoints.length === 0 ||
            (!canAdminEdit && isBlockHidden('about_vision'))
          ) {
            return null;
          }
          return (
            <div
              key={blockId}
              className={`bg-white rounded-2xl border p-4 sm:p-6 shadow-2xs space-y-4 ${
                isBlockHidden('about_vision') ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    {getBlockTitle(
                      'about_vision',
                      'संस्था के उद्देश्य, संकल्प एवं नागरिक सेवाएं'
                    )}
                  </h2>
                  {canAdminEdit && isBlockHidden('about_vision') && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                      🔴 हाईड (Hidden)
                    </span>
                  )}
                </div>
                {canAdminEdit && onUpdateData && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderReorderButtons(false)}
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>एडिट</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlockVisibility('about_vision')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        isBlockHidden('about_vision')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-950 border border-amber-300'
                      }`}
                    >
                      {isBlockHidden('about_vision') ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>दिखाएं</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>हाईड करें</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {data.visionMissionPoints.map((point, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/50 border border-blue-100"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#1e3a8a] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                      {point}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        // 5. नागरिकों से अपील एवं संपर्क सूत्र
        if (blockId === 'about_appeal') {
          if (!canAdminEdit && isBlockHidden('about_appeal')) return null;
          return (
            <div
              key={blockId}
              className={`bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-4 sm:p-6 text-white space-y-4 shadow-md ${
                isBlockHidden('about_appeal') ? 'ring-2 ring-rose-500 opacity-85' : ''
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <HeartHandshake className="w-4 h-4" />
                      <span>
                        {getBlockTitle('about_appeal', 'बड़नगर परिवार से जुड़ने का आह्वान')}
                      </span>
                    </span>
                    {canAdminEdit && isBlockHidden('about_appeal') && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                        🔴 हाईड (Hidden)
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                    {data.citizenAppealText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canAdminEdit && onUpdateData && (
                    <>
                      {renderReorderButtons(true)}
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlockVisibility('about_appeal')}
                        className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {isBlockHidden('about_appeal') ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>दिखाएं</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>हाईड करें</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                  {onNavigateMembership && (
                    <button
                      type="button"
                      onClick={onNavigateMembership}
                      className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black flex items-center justify-center gap-2 shrink-0 shadow-sm transition cursor-pointer"
                    >
                      <Users2 className="w-4 h-4" />
                      <span>संस्था सदस्यता ग्रहण करें</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-blue-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>{data.officeAddress}</span>
                </div>
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
                  <a
                    href={`tel:${String(data.contactPhone || '').replace(/[^\d+]/g, '')}`}
                    className="hover:underline font-bold"
                  >
                    हेल्पलाइन: +91 {data.contactPhone}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{data.contactEmail}</span>
                </div>
              </div>
            </div>
          );
        }

        // 6. एडमिन द्वारा जोड़े गए अतिरिक्त कस्टम सेक्शन
        const customSec = (data.customSections || []).find((cs) => cs.id === blockId);
        if (!customSec) return null;
        if (!canAdminEdit && customSec.isHidden) return null;

        return (
          <div
            key={customSec.id}
            className={`bg-white rounded-2xl border p-4 sm:p-6 shadow-2xs space-y-2.5 ${
              customSec.isHidden ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900">{customSec.heading}</h2>
                {canAdminEdit && customSec.isHidden && (
                  <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                    🔴 हाईड (Hidden)
                  </span>
                )}
              </div>
              {canAdminEdit && onUpdateData && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderReorderButtons(false)}
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>एडिट</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCustomSectionVisibility(customSec.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      customSec.isHidden
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-100 text-amber-950 border border-amber-300'
                    }`}
                  >
                    {customSec.isHidden ? (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>दिखाएं</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>हाईड करें</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {customSec.content}
            </p>
          </div>
        );
      })}
    </div>
  );
};
