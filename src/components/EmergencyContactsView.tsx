import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  PhoneCall,
  Shield,
  Hospital,
  Flame,
  Building,
  Zap,
  MapPin,
  Clock,
  Phone,
  Search,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  Send,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Bot,
  AlertCircle,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { ImportantContact } from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

interface EmergencyContactsViewProps {
  contacts: ImportantContact[];
  isAdmin?: boolean;
  onAddContact?: (contact: Omit<ImportantContact, 'id' | 'lastVerifiedAt'>) => Promise<void>;
  onUpdateContact?: (id: string, contact: Partial<ImportantContact>) => Promise<void>;
  onDeleteContact?: (id: string) => Promise<void>;
}

export const EmergencyContactsView: React.FC<EmergencyContactsViewProps> = ({
  contacts,
  isAdmin = false,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [contactForm, setContactForm] = useState({
    organizationName: '',
    department: '',
    category: 'HOSPITAL' as ImportantContact['category'],
    phoneNumber: '',
    alternatePhone: '',
    address: 'बड़नगर',
    isAvailable24x7: true,
  });

  // "हम बड़नगर वाले" — Gemini Emergency & Hospital AI Chat State
  interface EmergencyChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    timestamp: string;
  }

  const createWelcomeMessage = (): EmergencyChatMessage => ({
    id: 'welcome-hb-chat',
    role: 'model',
    text: 'नमस्ते! मैं "हम बड़नगर वाले" हूँ। बड़नगर के अस्पताल, एम्बुलेंस, पुलिस, दमकल, नगर पालिका, बिजली या किसी भी आपातकालीन संपर्क व प्राथमिक सहायता के बारे में पूछें।',
    timestamp: new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
  });

  const [isChatOpen, setIsChatOpen] = useState<boolean>(true);
  const [chatMessages, setChatMessages] = useState<EmergencyChatMessage[]>([
    createWelcomeMessage(),
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const chatSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatScrollRef.current && isChatOpen) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading, isChatOpen]);

  const emergencySystemInstruction = useMemo(() => {
    const directoryLines = contacts
      .slice(0, 60)
      .map(
        (c) =>
          `- ${c.organizationName} (${c.department}, श्रेणी: ${c.category}): फोन ${c.phoneNumber}${
            c.alternatePhone ? `, वैकल्पिक: ${c.alternatePhone}` : ''
          }, पता: ${c.address || 'बड़नगर'}, सेवा: ${c.isAvailable24x7 ? '24x7 उपलब्ध' : 'कार्यालयीन समय'}`
      )
      .join('\n');

    return [
      'आप "हम बड़नगर वाले" हैं — बड़नगर (जिला उज्जैन, मध्य प्रदेश) के अस्पताल व आपातकालीन संपर्क निर्देशिका के आधिकारिक AI सहायक।',
      'हमेशा सरल, स्पष्ट और संक्षिप्त हिंदी में उत्तर दें।',
      'जब यूज़र किसी अस्पताल, डॉक्टर, एम्बुलेंस, पुलिस, फायर ब्रिगेड, नगर पालिका, SDM/तहसील या बिजली का नंबर पूछे, तो नीचे दी गई सत्यापित निर्देशिका से सटीक नाम, नंबर और पता बताएं। कभी भी अपने मन से नकली स्थानीय फोन नंबर न बनाएं।',
      'गंभीर चिकित्सा या जीवन-संकट की स्थिति में तुरंत 108 (एम्बुलेंस) या 112 (पुलिस/आपातकाल) पर कॉल करने की सलाह दें।',
      '',
      'त्वरित राष्ट्रीय आपातकालीन नंबर: पुलिस 112 / 100, एम्बुलेंस 108, दमकल 101, विद्युत शिकायत 1912।',
      directoryLines
        ? `\nबड़नगर अस्पताल व आपातकालीन निर्देशिका (सत्यापित सूची):\n${directoryLines}`
        : '',
    ].join('\n');
  }, [contacts]);

  const emergencyQuickPrompts = [
    'बड़नगर के 24x7 अस्पताल व संपर्क नंबर बताएं',
    'एम्बुलेंस और पुलिस का तुरंत नंबर क्या है?',
    'बिजली या नगर पालिका शिकायत के नंबर दें',
    'सड़क दुर्घटना या जलने पर प्राथमिक उपचार क्या करें?',
  ];

  const handleSendEmergencyChat = async (overrideText?: string) => {
    const promptText = (overrideText ?? chatInput).trim();
    if (!promptText || chatLoading) return;

    const nowTime = new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const userMsg: EmergencyChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: promptText,
      timestamp: nowTime,
    };

    const historyPayload = chatMessages
      .filter((m) => m.id !== 'welcome-hb-chat')
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    setChatMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setChatInput('');
    setChatError(null);
    setChatLoading(true);
    setIsChatOpen(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptText,
          history: historyPayload,
          model: 'gemini-4-hydrogen',
          roleKey: 'EMERGENCY_ADVISOR',
          customSystemInstruction: emergencySystemInstruction,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'हम बड़नगर वाले से उत्तर प्राप्त नहीं हो सका।');
      }
      const replyMsg: EmergencyChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: String(data.text || 'क्षमा करें, अभी उत्तर उपलब्ध नहीं है।'),
        timestamp: new Date().toLocaleTimeString('hi-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      };
      setChatMessages((prev) => [...prev, replyMsg]);
    } catch (err: any) {
      setChatError(
        err?.message || 'चैट से जुड़ने में तकनीकी समस्या आई। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleResetEmergencyChat = () => {
    setChatMessages([createWelcomeMessage()]);
    setChatInput('');
    setChatError(null);
  };

  // Safely render phone numbers inside chat text as clickable tel: links
  const renderChatTextWithPhones = (text: string) => {
    const phoneRegex = /(\+91[-\s]?\d{10}|\b0\d{2,5}[-\s]?\d{5,8}\b|\b[6-9]\d{9}\b|\b112\b|\b108\b|\b101\b|\b100\b|\b1912\b)/g;
    const parts = text.split(phoneRegex);
    return parts.map((part, idx) => {
      if (phoneRegex.test(part)) {
        phoneRegex.lastIndex = 0;
        const cleanDial = part.replace(/[^0-9+]/g, '');
        return (
          <a
            key={idx}
            href={`tel:${cleanDial}`}
            className="inline-flex items-center gap-0.5 font-mono font-bold text-red-700 underline decoration-red-300 hover:text-red-900 bg-red-50 px-1 rounded mx-0.5"
            title={`${part} पर कॉल करें`}
          >
            {part}
          </a>
        );
      }
      phoneRegex.lastIndex = 0;
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const openAddModal = () => {
    setEditingContactId(null);
    setContactForm({
      organizationName: '',
      department: '',
      category: 'HOSPITAL',
      phoneNumber: '',
      alternatePhone: '',
      address: 'बड़नगर',
      isAvailable24x7: true,
    });
    setShowAddModal(true);
  };

  const openEditModal = (cnt: ImportantContact) => {
    setEditingContactId(cnt.id);
    setContactForm({
      organizationName: cnt.organizationName,
      department: cnt.department,
      category: cnt.category,
      phoneNumber: cnt.phoneNumber,
      alternatePhone: cnt.alternatePhone || '',
      address: cnt.address || 'बड़नगर',
      isAvailable24x7: cnt.isAvailable24x7,
    });
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.organizationName || !contactForm.phoneNumber) return;
    setSubmitting(true);
    try {
      if (editingContactId && onUpdateContact) {
        await onUpdateContact(editingContactId, contactForm);
      } else if (onAddContact) {
        await onAddContact(contactForm);
      }
      setShowAddModal(false);
      setEditingContactId(null);
      setContactForm({
        organizationName: '',
        department: '',
        category: 'HOSPITAL',
        phoneNumber: '',
        alternatePhone: '',
        address: 'बड़नगर',
        isAvailable24x7: true,
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const quickDials = [
    { label: 'पुलिस सहायता', number: '112 / 100', icon: Shield, color: 'bg-blue-600', tel: 'tel:112' },
    { label: 'एम्बुलेंस सेवा', number: '108', icon: Hospital, color: 'bg-red-600', tel: 'tel:108' },
    { label: 'दमकल / फायर', number: '101', icon: Flame, color: 'bg-orange-600', tel: 'tel:101' },
    { label: 'विद्युत शिकायत', number: '1912', icon: Zap, color: 'bg-amber-600', tel: 'tel:1912' },
  ];

  const categories = [
    { id: 'ALL', label: 'सभी संपर्क' },
    { id: 'POLICE', label: 'पुलिस' },
    { id: 'HOSPITAL', label: 'अस्पताल' },
    { id: 'AMBULANCE', label: 'एम्बुलेंस' },
    { id: 'FIRE', label: 'दमकल' },
    { id: 'MUNICIPAL', label: 'नगर पालिका' },
    { id: 'ADMINISTRATION', label: 'प्रशासन (SDM/तहसील)' },
    { id: 'UTILITY', label: 'बिजली / सेवाएं' },
  ];

  const filteredContacts = contacts.filter((c) => {
    if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        c.organizationName.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.phoneNumber.includes(q) ||
        c.address.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const contactPagination = useListPagination(filteredContacts, {
    initialCount: 12,
    step: 12,
    resetKey: `${selectedCategory}|${search}`,
  });

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('contacts', {
    title: 'अस्पताल व आपातकालीन संपर्क निर्देशिका',
    subtitle: 'बड़नगर, तहसील एवं जिला प्रशासन के सभी आवश्यक व आपातकालीन संपर्क नंबर',
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <PhoneCall className="w-6 h-6 text-red-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setIsChatOpen(true);
                chatSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-indigo-700 hover:from-blue-900 hover:to-indigo-800 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>हम बड़नगर वाले</span>
            </button>
            {isAdmin && (
              <>
                <SectionHeaderEditButton
                  isEditing={isEditingHeader}
                  onToggle={() => setIsEditingHeader(!isEditingHeader)}
                  variant="light"
                />
                <button
                  type="button"
                  onClick={openAddModal}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>नया संपर्क जोड़ें (Admin)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {isAdmin && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            hasBadge={false}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}
      </div>

      {/* Top Quick Dial 4-Cluster */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {quickDials.map((q, idx) => {
          const Icon = q.icon;
          return (
            <a
              key={idx}
              href={q.tel}
              className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs hover:border-slate-300 transition flex items-center gap-3 group"
            >
              <div className={`w-10 h-10 rounded-xl ${q.color} text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">{q.label}</span>
                <span className="text-sm font-black text-slate-900 font-mono">{q.number}</span>
              </div>
            </a>
          );
        })}
      </div>

      {/* Gemini AI Chat: हम बड़नगर वाले */}
      <div
        ref={chatSectionRef}
        className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#1e3a8a] via-indigo-800 to-red-700 px-4 py-3 flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
                  हम बड़नगर वाले
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/20 text-amber-200 border border-white/20">
                  Gemini AI
                </span>
              </div>
              <p className="text-[11px] text-blue-100 truncate">
                अस्पताल, एम्बुलेंस व आपातकालीन संपर्क जानकारी के लिए तुरंत पूछें
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {chatMessages.length > 1 && (
              <button
                type="button"
                onClick={handleResetEmergencyChat}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition cursor-pointer"
                title="चैट रीसेट करें"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">नई चैट</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsChatOpen((prev) => !prev)}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
              title={isChatOpen ? 'चैट छोटा करें' : 'चैट खोलें'}
            >
              {isChatOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isChatOpen && (
          <div className="p-3.5 sm:p-4 space-y-3 bg-slate-50/70">
            {/* Quick Suggestion Chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {emergencyQuickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatLoading}
                  onClick={() => handleSendEmergencyChat(q)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200/80 text-[11px] font-semibold text-indigo-900 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-50"
                >
                  ✨ {q}
                </button>
              ))}
            </div>

            {/* Messages Window */}
            <div
              ref={chatScrollRef}
              className="max-h-72 overflow-y-auto space-y-2.5 pr-1"
            >
              {chatMessages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                        isUser
                          ? 'bg-[#1e3a8a] text-white rounded-br-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center gap-1 text-[10px] font-extrabold text-indigo-700 mb-1">
                          <Bot className="w-3.5 h-3.5" />
                          <span>हम बड़नगर वाले</span>
                        </div>
                      )}
                      <div className="whitespace-pre-wrap break-words">
                        {isUser ? msg.text : renderChatTextWithPhones(msg.text)}
                      </div>
                      <div
                        className={`text-[9px] mt-1 text-right ${
                          isUser ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        {msg.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-indigo-700 font-semibold flex items-center gap-2 shadow-2xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>हम बड़नगर वाले उत्तर तैयार कर रहा है...</span>
                  </div>
                </div>
              )}
            </div>

            {chatError && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}

            {/* Chat Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendEmergencyChat();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={chatLoading}
                placeholder="अस्पताल, एम्बुलेंस, पुलिस या आपातकालीन सहायता के बारे में पूछें..."
                className="flex-1 text-xs px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>भेजें</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Search and Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="विभाग, अधिकारी अथवा सेवा के नाम से खोजें..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 border ${
                selectedCategory === cat.id
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {contactPagination.visibleItems.map((cnt) => (
          <div
            key={cnt.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{cnt.organizationName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{cnt.department}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {cnt.isAvailable24x7 ? (
                    <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                      24x7 सेवा
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      कार्यालयीन समय
                    </span>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditModal(cnt)}
                      className="p-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                      title="संपर्क एडिट करें (Admin)"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isAdmin && onDeleteContact && (
                    <button
                      type="button"
                      onClick={() => onDeleteContact(cnt.id)}
                      className="p-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                      title="संपर्क हटाएं (Admin)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-500 pt-1">
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{cnt.address}</span>
                </div>
                {cnt.alternatePhone && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>वैकल्पिक: {cnt.alternatePhone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">मुख्य संपर्क:</span>
                <span className="font-mono text-sm font-bold text-slate-900">{cnt.phoneNumber}</span>
              </div>
              <a
                href={`tel:${cnt.phoneNumber.replace(/[^0-9]/g, '')}`}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>सीधा कॉल करें</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      <ListSeeMoreBar
        totalCount={contactPagination.totalCount}
        visibleCount={contactPagination.visibleCount}
        remainingCount={contactPagination.remainingCount}
        hasMore={contactPagination.hasMore}
        canCollapse={contactPagination.canCollapse}
        step={contactPagination.step}
        itemLabel="संपर्क"
        onShowMore={contactPagination.showMore}
        onShowAll={contactPagination.showAll}
        onShowLess={contactPagination.showLess}
      />

      {/* Modal: Add / Edit Emergency Contact */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4 text-red-600" />
                <span>
                  {editingContactId
                    ? 'आपातकालीन / अस्पताल संपर्क एडिट करें (Admin)'
                    : 'नया आपातकालीन / अस्पताल संपर्क जोड़ें'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingContactId(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">संस्थान / अस्पताल / कार्यालय का नाम *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. बड़नगर सिविल अस्पताल / डॉ. पाटीदार क्लिनिक"
                  value={contactForm.organizationName}
                  onChange={(e) => setContactForm({ ...contactForm, organizationName: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">विभाग / शाखा *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. आपातकालीन / ओ.पी.डी."
                    value={contactForm.department}
                    onChange={(e) => setContactForm({ ...contactForm, department: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">श्रेणी *</label>
                  <select
                    value={contactForm.category}
                    onChange={(e) => setContactForm({ ...contactForm, category: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600 bg-white"
                  >
                    <option value="HOSPITAL">अस्पताल</option>
                    <option value="AMBULANCE">एम्बुलेंस</option>
                    <option value="POLICE">पुलिस</option>
                    <option value="FIRE">दमकल</option>
                    <option value="MUNICIPAL">नगर पालिका</option>
                    <option value="ADMINISTRATION">प्रशासन (SDM/तहसील)</option>
                    <option value="UTILITY">बिजली / सेवाएं</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मुख्य फोन नंबर *</label>
                  <input
                    type="tel"
                    required
                    placeholder="उदा. 07367-222410 / 98260XXXXX"
                    value={contactForm.phoneNumber}
                    onChange={(e) => setContactForm({ ...contactForm, phoneNumber: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">वैकल्पिक नंबर</label>
                  <input
                    type="tel"
                    placeholder="उदा. 94250XXXXX"
                    value={contactForm.alternatePhone}
                    onChange={(e) => setContactForm({ ...contactForm, alternatePhone: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पता / स्थान</label>
                <input
                  type="text"
                  placeholder="उदा. कोर्ट रोड, बड़नगर"
                  value={contactForm.address}
                  onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="avail24x7"
                  checked={contactForm.isAvailable24x7}
                  onChange={(e) => setContactForm({ ...contactForm, isAvailable24x7: e.target.checked })}
                  className="w-4 h-4 text-red-600 rounded cursor-pointer"
                />
                <label htmlFor="avail24x7" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  24x7 (दिन-रात चौबीसों घंटे आपातकालीन सेवा उपलब्ध)
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  {submitting ? 'सहेजा जा रहा है...' : 'संपर्क सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
