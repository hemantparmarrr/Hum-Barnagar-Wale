import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Search,
  UserPlus,
  UserCheck,
  UserMinus,
  Users,
  Check,
  Clock,
  Phone,
  MapPin,
  Loader2,
  Send,
  ShieldCheck,
  EyeOff,
  MessageCircle,
  ArrowLeft,
  AtSign,
  Droplets,
  User as UserIcon,
} from 'lucide-react';
import {
  User as UserType,
  FriendshipState,
  PublicUserSearchProfile,
} from '../types';

export interface SelectedCitizenProfile {
  id: string;
  fullName: string;
  username?: string;
  mobile?: string;
  hideMobile?: boolean;
  wardLocality?: string;
  avatarUrl?: string;
  bloodGroup?: string;
  friendshipStatus: 'SELF' | 'FRIENDS' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'NONE';
  requestId?: string;
}

interface FriendsConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType | null;
  friendshipState: FriendshipState;
  initialTab?: 'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT';
  onSendFriendRequest: (target: {
    toUserId: string;
    toName: string;
    toMobile: string;
    toUsername?: string;
    toAvatarUrl?: string;
    toWardLocality?: string;
  }) => Promise<void>;
  onRespondFriendRequest: (
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'CANCEL'
  ) => Promise<void>;
  onUnfriend: (targetUserId: string, targetMobile: string) => Promise<void>;
  onMessageUser?: (target: {
    userId: string;
    fullName: string;
    username?: string;
    avatarUrl?: string;
    wardLocality?: string;
  }) => void;
  onRequireLogin?: () => void;
  isAdmin?: boolean;
}

export const FriendsConnectModal: React.FC<FriendsConnectModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  friendshipState,
  initialTab = 'SEARCH',
  onSendFriendRequest,
  onRespondFriendRequest,
  onUnfriend,
  onMessageUser,
  onRequireLogin,
  isAdmin = false,
}) => {
  const [activeTab, setActiveTab] = useState<'SEARCH' | 'REQUESTS' | 'FRIENDS' | 'SENT'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserSearchProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [friendFilter, setFriendFilter] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<SelectedCitizenProfile | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setStatusBanner(null);
      setSelectedProfile(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedProfile) {
          setSelectedProfile(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, selectedProfile]);

  const fetchSearchProfiles = useCallback(
    async (queryText: string) => {
      setSearching(true);
      try {
        const params = new URLSearchParams();
        if (queryText.trim()) params.set('q', queryText.trim());
        if (currentUser?.id) params.set('currentUserId', currentUser.id);
        if (currentUser?.mobile) params.set('currentMobile', currentUser.mobile);
        if (isAdmin) params.set('isAdmin', 'true');
        const res = await fetch(`/api/friends/search?${params.toString()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.users)) {
            setSearchResults(data.users);
          }
        }
      } catch {
        // Ignore transient network errors
      } finally {
        setSearching(false);
      }
    },
    [currentUser?.id, currentUser?.mobile, isAdmin]
  );

  useEffect(() => {
    if (!isOpen || activeTab !== 'SEARCH') return;
    const timer = window.setTimeout(() => {
      fetchSearchProfiles(searchQuery);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [isOpen, activeTab, searchQuery, fetchSearchProfiles, friendshipState]);

  // Keep selectedProfile status synchronized if friendshipState or searchResults updates
  useEffect(() => {
    if (!selectedProfile) return;
    const fromSearch = searchResults.find((u) => u.id === selectedProfile.id);
    if (fromSearch) {
      setSelectedProfile((prev) =>
        prev
          ? {
              ...prev,
              mobile: fromSearch.mobile || prev.mobile,
              hideMobile: fromSearch.hideMobile,
              bloodGroup: fromSearch.bloodGroup || prev.bloodGroup,
              wardLocality: fromSearch.wardLocality || prev.wardLocality,
              friendshipStatus: fromSearch.friendshipStatus,
              requestId: fromSearch.requestId,
            }
          : null
      );
      return;
    }
    const isSelf = Boolean(currentUser?.id && currentUser.id === selectedProfile.id);
    if (isSelf) return;
    const friendMatch = friendshipState.friends.find((f) => f.userId === selectedProfile.id);
    if (friendMatch) {
      setSelectedProfile((prev) =>
        prev
          ? {
              ...prev,
              friendshipStatus: 'FRIENDS',
              requestId: friendMatch.requestId,
              mobile: friendMatch.mobile || prev.mobile,
              hideMobile: friendMatch.hideMobile,
            }
          : null
      );
      return;
    }
    const incomingMatch = friendshipState.incomingRequests.find(
      (r) => r.fromUserId === selectedProfile.id
    );
    if (incomingMatch) {
      setSelectedProfile((prev) =>
        prev
          ? {
              ...prev,
              friendshipStatus: 'PENDING_RECEIVED',
              requestId: incomingMatch.id,
              mobile: incomingMatch.fromMobile || prev.mobile,
              hideMobile: incomingMatch.fromHideMobile,
            }
          : null
      );
      return;
    }
    const outgoingMatch = friendshipState.outgoingRequests.find(
      (r) => r.toUserId === selectedProfile.id
    );
    if (outgoingMatch) {
      setSelectedProfile((prev) =>
        prev
          ? {
              ...prev,
              friendshipStatus: 'PENDING_SENT',
              requestId: outgoingMatch.id,
              mobile: outgoingMatch.toMobile || prev.mobile,
              hideMobile: outgoingMatch.toHideMobile,
            }
          : null
      );
      return;
    }
    setSelectedProfile((prev) =>
      prev && prev.friendshipStatus !== 'SELF'
        ? { ...prev, friendshipStatus: 'NONE', requestId: undefined }
        : prev
    );
  }, [friendshipState, searchResults]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner(null), 3500);
  };

  const handleSendClick = async (profile: {
    id: string;
    fullName: string;
    mobile?: string;
    username?: string;
    avatarUrl?: string;
    wardLocality?: string;
  }) => {
    if (!currentUser) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    setBusyKey(profile.id);
    try {
      await onSendFriendRequest({
        toUserId: profile.id,
        toName: profile.fullName,
        toMobile: profile.mobile || '',
        toUsername: profile.username,
        toAvatarUrl: profile.avatarUrl,
        toWardLocality: profile.wardLocality,
      });
      showToast(`${profile.fullName} को फ्रेंड रिक्वेस्ट भेज दी गई है!`);
      await fetchSearchProfiles(searchQuery);
    } finally {
      setBusyKey(null);
    }
  };

  const handleRespondClick = async (
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'CANCEL',
    personName: string
  ) => {
    setBusyKey(requestId);
    try {
      await onRespondFriendRequest(requestId, action);
      if (action === 'ACCEPT') {
        showToast(`${personName} अब आपके मित्र (जुड़े हुए) हैं! अब आप दोनों की प्राइवेट पोस्ट और स्टोरी दिखेंगी।`);
      } else if (action === 'REJECT') {
        showToast(`${personName} की रिक्वेस्ट हटा दी गई।`);
      } else {
        showToast(`${personName} को भेजी गई रिक्वेस्ट रद्द कर दी गई।`);
      }
      if (activeTab === 'SEARCH') {
        await fetchSearchProfiles(searchQuery);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleUnfriendClick = async (userId: string, mobile: string, fullName: string) => {
    setBusyKey(userId || mobile);
    try {
      await onUnfriend(userId, mobile);
      showToast(`${fullName} को मित्र सूची से हटा दिया गया।`);
      if (activeTab === 'SEARCH') {
        await fetchSearchProfiles(searchQuery);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenMessage = (profile: SelectedCitizenProfile) => {
    if (!currentUser) {
      if (onRequireLogin) {
        onClose();
        onRequireLogin();
      }
      return;
    }
    if (onMessageUser) {
      onMessageUser({
        userId: profile.id,
        fullName: profile.fullName,
        username: profile.username,
        avatarUrl: profile.avatarUrl,
        wardLocality: profile.wardLocality,
      });
      onClose();
    }
  };

  const incomingCount = friendshipState.incomingRequests.length;
  const friendsCount = friendshipState.friends.length;
  const sentCount = friendshipState.outgoingRequests.length;

  const filteredFriends = friendshipState.friends.filter((f) => {
    const q = friendFilter.trim().toLowerCase();
    if (!q) return true;
    return `${f.fullName} ${f.username || ''} ${f.wardLocality || ''}`
      .toLowerCase()
      .includes(q);
  });

  const formatProfileId = (username?: string, id?: string) => {
    const cleanUsername = String(username || '').replace(/^@+/, '').trim();
    if (cleanUsername) return `@${cleanUsername}`;
    const cleanId = String(id || '').trim();
    return cleanId ? `ID: ${cleanId}` : 'प्रोफाइल ID';
  };

  const renderAvatar = (name: string, avatarUrl?: string, size: 'sm' | 'lg' = 'sm') => {
    const dim = size === 'lg' ? 'w-16 h-16 text-2xl' : 'w-11 h-11 text-base';
    return avatarUrl ? (
      <img
        src={avatarUrl}
        alt={name}
        className={`${dim} rounded-full object-cover border-2 border-blue-100 shrink-0`}
      />
    ) : (
      <div
        className={`${dim} rounded-full bg-gradient-to-tr from-[#1e3a8a] to-blue-600 text-white font-black flex items-center justify-center shrink-0 shadow-2xs`}
      >
        {(name || 'न').charAt(0)}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 relative">
        {/* Sticky Modal Header */}
        <div className="bg-gradient-to-r from-[#1877F2] via-[#1e3a8a] to-indigo-800 text-white px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedProfile ? (
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer transition"
                aria-label="वापस जाएं"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black truncate">
                {selectedProfile
                  ? `${selectedProfile.fullName} की प्रोफाइल`
                  : 'मित्र खोजें व फ्रेंड रिक्वेस्ट (असीमित)'}
              </h2>
              <p className="text-[11px] text-blue-100 truncate">
                {selectedProfile
                  ? `${formatProfileId(selectedProfile.username, selectedProfile.id)} • प्रोफाइल विवरण व डायरेक्ट मैसेज`
                  : 'मोबाइल नंबर, नाम या प्रोफाइल ID से खोजें • प्रोफाइल देखने के लिए नाम पर क्लिक करें'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0 transition"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Citizen Profile Detail View (Mobile Number shown ONLY here if not hidden + Direct Message Option) */}
        {selectedProfile ? (
          <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
            {statusBanner && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{statusBanner}</span>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-4">
                {renderAvatar(selectedProfile.fullName, selectedProfile.avatarUrl, 'lg')}
                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                    {selectedProfile.fullName}
                  </h3>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-[#1877F2] bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-lg mt-1">
                    <AtSign className="w-3.5 h-3.5" />
                    <span>
                      {selectedProfile.username
                        ? selectedProfile.username.replace(/^@+/, '')
                        : selectedProfile.id}
                    </span>
                  </div>
                </div>
              </div>

              {/* Profile Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                {/* Mobile Number — Displayed ONLY inside Profile when NOT hidden (or Self / Super-Main Admin) */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                    {selectedProfile.hideMobile &&
                    selectedProfile.friendshipStatus !== 'SELF' &&
                    !isAdmin ? (
                      <EyeOff className="w-4 h-4 text-amber-600" />
                    ) : (
                      <Phone className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-slate-500">मोबाइल नंबर</div>
                    {selectedProfile.hideMobile &&
                    selectedProfile.friendshipStatus !== 'SELF' &&
                    !isAdmin ? (
                      <div className="text-xs font-bold text-amber-800">
                        मोबाइल नंबर हाइड है
                      </div>
                    ) : selectedProfile.mobile ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <a
                          href={`tel:${selectedProfile.mobile}`}
                          className="text-xs sm:text-sm font-mono font-black text-slate-900 hover:text-[#1877F2] transition"
                        >
                          {selectedProfile.mobile}
                        </a>
                        {selectedProfile.hideMobile && (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                            हाइड
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-slate-500">उपलब्ध नहीं</div>
                    )}
                  </div>
                </div>

                {/* Ward / Locality */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-slate-500">क्षेत्र / वार्ड</div>
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {selectedProfile.wardLocality || 'बड़नगर'}
                    </div>
                  </div>
                </div>

                {selectedProfile.bloodGroup && (
                  <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/80 flex items-center gap-2.5 sm:col-span-2">
                    <div className="w-9 h-9 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4 text-rose-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-rose-700">रक्त समूह (Blood Group)</div>
                      <div className="text-xs font-black text-rose-900">
                        {selectedProfile.bloodGroup}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: Direct Message + Friendship Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                {selectedProfile.friendshipStatus !== 'SELF' && onMessageUser && (
                  <button
                    type="button"
                    onClick={() => handleOpenMessage(selectedProfile)}
                    className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>मैसेज करें</span>
                  </button>
                )}

                {selectedProfile.friendshipStatus === 'SELF' ? (
                  <span className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">
                    यह आपकी प्रोफाइल है
                  </span>
                ) : selectedProfile.friendshipStatus === 'FRIENDS' ? (
                  <>
                    <span className="px-3.5 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4" />
                      <span>जुड़े हुए मित्र हैं</span>
                    </span>
                    <button
                      type="button"
                      disabled={busyKey === (selectedProfile.id || selectedProfile.mobile)}
                      onClick={() =>
                        handleUnfriendClick(
                          selectedProfile.id,
                          selectedProfile.mobile || '',
                          selectedProfile.fullName
                        )
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      <UserMinus className="w-4 h-4" />
                      <span>मित्र हटाएं</span>
                    </button>
                  </>
                ) : selectedProfile.friendshipStatus === 'PENDING_SENT' ? (
                  <button
                    type="button"
                    disabled={Boolean(selectedProfile.requestId && busyKey === selectedProfile.requestId)}
                    onClick={() =>
                      selectedProfile.requestId &&
                      handleRespondClick(
                        selectedProfile.requestId,
                        'CANCEL',
                        selectedProfile.fullName
                      )
                    }
                    className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-rose-50 text-amber-800 hover:text-rose-700 border border-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Clock className="w-4 h-4" />
                    <span>भेजी गई (रद्द करें)</span>
                  </button>
                ) : selectedProfile.friendshipStatus === 'PENDING_RECEIVED' ? (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(selectedProfile.requestId && busyKey === selectedProfile.requestId)}
                      onClick={() =>
                        selectedProfile.requestId &&
                        handleRespondClick(
                          selectedProfile.requestId,
                          'ACCEPT',
                          selectedProfile.fullName
                        )
                      }
                      className="flex-1 min-w-[120px] px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition"
                    >
                      ✓ रिक्वेस्ट स्वीकार करें
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(selectedProfile.requestId && busyKey === selectedProfile.requestId)}
                      onClick={() =>
                        selectedProfile.requestId &&
                        handleRespondClick(
                          selectedProfile.requestId,
                          'REJECT',
                          selectedProfile.fullName
                        )
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                    >
                      हटाएं
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busyKey === selectedProfile.id}
                    onClick={() => handleSendClick(selectedProfile)}
                    className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition disabled:opacity-60"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {busyKey === selectedProfile.id ? 'भेज रहे...' : 'फ्रेंड रिक्वेस्ट भेजें'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedProfile(null)}
              className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>मित्र सूची पर वापस जाएं</span>
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-4 pt-3 pb-2 border-b border-slate-200 bg-slate-50/70 flex gap-1.5 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('SEARCH')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'SEARCH'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>मोबाइल से खोजें</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('REQUESTS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'REQUESTS'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>आने वाली रिक्वेस्ट</span>
                {incomingCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      activeTab === 'REQUESTS' ? 'bg-white text-[#1877F2]' : 'bg-red-600 text-white'
                    }`}
                  >
                    {incomingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('FRIENDS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'FRIENDS'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>मेरे मित्र ({friendsCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('SENT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'SENT'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>भेजी गई ({sentCount})</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {!currentUser && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>फ्रेंड रिक्वेस्ट भेजने और जुड़े हुए मित्रों की प्राइवेट पोस्ट/स्टोरी देखने के लिए लॉगिन करें।</span>
                  </div>
                  {onRequireLogin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRequireLogin();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#1877F2] text-white font-bold text-xs shrink-0 cursor-pointer"
                    >
                      लॉगिन करें
                    </button>
                  )}
                </div>
              )}

              {statusBanner && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{statusBanner}</span>
                </div>
              )}

              {/* TAB 1: SEARCH BY MOBILE NUMBER / NAME / USERNAME (Shows Name & Profile ID only; Mobile shown inside Profile if not hidden) */}
              {activeTab === 'SEARCH' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#1877F2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="10 अंकों का मोबाइल नंबर, नाम या @username डालकर प्रोफाइल खोजें..."
                      className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm rounded-2xl border-2 border-blue-200 focus:outline-none focus:border-[#1877F2] bg-white"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                    <span>
                      {searchQuery.trim()
                        ? `खोज परिणाम (${searchResults.length})`
                        : `सुझाए गए बड़नगर नागरिक (${searchResults.length})`}
                    </span>
                    <span className="font-bold text-[#1877F2]">प्रोफाइल देखने के लिए नाम पर क्लिक करें</span>
                  </div>

                  {searching ? (
                    <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1877F2]" />
                      <span>प्रोफाइल खोजी जा रही है...</span>
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-1">
                      <p className="text-xs font-bold text-slate-700">
                        इस मोबाइल नंबर या नाम से कोई पंजीकृत प्रोफाइल नहीं मिली।
                      </p>
                      <p className="text-[11px] text-slate-500">
                        कृपया सही 10 अंकों का मोबाइल नंबर या नाम जांचें।
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.map((p) => {
                        const isBusy = busyKey === p.id || (p.requestId && busyKey === p.requestId);
                        const profilePayload: SelectedCitizenProfile = {
                          id: p.id,
                          fullName: p.fullName,
                          username: p.username,
                          mobile: p.mobile,
                          hideMobile: p.hideMobile,
                          wardLocality: p.wardLocality,
                          avatarUrl: p.avatarUrl,
                          bloodGroup: p.bloodGroup,
                          friendshipStatus: p.friendshipStatus,
                          requestId: p.requestId,
                        };
                        return (
                          <div
                            key={p.id}
                            className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 transition flex items-center justify-between gap-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedProfile(profilePayload)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                              title="प्रोफाइल देखें"
                            >
                              {renderAvatar(p.fullName, p.avatarUrl)}
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-[#1877F2] truncate transition">
                                  {p.fullName}
                                </div>
                                <div className="text-[11px] font-bold text-slate-500 truncate">
                                  {formatProfileId(p.username, p.id)}
                                </div>
                              </div>
                            </button>

                            <div className="shrink-0 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedProfile(profilePayload)}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1877F2] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                title="प्रोफाइल व मैसेज देखें"
                              >
                                <UserIcon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">प्रोफाइल</span>
                              </button>

                              {p.friendshipStatus === 'SELF' ? (
                                <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-bold">
                                  आप
                                </span>
                              ) : p.friendshipStatus === 'FRIENDS' ? (
                                <div className="flex items-center gap-1">
                                  <span className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1">
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>मित्र</span>
                                  </span>
                                  <button
                                    type="button"
                                    disabled={Boolean(isBusy)}
                                    onClick={() => handleUnfriendClick(p.id, p.mobile, p.fullName)}
                                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                                    title="मित्र सूची से हटाएं"
                                  >
                                    <UserMinus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : p.friendshipStatus === 'PENDING_SENT' ? (
                                <button
                                  type="button"
                                  disabled={Boolean(isBusy)}
                                  onClick={() =>
                                    p.requestId &&
                                    handleRespondClick(p.requestId, 'CANCEL', p.fullName)
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-rose-50 text-amber-800 hover:text-rose-700 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>रद्द करें</span>
                                </button>
                              ) : p.friendshipStatus === 'PENDING_RECEIVED' ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={Boolean(isBusy)}
                                    onClick={() =>
                                      p.requestId &&
                                      handleRespondClick(p.requestId, 'ACCEPT', p.fullName)
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    स्वीकार करें
                                  </button>
                                  <button
                                    type="button"
                                    disabled={Boolean(isBusy)}
                                    onClick={() =>
                                      p.requestId &&
                                      handleRespondClick(p.requestId, 'REJECT', p.fullName)
                                    }
                                    className="px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    हटाएं
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={Boolean(isBusy)}
                                  onClick={() => handleSendClick(p)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer transition disabled:opacity-60"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>{isBusy ? 'भेज रहे...' : 'फ्रेंड रिक्वेस्ट'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: INCOMING FRIEND REQUESTS */}
              {activeTab === 'REQUESTS' && (
                <div className="space-y-2.5">
                  {friendshipState.incomingRequests.length === 0 ? (
                    <div className="py-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-1">
                      <UserPlus className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">अभी कोई नई फ्रेंड रिक्वेस्ट नहीं है।</p>
                      <p className="text-[11px] text-slate-500">
                        ऊपर "मोबाइल से खोजें" टैब से किसी भी बड़नगर नागरिक को फ्रेंड रिक्वेस्ट भेजें।
                      </p>
                    </div>
                  ) : (
                    friendshipState.incomingRequests.map((req) => {
                      const reqProfile: SelectedCitizenProfile = {
                        id: req.fromUserId,
                        fullName: req.fromName,
                        username: req.fromUsername,
                        mobile: req.fromMobile,
                        hideMobile: req.fromHideMobile,
                        wardLocality: req.fromWardLocality,
                        avatarUrl: req.fromAvatarUrl,
                        friendshipStatus: 'PENDING_RECEIVED',
                        requestId: req.id,
                      };
                      return (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-white border border-blue-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(reqProfile)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            {renderAvatar(req.fromName, req.fromAvatarUrl)}
                            <div className="min-w-0">
                              <div className="text-sm font-black text-slate-900 group-hover:text-[#1877F2] truncate transition">
                                {req.fromName}
                              </div>
                              <div className="text-[11px] font-bold text-slate-500 truncate">
                                {formatProfileId(req.fromUsername, req.fromUserId)}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedProfile(reqProfile)}
                              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1877F2] text-xs font-bold cursor-pointer transition"
                            >
                              प्रोफाइल
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === req.id}
                              onClick={() => handleRespondClick(req.id, 'ACCEPT', req.fromName)}
                              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs transition"
                            >
                              ✓ स्वीकार करें
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === req.id}
                              onClick={() => handleRespondClick(req.id, 'REJECT', req.fromName)}
                              className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                            >
                              हटाएं
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 3: CONNECTED FRIENDS */}
              {activeTab === 'FRIENDS' && (
                <div className="space-y-3">
                  {friendshipState.friends.length > 0 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={friendFilter}
                        onChange={(e) => setFriendFilter(e.target.value)}
                        placeholder="अपने मित्रों में नाम या प्रोफाइल ID से खोजें..."
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#1877F2]"
                      />
                    </div>
                  )}

                  {filteredFriends.length === 0 ? (
                    <div className="py-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-2">
                      <Users className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">
                        {friendshipState.friends.length === 0
                          ? 'अभी आपके कोई जुड़े हुए मित्र नहीं हैं।'
                          : 'इस खोज के अनुसार कोई मित्र नहीं मिला।'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('SEARCH')}
                        className="px-4 py-2 rounded-xl bg-[#1877F2] text-white text-xs font-bold cursor-pointer"
                      >
                        मोबाइल नंबर से मित्र खोजें
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredFriends.map((f) => {
                        const friendProfile: SelectedCitizenProfile = {
                          id: f.userId,
                          fullName: f.fullName,
                          username: f.username,
                          mobile: f.mobile,
                          hideMobile: f.hideMobile,
                          wardLocality: f.wardLocality,
                          avatarUrl: f.avatarUrl,
                          friendshipStatus: 'FRIENDS',
                          requestId: f.requestId,
                        };
                        return (
                          <div
                            key={f.requestId || f.userId}
                            className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 transition flex items-center justify-between gap-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedProfile(friendProfile)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                            >
                              {renderAvatar(f.fullName, f.avatarUrl)}
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-[#1877F2] truncate transition">
                                  {f.fullName}
                                </div>
                                <div className="text-[11px] font-bold text-slate-500 truncate">
                                  {formatProfileId(f.username, f.userId)}
                                </div>
                              </div>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setSelectedProfile(friendProfile)}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1877F2] text-[11px] font-bold cursor-pointer transition"
                              >
                                प्रोफाइल
                              </button>
                              <button
                                type="button"
                                disabled={busyKey === (f.userId || f.mobile)}
                                onClick={() => handleUnfriendClick(f.userId, f.mobile, f.fullName)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                                <span>हटाएं</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: SENT REQUESTS */}
              {activeTab === 'SENT' && (
                <div className="space-y-2.5">
                  {friendshipState.outgoingRequests.length === 0 ? (
                    <div className="py-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-1">
                      <Send className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">कोई लंबित भेजी गई रिक्वेस्ट नहीं है।</p>
                    </div>
                  ) : (
                    friendshipState.outgoingRequests.map((req) => {
                      const sentProfile: SelectedCitizenProfile = {
                        id: req.toUserId,
                        fullName: req.toName,
                        username: req.toUsername,
                        mobile: req.toMobile,
                        hideMobile: req.toHideMobile,
                        wardLocality: req.toWardLocality,
                        avatarUrl: req.toAvatarUrl,
                        friendshipStatus: 'PENDING_SENT',
                        requestId: req.id,
                      };
                      return (
                        <div
                          key={req.id}
                          className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 transition flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(sentProfile)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            {renderAvatar(req.toName, req.toAvatarUrl)}
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-[#1877F2] truncate transition">
                                {req.toName}
                              </div>
                              <div className="text-[11px] font-bold text-slate-500 truncate">
                                {formatProfileId(req.toUsername, req.toUserId)}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedProfile(sentProfile)}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1877F2] text-[11px] font-bold cursor-pointer transition"
                            >
                              प्रोफाइल
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === req.id}
                              onClick={() => handleRespondClick(req.id, 'CANCEL', req.toName)}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[11px] font-bold cursor-pointer transition"
                            >
                              रद्द करें
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
