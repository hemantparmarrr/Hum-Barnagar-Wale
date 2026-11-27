import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  User as UserIcon,
  Monitor,
  Smartphone,
  MessageCircle,
  Star,
  Plus,
  Check,
  RotateCcw,
  ChevronRight,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
  Bot,
  Mic,
  Globe,
  MapPin,
} from 'lucide-react';
import type { AIAssistantTab } from './BarnagarAIAssistantHub';
import {
  User,
  HomeSearchBarConfig,
  RightMenuDrawerConfig,
  SectionArchitectureConfig,
} from '../types';
import {
  HomeGlobalSearchBar,
  GlobalSearchDataset,
  GlobalSearchResultItem,
  DEFAULT_HOME_SEARCH_BAR_CONFIG,
} from './HomeGlobalSearchBar';
import {
  ALL_FAVORITABLE_SECTIONS,
  DEFAULT_RIGHT_MENU_CONFIG,
  FavoritableSectionItem,
  loadUserCustomFavorites,
  saveUserCustomFavorites,
} from '../utils/rightMenuConfig';

interface RightMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: RightMenuDrawerConfig;
  currentUser: User | null;
  isAdmin: boolean;
  isPublicViewMode?: boolean;
  viewMode: 'mobile' | 'desktop';
  onToggleViewMode: () => void;
  onOpenProfile: () => void;
  onOpenAuthModal: () => void;
  onOpenMessenger: () => void;
  onOpenAIHub?: (tab: AIAssistantTab) => void;
  messengerUnreadCount: number;
  searchBarConfig: HomeSearchBarConfig;
  onUpdateSearchBarConfig?: (next: HomeSearchBarConfig) => Promise<void> | void;
  globalSearchDataset: GlobalSearchDataset;
  onSelectGlobalSearchResult: (result: GlobalSearchResultItem) => void;
  onNavigateFavorite: (section: FavoritableSectionItem) => void;
  disabledSections?: string[];
  sectionArchitecture?: SectionArchitectureConfig;
  onOpenAdminRightMenuSettings?: () => void;
}

export const RightMenuDrawer: React.FC<RightMenuDrawerProps> = ({
  isOpen,
  onClose,
  config,
  currentUser,
  isAdmin,
  isPublicViewMode = false,
  viewMode,
  onToggleViewMode,
  onOpenProfile,
  onOpenAuthModal,
  onOpenMessenger,
  onOpenAIHub,
  messengerUnreadCount,
  searchBarConfig,
  onUpdateSearchBarConfig,
  globalSearchDataset,
  onSelectGlobalSearchResult,
  onNavigateFavorite,
  disabledSections = [],
  sectionArchitecture,
  onOpenAdminRightMenuSettings,
}) => {
  const safeConfig = config || DEFAULT_RIGHT_MENU_CONFIG;
  const [customFavoriteIds, setCustomFavoriteIds] = useState<string[] | null>(() =>
    loadUserCustomFavorites(currentUser?.id)
  );
  const [isEditingFavorites, setIsEditingFavorites] = useState(false);

  useEffect(() => {
    setCustomFavoriteIds(loadUserCustomFavorites(currentUser?.id));
  }, [currentUser?.id]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditingFavorites(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Build full catalog including any Admin custom main sections
  const availableSections = useMemo<FavoritableSectionItem[]>(() => {
    const customOnes: FavoritableSectionItem[] = (sectionArchitecture?.customMainSections || [])
      .filter((c) => !c.isHidden)
      .map((c) => ({
        id: c.id,
        label: c.navLabel || c.title,
        subtitle: c.subtitle || 'कस्टम सेक्शन',
        emoji: '📌',
        targetTab: c.id,
      }));

    const merged = [...ALL_FAVORITABLE_SECTIONS, ...customOnes].map((sec) => {
      const ov = sectionArchitecture?.sectionOverrides?.[sec.id];
      return {
        ...sec,
        label: ov?.navLabel?.trim() || ov?.title?.trim() || sec.label,
        isHiddenOverride: Boolean(ov?.isHidden),
      };
    });

    return merged
      .filter((sec) => {
        if (isAdmin) return true;
        return !disabledSections.includes(sec.id) && !sec.isHiddenOverride;
      })
      .map(({ isHiddenOverride: _unused, ...rest }) => rest);
  }, [sectionArchitecture, disabledSections, isAdmin]);

  const activeFavoriteIds = useMemo(() => {
    const baseIds =
      safeConfig.allowUserCustomFavorites && customFavoriteIds !== null
        ? customFavoriteIds
        : safeConfig.defaultFavoriteSections;
    return baseIds.slice(0, safeConfig.maxFavorites || 8);
  }, [
    safeConfig.allowUserCustomFavorites,
    safeConfig.defaultFavoriteSections,
    safeConfig.maxFavorites,
    customFavoriteIds,
  ]);

  const activeFavoriteItems = useMemo(() => {
    const map = new Map(availableSections.map((s) => [s.id, s]));
    return activeFavoriteIds
      .map((id) => map.get(id))
      .filter((item): item is FavoritableSectionItem => Boolean(item));
  }, [activeFavoriteIds, availableSections]);

  const handleToggleUserFavorite = (secId: string) => {
    if (!safeConfig.allowUserCustomFavorites) return;
    const currentList =
      customFavoriteIds !== null ? [...customFavoriteIds] : [...safeConfig.defaultFavoriteSections];
    const exists = currentList.includes(secId);
    let nextList: string[];
    if (exists) {
      nextList = currentList.filter((id) => id !== secId);
    } else {
      if (currentList.length >= (safeConfig.maxFavorites || 8)) {
        return;
      }
      nextList = [...currentList, secId];
    }
    setCustomFavoriteIds(nextList);
    saveUserCustomFavorites(currentUser?.id, nextList);
  };

  const handleResetUserFavorites = () => {
    setCustomFavoriteIds(null);
    saveUserCustomFavorites(currentUser?.id, null);
  };

  if (!isOpen) return null;

  const isMobileView = viewMode === 'mobile';

  const renderBlock = (blockId: RightMenuDrawerConfig['itemOrder'][number]) => {
    if (blockId === 'search') {
      if (!safeConfig.showSearch) return null;
      return (
        <div
          key="search"
          className="rounded-2xl bg-slate-50 border border-slate-200/90 p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
              <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{safeConfig.searchTitle || 'पूरी ऐप में खोजें'}</span>
            </div>
            <span className="text-[10px] font-bold text-slate-400">संपूर्ण ऐप सर्च</span>
          </div>
          <HomeGlobalSearchBar
            config={{
              ...(searchBarConfig || DEFAULT_HOME_SEARCH_BAR_CONFIG),
              enabled: true,
              width: 'FULL',
              size: 'COMPACT',
            }}
            isAdmin={isAdmin}
            onUpdateConfig={onUpdateSearchBarConfig}
            dataset={globalSearchDataset}
            onSelectResult={(result) => {
              onSelectGlobalSearchResult(result);
              onClose();
            }}
          />
        </div>
      );
    }

    if (blockId === 'profile') {
      if (!safeConfig.showProfile) return null;
      return (
        <div key="profile">
          {currentUser && !isPublicViewMode ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile();
              }}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-blue-700 hover:from-blue-900 hover:to-blue-800 text-white shadow-sm transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-11 h-11 rounded-2xl object-cover border-2 border-amber-300 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center font-black text-lg shrink-0">
                    {currentUser.fullName.charAt(0) || 'न'}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wide">
                    {safeConfig.profileTitle || 'मेरी प्रोफाइल'}
                  </div>
                  <div className="text-sm font-black truncate">{currentUser.fullName}</div>
                  <div className="text-[11px] text-blue-100 truncate font-mono">
                    @{currentUser.username || currentUser.id}
                    {currentUser.wardLocality ? ` · ${currentUser.wardLocality.split('(')[0]}` : ''}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-blue-200 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuthModal();
              }}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-slate-900 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900">
                    {safeConfig.profileTitle || 'मेरी प्रोफाइल'} / लॉगिन
                  </div>
                  <div className="text-[11px] text-slate-600">
                    साइन अप या साइन इन कर सभी सुविधाएँ खोलें
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-700 shrink-0" />
            </button>
          )}
        </div>
      );
    }

    if (blockId === 'view_mode') {
      if (!safeConfig.showViewMode) return null;
      return (
        <div
          key="view_mode"
          className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-2xs space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                {isMobileView ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">
                  {safeConfig.viewModeTitle || 'मोबाइल / डेस्कटॉप वर्जन'}
                </div>
                <div className="text-[10px] text-slate-500">
                  वर्तमान: {isMobileView ? 'मोबाइल व्यू सक्रिय' : 'डेस्कटॉप व्यू सक्रिय'}
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                if (!isMobileView) onToggleViewMode();
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                isMobileView
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>मोबाइल व्यू</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isMobileView) onToggleViewMode();
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                !isMobileView
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>डेस्कटॉप व्यू</span>
            </button>
          </div>
        </div>
      );
    }

    if (blockId === 'messenger') {
      if (!safeConfig.showMessenger) return null;
      return (
        <button
          key="messenger"
          type="button"
          onClick={() => {
            onClose();
            onOpenMessenger();
          }}
          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 border border-emerald-200/90 text-left transition cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <MessageCircle className="w-5 h-5" />
              {messengerUnreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center border-2 border-white">
                  {messengerUnreadCount > 99 ? '99+' : messengerUnreadCount}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-emerald-950 truncate">
                  {safeConfig.messengerTitle || 'मैसेंजर'}
                </span>
                {messengerUnreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black">
                    {messengerUnreadCount} नए
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-800/80 truncate">
                किसी भी नागरिक प्रोफाइल से लाइव चैट करें
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-emerald-700 group-hover:translate-x-0.5 transition shrink-0" />
        </button>
      );
    }

    if (blockId === 'ai_hub') {
      if (!safeConfig.showAiHub || !onOpenAIHub) return null;
      const launchAiTab = (tab: AIAssistantTab) => {
        onClose();
        onOpenAIHub(tab);
      };
      return (
        <div
          key="ai_hub"
          className="rounded-2xl bg-gradient-to-br from-[#1e3a8a] via-indigo-900 to-slate-900 text-white p-3.5 shadow-sm border border-indigo-700/80 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-2xs">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate flex items-center gap-1">
                  <span>✨ {safeConfig.aiHubTitle || 'बड़नगर AI हब'}</span>
                </div>
                <div className="text-[10px] text-blue-200 truncate">
                  चैटबॉट, लाइव वॉइस, Google Search व Maps
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => launchAiTab('CHAT')}
              className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black transition cursor-pointer shrink-0"
            >
              खोलें
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => launchAiTab('CHAT')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/15 hover:bg-amber-400 hover:text-slate-950 text-white text-[11px] font-bold border border-white/15 transition cursor-pointer text-left"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Gemini चैटबॉट</span>
            </button>
            <button
              type="button"
              onClick={() => launchAiTab('LIVE_VOICE')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-500/85 hover:bg-rose-400 text-white text-[11px] font-bold border border-rose-300/35 transition cursor-pointer text-left"
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">लाइव वॉइस</span>
            </button>
            <button
              type="button"
              onClick={() => launchAiTab('SEARCH')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-blue-500/75 hover:bg-blue-400 text-white text-[11px] font-bold border border-blue-300/35 transition cursor-pointer text-left"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Google Search</span>
            </button>
            <button
              type="button"
              onClick={() => launchAiTab('MAPS')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-600/85 hover:bg-emerald-500 text-white text-[11px] font-bold border border-emerald-300/35 transition cursor-pointer text-left"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Google Maps</span>
            </button>
          </div>
        </div>
      );
    }

    if (blockId === 'favorites') {
      if (!safeConfig.showFavorites) return null;
      return (
        <div
          key="favorites"
          className="rounded-2xl bg-white border border-amber-200/90 p-3.5 shadow-2xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-900 truncate">
                  {safeConfig.favoritesTitle || 'फेवरेट सेक्शन'}
                </div>
                <div className="text-[10px] text-slate-500">
                  ज्यादा उपयोग होने वाले सेक्शन तुरंत खोलें
                </div>
              </div>
            </div>
            {safeConfig.allowUserCustomFavorites && (
              <button
                type="button"
                onClick={() => setIsEditingFavorites((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer shrink-0 flex items-center gap-1 ${
                  isEditingFavorites
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                }`}
              >
                {isEditingFavorites ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>पूर्ण</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3" />
                    <span>जोड़ें / बदलें</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Active Favorite Tiles */}
          {!isEditingFavorites ? (
            activeFavoriteItems.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {activeFavoriteItems.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      onNavigateFavorite(sec);
                      onClose();
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200/90 hover:border-amber-300 text-left transition cursor-pointer group"
                  >
                    <span className="text-base leading-none shrink-0">{sec.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-slate-900 truncate group-hover:text-blue-800">
                        {sec.label}
                      </div>
                      <div className="text-[9px] text-slate-500 truncate">{sec.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-[11px] text-slate-500">
                अभी कोई फेवरेट सेक्शन नहीं चुना गया है।
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[10px] text-slate-600 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                <span>
                  चुने गए: <strong>{activeFavoriteIds.length}</strong> / {safeConfig.maxFavorites || 8}
                </span>
                {customFavoriteIds !== null && (
                  <button
                    type="button"
                    onClick={handleResetUserFavorites}
                    className="text-amber-800 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>डिफ़ॉल्ट करें</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                {availableSections.map((sec) => {
                  const isPicked = activeFavoriteIds.includes(sec.id);
                  const limitReached =
                    !isPicked && activeFavoriteIds.length >= (safeConfig.maxFavorites || 8);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      disabled={limitReached}
                      onClick={() => handleToggleUserFavorite(sec.id)}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition cursor-pointer ${
                        isPicked
                          ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                          : limitReached
                          ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-50 cursor-not-allowed'
                          : 'bg-white hover:bg-amber-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <span>{sec.emoji}</span>
                        <span className="truncate">{sec.label}</span>
                      </span>
                      {isPicked ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={safeConfig.menuTitle || 'मेनू'}
    >
      <div
        className="w-full max-w-[360px] sm:max-w-[390px] h-full bg-slate-100 shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-4 py-3.5 bg-[#1e3a8a] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <h2 className="text-sm font-black truncate">
              {safeConfig.menuTitle || 'मेनू एवं त्वरित विकल्प'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-blue-800/90 hover:bg-blue-700 text-white flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="मेनू बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Ordered Blocks */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {safeConfig.itemOrder.map((blockId) => renderBlock(blockId))}
        </div>

        {/* Admin Quick Adjust Footer */}
        {isAdmin && onOpenAdminRightMenuSettings && (
          <div className="p-3 bg-white border-t border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdminRightMenuSettings();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>एडमिन: इस मेनू, सर्च व फेवरेट को एडजस्ट करें</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
