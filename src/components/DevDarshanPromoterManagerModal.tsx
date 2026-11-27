import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  UserCheck,
  Search,
  Plus,
  Trash2,
  Edit3,
  Check,
  MapPin,
  ShieldCheck,
  Phone,
  AtSign,
  Power,
  AlertCircle,
} from 'lucide-react';
import { DevDarshanPromoterAssignment, User } from '../types';

interface DevDarshanPromoterManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  promoters: DevDarshanPromoterAssignment[];
  currentUser?: User | null;
  onAssignPromoter: (payload: {
    userId?: string;
    userName: string;
    userMobile?: string;
    username?: string;
    templeName: string;
    templeAddress: string;
    defaultCaption?: string;
  }) => Promise<void>;
  onUpdatePromoter: (
    id: string,
    payload: Partial<DevDarshanPromoterAssignment>
  ) => Promise<void>;
  onDeletePromoter: (id: string) => Promise<void>;
}

export const DevDarshanPromoterManagerModal: React.FC<
  DevDarshanPromoterManagerModalProps
> = ({
  isOpen,
  onClose,
  promoters,
  onAssignPromoter,
  onUpdatePromoter,
  onDeletePromoter,
}) => {
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [userMobile, setUserMobile] = useState('');
  const [username, setUsername] = useState('');
  const [templeName, setTempleName] = useState('');
  const [templeAddress, setTempleAddress] = useState('');
  const [defaultCaption, setDefaultCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingUsers(true);
    fetch('/api/users')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.users)) {
          setRegisteredUsers(data.users);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return registeredUsers.slice(0, 8);
    return registeredUsers
      .filter((u) => {
        const name = (u.fullName || '').toLowerCase();
        const mob = String(u.mobile || '').toLowerCase();
        const uname = String(u.username || '').toLowerCase();
        return name.includes(q) || mob.includes(q) || uname.includes(q);
      })
      .slice(0, 10);
  }, [registeredUsers, userSearch]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setSelectedUserId('');
    setUserName('');
    setUserMobile('');
    setUsername('');
    setTempleName('');
    setTempleAddress('');
    setDefaultCaption('');
    setErrorMsg(null);
  };

  const handlePickUser = (u: User) => {
    setSelectedUserId(u.id || '');
    setUserName(u.fullName || '');
    setUserMobile(String(u.mobile || '').replace(/\D/g, '').slice(-10));
    setUsername(String(u.username || '').replace(/^@+/, ''));
    setUserSearch('');
    setErrorMsg(null);
  };

  const handleStartEdit = (item: DevDarshanPromoterAssignment) => {
    setEditingId(item.id);
    setSelectedUserId(item.userId || '');
    setUserName(item.userName || '');
    setUserMobile(item.userMobile || '');
    setUsername(item.username || '');
    setTempleName(item.templeName || '');
    setTempleAddress(item.templeAddress || '');
    setDefaultCaption(item.defaultCaption || '');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = userName.trim();
    const cleanMob = userMobile.replace(/\D/g, '').slice(-10);
    const cleanUname = username.trim().replace(/^@+/, '');
    const cleanTemple = templeName.trim();
    const cleanAddr = templeAddress.trim();

    if (!cleanName) {
      setErrorMsg('कृपया प्रमोट करने के लिए यूजर चुनें या नाम लिखें।');
      return;
    }
    if (!selectedUserId && cleanMob.length !== 10 && !cleanUname) {
      setErrorMsg('कृपया यूजर का 10 अंकों का मोबाइल नंबर या यूजरनेम दर्ज करें ताकि लॉगिन पर पहचान हो सके।');
      return;
    }
    if (!cleanTemple || !cleanAddr) {
      setErrorMsg('कृपया मंदिर का नाम और मंदिर का पूरा पता पहले से भरें।');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await onUpdatePromoter(editingId, {
          userName: cleanName,
          userMobile: cleanMob.length === 10 ? cleanMob : undefined,
          username: cleanUname || undefined,
          templeName: cleanTemple,
          templeAddress: cleanAddr,
          defaultCaption: defaultCaption.trim() || undefined,
        });
        setSuccessMsg('मंदिर प्रमोटर की पूर्व-भरी जानकारी अपडेट हो गई!');
      } else {
        await onAssignPromoter({
          userId: selectedUserId || undefined,
          userName: cleanName,
          userMobile: cleanMob.length === 10 ? cleanMob : undefined,
          username: cleanUname || undefined,
          templeName: cleanTemple,
          templeAddress: cleanAddr,
          defaultCaption: defaultCaption.trim() || undefined,
        });
        setSuccessMsg(`${cleanName} को "${cleanTemple}" के देव दर्शन हेतु प्रमोट कर दिया गया!`);
      }
      resetForm();
      window.setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'सहेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: DevDarshanPromoterAssignment) => {
    setBusyRowId(item.id);
    setErrorMsg(null);
    try {
      await onUpdatePromoter(item.id, { isActive: !item.isActive });
    } catch (err: any) {
      setErrorMsg(err?.message || 'स्थिति बदलने में समस्या आई।');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyRowId(id);
    setErrorMsg(null);
    try {
      await onDeletePromoter(id);
      if (editingId === id) resetForm();
    } catch (err: any) {
      setErrorMsg(err?.message || 'प्रमोटर हटाने में समस्या आई।');
    } finally {
      setBusyRowId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold leading-tight truncate">
                देव दर्शन — मंदिर प्रमोटर व पूर्व-भरी जानकारी (Admin)
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                जिस यूजर को जिस मंदिर के लिए प्रमोट करेंगे, फोटो डालते समय उसे उस मंदिर की जानकारी पहले से भरी हुई दिखेगी।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Add / Edit Promoter Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                {editingId
                  ? 'प्रमोटर व मंदिर जानकारी अपडेट करें'
                  : 'नया देव दर्शन मंदिर प्रमोटर जोड़ें'}
              </h4>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  नया जोड़ने पर लौटें
                </button>
              )}
            </div>

            {/* Registered User Search Picker */}
            {!editingId && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  पंजीकृत यूजर खोजें और चुनें (नाम / मोबाइल / यूजरनेम)
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={
                      loadingUsers
                        ? 'पंजीकृत यूजर लोड हो रहे हैं...'
                        : 'यूजर का नाम, मोबाइल या @username टाइप करें...'
                    }
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                  />
                </div>
                {userSearch.trim().length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? (
                      <div className="p-2.5 text-xs text-slate-500 text-center">
                        कोई मिलता-जुलता पंजीकृत यूजर नहीं मिला — आप नीचे सीधे नाम व मोबाइल भर सकते हैं।
                      </div>
                    ) : (
                      filteredUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handlePickUser(u)}
                          className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {u.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {u.mobile ? `${u.mobile}` : ''}
                              {u.username ? ` · @${String(u.username).replace(/^@+/, '')}` : ''}
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-amber-700 shrink-0">
                            चुनें
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* User Identity Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  प्रमोटर का नाम *
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="जैसे पं. राजेश शर्मा"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  मोबाइल नंबर (10 अंक) *
                </label>
                <input
                  type="tel"
                  value={userMobile}
                  onChange={(e) =>
                    setUserMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="98XXXXXXXX"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  यूजरनेम (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                  placeholder="username"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            {/* Pre-filled Temple Details written by Admin */}
            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="text-xs font-bold text-amber-900">
                मंदिर की पूर्व-निर्धारित जानकारी (फोटो डालते समय प्रमोटर को पहले से भरी हुई दिखेगी)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    मंदिर का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    value={templeName}
                    onChange={(e) => setTempleName(e.target.value)}
                    placeholder="उदा. श्री बुद्धेश्वर महादेव मंदिर"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    मंदिर का पूरा पता *
                  </label>
                  <input
                    type="text"
                    required
                    value={templeAddress}
                    onChange={(e) => setTempleAddress(e.target.value)}
                    placeholder="उदा. डाबरी चौक, बड़नगर, जिला उज्जैन"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  पूर्व-भरा दर्शन संदेश / आरती समय (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={defaultCaption}
                  onChange={(e) => setDefaultCaption(e.target.value)}
                  placeholder="उदा. प्रातः श्रृंगार एवं महाआरती दर्शन — जय महाकाल!"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60 min-h-[42px]"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'सहेजा जा रहा है...'
                    : editingId
                    ? 'बदलाव सहेजें'
                    : 'प्रमोटर जोड़ें व सहेजें'}
                </span>
              </button>
            </div>
          </form>

          {/* Existing Promoted Temple Users List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                प्रमोट किए गए मंदिर सेवक ({promoters.length})
              </h4>
              <span className="text-[11px] text-slate-500">
                एडमिन सभी मंदिरों के फोटो स्वयं भी डाल सकते हैं
              </span>
            </div>

            {promoters.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                अभी कोई देव दर्शन मंदिर प्रमोटर नहीं जोड़ा गया है। ऊपर फॉर्म से किसी यूजर को मंदिर सौंपें।
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
                {promoters.map((p) => (
                  <div
                    key={p.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      p.isActive ? '' : 'bg-slate-50 opacity-70'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {p.templeName}
                        </span>
                        <span className="text-[11px] text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            p.isActive ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {p.isActive ? 'सक्रिय' : 'रोका गया'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{p.templeAddress}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                          {p.userName}
                        </span>
                        {p.userMobile && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {p.userMobile}
                          </span>
                        )}
                        {p.username && (
                          <span className="inline-flex items-center gap-1">
                            <AtSign className="w-3 h-3 text-slate-400" />
                            {p.username}
                          </span>
                        )}
                      </div>
                      {p.defaultCaption && (
                        <div className="text-[11px] text-slate-500 italic">
                          संदेश: {p.defaultCaption}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyRowId === p.id}
                        onClick={() => handleStartEdit(p)}
                        className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="मंदिर जानकारी एडिट करें"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyRowId === p.id}
                        onClick={() => handleToggleActive(p)}
                        className={`p-2 rounded-lg border cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center ${
                          p.isActive
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                        }`}
                        title={p.isActive ? 'अस्थायी रूप से रोकें' : 'पुनः सक्रिय करें'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyRowId === p.id}
                        onClick={() => handleDelete(p.id)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
                        title="प्रमोशन हटाएं"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
