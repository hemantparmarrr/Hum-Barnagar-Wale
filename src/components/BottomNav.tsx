import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Home,
  Store,
  Newspaper,
  Wheat,
  Grid,
  LifeBuoy,
  Hospital,
  Droplet,
  AlertTriangle,
  Bus,
  Sparkles,
  Wrench,
  Building2,
  Briefcase,
  HeartHandshake,
  Users,
  BookOpen,
  Vote,
  Bell,
  MessageCircle,
  User as UserIcon,
  Flame,
  Search,
  Utensils,
  Award,
  Compass,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  RotateCcw,
  X,
  type LucideIcon,
} from 'lucide-react';
import { User as UserType, SectionArchitectureConfig } from '../types';
import { triggerHaptic } from '../utils/haptics';
import {
  DEFAULT_BOTTOM_NAV_IDS,
  PORTAL_NAV_CATALOG,
  PORTAL_NAV_BY_ID,
  NavAccentTone,
  PortalNavOption,
} from '../data/navBarCatalog';

interface BottomNavProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isAdminMode: boolean;
  setIsAdminMode: (admin: boolean) => void;
  onOpenMoreServices: () => void;
  onOpenBarnagarUpdates?: () => void;
  onOpenMandiUpdates?: () => void;
  activeNewsCategory?: string;
  moreSection?: string;
  famousSubTab?: string;
  currentUser: UserType | null;
  onOpenAuthModal: () => void;
  isPublicViewMode?: boolean;
  viewMode?: 'mobile' | 'desktop';
  isAdmin?: boolean;
  sectionArchitecture?: SectionArchitectureConfig;
  onUpdateBottomNavItems?: (items: string[]) => Promise<void> | void;
  onNavigateShortcut?: (optionId: string) => void;
}

const ICON_MAP: Record<PortalNavOption['iconKey'], LucideIcon> = {
  home: Home,
  store: Store,
  newspaper: Newspaper,
  wheat: Wheat,
  grid: Grid,
  lifebuoy: LifeBuoy,
  hospital: Hospital,
  droplet: Droplet,
  alert: AlertTriangle,
  bus: Bus,
  sparkles: Sparkles,
  wrench: Wrench,
  building: Building2,
  briefcase: Briefcase,
  heart: HeartHandshake,
  users: Users,
  book: BookOpen,
  vote: Vote,
  bell: Bell,
  message: MessageCircle,
  user: UserIcon,
  flame: Flame,
  search: Search,
  utensils: Utensils,
  award: Award,
  compass: Compass,
};

const TONE_STYLES: Record<
  NavAccentTone,
  {
    indicator: string;
    halo: string;
    iconActive: string;
    labelActive: string;
  }
> = {
  orange: {
    indicator: 'bg-orange-600',
    halo: 'bg-orange-500/12',
    iconActive: 'text-orange-600 stroke-[2.35]',
    labelActive: 'text-[#1e3a8a] font-bold',
  },
  emerald: {
    indicator: 'bg-emerald-700',
    halo: 'bg-emerald-600/12',
    iconActive: 'text-emerald-700 stroke-[2.35]',
    labelActive: 'text-emerald-800 font-bold',
  },
  red: {
    indicator: 'bg-red-600',
    halo: 'bg-red-500/12',
    iconActive: 'text-red-600 stroke-[2.35]',
    labelActive: 'text-red-700 font-bold',
  },
  amber: {
    indicator: 'bg-amber-600',
    halo: 'bg-amber-500/15',
    iconActive: 'text-amber-700 stroke-[2.35]',
    labelActive: 'text-amber-800 font-bold',
  },
  navy: {
    indicator: 'bg-[#1e3a8a]',
    halo: 'bg-[#1e3a8a]/10',
    iconActive: 'text-[#1e3a8a] stroke-[2.35]',
    labelActive: 'text-[#1e3a8a] font-bold',
  },
};

interface NavTabButtonProps {
  id: string;
  label: string;
  Icon: LucideIcon;
  isActive: boolean;
  tone: NavAccentTone;
  tapCount: number;
  scrollable?: boolean;
  onSelect: () => void;
}

const NavTabButton: React.FC<NavTabButtonProps> = ({
  id,
  label,
  Icon,
  isActive,
  tone,
  tapCount,
  scrollable = false,
  onSelect,
}) => {
  const styles = TONE_STYLES[tone];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isActive ? 'page' : undefined}
      aria-label={label}
      className={`group relative flex flex-col items-center justify-center h-full min-h-[48px] ${
        scrollable ? 'min-w-[66px] px-2 shrink-0' : 'min-w-[44px] px-0.5 flex-1'
      } select-none transition-transform duration-150 ease-out active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a]/35 focus-visible:ring-inset cursor-pointer ${
        isActive ? styles.labelActive : 'text-slate-500 hover:text-slate-900 font-medium'
      }`}
    >
      {/* Top active accent bar */}
      {isActive && (
        <span
          key={`bar-${id}-${tapCount}`}
          aria-hidden="true"
          className={`animate-nav-indicator absolute top-0 h-[2.5px] w-7 rounded-b-full ${styles.indicator}`}
        />
      )}

      {/* Icon container with tinted active halo */}
      <span className="relative flex items-center justify-center w-10 h-7 mb-0.5">
        {isActive && (
          <span
            key={`halo-${id}-${tapCount}`}
            aria-hidden="true"
            className={`animate-nav-halo absolute inset-0 rounded-xl ${styles.halo}`}
          />
        )}
        <span
          key={isActive ? `icon-${id}-${tapCount}` : `idle-${id}`}
          className={`relative z-10 flex items-center justify-center transition-transform duration-200 ease-out ${
            isActive ? 'animate-nav-icon-pop' : 'group-hover:scale-105'
          }`}
        >
          <Icon
            className={`w-[20px] h-[20px] transition-colors duration-150 ${
              isActive ? styles.iconActive : 'stroke-[1.75]'
            }`}
          />
        </span>
      </span>

      {/* Crisp single-line Hindi label */}
      <span
        className={`text-[10px] leading-none whitespace-nowrap tracking-tight transition-transform duration-150 ${
          isActive ? 'translate-y-[0.5px]' : ''
        }`}
      >
        {label}
      </span>
    </button>
  );
};

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  setCurrentTab,
  isAdminMode,
  setIsAdminMode,
  onOpenMoreServices,
  onOpenBarnagarUpdates,
  onOpenMandiUpdates,
  activeNewsCategory = 'ALL',
  moreSection = '',
  famousSubTab = '',
  currentUser,
  onOpenAuthModal,
  isPublicViewMode = false,
  viewMode = 'mobile',
  isAdmin = false,
  sectionArchitecture,
  onUpdateBottomNavItems,
  onNavigateShortcut,
}) => {
  const [tapCounters, setTapCounters] = useState<Record<string, number>>({});
  const [showBottomManager, setShowBottomManager] = useState(false);

  const isMobileView = viewMode === 'mobile';
  const navPositionClasses = isMobileView
    ? 'fixed bottom-0 left-0 right-0 max-w-[480px] mx-auto z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]'
    : 'fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 md:hidden shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]';

  const customMainSections = sectionArchitecture?.customMainSections || [];

  const configuredIds =
    Array.isArray(sectionArchitecture?.bottomNavItems) && sectionArchitecture!.bottomNavItems!.length > 0
      ? sectionArchitecture!.bottomNavItems!
      : DEFAULT_BOTTOM_NAV_IDS;

  const resolveOption = (id: string): { id: string; label: string; shortLabel: string; Icon: LucideIcon; tone: NavAccentTone } | null => {
    const builtIn = PORTAL_NAV_BY_ID[id];
    if (builtIn) {
      const ov = sectionArchitecture?.sectionOverrides?.[id];
      const overrideLabel = ov?.navLabel?.trim();
      return {
        id: builtIn.id,
        label: overrideLabel || builtIn.label,
        shortLabel: builtIn.shortLabel,
        Icon: ICON_MAP[builtIn.iconKey] || Grid,
        tone: builtIn.tone,
      };
    }
    const cms = customMainSections.find((c) => c.id === id && !c.isHidden);
    if (cms) {
      const shortLbl = (cms.navLabel || cms.title || 'सेक्शन').trim().slice(0, 10);
      return {
        id: cms.id,
        label: cms.navLabel || cms.title,
        shortLabel: shortLbl,
        Icon: Sparkles,
        tone: 'navy',
      };
    }
    return null;
  };

  const activeItems = configuredIds
    .map(resolveOption)
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const effectiveItems =
    activeItems.length > 0
      ? activeItems
      : DEFAULT_BOTTOM_NAV_IDS.map(resolveOption).filter(
          (item): item is NonNullable<typeof item> => Boolean(item)
        );

  const handleTabPress = (tabKey: string, isCurrentlyActive: boolean, action: () => void) => {
    triggerHaptic(isCurrentlyActive ? 'soft' : 'selection');
    setTapCounters((prev) => ({
      ...prev,
      [tabKey]: (prev[tabKey] || 0) + 1,
    }));
    action();
  };

  const isOptionActive = (id: string): boolean => {
    if (isAdminMode) return false;
    switch (id) {
      case 'home':
        return currentTab === 'home';
      case 'directory':
        return currentTab === 'directory';
      case 'barnagar':
        return currentTab === 'news' && activeNewsCategory !== 'मंडी भाव' && activeNewsCategory !== 'देव दर्शन';
      case 'news':
        return currentTab === 'news' && activeNewsCategory !== 'मंडी भाव' && activeNewsCategory !== 'देव दर्शन';
      case 'mandi':
        return currentTab === 'news' && activeNewsCategory === 'मंडी भाव';
      case 'dev-darshan':
        return currentTab === 'news' && activeNewsCategory === 'देव दर्शन';
      case 'help':
        return currentTab === 'contacts';
      case 'service':
        return currentTab === 'more' && !['jobs', 'lost-found'].includes(moreSection);
      case 'jobs':
        return currentTab === 'more' && moreSection === 'jobs';
      case 'lost-found':
        return currentTab === 'more' && moreSection === 'lost-found';
      case 'famous-temples':
        return currentTab === 'famous' && famousSubTab === 'TEMPLES';
      case 'famous-food':
        return currentTab === 'famous' && famousSubTab === 'FOOD';
      case 'famous-gaurav':
        return currentTab === 'famous' && famousSubTab === 'GAURAV';
      default:
        return currentTab === id;
    }
  };

  const triggerOptionNavigation = (id: string) => {
    if (id === 'service') {
      onOpenMoreServices();
      return;
    }
    if (id === 'barnagar') {
      setIsAdminMode(false);
      if (onOpenBarnagarUpdates) onOpenBarnagarUpdates();
      else setCurrentTab('news');
      return;
    }
    if (id === 'mandi') {
      setIsAdminMode(false);
      if (onOpenMandiUpdates) onOpenMandiUpdates();
      else if (onNavigateShortcut) onNavigateShortcut('mandi');
      else setCurrentTab('news');
      return;
    }
    if (id === 'help') {
      setIsAdminMode(false);
      setCurrentTab('contacts');
      return;
    }
    if (id === 'profile' && !currentUser) {
      onOpenAuthModal();
      return;
    }
    if (onNavigateShortcut) {
      onNavigateShortcut(id);
      return;
    }
    setIsAdminMode(false);
    setCurrentTab(id);
  };

  const canAdminAdjust = Boolean(isAdmin && !isPublicViewMode && onUpdateBottomNavItems);

  const moveBottomItem = (idx: number, delta: -1 | 1) => {
    if (!onUpdateBottomNavItems) return;
    const ids = effectiveItems.map((it) => it.id);
    const target = idx + delta;
    if (target < 0 || target >= ids.length) return;
    const next = [...ids];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateBottomNavItems(next);
  };

  const removeBottomItem = (id: string) => {
    if (!onUpdateBottomNavItems) return;
    const ids = effectiveItems.map((it) => it.id);
    if (ids.length <= 2) return;
    onUpdateBottomNavItems(ids.filter((x) => x !== id));
  };

  const addBottomItem = (id: string) => {
    if (!onUpdateBottomNavItems) return;
    const ids = effectiveItems.map((it) => it.id);
    if (ids.includes(id)) return;
    onUpdateBottomNavItems([...ids, id]);
  };

  const resetBottomDefaults = () => {
    if (!onUpdateBottomNavItems) return;
    onUpdateBottomNavItems([...DEFAULT_BOTTOM_NAV_IDS]);
  };

  const availableToAdd = [
    ...PORTAL_NAV_CATALOG.filter((opt) => !effectiveItems.some((it) => it.id === opt.id)),
    ...customMainSections
      .filter((cms) => !cms.isHidden && !effectiveItems.some((it) => it.id === cms.id))
      .map((cms) => ({
        id: cms.id,
        label: cms.navLabel || cms.title,
        shortLabel: (cms.navLabel || cms.title).slice(0, 10),
        iconKey: 'sparkles' as const,
        tone: 'navy' as const,
      })),
  ];

  const useScrollStrip = effectiveItems.length > 6;

  return (
    <>
      <nav aria-label="प्रमुख मोबाइल बॉटम नेविगेशन" className={navPositionClasses}>
        <div className="flex items-center h-16 max-w-lg mx-auto">
          <div
            className={
              useScrollStrip
                ? 'flex items-center h-full overflow-x-auto no-scrollbar flex-1 min-w-0'
                : 'flex items-center h-full flex-1 min-w-0'
            }
          >
            {effectiveItems.map((item) => {
              const active = isOptionActive(item.id);
              return (
                <NavTabButton
                  key={item.id}
                  id={item.id}
                  label={item.shortLabel}
                  Icon={item.Icon}
                  isActive={active}
                  tone={item.tone}
                  tapCount={tapCounters[item.id] || 0}
                  scrollable={useScrollStrip}
                  onSelect={() =>
                    handleTabPress(item.id, active, () => triggerOptionNavigation(item.id))
                  }
                />
              );
            })}
          </div>

          {canAdminAdjust && (
            <button
              type="button"
              onClick={() => setShowBottomManager(true)}
              className="flex flex-col items-center justify-center h-full px-2 shrink-0 border-l border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer transition"
              title="नीचे की आड़ी पट्टी के ऑप्शन एडजस्ट करें या अन्य ऑप्शन जोड़ें (Admin)"
              aria-label="नीचे की पट्टी एडजस्ट करें"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-700 mb-0.5" />
              <span className="text-[9px] font-black leading-none whitespace-nowrap">एडजस्ट</span>
            </button>
          )}
        </div>
      </nav>

      {/* Admin Modal: Adjust Bottom Horizontal Bar Options (Reorder / Remove / Add Any Section) */}
      {showBottomManager &&
        canAdminAdjust &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
            onClick={() => setShowBottomManager(false)}
          >
          <div
            className="bg-white text-slate-900 rounded-2xl w-full max-w-lg max-h-[86vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-black truncate">
                  नीचे की आड़ी पट्टी (Bottom Bar) एडजस्ट करें (Admin)
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  नीचे दिखने वाले ऑप्शन को आगे-पीछे करें, हटाएं या पोर्टल का कोई भी अन्य ऑप्शन यहाँ लगाएं।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBottomManager(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 overflow-y-auto space-y-4">
              {/* Current Bottom Bar Options */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-800">
                    वर्तमान में नीचे की पट्टी में लगे ऑप्शन ({effectiveItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={resetBottomDefaults}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>डिफ़ॉल्ट रीसेट</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/40">
                  {effectiveItems.map((item, idx) => {
                    const ItemIcon = item.Icon;
                    return (
                      <div
                        key={item.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="text-[11px] font-black text-slate-400 tabular-nums w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                            <ItemIcon className="w-3.5 h-3.5 text-[#1e3a8a]" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {item.label}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              पट्टी लेबल: {item.shortLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBottomItem(idx, -1)}
                            className="min-h-[34px] min-w-[32px] inline-flex items-center justify-center rounded-lg bg-white hover:bg-amber-100 text-slate-800 border border-slate-200 disabled:opacity-35 cursor-pointer"
                            title="आगे (बाएं) करें"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === effectiveItems.length - 1}
                            onClick={() => moveBottomItem(idx, 1)}
                            className="min-h-[34px] min-w-[32px] inline-flex items-center justify-center rounded-lg bg-white hover:bg-amber-100 text-slate-800 border border-slate-200 disabled:opacity-35 cursor-pointer"
                            title="पीछे (दाएं) करें"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={effectiveItems.length <= 2}
                            onClick={() => removeBottomItem(item.id)}
                            className="min-h-[34px] px-2 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer transition"
                            title="नीचे की पट्टी से हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">हटाएं</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {effectiveItems.length > 6 && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
                    6 से अधिक ऑप्शन होने पर नीचे की पट्टी लेफ्ट-राइट स्क्रॉल होकर सभी ऑप्शन साफ दिखाएगी।
                  </p>
                )}
              </div>

              {/* Add Other Portal Options */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="text-xs font-black text-slate-900">
                  ➕ अन्य ऑप्शन नीचे की आड़ी पट्टी में लगाएं
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availableToAdd.map((opt) => {
                    const OptIcon = ICON_MAP[opt.iconKey] || Grid;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => addBottomItem(opt.id)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <OptIcon className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {opt.label}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black shrink-0">
                          <Plus className="w-3 h-3" />
                          <span>जोड़ें</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-slate-600">
                बदलाव तुरंत सेव और सभी यूजर को लाइव दिखेंगे
              </span>
              <button
                type="button"
                onClick={() => setShowBottomManager(false)}
                className="px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
              >
                ठीक है
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
