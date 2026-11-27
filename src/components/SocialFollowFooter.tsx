import React, { useState, useEffect } from 'react';
import {
  Settings,
  Check,
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';
import { FooterSocialConfig, FooterSocialLink, SocialPlatformType } from '../types';

export const FOOTER_SOCIAL_SCHEMA_VERSION = 2;

export const DEFAULT_FOOTER_SOCIAL_CONFIG: FooterSocialConfig = {
  schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
  heading: 'सभी सोशल मीडिया पर फॉलो करें',
  subtext: 'लोगो पर क्लिक करते ही "हम बड़नगर वाले" का संबंधित आधिकारिक पेज, ग्रुप या चैनल खुलेगा',
  links: [
    {
      id: 'soc-fb-page',
      platform: 'facebook',
      label: 'FB पेज',
      accountName: 'फेसबुक पेज — हम बड़नगर वाले',
      url: 'https://www.facebook.com/humbarnagarwale',
      enabled: true,
      order: 1,
    },
    {
      id: 'soc-fb-group-1',
      platform: 'facebook',
      label: 'FB ग्रुप 1',
      accountName: 'फेसबुक ग्रुप 1 — हम बड़नगर वाले',
      url: 'https://www.facebook.com/groups/humbarnagarwale',
      enabled: true,
      order: 2,
    },
    {
      id: 'soc-fb-group-2',
      platform: 'facebook',
      label: 'FB ग्रुप 2',
      accountName: 'फेसबुक ग्रुप 2 — हम बड़नगर वाले',
      url: 'https://www.facebook.com/share/g/Cp7M7dnn52MVJdkp/',
      enabled: true,
      order: 3,
    },
    {
      id: 'soc-instagram',
      platform: 'instagram',
      label: 'Instagram',
      accountName: 'इंस्टाग्राम — @humbarnagarwale',
      url: 'https://www.instagram.com/humbarnagarwale',
      enabled: true,
      order: 4,
    },
    {
      id: 'soc-whatsapp',
      platform: 'whatsapp',
      label: 'चैनल',
      accountName: 'व्हाट्सएप चैनल — हम बड़नगर वाले',
      url: 'https://whatsapp.com/channel/0029Va5p6DR8qJ02kyH8Jz1s',
      enabled: true,
      order: 5,
    },
    {
      id: 'soc-youtube',
      platform: 'youtube',
      label: 'YouTube',
      accountName: 'यूट्यूब चैनल — @humbarnagarwale',
      url: 'https://youtube.com/@humbarnagarwale?sub_confirmation=1',
      enabled: true,
      order: 6,
    },
    {
      id: 'soc-twitter',
      platform: 'twitter',
      label: 'X',
      accountName: 'X (Twitter) — @humbarnagarwale',
      url: 'https://x.com/humbarnagarwale',
      enabled: true,
      order: 7,
    },
    {
      id: 'soc-threads',
      platform: 'threads',
      label: 'Threads',
      accountName: 'थ्रेड्स — @humbarnagarwale',
      url: 'https://www.threads.net/@humbarnagarwale',
      enabled: true,
      order: 8,
    },
  ],
  updatedAt: '2026-11-22T00:00:00.000Z',
  updatedBy: 'सुपर एडमिन',
};

export const PLATFORM_META: Record<
  SocialPlatformType,
  {
    name: string;
    bgClass: string;
    borderClass: string;
    placeholderUrl: string;
    renderIcon: (className?: string) => React.ReactNode;
  }
> = {
  facebook: {
    name: 'Facebook (फेसबुक)',
    bgClass: 'bg-[#1877F2] hover:bg-[#166fe5] text-white shadow-blue-900/30',
    borderClass: 'border-[#1877F2]/50',
    placeholderUrl: 'https://www.facebook.com/HumBarnagarWale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
      </svg>
    ),
  },
  whatsapp: {
    name: 'WhatsApp (व्हाट्सएप)',
    bgClass: 'bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-emerald-900/30',
    borderClass: 'border-[#25D366]/50',
    placeholderUrl: 'https://wa.me/919999900001',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.031 2c-5.516 0-9.999 4.486-9.999 10.002 0 1.766.461 3.489 1.338 5.009L2 22l5.125-1.344c1.474.803 3.133 1.227 4.902 1.227h.004c5.515 0 9.999-4.486 9.999-10.002 0-2.672-1.04-5.184-2.929-7.073C17.213 3.04 14.702 2 12.031 2zm5.828 14.294c-.245.691-1.425 1.321-1.979 1.404-.507.076-1.148.108-1.855-.116-.429-.136-.98-.318-1.688-.624-2.971-1.283-4.911-4.274-5.059-4.472-.149-.197-1.209-1.608-1.209-3.068 0-1.46.765-2.177 1.037-2.474.272-.296.593-.371.791-.371.198 0 .396.002.569.01.183.009.427-.069.668.511.247.593.84 2.05.914 2.198.074.148.124.321.025.519-.099.198-.148.321-.296.494-.148.173-.312.387-.445.519-.148.148-.303.309-.13.606.173.296.768 1.268 1.65 2.054 1.134 1.011 2.09 1.325 2.386 1.473.297.148.47.123.643-.074.173-.198.741-.865.939-1.161.198-.297.396-.247.668-.148.272.099 1.73.816 2.026.964.297.148.494.222.569.346.074.124.074.716-.171 1.407z" />
      </svg>
    ),
  },
  instagram: {
    name: 'Instagram (इंस्टाग्राम)',
    bgClass: 'bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-95 text-white shadow-pink-900/30',
    borderClass: 'border-pink-500/50',
    placeholderUrl: 'https://www.instagram.com/hum_barnagar_wale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    ),
  },
  youtube: {
    name: 'YouTube (यूट्यूब)',
    bgClass: 'bg-[#FF0000] hover:bg-[#d90000] text-white shadow-red-900/30',
    borderClass: 'border-[#FF0000]/50',
    placeholderUrl: 'https://www.youtube.com/@HumBarnagarWale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  twitter: {
    name: 'X / Twitter (एक्स)',
    bgClass: 'bg-slate-950 hover:bg-black text-white border border-slate-600 shadow-slate-950/30',
    borderClass: 'border-slate-600',
    placeholderUrl: 'https://x.com/humbarnagarwale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  threads: {
    name: 'Threads (थ्रेड्स)',
    bgClass: 'bg-neutral-900 hover:bg-black text-white border border-neutral-600 shadow-black/30',
    borderClass: 'border-neutral-600',
    placeholderUrl: 'https://www.threads.net/@humbarnagarwale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
      </svg>
    ),
  },
  telegram: {
    name: 'Telegram (टेलीग्राम)',
    bgClass: 'bg-[#0088cc] hover:bg-[#0077b5] text-white shadow-sky-900/30',
    borderClass: 'border-[#0088cc]/50',
    placeholderUrl: 'https://t.me/HumBarnagarWale',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    ),
  },
  website: {
    name: 'Website / अन्य लिंक',
    bgClass: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-900/30',
    borderClass: 'border-amber-500/50',
    placeholderUrl: 'https://humbarnagarwale.ai.studio',
    renderIcon: (className = 'w-4 h-4') => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
};

interface AdminSocialLinksEditorProps {
  config: FooterSocialConfig;
  onSaveConfig: (newConfig: FooterSocialConfig) => Promise<void> | void;
  onClose?: () => void;
  isModal?: boolean;
}

export const AdminSocialLinksEditor: React.FC<AdminSocialLinksEditorProps> = ({
  config,
  onSaveConfig,
  onClose,
  isModal = false,
}) => {
  const [heading, setHeading] = useState(config.heading || 'सभी सोशल मीडिया पर फॉलो करें');
  const [subtext, setSubtext] = useState(config.subtext || '');
  const [links, setLinks] = useState<FooterSocialLink[]>(() =>
    [...(config.links || DEFAULT_FOOTER_SOCIAL_CONFIG.links)].sort((a, b) => a.order - b.order)
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setHeading(config.heading || 'सभी सोशल मीडिया पर फॉलो करें');
    setSubtext(config.subtext || '');
    setLinks([...(config.links || DEFAULT_FOOTER_SOCIAL_CONFIG.links)].sort((a, b) => a.order - b.order));
  }, [config]);

  const handleMoveLink = (idx: number, direction: 'UP' | 'DOWN') => {
    const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    const copy = [...links];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    setLinks(copy.map((item, i) => ({ ...item, order: i + 1 })));
  };

  const handleUpdateField = (
    id: string,
    field: keyof FooterSocialLink,
    value: string | boolean | number
  ) => {
    setLinks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        if (field === 'platform') {
          const meta = PLATFORM_META[value as SocialPlatformType] || PLATFORM_META.website;
          updated.label = meta.name.split(' (')[0];
        }
        return updated;
      })
    );
  };

  const handleAddPlatform = () => {
    const newItem: FooterSocialLink = {
      id: `soc-${Date.now()}`,
      platform: 'facebook',
      label: 'Facebook',
      accountName: 'हम बड़नगर वाले (Hum Barnagar Wale)',
      url: 'https://www.facebook.com/',
      enabled: true,
      order: links.length + 1,
    };
    setLinks((prev) => [...prev, newItem]);
  };

  const handleDeletePlatform = (id: string) => {
    if (links.length <= 1) return;
    setLinks((prev) => prev.filter((item) => item.id !== id).map((item, i) => ({ ...item, order: i + 1 })));
  };

  const handleResetDefault = () => {
    setHeading(DEFAULT_FOOTER_SOCIAL_CONFIG.heading);
    setSubtext(DEFAULT_FOOTER_SOCIAL_CONFIG.subtext || '');
    setLinks(DEFAULT_FOOTER_SOCIAL_CONFIG.links.map((l) => ({ ...l })));
    setStatusMsg({ type: 'success', text: 'डिफ़ॉल्ट सोशल मीडिया सेटिंग्स लोड की गईं। सहेजने के लिए "परिवर्तन सहेजें" दबाएं।' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const normalizedLinks = links.map((l, idx) => {
        let cleanUrl = (l.url || '').trim();
        if (cleanUrl && !/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('mailto:') && !cleanUrl.startsWith('tel:')) {
          cleanUrl = `https://${cleanUrl}`;
        }
        return {
          ...l,
          label: (l.label || PLATFORM_META[l.platform]?.name.split(' (')[0] || 'Social').trim(),
          accountName: (l.accountName || 'हम बड़नगर वाले').trim(),
          url: cleanUrl,
          order: idx + 1,
        };
      });
      const updatedConfig: FooterSocialConfig = {
        schemaVersion: FOOTER_SOCIAL_SCHEMA_VERSION,
        heading: heading.trim() || 'सभी सोशल मीडिया पर फॉलो करें',
        subtext: subtext.trim(),
        links: normalizedLinks,
        isCustomized: true,
        updatedAt: new Date().toISOString(),
        updatedBy: 'सुपर एडमिन',
      };
      await onSaveConfig(updatedConfig);
      setStatusMsg({
        type: 'success',
        text: 'फुटर के सोशल मीडिया फॉलो लिंक्स और क्रम सफलतापूर्वक सुरक्षित कर दिए गए हैं!',
      });
      if (isModal && onClose) {
        setTimeout(() => onClose(), 900);
      }
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'सोशल मीडिया लिंक्स सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white text-slate-900 rounded-2xl border-2 border-indigo-500 p-4 sm:p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-black uppercase">
            <Settings className="w-3 h-3" />
            एडमिन नियंत्रण — फुटर सोशल मीडिया सेटिंग्स
          </span>
          <h3 className="text-sm sm:text-base font-black text-slate-900 mt-1">
            &quot;हम बड़नगर वाले&quot; — फुटर सोशल मीडिया फॉलो आइकन व अकाउंट लिंक प्रबंधन
          </h3>
          <p className="text-xs text-slate-500">
            फुटर में &quot;हम बड़नगर वाले&quot; के नीचे दिखने वाले सभी सोशल मीडिया आइकन (आड़े क्रम में), उनके अकाउंट नाम और URL यहाँ से एडजस्ट व एडिट करें।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            title="डिफ़ॉल्ट सेटिंग्स रीसेट करें"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>डिफ़ॉल्ट</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Heading customization */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>
          <label className="block text-[11px] font-black text-slate-700 mb-1">
            फुटर फॉलो शीर्षक (Heading Text) *
          </label>
          <input
            type="text"
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="सभी सोशल मीडिया पर फॉलो करें"
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-bold focus:outline-none focus:border-indigo-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-black text-slate-700 mb-1">
            सहायक पंक्ति (Subtext — वैकल्पिक)
          </label>
          <input
            type="text"
            value={subtext}
            onChange={(e) => setSubtext(e.target.value)}
            placeholder='लोगो पर क्लिक कर "हम बड़नगर वाले" के अकाउंट से जुड़ें'
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Social Media Links List */}
      <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-800">
            सोशल मीडिया प्लेटफॉर्म्स एवं उनके आधिकारिक URL ({links.length})
          </span>
          <button
            type="button"
            onClick={handleAddPlatform}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ नया सोशल लिंक जोड़ें</span>
          </button>
        </div>

        {links.map((item, idx) => {
          const meta = PLATFORM_META[item.platform] || PLATFORM_META.website;
          return (
            <div
              key={item.id}
              className={`p-3 rounded-xl border transition space-y-2.5 ${
                item.enabled
                  ? 'bg-white border-slate-200 shadow-2xs'
                  : 'bg-slate-50 border-slate-200 opacity-65'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.bgClass}`}
                  >
                    {meta.renderIcon('w-4 h-4')}
                  </span>
                  <select
                    value={item.platform}
                    onChange={(e) =>
                      handleUpdateField(item.id, 'platform', e.target.value as SocialPlatformType)
                    }
                    className="text-xs font-black bg-slate-100 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-indigo-600 cursor-pointer"
                  >
                    {(Object.keys(PLATFORM_META) as SocialPlatformType[]).map((key) => (
                      <option key={key} value={key}>
                        {PLATFORM_META[key].name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-mono text-slate-400">क्रम #{idx + 1}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUpdateField(item.id, 'enabled', !item.enabled)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      item.enabled
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                    title={item.enabled ? 'फुटर में दिख रहा है (छुपाने के लिए क्लिक करें)' : 'फुटर में छुपा है (दिखाने के लिए क्लिक करें)'}
                  >
                    {item.enabled ? (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>सक्रिय</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>निष्क्रिय</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveLink(idx, 'UP')}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 text-slate-700 cursor-pointer"
                    title="आगे (बाएं) खिसकाएं"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === links.length - 1}
                    onClick={() => handleMoveLink(idx, 'DOWN')}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 text-slate-700 cursor-pointer"
                    title="पीछे (दाएं) खिसकाएं"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePlatform(item.id)}
                    disabled={links.length <= 1}
                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 disabled:opacity-30 cursor-pointer"
                    title="हटाएं"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    बटन नाम (Label)
                  </label>
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => handleUpdateField(item.id, 'label', e.target.value)}
                    placeholder="Facebook / Instagram"
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    हम बड़नगर वाले अकाउंट का नाम
                  </label>
                  <input
                    type="text"
                    value={item.accountName}
                    onChange={(e) => handleUpdateField(item.id, 'accountName', e.target.value)}
                    placeholder="हम बड़नगर वाले (Hum Barnagar Wale)"
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    अकाउंट URL लिंक (क्लिक करने पर यही खुलेगा) *
                  </label>
                  <input
                    type="text"
                    value={item.url}
                    onChange={(e) => handleUpdateField(item.id, 'url', e.target.value)}
                    placeholder={meta.placeholderUrl}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 text-slate-900 font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            बंद करें
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'सहेजा जा रहा है...' : 'सोशल मीडिया लिंक्स सहेजें'}</span>
        </button>
      </div>
    </form>
  );
};

interface SocialFollowFooterProps {
  config: FooterSocialConfig;
  isAdmin?: boolean;
  onSaveConfig: (newConfig: FooterSocialConfig) => Promise<void> | void;
}

export const SocialFollowFooter: React.FC<SocialFollowFooterProps> = ({
  config,
  isAdmin = false,
  onSaveConfig,
}) => {
  const [showEditModal, setShowEditModal] = useState(false);

  const activeLinks = (config?.links || DEFAULT_FOOTER_SOCIAL_CONFIG.links)
    .filter((l) => l.enabled && l.url && l.url.trim().length > 0)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="pt-2.5 space-y-2">
      {/* "सभी सोशल मीडिया पर फॉलो करें" Label + Admin Adjust/Edit Trigger */}
      <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
        <span className="text-[11px] font-extrabold text-amber-400 tracking-wide flex items-center gap-1.5">
          <span>📢 {config?.heading || 'सभी सोशल मीडिया पर फॉलो करें'}:</span>
        </span>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 text-white text-[10px] font-bold border border-indigo-400/40 shadow-2xs transition cursor-pointer"
            title="एडमिन: सोशल मीडिया के लोगो, क्रम और अकाउंट लिंक अपने हिसाब से एडजस्ट व एडिट करें"
          >
            <Settings className="w-3 h-3" />
            <span>एडमिन: सोशल लिंक एडजस्ट/एडिट करें</span>
          </button>
        )}
      </div>

      {/* Horizontal Row of Branded Social Media Logos — link stays inside each logo icon, with clear sub-tag for FB Page, FB Group 1, FB Group 2, etc. */}
      <div className="flex flex-wrap items-start justify-center md:justify-start gap-2.5 sm:gap-3">
        {activeLinks.map((item) => {
          const meta = PLATFORM_META[item.platform] || PLATFORM_META.website;
          const isFbGroup =
            item.platform === 'facebook' &&
            (/group|share\/g\//i.test(item.url) || /ग्रुप|group/i.test(`${item.label} ${item.accountName}`));
          const isFbPage = item.platform === 'facebook' && !isFbGroup;
          const badgeText = (() => {
            if (isFbPage) return 'पेज';
            if (isFbGroup) {
              const numMatch = `${item.label} ${item.accountName}`.match(/[123456789०-९]/);
              return numMatch ? `ग्रुप ${numMatch[0]}` : 'ग्रुप';
            }
            if (item.platform === 'whatsapp' && /channel/i.test(item.url)) {
              return 'चैनल';
            }
            return item.label || meta.name.split(' (')[0];
          })();

          const iconTileClass = isFbGroup
            ? 'bg-gradient-to-br from-[#1877F2] to-[#0f52ba] hover:from-[#166fe5] hover:to-[#0c4299] text-white ring-1 ring-sky-300/45 shadow-blue-950/40'
            : meta.bgClass;

          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              title={item.accountName || item.label}
              aria-label={`${item.accountName || item.label}`}
              className="group flex flex-col items-center gap-1 w-[56px] transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none"
            >
              <span
                className={`relative w-11 h-11 rounded-2xl flex items-center justify-center shadow-md transition-all duration-200 group-hover:scale-105 group-hover:shadow-lg ${iconTileClass}`}
              >
                {meta.renderIcon('w-5 h-5')}
                {isFbGroup && (
                  <span
                    className="absolute -top-1.5 -right-1.5 px-1.5 py-[1px] rounded-full bg-amber-400 text-slate-950 text-[8px] font-black leading-tight shadow-xs border border-slate-900/80"
                    aria-hidden="true"
                  >
                    {badgeText}
                  </span>
                )}
                {isFbPage && (
                  <span
                    className="absolute -top-1.5 -right-1.5 px-1.5 py-[1px] rounded-full bg-emerald-400 text-slate-950 text-[8px] font-black leading-tight shadow-xs border border-slate-900/80"
                    aria-hidden="true"
                  >
                    पेज
                  </span>
                )}
              </span>
              <span className="text-[10px] font-bold text-slate-200 group-hover:text-amber-300 transition-colors leading-tight text-center truncate w-full">
                {item.platform === 'facebook'
                  ? isFbPage
                    ? 'FB पेज'
                    : `FB ${badgeText}`
                  : item.platform === 'whatsapp'
                  ? 'WhatsApp'
                  : badgeText}
              </span>
            </a>
          );
        })}
      </div>

      {config?.subtext && (
        <p className="text-[10px] text-slate-400 text-center md:text-left">
          {config.subtext}
        </p>
      )}

      {/* Admin Modal to adjust & edit Social Media Logos and URLs directly from Footer */}
      {showEditModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-3xl my-auto">
            <AdminSocialLinksEditor
              config={config}
              onSaveConfig={onSaveConfig}
              onClose={() => setShowEditModal(false)}
              isModal={true}
            />
          </div>
        </div>
      )}
    </div>
  );
};
