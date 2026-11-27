import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  PhoneCall,
  ShieldCheck,
  User as UserIcon,
  Bell,
  Heart,
  MessageCircle,
  Megaphone,
  AlertTriangle,
  CheckCheck,
  Star,
  X,
  Menu,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { User, AppNotification, SectionArchitectureConfig } from '../types';
import { PORTAL_NAV_CATALOG, PORTAL_NAV_BY_ID } from '../data/navBarCatalog';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isAdminMode: boolean;
  setIsAdminMode: (admin: boolean) => void;
  currentUser: User | null;
  isSuperAdmin?: boolean;
  headerNavOrder?: string[];
  disabledSections?: string[];
  sectionArchitecture?: SectionArchitectureConfig;
  onOpenAuthModal: () => void;
  notifications?: AppNotification[];
  onMarkNotificationRead?: (notificationId?: string) => void;
  onSelectNotification?: (notif: AppNotification) => void;
  isPublicViewMode?: boolean;
  moreSection?: string;
  onSelectPublicSection?: (secId: string) => void;
  viewMode?: 'mobile' | 'desktop';
  onToggleViewMode?: () => void;
  onOpenRightMenu?: () => void;
  showRightMenuButton?: boolean;
  messengerUnreadCount?: number;
  activeNewsCategory?: string;
  famousSubTab?: string;
  onToggleHeaderNavHidden?: (sectionId: string) => void;
  onMoveHeaderNavOrder?: (sectionId: string, direction: 'LEFT' | 'RIGHT') => void;
  onUpdateExtraHeaderNavIds?: (ids: string[]) => Promise<void> | void;
  onNavigateShortcut?: (optionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  isAdminMode,
  setIsAdminMode,
  currentUser,
  isSuperAdmin = false,
  headerNavOrder,
  disabledSections = [],
  sectionArchitecture,
  onOpenAuthModal,
  notifications = [],
  onMarkNotificationRead,
  onSelectNotification,
  isPublicViewMode = false,
  moreSection,
  onSelectPublicSection,
  viewMode = 'mobile',
  onOpenRightMenu,
  showRightMenuButton = true,
  messengerUnreadCount = 0,
  activeNewsCategory = 'ALL',
  famousSubTab = '',
  onToggleHeaderNavHidden,
  onMoveHeaderNavOrder,
  onUpdateExtraHeaderNavIds,
  onNavigateShortcut,
}) => {
  const isSuperAdminAccount = Boolean(
    isSuperAdmin ||
      (currentUser &&
        (currentUser.role === 'SUPER_ADMIN' ||
          currentUser.role === 'MAIN_ADMIN' ||
          currentUser.email?.trim().toLowerCase() === 'hemantparmarrr@gmail.com' ||
          currentUser.username?.toLowerCase() === 'admin_badnagar' ||
          currentUser.username?.toLowerCase() === 'humbarnagarwale' ||
          currentUser.username?.toLowerCase() === 'hemantparmar1804' ||
          currentUser.username?.toLowerCase() === 'hemantparmarrr' ||
          currentUser.mobile === '9999900001' ||
          currentUser.mobile === '9999999999'))
  );
  const canOpenAdminConsole = Boolean(
    isSuperAdminAccount ||
      (currentUser?.promotion?.isPromoted && currentUser?.promotion?.canAccessAdminPanel)
  );
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showHeaderNavManager, setShowHeaderNavManager] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'ALL' | 'PERSONAL' | 'ADMIN'>('ALL');
  const panelRef = useRef<HTMLDivElement | null>(null);

  const readerKey = currentUser?.mobile || currentUser?.username || 'guest';

  const unreadCount = notifications.filter((n) => !n.readBy?.includes(readerKey)).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setShowNotifPanel(false);
      }
    };
    if (showNotifPanel) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifPanel]);

  const filteredNotifications = notifications.filter((n) => {
    if (notifFilter === 'PERSONAL') {
      return (
        n.type === 'POST_LIKE' ||
        n.type === 'POST_COMMENT' ||
        n.type === 'COMPLAINT_LIKE' ||
        n.type === 'COMPLAINT_COMMENT' ||
        n.type === 'BUSINESS_FEEDBACK'
      );
    }
    if (notifFilter === 'ADMIN') {
      return (
        n.type === 'SUPER_ADMIN_POST' ||
        n.type === 'SUPER_ADMIN_NEWS' ||
        n.type === 'SECTION_ENTRY' ||
        n.type === 'BUSINESS_FEEDBACK'
      );
    }
    return true;
  });

  const getNotifIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'POST_LIKE':
      case 'COMPLAINT_LIKE':
        return <Heart className="w-4 h-4 text-pink-600 fill-pink-500 shrink-0" />;
      case 'POST_COMMENT':
      case 'COMPLAINT_COMMENT':
        return <MessageCircle className="w-4 h-4 text-blue-600 shrink-0" />;
      case 'BUSINESS_FEEDBACK':
        return <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />;
      case 'SECTION_ENTRY':
        return <Bell className="w-4 h-4 text-emerald-600 shrink-0" />;
      case 'SUPER_ADMIN_POST':
        return <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />;
      case 'SUPER_ADMIN_NEWS':
        return <Megaphone className="w-4 h-4 text-purple-600 shrink-0" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0" />;
    }
  };

  const defaultNavLinks = [
    { id: 'home', label: 'होम' },
    { id: 'posts', label: 'बड़नगर उपयोगी' },
    { id: 'about-sanstha', label: 'संस्था के बारे में' },
    { id: 'membership', label: 'संस्था सदस्यता' },
    { id: 'newspapers', label: 'बड़नगर अखबार' },
    { id: 'famous', label: 'बड़नगर प्रसिद्ध' },
    { id: 'transport', label: 'वाहन समय सारणी' },
    { id: 'avashyakta', label: 'आवश्यकता' },
    { id: 'complaints', label: 'जनसमस्या' },
    { id: 'blood', label: 'रक्तदान' },
    { id: 'sahyog', label: 'जनसहयोग (Donation)' },
    { id: 'directory', label: 'बाजार' },
    { id: 'news', label: 'बड़नगर अपडेट' },
    { id: 'hospitals', label: 'अस्पताल और क्लिनिक' },
    { id: 'contacts', label: 'संपर्क' },
    { id: 'polls', label: 'पोल' },
    { id: 'notifications', label: 'नोटिफिकेशन सेंटर' },
    { id: 'more', label: 'अन्य सेवाएँ' },
  ];

  const customNavLinks = (sectionArchitecture?.customMainSections || [])
    .filter((cms) => cms.showInHeaderNav !== false)
    .map((cms) => ({
      id: cms.id,
      label: cms.navLabel || cms.title,
      isCustomHidden: Boolean(cms.isHidden),
    }));

  const extraHeaderIds = Array.isArray(sectionArchitecture?.extraHeaderNavIds)
    ? sectionArchitecture!.extraHeaderNavIds!
    : [];

  const defaultNavIdSet = new Set(defaultNavLinks.map((d) => d.id));
  const extraNavLinks = extraHeaderIds
    .filter((id) => !defaultNavIdSet.has(id) && PORTAL_NAV_BY_ID[id])
    .map((id) => {
      const cat = PORTAL_NAV_BY_ID[id];
      const ov = sectionArchitecture?.sectionOverrides?.[id];
      return {
        id: cat.id,
        label: ov?.navLabel?.trim() || cat.label,
        isCustomHidden: Boolean(ov?.isHidden),
        isExtraOption: true,
      };
    });

  const baseNavLinks = [
    ...defaultNavLinks.map((lnk) => {
      const ov = sectionArchitecture?.sectionOverrides?.[lnk.id];
      const rawLabel = ov?.navLabel?.trim() || ov?.title?.trim() || lnk.label;
      const normalizedLabel =
        lnk.id === 'posts' &&
        (rawLabel.trim() === 'पोस्ट' ||
          rawLabel.trim() === 'सोशल पोस्ट' ||
          rawLabel.includes('बड़नगर पोस्ट') ||
          rawLabel.includes('अलग सेक्शन'))
          ? 'बड़नगर उपयोगी'
          : rawLabel;
      return {
        id: lnk.id,
        label: normalizedLabel,
        isCustomHidden: Boolean(ov?.isHidden),
        isExtraOption: false,
      };
    }),
    ...extraNavLinks,
    ...customNavLinks.map((c) => ({ ...c, isExtraOption: false })),
  ].filter((lnk) => lnk.id !== 'rentals' || extraHeaderIds.includes('rentals'));

  const addableHeaderOptions = PORTAL_NAV_CATALOG.filter(
    (opt) =>
      opt.id !== 'barnagar' &&
      opt.id !== 'help' &&
      opt.id !== 'service' &&
      !baseNavLinks.some((b) => b.id === opt.id)
  );

  const publicAccessNavLinks = [
    { id: 'famous', label: 'बड़नगर प्रसिद्ध', isCustomHidden: false },
    { id: 'transport', label: 'वाहन समय सारणी', isCustomHidden: false },
    { id: 'hospitals', label: 'अस्पताल और क्लिनिक', isCustomHidden: false },
    { id: 'contacts', label: 'अस्पताल जरूरी संपर्क', isCustomHidden: false },
    { id: 'about-sanstha', label: 'संस्था के बारे में', isCustomHidden: false },
    { id: 'avashyakta', label: 'आवश्यकता है', isCustomHidden: false },
    { id: 'directory', label: 'स्थानीय बाजार', isCustomHidden: false },
    { id: 'sahyog', label: 'जनसहयोग (Donation)', isCustomHidden: false },
  ];

  const hiddenHeaderIds = sectionArchitecture?.hiddenHeaderNavIds || [];

  const orderedAllNavLinks =
    headerNavOrder && headerNavOrder.length > 0
      ? [...baseNavLinks].sort((a, b) => {
          const idxA = headerNavOrder.indexOf(a.id);
          const idxB = headerNavOrder.indexOf(b.id);
          return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
        })
      : baseNavLinks;

  const hiddenHeaderCount = orderedAllNavLinks.filter((l) =>
    hiddenHeaderIds.includes(l.id)
  ).length;

  let navLinks = isPublicViewMode
    ? publicAccessNavLinks.filter((link) => {
        const ov = sectionArchitecture?.sectionOverrides?.[link.id];
        return (
          !disabledSections.includes(link.id) &&
          !ov?.isHidden &&
          !hiddenHeaderIds.includes(link.id)
        );
      })
    : orderedAllNavLinks.filter(
        (link) =>
          !disabledSections.includes(link.id) &&
          !link.isCustomHidden &&
          !hiddenHeaderIds.includes(link.id)
      );

  if (
    currentUser &&
    !isPublicViewMode &&
    !hiddenHeaderIds.includes('profile') &&
    !navLinks.some((n) => n.id === 'profile')
  ) {
    navLinks.push({ id: 'profile', label: 'मेरी प्रोफाइल', isCustomHidden: false });
  }

  const scrollToHeaderTop = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.scrollTop = 0;
    } catch {
      window.scrollTo(0, 0);
    }
  };

  const handleNavClick = (linkId: string) => {
    scrollToHeaderTop();
    setIsAdminMode(false);
    if (
      onNavigateShortcut &&
      [
        'mandi',
        'dev-darshan',
        'jobs',
        'lost-found',
        'famous-temples',
        'famous-food',
        'famous-gaurav',
        'rentals',
        'messenger',
        'profile',
      ].includes(linkId)
    ) {
      onNavigateShortcut(linkId);
    } else if (linkId === 'lost-found' && onSelectPublicSection) {
      onSelectPublicSection('lost-found');
    } else if (isPublicViewMode && onSelectPublicSection) {
      onSelectPublicSection(linkId);
    } else {
      setCurrentTab(linkId);
    }
  };

  const isNavLinkActive = (linkId: string) => {
    if (isAdminMode) return false;
    if (linkId === 'lost-found') {
      return currentTab === 'more' && moreSection === 'lost-found';
    }
    if (linkId === 'jobs') {
      return currentTab === 'more' && moreSection === 'jobs';
    }
    if (linkId === 'mandi') {
      return currentTab === 'news' && activeNewsCategory === 'मंडी भाव';
    }
    if (linkId === 'dev-darshan') {
      return currentTab === 'news' && activeNewsCategory === 'देव दर्शन';
    }
    if (linkId === 'famous-temples') {
      return currentTab === 'famous' && famousSubTab === 'TEMPLES';
    }
    if (linkId === 'famous-food') {
      return currentTab === 'famous' && famousSubTab === 'FOOD';
    }
    if (linkId === 'famous-gaurav') {
      return currentTab === 'famous' && famousSubTab === 'GAURAV';
    }
    if (linkId === 'famous') {
      return currentTab === 'famous' || currentTab === 'temples' || currentTab === 'food';
    }
    return currentTab === linkId;
  };

  const isMobileView = viewMode === 'mobile';

  return (
    <header className="sticky top-0 z-40 bg-[#1e3a8a] text-white border-b border-blue-900 shadow-sm w-full overflow-x-clip">
      <div
        className={`w-full flex items-center justify-between ${
          isMobileView
            ? 'px-2.5 h-13 gap-1.5'
            : 'max-w-7xl mx-auto px-2.5 sm:px-6 h-13 sm:h-14 gap-1.5 sm:gap-4'
        }`}
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          onClick={() => {
            scrollToHeaderTop();
            setIsAdminMode(false);
            setCurrentTab('home');
          }}
          className={`${
            isMobileView ? 'text-sm' : 'text-sm sm:text-lg'
          } font-black tracking-tight text-white hover:text-orange-300 transition-colors flex items-center gap-2 min-w-0 shrink`}
        >
          <img
            src="/emblem-256.png"
            alt="Hum Barnagar Wale"
            decoding="async"
            className={`${
              isMobileView ? 'w-8 h-8' : 'w-8 h-8 sm:w-10 sm:h-10'
            } rounded-full object-cover shadow-sm border border-amber-300 shrink-0`}
          />
          <span
            className={`flex ${
              isMobileView ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:gap-1.5'
            } text-left truncate`}
          >
            <span className="truncate leading-tight">हम बड़नगर वाले</span>
            {!isMobileView && (
              <span className="text-[10px] sm:text-xs font-normal text-orange-200 hidden lg:inline">
                (Hum Barnagar Wale)
              </span>
            )}
          </span>
        </button>

        {/* Zone 2: Desktop Nav links (shown only in Desktop View) */}
        {!isMobileView && (
          <div className="hidden md:flex items-center gap-2 min-w-0 flex-1 max-w-full">
            <nav className="flex items-center gap-3.5 lg:gap-5 text-xs lg:text-sm font-medium text-blue-100 overflow-x-auto flex-1 min-w-0 py-1 no-scrollbar">
              {navLinks.map((link) => {
                const isActive = isNavLinkActive(link.id);
                return (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className={`transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                      isActive
                        ? 'text-white font-bold border-b-2 border-orange-400'
                        : 'hover:text-white'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
            </nav>
            {canOpenAdminConsole && !isPublicViewMode && (onToggleHeaderNavHidden || onMoveHeaderNavOrder) && (
              <button
                type="button"
                onClick={() => setShowHeaderNavManager(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/50 text-amber-200 text-[11px] font-black whitespace-nowrap shrink-0 transition cursor-pointer"
                title="बाहरी लेफ्ट-राइट लाइन के सेक्शन आगे-पीछे करें या हाइड / दिखाएं"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>आगे-पीछे / हाइड</span>
                {hiddenHeaderCount > 0 && (
                  <span className="tabular-nums">({hiddenHeaderCount})</span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Zone 3: Install, Notifications, Profile, 3-Line Menu, Emergency & Admin */}
        <div className={`flex items-center ${isMobileView ? 'gap-1' : 'gap-1 sm:gap-2'} shrink-0`}>
          <PWAInstallButton />

          {/* Notification Bell Button & Dropdown */}
          {!isPublicViewMode && (
          <div className="relative" ref={panelRef}>
            <button
              type="button"
              onClick={() => setShowNotifPanel((prev) => !prev)}
              className="relative p-1.5 sm:p-2 rounded-lg bg-blue-800/80 hover:bg-blue-700 text-white transition-colors min-h-[34px] min-w-[34px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center cursor-pointer"
              title="नोटिफिकेशन (Notifications)"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-orange-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs border border-[#1e3a8a]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifPanel && (
              <div
                className={`${
                  isMobileView
                    ? 'fixed left-0 right-0 mx-auto top-14 w-[calc(100%-16px)] max-w-[464px]'
                    : 'fixed sm:absolute right-2 sm:right-0 top-14 sm:top-11 w-[calc(100vw-16px)] sm:w-96'
                } max-h-[80vh] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 flex flex-col`}
              >
                {/* Notification Header */}
                <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-orange-400" />
                    <span className="text-xs font-black tracking-wide">नोटिफिकेशन केंद्र</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] bg-orange-500 text-white font-bold px-2 py-0.5 rounded-full">
                        {unreadCount} नए
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && onMarkNotificationRead && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead()}
                        className="text-[10px] font-bold text-emerald-300 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>सभी पढ़ें</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifPanel(false)}
                      className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="grid grid-cols-3 gap-1 p-2 bg-slate-100 border-b border-slate-200 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('ALL')}
                    className={`py-1.5 rounded-lg transition cursor-pointer ${
                      notifFilter === 'ALL'
                        ? 'bg-[#1e3a8a] text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    सभी ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('PERSONAL')}
                    className={`py-1.5 rounded-lg transition cursor-pointer ${
                      notifFilter === 'PERSONAL'
                        ? 'bg-[#1e3a8a] text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    फीडबैक व कमेंट
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('ADMIN')}
                    className={`py-1.5 rounded-lg transition cursor-pointer ${
                      notifFilter === 'ADMIN'
                        ? 'bg-[#1e3a8a] text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    सेक्शन व एडमिन
                  </button>
                </div>

                {/* Notification List */}
                <div className="overflow-y-auto max-h-96 divide-y divide-slate-100">
                  {filteredNotifications.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">कोई नोटिफिकेशन उपलब्ध नहीं है</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        जब किसी सेक्शन में नई प्रविष्टि होगी या प्रतिष्ठान पर स्टार फीडबैक मिलेगा, तो यहाँ सूचना दिखेगी।
                      </p>
                    </div>
                  ) : (
                    filteredNotifications.map((n) => {
                      const isUnread = !n.readBy?.includes(readerKey);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (onMarkNotificationRead) onMarkNotificationRead(n.id);
                            if (onSelectNotification) onSelectNotification(n);
                            setShowNotifPanel(false);
                          }}
                          className={`w-full text-left p-3.5 hover:bg-slate-50 transition flex items-start gap-3 cursor-pointer ${
                            isUnread ? 'bg-blue-50/60' : 'bg-white'
                          }`}
                        >
                          <div className="mt-0.5 p-2 rounded-xl bg-white border border-slate-200 shadow-2xs">
                            {getNotifIcon(n.type)}
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 leading-snug">
                                {n.title}
                              </span>
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                              {n.message}
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                              <span>
                                {n.type === 'BUSINESS_FEEDBACK'
                                  ? '⭐ प्रतिष्ठान फीडबैक (एडमिन व संचालक)'
                                  : n.sectionName
                                  ? `📌 ${n.sectionName}`
                                  : n.targetType === 'ADMIN'
                                  ? '🛡️ एडमिन सेक्शन अलर्ट'
                                  : n.targetType === 'ALL'
                                  ? '📢 सार्वजनिक प्रसारण'
                                  : '👤 व्यक्तिगत सूचना'}
                              </span>
                              <span>
                                {new Date(n.createdAt).toLocaleDateString('hi-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Footer Link to Full Notification Center Page */}
                <div className="p-2.5 bg-slate-50 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      scrollToHeaderTop();
                      setShowNotifPanel(false);
                      setIsAdminMode(false);
                      setCurrentTab('notifications');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-[#1e3a8a] hover:bg-blue-800 text-white text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Bell className="w-3.5 h-3.5 text-orange-300" />
                    <span>नोटिफिकेशन सेंटर (संपूर्ण इतिहास देखें) →</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          )}

          {/* User Sign In / Profile Button */}
          {currentUser && !isPublicViewMode ? (
            <button
              onClick={() => {
                scrollToHeaderTop();
                setIsAdminMode(false);
                setCurrentTab('profile');
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[36px] ${
                currentTab === 'profile'
                  ? 'bg-white text-[#1e3a8a] shadow-xs'
                  : 'bg-blue-800 hover:bg-blue-700 text-white'
              }`}
              title="मेरी प्रोफाइल देखें"
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="w-5 h-5 rounded-full object-cover border border-white/60 shrink-0"
                />
              ) : (
                <UserIcon className="w-3.5 h-3.5 shrink-0" />
              )}
              <div className="flex flex-col text-left leading-tight">
                <span className="truncate max-w-[68px] sm:max-w-[100px]">
                  {currentUser.fullName.split(' ')[0]}
                </span>
                <span className="hidden sm:inline text-[9px] font-mono font-normal opacity-85">
                  @{currentUser.username || currentUser.id}
                </span>
              </div>
            </button>
          ) : (
            <button
              onClick={() => {
                scrollToHeaderTop();
                if (isPublicViewMode) {
                  setIsAdminMode(false);
                  setCurrentTab('home');
                } else {
                  onOpenAuthModal();
                }
              }}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-black shadow-xs transition-colors whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[36px]"
              title="साइन अप / साइन इन करें"
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span>साइन अप करें</span>
            </button>
          )}

          {canOpenAdminConsole && !isPublicViewMode && (
            <button
              onClick={() => {
                scrollToHeaderTop();
                setIsAdminMode(!isAdminMode);
              }}
              className={`p-1.5 sm:p-2 rounded-lg transition-colors min-h-[34px] min-w-[34px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center shrink-0 ${
                isAdminMode
                  ? 'bg-orange-500 text-white font-bold'
                  : 'text-blue-200 hover:text-white hover:bg-blue-800'
              }`}
              title={isAdminMode ? 'नागरिक पोर्टल पर जाएं' : 'प्रशासनिक नियंत्रण कक्ष'}
            >
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          <button
            onClick={() => {
              scrollToHeaderTop();
              setIsAdminMode(false);
              setCurrentTab('contacts');
            }}
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[36px]"
            title="अस्पताल व आपातकालीन संपर्क निर्देशिका"
          >
            <PhoneCall className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">आपातकालीन</span>
          </button>

          {/* 3-Line Right Drawer Menu Button (Extreme Top-Right Corner after Emergency Contacts) */}
          {showRightMenuButton && onOpenRightMenu && (
            <button
              type="button"
              onClick={onOpenRightMenu}
              className="relative p-1.5 sm:p-2 rounded-lg bg-blue-800/90 hover:bg-blue-700 text-white border border-blue-600/70 transition-colors min-h-[34px] min-w-[34px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center shrink-0 cursor-pointer"
              title="मेनू, सर्च, मैसेंजर व फेवरेट"
              aria-label="मेनू खोलें"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
              {messengerUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow-xs border border-[#1e3a8a]">
                  {messengerUnreadCount > 9 ? '9+' : messengerUnreadCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Touch-Scrollable Section Strip (always shown in Mobile View; shown on narrow screens in Desktop View) */}
      <div
        className={`${
          isMobileView ? 'flex' : 'md:hidden flex'
        } items-center gap-1.5 px-2.5 py-1.5 bg-[#172e6e] border-t border-blue-800/80 w-full`}
      >
        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0">
          {navLinks.map((link) => {
            const isActive = isNavLinkActive(link.id);
            return (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 shadow-2xs'
                    : 'text-blue-100 hover:bg-blue-800/60'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>
        {canOpenAdminConsole && !isPublicViewMode && (onToggleHeaderNavHidden || onMoveHeaderNavOrder) && (
          <button
            type="button"
            onClick={() => setShowHeaderNavManager(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 border border-amber-300/60 text-amber-200 text-[11px] font-black whitespace-nowrap shrink-0 transition cursor-pointer shadow-2xs"
            title="बाहरी लेफ्ट-राइट लाइन के सेक्शन आगे-पीछे करें या हाइड / दिखाएं"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>आगे-पीछे / हाइड</span>
            {hiddenHeaderCount > 0 && (
              <span className="tabular-nums">({hiddenHeaderCount})</span>
            )}
          </button>
        )}
      </div>

      {/* Admin Modal: Reorder (Left/Right) + Hide/Show Section Names in the Outer Horizontal Navigation Bar */}
      {showHeaderNavManager &&
        canOpenAdminConsole &&
        (onToggleHeaderNavHidden || onMoveHeaderNavOrder) &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            onClick={() => setShowHeaderNavManager(false)}
          >
          <div
            className="bg-white text-slate-900 rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-black truncate">
                  ऊपर की आड़ी पट्टी — एडजस्ट करें व अन्य ऑप्शन लगाएं (Admin)
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  किसी भी ऑप्शन को आगे-पीछे करें, हाइड/दिखाएं या नीचे से पोर्टल के अन्य ऑप्शन भी यहाँ लगाएं।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHeaderNavManager(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 overflow-y-auto space-y-4">
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/30 px-3">
                {orderedAllNavLinks.map((lnk, idx) => {
                  const isHiddenInBar = hiddenHeaderIds.includes(lnk.id);
                  const isDisabledWhole = disabledSections.includes(lnk.id) || lnk.isCustomHidden;
                  return (
                    <div
                      key={lnk.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="text-[11px] font-black text-slate-400 tabular-nums w-6 shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className={`text-xs sm:text-sm font-bold truncate ${isHiddenInBar ? 'line-through text-rose-700' : 'text-slate-900'}`}>
                            {lnk.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {isDisabledWhole
                              ? 'पूरा सेक्शन निष्क्रिय है'
                              : isHiddenInBar
                                ? 'ऊपर की पट्टी से हाइड है'
                                : lnk.isExtraOption
                                  ? 'अतिरिक्त जोड़ा गया ऑप्शन'
                                  : 'ऊपर की पट्टी में दिख रहा है'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onMoveHeaderNavOrder && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveHeaderNavOrder(lnk.id, 'LEFT')}
                              className="min-h-[34px] min-w-[32px] inline-flex items-center justify-center rounded-xl bg-white hover:bg-amber-100 text-slate-800 border border-slate-200 disabled:opacity-35 cursor-pointer transition"
                              title="आगे (बाएं) करें"
                              aria-label="आगे करें"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedAllNavLinks.length - 1}
                              onClick={() => onMoveHeaderNavOrder(lnk.id, 'RIGHT')}
                              className="min-h-[34px] min-w-[32px] inline-flex items-center justify-center rounded-xl bg-white hover:bg-amber-100 text-slate-800 border border-slate-200 disabled:opacity-35 cursor-pointer transition"
                              title="पीछे (दाएं) करें"
                              aria-label="पीछे करें"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {lnk.isExtraOption && onUpdateExtraHeaderNavIds && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateExtraHeaderNavIds(
                                extraHeaderIds.filter((x) => x !== lnk.id)
                              )
                            }
                            className="min-h-[34px] px-2 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                            title="ऊपर की पट्टी से हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onToggleHeaderNavHidden && (
                          <button
                            type="button"
                            disabled={isDisabledWhole}
                            onClick={() => onToggleHeaderNavHidden(lnk.id)}
                            className={`min-h-[34px] px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 shrink-0 transition cursor-pointer disabled:opacity-45 ${
                              isHiddenInBar
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-rose-600 hover:bg-rose-700 text-white'
                            }`}
                          >
                            {isHiddenInBar ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>दिखाएं</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>हाइड</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {onUpdateExtraHeaderNavIds && addableHeaderOptions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="text-xs font-black text-slate-900">
                    ➕ अन्य ऑप्शन ऊपर की आड़ी पट्टी में लगाएं
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {addableHeaderOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateExtraHeaderNavIds(
                            Array.from(new Set([...extraHeaderIds, opt.id]))
                          )
                        }
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition cursor-pointer"
                      >
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {opt.label}
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black shrink-0">
                          <Plus className="w-3 h-3" />
                          <span>लगाएं</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                कुल छुपे हुए सेक्शन: {hiddenHeaderCount}
              </span>
              <button
                type="button"
                onClick={() => setShowHeaderNavManager(false)}
                className="px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
              >
                ठीक है
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
