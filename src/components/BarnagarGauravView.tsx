import React, { useState, useRef } from 'react';
import {
  Award,
  Plus,
  Trash2,
  Edit3,
  Search,
  ImagePlus,
  X,
  Sparkles,
  PlusCircle,
  MinusCircle,
  Check,
  FileText,
  User as UserIcon,
  ShieldCheck,
  Share2,
  Link2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BarnagarGaurav, BarnagarGauravField } from '../types';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

interface BarnagarGauravViewProps {
  gauravList: BarnagarGaurav[];
  isAdmin: boolean;
  onAddGaurav: (data: Omit<BarnagarGaurav, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateGaurav?: (id: string, data: Partial<BarnagarGaurav>) => Promise<void>;
  onDeleteGaurav: (id: string) => Promise<void>;
  selectedItemId?: string;
  onSelectItem?: (itemId?: string) => void;
}

const compressImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1000;
        let width = img.width;
        let height = img.height;
        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          resolve(String(e.target?.result || ''));
        }
      };
      img.onerror = () => resolve(String(e.target?.result || ''));
      img.src = String(e.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

function buildInitialLeftFields(item?: BarnagarGaurav): BarnagarGauravField[] {
  if (!item) {
    return [
      { id: 'f-1', label: 'नाम', value: '' },
      { id: 'f-2', label: 'क्षेत्र', value: '' },
      { id: 'f-3', label: 'उपलब्धि / पद', value: '' },
      { id: 'f-4', label: 'स्थान / वार्ड', value: 'बड़नगर' },
    ];
  }
  if (Array.isArray(item.customFields) && item.customFields.length > 0) {
    return item.customFields.map((f, i) => ({
      id: f.id || `f-${i}-${Date.now()}`,
      label: f.label,
      value: f.value,
    }));
  }
  const fields: BarnagarGauravField[] = [
    { id: 'f-name', label: 'नाम', value: item.name || '' },
    { id: 'f-area', label: 'क्षेत्र', value: item.category || '' },
  ];
  if (item.titleOrAchievement) {
    fields.push({
      id: 'f-title',
      label: 'उपलब्धि / सम्मान',
      value: item.titleOrAchievement,
    });
  }
  if (item.wardOrLocation) {
    fields.push({
      id: 'f-loc',
      label: 'स्थान / वार्ड',
      value: item.wardOrLocation,
    });
  }
  if (item.awardYear) {
    fields.push({
      id: 'f-year',
      label: 'सम्मान वर्ष',
      value: item.awardYear,
    });
  }
  return fields;
}

function buildPayloadFromFields(
  fields: BarnagarGauravField[],
  photoUrl: string,
  detailsText: string
): Omit<BarnagarGaurav, 'id' | 'createdAt'> {
  const cleanedFields = fields.map((f) => ({
    id: f.id,
    label: f.label.trim() || 'विवरण',
    value: f.value.trim(),
  }));

  const nameField =
    cleanedFields.find(
      (f) => f.label.includes('नाम') || f.label.toLowerCase().includes('name')
    ) || cleanedFields[0];

  const areaField =
    cleanedFields.find(
      (f) =>
        f.label.includes('क्षेत्र') ||
        f.label.includes('श्रेणी') ||
        f.label.toLowerCase().includes('field')
    ) || cleanedFields[1];

  const achievementField = cleanedFields[2];
  const locationField = cleanedFields.find(
    (f) => f.label.includes('स्थान') || f.label.includes('वार्ड')
  );

  const extractedName = nameField?.value || 'बड़नगर गौरव';
  const extractedCategory = areaField?.value || 'समाज सेवा एवं प्रतिभा';
  const extractedTitle =
    achievementField?.value || extractedCategory || 'बड़नगर गौरव';

  const finalImage =
    photoUrl.trim() ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';

  return {
    name: extractedName,
    category: extractedCategory,
    titleOrAchievement: extractedTitle,
    wardOrLocation: locationField?.value || 'बड़नगर',
    biographyAndContribution:
      detailsText.trim() ||
      'बड़नगर का नाम गौरवान्वित करने में उल्लेखनीय योगदान।',
    customFields: cleanedFields,
    imageUrl: finalImage,
    images: [finalImage],
  };
}

export const BarnagarGauravView: React.FC<BarnagarGauravViewProps> = ({
  gauravList,
  isAdmin,
  onAddGaurav,
  onUpdateGaurav,
  onDeleteGaurav,
  selectedItemId,
  onSelectItem,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewFormPanel, setShowNewFormPanel] = useState(false);
  const [submittingNew, setSubmittingNew] = useState(false);
  const [uploadingNewPhoto, setUploadingNewPhoto] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const newFileInputRef = useRef<HTMLInputElement | null>(null);

  const PUBLIC_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const sectionUrl = `${PUBLIC_ORIGIN}/famous/gaurav`;

  const getGauravUrl = (gauravId: string) =>
    `${PUBLIC_ORIGIN}/famous/gaurav/${encodeURIComponent(gauravId)}`;

  const handleShareLink = async (idKey: string, title: string, url: string, itemId?: string) => {
    if (onSelectItem) {
      onSelectItem(itemId);
    }
    const shareText = `${title}\n${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch {}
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
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // State for Adding New Gaurav Form
  const [newLeftFields, setNewLeftFields] = useState<BarnagarGauravField[]>(() =>
    buildInitialLeftFields()
  );
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>('');
  const [newDetailsText, setNewDetailsText] = useState<string>('');

  // State for Inline Card Editing (यहीं कार्ड पर एडिट करें)
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [editLeftFields, setEditLeftFields] = useState<BarnagarGauravField[]>([]);
  const [editPhotoUrl, setEditPhotoUrl] = useState<string>('');
  const [editDetailsText, setEditDetailsText] = useState<string>('');
  const [savingInline, setSavingInline] = useState(false);
  const [uploadingEditPhoto, setUploadingEditPhoto] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  // Lightbox preview for photo
  const [previewPhoto, setPreviewPhoto] = useState<{
    name: string;
    url: string;
  } | null>(null);

  // Open Top "Add New" Form
  const openNewGauravForm = () => {
    setInlineEditId(null);
    setNewLeftFields(buildInitialLeftFields());
    setNewPhotoUrl('');
    setNewDetailsText('');
    setShowNewFormPanel(true);
  };

  // Quick +1 Add New Gaurav Section
  const handleQuickAddGauravSection = async () => {
    const nextNumber = gauravList.length + 1;
    const defaultFields: BarnagarGauravField[] = [
      { id: `f-1-${Date.now()}`, label: 'नाम', value: `बड़नगर गौरव #${nextNumber}` },
      { id: `f-2-${Date.now()}`, label: 'क्षेत्र', value: 'समाज सेवा / शिक्षा / खेल' },
      { id: `f-3-${Date.now()}`, label: 'उपलब्धि / पद', value: 'विशिष्ट योगदान एवं सम्मान' },
      { id: `f-4-${Date.now()}`, label: 'स्थान / वार्ड', value: 'बड़नगर' },
    ];
    const payload = buildPayloadFromFields(
      defaultFields,
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
      'यहाँ एडिट बटन दबाकर व्यक्ति की संपूर्ण जानकारी, जीवन परिचय एवं बड़नगर के गौरव में उनके योगदान का विवरण लिखें।'
    );
    await onAddGaurav(payload);
  };

  // Quick -1 Remove Last Gaurav Section
  const handleQuickRemoveLastGaurav = async () => {
    if (gauravList.length === 0) return;
    const lastItem = gauravList[gauravList.length - 1];
    if (lastItem) {
      await onDeleteGaurav(lastItem.id);
    }
  };

  // Start Inline Editing on a specific Card
  const startInlineEdit = (item: BarnagarGaurav, addExtraOption = false) => {
    setShowNewFormPanel(false);
    setInlineEditId(item.id);
    const initialFields = buildInitialLeftFields(item);
    if (addExtraOption) {
      initialFields.push({
        id: `f-${Date.now()}-${initialFields.length + 1}`,
        label: `अतिरिक्त विवरण #${initialFields.length + 1}`,
        value: '',
      });
    }
    setEditLeftFields(initialFields);
    const primaryImg =
      (Array.isArray(item.images) && item.images[0]) || item.imageUrl || '';
    setEditPhotoUrl(primaryImg);
    setEditDetailsText(item.biographyAndContribution || '');
  };

  // Save Inline Edited Card
  const handleSaveInlineEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineEditId || !onUpdateGaurav) return;
    setSavingInline(true);
    try {
      const payload = buildPayloadFromFields(
        editLeftFields,
        editPhotoUrl,
        editDetailsText
      );
      await onUpdateGaurav(inlineEditId, payload);
      setInlineEditId(null);
    } finally {
      setSavingInline(false);
    }
  };

  // Save Top New Form
  const handleSaveNewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNew(true);
    try {
      const payload = buildPayloadFromFields(
        newLeftFields,
        newPhotoUrl,
        newDetailsText
      );
      await onAddGaurav(payload);
      setShowNewFormPanel(false);
    } finally {
      setSubmittingNew(false);
    }
  };

  const handleNewPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNewPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      if (compressed) setNewPhotoUrl(compressed);
    } finally {
      setUploadingNewPhoto(false);
      if (newFileInputRef.current) newFileInputRef.current.value = '';
    }
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      if (compressed) setEditPhotoUrl(compressed);
    } finally {
      setUploadingEditPhoto(false);
      if (editFileInputRef.current) editFileInputRef.current.value = '';
    }
  };

  const selectedGauravObj = selectedItemId
    ? gauravList.find((g) => g.id === selectedItemId)
    : undefined;

  const filteredList = (selectedGauravObj ? [selectedGauravObj] : gauravList)
    .filter((item) => {
      if (!isAdmin && item.isHidden) return false;
      if (selectedGauravObj) return item.id === selectedGauravObj.id;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const fieldsText = (item.customFields || [])
        .map((f) => `${f.label} ${f.value}`)
        .join(' ')
        .toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.titleOrAchievement.toLowerCase().includes(q) ||
        item.biographyAndContribution.toLowerCase().includes(q) ||
        fieldsText.includes(q)
      );
    })
    .sort((a, b) => {
      if (selectedItemId) {
        if (a.id === selectedItemId) return -1;
        if (b.id === selectedItemId) return 1;
      }
      return 0;
    });

  const gauravPagination = useListPagination(filteredList, {
    initialCount: 10,
    step: 10,
    resetKey: `${searchQuery.trim().toLowerCase()}|${selectedItemId || ''}`,
  });

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('gaurav', {
    title: '🏆 बड़नगर के गौरव (Pride of Barnagar)',
    subtitle:
      'बाईं ओर व्यक्ति का नाम व क्षेत्र (जिसे एडमिन बढ़ा-घटा व एडिट कर सकते हैं), दाईं ओर व्यक्ति का फोटो और नीचे संपूर्ण जीवन परिचय एवं योगदान।',
    badgeText: 'बड़नगर की महान विभूतियाँ, प्रतिभाएं एवं रत्न',
  });

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-indigo-950 via-[#1e3a8a] to-amber-900 rounded-3xl p-5 sm:p-6 text-white shadow-md border border-amber-400/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>{headerBadge}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              {headerTitle}
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="dark"
              />
            )}
            <button
              type="button"
              onClick={() =>
                handleShareLink(
                  'section-gaurav',
                  `हम बड़नगर वाले — ${headerTitle}`,
                  sectionUrl,
                  undefined
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs transition cursor-pointer"
            >
              {copiedId === 'section-gaurav' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>गौरव सेक्शन लिंक कॉपी हुई!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>गौरव सेक्शन लिंक शेयर करें</span>
                </>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={openNewGauravForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-md transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ नया बड़नगर का गौरव जोड़ें</span>
              </button>
            )}
          </div>
        </div>
        {isAdmin && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            initialBadgeText={headerBadge}
            hasBadge={true}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}
      </div>

      {/* Selected Gaurav Direct Link Banner */}
      {selectedGauravObj && (
        <div className="bg-indigo-50 border-2 border-indigo-400 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
            <Link2 className="w-4 h-4 text-indigo-700 shrink-0" />
            <span>
              सीधी लिंक से खोले गए बड़नगर के गौरव: <strong>{selectedGauravObj.name} ({selectedGauravObj.category})</strong>
            </span>
          </div>
          {onSelectItem && (
            <button
              type="button"
              onClick={() => onSelectItem(undefined)}
              className="px-3 py-1 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
            >
              सभी गौरव देखें
            </button>
          )}
        </div>
      )}

      {/* Prominent Admin Control Toolbar: जोड़ (Add/Increase), घटा (Remove/Decrease), और एडिट (Edit) */}
      {isAdmin && (
        <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 font-black shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                एडमिन नियंत्रण पैनल — बड़नगर के गौरव में जोड़ें (+), घटाएं (-) और एडिट (Edit) करें
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                आप नया गौरव कार्ड जोड़ सकते हैं, किसी भी कार्ड को हटा (घटा) सकते हैं, और किसी भी कार्ड पर <strong>&ldquo;एडिट करें&rdquo;</strong> दबाकर बाईं ओर के ऑप्शन, दाईं ओर का फोटो और नीचे की पूरी जानकारी बदल सकते हैं।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              type="button"
              onClick={openNewGauravForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-2xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ नया गौरव फॉर्म से जोड़ें</span>
            </button>

            <button
              type="button"
              onClick={handleQuickAddGauravSection}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-2xs transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+1 गौरव कार्ड बढ़ाएं (तुरंत जोड़ें)</span>
            </button>

            <button
              type="button"
              disabled={gauravList.length === 0}
              onClick={handleQuickRemoveLastGaurav}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-2xs transition cursor-pointer disabled:opacity-40"
            >
              <MinusCircle className="w-4 h-4" />
              <span>-1 गौरव कार्ड घटाएं (हटाएं)</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Add New Gaurav Panel */}
      {showNewFormPanel && isAdmin && (
        <form
          onSubmit={handleSaveNewSubmit}
          className="bg-white rounded-3xl border-2 border-blue-700 shadow-xl overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#1e3a8a] to-indigo-950 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300" />
              <h3 className="text-sm sm:text-base font-black">
                + नया बड़नगर का गौरव जोड़ें (लेफ्ट: नाम/क्षेत्र ऑप्शन • राइट: फोटो • नीचे: पूरी जानकारी)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowNewFormPanel(false)}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* LEFT SIDE (8 cols): नाम, क्षेत्र एवं अन्य ऑप्शन (बढ़ाएं / घटाएं) */}
              <div className="md:col-span-8 bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                  <div>
                    <span className="text-xs sm:text-sm font-black text-slate-900 block">
                      ⬅️ बायाँ भाग (Left Side): व्यक्ति का नाम, क्षेत्र एवं अन्य ऑप्शन
                    </span>
                    <span className="text-[11px] text-slate-500">
                      एडमिन नीचे दिए गए बटनों से इन ऑप्शन को जोड़ (+1) या घटा (-1) सकते हैं
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setNewLeftFields((prev) => [
                          ...prev,
                          {
                            id: `f-${Date.now()}-${prev.length + 1}`,
                            label: `अतिरिक्त विवरण #${prev.length + 1}`,
                            value: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-2xs transition cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>+ ऑप्शन जोड़ें (बढ़ाएं)</span>
                    </button>

                    <button
                      type="button"
                      disabled={newLeftFields.length <= 1}
                      onClick={() =>
                        setNewLeftFields((prev) =>
                          prev.length > 1 ? prev.slice(0, -1) : prev
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-2xs transition cursor-pointer disabled:opacity-40"
                    >
                      <MinusCircle className="w-3.5 h-3.5" />
                      <span>- ऑप्शन घटाएं</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {newLeftFields.map((field, idx) => (
                    <div
                      key={field.id}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs"
                    >
                      <div className="sm:w-44 shrink-0">
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) =>
                            setNewLeftFields((prev) =>
                              prev.map((f) =>
                                f.id === field.id
                                  ? { ...f, label: e.target.value }
                                  : f
                              )
                            )
                          }
                          placeholder={`ऑप्शन #${idx + 1} नाम (उदा. क्षेत्र)`}
                          className="w-full text-xs font-black text-blue-950 bg-blue-50/70 px-3 py-2 rounded-lg border border-blue-200 focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <span className="hidden sm:inline font-black text-slate-400">
                        :
                      </span>

                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          required={idx === 0}
                          value={field.value}
                          onChange={(e) =>
                            setNewLeftFields((prev) =>
                              prev.map((f) =>
                                f.id === field.id
                                  ? { ...f, value: e.target.value }
                                  : f
                              )
                            )
                          }
                          placeholder={
                            idx === 0
                              ? 'व्यक्ति का पूरा नाम लिखें *'
                              : idx === 1
                              ? 'क्षेत्र लिखें (उदा. साहित्य, खेल, समाज सेवा, शिक्षा...)'
                              : `${field.label || 'विवरण'} यहाँ लिखें...`
                          }
                          className="w-full text-xs font-bold text-slate-900 px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-600"
                        />

                        {newLeftFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setNewLeftFields((prev) =>
                                prev.length > 1
                                  ? prev.filter((f) => f.id !== field.id)
                                  : prev
                              )
                            }
                            className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0 cursor-pointer"
                            title="यह ऑप्शन हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT SIDE (4 cols): व्यक्ति का फोटो */}
              <div className="md:col-span-4 bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 flex flex-col items-center justify-center text-center space-y-3">
                <span className="text-xs sm:text-sm font-black text-slate-900 block">
                  ➡️ दायाँ भाग (Right Side): व्यक्ति का फोटो
                </span>

                <div
                  onClick={() => newFileInputRef.current?.click()}
                  className="w-44 h-52 sm:w-48 sm:h-56 rounded-2xl border-2 border-dashed border-amber-500 bg-white overflow-hidden flex flex-col items-center justify-center relative group cursor-pointer shadow-xs"
                >
                  {newPhotoUrl ? (
                    <>
                      <img
                        src={newPhotoUrl}
                        alt="व्यक्ति का फोटो"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-xs font-bold transition p-2">
                        <ImagePlus className="w-6 h-6 mb-1 text-amber-300" />
                        <span>फोटो बदलने के लिए क्लिक करें</span>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 space-y-2 text-slate-500">
                      <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                        <UserIcon className="w-7 h-7" />
                      </div>
                      <span className="text-xs font-black text-slate-800 block">
                        यहाँ व्यक्ति का फोटो लगाएं
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        गैलरी से फोटो चुनने हेतु क्लिक करें
                      </span>
                    </div>
                  )}
                </div>

                <input
                  ref={newFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleNewPhotoUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => newFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>
                    {uploadingNewPhoto
                      ? 'अपलोड हो रहा...'
                      : newPhotoUrl
                      ? 'दूसरा फोटो चुनें'
                      : 'गैलरी से फोटो लगाएं'}
                  </span>
                </button>
              </div>
            </div>

            {/* BOTTOM SECTION: नीचे पूरी जानकारी */}
            <div className="bg-amber-50/50 rounded-2xl p-4 sm:p-5 border border-amber-200/80 space-y-2">
              <label className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-700" />
                <span>
                  ⬇️ नीचे का भाग: व्यक्ति की पूरी जानकारी, जीवन परिचय एवं बड़नगर के गौरव में योगदान लिखें *
                </span>
              </label>
              <textarea
                rows={5}
                required
                value={newDetailsText}
                onChange={(e) => setNewDetailsText(e.target.value)}
                placeholder="यहाँ व्यक्ति की संपूर्ण जानकारी, उनकी उपलब्धियाँ, जीवन परिचय और बड़नगर का नाम रोशन करने में उनके योगदान का पूरा विवरण लिखें..."
                className="w-full text-xs sm:text-sm p-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600 leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowNewFormPanel(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                disabled={submittingNew}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {submittingNew ? 'सेव हो रहा है...' : 'बड़नगर के गौरव में जोड़ें (सेव करें)'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="बड़नगर के गौरव का नाम, क्षेत्र या जानकारी खोजें..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>कुल {filteredList.length} बड़नगर के गौरव</span>
        </div>
      </div>

      {/* Hidden File Input for Inline Card Photo Editing */}
      <input
        ref={editFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleEditPhotoUpload}
        className="hidden"
      />

      {/* Gaurav Profile Cards List */}
      {filteredList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-amber-500 mx-auto" />
          <p className="text-sm font-bold text-slate-800">
            अभी कोई प्रविष्टि उपलब्ध नहीं है।
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={openNewGauravForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e3a8a] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>पहला बड़नगर का गौरव जोड़ें</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {gauravPagination.visibleItems.map((item) => {
            const isEditingThisCard = isAdmin && inlineEditId === item.id;
            const displayFields = buildInitialLeftFields(item);
            const photoUrl =
              (Array.isArray(item.images) && item.images[0]) ||
              item.imageUrl ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';

            if (isEditingThisCard) {
              return (
                <form
                  key={item.id}
                  onSubmit={handleSaveInlineEdit}
                  className="bg-white rounded-3xl border-2 border-blue-700 shadow-xl overflow-hidden"
                >
                  {/* Inline Editor Header */}
                  <div className="bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-slate-900 text-white px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                        ✏️ एडिट मोड (बड़नगर के गौरव)
                      </span>
                      <span className="text-xs sm:text-sm font-black text-amber-200">
                        {item.name} — जोड़ें, घटाएं या जानकारी बदलें
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={savingInline}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingInline ? 'सेव हो रहा...' : 'सेव करें'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInlineEditId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>रद्द करें</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                      {/* LEFT SIDE INLINE EDITOR: नाम, क्षेत्र व अन्य ऑप्शन */}
                      <div className="md:col-span-8 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                          <span className="text-xs sm:text-sm font-black text-slate-900">
                            ⬅️ बाईं ओर के ऑप्शन (नाम, क्षेत्र आदि जोड़ें / घटाएं / एडिट करें)
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setEditLeftFields((prev) => [
                                  ...prev,
                                  {
                                    id: `f-${Date.now()}-${prev.length + 1}`,
                                    label: `अतिरिक्त विवरण #${prev.length + 1}`,
                                    value: '',
                                  },
                                ])
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>+ ऑप्शन जोड़ें (बढ़ाएं)</span>
                            </button>
                            <button
                              type="button"
                              disabled={editLeftFields.length <= 1}
                              onClick={() =>
                                setEditLeftFields((prev) =>
                                  prev.length > 1 ? prev.slice(0, -1) : prev
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                            >
                              <MinusCircle className="w-3.5 h-3.5" />
                              <span>- ऑप्शन घटाएं</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {editLeftFields.map((field, idx) => (
                            <div
                              key={field.id}
                              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200"
                            >
                              <div className="sm:w-44 shrink-0">
                                <input
                                  type="text"
                                  value={field.label}
                                  onChange={(e) =>
                                    setEditLeftFields((prev) =>
                                      prev.map((f) =>
                                        f.id === field.id
                                          ? { ...f, label: e.target.value }
                                          : f
                                      )
                                    )
                                  }
                                  placeholder={`ऑप्शन #${idx + 1} नाम`}
                                  className="w-full text-xs font-black text-blue-950 bg-blue-50/70 px-3 py-2 rounded-lg border border-blue-200 focus:outline-none focus:border-blue-600"
                                />
                              </div>

                              <span className="hidden sm:inline font-black text-slate-400">
                                :
                              </span>

                              <div className="flex-1 flex items-center gap-2">
                                <input
                                  type="text"
                                  required={idx === 0}
                                  value={field.value}
                                  onChange={(e) =>
                                    setEditLeftFields((prev) =>
                                      prev.map((f) =>
                                        f.id === field.id
                                          ? { ...f, value: e.target.value }
                                          : f
                                      )
                                    )
                                  }
                                  placeholder={`${field.label || 'विवरण'} लिखें...`}
                                  className="w-full text-xs font-bold text-slate-900 px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-600"
                                />

                                {editLeftFields.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditLeftFields((prev) =>
                                        prev.length > 1
                                          ? prev.filter((f) => f.id !== field.id)
                                          : prev
                                      )
                                    }
                                    className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0 cursor-pointer"
                                    title="यह ऑप्शन घटाएं (हटाएं)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* RIGHT SIDE INLINE EDITOR: व्यक्ति का फोटो */}
                      <div className="md:col-span-4 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-xs font-black text-slate-900">
                          ➡️ दायाँ भाग: व्यक्ति का फोटो बदलें
                        </span>

                        <div
                          onClick={() => editFileInputRef.current?.click()}
                          className="w-40 h-48 sm:w-48 sm:h-56 rounded-2xl border-2 border-dashed border-amber-500 bg-white overflow-hidden flex flex-col items-center justify-center relative group cursor-pointer shadow-xs"
                        >
                          <img
                            src={editPhotoUrl || photoUrl}
                            alt="व्यक्ति का फोटो"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white text-xs font-bold p-2">
                            <ImagePlus className="w-6 h-6 mb-1 text-amber-300" />
                            <span>
                              {uploadingEditPhoto
                                ? 'फोटो अपलोड हो रहा...'
                                : 'नया फोटो लगाने हेतु क्लिक करें'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => editFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>गैलरी से फोटो बदलें</span>
                        </button>
                      </div>
                    </div>

                    {/* BOTTOM INLINE EDITOR: नीचे पूरी जानकारी */}
                    <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200 space-y-2">
                      <label className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-amber-700" />
                        <span>⬇️ नीचे पूरी जानकारी एवं जीवन परिचय एडिट करें :</span>
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={editDetailsText}
                        onChange={(e) => setEditDetailsText(e.target.value)}
                        className="w-full text-xs sm:text-sm p-3 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600 leading-relaxed"
                      />
                    </div>

                    {/* Bottom Save / Delete / Cancel Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => onDeleteGaurav(item.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>यह गौरव कार्ड हटाएं (घटाएं)</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInlineEditId(null)}
                          className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          रद्द करें
                        </button>
                        <button
                          type="submit"
                          disabled={savingInline}
                          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {savingInline ? 'सेव हो रहा है...' : 'बदलाव सेव करें'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={item.id}
                className={`bg-white rounded-3xl border-2 shadow-sm overflow-hidden transition hover:shadow-md ${
                  item.isHidden
                    ? 'border-amber-500 bg-amber-50/20 opacity-85'
                    : 'border-amber-200/90'
                }`}
              >
                {/* Card Top Strip */}
                <div className="bg-gradient-to-r from-slate-900 via-[#1e3a8a] to-indigo-950 text-white px-4 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                      🏆 बड़नगर के गौरव
                    </span>
                    <span className="text-xs font-bold text-amber-200">
                      {item.category}
                    </span>
                    {item.isHidden && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black">
                        <EyeOff className="w-3 h-3" />
                        <span>पब्लिक से हाइड है</span>
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startInlineEdit(item, false)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट करें</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startInlineEdit(item, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black transition cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>+ ऑप्शन जोड़ें</span>
                      </button>
                      {onUpdateGaurav && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGaurav(item.id, { isHidden: !item.isHidden })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black transition cursor-pointer ${
                            item.isHidden
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-white/20 hover:bg-white/30 text-white'
                          }`}
                          title={
                            item.isHidden
                              ? 'पब्लिक के लिए अनहाइड (दिखाएं) करें'
                              : 'पब्लिक से हाइड (छुपाएं) करें'
                          }
                        >
                          {item.isHidden ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>अनहाइड करें</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>हाइड करें</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteGaurav(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>डिलीट / हटाएं</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-3 sm:p-6 space-y-4 sm:space-y-5">
                  {/* TOP SPLIT: LEFT = Name, Field & Dynamic Options | RIGHT = Person's Photo (Fits mobile screen side-by-side without zooming) */}
                  <div className="flex flex-row items-start justify-between gap-2.5 sm:gap-5">
                    {/* LEFT SIDE: नाम, क्षेत्र एवं अन्य ऑप्शन */}
                    <div className="flex-1 min-w-0 bg-slate-50/80 rounded-2xl p-2.5 sm:p-4 border border-slate-200/90 flex flex-col justify-center space-y-2">
                      {displayFields.map((field, fIdx) => (
                        <div
                          key={field.id || fIdx}
                          className={`flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3 pb-1.5 sm:pb-2 ${
                            fIdx < displayFields.length - 1
                              ? 'border-b border-slate-200/80'
                              : ''
                          }`}
                        >
                          <span className="text-[11px] sm:text-xs font-black text-blue-900 sm:w-40 shrink-0">
                            {field.label} :
                          </span>
                          <span
                            className={`break-words ${
                              fIdx === 0
                                ? 'text-sm sm:text-lg font-black text-slate-950 leading-snug'
                                : fIdx === 1
                                ? 'text-[11px] sm:text-sm font-extrabold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-lg inline-block w-fit max-w-full'
                                : 'text-xs sm:text-sm font-bold text-slate-800 leading-snug'
                            }`}
                          >
                            {field.value || '-'}
                          </span>
                        </div>
                      ))}

                      {isAdmin && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => startInlineEdit(item, true)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] sm:text-[11px] font-black cursor-pointer"
                          >
                            <PlusCircle className="w-3 h-3 shrink-0" />
                            <span>+ ऑप्शन जोड़ें</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startInlineEdit(item, false)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[10px] sm:text-[11px] font-black cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3 shrink-0" />
                            <span>एडिट करें</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* RIGHT SIDE: व्यक्ति का फोटो */}
                    <div className="w-28 sm:w-52 shrink-0 flex flex-col items-center justify-center space-y-1.5">
                      <div
                        onClick={() =>
                          setPreviewPhoto({ name: item.name, url: photoUrl })
                        }
                        className="w-28 h-36 sm:w-48 sm:h-56 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-md bg-slate-900 cursor-pointer group relative"
                      >
                        <img
                          src={photoUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span className="absolute bottom-1.5 inset-x-1.5 py-0.5 px-1 rounded-md bg-black/70 text-white text-[9px] sm:text-[10px] font-bold text-center truncate">
                          {item.name}
                        </span>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(item, false)}
                          className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-blue-900 hover:underline cursor-pointer"
                        >
                          <ImagePlus className="w-3 h-3 shrink-0" />
                          <span>फोटो बदलें</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* BOTTOM FULL-WIDTH SECTION: नीचे पूरी जानकारी */}
                  <div className="bg-amber-50/60 rounded-2xl p-4 sm:p-5 border border-amber-200/80 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-amber-700" />
                        <span>संपूर्ण जानकारी एवं जीवन परिचय :</span>
                      </h4>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(item, false)}
                          className="text-[11px] font-black text-blue-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>जानकारी एडिट करें</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                      {item.biographyAndContribution}
                    </p>
                  </div>

                  {/* Direct Link Share Bar for this Gaurav Entry */}
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleShareLink(
                          `gaurav-${item.id}`,
                          `हम बड़नगर वाले — बड़नगर के गौरव: ${item.name} (${item.category})`,
                          getGauravUrl(item.id),
                          item.id
                        )
                      }
                      className={`w-full py-2.5 px-3.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        copiedId === `gaurav-${item.id}`
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-blue-50/90 hover:bg-blue-100 text-[#1e3a8a] border-blue-200'
                      }`}
                    >
                      {copiedId === `gaurav-${item.id}` ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.name} — लिंक कॉपी हो गई!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5 shrink-0 text-[#1e3a8a]" />
                          <span>{item.name} — इस गौरव जानकारी की लिंक शेयर / कॉपी करें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
          <ListSeeMoreBar
            visibleCount={gauravPagination.visibleCount}
            totalCount={gauravPagination.totalCount}
            hasMore={gauravPagination.hasMore}
            canCollapse={gauravPagination.canCollapse}
            remainingCount={gauravPagination.remainingCount}
            step={10}
            itemLabel="गौरव प्रविष्टियाँ"
            onShowMore={gauravPagination.showMore}
            onShowAll={gauravPagination.showAll}
            onShowLess={gauravPagination.showLess}
          />
        </>
      )}

      {/* Lightbox Modal for Right-Side Photo */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-sm font-black text-slate-900">
                {previewPhoto.name}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1 rounded-lg bg-slate-100 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.name}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
