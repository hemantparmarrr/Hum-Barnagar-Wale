import React, { useState, useMemo } from 'react';
import {
  Bell,
  Heart,
  MessageCircle,
  Megaphone,
  AlertTriangle,
  CheckCheck,
  Star,
  ShieldCheck,
  Search,
  RefreshCw,
  Volume2,
  ExternalLink,
  Clock,
  CheckCircle2,
  Filter,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppNotification, User } from '../types';

interface NotificationCenterViewProps {
  notifications: AppNotification[];
  currentUser: User | null;
  isAdmin?: boolean;
  onMarkNotificationRead: (notificationId?: string) => void;
  onSelectNotification: (notif: AppNotification) => void;
  onDeleteNotification?: (id: string) => Promise<void> | void;
  onRefreshNotifications: () => Promise<void> | void;
  onTestNotificationSound: () => void;
}

type CategoryFilter = 'ALL' | 'UNREAD' | 'BROADCAST' | 'SOCIAL' | 'CIVIC';

export const NotificationCenterView: React.FC<NotificationCenterViewProps> = ({
  notifications = [],
  currentUser,
  isAdmin = false,
  onMarkNotificationRead,
  onSelectNotification,
  onDeleteNotification,
  onRefreshNotifications,
  onTestNotificationSound,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const readerKey = currentUser?.mobile || currentUser?.username || 'guest';

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [notifications]);

  const stats = useMemo(() => {
    const total = sortedNotifications.length;
    const unread = sortedNotifications.filter((n) => !n.readBy?.includes(readerKey)).length;
    const read = total - unread;
    const broadcast = sortedNotifications.filter(
      (n) =>
        n.targetType === 'ALL' ||
        n.type === 'SUPER_ADMIN_POST' ||
        n.type === 'SUPER_ADMIN_NEWS'
    ).length;
    return { total, unread, read, broadcast };
  }, [sortedNotifications, readerKey]);

  const filteredNotifications = useMemo(() => {
    return sortedNotifications.filter((n) => {
      const isUnread = !n.readBy?.includes(readerKey);

      if (categoryFilter === 'UNREAD' && !isUnread) return false;
      if (categoryFilter === 'BROADCAST') {
        const isBroadcast =
          n.targetType === 'ALL' ||
          n.type === 'SUPER_ADMIN_POST' ||
          n.type === 'SUPER_ADMIN_NEWS';
        if (!isBroadcast) return false;
      }
      if (categoryFilter === 'SOCIAL') {
        const isSocial =
          n.type === 'POST_LIKE' ||
          n.type === 'POST_COMMENT' ||
          n.type === 'SUPER_ADMIN_POST' ||
          n.referenceTab === 'home';
        if (!isSocial) return false;
      }
      if (categoryFilter === 'CIVIC') {
        const isCivic =
          n.type === 'COMPLAINT_LIKE' ||
          n.type === 'COMPLAINT_COMMENT' ||
          n.type === 'BUSINESS_FEEDBACK' ||
          n.type === 'SECTION_ENTRY' ||
          (n.referenceTab && n.referenceTab !== 'home');
        if (!isCivic) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchTitle = (n.title || '').toLowerCase().includes(q);
        const matchMsg = (n.message || '').toLowerCase().includes(q);
        const matchActor = (n.actorName || '').toLowerCase().includes(q);
        const matchSec = (n.sectionName || '').toLowerCase().includes(q);
        if (!matchTitle && !matchMsg && !matchActor && !matchSec) return false;
      }

      return true;
    });
  }, [sortedNotifications, categoryFilter, searchQuery, readerKey]);

  const getNotifIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'POST_LIKE':
      case 'COMPLAINT_LIKE':
        return <Heart className="w-5 h-5 text-pink-600 fill-pink-500 shrink-0" />;
      case 'POST_COMMENT':
      case 'COMPLAINT_COMMENT':
        return <MessageCircle className="w-5 h-5 text-blue-600 shrink-0" />;
      case 'BUSINESS_FEEDBACK':
        return <Star className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />;
      case 'SECTION_ENTRY':
        return <Bell className="w-5 h-5 text-emerald-600 shrink-0" />;
      case 'SUPER_ADMIN_POST':
        return <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />;
      case 'SUPER_ADMIN_NEWS':
        return <Megaphone className="w-5 h-5 text-purple-600 shrink-0" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0" />;
    }
  };

  const getNotifCategoryBadge = (n: AppNotification) => {
    if (n.type === 'BUSINESS_FEEDBACK') {
      return {
        label: '⭐ प्रतिष्ठान फीडबैक',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    if (n.targetType === 'ALL' || n.type === 'SUPER_ADMIN_POST' || n.type === 'SUPER_ADMIN_NEWS') {
      return {
        label: '📢 सार्वजनिक एडमिन प्रसारण',
        className: 'bg-purple-50 text-purple-800 border-purple-200',
      };
    }
    if (n.targetType === 'ADMIN') {
      return {
        label: '🛡️ एडमिन सेक्शन अलर्ट',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    }
    return {
      label: '👤 व्यक्तिगत सूचना',
      className: 'bg-blue-50 text-blue-800 border-blue-200',
    };
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshNotifications();
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-12">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-indigo-900 rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-blue-700/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-orange-200 text-xs font-bold">
              <Bell className="w-3.5 h-3.5 text-orange-300" />
              <span>हम बड़नगर वाले — सूचना एवं अलर्ट लॉग</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2.5">
              <span>नोटिफिकेशन सेंटर</span>
              {stats.unread > 0 && (
                <span className="text-xs bg-orange-500 text-white font-black px-2.5 py-0.5 rounded-full">
                  {stats.unread} नए
                </span>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed max-w-2xl">
              आपके पिछले सभी अलर्ट, एडमिन घोषणाएं, पोस्ट लाइक/कमेंट, खोया-पाया केंद्र, समाचार, जनता की राय और जनमत पोल की सूचनाओं का संपूर्ण इतिहास।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onTestNotificationSound}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer border border-white/20"
              title="नोटिफिकेशन साउंड चेक करें"
            >
              <Volume2 className="w-4 h-4 text-amber-300" />
              <span>साउंड सुनें</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer border border-white/20"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>रिफ्रेश</span>
            </button>

            {stats.unread > 0 && (
              <button
                type="button"
                onClick={() => onMarkNotificationRead()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black transition cursor-pointer shadow-sm"
              >
                <CheckCheck className="w-4 h-4" />
                <span>सभी पढ़ें ({stats.unread})</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-white/15">
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-blue-200 font-semibold">कुल सूचना इतिहास</div>
            <div className="text-lg sm:text-xl font-black text-white mt-0.5 tabular-nums">
              {stats.total}
            </div>
          </div>
          <div className="bg-orange-500/20 rounded-xl p-3 border border-orange-300/30">
            <div className="text-[11px] text-orange-200 font-semibold">अपठित (Unread)</div>
            <div className="text-lg sm:text-xl font-black text-orange-300 mt-0.5 tabular-nums">
              {stats.unread}
            </div>
          </div>
          <div className="bg-emerald-500/20 rounded-xl p-3 border border-emerald-300/30">
            <div className="text-[11px] text-emerald-200 font-semibold">पठित (Read)</div>
            <div className="text-lg sm:text-xl font-black text-emerald-300 mt-0.5 tabular-nums">
              {stats.read}
            </div>
          </div>
          <div className="bg-purple-500/20 rounded-xl p-3 border border-purple-300/30">
            <div className="text-[11px] text-purple-200 font-semibold">सार्वजनिक व एडमिन अलर्ट</div>
            <div className="text-lg sm:text-xl font-black text-purple-200 mt-0.5 tabular-nums">
              {stats.broadcast}
            </div>
          </div>
        </div>
      </div>

      {/* Search & Category Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="सूचना का शीर्षक, संदेश, भेजने वाले का नाम या सेक्शन खोजें..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-blue-600 bg-slate-50/60"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 px-2 shrink-0">
            <Filter className="w-3.5 h-3.5" />
            फ़िल्टर:
          </span>
          {(
            [
              { id: 'ALL', label: `सभी (${stats.total})` },
              { id: 'UNREAD', label: `अपठित (${stats.unread})` },
              { id: 'BROADCAST', label: `एडमिन व सार्वजनिक (${stats.broadcast})` },
              { id: 'SOCIAL', label: 'सोशल संवाद व कमेंट' },
              { id: 'CIVIC', label: 'खोया-पाया, समाचार व अन्य' },
            ] as { id: CategoryFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                categoryFilter === tab.id
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notification History Timeline List */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black text-slate-800">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>सूचनाओं का क्रमानुसार इतिहास ({filteredNotifications.length})</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            नवीनतम से पुरानी सूचनाएं
          </span>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
              <Bell className="w-7 h-7 text-slate-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-800">
                इस श्रेणी में कोई सूचना या अलर्ट नहीं मिला
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                जब भी एडमिन द्वारा कोई नई पोस्ट, खोया-पाया सूचना, समाचार, जनता की राय या पोल डाला जाएगा अथवा आपकी पोस्ट पर लाइक/कमेंट आएगा, तो उसका पूरा इतिहास यहाँ सुरक्षित रहेगा।
              </p>
            </div>
            {categoryFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('ALL');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
              >
                सभी सूचनाएं देखें
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotifications.map((n) => {
              const isUnread = !n.readBy?.includes(readerKey);
              const badge = getNotifCategoryBadge(n);
              const createdDate = new Date(n.createdAt);
              const formattedDate = !Number.isNaN(createdDate.getTime())
                ? createdDate.toLocaleDateString('hi-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : n.createdAt;

              return (
                <div
                  key={n.id}
                  className={`p-4 sm:p-5 transition hover:bg-slate-50/80 ${
                    isUnread ? 'bg-blue-50/50 border-l-4 border-l-orange-500' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`p-2.5 rounded-2xl border shadow-2xs shrink-0 mt-0.5 ${
                        isUnread
                          ? 'bg-white border-blue-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {getNotifIcon(n.type)}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      {/* Badges & Timestamp */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {n.sectionName && (
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                              📌 {n.sectionName}
                            </span>
                          )}
                          {isUnread ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-orange-500 text-white">
                              ● नया अलर्ट
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              पढ़ा गया
                            </span>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formattedDate}</span>
                        </div>
                      </div>

                      {/* Title & Full Message */}
                      <div className="space-y-1">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                          {n.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {n.message}
                        </p>
                      </div>

                      {/* Footer: Actor & Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <div className="text-[11px] text-slate-500 font-semibold">
                          {n.actorName ? `प्रेषक / संबंधित: ${n.actorName}` : 'हम बड़नगर वाले पोर्टल'}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isUnread && (
                            <button
                              type="button"
                              onClick={() => onMarkNotificationRead(n.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
                            >
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>पढ़ा हुआ चिह्नित करें</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onMarkNotificationRead(n.id);
                              onSelectNotification(n);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-800 text-white text-xs font-bold transition cursor-pointer shadow-2xs"
                          >
                            <span>संबंधित पोस्ट / सेक्शन खोलें</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {isAdmin && onDeleteNotification && (
                            <button
                              type="button"
                              onClick={() => onDeleteNotification(n.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold transition cursor-pointer"
                              title="एडमिन: सूचना स्थायी रूप से हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>हटाएं</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
