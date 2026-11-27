import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Edit3,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { LegalPageDocument, LegalPageKey, LegalPagesConfig } from '../types';
import { DEFAULT_LEGAL_PAGES_CONFIG } from '../data/legalPagesDefaults';

interface LegalPagesViewProps {
  activePage: LegalPageKey;
  config: LegalPagesConfig;
  isAdmin?: boolean;
  onSelectPage: (page: LegalPageKey | 'about-sanstha') => void;
  onSaveConfig?: (nextConfig: LegalPagesConfig) => Promise<void> | void;
}

const PAGE_TAB_META: Array<{
  id: LegalPageKey | 'about-sanstha';
  shortLabel: string;
  englishLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}> = [
  {
    id: 'privacy',
    shortLabel: 'गोपनीयता नीति',
    englishLabel: 'Privacy Policy',
    icon: ShieldCheck,
    accentClass: 'from-blue-900 via-blue-800 to-indigo-900',
  },
  {
    id: 'terms',
    shortLabel: 'नियम एवं शर्तें',
    englishLabel: 'Terms & Conditions',
    icon: FileText,
    accentClass: 'from-slate-900 via-blue-950 to-slate-900',
  },
  {
    id: 'disclaimer',
    shortLabel: 'अस्वीकरण',
    englishLabel: 'Disclaimer',
    icon: AlertTriangle,
    accentClass: 'from-amber-900 via-orange-900 to-slate-900',
  },
  {
    id: 'about-sanstha',
    shortLabel: 'हमारे बारे में (संस्था)',
    englishLabel: 'About Us',
    icon: Building2,
    accentClass: 'from-emerald-900 via-teal-900 to-slate-900',
  },
];

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  activePage,
  config,
  isAdmin = false,
  onSelectPage,
  onSaveConfig,
}) => {
  const activeDoc: LegalPageDocument =
    config?.[activePage] || DEFAULT_LEGAL_PAGES_CONFIG[activePage];
  const activeMeta =
    PAGE_TAB_META.find((t) => t.id === activePage) || PAGE_TAB_META[0];
  const HeaderIcon = activeMeta.icon;

  const [isEditing, setIsEditing] = useState(false);
  const [draftDoc, setDraftDoc] = useState<LegalPageDocument>(activeDoc);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraftDoc({
      ...activeDoc,
      sections: (activeDoc.sections || []).map((s) => ({ ...s })),
    });
    setIsEditing(false);
    setStatusMsg(null);
  }, [activePage, config]);

  const handleOpenEditor = () => {
    setDraftDoc({
      ...activeDoc,
      sections: (activeDoc.sections || []).map((s) => ({ ...s })),
    });
    setStatusMsg(null);
    setIsEditing(true);
  };

  const handleSectionChange = (index: number, field: 'heading' | 'body', value: string) => {
    setDraftDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, idx) =>
        idx === index ? { ...sec, [field]: value } : sec
      ),
    }));
  };

  const handleAddSection = () => {
    setDraftDoc((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: `${activePage}-${Date.now()}`,
          heading: `${prev.sections.length + 1}. नया अनुच्छेद शीर्षक`,
          body: '',
        },
      ],
    }));
  };

  const handleMoveSection = (index: number, dir: 'UP' | 'DOWN') => {
    const target = dir === 'UP' ? index - 1 : index + 1;
    setDraftDoc((prev) => {
      if (target < 0 || target >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return { ...prev, sections: copy };
    });
  };

  const handleDeleteSection = (index: number) => {
    setDraftDoc((prev) => {
      if (prev.sections.length <= 1) return prev;
      return {
        ...prev,
        sections: prev.sections.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleResetToDefault = () => {
    const def = DEFAULT_LEGAL_PAGES_CONFIG[activePage];
    setDraftDoc({
      ...def,
      sections: def.sections.map((s) => ({ ...s })),
    });
    setStatusMsg({
      type: 'success',
      text: 'डिफ़ॉल्ट कानूनी टेम्पलेट लोड किया गया है। लागू करने के लिए "परिवर्तन सहेजें" दबाएं।',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveConfig) return;

    const cleanedSections = draftDoc.sections
      .map((s, idx) => ({
        id: s.id || `${activePage}-${idx + 1}`,
        heading: s.heading.trim(),
        body: s.body.trim(),
      }))
      .filter((s) => s.heading.length > 0 || s.body.length > 0);

    if (!draftDoc.title.trim() || cleanedSections.length === 0) {
      setStatusMsg({
        type: 'error',
        text: 'कृपया पेज का शीर्षक और कम से कम एक अनुच्छेद सामग्री अवश्य दर्ज करें।',
      });
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const todayHindi = new Date().toLocaleDateString('hi-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const updatedDoc: LegalPageDocument = {
        ...draftDoc,
        title: draftDoc.title.trim(),
        englishTitle: draftDoc.englishTitle.trim() || DEFAULT_LEGAL_PAGES_CONFIG[activePage].englishTitle,
        subtitle: draftDoc.subtitle.trim(),
        lastUpdatedLabel: draftDoc.lastUpdatedLabel.trim() || todayHindi,
        contactEmail: (draftDoc.contactEmail || '').trim(),
        contactPhone: (draftDoc.contactPhone || '').trim(),
        contactAddress: (draftDoc.contactAddress || '').trim(),
        sections: cleanedSections,
      };

      const nextConfig: LegalPagesConfig = {
        ...DEFAULT_LEGAL_PAGES_CONFIG,
        ...config,
        [activePage]: updatedDoc,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      };

      await onSaveConfig(nextConfig);
      setStatusMsg({
        type: 'success',
        text: `${updatedDoc.title} सफलतापूर्वक अपडेट व सुरक्षित कर दिया गया है!`,
      });
      setIsEditing(false);
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'डेटा सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Mandatory 4-Page Legal Navigation Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PAGE_TAB_META.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activePage;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectPage(tab.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer border ${
                  isActive
                    ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                    : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200 hover:border-blue-200'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-amber-300' : 'text-blue-800'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{tab.shortLabel}</div>
                  <div
                    className={`text-[10px] truncate ${
                      isActive ? 'text-blue-200' : 'text-slate-500'
                    }`}
                  >
                    {tab.englishLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hero Header Card */}
      <div
        className={`rounded-3xl bg-gradient-to-br ${activeMeta.accentClass} text-white p-5 sm:p-7 shadow-lg border border-white/10`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <HeaderIcon className="w-4 h-4" />
              <span>हम बड़नगर वाले — आधिकारिक कानूनी दस्तावेज़</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black leading-tight">
              {activeDoc.title}
            </h1>
            {activeDoc.subtitle && (
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                {activeDoc.subtitle}
              </p>
            )}
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
              <span>अंतिम अपडेट: {activeDoc.lastUpdatedLabel}</span>
              <span>•</span>
              <span>पोर्टल: Hum Barnagar Wale (बड़नगर, म.प्र.)</span>
            </div>
          </div>

          {isAdmin && onSaveConfig && (
            <button
              type="button"
              onClick={() => (isEditing ? setIsEditing(false) : handleOpenEditor())}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition cursor-pointer shrink-0"
            >
              {isEditing ? (
                <>
                  <X className="w-4 h-4" />
                  <span>संपादन रद्द करें</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  <span>एडमिन: यह पेज एडिट करें</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Admin Edit Form */}
      {isEditing && isAdmin && onSaveConfig ? (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl border-2 border-indigo-500 p-4 sm:p-6 shadow-xl space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-black text-slate-900">
                एडमिन संपादन मोड — {activeMeta.shortLabel} ({activeMeta.englishLabel})
              </h2>
              <p className="text-xs text-slate-500">
                यहाँ से आप शीर्षक, सभी अनुच्छेद, नियम और संपर्क विवरण सीधे अपडेट कर सकते हैं।
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>डिफ़ॉल्ट टेम्पलेट रीसेट</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                पेज शीर्षक (Title) *
              </label>
              <input
                type="text"
                value={draftDoc.title}
                onChange={(e) => setDraftDoc((prev) => ({ ...prev, title: e.target.value }))}
                maxLength={180}
                required
                className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                अंतिम अपडेट तिथि (Last Updated)
              </label>
              <input
                type="text"
                value={draftDoc.lastUpdatedLabel}
                onChange={(e) =>
                  setDraftDoc((prev) => ({ ...prev, lastUpdatedLabel: e.target.value }))
                }
                maxLength={80}
                placeholder="जैसे: 25 नवम्बर 2026"
                className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                उप-शीर्षक / संक्षिप्त परिचय (Subtitle)
              </label>
              <textarea
                rows={2}
                value={draftDoc.subtitle}
                onChange={(e) => setDraftDoc((prev) => ({ ...prev, subtitle: e.target.value }))}
                maxLength={500}
                className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Editable Sections List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-800">
                दस्तावेज़ अनुच्छेद ({draftDoc.sections.length})
              </h3>
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>नया अनुच्छेद जोड़ें</span>
              </button>
            </div>

            {draftDoc.sections.map((sec, idx) => (
              <div
                key={sec.id || idx}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-indigo-800">
                    अनुच्छेद #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, 'UP')}
                      className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                      title="ऊपर ले जाएं"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draftDoc.sections.length - 1}
                      onClick={() => handleMoveSection(idx, 'DOWN')}
                      className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                      title="नीचे ले जाएं"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={draftDoc.sections.length <= 1}
                      onClick={() => handleDeleteSection(idx)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 disabled:opacity-35 cursor-pointer"
                      title="अनुच्छेद हटाएं"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => handleSectionChange(idx, 'heading', e.target.value)}
                  maxLength={220}
                  placeholder="अनुच्छेद शीर्षक..."
                  className="w-full text-xs sm:text-sm font-bold p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
                <textarea
                  rows={5}
                  value={sec.body}
                  onChange={(e) => handleSectionChange(idx, 'body', e.target.value)}
                  maxLength={10000}
                  placeholder="अनुच्छेद का पूरा विवरण लिखें..."
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-slate-300 bg-white leading-relaxed focus:outline-none focus:border-indigo-600"
                />
              </div>
            ))}
          </div>

          {/* Contact Details Box */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
            <h3 className="text-xs font-black text-blue-950">
              संपर्क एवं शिकायत निवारण विवरण (Contact / Grievance Details)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  आधिकारिक ईमेल (Email)
                </label>
                <input
                  type="email"
                  value={draftDoc.contactEmail || ''}
                  onChange={(e) =>
                    setDraftDoc((prev) => ({ ...prev, contactEmail: e.target.value }))
                  }
                  placeholder="humbarnagarwale@gmail.com"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  संपर्क मोबाइल नंबर (Phone)
                </label>
                <input
                  type="text"
                  value={draftDoc.contactPhone || ''}
                  onChange={(e) =>
                    setDraftDoc((prev) => ({ ...prev, contactPhone: e.target.value }))
                  }
                  placeholder="+91 99999 00001"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  कार्यालय / संस्था का पता (Address)
                </label>
                <input
                  type="text"
                  value={draftDoc.contactAddress || ''}
                  onChange={(e) =>
                    setDraftDoc((prev) => ({ ...prev, contactAddress: e.target.value }))
                  }
                  placeholder="बड़नगर, जिला उज्जैन (मध्य प्रदेश)"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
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
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'सहेजा जा रहा है...' : 'परिवर्तन सहेजें'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Clean Public Document Reader */
        <article className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-6">
          {(activeDoc.sections || []).map((section, idx) => (
            <section
              key={section.id || idx}
              className={idx > 0 ? 'pt-5 border-t border-slate-100 space-y-2.5' : 'space-y-2.5'}
            >
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {section.heading}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {section.body}
              </p>
            </section>
          ))}

          {/* Official Contact & Grievance Officer Block */}
          {(activeDoc.contactEmail || activeDoc.contactPhone || activeDoc.contactAddress) && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-black text-slate-900">
                  संपर्क एवं शिकायत निवारण (Contact &amp; Grievance Support)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  इस नीति, डेटा सुरक्षा, नंबर हटाने/अपडेट करने या किसी भी जानकारी के संबंध में हमसे सीधे संपर्क करें:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {activeDoc.contactEmail && (
                    <a
                      href={`mailto:${activeDoc.contactEmail}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-slate-800 font-semibold transition"
                    >
                      <Mail className="w-4 h-4 text-blue-700 shrink-0" />
                      <span className="truncate">{activeDoc.contactEmail}</span>
                    </a>
                  )}
                  {activeDoc.contactPhone && (
                    <a
                      href={`tel:${activeDoc.contactPhone.replace(/[^\d+]/g, '')}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-800 font-semibold transition"
                    >
                      <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="truncate">{activeDoc.contactPhone}</span>
                    </a>
                  )}
                  {activeDoc.contactAddress && (
                    <div className="flex items-start gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700">
                      <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                      <span className="leading-snug">{activeDoc.contactAddress}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
};
