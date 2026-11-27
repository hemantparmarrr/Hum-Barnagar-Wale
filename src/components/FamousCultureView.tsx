import React, { useState, useEffect } from 'react';
import { Sparkles, UtensilsCrossed, Building2, Award, Share2, Check } from 'lucide-react';
import { FamousTemple, FamousFoodShop, BarnagarGaurav } from '../types';
import { FamousTemplesView } from './FamousTemplesView';
import { FamousFoodView } from './FamousFoodView';
import { BarnagarGauravView } from './BarnagarGauravView';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

interface FamousCultureViewProps {
  temples: FamousTemple[];
  foodShops: FamousFoodShop[];
  gauravList: BarnagarGaurav[];
  isAdminTemples: boolean;
  isAdminFood: boolean;
  isAdminGaurav: boolean;
  onAddTemple: (data: Omit<FamousTemple, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateTemple?: (id: string, data: Partial<FamousTemple>) => Promise<void>;
  onDeleteTemple: (id: string) => Promise<void>;
  onAddFoodShop: (data: Omit<FamousFoodShop, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateFoodShop?: (id: string, data: Partial<FamousFoodShop>) => Promise<void>;
  onDeleteFoodShop: (id: string) => Promise<void>;
  onAddGaurav: (data: Omit<BarnagarGaurav, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateGaurav?: (id: string, data: Partial<BarnagarGaurav>) => Promise<void>;
  onDeleteGaurav: (id: string) => Promise<void>;
  initialSubTab?: 'TEMPLES' | 'FOOD' | 'GAURAV';
  onSubTabChange?: (subTab: 'TEMPLES' | 'FOOD' | 'GAURAV') => void;
  selectedItemId?: string;
  onSelectItem?: (itemId?: string) => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export const FamousCultureView: React.FC<FamousCultureViewProps> = ({
  temples,
  foodShops,
  gauravList,
  isAdminTemples,
  isAdminFood,
  isAdminGaurav,
  onAddTemple,
  onUpdateTemple,
  onDeleteTemple,
  onAddFoodShop,
  onUpdateFoodShop,
  onDeleteFoodShop,
  onAddGaurav,
  onUpdateGaurav,
  onDeleteGaurav,
  initialSubTab = 'TEMPLES',
  onSubTabChange,
  selectedItemId,
  onSelectItem,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const hideTemples = hiddenSubSections.includes('famous_temples');
  const hideFood = hiddenSubSections.includes('famous_food');
  const hideGaurav = hiddenSubSections.includes('famous_gaurav');
  const orderedFamousSubs = orderSubSectionItems(
    [
      { id: 'famous_temples', tab: 'TEMPLES' as const, label: '🏛️ बड़नगर प्रसिद्ध मंदिर' },
      { id: 'famous_food', tab: 'FOOD' as const, label: '🍽️ प्रसिद्ध खान-पान व फूड' },
      { id: 'famous_gaurav', tab: 'GAURAV' as const, label: '🏆 बड़नगर के गौरव' },
    ],
    subSectionOrder
  );
  const hiddenFamousSubCount = orderedFamousSubs.filter((s) =>
    hiddenSubSections.includes(s.id)
  ).length;

  const [activeSubTab, setActiveSubTab] = useState<'TEMPLES' | 'FOOD' | 'GAURAV'>(
    initialSubTab
  );
  const [copiedSubTab, setCopiedSubTab] = useState<string | null>(null);

  const PUBLIC_ORIGIN = 'https://humbarnagarwale.ai.studio';

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    const isCurrentHidden =
      (activeSubTab === 'TEMPLES' && hideTemples) ||
      (activeSubTab === 'FOOD' && hideFood) ||
      (activeSubTab === 'GAURAV' && hideGaurav);
    if (isCurrentHidden) {
      if (!hideTemples) setActiveSubTab('TEMPLES');
      else if (!hideFood) setActiveSubTab('FOOD');
      else if (!hideGaurav) setActiveSubTab('GAURAV');
    }
  }, [activeSubTab, hideTemples, hideFood, hideGaurav]);

  const handleSelectSubTab = (tab: 'TEMPLES' | 'FOOD' | 'GAURAV') => {
    setActiveSubTab(tab);
    if (onSelectItem) {
      onSelectItem(undefined);
    }
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };

  const handleShareSubSection = async (
    e: React.MouseEvent,
    tab: 'TEMPLES' | 'FOOD' | 'GAURAV',
    title: string,
    path: string
  ) => {
    e.stopPropagation();
    handleSelectSubTab(tab);
    const fullUrl = `${PUBLIC_ORIGIN}${path}`;
    const payload = `${title}\n${fullUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url: fullUrl });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = payload;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSubTab(tab);
    setTimeout(() => setCopiedSubTab(null), 2500);
  };

  const isAnyFamousAdmin = isAdminTemples || isAdminFood || isAdminGaurav;
  const visibleTemplesCount = isAdminTemples
    ? temples.length
    : temples.filter((t) => !t.isHidden).length;
  const visibleFoodCount = isAdminFood
    ? foodShops.length
    : foodShops.filter((f) => !f.isHidden).length;
  const visibleGauravCount = isAdminGaurav
    ? gauravList.length
    : gauravList.filter((g) => !g.isHidden).length;

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('famous', {
    title: '✨ बड़नगर प्रसिद्ध (Barnagar Famous)',
    subtitle:
      'बड़नगर के प्रसिद्ध मंदिर, प्रसिद्ध खान-पान व फूड तथा बड़नगर का नाम रोशन करने वाले “बड़नगर के गौरव” — तीनों सेक्शन और उनकी प्रत्येक जानकारी की अलग-अलग लिंक उपलब्ध है।',
    badgeText: 'बड़नगर की गौरवशाली पहचान, आस्था, स्वाद एवं रत्न',
  });

  return (
    <div className="space-y-6">
      {/* Unified "बड़नगर प्रसिद्ध" Top Banner & Inner 3-Section Switcher */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-900 via-orange-800 to-rose-900 text-white p-4 sm:p-7 shadow-lg border border-amber-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{headerBadge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {headerTitle}
            </h1>
            <p className="text-xs sm:text-sm text-amber-100/90 max-w-2xl">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAnyFamousAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="dark"
              />
            )}
            {isAnyFamousAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
              <InlineSubSectionBarTrigger
                hiddenCount={hiddenFamousSubCount}
                isOpen={showSubBarControls}
                onClick={() => setShowSubBarControls((prev) => !prev)}
              />
            )}
            <div className="px-3 py-2 rounded-2xl bg-white/10 border border-white/15 text-center">
              <span className="block text-[10px] text-amber-200 font-semibold">प्रसिद्ध मंदिर</span>
              <span className="text-base sm:text-lg font-black text-amber-300">{visibleTemplesCount}</span>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-white/10 border border-white/15 text-center">
              <span className="block text-[10px] text-amber-200 font-semibold">प्रसिद्ध खान-पान</span>
              <span className="text-base sm:text-lg font-black text-amber-300">{visibleFoodCount}</span>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-white/10 border border-white/15 text-center">
              <span className="block text-[10px] text-amber-200 font-semibold">बड़नगर के गौरव</span>
              <span className="text-base sm:text-lg font-black text-amber-300">{visibleGauravCount}</span>
            </div>
          </div>
        </div>

        {isAnyFamousAdmin && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            initialBadgeText={headerBadge}
            hasBadge={true}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}

        {isAnyFamousAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
          <div className="mt-4">
            <InlineSubSectionBarControls
              title="बड़नगर प्रसिद्ध — सब-सेक्शन आगे-पीछे व हाइड (Admin)"
              items={orderedFamousSubs.map((s) => ({ id: s.id, label: s.label }))}
              hiddenSubSections={hiddenSubSections}
              onToggleHidden={onToggleSubSectionHidden}
              onMoveOrder={onUpdateSubSectionOrder}
              isOpen={showSubBarControls}
              onClose={() => setShowSubBarControls(false)}
            />
          </div>
        )}

        {/* Three Prominent Inside Sections with Individual Direct Links (Ordered by Admin) */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {orderedFamousSubs.map((sub) => {
            if (hiddenSubSections.includes(sub.id)) return null;
            if (sub.tab === 'TEMPLES') {
              return (
                <div
                  key={sub.id}
                  onClick={() => handleSelectSubTab('TEMPLES')}
                  className={`flex flex-col justify-between p-4 rounded-2xl border-2 text-left transition cursor-pointer gap-3 ${
                    activeSubTab === 'TEMPLES'
                      ? 'bg-white text-slate-900 border-amber-300 shadow-md'
                      : 'bg-black/25 hover:bg-black/35 text-white border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          activeSubTab === 'TEMPLES'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-white/15 text-amber-300'
                        }`}
                      >
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-black block truncate">
                          🏛️ बड़नगर प्रसिद्ध मंदिर
                        </span>
                        <span
                          className={`text-xs block truncate ${
                            activeSubTab === 'TEMPLES' ? 'text-slate-600' : 'text-amber-100/80'
                          }`}
                        >
                          ऐतिहासिक मंदिर व दर्शन ({temples.length})
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                        activeSubTab === 'TEMPLES'
                          ? 'bg-amber-600 text-white'
                          : 'bg-white/15 text-amber-200'
                      }`}
                    >
                      {activeSubTab === 'TEMPLES' ? 'सक्रिय' : 'खोलें'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-current/10 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={(e) =>
                        handleShareSubSection(
                          e,
                          'TEMPLES',
                          'हम बड़नगर वाले — बड़नगर प्रसिद्ध मंदिर',
                          '/famous/temples'
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        copiedSubTab === 'TEMPLES'
                          ? 'bg-emerald-600 text-white'
                          : activeSubTab === 'TEMPLES'
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                          : 'bg-white/15 hover:bg-white/25 text-amber-200'
                      }`}
                    >
                      {copiedSubTab === 'TEMPLES' ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>लिंक कॉपी हुई!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3 h-3" />
                          <span>मंदिर सेक्शन लिंक शेयर करें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            }
            if (sub.tab === 'FOOD') {
              return (
                <div
                  key={sub.id}
                  onClick={() => handleSelectSubTab('FOOD')}
                  className={`flex flex-col justify-between p-4 rounded-2xl border-2 text-left transition cursor-pointer gap-3 ${
                    activeSubTab === 'FOOD'
                      ? 'bg-white text-slate-900 border-amber-300 shadow-md'
                      : 'bg-black/25 hover:bg-black/35 text-white border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          activeSubTab === 'FOOD'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-white/15 text-amber-300'
                        }`}
                      >
                        <UtensilsCrossed className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-black block truncate">
                          🍽️ प्रसिद्ध खान-पान व फूड
                        </span>
                        <span
                          className={`text-xs block truncate ${
                            activeSubTab === 'FOOD' ? 'text-slate-600' : 'text-amber-100/80'
                          }`}
                        >
                          बड़नगर के प्रसिद्ध व्यंजन ({foodShops.length})
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                        activeSubTab === 'FOOD'
                          ? 'bg-orange-600 text-white'
                          : 'bg-white/15 text-amber-200'
                      }`}
                    >
                      {activeSubTab === 'FOOD' ? 'सक्रिय' : 'खोलें'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-current/10 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={(e) =>
                        handleShareSubSection(
                          e,
                          'FOOD',
                          'हम बड़नगर वाले — प्रसिद्ध खान-पान व फूड',
                          '/famous/food'
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        copiedSubTab === 'FOOD'
                          ? 'bg-emerald-600 text-white'
                          : activeSubTab === 'FOOD'
                          ? 'bg-orange-50 hover:bg-orange-100 text-orange-900 border border-orange-200'
                          : 'bg-white/15 hover:bg-white/25 text-amber-200'
                      }`}
                    >
                      {copiedSubTab === 'FOOD' ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>लिंक कॉपी हुई!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3 h-3" />
                          <span>खान-पान सेक्शन लिंक शेयर करें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            }
            return (
              <div
                key={sub.id}
                onClick={() => handleSelectSubTab('GAURAV')}
                className={`flex flex-col justify-between p-4 rounded-2xl border-2 text-left transition cursor-pointer gap-3 ${
                  activeSubTab === 'GAURAV'
                    ? 'bg-white text-slate-900 border-amber-300 shadow-md'
                    : 'bg-black/25 hover:bg-black/35 text-white border-white/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        activeSubTab === 'GAURAV'
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'bg-white/15 text-amber-300'
                      }`}
                    >
                      <Award className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm sm:text-base font-black block truncate">
                        🏆 बड़नगर के गौरव
                      </span>
                      <span
                        className={`text-xs block truncate ${
                          activeSubTab === 'GAURAV' ? 'text-slate-600' : 'text-amber-100/80'
                        }`}
                      >
                        महान विभूतियाँ एवं प्रतिभाएं ({gauravList.length})
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                      activeSubTab === 'GAURAV'
                        ? 'bg-indigo-700 text-white'
                        : 'bg-white/15 text-amber-200'
                    }`}
                  >
                    {activeSubTab === 'GAURAV' ? 'सक्रिय' : 'खोलें'}
                  </span>
                </div>

                <div className="pt-2 border-t border-current/10 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={(e) =>
                      handleShareSubSection(
                        e,
                        'GAURAV',
                        'हम बड़नगर वाले — बड़नगर के गौरव',
                        '/famous/gaurav'
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      copiedSubTab === 'GAURAV'
                        ? 'bg-emerald-600 text-white'
                        : activeSubTab === 'GAURAV'
                        ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200'
                        : 'bg-white/15 hover:bg-white/25 text-amber-200'
                    }`}
                  >
                    {copiedSubTab === 'GAURAV' ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>लिंक कॉपी हुई!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3 h-3" />
                        <span>गौरव सेक्शन लिंक शेयर करें</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inner Content View */}
      {activeSubTab === 'TEMPLES' && !hideTemples && (
        <FamousTemplesView
          temples={temples}
          isAdmin={isAdminTemples}
          onAddTemple={onAddTemple}
          onUpdateTemple={onUpdateTemple}
          onDeleteTemple={onDeleteTemple}
          selectedItemId={selectedItemId}
          onSelectItem={onSelectItem}
        />
      )}

      {activeSubTab === 'FOOD' && !hideFood && (
        <FamousFoodView
          foodShops={foodShops}
          isAdmin={isAdminFood}
          onAddFoodShop={onAddFoodShop}
          onUpdateFoodShop={onUpdateFoodShop}
          onDeleteFoodShop={onDeleteFoodShop}
          selectedItemId={selectedItemId}
          onSelectItem={onSelectItem}
        />
      )}

      {activeSubTab === 'GAURAV' && !hideGaurav && (
        <BarnagarGauravView
          gauravList={gauravList}
          isAdmin={isAdminGaurav}
          onAddGaurav={onAddGaurav}
          onUpdateGaurav={onUpdateGaurav}
          onDeleteGaurav={onDeleteGaurav}
          selectedItemId={selectedItemId}
          onSelectItem={onSelectItem}
        />
      )}
    </div>
  );
};
