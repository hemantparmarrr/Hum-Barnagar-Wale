import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ListSeeMoreBar } from './ListSeeMoreBar';
import {
  Bus,
  Train,
  Clock,
  MapPin,
  Plus,
  Edit3,
  Trash2,
  Search,
  X,
  ArrowRight,
  Eye,
  EyeOff,
  Share2,
  Check,
  Sparkles,
  ArrowUp,
  ArrowDown,
  User as UserIcon,
  Phone,
  ShieldCheck,
  Settings,
  RotateCcw,
  Save,
  Radio,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileImage,
  Loader2,
} from 'lucide-react';
import {
  TransportTimetableItem,
  TransportMode,
  User,
} from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import { saveAdminSettingToFirestore } from '../firebase';
import { TimetableOfflineDownloadButtons } from './TransportTimetableExportBar';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';
import {
  MajorRouteKey,
  MAJOR_TRANSPORT_ROUTES,
  matchesMajorRoute,
  getLatestUpdatedIso,
  formatHindiDate,
  formatCompactDate,
  TimetableExportPayload,
  downloadTimetableAsImage,
} from '../utils/transportTimetableExport';

interface SyncedHorizontalTableContainerProps {
  children: React.ReactNode;
  rowCount: number;
  accent?: 'orange' | 'blue' | 'emerald';
}

const SyncedHorizontalTableContainer: React.FC<SyncedHorizontalTableContainerProps> = ({
  children,
  rowCount,
  accent = 'orange',
}) => {
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  const [maxScrollLeft, setMaxScrollLeft] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [isExpandedFullHeight, setIsExpandedFullHeight] = useState(false);

  const shouldUseScrollBox = rowCount > 8 && !isExpandedFullHeight;

  const updateScrollMetrics = useCallback(() => {
    const tableEl = tableScrollRef.current;
    if (!tableEl) return;
    const sw = tableEl.scrollWidth;
    const cw = tableEl.clientWidth;
    const sl = tableEl.scrollLeft;
    const maxSl = Math.max(0, sw - cw);
    setMaxScrollLeft(maxSl);
    setScrollLeft(Math.min(sl, maxSl));
    setHasOverflow(maxSl > 4);
  }, []);

  useEffect(() => {
    const tableEl = tableScrollRef.current;
    if (!tableEl) return;
    updateScrollMetrics();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            updateScrollMetrics();
          })
        : null;

    if (ro) {
      ro.observe(tableEl);
      const innerTable = tableEl.querySelector('table');
      if (innerTable) ro.observe(innerTable);
    }

    window.addEventListener('resize', updateScrollMetrics);
    const rafId = window.requestAnimationFrame(updateScrollMetrics);

    return () => {
      window.removeEventListener('resize', updateScrollMetrics);
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [updateScrollMetrics, rowCount, isExpandedFullHeight]);

  const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextLeft = Number(e.target.value) || 0;
    const tableEl = tableScrollRef.current;
    setScrollLeft(nextLeft);
    if (tableEl) {
      tableEl.scrollLeft = nextLeft;
    }
  };

  const handleTableScroll = () => {
    updateScrollMetrics();
  };

  const scrollHorizontalBy = (delta: number) => {
    const tableEl = tableScrollRef.current;
    if (!tableEl) return;
    tableEl.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.shiftKey) return;
    const tableEl = tableScrollRef.current;
    if (!tableEl || !hasOverflow) return;
    if (Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      tableEl.scrollLeft += e.deltaY;
    }
  };

  const canScrollLeft = scrollLeft > 4;
  const canScrollRight = scrollLeft < maxScrollLeft - 4;

  const barBgClass =
    accent === 'blue'
      ? 'bg-blue-50/95 border-blue-200 text-blue-950'
      : accent === 'emerald'
      ? 'bg-emerald-50/95 border-emerald-200 text-emerald-950'
      : 'bg-orange-50/95 border-orange-200 text-orange-950';

  const btnActiveClass =
    accent === 'blue'
      ? 'bg-[#1e3a8a] hover:bg-blue-900 text-white border-blue-900'
      : accent === 'emerald'
      ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800'
      : 'bg-orange-600 hover:bg-orange-700 text-white border-orange-700';

  const sliderAccentClass =
    accent === 'blue'
      ? 'accent-[#1e3a8a]'
      : accent === 'emerald'
      ? 'accent-emerald-700'
      : 'accent-orange-600';

  const showControlBar = hasOverflow || rowCount > 8;

  return (
    <div className="relative">
      {showControlBar && (
        <div
          className={`sticky top-[54px] sm:top-[62px] z-20 border-b px-2.5 sm:px-3.5 py-2 backdrop-blur-md shadow-2xs ${barBgClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasOverflow ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5 flex-1 min-w-[220px]">
                <button
                  type="button"
                  onClick={() => scrollHorizontalBy(-280)}
                  disabled={!canScrollLeft}
                  className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg border text-[11px] font-black transition shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    canScrollLeft
                      ? btnActiveClass
                      : 'bg-white text-slate-500 border-slate-300'
                  }`}
                  title="लिस्ट को बाईं ओर खिसकाएं"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>बाएँ</span>
                </button>

                {/* Always-visible 2-way synchronized horizontal slider */}
                <div className="flex-1 min-w-[100px] flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, Math.round(maxScrollLeft))}
                    value={Math.round(scrollLeft)}
                    onChange={handleRangeChange}
                    aria-label="लिस्ट को बाएँ-दाएँ स्क्रॉल करें"
                    title="दाएँ-बाएँ स्क्रॉल करने के लिए स्लाइडर खींचें"
                    className={`w-full h-2 rounded-lg bg-white border border-slate-300 cursor-ew-resize ${sliderAccentClass}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => scrollHorizontalBy(280)}
                  disabled={!canScrollRight}
                  className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg border text-[11px] font-black transition shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    canScrollRight
                      ? btnActiveClass
                      : 'bg-white text-slate-500 border-slate-300'
                  }`}
                  title="लिस्ट को दाईं ओर खिसकाएं"
                >
                  <span>दाएँ</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="text-[11px] font-bold opacity-80">
                कुल {rowCount} प्रविष्टियाँ
              </div>
            )}

            {rowCount > 8 && (
              <button
                type="button"
                onClick={() => setIsExpandedFullHeight((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-black transition shrink-0 cursor-pointer"
                title={
                  isExpandedFullHeight
                    ? 'टेबल को स्क्रीन के अंदर स्क्रॉल बॉक्स में देखें'
                    : 'पूरी लिस्ट एक साथ खोलकर देखें'
                }
              >
                {isExpandedFullHeight ? (
                  <>
                    <Minimize2 className="w-3 h-3" />
                    <span>बॉक्स व्यू</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3" />
                    <span>पूरी लिस्ट खोलें</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      <div
        ref={tableScrollRef}
        onScroll={handleTableScroll}
        onWheel={handleWheelScroll}
        className={`overflow-x-auto ${
          shouldUseScrollBox ? 'max-h-[70vh] overflow-y-auto' : ''
        }`}
      >
        {children}
      </div>
    </div>
  );
};

interface TransportTimetableViewProps {
  items: TransportTimetableItem[];
  activeSubTab?: 'ALL' | 'BUS' | 'TRAIN' | 'OUTSTATION_BUS';
  onChangeSubTab?: (sub: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS') => void;
  onAddItem?: (
    item: Omit<TransportTimetableItem, 'id' | 'createdAt'>
  ) => Promise<void> | void;
  onUpdateItem?: (
    id: string,
    item: Partial<TransportTimetableItem>
  ) => Promise<void> | void;
  onReorderItems?: (
    updates: Array<{ id: string; sortOrder: number | null }>
  ) => Promise<void> | void;
  onDeleteItem?: (id: string) => Promise<void> | void;
  canManage?: boolean; // Admin or Promoted User for transport section
  readOnly?: boolean; // Public View read-only mode
  currentUser?: User | null;
  onOpenAuthModal?: () => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export interface TransportFormConfig {
  // Outstation Bus Form Labels
  outstationModalTitle: string;
  outstationModalSubtitle: string;
  outstationBannerText: string;
  originCityLabel: string;
  originCityPlaceholder: string;
  cityPresets: string[];
  outstationNameLabel: string;
  outstationNamePlaceholder: string;
  outstationDepTimeLabel: string;
  outstationDepTimePlaceholder: string;
  outstationArrTimeLabel: string;
  outstationArrTimePlaceholder: string;
  busTypeLabel: string;
  serviceTypeOptions: string[];
  outstationStopsLabel: string;
  outstationStopsPlaceholder: string;
  addedBusStopsTitle: string;
  notesLabel: string;
  busNotesPlaceholder: string;
  submitterBoxTitle: string;
  // Barnagar Bus Form Labels
  busModalTitle: string;
  busNameLabel: string;
  busNamePlaceholder: string;
  busDepTimeLabel: string;
  busDepTimePlaceholder: string;
  busStopsLabel: string;
  busStopsPlaceholder: string;
  // Train Form Labels
  trainModalTitle: string;
  trainNameLabel: string;
  trainNamePlaceholder: string;
  trainTypeLabel: string;
  trainStopsLabel: string;
  trainStopsPlaceholder: string;
  addedTrainStopsTitle: string;
  trainNotesPlaceholder: string;
}

const DEFAULT_FORM_CONFIG: TransportFormConfig = {
  outstationModalTitle: 'अन्य शहर से बड़नगर के लिए बाहरी बस जोड़ें',
  outstationModalSubtitle:
    'बस का नाम, प्रस्थान समय, बस का प्रकार (लोकल/फास्ट/स्लीपर) और बस स्टॉपेज की रूट लिस्ट दर्ज करें',
  outstationBannerText:
    'बाहरी बस — अन्य शहरों से बड़नगर आने वाली बस की जानकारी जोड़ें',
  originCityLabel: 'किस शहर से बड़नगर के लिए यह बस मिलती है? *',
  originCityPlaceholder:
    'शहर का नाम लिखें (जैसे उज्जैन, इंदौर, रतलाम, बदनावर)...',
  cityPresets: [
    'उज्जैन',
    'इंदौर',
    'रतलाम',
    'बदनावर / धार',
    'भोपाल / देवास',
    'नागदा / खाचरौद',
    'मंदसौर / नीमच',
  ],
  outstationNameLabel: '1. बाहरी बस का नाम (कहाँ से बड़नगर) *',
  outstationNamePlaceholder: 'उदा. महाकाल बस सर्विस (उज्जैन से बड़नगर)',
  outstationDepTimeLabel: '2. उस शहर से बस छूटने का समय *',
  outstationDepTimePlaceholder: 'उदा. प्रातः 07:30 बजे (इंदौर से)',
  outstationArrTimeLabel: 'बड़नगर पहुँचने का समय (वैकल्पिक)',
  outstationArrTimePlaceholder: 'उदा. प्रातः 10:00 बजे (बड़नगर बस स्टैंड आगमन)',
  busTypeLabel: '3. बस का प्रकार (लोकल / फास्ट / स्लीपर) *',
  serviceTypeOptions: [
    'लोकल',
    'फास्ट',
    'स्लीपर',
    'लोकल / फास्ट',
    'फास्ट / स्लीपर',
    'सुपरफास्ट',
  ],
  outstationStopsLabel:
    '4. बाहरी बस कहाँ-कहाँ से होकर बड़नगर आती है (रूट / बस स्टॉपेज की लिस्ट) *',
  outstationStopsPlaceholder:
    'बस स्टॉपेज लिखें (जैसे उज्जैन, इंगोरिया, बड़नगर)...',
  addedBusStopsTitle: 'जोड़े गए बस स्टॉपेज',
  notesLabel: 'अतिरिक्त जानकारी / टिप्पणी (वैकल्पिक)',
  busNotesPlaceholder: 'उदा. प्रतिदिन उपलब्ध / बड़नगर बस स्टैंड',
  submitterBoxTitle:
    'जानकारी डालने वाले यूजर का विवरण (केवल एडमिन को दिखेगा)',
  busModalTitle: 'नई बस समय सारणी जोड़ें',
  busNameLabel: '1. बस का नाम *',
  busNamePlaceholder: 'उदा. चामुंडा ट्रेवल्स (बड़नगर - इंदौर)',
  busDepTimeLabel: '2. बस प्रस्थान का समय (Departure Time) *',
  busDepTimePlaceholder: 'उदा. प्रातः 07:15 बजे / दोपहर 02:30 बजे',
  busStopsLabel: '4. बस कहाँ-कहाँ जाती है (रूट / बस स्टॉपेज की लिस्ट) *',
  busStopsPlaceholder: 'बस स्टॉपेज लिखें (जैसे बड़नगर, इंगोरिया, उज्जैन)...',
  trainModalTitle: 'नई ट्रेन समय सारणी जोड़ें',
  trainNameLabel: '1. कहाँ से कहाँ तक (ट्रेन का नाम) *',
  trainNamePlaceholder: 'उदा. दिल्ली – इन्दौर / रतलाम – डॉ. अम्बेडकर नगर',
  trainTypeLabel: '3. ट्रेन का प्रकार (लोकल / फास्ट / स्लीपर) *',
  trainStopsLabel: '4. ट्रेन कहाँ-कहाँ जाती है (स्टेशन / रूट की लिस्ट) *',
  trainStopsPlaceholder:
    'रेलवे स्टेशन लिखें (जैसे रतलाम, बड़नगर, फतेहाबाद, इन्दौर)...',
  addedTrainStopsTitle: 'जोड़े गए रेलवे स्टेशन',
  trainNotesPlaceholder: 'उदा. प्रतिदिन उपलब्ध / प्लेटफॉर्म क्र. 1',
};

const FORM_CONFIG_STORAGE_KEY = 'bn_transport_form_config_v1';

export const TransportTimetableView: React.FC<TransportTimetableViewProps> = ({
  items,
  activeSubTab = 'BUS',
  onChangeSubTab,
  onAddItem,
  onUpdateItem,
  onReorderItems,
  onDeleteItem,
  canManage = false,
  readOnly = false,
  currentUser = null,
  onOpenAuthModal,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const hideBusSub = hiddenSubSections.includes('transport_bus');
  const hideTrainSub = hiddenSubSections.includes('transport_train');
  const hideOutstationSub = hiddenSubSections.includes('transport_outstation_bus');
  const orderedTransportSubs = useMemo(
    () =>
      orderSubSectionItems(
        [
          { id: 'transport_bus', tab: 'BUS' as const, label: 'बस समय सारणी' },
          { id: 'transport_train', tab: 'TRAIN' as const, label: 'ट्रेन समय सारणी' },
          {
            id: 'transport_outstation_bus',
            tab: 'OUTSTATION_BUS' as const,
            label: 'बाहरी बस — अन्य शहरों से बड़नगर',
          },
        ],
        subSectionOrder
      ),
    [subSectionOrder]
  );
  const hiddenTransportSubCount = orderedTransportSubs.filter((s) =>
    hiddenSubSections.includes(s.id)
  ).length;

  const requestedSubTab: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS' =
    activeSubTab === 'TRAIN'
      ? 'TRAIN'
      : activeSubTab === 'OUTSTATION_BUS'
      ? 'OUTSTATION_BUS'
      : 'BUS';

  const effectiveSubTab: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS' =
    (requestedSubTab === 'BUS' && !hideBusSub) ||
    (requestedSubTab === 'TRAIN' && !hideTrainSub) ||
    (requestedSubTab === 'OUTSTATION_BUS' && !hideOutstationSub)
      ? requestedSubTab
      : !hideBusSub
      ? 'BUS'
      : !hideTrainSub
      ? 'TRAIN'
      : 'OUTSTATION_BUS';

  const headerMeta = usePermanentSectionHeader('transport', {
    title: 'वाहन समय सारणी (बस, ट्रेन एवं बाहरी बस)',
    subtitle:
      'बड़नगर से चलने वाली बसों, बड़नगर रेलवे स्टेशन की ट्रेनों (अप एवं डाउन) तथा अन्य शहरों से बड़नगर आने के लिए मिलने वाली बाहरी बसों की संपूर्ण समय सारणी व रूट सूची',
    badgeText: 'बड़नगर यातायात सुविधा',
  });

  // Customizable Form Config (Admin can edit & save permanently)
  const [formConfig, setFormConfig] = useState<TransportFormConfig>(() => {
    try {
      const saved = localStorage.getItem(FORM_CONFIG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_FORM_CONFIG, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_FORM_CONFIG;
  });
  const [isEditingFormConfig, setIsEditingFormConfig] = useState(false);
  const [draftFormConfig, setDraftFormConfig] =
    useState<TransportFormConfig>(formConfig);
  const [cityPresetsInput, setCityPresetsInput] = useState(
    formConfig.cityPresets.join(', ')
  );
  const [serviceTypesInput, setServiceTypesInput] = useState(
    formConfig.serviceTypeOptions.join(', ')
  );
  const [formConfigSavedToast, setFormConfigSavedToast] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch('/api/transport/form-config')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        let localParsed: any = null;
        try {
          localParsed = JSON.parse(localStorage.getItem(FORM_CONFIG_STORAGE_KEY) || 'null');
        } catch {}
        const localCust = Boolean(localParsed?.isCustomized);
        const serverCfg = data?.success && data.formConfig ? data.formConfig : null;
        const serverCust = Boolean(serverCfg?.isCustomized);
        const localTime = localParsed?.updatedAt ? new Date(localParsed.updatedAt).getTime() : 0;
        const serverTime = serverCfg?.updatedAt ? new Date(serverCfg.updatedAt).getTime() : 0;

        if (localCust && (!serverCust || localTime > serverTime)) {
          fetch('/api/transport/form-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ formConfig: localParsed }),
          }).catch(() => {});
          return;
        }

        if (
          serverCfg &&
          typeof serverCfg === 'object' &&
          Object.keys(serverCfg).length > 0 &&
          (!localCust || serverCust)
        ) {
          const merged: TransportFormConfig = {
            ...DEFAULT_FORM_CONFIG,
            ...serverCfg,
          };
          setFormConfig(merged);
          setDraftFormConfig(merged);
          setCityPresetsInput((merged.cityPresets || []).join(', '));
          setServiceTypesInput((merged.serviceTypeOptions || []).join(', '));
          try {
            localStorage.setItem(
              FORM_CONFIG_STORAGE_KEY,
              JSON.stringify(merged)
            );
          } catch {}
        }
      })
      .catch(() => {});

    const handleLiveFormConfig = (e: Event) => {
      const customEv = e as CustomEvent<Partial<TransportFormConfig>>;
      const incoming = customEv.detail;
      if (incoming && typeof incoming === 'object' && Object.keys(incoming).length > 0) {
        const merged: TransportFormConfig = {
          ...DEFAULT_FORM_CONFIG,
          ...incoming,
        };
        setFormConfig(merged);
        setDraftFormConfig(merged);
        setCityPresetsInput((merged.cityPresets || []).join(', '));
        setServiceTypesInput((merged.serviceTypeOptions || []).join(', '));
        try {
          localStorage.setItem(FORM_CONFIG_STORAGE_KEY, JSON.stringify(merged));
        } catch {}
      }
    };
    window.addEventListener('bn-transport-form-config-updated', handleLiveFormConfig);

    return () => {
      mounted = false;
      window.removeEventListener('bn-transport-form-config-updated', handleLiveFormConfig);
    };
  }, []);

  const handleSaveFormConfig = async () => {
    const parsedCities = cityPresetsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedTypes = serviceTypesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nowTs = Date.now();
    const updatedConfig: TransportFormConfig & { isCustomized?: boolean; updatedAt?: string } = {
      ...draftFormConfig,
      cityPresets:
        parsedCities.length > 0 ? parsedCities : DEFAULT_FORM_CONFIG.cityPresets,
      serviceTypeOptions:
        parsedTypes.length > 0
          ? parsedTypes
          : DEFAULT_FORM_CONFIG.serviceTypeOptions,
      isCustomized: true,
      updatedAt: new Date(nowTs).toISOString(),
    };
    setFormConfig(updatedConfig);
    setDraftFormConfig(updatedConfig);
    setIsEditingFormConfig(false);
    setFormConfigSavedToast(true);
    setTimeout(() => setFormConfigSavedToast(false), 3000);
    try {
      localStorage.setItem(
        FORM_CONFIG_STORAGE_KEY,
        JSON.stringify(updatedConfig)
      );
      const rawLocks = JSON.parse(localStorage.getItem('bn_admin_lock_timestamps') || '{}');
      const nextLocks = rawLocks && typeof rawLocks === 'object' ? rawLocks : {};
      nextLocks.transportFormConfig = nowTs;
      localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(nextLocks));
    } catch {}
    saveAdminSettingToFirestore(
      'transportFormConfig',
      updatedConfig,
      currentUser?.fullName || 'सुपर एडमिन',
      nowTs,
      true
    );
    try {
      await fetch('/api/transport/form-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formConfig: updatedConfig }),
      });
    } catch {}
  };

  const handleResetFormConfig = async () => {
    const nowTs = Date.now();
    const resetCfg: TransportFormConfig & { isCustomized?: boolean; updatedAt?: string } = {
      ...DEFAULT_FORM_CONFIG,
      isCustomized: true,
      updatedAt: new Date(nowTs).toISOString(),
    };
    setFormConfig(DEFAULT_FORM_CONFIG);
    setDraftFormConfig(DEFAULT_FORM_CONFIG);
    setCityPresetsInput(DEFAULT_FORM_CONFIG.cityPresets.join(', '));
    setServiceTypesInput(DEFAULT_FORM_CONFIG.serviceTypeOptions.join(', '));
    setFormConfigSavedToast(true);
    setTimeout(() => setFormConfigSavedToast(false), 3000);
    try {
      localStorage.setItem(
        FORM_CONFIG_STORAGE_KEY,
        JSON.stringify(resetCfg)
      );
      const rawLocks = JSON.parse(localStorage.getItem('bn_admin_lock_timestamps') || '{}');
      const nextLocks = rawLocks && typeof rawLocks === 'object' ? rawLocks : {};
      nextLocks.transportFormConfig = nowTs;
      localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(nextLocks));
    } catch {}
    saveAdminSettingToFirestore(
      'transportFormConfig',
      resetCfg,
      currentUser?.fullName || 'सुपर एडमिन',
      nowTs,
      true
    );
    try {
      await fetch('/api/transport/form-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formConfig: resetCfg }),
      });
    } catch {}
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceType, setSelectedServiceType] = useState<string>('ALL');
  const [selectedOriginCity, setSelectedOriginCity] = useState<string>('ALL');
  const [selectedBusRoute, setSelectedBusRoute] = useState<MajorRouteKey | 'ALL'>('ALL');
  const [selectedTrainRoute, setSelectedTrainRoute] = useState<MajorRouteKey | 'ALL'>('ALL');
  const [selectedOutstationRoute, setSelectedOutstationRoute] = useState<MajorRouteKey | 'ALL'>('ALL');
  const [copiedModeLink, setCopiedModeLink] = useState<string | null>(null);

  const TRANSPORT_TABLE_INITIAL_ROWS = 12;
  const TRANSPORT_TABLE_STEP = 12;
  const [tableVisibleLimits, setTableVisibleLimits] = useState<Record<string, number>>({});

  useEffect(() => {
    setTableVisibleLimits({});
  }, [
    searchQuery,
    selectedServiceType,
    selectedOriginCity,
    selectedBusRoute,
    selectedTrainRoute,
    selectedOutstationRoute,
    effectiveSubTab,
  ]);

  const getTableLimit = (key: string) =>
    tableVisibleLimits[key] ?? TRANSPORT_TABLE_INITIAL_ROWS;

  const expandTableLimit = (key: string, total: number, showAll = false) => {
    setTableVisibleLimits((prev) => ({
      ...prev,
      [key]: showAll
        ? total
        : Math.min(total, (prev[key] ?? TRANSPORT_TABLE_INITIAL_ROWS) + TRANSPORT_TABLE_STEP),
    }));
  };

  const collapseTableLimit = (key: string) => {
    setTableVisibleLimits((prev) => ({
      ...prev,
      [key]: TRANSPORT_TABLE_INITIAL_ROWS,
    }));
  };

  // Add / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<TransportMode>('BUS');
  const [originCity, setOriginCity] = useState('');
  const [trainNumber, setTrainNumber] = useState('');
  const [direction, setDirection] = useState<'UP' | 'DOWN'>('UP');
  const [vehicleName, setVehicleName] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [ratlamTime, setRatlamTime] = useState('');
  const [barnagarArrivalTime, setBarnagarArrivalTime] = useState('');
  const [barnagarTime, setBarnagarTime] = useState('');
  const [indoreTime, setIndoreTime] = useState('');
  const [runningDays, setRunningDays] = useState('प्रतिदिन');
  const [serviceType, setServiceType] = useState('लोकल');
  const [routeStops, setRouteStops] = useState<string[]>([]);
  const [stopInput, setStopInput] = useState('');
  const [isModalBulkStopsMode, setIsModalBulkStopsMode] = useState(false);
  const [modalBulkStopsText, setModalBulkStopsText] = useState('');
  const [notes, setNotes] = useState('');
  const [submitterName, setSubmitterName] = useState(currentUser?.fullName || '');
  const [submitterMobile, setSubmitterMobile] = useState(currentUser?.mobile || '');
  const [submitterWard, setSubmitterWard] = useState(currentUser?.wardLocality || 'बड़नगर');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [saveToastIsWarning, setSaveToastIsWarning] = useState(false);
  const [showRepeatDetails, setShowRepeatDetails] = useState(true);

  // Inline Bus Stoppage List Editor State (Direct table edit for Admin)
  const [inlineEditingStopsId, setInlineEditingStopsId] = useState<string | null>(null);
  const [inlineStopsDraft, setInlineStopsDraft] = useState<string[]>([]);
  const [inlineNewStopInput, setInlineNewStopInput] = useState('');
  const [inlineBulkEditMode, setInlineBulkEditMode] = useState(false);
  const [inlineBulkStopsText, setInlineBulkStopsText] = useState('');
  const [inlineStopsError, setInlineStopsError] = useState<string | null>(null);

  // Live Train Running Status State (Dynamic trainNo + Automatic Today's Date)
  const [liveTrainTarget, setLiveTrainTarget] =
    useState<TransportTimetableItem | null>(null);
  const [liveTrainLoading, setLiveTrainLoading] = useState(false);
  const [liveTrainError, setLiveTrainError] = useState<string | null>(null);
  const [liveTrainData, setLiveTrainData] = useState<{
    trainNo: string;
    train_number: string;
    trainName: string;
    direction?: string;
    date: string;
    displayDate?: string;
    startDay: number;
    checkedAtTime: string;
    isRunningToday: boolean;
    runningDaysLabel: string;
    currentStation: {
      stationName: string;
      statusText: string;
      arrivalTime: string;
      departureTime: string;
      platform?: string;
    };
    delay: {
      minutes: number;
      label: string;
      isDelayed: boolean;
    };
    badnagarStatus?: {
      arrivalTime: string;
      departureTime: string;
      statusText: string;
    };
    upcomingStations: Array<{
      stationName: string;
      scheduledArrival: string;
      expectedArrival: string;
      scheduledDeparture: string;
      expectedDeparture: string;
      delayText: string;
      isBadnagar?: boolean;
      distanceNote?: string;
    }>;
    passedStations?: Array<{
      stationName: string;
      departureTime: string;
      statusText: string;
      isBadnagar?: boolean;
    }>;
    statusSummary?: string;
    sourceLabel?: string;
    groundingLinks?: Array<{ title: string; uri: string }>;
  } | null>(null);

  const getAutomaticTodayDateIST = (): { isoDate: string; displayDate: string } => {
    try {
      const now = new Date();
      const istStr = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
      const ist = new Date(istStr);
      const yyyy = ist.getFullYear();
      const mm = String(ist.getMonth() + 1).padStart(2, '0');
      const dd = String(ist.getDate()).padStart(2, '0');
      return {
        isoDate: `${yyyy}-${mm}-${dd}`,
        displayDate: `${dd}-${mm}-${yyyy}`,
      };
    } catch {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return {
        isoDate: `${yyyy}-${mm}-${dd}`,
        displayDate: `${dd}-${mm}-${yyyy}`,
      };
    }
  };

  const fetchLiveTrainStatus = async (item: TransportTimetableItem) => {
    const dynamicTrainNo = String(item.trainNumber || '')
      .trim()
      .replace(/\D/g, '') || String(item.trainNumber || '').trim();
    const { isoDate } = getAutomaticTodayDateIST();
    const startDay = 0; // Today automatically

    setLiveTrainTarget(item);
    setLiveTrainLoading(true);
    setLiveTrainError(null);
    setLiveTrainData(null);

    try {
      const response = await fetch(
        `/api/train/live-status?trainNo=${encodeURIComponent(
          dynamicTrainNo
        )}&train_number=${encodeURIComponent(
          dynamicTrainNo
        )}&date=${encodeURIComponent(isoDate)}&startDay=${startDay}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trainNo: dynamicTrainNo,
            train_number: dynamicTrainNo,
            date: isoDate,
            startDay,
            trainName: item.vehicleName,
            trainItem: item,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data?.success) {
        setLiveTrainError(
          data?.message || 'ट्रेन की लाइव स्थिति प्राप्त करने में समस्या आई। कृपया पुनः प्रयास करें।'
        );
      } else {
        setLiveTrainData(data);
      }
    } catch {
      setLiveTrainError(
        'नेटवर्क समस्या के कारण लाइव स्टेटस लोड नहीं हो सका। कृपया रिफ्रेश करें।'
      );
    } finally {
      setLiveTrainLoading(false);
    }
  };

  const visibleItems = items.filter((it) => (canManage ? true : !it.isHidden));

  const filterBySearchAndType = (list: TransportTimetableItem[]) => {
    return list.filter((it) => {
      if (selectedServiceType !== 'ALL') {
        if (
          !it.serviceType
            ?.toLowerCase()
            .includes(selectedServiceType.toLowerCase())
        ) {
          return false;
        }
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      const inName = it.vehicleName?.toLowerCase().includes(q);
      const inTrainNo = it.trainNumber?.toLowerCase().includes(q);
      const inTime = it.departureTime?.toLowerCase().includes(q);
      const inRatlam = it.ratlamTime?.toLowerCase().includes(q);
      const inBarnagarArr = it.barnagarArrivalTime?.toLowerCase().includes(q);
      const inBarnagar = it.barnagarTime?.toLowerCase().includes(q);
      const inIndore = it.indoreTime?.toLowerCase().includes(q);
      const inDays = it.runningDays?.toLowerCase().includes(q);
      const inType = it.serviceType?.toLowerCase().includes(q);
      const inOrigin = it.originCity?.toLowerCase().includes(q);
      const inStops = (it.routeStops || []).some((s) =>
        s.toLowerCase().includes(q)
      );
      return (
        inName ||
        inTrainNo ||
        inTime ||
        inRatlam ||
        inBarnagarArr ||
        inBarnagar ||
        inIndore ||
        inDays ||
        inType ||
        inOrigin ||
        inStops
      );
    });
  };

  // Helper: Convert Devanagari numerals (०-९) to standard ASCII digits (0-9)
  const toAsciiDigits = (input: string): string =>
    input.replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));

  // Helper: Parse 24-hour or Hindi/English 12-hour time string into minutes after 12:00 AM midnight (00:00 -> 0 to 23:59 -> 1439)
  const getMinutesAfterMidnight = (item: TransportTimetableItem): number => {
    const primaryRaw =
      item.mode === 'TRAIN'
        ? item.barnagarArrivalTime || item.barnagarTime || item.departureTime || ''
        : item.departureTime || item.barnagarTime || item.barnagarArrivalTime || '';
    const raw = toAsciiDigits(String(primaryRaw).trim());
    if (!raw) return 1440;

    // Inspect only the first time segment if multiple times are separated by '/', ',', '|'
    const firstSegment = raw.split(/[\/,|]+/)[0]?.trim() || raw;
    const match = firstSegment.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
    const hourOnlyMatch = !match ? firstSegment.match(/(\d{1,2})/) : null;
    if (!match && !hourOnlyMatch) return 1440;

    let hours = parseInt((match ? match[1] : hourOnlyMatch![1]), 10);
    const mins = match ? parseInt(match[2], 10) : 0;
    if (isNaN(hours) || isNaN(mins) || hours > 24 || mins >= 60) return 1440;

    const lower = firstSegment.toLowerCase();
    const isMidnightWord =
      lower.includes('मध्यरात्रि') || lower.includes('midnight');
    const isPM =
      lower.includes('pm') ||
      lower.includes('दोपहर') ||
      lower.includes('अपरान्ह') ||
      lower.includes('शाम') ||
      lower.includes('सायं') ||
      lower.includes('रात्रि') ||
      lower.includes('रात');
    const isAM =
      lower.includes('am') ||
      lower.includes('प्रातः') ||
      lower.includes('प्रात:') ||
      lower.includes('सुबह') ||
      lower.includes('भोर') ||
      lower.includes('सवेरे');

    if (hours === 24 || (isMidnightWord && hours === 12)) {
      hours = 0;
    } else if (isAM && hours === 12) {
      hours = 0;
    } else if (isPM && hours < 12) {
      hours += 12;
    }
    return ((hours % 24) * 60) + (mins % 60);
  };

  // Sort helper for Trains: Midnight 00:00 to 23:59 chronological schedule by default, respecting Admin custom sortOrder when set
  const sortTrainScheduleMidnightToMidnight = (
    list: TransportTimetableItem[]
  ): TransportTimetableItem[] => {
    return [...list].sort((a, b) => {
      const aHasOrder = typeof a.sortOrder === 'number' && !isNaN(a.sortOrder);
      const bHasOrder = typeof b.sortOrder === 'number' && !isNaN(b.sortOrder);
      if (aHasOrder && bHasOrder && a.sortOrder !== b.sortOrder) {
        return (a.sortOrder as number) - (b.sortOrder as number);
      }
      const timeDiff = getMinutesAfterMidnight(a) - getMinutesAfterMidnight(b);
      if (timeDiff !== 0) return timeDiff;
      return String(a.trainNumber || '').localeCompare(String(b.trainNumber || ''));
    });
  };

  // Sort helper for Buses: Respect Admin custom sortOrder when set, otherwise preserve list order
  const sortBusListByAdminOrder = (
    list: TransportTimetableItem[]
  ): TransportTimetableItem[] => {
    const anyHasSortOrder = list.some(
      (it) => typeof it.sortOrder === 'number' && !isNaN(it.sortOrder)
    );
    if (!anyHasSortOrder) return list;
    return [...list].sort((a, b) => {
      const aOrder =
        typeof a.sortOrder === 'number' && !isNaN(a.sortOrder)
          ? a.sortOrder
          : 999999;
      const bOrder =
        typeof b.sortOrder === 'number' && !isNaN(b.sortOrder)
          ? b.sortOrder
          : 999999;
      return aOrder - bOrder;
    });
  };

  // Admin handler to move any Train or Bus UP / DOWN in its table
  const handleMoveTransportRow = async (
    currentList: TransportTimetableItem[],
    index: number,
    directionMove: 'UP' | 'DOWN'
  ) => {
    const targetIndex = directionMove === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentList.length) return;

    const reordered = [...currentList];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    const updates = reordered.map((it, idx) => ({
      id: it.id,
      sortOrder: idx + 1,
    }));

    if (onReorderItems) {
      await onReorderItems(updates);
    } else if (onUpdateItem) {
      await Promise.all(
        updates.map((u) => onUpdateItem(u.id, { sortOrder: u.sortOrder }))
      );
    }
  };

  // Admin handler to set/reset schedule strictly from after 12:00 AM midnight (00:00) to before 12:00 AM midnight (23:59)
  const handleSortScheduleMidnightToMidnight = async (
    currentList: TransportTimetableItem[],
    successLabel?: string
  ) => {
    if (!currentList.length) return;
    const sortedByTime = [...currentList].sort((a, b) => {
      const diff = getMinutesAfterMidnight(a) - getMinutesAfterMidnight(b);
      if (diff !== 0) return diff;
      const cityDiff = String(a.originCity || '').localeCompare(
        String(b.originCity || ''),
        'hi'
      );
      if (cityDiff !== 0) return cityDiff;
      return String(a.trainNumber || a.vehicleName || '').localeCompare(
        String(b.trainNumber || b.vehicleName || ''),
        'hi'
      );
    });
    const updates = sortedByTime.map((it, idx) => ({
      id: it.id,
      sortOrder: idx + 1,
    }));
    if (onReorderItems) {
      await onReorderItems(updates);
    } else if (onUpdateItem) {
      await Promise.all(
        updates.map((u) => onUpdateItem(u.id, { sortOrder: u.sortOrder }))
      );
    }
    setSaveToastIsWarning(false);
    setSaveToast(
      `✅ ${successLabel || 'समय सारणी'} समय क्रमानुसार (00:00 से 23:59) सेट हो गई!`
    );
    setTimeout(() => setSaveToast(null), 3500);
  };

  // Admin handler to sort both DOWN and UP train tables chronologically in one batch
  const handleSortAllTrainsByTime = async (
    allTrains: TransportTimetableItem[]
  ) => {
    if (!allTrains.length) return;
    const compareTrains = (
      a: TransportTimetableItem,
      b: TransportTimetableItem
    ) => {
      const diff = getMinutesAfterMidnight(a) - getMinutesAfterMidnight(b);
      if (diff !== 0) return diff;
      return String(a.trainNumber || a.vehicleName || '').localeCompare(
        String(b.trainNumber || b.vehicleName || '')
      );
    };
    const sortedDown = allTrains
      .filter((t) => t.direction === 'DOWN')
      .sort(compareTrains);
    const sortedUp = allTrains
      .filter((t) => t.direction !== 'DOWN')
      .sort(compareTrains);

    const updates = [
      ...sortedDown.map((it, idx) => ({ id: it.id, sortOrder: idx + 1 })),
      ...sortedUp.map((it, idx) => ({ id: it.id, sortOrder: idx + 1 })),
    ];
    if (onReorderItems) {
      await onReorderItems(updates);
    } else if (onUpdateItem) {
      await Promise.all(
        updates.map((u) => onUpdateItem(u.id, { sortOrder: u.sortOrder }))
      );
    }
    setSaveToastIsWarning(false);
    setSaveToast(
      '✅ सभी अप एवं डाउन ट्रेनें समय क्रमानुसार (00:00 से 23:59) सेट हो गईं!'
    );
    setTimeout(() => setSaveToast(null), 3500);
  };

  const OFFICIAL_TRAIN_IDS_SET = new Set([
    // 12 Down Trains (DN TRAINS)
    'train-down-14802',
    'train-down-17605',
    'train-down-79317',
    'train-down-11126',
    'train-down-21126',
    'train-down-79305',
    'train-down-19333',
    'train-down-79313',
    'train-down-20957',
    'train-down-19337',
    'train-down-79309',
    'train-down-69231',
    // 12 Up Trains (UP TRAINS)
    'train-up-14801',
    'train-up-17606',
    'train-up-79318',
    'train-up-11125',
    'train-up-21125',
    'train-up-79306',
    'train-up-19334',
    'train-up-79314',
    'train-up-20958',
    'train-up-19338',
    'train-up-79310',
    'train-up-69232',
  ]);

  const allBusItemsUnfilteredRoute = sortBusListByAdminOrder(
    filterBySearchAndType(visibleItems.filter((it) => it.mode === 'BUS'))
  );
  const busItems =
    selectedBusRoute === 'ALL'
      ? allBusItemsUnfilteredRoute
      : allBusItemsUnfilteredRoute.filter((it) =>
          matchesMajorRoute(it, selectedBusRoute)
        );

  const allTrainItemsUnfilteredRoute = filterBySearchAndType(
    visibleItems.filter(
      (it) =>
        it.mode === 'TRAIN' &&
        (OFFICIAL_TRAIN_IDS_SET.has(it.id) ||
          String(it.id).startsWith('tr-custom-train-'))
    )
  );
  const trainItems =
    selectedTrainRoute === 'ALL'
      ? allTrainItemsUnfilteredRoute
      : allTrainItemsUnfilteredRoute.filter((it) =>
          matchesMajorRoute(it, selectedTrainRoute)
        );

  const allOutstationItemsUnfilteredCity = sortBusListByAdminOrder(
    filterBySearchAndType(
      visibleItems.filter((it) => it.mode === 'OUTSTATION_BUS')
    )
  );
  const outstationBusItems = allOutstationItemsUnfilteredCity.filter((it) => {
    if (selectedOutstationRoute !== 'ALL') {
      return matchesMajorRoute(it, selectedOutstationRoute);
    }
    if (selectedOriginCity === 'ALL') return true;
    const cityStr = (it.originCity || it.vehicleName || '').toLowerCase();
    return cityStr.includes(selectedOriginCity.toLowerCase());
  });

  const [bottomImageBusy, setBottomImageBusy] = useState(false);
  const [bottomImageDone, setBottomImageDone] = useState(false);

  const handleBottomDownloadImage = async () => {
    if (bottomImageBusy) return;
    setBottomImageBusy(true);
    setBottomImageDone(false);
    try {
      let payload: TimetableExportPayload;
      if (effectiveSubTab === 'TRAIN') {
        const up = sortTrainScheduleMidnightToMidnight(
          trainItems.filter((t) => t.direction !== 'DOWN')
        );
        const down = sortTrainScheduleMidnightToMidnight(
          trainItems.filter((t) => t.direction === 'DOWN')
        );
        const latest = formatHindiDate(
          getLatestUpdatedIso(trainItems) || getLatestUpdatedIso(allTrainItemsUnfilteredRoute)
        );
        payload = {
          sectionKind: 'TRAIN',
          sectionTitle: 'ट्रेन समय सारणी — बड़नगर रेलवे स्टेशन (अप एवं डाउन गाड़ियाँ)',
          sectionSubtitle:
            'पश्चिम रेलवे, बड़नगर स्टेशन से गुजरने वाली सभी अप व डाउन ट्रेनों का आगमन, प्रस्थान व रूट समय सारणी',
          sectionSharePath: '/transport/train',
          fileSlug: 'train-timetable',
          items: [...down, ...up],
          lastUpdatedText: latest,
        };
      } else if (effectiveSubTab === 'OUTSTATION_BUS') {
        const activeCityTitle =
          selectedOriginCity !== 'ALL'
            ? `${selectedOriginCity} से बड़नगर`
            : 'सभी शहरों से बड़नगर';
        const latest = formatHindiDate(
          getLatestUpdatedIso(outstationBusItems) ||
            getLatestUpdatedIso(allOutstationItemsUnfilteredCity)
        );
        payload = {
          sectionKind: 'OUTSTATION_BUS',
          sectionTitle: `बाहरी बस समय सारणी — ${activeCityTitle}`,
          sectionSubtitle:
            'अन्य शहरों से बड़नगर आने के लिए मिलने वाली बसों का समय, प्रकार एवं स्टॉपेज रूट सूची',
          sectionSharePath: '/transport/outstation-bus',
          fileSlug:
            selectedOriginCity !== 'ALL'
              ? 'outstation-city-timetable'
              : 'outstation-bus-timetable',
          items: outstationBusItems,
          lastUpdatedText: latest,
        };
      } else {
        const latest = formatHindiDate(
          getLatestUpdatedIso(busItems) || getLatestUpdatedIso(allBusItemsUnfilteredRoute)
        );
        payload = {
          sectionKind: 'BUS',
          sectionTitle: 'बस समय सारणी — बड़नगर से चलने वाली सभी बसें',
          sectionSubtitle:
            'बड़नगर से प्रस्थान करने वाली सरकारी व प्राइवेट बसों का समय, प्रकार एवं स्टॉपेज रूट सूची',
          sectionSharePath: '/transport/bus',
          fileSlug: 'bus-timetable',
          items: busItems,
          lastUpdatedText: latest,
        };
      }
      await downloadTimetableAsImage(payload);
      setBottomImageDone(true);
      window.setTimeout(() => setBottomImageDone(false), 2600);
    } catch {
      // Graceful recovery
    } finally {
      setBottomImageBusy(false);
    }
  };

  // Repeat / Duplicate Bus Detection Helpers (For Admin Alert + Modal Live Warning)
  const normalizeBusText = (val?: string): string =>
    String(val || '')
      .toLowerCase()
      .replace(/[.\-_/(),:]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const extractBusTimeMinutes = (timeStr?: string): number[] => {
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
  };

  const doBusTimesMatch = (aTime?: string, bTime?: string): boolean => {
    const minsA = extractBusTimeMinutes(aTime);
    const minsB = extractBusTimeMinutes(bTime);
    if (minsA.length > 0 && minsB.length > 0) {
      return minsA.some((m) => minsB.includes(m));
    }
    const na = normalizeBusText(aTime);
    const nb = normalizeBusText(bTime);
    return Boolean(na && nb && na === nb);
  };

  const doBusStopsMatch = (aStops?: string[], bStops?: string[]): boolean => {
    const normA = (Array.isArray(aStops) ? aStops : [])
      .map((s) => normalizeBusText(s))
      .filter(Boolean);
    const normB = (Array.isArray(bStops) ? bStops : [])
      .map((s) => normalizeBusText(s))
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
  };

  const checkBusPairRepeatReason = (
    a: Pick<TransportTimetableItem, 'mode' | 'vehicleName' | 'departureTime' | 'routeStops'>,
    b: Pick<TransportTimetableItem, 'mode' | 'vehicleName' | 'departureTime' | 'routeStops'>
  ): string | null => {
    if (a.mode !== 'BUS' && a.mode !== 'OUTSTATION_BUS') return null;
    if (a.mode !== b.mode) return null;
    const sameTime = doBusTimesMatch(a.departureTime, b.departureTime);
    if (!sameTime) return null;
    const nameA = normalizeBusText(a.vehicleName);
    const nameB = normalizeBusText(b.vehicleName);
    const sameName = Boolean(
      nameA &&
        nameB &&
        (nameA === nameB ||
          (nameA.length >= 4 &&
            nameB.length >= 4 &&
            (nameA.includes(nameB) || nameB.includes(nameA))))
    );
    if (sameName) return 'समान बस व समान समय';
    if (doBusStopsMatch(a.routeStops, b.routeStops)) {
      return 'समान समय व समान रूट';
    }
    return null;
  };

  const repeatBusAnalysis = useMemo(() => {
    const busPool = items.filter(
      (it) => it && (it.mode === 'BUS' || it.mode === 'OUTSTATION_BUS')
    );
    const n = busPool.length;
    const adj: Array<Array<{ to: number; reason: string }>> = Array.from(
      { length: n },
      () => []
    );

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const reason = checkBusPairRepeatReason(busPool[i], busPool[j]);
        if (reason) {
          adj[i].push({ to: j, reason });
          adj[j].push({ to: i, reason });
        }
      }
    }

    const visited = new Array<boolean>(n).fill(false);
    const groups: Array<{
      groupKey: string;
      mode: 'BUS' | 'OUTSTATION_BUS';
      reasonLabel: string;
      items: TransportTimetableItem[];
    }> = [];
    const badgeById = new Map<
      string,
      { groupIndex: number; reasonLabel: string; count: number }
    >();

    for (let i = 0; i < n; i++) {
      if (visited[i] || adj[i].length === 0) continue;
      const queue = [i];
      visited[i] = true;
      const compIndices: number[] = [];
      const reasons = new Set<string>();
      while (queue.length > 0) {
        const cur = queue.shift()!;
        compIndices.push(cur);
        for (const edge of adj[cur]) {
          reasons.add(edge.reason);
          if (!visited[edge.to]) {
            visited[edge.to] = true;
            queue.push(edge.to);
          }
        }
      }
      if (compIndices.length >= 2) {
        const compItems = compIndices.map((idx) => busPool[idx]);
        const mode = compItems[0].mode === 'OUTSTATION_BUS' ? 'OUTSTATION_BUS' : 'BUS';
        const reasonLabel = Array.from(reasons).join(' / ');
        const groupIdx = groups.length;
        groups.push({
          groupKey: compItems.map((it) => it.id).join('__'),
          mode,
          reasonLabel,
          items: compItems,
        });
        for (const it of compItems) {
          badgeById.set(it.id, {
            groupIndex: groupIdx + 1,
            reasonLabel,
            count: compItems.length,
          });
        }
      }
    }

    const busRepeatCount = groups
      .filter((g) => g.mode === 'BUS')
      .reduce((sum, g) => sum + g.items.length, 0);
    const outstationRepeatCount = groups
      .filter((g) => g.mode === 'OUTSTATION_BUS')
      .reduce((sum, g) => sum + g.items.length, 0);

    return {
      groups,
      badgeById,
      busRepeatCount,
      outstationRepeatCount,
      totalRepeatedItems: busRepeatCount + outstationRepeatCount,
    };
  }, [items]);

  const modalRepeatMatches = useMemo(() => {
    if (!showModal || (formMode !== 'BUS' && formMode !== 'OUTSTATION_BUS')) {
      return [];
    }
    const cleanName = vehicleName.trim();
    const cleanTime = departureTime.trim();
    if (!cleanName || !cleanTime) return [];

    const draftStops = (
      isModalBulkStopsMode ? modalBulkStopsText.split(/[,➔→\n>-]+/) : routeStops
    )
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate = {
      mode: formMode,
      vehicleName: cleanName,
      departureTime: cleanTime,
      routeStops: draftStops,
    };

    const matches: Array<{ item: TransportTimetableItem; reason: string }> = [];
    for (const existing of items) {
      if (!existing || existing.id === editingItemId) continue;
      const reason = checkBusPairRepeatReason(candidate, existing);
      if (reason) {
        matches.push({ item: existing, reason });
      }
    }
    return matches;
  }, [
    showModal,
    formMode,
    vehicleName,
    departureTime,
    routeStops,
    isModalBulkStopsMode,
    modalBulkStopsText,
    items,
    editingItemId,
  ]);

  const openAddModal = (
    mode: TransportMode,
    presetDirection: 'UP' | 'DOWN' = 'UP',
    openInFormEditorMode = false
  ) => {
    if (readOnly) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    // Enforce: Only Admin can add BUS or TRAIN; non-admins can only add OUTSTATION_BUS
    const allowedMode: TransportMode =
      !canManage && (mode === 'BUS' || mode === 'TRAIN') ? 'OUTSTATION_BUS' : mode;

    setEditingItemId(null);
    setFormMode(allowedMode);
    setOriginCity(
      allowedMode === 'OUTSTATION_BUS'
        ? formConfig.cityPresets[0] || 'उज्जैन'
        : ''
    );
    setTrainNumber('');
    setDirection(presetDirection);
    setVehicleName('');
    setDepartureTime('');
    setRatlamTime('');
    setBarnagarArrivalTime('');
    setBarnagarTime('');
    setIndoreTime('');
    setRunningDays('प्रतिदिन (DAILY)');
    setServiceType(allowedMode === 'TRAIN' ? 'फास्ट / स्लीपर' : 'लोकल / फास्ट');
    setRouteStops([]);
    setStopInput('');
    setIsModalBulkStopsMode(false);
    setModalBulkStopsText('');
    setNotes('');
    setSubmitterName(currentUser?.fullName || '');
    setSubmitterMobile(currentUser?.mobile || '');
    setSubmitterWard(currentUser?.wardLocality || 'बड़नगर');
    setFormError(null);
    setDraftFormConfig(formConfig);
    setCityPresetsInput((formConfig.cityPresets || []).join(', '));
    setServiceTypesInput((formConfig.serviceTypeOptions || []).join(', '));
    setIsEditingFormConfig(Boolean(canManage && openInFormEditorMode));
    setShowModal(true);
  };

  const openEditModal = (item: TransportTimetableItem) => {
    setEditingItemId(item.id);
    setFormMode(item.mode);
    setOriginCity(item.originCity || '');
    setTrainNumber(item.trainNumber || '');
    setDirection(item.direction === 'DOWN' ? 'DOWN' : 'UP');
    setVehicleName(item.vehicleName || '');
    setDepartureTime(item.departureTime || item.barnagarTime || '');
    setRatlamTime(item.ratlamTime || '');
    setBarnagarArrivalTime(item.barnagarArrivalTime || '');
    setBarnagarTime(item.barnagarTime || item.departureTime || '');
    setIndoreTime(item.indoreTime || '');
    setRunningDays(item.runningDays || 'प्रतिदिन (DAILY)');
    setServiceType(item.serviceType || 'लोकल');
    const initialStops = Array.isArray(item.routeStops) ? [...item.routeStops] : [];
    setRouteStops(initialStops);
    setStopInput('');
    setIsModalBulkStopsMode(false);
    setModalBulkStopsText(initialStops.join(', '));
    setNotes(item.notes || '');
    setSubmitterName(item.addedBy || currentUser?.fullName || '');
    setSubmitterMobile(item.addedByMobile || currentUser?.mobile || '');
    setSubmitterWard(item.addedByWard || currentUser?.wardLocality || 'बड़नगर');
    setFormError(null);
    setIsEditingFormConfig(false);
    setShowModal(true);
  };

  const handleAddStopToList = () => {
    const raw = stopInput.trim();
    if (!raw) return;
    const parts = raw
      .split(/[,➔→>-]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      setRouteStops((prev) => [...prev, ...parts]);
      setStopInput('');
      setFormError(null);
    }
  };

  const handleRemoveStop = (idx: number) => {
    setRouteStops((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateStopText = (idx: number, value: string) => {
    setRouteStops((prev) => prev.map((s, i) => (i === idx ? value : s)));
  };

  const handleToggleModalBulkStops = () => {
    if (isModalBulkStopsMode) {
      const parsed = modalBulkStopsText
        .split(/[,➔→\n>-]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      setRouteStops(parsed);
      setIsModalBulkStopsMode(false);
    } else {
      setModalBulkStopsText(routeStops.map((s) => s.trim()).filter(Boolean).join(', '));
      setIsModalBulkStopsMode(true);
    }
  };

  const startInlineStopsEdit = (item: TransportTimetableItem) => {
    const initial = Array.isArray(item.routeStops) ? [...item.routeStops] : [];
    setInlineEditingStopsId(item.id);
    setInlineStopsDraft(initial);
    setInlineNewStopInput('');
    setInlineBulkEditMode(false);
    setInlineBulkStopsText(initial.join(', '));
    setInlineStopsError(null);
  };

  const handleInlineAddStop = () => {
    const raw = inlineNewStopInput.trim();
    if (!raw) return;
    const parts = raw
      .split(/[,➔→\n>-]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      setInlineStopsDraft((prev) => [...prev, ...parts]);
      setInlineNewStopInput('');
      setInlineStopsError(null);
    }
  };

  const handleInlineMoveStop = (idx: number, dir: 'UP' | 'DOWN') => {
    const targetIdx = dir === 'UP' ? idx - 1 : idx + 1;
    setInlineStopsDraft((prev) => {
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleSaveInlineStops = async (item: TransportTimetableItem) => {
    if (!onUpdateItem) return;
    let finalStops: string[] = [];
    if (inlineBulkEditMode) {
      finalStops = inlineBulkStopsText
        .split(/[,➔→\n>-]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      finalStops = inlineStopsDraft.map((s) => s.trim()).filter(Boolean);
      if (inlineNewStopInput.trim()) {
        const extra = inlineNewStopInput
          .trim()
          .split(/[,➔→\n>-]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        finalStops = [...finalStops, ...extra];
      }
    }

    if (finalStops.length === 0) {
      setInlineStopsError('कृपया कम से कम 1 बस स्टॉपेज दर्ज करें।');
      return;
    }

    await Promise.resolve(
      onUpdateItem(item.id, {
        routeStops: finalStops,
        updatedAt: new Date().toISOString(),
      })
    );
    setInlineEditingStopsId(null);
    setInlineStopsError(null);
    setSaveToast(`✅ "${item.vehicleName}" की बस स्टॉपेज लिस्ट सेव हो गई!`);
    setTimeout(() => setSaveToast(null), 3500);
  };

  const renderInlineStopsEditor = (item: TransportTimetableItem) => (
    <div className="p-2.5 rounded-xl bg-amber-50/90 border-2 border-amber-300 space-y-2 min-w-[260px] max-w-md shadow-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-black text-amber-950">
          बस स्टॉपेज की लिस्ट एडिट करें
        </span>
        <button
          type="button"
          onClick={() => {
            if (inlineBulkEditMode) {
              const parsed = inlineBulkStopsText
                .split(/[,➔→\n>-]+/)
                .map((s) => s.trim())
                .filter(Boolean);
              setInlineStopsDraft(parsed);
              setInlineBulkEditMode(false);
            } else {
              setInlineBulkStopsText(
                inlineStopsDraft.map((s) => s.trim()).filter(Boolean).join(', ')
              );
              setInlineBulkEditMode(true);
            }
          }}
          className="px-2 py-0.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black cursor-pointer"
        >
          {inlineBulkEditMode ? 'एक-एक करके एडिट करें' : 'कॉमा (,) से एक साथ एडिट'}
        </button>
      </div>

      {inlineStopsError && (
        <div className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
          {inlineStopsError}
        </div>
      )}

      {inlineBulkEditMode ? (
        <div className="space-y-1">
          <textarea
            rows={3}
            value={inlineBulkStopsText}
            onChange={(e) => setInlineBulkStopsText(e.target.value)}
            placeholder="बड़नगर बस स्टैंड, इंगोरिया, चंदूखेड़ी, उज्जैन..."
            className="w-full p-2 text-xs rounded-lg border border-amber-300 bg-white font-semibold focus:outline-none focus:border-blue-600"
          />
          <p className="text-[10px] text-slate-600">
            सभी बस स्टॉपेज को कॉमा (,) लगाकर अलग-अलग लिखें।
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
            {inlineStopsDraft.map((stop, sIdx) => (
              <div
                key={`inline-stop-${item.id}-${sIdx}`}
                className="flex items-center gap-1"
              >
                <span className="text-[10px] font-mono font-bold text-slate-500 w-4 shrink-0">
                  {sIdx + 1}.
                </span>
                <input
                  type="text"
                  value={stop}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInlineStopsDraft((prev) =>
                      prev.map((s, i) => (i === sIdx ? val : s))
                    );
                  }}
                  className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border border-slate-300 bg-white font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  disabled={sIdx === 0}
                  onClick={() => handleInlineMoveStop(sIdx, 'UP')}
                  className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  title="ऊपर करें"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={sIdx === inlineStopsDraft.length - 1}
                  onClick={() => handleInlineMoveStop(sIdx, 'DOWN')}
                  className="p-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  title="नीचे करें"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInlineStopsDraft((prev) => prev.filter((_, i) => i !== sIdx))
                  }
                  className="p-1 rounded bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="स्टॉपेज हटाएं"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1 pt-1">
            <input
              type="text"
              value={inlineNewStopInput}
              onChange={(e) => setInlineNewStopInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleInlineAddStop();
                }
              }}
              placeholder="नया स्टॉपेज जोड़ें..."
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border border-emerald-300 bg-white focus:outline-none focus:border-emerald-700"
            />
            <button
              type="button"
              onClick={handleInlineAddStop}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black shrink-0 cursor-pointer"
            >
              + जोड़ें
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-amber-200">
        <button
          type="button"
          onClick={() => {
            setInlineEditingStopsId(null);
            setInlineStopsError(null);
          }}
          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-bold cursor-pointer"
        >
          रद्द करें
        </button>
        <button
          type="button"
          onClick={() => handleSaveInlineStops(item)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black cursor-pointer"
        >
          <Save className="w-3 h-3" />
          <span>स्टॉपेज सेव करें</span>
        </button>
      </div>
    </div>
  );

  const handleMoveStop = (idx: number, dir: 'UP' | 'DOWN') => {
    const next = [...routeStops];
    const targetIdx = dir === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    const temp = next[idx];
    next[idx] = next[targetIdx];
    next[targetIdx] = temp;
    setRouteStops(next);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = vehicleName.trim();
    const cleanBarnagar = barnagarTime.trim();
    const cleanTime =
      formMode === 'TRAIN'
        ? cleanBarnagar || departureTime.trim()
        : departureTime.trim();
    const cleanType = serviceType.trim() || 'लोकल';

    let finalStops = (
      isModalBulkStopsMode
        ? modalBulkStopsText.split(/[,➔→\n>-]+/)
        : routeStops
    )
      .map((s) => s.trim())
      .filter(Boolean);
    if (!isModalBulkStopsMode && stopInput.trim()) {
      const extra = stopInput
        .trim()
        .split(/[,➔→>-]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      finalStops = [...finalStops, ...extra];
    }

    if (!cleanName) {
      setFormError(
        formMode === 'TRAIN'
          ? 'कृपया ट्रेन का नाम (कहाँ से कहाँ तक) दर्ज करें।'
          : 'कृपया बस का नाम दर्ज करें।'
      );
      return;
    }
    if (!cleanTime) {
      setFormError('कृपया प्रस्थान का समय दर्ज करें।');
      return;
    }
    if (finalStops.length === 0) {
      setFormError(
        formMode === 'TRAIN'
          ? 'कृपया ट्रेन कहाँ-कहाँ जाती है उसका कम से कम 1 स्टेशन लिस्ट में जोड़ें।'
          : 'कृपया बस कहाँ-कहाँ से होकर जाती है उसकी कम से कम 1 जगह लिस्ट में जोड़ें।'
      );
      return;
    }

    if ((formMode === 'BUS' || formMode === 'TRAIN') && !canManage) {
      setFormError(
        'बड़नगर बस और ट्रेन की जानकारी केवल एडमिन ही डाल सकते हैं। बाहर से आने वाली बस की जानकारी "बाहरी बस" में डालें।'
      );
      return;
    }

    const finalSubmitterName = (submitterName.trim() || currentUser?.fullName || '').trim();
    const finalSubmitterMobile = (submitterMobile || currentUser?.mobile || '')
      .replace(/\D/g, '')
      .slice(-10);
    const finalSubmitterWard = (submitterWard.trim() || currentUser?.wardLocality || '').trim();

    if (formMode === 'OUTSTATION_BUS' && !canManage) {
      if (!finalSubmitterName) {
        setFormError('कृपया जानकारी डालने वाले का नाम दर्ज करें (एडमिन रिकॉर्ड हेतु)।');
        return;
      }
      if (finalSubmitterMobile.length !== 10) {
        setFormError('कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें (एडमिन रिकॉर्ड हेतु)।');
        return;
      }
    }

    const payload: Omit<TransportTimetableItem, 'id' | 'createdAt'> & { isAdmin?: boolean } = {
      mode: formMode,
      originCity:
        formMode === 'OUTSTATION_BUS'
          ? originCity.trim() || 'अन्य शहर'
          : undefined,
      vehicleName: cleanName,
      departureTime: cleanTime,
      serviceType: cleanType,
      routeStops: finalStops,
      notes: notes.trim() || undefined,
      trainNumber: formMode === 'TRAIN' ? trainNumber.trim() || undefined : undefined,
      direction: formMode === 'TRAIN' ? direction : undefined,
      ratlamTime: formMode === 'TRAIN' ? ratlamTime.trim() || undefined : undefined,
      barnagarArrivalTime:
        formMode === 'TRAIN' ? barnagarArrivalTime.trim() || undefined : undefined,
      barnagarTime:
        formMode === 'TRAIN'
          ? cleanBarnagar || cleanTime || undefined
          : formMode === 'OUTSTATION_BUS'
          ? cleanBarnagar || undefined
          : undefined,
      indoreTime: formMode === 'TRAIN' ? indoreTime.trim() || undefined : undefined,
      runningDays: formMode === 'TRAIN' ? runningDays.trim() || 'प्रतिदिन (DAILY)' : undefined,
      addedBy: finalSubmitterName || (canManage ? 'एडमिन' : 'बड़नगर नागरिक'),
      addedByMobile: finalSubmitterMobile || undefined,
      addedByUsername: currentUser?.username || undefined,
      addedByUserId: currentUser?.id || undefined,
      addedByWard: finalSubmitterWard || undefined,
      addedByRole: canManage ? 'ADMIN' : 'CITIZEN',
      isAdmin: canManage,
      lockedPermanent: true,
    };

    setSubmitting(true);
    try {
      const isEditing = Boolean(editingItemId && onUpdateItem);
      if (isEditing && onUpdateItem && editingItemId) {
        await Promise.resolve(
          onUpdateItem(editingItemId, {
            ...payload,
            updatedAt: new Date().toISOString(),
          })
        );
      } else if (onAddItem) {
        await Promise.resolve(onAddItem(payload));
      }
      const hasRepeats =
        (formMode === 'BUS' || formMode === 'OUTSTATION_BUS') &&
        modalRepeatMatches.length > 0;
      setShowModal(false);
      setSaveToastIsWarning(hasRepeats);
      setSaveToast(
        hasRepeats
          ? '⚠️ बस सेव हो गई, लेकिन यह रिपीट (डुप्लीकेट) बस है — एडमिन को इसकी सूचना भेज दी गई है!'
          : isEditing
          ? '✅ बदलाव तुरंत सेव हो गए!'
          : formMode === 'TRAIN'
          ? '✅ ट्रेन की जानकारी तुरंत सेव हो गई!'
          : '✅ बस की जानकारी तुरंत सेव हो गई!'
      );
      setTimeout(() => {
        setSaveToast(null);
        setSaveToastIsWarning(false);
      }, 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareSectionLink = async (
    sub: 'BUS' | 'TRAIN' | 'OUTSTATION_BUS'
  ) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://humbarnagarwale.ai.studio';
    const slug =
      sub === 'OUTSTATION_BUS' ? 'outstation-bus' : sub.toLowerCase();
    const url = `${origin}/transport/${slug}`;
    if (onChangeSubTab) onChangeSubTab(sub);
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    setCopiedModeLink(sub);
    setTimeout(() => setCopiedModeLink(null), 2500);
  };

  const getServiceBadgeColor = (typeStr: string) => {
    const t = (typeStr || '').toLowerCase();
    if (t.includes('स्लीपर') || t.includes('sleeper')) {
      return 'bg-purple-100 text-purple-900 border-purple-300';
    }
    if (
      t.includes('फास्ट') ||
      t.includes('सुपरफास्ट') ||
      t.includes('एक्सप्रेस')
    ) {
      return 'bg-orange-100 text-orange-900 border-orange-300';
    }
    return 'bg-emerald-100 text-emerald-900 border-emerald-300';
  };

  const renderBusSection = (list: TransportTimetableItem[]) => {
    const activeRouteMeta =
      selectedBusRoute !== 'ALL'
        ? MAJOR_TRANSPORT_ROUTES.find((r) => r.key === selectedBusRoute)
        : undefined;
    const busLatestDate = formatHindiDate(
      getLatestUpdatedIso(list) || getLatestUpdatedIso(allBusItemsUnfilteredRoute)
    );
    const busExportPayload = {
      sectionKind: 'BUS' as const,
      sectionTitle: activeRouteMeta
        ? `बस समय सारणी — बड़नगर से ${activeRouteMeta.label}`
        : 'बस समय सारणी — बड़नगर से चलने वाली सभी बसें',
      sectionSubtitle:
        'बड़नगर से प्रस्थान करने वाली सरकारी व प्राइवेट बसों का समय, प्रकार एवं स्टॉपेज रूट सूची',
      sectionSharePath: '/transport/bus',
      fileSlug: activeRouteMeta ? `bus-${activeRouteMeta.key}` : 'bus-timetable',
      items: list,
      lastUpdatedText: busLatestDate,
    };

    return (
      <div className="rounded-2xl border-2 border-orange-200 bg-white shadow-xs overflow-x-clip">
        {/* Sub-section Header Bar */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border-orange-200">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl text-white shadow-xs shrink-0 bg-orange-600">
              <Bus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  1. बस समय सारणी (Bus Timetable)
                  {activeRouteMeta ? ` — ${activeRouteMeta.label}` : ''}
                </h2>
                <span className="text-xs font-semibold text-orange-900 tabular-nums">
                  · कुल {list.length} बसें
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                बड़नगर से प्रस्थान करने वाली बसों का नाम, समय, प्रकार (लोकल / फास्ट / स्लीपर) एवं कहाँ-कहाँ जाती हैं उसकी रूट लिस्ट
              </p>
              <p className="text-[11px] text-slate-600 mt-1 tabular-nums">
                अंतिम अपडेट दिनांक:{' '}
                <span className="font-bold text-slate-900">{busLatestDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <TimetableOfflineDownloadButtons
              payload={busExportPayload}
              accent="orange"
            />

            <button
              type="button"
              onClick={() => handleShareSectionLink('BUS')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer min-h-[40px]"
              title="बस समय सारणी की लिंक शेयर करें"
            >
              {copiedModeLink === 'BUS' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>लिंक कॉपी!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>बस लिंक शेयर</span>
                </>
              )}
            </button>

            {canManage && !readOnly && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleSortScheduleMidnightToMidnight(
                      visibleItems.filter((it) => it.mode === 'BUS'),
                      'बड़नगर बस समय सारणी'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-black transition cursor-pointer"
                  title="बसों को समय क्रमानुसार सेट करें"
                >
                  <Clock className="w-3.5 h-3.5 text-orange-700" />
                  <span>समय क्रम सेट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('BUS')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-black shadow-xs transition cursor-pointer bg-orange-600 hover:bg-orange-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>नई बस जोड़ें (एडमिन)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bus Table */}
        {list.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Bus className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              अभी कोई बस समय सारणी उपलब्ध नहीं है
            </p>
            {canManage && !readOnly && (
              <button
                type="button"
                onClick={() => openAddModal('BUS')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>पहली बस समय सारणी जोड़ें</span>
              </button>
            )}
          </div>
        ) : (() => {
          const busKey = 'bus-main';
          const busVisibleCount = Math.min(getTableLimit(busKey), list.length);
          const visibleBusRows = list.slice(0, busVisibleCount);
          return (
          <>
          <SyncedHorizontalTableContainer rowCount={visibleBusRows.length} accent="orange">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 shadow-2xs">
                <tr className="border-b text-[11px] sm:text-xs font-black uppercase tracking-wide bg-orange-100 text-orange-950 border-orange-200">
                  <th className="py-3 px-3 sm:px-4 w-10 text-center">क्र.</th>
                  <th className="py-3 px-3 sm:px-4 min-w-[170px]">बस का नाम</th>
                  <th className="py-3 px-3 sm:px-4 min-w-[130px]">
                    प्रस्थान का समय
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[130px]">
                    बस प्रकार (लोकल / फास्ट / स्लीपर)
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[260px]">
                    कहाँ-कहाँ जाती है (रूट / स्टॉपेज की लिस्ट)
                  </th>
                  {canManage && (
                    <th className="py-3 px-3 sm:px-4 text-right min-w-[175px]">
                      प्रबंधन (ऊपर/नीचे व एडिट)
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {visibleBusRows.map((item, idx) => {
                  const repeatInfo = canManage
                    ? repeatBusAnalysis.badgeById.get(item.id)
                    : undefined;
                  return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/80 transition ${
                      item.isHidden
                        ? 'bg-rose-50/50 opacity-75'
                        : repeatInfo
                        ? 'bg-amber-50/75'
                        : ''
                    }`}
                  >
                    <td className="py-3.5 px-3 sm:px-4 text-center font-mono font-bold text-slate-500">
                      {idx + 1}
                    </td>

                    <td className="py-3.5 px-3 sm:px-4 font-black text-slate-900">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span>{item.vehicleName}</span>
                        {repeatInfo && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black"
                            title={`रिपीट बस (${repeatInfo.reasonLabel})`}
                          >
                            <AlertTriangle className="w-2.5 h-2.5 text-rose-700 shrink-0" />
                            <span>रिपीट बस</span>
                          </span>
                        )}
                        {item.isHidden && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                            हाईड
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                          {item.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 font-black text-xs whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        <span>{item.departureTime}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black border whitespace-nowrap ${getServiceBadgeColor(
                          item.serviceType
                        )}`}
                      >
                        {item.serviceType || 'लोकल'}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      {canManage && onUpdateItem && inlineEditingStopsId === item.id ? (
                        renderInlineStopsEditor(item)
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(item.routeStops || []).map((stop, sIdx) => (
                              <React.Fragment key={`${item.id}-stop-${sIdx}`}>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold">
                                  <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                  <span>{stop}</span>
                                </span>
                                {sIdx < (item.routeStops || []).length - 1 && (
                                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums pt-0.5">
                            अपडेट दिनांक: {formatCompactDate(item.updatedAt || item.createdAt)}
                          </div>
                          {canManage && onUpdateItem && (
                            <button
                              type="button"
                              onClick={() => startInlineStopsEdit(item)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black transition cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>स्टॉपेज एडिट करें</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    {canManage && (
                      <td className="py-3.5 px-3 sm:px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {(onReorderItems || onUpdateItem) && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  handleMoveTransportRow(list, idx, 'UP')
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-orange-100 text-slate-800 hover:text-orange-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                title="बस को ऊपर करें (Move Up)"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === list.length - 1}
                                onClick={() =>
                                  handleMoveTransportRow(list, idx, 'DOWN')
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-orange-100 text-slate-800 hover:text-orange-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                title="बस को नीचे करें (Move Down)"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {onUpdateItem && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                              title="एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onUpdateItem && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(item.id, {
                                  isHidden: !item.isHidden,
                                })
                              }
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                item.isHidden
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                              }`}
                              title={
                                item.isHidden ? 'दिखाएं (Unhide)' : 'हाईड करें'
                              }
                            >
                              {item.isHidden ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          {onDeleteItem && (
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer"
                              title="हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </SyncedHorizontalTableContainer>
          <ListSeeMoreBar
            className="px-4 pb-4 mt-0"
            totalCount={list.length}
            visibleCount={busVisibleCount}
            remainingCount={Math.max(0, list.length - busVisibleCount)}
            hasMore={busVisibleCount < list.length}
            canCollapse={list.length > TRANSPORT_TABLE_INITIAL_ROWS && busVisibleCount > TRANSPORT_TABLE_INITIAL_ROWS}
            step={TRANSPORT_TABLE_STEP}
            itemLabel="बसें"
            onShowMore={() => expandTableLimit(busKey, list.length)}
            onShowAll={() => expandTableLimit(busKey, list.length, true)}
            onShowLess={() => collapseTableLimit(busKey)}
          />
          </>
          );
        })()}
      </div>
    );
  };

  const renderTrainSubTable = (
    dir: 'UP' | 'DOWN',
    subList: TransportTimetableItem[]
  ) => {
    const isUp = dir === 'UP';
    const subLatestDate = formatHindiDate(
      getLatestUpdatedIso(subList) || getLatestUpdatedIso(allTrainItemsUnfilteredRoute)
    );
    const subExportPayload = {
      sectionKind: (isUp ? 'TRAIN_UP' : 'TRAIN_DOWN') as 'TRAIN_UP' | 'TRAIN_DOWN',
      sectionTitle: isUp
        ? 'अप गाड़ियाँ — UP TRAINS (रतलाम – बड़नगर – इन्दौर / उज्जैन)'
        : 'डाउन गाड़ियाँ — DN TRAINS (इन्दौर / उज्जैन – बड़नगर – रतलाम)',
      sectionSubtitle: `बड़नगर रेलवे स्टेशन (पश्चिम रेलवे) — केवल ${
        isUp ? 'अप (UP)' : 'डाउन (DN)'
      } गाड़ियों की समय सारणी`,
      sectionSharePath: '/transport/train',
      fileSlug: isUp ? 'train-up-timetable' : 'train-down-timetable',
      items: subList,
      lastUpdatedText: subLatestDate,
    };

    return (
      <div className="border-2 border-slate-300 rounded-xl overflow-x-clip bg-white shadow-2xs">
        {/* Title Banner matching the Western Railway Station Board */}
        <div className="bg-amber-50/90 border-b-2 border-slate-300 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-base sm:text-xl font-black text-red-700 tracking-tight">
              {isUp
                ? 'अप गाड़ियाँ — UP TRAINS (रतलाम – बड़नगर – इन्दौर / उज्जैन)'
                : 'डाउन गाड़ियाँ — DN TRAINS (इन्दौर / उज्जैन – बड़नगर – रतलाम)'}
            </h3>
            <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
              कुल {subList.length} ट्रेनें · अपडेट दिनांक:{' '}
              <span className="font-bold text-slate-900">{subLatestDate}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <TimetableOfflineDownloadButtons
              payload={subExportPayload}
              compact
              accent="blue"
            />
            {canManage && !readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const allDirTrains = visibleItems.filter(
                      (it) =>
                        it.mode === 'TRAIN' &&
                        (OFFICIAL_TRAIN_IDS_SET.has(it.id) ||
                          String(it.id).startsWith('tr-custom-train-')) &&
                        (isUp ? it.direction !== 'DOWN' : it.direction === 'DOWN')
                    );
                    handleSortScheduleMidnightToMidnight(
                      allDirTrains.length > 0 ? allDirTrains : subList,
                      isUp ? 'अप गाड़ियाँ (UP TRAINS)' : 'डाउन गाड़ियाँ (DN TRAINS)'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-black transition cursor-pointer"
                  title={
                    isUp
                      ? 'अप गाड़ियों को समय क्रमानुसार (00:00 से 23:59) सेट करें'
                      : 'डाउन गाड़ियों को समय क्रमानुसार (00:00 से 23:59) सेट करें'
                  }
                >
                  <Clock className="w-3.5 h-3.5 text-orange-700" />
                  <span>समय क्रम सेट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('TRAIN', dir)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isUp ? '+ अप गाड़ी जोड़ें' : '+ डाउन गाड़ी जोड़ें'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {subList.length === 0 ? (
          <div className="p-6 text-center text-xs font-bold text-slate-500">
            कोई ट्रेन उपलब्ध नहीं है
          </div>
        ) : (
          <>
          <SyncedHorizontalTableContainer rowCount={Math.min(getTableLimit(`train-${dir}`), subList.length)} accent="blue">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 shadow-2xs">
                <tr className="bg-[#ecd69e] border-b-2 border-slate-400 text-red-900 text-xs sm:text-sm font-black">
                  <th className="py-2.5 px-3 border-r border-slate-300 w-24 text-center">
                    गाड़ी संख्या (TRAIN NO.)
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-300 min-w-[220px]">
                    ट्रेन का नाम / कहाँ से – कहाँ तक (FROM – TO)
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-300 min-w-[115px] text-center bg-amber-100/70">
                    आगमन (ARR.) बड़नगर
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-300 min-w-[115px] text-center bg-amber-200/70">
                    प्रस्थान (DEP.) बड़नगर
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-300 min-w-[130px] text-center">
                    दिन (DAY)
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-300 min-w-[125px]">
                    लोकल / फास्ट / स्लीपर
                  </th>
                  <th className="py-2.5 px-3 min-w-[230px]">
                    कहाँ-कहाँ जाती है (रूट लिस्ट)
                  </th>
                  {canManage && (
                    <th className="py-2.5 px-3 border-l border-slate-300 text-right min-w-[175px]">
                      प्रबंधन (ऊपर/नीचे व एडिट)
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 text-xs sm:text-sm">
                {subList.slice(0, Math.min(getTableLimit(`train-${dir}`), subList.length)).map((item, idx) => {
                  const barnagarArrTime = item.barnagarArrivalTime || '—';
                  const barnagarDepTime =
                    item.barnagarTime || item.departureTime || '—';

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-amber-50/40 transition ${
                        item.isHidden ? 'bg-rose-50/50 opacity-75' : ''
                      }`}
                    >
                      {/* गाड़ी संख्या (TRAIN NO.) — Clickable for Live Status */}
                      <td className="py-2.5 px-3 border-r border-slate-300 text-center font-mono font-black text-slate-900">
                        <button
                          type="button"
                          onClick={() => fetchLiveTrainStatus(item)}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-[#1e3a8a] text-[#1e3a8a] hover:text-white border border-blue-300 font-mono font-black text-xs sm:text-sm transition shadow-2xs cursor-pointer group"
                          title={`गाड़ी संख्या ${item.trainNumber} का लाइव रनिंग स्टेटस देखें`}
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-500 group-hover:bg-amber-300 animate-pulse shrink-0" />
                          <span className="underline decoration-dotted underline-offset-2">
                            {item.trainNumber || '—'}
                          </span>
                        </button>
                      </td>

                      {/* ट्रेन का नाम / कहाँ से कहाँ तक (FROM - TO) — Placed right after Train No. */}
                      <td className="py-2.5 px-3 border-r border-slate-300 font-black text-slate-900">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => fetchLiveTrainStatus(item)}
                            className="text-left font-black text-slate-900 hover:text-[#1e3a8a] hover:underline cursor-pointer flex items-center gap-1.5 group transition"
                            title={`${item.vehicleName} (${item.trainNumber}) की लाइव लोकेशन व स्टेटस देखें`}
                          >
                            <span>{item.vehicleName}</span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 group-hover:bg-emerald-600 text-emerald-900 group-hover:text-white border border-emerald-300 text-[10px] font-black transition shrink-0">
                              <Radio className="w-2.5 h-2.5" />
                              <span>लाइव स्टेटस</span>
                            </span>
                          </button>
                          {item.isHidden && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                              हाईड
                            </span>
                          )}
                        </div>
                      </td>

                      {/* बड़नगर आगमन (ARR.) */}
                      <td className="py-2.5 px-3 border-r border-slate-300 text-center bg-amber-50/40 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-slate-900 font-black text-xs">
                          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>{barnagarArrTime}</span>
                        </span>
                      </td>

                      {/* बड़नगर प्रस्थान (DEP.) */}
                      <td className="py-2.5 px-3 border-r border-slate-300 text-center bg-amber-50/70 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-400 text-slate-950 font-black text-xs">
                          <Clock className="w-3.5 h-3.5 text-red-700 shrink-0" />
                          <span>{barnagarDepTime}</span>
                        </span>
                      </td>

                      {/* दिन (DAY) */}
                      <td className="py-2.5 px-3 border-r border-slate-300 text-center font-black text-slate-900 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-black ${
                            (item.runningDays || '').includes('प्रतिदिन')
                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                              : 'bg-blue-50 text-blue-900 border border-blue-200'
                          }`}
                        >
                          {item.runningDays || 'प्रतिदिन (DAILY)'}
                        </span>
                      </td>

                      {/* प्रकार (लोकल / फास्ट / स्लीपर) */}
                      <td className="py-2.5 px-3 border-r border-slate-300">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black border whitespace-nowrap ${getServiceBadgeColor(
                            item.serviceType
                          )}`}
                        >
                          {item.serviceType || 'लोकल'}
                        </span>
                      </td>

                      {/* कहाँ-कहाँ जाती है (रूट लिस्ट) */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {(item.routeStops || []).map((stop, sIdx) => (
                            <React.Fragment key={`${item.id}-stop-${sIdx}`}>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                                  stop.includes('बड़नगर')
                                    ? 'bg-amber-100 border-amber-300 text-slate-950 font-black'
                                    : 'bg-slate-100 border-slate-200 text-slate-800'
                                }`}
                              >
                                <MapPin className="w-2.5 h-2.5 text-blue-700 shrink-0" />
                                <span>{stop}</span>
                              </span>
                              {sIdx < (item.routeStops || []).length - 1 && (
                                <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-1">
                          अपडेट दिनांक: {formatCompactDate(item.updatedAt || item.createdAt)}
                        </div>
                      </td>

                      {/* Admin / Promoted User Controls (Move Up/Down + Edit/Hide/Delete) */}
                      {canManage && (
                        <td className="py-2.5 px-3 border-l border-slate-300 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            {(onReorderItems || onUpdateItem) && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    handleMoveTransportRow(subList, idx, 'UP')
                                  }
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-800 hover:text-blue-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                  title="ट्रेन को ऊपर करें (Move Up)"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === subList.length - 1}
                                  onClick={() =>
                                    handleMoveTransportRow(subList, idx, 'DOWN')
                                  }
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-800 hover:text-blue-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                  title="ट्रेन को नीचे करें (Move Down)"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {onUpdateItem && (
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                                title="एडिट करें"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {onUpdateItem && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateItem(item.id, {
                                    isHidden: !item.isHidden,
                                  })
                                }
                                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                  item.isHidden
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                }`}
                                title={
                                  item.isHidden
                                    ? 'दिखाएं (Unhide)'
                                    : 'हाईड करें'
                                }
                              >
                                {item.isHidden ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                            {onDeleteItem && (
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item.id)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer"
                                title="हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </SyncedHorizontalTableContainer>
          <ListSeeMoreBar
            className="px-4 pb-4 mt-0"
            totalCount={subList.length}
            visibleCount={Math.min(getTableLimit(`train-${dir}`), subList.length)}
            remainingCount={Math.max(0, subList.length - Math.min(getTableLimit(`train-${dir}`), subList.length))}
            hasMore={Math.min(getTableLimit(`train-${dir}`), subList.length) < subList.length}
            canCollapse={subList.length > TRANSPORT_TABLE_INITIAL_ROWS && Math.min(getTableLimit(`train-${dir}`), subList.length) > TRANSPORT_TABLE_INITIAL_ROWS}
            step={TRANSPORT_TABLE_STEP}
            itemLabel="ट्रेनें"
            onShowMore={() => expandTableLimit(`train-${dir}`, subList.length)}
            onShowAll={() => expandTableLimit(`train-${dir}`, subList.length, true)}
            onShowLess={() => collapseTableLimit(`train-${dir}`)}
          />
          </>
        )}
      </div>
    );
  };

  const renderTrainSection = (list: TransportTimetableItem[]) => {
    const upTrains = sortTrainScheduleMidnightToMidnight(
      list.filter((t) => t.direction !== 'DOWN')
    );
    const downTrains = sortTrainScheduleMidnightToMidnight(
      list.filter((t) => t.direction === 'DOWN')
    );
    const activeTrainRouteMeta =
      selectedTrainRoute !== 'ALL'
        ? MAJOR_TRANSPORT_ROUTES.find((r) => r.key === selectedTrainRoute)
        : undefined;
    const trainLatestDate = formatHindiDate(
      getLatestUpdatedIso(list) || getLatestUpdatedIso(allTrainItemsUnfilteredRoute)
    );
    const trainExportPayload = {
      sectionKind: 'TRAIN' as const,
      sectionTitle: activeTrainRouteMeta
        ? `ट्रेन समय सारणी — ${activeTrainRouteMeta.label}`
        : 'ट्रेन समय सारणी — बड़नगर रेलवे स्टेशन (अप एवं डाउन गाड़ियाँ)',
      sectionSubtitle:
        'पश्चिम रेलवे, बड़नगर स्टेशन से गुजरने वाली सभी अप व डाउन ट्रेनों का आगमन, प्रस्थान व रूट समय सारणी',
      sectionSharePath: '/transport/train',
      fileSlug: activeTrainRouteMeta
        ? `train-${activeTrainRouteMeta.key}`
        : 'train-timetable',
      items: [...downTrains, ...upTrains],
      lastUpdatedText: trainLatestDate,
    };

    return (
      <div className="rounded-2xl border-2 border-blue-200 bg-white shadow-xs overflow-x-clip">
        {/* Sub-section Header Bar */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border-blue-200">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl text-white shadow-xs shrink-0 bg-[#1e3a8a]">
              <Train className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  2. ट्रेन समय सारणी (बड़नगर रेलवे स्टेशन)
                  {activeTrainRouteMeta ? ` — ${activeTrainRouteMeta.label}` : ''}
                </h2>
                <span className="text-xs font-semibold text-blue-900 tabular-nums">
                  · कुल {list.length} ट्रेनें (डाउन: {downTrains.length} · अप: {upTrains.length})
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 tabular-nums">
                अंतिम अपडेट दिनांक:{' '}
                <span className="font-bold text-slate-900">{trainLatestDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <TimetableOfflineDownloadButtons
              payload={trainExportPayload}
              accent="blue"
            />

            <button
              type="button"
              onClick={() => handleShareSectionLink('TRAIN')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer min-h-[40px]"
              title="ट्रेन समय सारणी की लिंक शेयर करें"
            >
              {copiedModeLink === 'TRAIN' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>लिंक कॉपी!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>ट्रेन लिंक शेयर</span>
                </>
              )}
            </button>

            {canManage && !readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const allVisibleTrains = visibleItems.filter(
                      (it) =>
                        it.mode === 'TRAIN' &&
                        (OFFICIAL_TRAIN_IDS_SET.has(it.id) ||
                          String(it.id).startsWith('tr-custom-train-'))
                    );
                    handleSortAllTrainsByTime(
                      allVisibleTrains.length > 0 ? allVisibleTrains : list
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-black transition cursor-pointer"
                  title="सभी अप व डाउन ट्रेनों को समय क्रमानुसार (00:00 से 23:59) सेट करें"
                >
                  <Clock className="w-3.5 h-3.5 text-orange-700" />
                  <span>समय क्रम सेट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('TRAIN', 'DOWN')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-black shadow-xs transition cursor-pointer bg-[#1e3a8a] hover:bg-blue-900"
                >
                  <Plus className="w-4 h-4" />
                  <span>नई ट्रेन जोड़ें (एडमिन)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Two Railway Tables: DOWN Trains & UP Trains matching the Station Board */}
        <div className="p-3.5 sm:p-5 space-y-5 bg-slate-50/60">
          {/* Interactive Instruction Banner for Clicking Any Train No. or Train Name */}
          <div className="rounded-xl bg-emerald-50 border-2 border-emerald-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-black text-emerald-950 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
                <Radio className="w-4 h-4 animate-pulse" />
              </span>
              <span>
                किसी भी ट्रेन के <strong>गाड़ी नंबर (Train No.)</strong> या <strong>ट्रेन के नाम</strong> पर क्लिक करें — उस ट्रेन का आज का <strong>लाइव स्टेटस (Current Station, Delay और Upcoming Stations)</strong> तुरंत यहाँ खुलेगा।
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800 text-[11px] font-black">
              आज की तारीख: {getAutomaticTodayDateIST().displayDate}
            </span>
          </div>

          {renderTrainSubTable('DOWN', downTrains)}
          {renderTrainSubTable('UP', upTrains)}

          {/* Official Days Legend from the Badnagar Railway Station Board */}
          <div className="rounded-xl bg-indigo-950 text-white px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold border border-indigo-800 shadow-xs">
            <span>
              📅 <strong>दिन (DAYS):</strong> 1-सोम (MON), 2-मंगल (TUE), 3-बुध (WED), 4-गुरु (THU), 5-शुक्र (FRI), 6-शनि (SAT), 7-रवि (SUN)
            </span>
            <span className="text-amber-300 font-black">
              पश्चिम रेलवे, बड़नगर (W.R.) • W.E.F. 01-01-2026
            </span>
          </div>

          {/* Bottom Blue Notice Bar */}
          <div className="rounded-xl bg-[#0d3b66] text-white px-4 py-3 flex items-center justify-center gap-2.5 shadow-xs border border-blue-900 text-center">
            <div className="p-1.5 rounded-full bg-white text-[#0d3b66] shrink-0">
              <Train className="w-4 h-4" />
            </div>
            <p className="text-xs sm:text-sm font-black tracking-wide">
              ट्रेन की लोकेशन जानने के लिए <span className="text-amber-300 underline">RailOne</span> एप का उपयोग करें ।
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderOutstationBusSection = (list: TransportTimetableItem[]) => {
    const allOutstationCities = Array.from(
      new Set([
        ...(formConfig.cityPresets || DEFAULT_FORM_CONFIG.cityPresets),
        ...visibleItems
          .filter((it) => it.mode === 'OUTSTATION_BUS' && it.originCity)
          .map((it) => it.originCity as string),
      ])
    );

    const activeOutRouteMeta =
      selectedOutstationRoute !== 'ALL'
        ? MAJOR_TRANSPORT_ROUTES.find((r) => r.key === selectedOutstationRoute)
        : undefined;
    const activeCityTitle = activeOutRouteMeta
      ? activeOutRouteMeta.outstationLabel
      : selectedOriginCity !== 'ALL'
      ? `${selectedOriginCity} से बड़नगर`
      : 'सभी शहरों से बड़नगर';
    const outstationLatestDate = formatHindiDate(
      getLatestUpdatedIso(list) || getLatestUpdatedIso(allOutstationItemsUnfilteredCity)
    );
    const outstationExportPayload = {
      sectionKind: 'OUTSTATION_BUS' as const,
      sectionTitle: `बाहरी बस समय सारणी — ${activeCityTitle}`,
      sectionSubtitle:
        'अन्य शहरों से बड़नगर आने के लिए मिलने वाली बसों का समय, प्रकार एवं स्टॉपेज रूट सूची',
      sectionSharePath: '/transport/outstation-bus',
      fileSlug: activeOutRouteMeta
        ? `outstation-${activeOutRouteMeta.key}`
        : selectedOriginCity !== 'ALL'
        ? 'outstation-city-timetable'
        : 'outstation-bus-timetable',
      items: list,
      lastUpdatedText: outstationLatestDate,
    };

    return (
      <div className="rounded-2xl border-2 border-emerald-300 bg-white shadow-xs overflow-x-clip">
        {/* Sub-section Header Bar */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-emerald-200">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl text-white shadow-xs shrink-0 bg-emerald-700">
              <Bus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  3. बाहरी बस समय सारणी — {activeCityTitle}
                </h2>
                <span className="text-xs font-semibold text-emerald-900 tabular-nums">
                  · कुल {list.length} बसें
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                उज्जैन, इंदौर, रतलाम, बदनावर, धार, भोपाल, देवास, नागदा व खाचरौद आदि अन्य शहरों से बड़नगर आने के लिए मिलने वाली बसों का समय, प्रकार एवं बस स्टॉपेज रूट लिस्ट
              </p>
              <p className="text-[11px] text-slate-600 mt-1 tabular-nums">
                अंतिम अपडेट दिनांक:{' '}
                <span className="font-bold text-slate-900">{outstationLatestDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <TimetableOfflineDownloadButtons
              payload={outstationExportPayload}
              accent="emerald"
            />

            <button
              type="button"
              onClick={() => handleShareSectionLink('OUTSTATION_BUS')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer min-h-[40px]"
              title="बाहरी बस समय सारणी की लिंक शेयर करें"
            >
              {copiedModeLink === 'OUTSTATION_BUS' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>लिंक कॉपी!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>बाहरी बस लिंक शेयर</span>
                </>
              )}
            </button>

            {canManage && !readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const allOutstationBuses = visibleItems.filter(
                      (it) => it.mode === 'OUTSTATION_BUS'
                    );
                    handleSortScheduleMidnightToMidnight(
                      allOutstationBuses.length > 0 ? allOutstationBuses : list,
                      selectedOriginCity === 'ALL'
                        ? 'बाहरी बस समय सारणी'
                        : `सभी बाहरी बसें (${selectedOriginCity} सहित)`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-black transition cursor-pointer"
                  title="बाहरी बसों को प्रस्थान समय के क्रमानुसार (00:00 से 23:59) सेट करें"
                >
                  <Clock className="w-3.5 h-3.5 text-orange-700" />
                  <span>समय क्रम सेट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('OUTSTATION_BUS', 'UP', true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
                  title="बाहरी बस फॉर्म के लेबल, विकल्प व शहरों के नाम एडिट करें"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>फॉर्म एडिट करें (एडमिन)</span>
                </button>
              </>
            )}

            {!readOnly && (
              <button
                type="button"
                onClick={() => openAddModal('OUTSTATION_BUS')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-black shadow-xs transition cursor-pointer bg-emerald-700 hover:bg-emerald-800"
              >
                <Plus className="w-4 h-4" />
                <span>बाहरी बस जोड़ें</span>
              </button>
            )}
          </div>
        </div>

        {/* City Filter Bar for Outstation Buses to Barnagar */}
        <div className="px-4 py-3 bg-emerald-50/50 border-b border-emerald-200 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-black text-emerald-950 shrink-0">
            शहर चुनें (कहाँ से बड़नगर आना है):
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedOriginCity('ALL');
              setSelectedOutstationRoute('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition cursor-pointer ${
              selectedOriginCity === 'ALL' && selectedOutstationRoute === 'ALL'
                ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                : 'bg-white text-slate-700 border-emerald-200 hover:bg-emerald-100/60'
            }`}
          >
            सभी शहर
          </button>
          {allOutstationCities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => {
                setSelectedOriginCity(city);
                setSelectedOutstationRoute('ALL');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                selectedOriginCity === city && selectedOutstationRoute === 'ALL'
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                  : 'bg-white text-slate-700 border-emerald-200 hover:bg-emerald-100/60'
              }`}
            >
              {city} से बड़नगर
            </button>
          ))}
        </div>

        {/* Outstation Bus Table */}
        {list.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Bus className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              चयनित शहर से अभी कोई बाहरी बस समय सारणी उपलब्ध नहीं है
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => openAddModal('OUTSTATION_BUS')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>अन्य शहर से बड़नगर के लिए बस जोड़ें</span>
              </button>
            )}
          </div>
        ) : (() => {
          const outKey = `outstation-${selectedOriginCity}`;
          const outVisibleCount = Math.min(getTableLimit(outKey), list.length);
          const visibleOutRows = list.slice(0, outVisibleCount);
          return (
          <>
          <SyncedHorizontalTableContainer rowCount={visibleOutRows.length} accent="emerald">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 shadow-2xs">
                <tr className="border-b text-[11px] sm:text-xs font-black uppercase tracking-wide bg-emerald-100 text-emerald-950 border-emerald-200">
                  <th className="py-3 px-3 sm:px-4 w-10 text-center">क्र.</th>
                  <th className="py-3 px-3 sm:px-4 min-w-[130px]">
                    किस शहर से बस मिलती है
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[180px]">
                    बाहरी बस का नाम (कहाँ से बड़नगर)
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[170px]">
                    बस छूटने / बड़नगर पहुँचने का समय
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[120px]">
                    बस का प्रकार (लोकल / फास्ट / स्लीपर)
                  </th>
                  <th className="py-3 px-3 sm:px-4 min-w-[260px]">
                    बस कहाँ-कहाँ से होकर बड़नगर आती है (बस स्टॉपेज रूट)
                  </th>
                  {canManage && (
                    <th className="py-3 px-3 sm:px-4 min-w-[210px] bg-amber-100/80 text-amber-950">
                      👤 डालने वाले यूजर की जानकारी (एडमिन)
                    </th>
                  )}
                  {canManage && (
                    <th className="py-3 px-3 sm:px-4 text-right min-w-[175px]">
                      प्रबंधन (ऊपर/नीचे व एडिट)
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {visibleOutRows.map((item, idx) => {
                  const repeatInfo = canManage
                    ? repeatBusAnalysis.badgeById.get(item.id)
                    : undefined;
                  return (
                  <tr
                    key={item.id}
                    className={`hover:bg-emerald-50/40 transition ${
                      item.isHidden
                        ? 'bg-rose-50/50 opacity-75'
                        : repeatInfo
                        ? 'bg-amber-50/75'
                        : ''
                    }`}
                  >
                    <td className="py-3.5 px-3 sm:px-4 text-center font-mono font-bold text-slate-500">
                      {idx + 1}
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-950 font-black text-xs whitespace-nowrap">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{item.originCity || 'अन्य शहर'} से</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-3 sm:px-4 font-black text-slate-900">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span>{item.vehicleName}</span>
                        {repeatInfo && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black"
                            title={`रिपीट बस (${repeatInfo.reasonLabel})`}
                          >
                            <AlertTriangle className="w-2.5 h-2.5 text-rose-700 shrink-0" />
                            <span>रिपीट बस</span>
                          </span>
                        )}
                        {item.isHidden && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                            हाईड
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                          {item.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 sm:px-4 space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 font-black text-xs">
                        <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>बस प्रस्थान: {item.departureTime}</span>
                      </div>
                      {item.barnagarTime && (
                        <div className="text-[11px] font-bold text-emerald-800">
                          📍 बड़नगर आगमन: {item.barnagarTime}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black border whitespace-nowrap ${getServiceBadgeColor(
                          item.serviceType
                        )}`}
                      >
                        {item.serviceType || 'लोकल'}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 sm:px-4">
                      {canManage && onUpdateItem && inlineEditingStopsId === item.id ? (
                        renderInlineStopsEditor(item)
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(item.routeStops || []).map((stop, sIdx) => (
                              <React.Fragment key={`${item.id}-stop-${sIdx}`}>
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${
                                    stop.includes('बड़नगर')
                                      ? 'bg-amber-100 border-amber-300 text-slate-950 font-black'
                                      : 'bg-slate-100 border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <MapPin className="w-3 h-3 text-emerald-700 shrink-0" />
                                  <span>{stop}</span>
                                </span>
                                {sIdx < (item.routeStops || []).length - 1 && (
                                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums pt-0.5">
                            अपडेट दिनांक: {formatCompactDate(item.updatedAt || item.createdAt)}
                          </div>
                          {canManage && onUpdateItem && (
                            <button
                              type="button"
                              onClick={() => startInlineStopsEdit(item)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black transition cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>स्टॉपेज एडिट करें</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    {canManage && (
                      <td className="py-3.5 px-3 sm:px-4 bg-amber-50/40">
                        <div className="p-2 rounded-xl bg-white border border-amber-200 shadow-2xs space-y-1 text-xs">
                          <div className="font-black text-slate-900 flex items-center gap-1.5">
                            <UserIcon className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                            <span>{item.addedBy || 'एडमिन / सिस्टम'}</span>
                          </div>
                          {item.addedByMobile && (
                            <div className="font-bold text-emerald-800 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-emerald-700 shrink-0" />
                              <a
                                href={`tel:${item.addedByMobile}`}
                                className="hover:underline"
                              >
                                {item.addedByMobile}
                              </a>
                            </div>
                          )}
                          {(item.addedByUsername || item.addedByWard) && (
                            <div className="text-[11px] font-semibold text-slate-600 flex flex-wrap items-center gap-1.5">
                              {item.addedByUsername && (
                                <span className="px-1.5 py-0.2 rounded bg-blue-50 text-blue-800 font-bold">
                                  @{item.addedByUsername.replace(/^@+/, '')}
                                </span>
                              )}
                              {item.addedByWard && (
                                <span className="text-slate-600">
                                  📍 {item.addedByWard}
                                </span>
                              )}
                            </div>
                          )}
                          {item.createdAt && (
                            <div className="text-[10px] text-slate-400 font-medium">
                              🕒 {new Date(item.createdAt).toLocaleDateString('hi-IN')}
                            </div>
                          )}
                        </div>
                      </td>
                    )}

                    {canManage && (
                      <td className="py-3.5 px-3 sm:px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {(onReorderItems || onUpdateItem) && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  handleMoveTransportRow(list, idx, 'UP')
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-800 hover:text-emerald-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                title="बस को ऊपर करें (Move Up)"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === list.length - 1}
                                onClick={() =>
                                  handleMoveTransportRow(list, idx, 'DOWN')
                                }
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-800 hover:text-emerald-900 border border-slate-300 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                                title="बस को नीचे करें (Move Down)"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {onUpdateItem && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                              title="एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onUpdateItem && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(item.id, {
                                  isHidden: !item.isHidden,
                                })
                              }
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                item.isHidden
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                              }`}
                              title={
                                item.isHidden ? 'दिखाएं (Unhide)' : 'हाईड करें'
                              }
                            >
                              {item.isHidden ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          {onDeleteItem && (
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer"
                              title="हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </SyncedHorizontalTableContainer>
          <ListSeeMoreBar
            className="px-4 pb-4 mt-0"
            totalCount={list.length}
            visibleCount={outVisibleCount}
            remainingCount={Math.max(0, list.length - outVisibleCount)}
            hasMore={outVisibleCount < list.length}
            canCollapse={list.length > TRANSPORT_TABLE_INITIAL_ROWS && outVisibleCount > TRANSPORT_TABLE_INITIAL_ROWS}
            step={TRANSPORT_TABLE_STEP}
            itemLabel="बाहरी बसें"
            onShowMore={() => expandTableLimit(outKey, list.length)}
            onShowAll={() => expandTableLimit(outKey, list.length, true)}
            onShowLess={() => collapseTableLimit(outKey)}
          />
          </>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Section Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-900 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{headerMeta.badgeText}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                {headerMeta.title}
              </h1>
              {canManage && (
                <SectionHeaderEditButton
                  isEditing={headerMeta.isEditing}
                  onToggle={() => headerMeta.setIsEditing(!headerMeta.isEditing)}
                />
              )}
            </div>
            <p className="text-xs sm:text-sm text-blue-100 max-w-3xl leading-relaxed">
              {headerMeta.subtitle}
            </p>
          </div>

          {!readOnly && canManage && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openAddModal('BUS')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black shadow-sm transition cursor-pointer"
              >
                <Bus className="w-4 h-4" />
                <span>+ बस जोड़ें (एडमिन)</span>
              </button>
              <button
                type="button"
                onClick={() => openAddModal('TRAIN', 'UP')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-[#1e3a8a] text-xs font-black shadow-sm transition cursor-pointer"
              >
                <Train className="w-4 h-4" />
                <span>+ ट्रेन जोड़ें (एडमिन)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openAddModal(
                    effectiveSubTab === 'TRAIN'
                      ? 'TRAIN'
                      : effectiveSubTab === 'BUS'
                      ? 'BUS'
                      : 'OUTSTATION_BUS',
                    'UP',
                    true
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition cursor-pointer"
                title="फॉर्म के लेबल और विकल्प एडिट करें"
              >
                <Settings className="w-4 h-4" />
                <span>फॉर्म एडिट करें (एडमिन)</span>
              </button>
            </div>
          )}
        </div>

        {headerMeta.isEditing && (
          <InlineSectionHeaderEditor
            initialTitle={headerMeta.title}
            initialSubtitle={headerMeta.subtitle}
            initialBadgeText={headerMeta.badgeText}
            hasBadge
            onSave={headerMeta.saveHeader}
            onCancel={() => headerMeta.setIsEditing(false)}
          />
        )}

        {/* Three Tabs (Admin can reorder Left/Right & Hide/Show) */}
        <div className="pt-2 border-t border-blue-800/80 space-y-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 min-w-0">
              {orderedTransportSubs.map((sub) => {
                if (hiddenSubSections.includes(sub.id)) return null;
                if (sub.tab === 'BUS') {
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onChangeSubTab && onChangeSubTab('BUS')}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 flex-wrap transition cursor-pointer ${
                        effectiveSubTab === 'BUS'
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'bg-blue-950/60 text-blue-100 hover:bg-blue-800/70 border border-blue-700/60'
                      }`}
                    >
                      <Bus className="w-4 h-4 shrink-0" />
                      <span>बस समय सारणी ({busItems.length})</span>
                      {canManage && repeatBusAnalysis.busRepeatCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                          ⚠️ {repeatBusAnalysis.busRepeatCount} रिपीट
                        </span>
                      )}
                    </button>
                  );
                }
                if (sub.tab === 'TRAIN') {
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onChangeSubTab && onChangeSubTab('TRAIN')}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        effectiveSubTab === 'TRAIN'
                          ? 'bg-white text-[#1e3a8a] shadow-xs'
                          : 'bg-blue-950/60 text-blue-100 hover:bg-blue-800/70 border border-blue-700/60'
                      }`}
                    >
                      <Train className="w-4 h-4 shrink-0" />
                      <span>ट्रेन समय सारणी ({trainItems.length})</span>
                    </button>
                  );
                }
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onChangeSubTab && onChangeSubTab('OUTSTATION_BUS')}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 flex-wrap transition cursor-pointer ${
                      effectiveSubTab === 'OUTSTATION_BUS'
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : 'bg-blue-950/60 text-blue-100 hover:bg-blue-800/70 border border-blue-700/60'
                    }`}
                  >
                    <Bus className="w-4 h-4 shrink-0" />
                    <span>बाहरी बस — अन्य शहरों से बड़नगर ({outstationBusItems.length})</span>
                    {canManage && repeatBusAnalysis.outstationRepeatCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                        ⚠️ {repeatBusAnalysis.outstationRepeatCount} रिपीट
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {canManage && !readOnly && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
              <InlineSubSectionBarTrigger
                hiddenCount={hiddenTransportSubCount}
                isOpen={showSubBarControls}
                onClick={() => setShowSubBarControls((prev) => !prev)}
              />
            )}
          </div>

          {canManage && !readOnly && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
            <InlineSubSectionBarControls
              title="वाहन समय सारणी — सब-सेक्शन आगे-पीछे व हाइड (Admin)"
              items={orderedTransportSubs.map((s) => ({ id: s.id, label: s.label }))}
              hiddenSubSections={hiddenSubSections}
              onToggleHidden={onToggleSubSectionHidden}
              onMoveOrder={onUpdateSubSectionOrder}
              isOpen={showSubBarControls}
              onClose={() => setShowSubBarControls(false)}
            />
          )}
        </div>
      </div>

      {saveToast && (
        <div
          className={`p-3 rounded-xl border-2 text-xs sm:text-sm font-black flex items-center justify-between gap-2 shadow-2xs ${
            saveToastIsWarning
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-emerald-50 border-emerald-400 text-emerald-950'
          }`}
        >
          <div className="flex items-center gap-2">
            {saveToastIsWarning ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{saveToast}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSaveToast(null);
              setSaveToastIsWarning(false);
            }}
            className={`p-1 cursor-pointer ${
              saveToastIsWarning
                ? 'text-amber-800 hover:text-amber-950'
                : 'text-emerald-800 hover:text-emerald-950'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Alert: Repeat / Duplicate Buses in Bus Timetable */}
      {canManage && repeatBusAnalysis.groups.length > 0 && (
        <div className="rounded-2xl border-2 border-rose-400 bg-rose-50/90 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0 shadow-2xs">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-black text-rose-950">
                    एडमिन चेतावनी: बस समय सारणी में रिपीट बस की जानकारी मिली है
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black">
                    {repeatBusAnalysis.groups.length} रिपीट समूह ({repeatBusAnalysis.totalRepeatedItems} बसें)
                  </span>
                </div>
                <p className="text-xs font-semibold text-rose-800 mt-0.5">
                  नीचे दी गई बसें एक ही नाम, समय या रूट पर दोहराई (Repeat) गई हैं। एडमिन यहाँ से इन्हें जांच कर एडिट, हाईड या हटा सकते हैं।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRepeatDetails((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-100 text-rose-900 border border-rose-300 text-xs font-black shrink-0 cursor-pointer transition"
            >
              {showRepeatDetails ? 'सूची छुपाएँ' : 'रिपीट बस सूची देखें'}
            </button>
          </div>

          {showRepeatDetails && (
            <div className="space-y-3 pt-1">
              {repeatBusAnalysis.groups.map((group, gIdx) => (
                <div
                  key={group.groupKey}
                  className="rounded-xl bg-white border border-rose-200 p-3 space-y-2 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-rose-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-900 text-[11px] font-black">
                        समूह #{gIdx + 1}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-black ${
                          group.mode === 'OUTSTATION_BUS'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-orange-100 text-orange-900'
                        }`}
                      >
                        {group.mode === 'OUTSTATION_BUS' ? 'बाहरी बस' : 'बस समय सारणी'}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-black">
                        कारण: {group.reasonLabel}
                      </span>
                    </div>
                    {onChangeSubTab && effectiveSubTab !== group.mode && (
                      <button
                        type="button"
                        onClick={() => onChangeSubTab(group.mode)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        इस सेक्शन में देखें →
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100">
                    {group.items.map((repItem) => (
                      <div
                        key={repItem.id}
                        className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-slate-900">
                              {repItem.vehicleName}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-black text-slate-800">
                              🕒 {repItem.departureTime}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-bold">
                              {repItem.serviceType || 'लोकल'}
                            </span>
                            {repItem.isHidden && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                हाईड
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 font-semibold">
                            रूट: {(repItem.routeStops || []).join(' → ')}
                            {repItem.addedBy ? ` • द्वारा: ${repItem.addedBy}` : ''}
                            {repItem.addedByMobile ? ` (${repItem.addedByMobile})` : ''}
                          </div>
                        </div>

                        {!readOnly && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {onUpdateItem && (
                              <button
                                type="button"
                                onClick={() => openEditModal(repItem)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-black cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>एडिट</span>
                              </button>
                            )}
                            {onUpdateItem && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateItem(repItem.id, {
                                    isHidden: !repItem.isHidden,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-black cursor-pointer"
                              >
                                {repItem.isHidden ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                                <span>{repItem.isHidden ? 'दिखाएं' : 'हाईड'}</span>
                              </button>
                            )}
                            {onDeleteItem && (
                              <button
                                type="button"
                                onClick={() => onDeleteItem(repItem.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>डुप्लीकेट हटाएं</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search & Service Type Filter Bar (लोकल / फास्ट / स्लीपर) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              effectiveSubTab === 'TRAIN'
                ? 'गाड़ी नं. (जैसे 20958, 11125), ट्रेन का नाम, समय या रेलवे स्टेशन खोजें...'
                : effectiveSubTab === 'OUTSTATION_BUS'
                ? 'बाहरी बस का नाम, शहर (उज्जैन, इंदौर, रतलाम आदि), समय या बस स्टॉपेज खोजें...'
                : 'बस का नाम, प्रस्थान समय, प्रकार या बस स्टॉपेज/शहर खोजें...'
            }
            className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['ALL', 'लोकल', 'फास्ट', 'स्लीपर'].map((typeOpt) => (
            <button
              key={typeOpt}
              type="button"
              onClick={() => setSelectedServiceType(typeOpt)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition cursor-pointer ${
                selectedServiceType === typeOpt
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {typeOpt === 'ALL' ? 'सभी प्रकार' : typeOpt}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: Bus Timetable (बस समय सारणी — बड़नगर से) */}
      {effectiveSubTab === 'BUS' && !hideBusSub && renderBusSection(busItems)}

      {/* Section 2: Train Timetable (ट्रेन समय सारणी) */}
      {effectiveSubTab === 'TRAIN' && !hideTrainSub && renderTrainSection(trainItems)}

      {/* Section 3: Outstation Bus Timetable (बाहरी बस — बड़नगर के लिए अन्य शहरों से मिलने वाली बस) */}
      {effectiveSubTab === 'OUTSTATION_BUS' &&
        !hideOutstationSub &&
        renderOutstationBusSection(outstationBusItems)}

      {/* ट्रेन/बस डिस्क्लेमर नोट */}
      <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed font-semibold">
          समय में रेलवे/रोडवेज द्वारा परिवर्तन संभव है। यात्रा से पहले स्टेशन या बस स्टैंड से पुष्टि अवश्य करें।
        </p>
      </div>

      {/* नीचे लिंक शेयर ऑप्शन के ठीक ऊपर: इमेज डाउनलोड करें का ऑप्शन */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          disabled={bottomImageBusy}
          onClick={handleBottomDownloadImage}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black shadow-sm transition cursor-pointer disabled:opacity-60 min-h-[42px]"
          title="समय सारणी की इमेज (संस्था विवरण व QR कोड सहित) डाउनलोड करें"
        >
          {bottomImageBusy ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : bottomImageDone ? (
            <Check className="w-4 h-4 text-emerald-200 shrink-0" />
          ) : (
            <FileImage className="w-4 h-4 shrink-0" />
          )}
          <span>
            {bottomImageBusy
              ? 'इमेज तैयार हो रही है...'
              : bottomImageDone
              ? 'इमेज डाउनलोड हो गई!'
              : 'इमेज डाउनलोड करें'}
          </span>
        </button>
      </div>

      {/* Add / Edit Bus, Train or Outstation Bus Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2.5 rounded-xl text-white shrink-0 ${
                    formMode === 'BUS'
                      ? 'bg-orange-600'
                      : formMode === 'OUTSTATION_BUS'
                      ? 'bg-emerald-700'
                      : 'bg-[#1e3a8a]'
                  }`}
                >
                  {formMode === 'TRAIN' ? (
                    <Train className="w-5 h-5" />
                  ) : (
                    <Bus className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    {editingItemId
                      ? formMode === 'BUS'
                        ? 'बस समय सारणी एडिट करें'
                        : formMode === 'OUTSTATION_BUS'
                        ? 'बाहरी बस (अन्य शहर से बड़नगर) एडिट करें'
                        : 'ट्रेन समय सारणी एडिट करें'
                      : formMode === 'BUS'
                      ? formConfig.busModalTitle
                      : formMode === 'OUTSTATION_BUS'
                      ? formConfig.outstationModalTitle
                      : formConfig.trainModalTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {formMode === 'TRAIN'
                      ? 'ट्रेन का नाम, प्रस्थान समय, ट्रेन प्रकार (लोकल/फास्ट/स्लीपर) और रेलवे स्टेशन लिस्ट दर्ज करें'
                      : formConfig.outstationModalSubtitle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftFormConfig(formConfig);
                      setCityPresetsInput(
                        (formConfig.cityPresets || []).join(', ')
                      );
                      setServiceTypesInput(
                        (formConfig.serviceTypeOptions || []).join(', ')
                      );
                      setIsEditingFormConfig(!isEditingFormConfig);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition cursor-pointer ${
                      isEditingFormConfig
                        ? 'bg-amber-500 text-slate-950 border-amber-600'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                    }`}
                    title="एडमिन: इस फॉर्म के लेबल, नाम और विकल्प सुधारें"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>
                      {isEditingFormConfig ? 'फॉर्म एडिटर बंद करें' : 'फॉर्म एडिट करें'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {formConfigSavedToast && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-black flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  एडमिन द्वारा फॉर्म में किए गए बदलाव स्थायी रूप से सेव हो गए हैं!
                </span>
              </div>
            )}

            {/* Mode Switcher inside Form (BUS and TRAIN only for Admin; OUTSTATION_BUS open for everyone) */}
            {canManage ? (
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFormMode('BUS')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    formMode === 'BUS'
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Bus className="w-3.5 h-3.5 shrink-0" />
                  <span>बस (बड़नगर से)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('TRAIN')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    formMode === 'TRAIN'
                      ? 'bg-[#1e3a8a] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Train className="w-3.5 h-3.5 shrink-0" />
                  <span>ट्रेन समय सारणी</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('OUTSTATION_BUS')}
                  className={`py-2 px-2 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    formMode === 'OUTSTATION_BUS'
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Bus className="w-3.5 h-3.5 shrink-0" />
                  <span>बाहरी बस (बड़नगर हेतु)</span>
                </button>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <Bus className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{formConfig.outstationBannerText}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 text-[10px] font-black">
                  नागरिक सहयोग
                </span>
              </div>
            )}

            {/* ADMIN FORM CUSTOMIZER PANEL (Allows Admin to edit all form labels, placeholders, city presets & options) */}
            {canManage && isEditingFormConfig && (
              <div className="p-4 rounded-2xl bg-amber-50/90 border-2 border-amber-300 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 border-b border-amber-200 pb-2">
                  <div className="flex items-center gap-1.5 text-amber-950 font-black text-xs sm:text-sm">
                    <Settings className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      एडमिन फॉर्म कस्टमाइज़र ({' '}
                      {formMode === 'OUTSTATION_BUS'
                        ? 'बाहरी बस फॉर्म'
                        : formMode === 'BUS'
                        ? 'बड़नगर बस फॉर्म'
                        : 'ट्रेन फॉर्म'}{' '}
                      के शब्द व विकल्प सुधारें )
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetFormConfig}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold cursor-pointer"
                    title="डिफ़ॉल्ट लेबल वापस लाएं"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>डिफ़ॉल्ट रीसेट</span>
                  </button>
                </div>

                {formMode === 'OUTSTATION_BUS' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फॉर्म का मुख्य शीर्षक (Modal Heading)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationModalTitle}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationModalTitle: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फॉर्म का उप-शीर्षक (Subtitle)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationModalSubtitle}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationModalSubtitle: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        शहर चुनने का लेबल
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.originCityLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            originCityLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        शहर इनपुट प्लेसहोल्डर
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.originCityPlaceholder}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            originCityPlaceholder: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        शहरों के बटन (कॉमा , लगाकर लिखें)
                      </label>
                      <input
                        type="text"
                        value={cityPresetsInput}
                        onChange={(e) => setCityPresetsInput(e.target.value)}
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 1 लेबल (बस का नाम)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationNameLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationNameLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 1 प्लेसहोल्डर
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationNamePlaceholder}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationNamePlaceholder: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 2 लेबल (बस छूटने का समय)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationDepTimeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationDepTimeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        बड़नगर पहुँचने का समय लेबल
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationArrTimeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationArrTimeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 3 लेबल (बस का प्रकार)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busTypeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busTypeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        बस प्रकार के विकल्प (कॉमा , से अलग)
                      </label>
                      <input
                        type="text"
                        value={serviceTypesInput}
                        onChange={(e) => setServiceTypesInput(e.target.value)}
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 4 लेबल (बस रूट / स्टॉपेज लिस्ट)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationStopsLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationStopsLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 4 स्टॉपेज प्लेसहोल्डर
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.outstationStopsPlaceholder}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            outstationStopsPlaceholder: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        अतिरिक्त जानकारी प्लेसहोल्डर
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busNotesPlaceholder}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busNotesPlaceholder: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        यूजर विवरण बॉक्स शीर्षक
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.submitterBoxTitle}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            submitterBoxTitle: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                  </div>
                )}

                {formMode === 'BUS' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        बस फॉर्म का शीर्षक
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busModalTitle}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busModalTitle: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 1 लेबल (बस का नाम)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busNameLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busNameLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 2 लेबल (प्रस्थान समय)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busDepTimeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busDepTimeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 3 लेबल (बस का प्रकार)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busTypeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busTypeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 4 लेबल (बस रूट / स्टॉपेज)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.busStopsLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            busStopsLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                  </div>
                )}

                {formMode === 'TRAIN' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        ट्रेन फॉर्म का शीर्षक
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.trainModalTitle}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            trainModalTitle: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 1 लेबल (ट्रेन का नाम)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.trainNameLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            trainNameLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 3 लेबल (ट्रेन का प्रकार)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.trainTypeLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            trainTypeLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-0.5">
                        फील्ड 4 लेबल (रेलवे स्टेशन रूट लिस्ट)
                      </label>
                      <input
                        type="text"
                        value={draftFormConfig.trainStopsLabel}
                        onChange={(e) =>
                          setDraftFormConfig({
                            ...draftFormConfig,
                            trainStopsLabel: e.target.value,
                          })
                        }
                        className="w-full p-2 rounded-lg border border-amber-300 bg-white font-semibold"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-200">
                  <button
                    type="button"
                    onClick={() => setIsEditingFormConfig(false)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    बंद करें
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFormConfig}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-2xs cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>फॉर्म बदलाव सेव करें</span>
                  </button>
                </div>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {formMode === 'TRAIN' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1">
                      गाड़ी नं. (Train No.)
                    </label>
                    <input
                      type="text"
                      value={trainNumber}
                      onChange={(e) => setTrainNumber(e.target.value)}
                      placeholder="उदा. 20958 / 09390"
                      className="w-full p-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1">
                      गाड़ी की दिशा (अप / डाउन)
                    </label>
                    <select
                      value={direction}
                      onChange={(e) =>
                        setDirection(e.target.value === 'DOWN' ? 'DOWN' : 'UP')
                      }
                      className="w-full p-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white font-bold focus:outline-none focus:border-blue-600"
                    >
                      <option value="UP">अप गाड़ी (रतलाम–बड़नगर–इन्दौर)</option>
                      <option value="DOWN">डाउन गाड़ी (इन्दौर–बड़नगर–रतलाम)</option>
                    </select>
                  </div>
                </div>
              )}

              {formMode === 'OUTSTATION_BUS' && (
                <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                  <label className="block text-xs font-black text-emerald-950">
                    {formConfig.originCityLabel}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      formConfig.cityPresets || DEFAULT_FORM_CONFIG.cityPresets
                    ).map((cityOpt) => (
                      <button
                        key={cityOpt}
                        type="button"
                        onClick={() => setOriginCity(cityOpt)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          originCity === cityOpt
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {cityOpt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    placeholder={formConfig.originCityPlaceholder}
                    className="w-full p-2 text-xs sm:text-sm rounded-xl border border-emerald-300 bg-white focus:outline-none focus:border-emerald-700"
                  />
                </div>
              )}

              {/* 1. Bus / Outstation Bus / Train Name */}
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1">
                  {formMode === 'TRAIN'
                    ? formConfig.trainNameLabel
                    : formMode === 'OUTSTATION_BUS'
                    ? formConfig.outstationNameLabel
                    : formConfig.busNameLabel}
                </label>
                <input
                  type="text"
                  value={vehicleName}
                  onChange={(e) => setVehicleName(e.target.value)}
                  placeholder={
                    formMode === 'BUS'
                      ? formConfig.busNamePlaceholder
                      : formMode === 'OUTSTATION_BUS'
                      ? formConfig.outstationNamePlaceholder
                      : formConfig.trainNamePlaceholder
                  }
                  className="w-full p-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* 2. Timings */}
              {formMode === 'BUS' ? (
                <div>
                  <label className="block text-xs font-black text-slate-800 mb-1">
                    {formConfig.busDepTimeLabel}
                  </label>
                  <input
                    type="text"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    placeholder={formConfig.busDepTimePlaceholder}
                    className="w-full p-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              ) : formMode === 'OUTSTATION_BUS' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1">
                      {formConfig.outstationDepTimeLabel}
                    </label>
                    <input
                      type="text"
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      placeholder={formConfig.outstationDepTimePlaceholder}
                      className="w-full p-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-emerald-900 mb-1">
                      {formConfig.outstationArrTimeLabel}
                    </label>
                    <input
                      type="text"
                      value={barnagarTime}
                      onChange={(e) => setBarnagarTime(e.target.value)}
                      placeholder={formConfig.outstationArrTimePlaceholder}
                      className="w-full p-2 text-xs sm:text-sm rounded-xl border border-emerald-300 bg-white focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-black text-amber-900 mb-1">
                        बड़नगर आगमन समय (ARR.)
                      </label>
                      <input
                        type="text"
                        value={barnagarArrivalTime}
                        onChange={(e) => setBarnagarArrivalTime(e.target.value)}
                        placeholder="उदा. 05:26"
                        className="w-full p-2 text-xs rounded-xl border border-amber-300 bg-white font-bold focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-black text-red-800 mb-1">
                        बड़नगर प्रस्थान समय (DEP.) *
                      </label>
                      <input
                        type="text"
                        value={barnagarTime}
                        onChange={(e) => {
                          setBarnagarTime(e.target.value);
                          setDepartureTime(e.target.value);
                        }}
                        placeholder="उदा. 05:28"
                        className="w-full p-2 text-xs rounded-xl border-2 border-amber-400 bg-white font-bold focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1">
                      दिन / स्थिति (DAY — चलने के वार)
                    </label>
                    <input
                      type="text"
                      value={runningDays}
                      onChange={(e) => setRunningDays(e.target.value)}
                      placeholder="उदा. प्रतिदिन (DAILY) / 2,3,5,6 (मंगल, बुध, शुक्र, शनि)"
                      className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              )}

              {/* 3. Local / Fast / Sleeper Column Info (Always says बस का प्रकार for both BUS and OUTSTATION_BUS) */}
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5">
                  {formMode === 'TRAIN'
                    ? formConfig.trainTypeLabel
                    : formConfig.busTypeLabel}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {(
                    formConfig.serviceTypeOptions ||
                    DEFAULT_FORM_CONFIG.serviceTypeOptions
                  ).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setServiceType(opt)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        serviceType === opt
                          ? formMode === 'OUTSTATION_BUS'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  placeholder="लोकल / फास्ट / स्लीपर"
                  className="w-full p-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* 4. Where it goes (Route Stops List Builder - Always says बस / बस स्टॉपेज for BUS and OUTSTATION_BUS) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block text-xs font-black text-slate-800">
                    {formMode === 'TRAIN'
                      ? formConfig.trainStopsLabel
                      : formMode === 'OUTSTATION_BUS'
                      ? formConfig.outstationStopsLabel
                      : formConfig.busStopsLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleModalBulkStops}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black cursor-pointer"
                  >
                    {isModalBulkStopsMode
                      ? 'एक-एक स्टॉपेज एडिट करें'
                      : 'एक साथ एडिट करें (कॉमा से)'}
                  </button>
                </div>

                {isModalBulkStopsMode ? (
                  <div className="space-y-1.5">
                    <textarea
                      rows={3}
                      value={modalBulkStopsText}
                      onChange={(e) => setModalBulkStopsText(e.target.value)}
                      placeholder={
                        formMode === 'TRAIN'
                          ? 'रतलाम, बड़नगर, फतेहाबाद, इन्दौर...'
                          : 'बड़नगर बस स्टैंड, इंगोरिया, चंदूखेड़ी, उज्जैन...'
                      }
                      className="w-full p-2.5 text-xs sm:text-sm rounded-xl border border-amber-300 bg-amber-50/40 font-semibold focus:outline-none focus:border-blue-600"
                    />
                    <p className="text-[11px] text-slate-500">
                      सभी {formMode === 'TRAIN' ? 'स्टेशन' : 'बस स्टॉपेज'} को कॉमा (,) लगाकर बदलें, जोड़ें या हटाएं।
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={stopInput}
                        onChange={(e) => setStopInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddStopToList();
                          }
                        }}
                        placeholder={
                          formMode === 'TRAIN'
                            ? formConfig.trainStopsPlaceholder
                            : formMode === 'OUTSTATION_BUS'
                            ? formConfig.outstationStopsPlaceholder
                            : formConfig.busStopsPlaceholder
                        }
                        className="flex-1 p-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={handleAddStopToList}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shrink-0 cursor-pointer"
                      >
                        + लिस्ट में जोड़ें
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      आप एक-एक करके या कॉमा (,) लगाकर कई{' '}
                      {formMode === 'TRAIN' ? 'रेलवे स्टेशन' : 'बस स्टॉपेज'} जोड़ सकते हैं, तथा नीचे किसी भी नाम को सीधे क्लिक करके एडिट भी कर सकते हैं।
                    </p>

                    {routeStops.length > 0 && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="text-[11px] font-black text-slate-700">
                          {formMode === 'TRAIN'
                            ? formConfig.addedTrainStopsTitle
                            : formConfig.addedBusStopsTitle}{' '}
                          ({routeStops.length}):
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {routeStops.map((stop, idx) => (
                            <div
                              key={`modal-stop-${idx}`}
                              className="flex items-center justify-between gap-2 bg-white px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                            >
                              <span className="font-mono font-bold text-slate-500 w-5 shrink-0 text-center">
                                {idx + 1}.
                              </span>
                              <input
                                type="text"
                                value={stop}
                                onChange={(e) => handleUpdateStopText(idx, e.target.value)}
                                className="flex-1 min-w-0 px-2 py-1 rounded-md border border-slate-200 bg-slate-50/70 focus:bg-white font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                              />
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveStop(idx, 'UP')}
                                  className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  title="ऊपर करें"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === routeStops.length - 1}
                                  onClick={() => handleMoveStop(idx, 'DOWN')}
                                  className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                                  title="नीचे करें"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveStop(idx)}
                                  className="p-1 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                                  title="हटाएं"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {formConfig.notesLabel}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    formMode === 'TRAIN'
                      ? formConfig.trainNotesPlaceholder
                      : formConfig.busNotesPlaceholder
                  }
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* Submitter User Info Box (So Admin can see & edit which user added this Outstation Bus) */}
              {formMode === 'OUTSTATION_BUS' && (
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>{formConfig.submitterBoxTitle}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {canManage ? 'डालने वाले का नाम' : 'आपका नाम *'}
                      </label>
                      <input
                        type="text"
                        value={submitterName}
                        onChange={(e) => setSubmitterName(e.target.value)}
                        placeholder="अपना नाम लिखें..."
                        className="w-full p-2 text-xs rounded-xl border border-amber-300 bg-white font-semibold focus:outline-none focus:border-amber-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {canManage
                          ? 'मोबाइल नंबर (10 अंक)'
                          : 'मोबाइल नंबर (10 अंक) *'}
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={submitterMobile}
                        onChange={(e) =>
                          setSubmitterMobile(
                            e.target.value.replace(/\D/g, '').slice(0, 10)
                          )
                        }
                        placeholder="98XXXXXXXX"
                        className="w-full p-2 text-xs rounded-xl border border-amber-300 bg-white font-semibold focus:outline-none focus:border-amber-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        वार्ड / शहर (वैकल्पिक)
                      </label>
                      <input
                        type="text"
                        value={submitterWard}
                        onChange={(e) => setSubmitterWard(e.target.value)}
                        placeholder="उदा. बड़नगर / उज्जैन"
                        className="w-full p-2 text-xs rounded-xl border border-amber-300 bg-white font-semibold focus:outline-none focus:border-amber-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Real-Time Repeat Bus Detection Warning inside Add / Edit Modal */}
              {(formMode === 'BUS' || formMode === 'OUTSTATION_BUS') &&
                modalRepeatMatches.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-400 space-y-2 shadow-2xs">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="text-xs font-black text-rose-950">
                          ⚠️ रिपीट बस चेतावनी: इस समय व नाम/रूट की बस पहले से समय सारणी में मौजूद है!
                        </p>
                        <p className="text-[11px] font-semibold text-rose-800">
                          {canManage
                            ? 'एडमिन अलर्ट: सेव करने पर यह समय सारणी में रिपीट बस के रूप में चिह्नित होगी और एडमिन नोटिफिकेशन में दर्ज होगी।'
                            : 'यदि आप यह बस जोड़ते हैं, तो एडमिन को रिपीट बस की चेतावनी तुरंत भेज दी जाएगी।'}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5 pl-6">
                      {modalRepeatMatches.slice(0, 3).map(({ item: m, reason }) => (
                        <div
                          key={`modal-rep-${m.id}`}
                          className="p-2 rounded-lg bg-white border border-rose-200 text-[11px] space-y-0.5"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap font-black text-slate-900">
                            <span>{m.vehicleName}</span>
                            <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200">
                              🕒 {m.departureTime}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-900">
                              {reason}
                            </span>
                          </div>
                          <div className="text-slate-600 font-semibold">
                            रूट: {(m.routeStops || []).join(' → ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 rounded-xl text-white text-xs font-black shadow-xs transition cursor-pointer ${
                    formMode === 'BUS'
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : formMode === 'OUTSTATION_BUS'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-[#1e3a8a] hover:bg-blue-900'
                  }`}
                >
                  {submitting
                    ? 'सेव हो रहा है...'
                    : editingItemId
                    ? 'बदलाव सेव करें'
                    : formMode === 'OUTSTATION_BUS'
                    ? 'बाहरी बस समय सारणी में जोड़ें'
                    : formMode === 'BUS'
                    ? 'बस समय सारणी में जोड़ें'
                    : 'ट्रेन समय सारणी में जोड़ें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🚆 Live Train Running Status Modal / Card (Opens when user clicks any Train No. or Train Name) */}
      {liveTrainTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
          onClick={() => setLiveTrainTarget(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border-2 border-blue-900 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0d3b66] via-[#1e3a8a] to-slate-900 text-white border-b border-blue-800">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-mono font-black">
                    गाड़ी नं. {liveTrainTarget.trainNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-black flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-pulse text-emerald-400" />
                    <span>LIVE RUNNING STATUS</span>
                  </span>
                  <span className="text-[11px] font-bold text-blue-200">
                    📅 तारीख: {liveTrainData?.displayDate || getAutomaticTodayDateIST().displayDate}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black truncate mt-1">
                  {liveTrainTarget.vehicleName}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchLiveTrainStatus(liveTrainTarget)}
                  disabled={liveTrainLoading}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black flex items-center gap-1 cursor-pointer transition"
                  title="लाइव स्टेटस रिफ्रेश करें"
                >
                  <RotateCcw
                    className={`w-3.5 h-3.5 ${liveTrainLoading ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden sm:inline">रिफ्रेश</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveTrainTarget(null)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                  <span>बंद करें</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 space-y-4 bg-slate-50">
              {liveTrainLoading ? (
                <div className="py-12 px-4 rounded-2xl bg-white border-2 border-blue-200 text-center space-y-4 shadow-xs">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 border-2 border-blue-300 text-[#1e3a8a] flex items-center justify-center mx-auto shadow-inner">
                    <Train className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-base sm:text-lg font-black text-[#1e3a8a]">
                      ट्रेन की लाइव लोकेशन खोजी जा रही है...
                    </p>
                    <p className="text-xs font-bold text-slate-600">
                      गाड़ी संख्या <span className="font-mono font-black text-slate-900">{liveTrainTarget.trainNumber}</span> ({liveTrainTarget.vehicleName}) • तारीख: {getAutomaticTodayDateIST().displayDate}
                    </p>
                  </div>
                  <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden mx-auto">
                    <div className="h-full bg-[#1e3a8a] animate-pulse w-2/3 rounded-full" />
                  </div>
                </div>
              ) : liveTrainError ? (
                <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-200 text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
                  <p className="text-sm font-black text-red-900">{liveTrainError}</p>
                  <button
                    type="button"
                    onClick={() => fetchLiveTrainStatus(liveTrainTarget)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>पुनः प्रयास करें</span>
                  </button>
                </div>
              ) : liveTrainData ? (
                <div className="space-y-4">
                  {/* Top Summary Strip: Dynamic Train No, Automatic Date & Checked Time */}
                  <div className="p-3 rounded-xl bg-blue-950 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-amber-300">
                        🚆 Train No: {liveTrainData.trainNo}
                      </span>
                      <span>•</span>
                      <span className="font-bold">
                        तारीख (Auto Date): {liveTrainData.displayDate || liveTrainData.date}
                      </span>
                      <span>•</span>
                      <span className="font-bold text-emerald-300">
                        दिन: {liveTrainData.runningDaysLabel}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono">
                      अपडेट समय: {liveTrainData.checkedAtTime} IST
                    </span>
                  </div>

                  {/* Grid: 1. Current Station Card & 2. Delay (लेट समय) Card */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Card 1: Current Station (वर्तमान स्टेशन) */}
                    <div className="p-4 rounded-2xl bg-white border-2 border-blue-300 shadow-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wide text-blue-800 flex items-center gap-1.5">
                          <Navigation className="w-3.5 h-3.5 text-blue-600" />
                          <span>Current Station (वर्तमान स्टेशन)</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black">
                          LIVE
                        </span>
                      </div>
                      <p className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                        {liveTrainData.currentStation.stationName}
                      </p>
                      <p className="text-xs font-bold text-slate-600 leading-relaxed">
                        {liveTrainData.currentStation.statusText}
                      </p>
                      {liveTrainData.badnagarStatus && (
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-black text-amber-900 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                          <span>
                            📍 बड़नगर आगमन: {liveTrainData.badnagarStatus.arrivalTime}
                          </span>
                          <span>
                            प्रस्थान: {liveTrainData.badnagarStatus.departureTime}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card 2: Delay (लेट समय) */}
                    <div
                      className={`p-4 rounded-2xl border-2 shadow-xs space-y-2 flex flex-col justify-between ${
                        liveTrainData.delay.isDelayed
                          ? 'bg-amber-50/70 border-amber-400'
                          : 'bg-emerald-50/70 border-emerald-400'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-700" />
                            <span>Delay (लेट समय / समय स्थिति)</span>
                          </span>
                          {liveTrainData.delay.isDelayed ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                              DELAYED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ON TIME</span>
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-base sm:text-lg font-black leading-snug ${
                            liveTrainData.delay.isDelayed
                              ? 'text-amber-950'
                              : 'text-emerald-950'
                          }`}
                        >
                          {liveTrainData.delay.label}
                        </p>
                        <p className="text-xs font-bold text-slate-700">
                          {liveTrainData.delay.minutes > 0
                            ? `यह ट्रेन अपने निर्धारित समय से लगभग ${liveTrainData.delay.minutes} मिनट देरी से चल रही है।`
                            : 'यह ट्रेन अपने निर्धारित समय (Right Time) के अनुसार संचालित है।'}
                        </p>
                      </div>

                      {liveTrainData.badnagarStatus && (
                        <div className="p-2 rounded-lg bg-white/90 border border-slate-200 text-[11px] font-bold text-slate-800">
                          {liveTrainData.badnagarStatus.statusText}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card 3: Upcoming Stations (आगामी स्टेशन) */}
                  <div className="rounded-2xl bg-white border-2 border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                        <h4 className="text-xs sm:text-sm font-black">
                          Upcoming Stations (आगामी स्टेशन एवं समय सारणी)
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-amber-300 text-[11px] font-black">
                        {liveTrainData.upcomingStations.length} स्टेशन
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200">
                      {liveTrainData.upcomingStations.map((st, idx) => (
                        <div
                          key={`${st.stationName}-${idx}`}
                          className={`p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition ${
                            st.isBadnagar
                              ? 'bg-amber-50/90 border-l-4 border-l-amber-500'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5 ${
                                st.isBadnagar
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-blue-100 text-blue-900'
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs sm:text-sm font-black text-slate-900">
                                  {st.stationName}
                                </span>
                                {st.isBadnagar && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                                    ★ बड़नगर स्टेशन
                                  </span>
                                )}
                              </div>
                              {st.distanceNote && (
                                <p className="text-[11px] font-semibold text-slate-500">
                                  {st.distanceNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black">
                              आगमन: {st.expectedArrival || st.scheduledArrival || '—'}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-950 text-xs font-black">
                              प्रस्थान: {st.expectedDeparture || st.scheduledDeparture || '—'}
                            </span>
                            <span
                              className={`px-2 py-1 rounded-lg text-[11px] font-black ${
                                (st.delayText || '').includes('लेट') &&
                                !(st.delayText || '').includes('0')
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              }`}
                            >
                              {st.delayText || 'सही समय पर'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Grounding Web Sources if available */}
                  {liveTrainData.groundingLinks &&
                    liveTrainData.groundingLinks.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                        <p className="text-[11px] font-black text-slate-600">
                          🌐 लाइव वेब स्रोत (Live Railway Sources):
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {liveTrainData.groundingLinks.map((lnk, i) => (
                            <a
                              key={i}
                              href={lnk.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span className="truncate max-w-[200px]">
                                {lnk.title}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
