import React, { useState, useRef } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  MapPin,
  Clock,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Search,
  Lock,
  ShieldCheck,
  Building2,
  ImagePlus,
  ChevronLeft,
  ChevronRight,
  X,
  Images,
  Share2,
  Check,
  Link2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { FamousTemple } from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

interface FamousTemplesViewProps {
  temples: FamousTemple[];
  isAdmin: boolean;
  onAddTemple: (data: Omit<FamousTemple, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateTemple?: (id: string, data: Partial<FamousTemple>) => Promise<void>;
  onDeleteTemple: (id: string) => Promise<void>;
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
          resolve(canvas.toDataURL('image/jpeg', 0.8));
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

export const FamousTemplesView: React.FC<FamousTemplesViewProps> = ({
  temples,
  isAdmin,
  onAddTemple,
  onUpdateTemple,
  onDeleteTemple,
  selectedItemId,
  onSelectItem,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTempleId, setEditingTempleId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [activePhotoIndexMap, setActivePhotoIndexMap] = useState<Record<string, number>>({});
  const [lightboxState, setLightboxState] = useState<{ title: string; images: string[]; index: number } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const PUBLIC_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const sectionUrl = `${PUBLIC_ORIGIN}/famous/temples`;

  const getTempleUrl = (templeId: string) =>
    `${PUBLIC_ORIGIN}/famous/temples/${encodeURIComponent(templeId)}`;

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

  // Form state
  const [templeForm, setTempleForm] = useState({
    name: '',
    deity: '',
    historyAndSignificance: '',
    timing: 'प्रातः 06:00 से रात्रि 09:30',
    address: '',
    specialFestivals: '',
    imageUrl: '',
    images: [] as string[],
    mapLocation: '',
  });

  const getTempleImages = (temple: FamousTemple): string[] => {
    if (Array.isArray(temple.images) && temple.images.length > 0) {
      return temple.images.filter(Boolean);
    }
    if (temple.imageUrl && temple.imageUrl.trim()) {
      return [temple.imageUrl.trim()];
    }
    return [];
  };

  const openAddModal = () => {
    setEditingTempleId(null);
    setUrlInput('');
    setTempleForm({
      name: '',
      deity: '',
      historyAndSignificance: '',
      timing: 'प्रातः 06:00 से रात्रि 09:30',
      address: '',
      specialFestivals: '',
      imageUrl: '',
      images: [],
      mapLocation: '',
    });
    setShowAddModal(true);
  };

  const openEditModal = (temple: FamousTemple) => {
    const existingImages = getTempleImages(temple);
    setEditingTempleId(temple.id);
    setUrlInput('');
    setTempleForm({
      name: temple.name,
      deity: temple.deity,
      historyAndSignificance: temple.historyAndSignificance,
      timing: temple.timing,
      address: temple.address,
      specialFestivals: temple.specialFestivals || '',
      imageUrl: existingImages[0] || temple.imageUrl || '',
      images: existingImages,
      mapLocation: temple.mapLocation || '',
    });
    setShowAddModal(true);
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const added: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        if (dataUrl) added.push(dataUrl);
      }
      if (added.length > 0) {
        setTempleForm((prev) => {
          const updated = [...prev.images, ...added];
          return {
            ...prev,
            images: updated,
            imageUrl: updated[0] || '',
          };
        });
      }
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrlPhoto = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setTempleForm((prev) => {
      const updated = [...prev.images, trimmed];
      return {
        ...prev,
        images: updated,
        imageUrl: updated[0] || '',
      };
    });
    setUrlInput('');
  };

  const handleRemovePhoto = (idx: number) => {
    setTempleForm((prev) => {
      const updated = prev.images.filter((_, i) => i !== idx);
      return {
        ...prev,
        images: updated,
        imageUrl: updated[0] || '',
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templeForm.name || !templeForm.deity || !templeForm.address) return;
    setSubmitting(true);
    try {
      const finalImages = [...templeForm.images];
      if (urlInput.trim()) {
        finalImages.push(urlInput.trim());
      }
      const payload = {
        ...templeForm,
        images: finalImages,
        imageUrl: finalImages[0] || templeForm.imageUrl || '',
      };
      if (editingTempleId && onUpdateTemple) {
        await onUpdateTemple(editingTempleId, payload);
      } else {
        await onAddTemple(payload);
      }
      setShowAddModal(false);
      setEditingTempleId(null);
      setUrlInput('');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTempleObj = selectedItemId
    ? temples.find((t) => t.id === selectedItemId)
    : undefined;

  const filteredTemples = (selectedTempleObj ? [selectedTempleObj] : temples)
    .filter((t) => {
      if (!isAdmin && t.isHidden) return false;
      if (selectedTempleObj) return t.id === selectedTempleObj.id;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.deity.toLowerCase().includes(q) ||
        t.address.toLowerCase().includes(q) ||
        t.historyAndSignificance.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (selectedItemId) {
        if (a.id === selectedItemId) return -1;
        if (b.id === selectedItemId) return 1;
      }
      return 0;
    });

  const templePagination = useListPagination(filteredTemples, {
    initialCount: 10,
    step: 10,
    resetKey: `${searchQuery}|${selectedItemId || ''}`,
  });

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('temples', {
    title: 'बड़नगर के प्रसिद्ध मंदिर',
    subtitle:
      'हमारे ऐतिहासिक बड़नगर के अति प्राचीन देवालय, स्वयंभू शिवलिंग, सिद्ध गणेश पीठ एवं पौराणिक आस्था केंद्रों की आधिकारिक सूची।',
    badgeText: 'बड़नगर पौराणिक धरोहर · आस्था व दर्शन केंद्र',
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative rounded-2xl bg-gradient-to-r from-amber-700 via-orange-800 to-amber-900 text-white p-5 md:p-6 shadow-sm overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
              <span className="font-bold text-amber-300">{headerBadge}</span>
            </div>
            <h1 className="text-xl md:text-3xl font-black tracking-tight leading-tight">
              {headerTitle}
            </h1>
            <p className="text-xs md:text-sm text-amber-100/90 leading-relaxed">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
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
                  'section-temples',
                  `हम बड़नगर वाले — ${headerTitle}`,
                  sectionUrl,
                  undefined
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold shrink-0 cursor-pointer transition"
            >
              {copiedId === 'section-temples' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>मंदिर सेक्शन लिंक कॉपी हुई!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>प्रसिद्ध मंदिर सेक्शन लिंक शेयर करें</span>
                </>
              )}
            </button>
          </div>
        </div>
        {isAdmin && isEditingHeader && (
          <div className="relative z-10">
            <InlineSectionHeaderEditor
              initialTitle={headerTitle}
              initialSubtitle={headerSubtitle}
              initialBadgeText={headerBadge}
              hasBadge={true}
              onSave={saveHeader}
              onCancel={() => setIsEditingHeader(false)}
            />
          </div>
        )}
        <div className="absolute right-4 bottom-2 text-white/10 select-none pointer-events-none font-black text-8xl">
          ॐ
        </div>
      </div>

      {/* Selected Temple Direct Link Banner */}
      {selectedTempleObj && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
            <Link2 className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              सीधी लिंक से खोला गया मंदिर: <strong>{selectedTempleObj.name}</strong>
            </span>
          </div>
          {onSelectItem && (
            <button
              type="button"
              onClick={() => onSelectItem(undefined)}
              className="px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer"
            >
              सभी मंदिर देखें
            </button>
          )}
        </div>
      )}

      {/* Admin Privilege Banner & Trigger */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          )}
          <span>
            {isAdmin ? (
              <strong className="text-emerald-800">
                सुपर एडमिन मोड सक्रिय: आप नए मंदिर (एक से अधिक फोटो सहित) जोड़ सकते हैं एवं मौजूदा मंदिरों की जानकारी संपादित/हटा सकते हैं।
              </strong>
            ) : (
              <span>
                <strong>प्रामाणिक सूची:</strong> यह सेक्शन बड़नगर की गौरवशाली आस्था व इतिहास की प्रामाणिकता हेतु <strong>केवल अधिकृत एडमिन</strong> द्वारा प्रविष्ट व सत्यापित किया जाता है।
              </span>
            )}
          </span>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="px-3.5 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-xs whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>नया मंदिर जोड़ें (Admin)</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="मंदिर के नाम, आराध्य देवता (उदा. शिव, राम, गणेश) अथवा स्थान से खोजें..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600 bg-white"
        />
      </div>

      {/* Temples List / Empty State */}
      {filteredTemples.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 bg-amber-50 text-amber-700 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
            <Building2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">वर्तमान में कोई मंदिर प्रविष्टि उपलब्ध नहीं है</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              यह सूची अधिकृत एडमिन द्वारा भरी जाती है। ऊपर दिए गए &apos;नया मंदिर जोड़ें (Admin)&apos; विकल्प से बड़नगर के प्रमुख मंदिरों की जानकारी दर्ज की जा सकती है।
            </p>
          </div>
          {isAdmin && (
            <div className="pt-2">
              <button
                onClick={openAddModal}
                className="px-4 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs transition shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>प्रथम मंदिर जोड़ें (Admin Action)</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templePagination.visibleItems.map((temple) => {
            const images = getTempleImages(temple);
            const currentIdx = Math.min(activePhotoIndexMap[temple.id] || 0, Math.max(0, images.length - 1));
            const currentImage = images[currentIdx];

            return (
              <div
                key={temple.id}
                className={`bg-white rounded-2xl border shadow-2xs overflow-hidden flex flex-col justify-between transition group ${
                  temple.isHidden
                    ? 'border-amber-400 bg-amber-50/30 opacity-85'
                    : 'border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="space-y-3">
                  {currentImage && (
                    <div className="space-y-1.5">
                      <div className="h-52 w-full overflow-hidden bg-slate-100 relative">
                        <img
                          src={currentImage}
                          alt={`${temple.name} - फोटो ${currentIdx + 1}`}
                          onClick={() => setLightboxState({ title: temple.name, images, index: currentIdx })}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <div className="absolute bottom-2 left-2 bg-black/65 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded">
                          {temple.deity}
                        </div>

                        {images.length > 1 && (
                          <>
                            <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Images className="w-3 h-3 text-amber-300" />
                              <span>
                                {currentIdx + 1} / {images.length} फोटो
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoIndexMap((prev) => ({
                                  ...prev,
                                  [temple.id]: (currentIdx - 1 + images.length) % images.length,
                                }));
                              }}
                              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                              title="पिछली फोटो"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoIndexMap((prev) => ({
                                  ...prev,
                                  [temple.id]: (currentIdx + 1) % images.length,
                                }));
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                              title="अगली फोटो"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>

                      {/* Thumbnail gallery bar when multiple images exist */}
                      {images.length > 1 && (
                        <div className="px-3 pt-1 flex items-center gap-1.5 overflow-x-auto">
                          {images.map((imgUrl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setActivePhotoIndexMap((prev) => ({
                                  ...prev,
                                  [temple.id]: idx,
                                }))
                              }
                              className={`w-12 h-10 rounded-lg overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                                idx === currentIdx
                                  ? 'border-amber-600 ring-1 ring-amber-500'
                                  : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                            >
                              <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition">
                            {temple.name}
                          </h3>
                          {temple.isHidden && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black">
                              <EyeOff className="w-3 h-3" />
                              <span>पब्लिक से हाइड है</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-amber-700">{temple.deity}</p>
                      </div>
                      {isAdmin && (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(temple)}
                            className="text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>एडिट</span>
                          </button>
                          {onUpdateTemple && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTemple(temple.id, { isHidden: !temple.isHidden })
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                                temple.isHidden
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                              }`}
                              title={
                                temple.isHidden
                                  ? 'पब्लिक के लिए अनहाइड (दिखाएं) करें'
                                  : 'पब्लिक से हाइड (छुपाएं) करें'
                              }
                            >
                              {temple.isHidden ? (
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
                            onClick={() => onDeleteTemple(temple.id)}
                            className="text-red-600 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                            title="डिलीट / हटाएं (Admin)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>डिलीट</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {temple.historyAndSignificance}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="font-medium text-slate-700">दर्शन समय:</span>
                        <span className="text-slate-600">{temple.timing}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-medium text-slate-700">स्थान / पता:</span>
                        <span className="text-slate-600">{temple.address}</span>
                      </div>

                      {temple.specialFestivals && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="font-medium text-slate-700">प्रमुख उत्सव:</span>
                          <span className="text-slate-600">{temple.specialFestivals}</span>
                        </div>
                      )}
                    </div>

                    {/* Direct Link Share Bar for this Temple Entry */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleShareLink(
                            `temple-${temple.id}`,
                            `हम बड़नगर वाले — प्रसिद्ध मंदिर: ${temple.name}`,
                            getTempleUrl(temple.id),
                            temple.id
                          )
                        }
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                          copiedId === `temple-${temple.id}`
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200'
                        }`}
                      >
                        {copiedId === `temple-${temple.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>इस मंदिर की लिंक कॉपी हो गई!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                            <span>इस मंदिर की सीधी लिंक शेयर / कॉपी करें</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <ListSeeMoreBar
          totalCount={templePagination.totalCount}
          visibleCount={templePagination.visibleCount}
          remainingCount={templePagination.remainingCount}
          hasMore={templePagination.hasMore}
          canCollapse={templePagination.canCollapse}
          step={templePagination.step}
          itemLabel="मंदिर"
          onShowMore={templePagination.showMore}
          onShowAll={templePagination.showAll}
          onShowLess={templePagination.showLess}
        />
        </>
      )}

      {/* Lightbox Modal for viewing full photos */}
      {lightboxState && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxState(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-950 text-white border-b border-slate-800">
              <div className="text-xs font-bold">
                {lightboxState.title} ({lightboxState.index + 1} / {lightboxState.images.length})
              </div>
              <button
                type="button"
                onClick={() => setLightboxState(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative h-[65vh] bg-black flex items-center justify-center">
              <img
                src={lightboxState.images[lightboxState.index]}
                alt={lightboxState.title}
                className="max-h-full max-w-full object-contain"
              />
              {lightboxState.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.images.length) % prev.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index + 1) % prev.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Creation / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                {editingTempleId ? 'मंदिर विवरण व फोटो संपादित करें (Admin)' : 'नया प्रसिद्ध मंदिर जोड़ें (Admin)'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मंदिर का नाम *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. श्री तिलभांडेश्वर महादेव मंदिर"
                  value={templeForm.name}
                  onChange={(e) => setTempleForm({ ...templeForm, name: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">आराध्य देवता / विग्रह *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. भगवान शिव (स्वयंभू शिवलिंग)"
                  value={templeForm.deity}
                  onChange={(e) => setTempleForm({ ...templeForm, deity: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">स्थान / पता *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. किला मैदान के समीप, बड़नगर"
                  value={templeForm.address}
                  onChange={(e) => setTempleForm({ ...templeForm, address: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दर्शन / आरती समय</label>
                  <input
                    type="text"
                    placeholder="उदा. सुबह 6 से रात्रि 9"
                    value={templeForm.timing}
                    onChange={(e) => setTempleForm({ ...templeForm, timing: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रमुख उत्सव / पर्व</label>
                  <input
                    type="text"
                    placeholder="उदा. महाशिवरात्रि, सावन मेला"
                    value={templeForm.specialFestivals}
                    onChange={(e) => setTempleForm({ ...templeForm, specialFestivals: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">इतिहास, महत्ता एवं मान्यता *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="मंदिर की ऐतिहासिक पृष्ठभूमि, चमत्कार एवं पौराणिक महत्व लिखें..."
                  value={templeForm.historyAndSignificance}
                  onChange={(e) => setTempleForm({ ...templeForm, historyAndSignificance: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              {/* Multiple Photos Upload & URL Manager */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-amber-700" />
                    <span>मंदिर की फोटो गैलरी (एक या कई फोटो जोड़ें)</span>
                  </label>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                    {templeForm.images.length} फोटो चयनित
                  </span>
                </div>

                {/* Device Multi-File Upload Button */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFilesSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhotos}
                    className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-amber-400 bg-white hover:bg-amber-50 text-amber-900 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-amber-700" />
                    <span>
                      {uploadingPhotos
                        ? 'फोटो प्रोसेस हो रहे हैं...'
                        : 'गैलरी / डिवाइस से कई फोटो चुनें (Multiple Photos)'}
                    </span>
                  </button>
                </div>

                {/* Optional Photo URL Input */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="अथवा फोटो URL पेस्ट करें (https://...)"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 text-xs p-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrlPhoto}
                    className="px-3 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + फोटो जोड़ें
                  </button>
                </div>

                {/* Preview of Added Photos */}
                {templeForm.images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                    {templeForm.images.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-xl overflow-hidden border border-amber-300 bg-white h-20"
                      >
                        <img src={img} alt={`फोटो ${idx + 1}`} className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-amber-800/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            मुख्य फोटो
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-bold shadow-xs cursor-pointer"
                          title="यह फोटो हटाएं"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingPhotos}
                  className="flex-1 py-2 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  {submitting ? 'सहेज रहे हैं...' : editingTempleId ? 'बदलाव सहेजें' : 'मंदिर प्रकाशित करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
