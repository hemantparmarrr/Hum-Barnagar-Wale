import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  Search,
  Send,
  ArrowLeft,
  Users,
  Check,
  CheckCheck,
  Trash2,
  MapPin,
  UserCheck,
  RefreshCw,
  LogIn,
} from 'lucide-react';
import {
  User,
  MessengerConversationSummary,
  MessengerMessage,
  MessengerUserSummary,
} from '../types';

interface MessengerViewProps {
  currentUser: User | null;
  onOpenAuthModal: () => void;
  initialPeerId?: string | null;
  onClearInitialPeer?: () => void;
  onUnreadCountChange?: (totalUnread: number) => void;
  isAdmin?: boolean;
}

export const MessengerView: React.FC<MessengerViewProps> = ({
  currentUser,
  onOpenAuthModal,
  initialPeerId,
  onClearInitialPeer,
  onUnreadCountChange,
  isAdmin = false,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'CHATS' | 'PROFILES'>('CHATS');
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<MessengerConversationSummary[]>([]);
  const [profiles, setProfiles] = useState<MessengerUserSummary[]>([]);
  const [selectedPeer, setSelectedPeer] = useState<MessengerUserSummary | null>(null);
  const [messages, setMessages] = useState<MessengerMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [peerTyping, setPeerTyping] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const selectedPeerRef = useRef<MessengerUserSummary | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  selectedPeerRef.current = selectedPeer;

  const scrollToBottom = (smooth = true) => {
    window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    });
  };

  const fetchConversationsAndProfiles = async (silent = false) => {
    if (!currentUser?.id) return;
    if (!silent) setLoadingList(true);
    try {
      const [convRes, profRes] = await Promise.all([
        fetch(`/api/messenger/conversations?userId=${encodeURIComponent(currentUser.id)}`),
        fetch(`/api/messenger/profiles?userId=${encodeURIComponent(currentUser.id)}`),
      ]);
      const convData = await convRes.json().catch(() => ({}));
      const profData = await profRes.json().catch(() => ({}));

      if (convData?.success && Array.isArray(convData.conversations)) {
        setConversations(convData.conversations);
        if (onUnreadCountChange) {
          onUnreadCountChange(Number(convData.totalUnread || 0));
        }
      }
      if (profData?.success && Array.isArray(profData.profiles)) {
        setProfiles(profData.profiles);
        const onlineSet = new Set<string>();
        for (const p of profData.profiles as MessengerUserSummary[]) {
          if (p.isOnline) onlineSet.add(p.id);
        }
        setOnlineUserIds(onlineSet);
      }
    } catch {
      if (!silent) {
        setErrorMsg('मैसेंजर डेटा लोड करने में समस्या आई। कृपया पुनः प्रयास करें।');
      }
    } finally {
      if (!silent) setLoadingList(false);
    }
  };

  const fetchMessagesForPeer = async (peer: MessengerUserSummary) => {
    if (!currentUser?.id) return;
    setLoadingMessages(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/messenger/messages?userId=${encodeURIComponent(currentUser.id)}&peerId=${encodeURIComponent(peer.id)}`
      );
      const data = await res.json().catch(() => ({}));
      if (data?.success && Array.isArray(data.messages)) {
        setMessages(data.messages);
        scrollToBottom(false);
        // Clear unread count locally for this peer
        setConversations((prev) => {
          const next = prev.map((c) =>
            c.peer.id === peer.id ? { ...c, unreadCount: 0 } : c
          );
          if (onUnreadCountChange) {
            const total = next.reduce((acc, item) => acc + (item.unreadCount || 0), 0);
            onUnreadCountChange(total);
          }
          return next;
        });
      }
    } catch {
      setErrorMsg('चैट संदेश लोड करने में त्रुटि हुई।');
    } finally {
      setLoadingMessages(false);
    }
  };

  // Initial load & WebSocket live connection with automatic reconnect + state sync
  useEffect(() => {
    if (!currentUser?.id) return;

    void fetchConversationsAndProfiles(false);

    let closedByCleanup = false;
    let reconnectTimer: number | null = null;

    const connectWs = () => {
      if (closedByCleanup || !currentUser?.id) return;
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${proto}//${window.location.host}/api/messenger-ws?userId=${encodeURIComponent(
          currentUser.id
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          // Resync latest state on reconnect
          void fetchConversationsAndProfiles(true);
          if (selectedPeerRef.current) {
            void fetchMessagesForPeer(selectedPeerRef.current);
          }
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === 'messenger:presence' && Array.isArray(payload.onlineUserIds)) {
              setOnlineUserIds(new Set(payload.onlineUserIds.map((id: any) => String(id))));
            } else if (payload.type === 'messenger:typing') {
              if (
                selectedPeerRef.current &&
                String(payload.senderId) === selectedPeerRef.current.id
              ) {
                setPeerTyping(true);
                if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = window.setTimeout(() => setPeerTyping(false), 2600);
              }
            } else if (payload.type === 'messenger:new_message' && payload.message) {
              const incoming: MessengerMessage = payload.message;
              const activePeer = selectedPeerRef.current;
              const isForActiveChat =
                activePeer &&
                ((incoming.senderId === activePeer.id && incoming.recipientId === currentUser.id) ||
                  (incoming.senderId === currentUser.id && incoming.recipientId === activePeer.id));

              if (isForActiveChat) {
                // Idempotent insert by message.id
                setMessages((prev) => {
                  if (prev.some((m) => m.id === incoming.id)) return prev;
                  return [...prev, incoming];
                });
                scrollToBottom(true);
                if (incoming.senderId === activePeer.id) {
                  void fetch('/api/messenger/mark-read', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: currentUser.id, peerId: activePeer.id }),
                  });
                }
              }
              void fetchConversationsAndProfiles(true);
            } else if (payload.type === 'messenger:read_receipt') {
              const readerId = String(payload.readerId || '');
              if (readerId) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.readBy?.includes(readerId)
                      ? m
                      : { ...m, readBy: [...(m.readBy || []), readerId] }
                  )
                );
              }
            } else if (payload.type === 'messenger:message_deleted' && payload.messageId) {
              setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
              void fetchConversationsAndProfiles(true);
            }
          } catch {
            // ignore malformed frames
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (!closedByCleanup) {
            reconnectTimer = window.setTimeout(connectWs, 3500);
          }
        };
      } catch {
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connectWs, 4500);
        }
      }
    };

    connectWs();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (typingTimeoutRef.current !== null) window.clearTimeout(typingTimeoutRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
    };
  }, [currentUser?.id]);

  // Auto-open chat if initialPeerId was passed (e.g., from another profile card)
  useEffect(() => {
    if (!initialPeerId || profiles.length === 0) return;
    const targetLower = initialPeerId.replace(/^@+/, '').trim().toLowerCase();
    const match = profiles.find(
      (p) =>
        p.id === initialPeerId ||
        (p.username && p.username.replace(/^@+/, '').trim().toLowerCase() === targetLower)
    );
    if (match) {
      setSelectedPeer(match);
      void fetchMessagesForPeer(match);
      onClearInitialPeer?.();
    }
  }, [initialPeerId, profiles]);

  const handleSelectPeer = (peer: MessengerUserSummary) => {
    setSelectedPeer(peer);
    setPeerTyping(false);
    void fetchMessagesForPeer(peer);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.id || !selectedPeer) return;
    const cleanText = draft.trim();
    if (!cleanText || sending) return;

    setSending(true);
    setErrorMsg(null);
    setDraft('');

    try {
      const res = await fetch('/api/messenger/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          recipientId: selectedPeer.id,
          text: cleanText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false || !data?.message) {
        setDraft(cleanText);
        setErrorMsg(data?.message || 'संदेश भेजने में त्रुटि हुई।');
        return;
      }
      const savedMsg: MessengerMessage = data.message;
      setMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) return prev;
        return [...prev, savedMsg];
      });
      scrollToBottom(true);
      void fetchConversationsAndProfiles(true);
    } catch {
      setDraft(cleanText);
      setErrorMsg('नेटवर्क त्रुटि: संदेश भेजा नहीं जा सका।');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!currentUser?.id) return;
    try {
      const res = await fetch(
        `/api/messenger/messages/${encodeURIComponent(messageId)}?userId=${encodeURIComponent(
          currentUser.id
        )}&isAdmin=${isAdmin ? '1' : '0'}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (data?.success) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        void fetchConversationsAndProfiles(true);
      }
    } catch {}
  };

  const emitTypingIndicator = () => {
    if (!selectedPeer || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    if (now - lastTypingEmitRef.current < 1500) return;
    lastTypingEmitRef.current = now;
    try {
      wsRef.current.send(
        JSON.stringify({
          type: 'messenger:typing',
          recipientId: selectedPeer.id,
        })
      );
    } catch {}
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredConversations = useMemo(() => {
    if (!normalizedSearch) return conversations;
    return conversations.filter((c) => {
      const p = c.peer;
      return (
        p.fullName.toLowerCase().includes(normalizedSearch) ||
        (p.username || '').toLowerCase().includes(normalizedSearch) ||
        (p.wardLocality || '').toLowerCase().includes(normalizedSearch) ||
        (c.lastMessage?.text || '').toLowerCase().includes(normalizedSearch)
      );
    });
  }, [conversations, normalizedSearch]);

  const filteredProfiles = useMemo(() => {
    if (!normalizedSearch) return profiles;
    return profiles.filter(
      (p) =>
        p.fullName.toLowerCase().includes(normalizedSearch) ||
        (p.username || '').toLowerCase().includes(normalizedSearch) ||
        (p.wardLocality || '').toLowerCase().includes(normalizedSearch)
    );
  }, [profiles, normalizedSearch]);

  if (!currentUser) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-2xs max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center mx-auto shadow-sm">
          <MessageCircle className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-black text-slate-900">हम बड़नगर वाले — मैसेंजर</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            किसी भी नागरिक प्रोफाइल से सीधा लाइव चैट करने के लिए कृपया पहले साइन इन या साइन अप करें।
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-800 text-white text-xs font-black transition cursor-pointer shadow-xs"
        >
          <LogIn className="w-4 h-4" />
          <span>साइन अप / लॉगिन करें</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-teal-700 text-white rounded-3xl p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <MessageCircle className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black leading-tight">मैसेंजर (प्रोफाइल चैट)</h1>
            <p className="text-[11px] sm:text-xs text-blue-100">
              बड़नगर के किसी भी पंजीकृत नागरिक की प्रोफाइल चुनें और सीधे लाइव बातचीत करें
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchConversationsAndProfiles(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          <span>रीफ्रेश</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Main Split Messenger Container */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[75vh]">
        {/* Left Sidebar: Conversations & All Profiles */}
        <div
          className={`${
            selectedPeer ? 'hidden md:flex' : 'flex'
          } md:col-span-5 lg:col-span-4 flex-col border-r border-slate-200 bg-slate-50/70 min-h-0`}
        >
          {/* Tabs + Search */}
          <div className="p-3 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSidebarTab('CHATS')}
                className={`py-1.5 px-2 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  sidebarTab === 'CHATS'
                    ? 'bg-[#1e3a8a] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>चैट्स ({conversations.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('PROFILES')}
                className={`py-1.5 px-2 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  sidebarTab === 'PROFILES'
                    ? 'bg-[#1e3a8a] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>सभी प्रोफाइल ({profiles.length})</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="नाम, @username या वार्ड से प्रोफाइल खोजें..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-600 focus:outline-none text-xs"
              />
            </div>
          </div>

          {/* Scrollable List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70">
            {sidebarTab === 'CHATS' ? (
              filteredConversations.length === 0 ? (
                <div className="p-6 text-center space-y-2.5">
                  <MessageCircle className="w-9 h-9 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">अभी कोई चैट शुरू नहीं हुई है</p>
                  <p className="text-[11px] text-slate-500">
                    “सभी प्रोफाइल” टैब से किसी भी नागरिक को चुनें और पहला संदेश भेजें।
                  </p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('PROFILES')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>सभी प्रोफाइल देखें</span>
                  </button>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = selectedPeer?.id === conv.peer.id;
                  const isOnline = onlineUserIds.has(conv.peer.id) || Boolean(conv.peer.isOnline);
                  return (
                    <button
                      key={conv.conversationId}
                      type="button"
                      onClick={() => handleSelectPeer(conv.peer)}
                      className={`w-full p-3 flex items-center gap-3 text-left transition cursor-pointer ${
                        isSelected ? 'bg-blue-50 border-l-4 border-l-blue-700' : 'hover:bg-white'
                      }`}
                    >
                      <div className="relative shrink-0">
                        {conv.peer.avatarUrl ? (
                          <img
                            src={conv.peer.avatarUrl}
                            alt={conv.peer.fullName}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#1e3a8a] to-blue-600 text-white font-black text-sm flex items-center justify-center">
                            {conv.peer.fullName.charAt(0) || 'न'}
                          </div>
                        )}
                        {isOnline && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {conv.peer.fullName}
                          </span>
                          {conv.lastMessage && (
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(conv.lastMessage.createdAt).toLocaleTimeString('hi-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-[11px] text-slate-600 truncate">
                            {conv.lastMessage
                              ? `${conv.lastMessage.senderId === currentUser.id ? 'आप: ' : ''}${
                                  conv.lastMessage.text
                                }`
                              : `@${conv.peer.username}`}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )
            ) : filteredProfiles.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                कोई मेल खाती प्रोफाइल नहीं मिली।
              </div>
            ) : (
              filteredProfiles.map((prof) => {
                const isSelected = selectedPeer?.id === prof.id;
                const isOnline = onlineUserIds.has(prof.id) || Boolean(prof.isOnline);
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => handleSelectPeer(prof)}
                    className={`w-full p-3 flex items-center gap-3 text-left transition cursor-pointer ${
                      isSelected ? 'bg-blue-50 border-l-4 border-l-blue-700' : 'hover:bg-white'
                    }`}
                  >
                    <div className="relative shrink-0">
                      {prof.avatarUrl ? (
                        <img
                          src={prof.avatarUrl}
                          alt={prof.fullName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-teal-600 to-blue-700 text-white font-black text-sm flex items-center justify-center">
                          {prof.fullName.charAt(0) || 'न'}
                        </div>
                      )}
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">
                        {prof.fullName}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 truncate">
                        <span className="font-mono text-blue-700 font-bold">@{prof.username}</span>
                        <span>·</span>
                        <span className="truncate flex items-center gap-0.5">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          {prof.wardLocality.split('(')[0]}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold shrink-0">
                      चैट करें
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Chat Thread */}
        <div
          className={`${
            selectedPeer ? 'flex' : 'hidden md:flex'
          } md:col-span-7 lg:col-span-8 flex-col bg-slate-50 min-h-0`}
        >
          {!selectedPeer ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center">
                <UserCheck className="w-8 h-8" />
              </div>
              <h2 className="text-sm font-black text-slate-900">चैट शुरू करने के लिए कोई प्रोफाइल चुनें</h2>
              <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                बाईं ओर से किसी भी नागरिक की प्रोफाइल चुनें और सीधे रियल-टाइम संदेश भेजें।
              </p>
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPeer(null)}
                    className="md:hidden p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                    aria-label="सूची पर लौटें"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="relative shrink-0">
                    {selectedPeer.avatarUrl ? (
                      <img
                        src={selectedPeer.avatarUrl}
                        alt={selectedPeer.fullName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#1e3a8a] to-blue-600 text-white font-black text-sm flex items-center justify-center">
                        {selectedPeer.fullName.charAt(0) || 'न'}
                      </div>
                    )}
                    {(onlineUserIds.has(selectedPeer.id) || selectedPeer.isOnline) && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {selectedPeer.fullName}
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1.5 truncate">
                      <span className="font-mono text-blue-700 font-bold">
                        @{selectedPeer.username}
                      </span>
                      <span>·</span>
                      {peerTyping ? (
                        <span className="text-emerald-600 font-bold">टाइप कर रहे हैं...</span>
                      ) : onlineUserIds.has(selectedPeer.id) || selectedPeer.isOnline ? (
                        <span className="text-emerald-600 font-bold">ऑनलाइन</span>
                      ) : (
                        <span>{selectedPeer.wardLocality.split('(')[0]}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {loadingMessages ? (
                  <div className="py-12 text-center text-xs text-slate-500">संदेश लोड हो रहे हैं...</div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center space-y-1.5">
                    <p className="text-xs font-bold text-slate-700">
                      {selectedPeer.fullName} के साथ नई बातचीत शुरू करें
                    </p>
                    <p className="text-[11px] text-slate-500">नीचे अपना पहला संदेश लिखकर भेजें।</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    const isReadByPeer = msg.readBy?.includes(selectedPeer.id);
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`group max-w-[82%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 shadow-2xs space-y-1 ${
                            isMine
                              ? 'bg-[#1e3a8a] text-white rounded-br-sm'
                              : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                          }`}
                        >
                          <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                          <div
                            className={`flex items-center justify-end gap-1.5 text-[9px] ${
                              isMine ? 'text-blue-200' : 'text-slate-400'
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString('hi-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMine &&
                              (isReadByPeer ? (
                                <CheckCheck className="w-3 h-3 text-emerald-300" />
                              ) : (
                                <Check className="w-3 h-3" />
                              ))}
                            {(isMine || isAdmin) && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteMessage(msg.id)}
                                className="opacity-0 group-hover:opacity-100 hover:text-rose-300 transition cursor-pointer ml-0.5"
                                title="संदेश हटाएँ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    emitTypingIndicator();
                  }}
                  placeholder={`${selectedPeer.fullName} को संदेश लिखें...`}
                  maxLength={1500}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none text-xs bg-slate-50 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">भेजें</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
