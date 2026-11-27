import React, { useCallback, useEffect, useState } from 'react';
import { Download, PhoneCall, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { BloodDonorCallLog, BloodDonorCallerSummary, User } from '../types';

interface AdminBloodCallAuditCardProps {
  currentAdminUser?: User | null;
}

function formatHindiDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const AdminBloodCallAuditCard: React.FC<AdminBloodCallAuditCardProps> = ({
  currentAdminUser,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCalls, setTotalCalls] = useState(0);
  const [todayCalls, setTodayCalls] = useState(0);
  const [uniqueCallers, setUniqueCallers] = useState(0);
  const [userSummaries, setUserSummaries] = useState<BloodDonorCallerSummary[]>([]);
  const [recentLogs, setRecentLogs] = useState<BloodDonorCallLog[]>([]);
  const [expandedCallerKey, setExpandedCallerKey] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<'BY_USER' | 'RECENT'>('BY_USER');

  const getAdminHeaders = useCallback((): Record<string, string> => {
    return {
      'x-admin-user-id': String(currentAdminUser?.id || 'super-admin'),
      'x-admin-mobile': String(currentAdminUser?.mobile || ''),
      'x-admin-email': String(currentAdminUser?.email || ''),
      'x-admin-username': String(currentAdminUser?.username || ''),
    };
  }, [currentAdminUser]);

  const fetchCallAuditLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/blood-call-logs', {
        cache: 'no-store',
        headers: getAdminHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setError(data?.message || 'कॉल ऑडिट रिपोर्ट लोड करने में त्रुटि आई।');
        return;
      }
      setTotalCalls(Number(data.totalCalls || 0));
      setTodayCalls(Number(data.todayCalls || 0));
      setUniqueCallers(Number(data.uniqueCallers || 0));
      setUserSummaries(Array.isArray(data.userSummaries) ? data.userSummaries : []);
      setRecentLogs(Array.isArray(data.recentLogs) ? data.recentLogs : []);
    } catch {
      setError('नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।');
    } finally {
      setLoading(false);
    }
  }, [getAdminHeaders]);

  useEffect(() => {
    fetchCallAuditLogs();
  }, [fetchCallAuditLogs]);

  const handleDownloadCsv = async () => {
    try {
      const res = await fetch('/api/admin/blood-call-logs/export.csv', {
        headers: getAdminHeaders(),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'barnagar-blood-donor-call-logs.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>रक्तदाता कॉल ऑडिट एवं यूजर कॉल रिपोर्ट (केवल एडमिन)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            किस सत्यापित यूजर ने यहाँ से कितने रक्तदाताओं को कॉल किया — यह जानकारी केवल एडमिन को दिखाई देती है
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchCallAuditLogs}
            disabled={loading}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>रिफ्रेश</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={totalCalls === 0}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV एक्सपोर्ट</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">कुल सत्यापित कॉल्स</span>
          <span className="text-xl font-black text-slate-900 tabular-nums">{totalCalls}</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <span className="text-[11px] font-semibold text-emerald-800 block">आज की कॉल्स</span>
          <span className="text-xl font-black text-emerald-900 tabular-nums">{todayCalls}</span>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
          <span className="text-[11px] font-semibold text-blue-800 block">कॉल करने वाले यूजर</span>
          <span className="text-xl font-black text-blue-900 tabular-nums">{uniqueCallers}</span>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl max-w-sm">
        <button
          type="button"
          onClick={() => setViewTab('BY_USER')}
          className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            viewTab === 'BY_USER'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>यूजर-वार गिनती ({userSummaries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setViewTab('RECENT')}
          className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            viewTab === 'RECENT'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>हाल के कॉल लॉग ({recentLogs.length})</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {!loading && totalCalls === 0 ? (
        <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          अभी तक किसी यूजर ने Click-to-Call के माध्यम से रक्तदाता को कॉल नहीं किया है। जैसे ही कोई सत्यापित यूजर कॉल करेगा, उसकी संख्या और विवरण यहाँ दिखाई देगा।
        </div>
      ) : viewTab === 'BY_USER' ? (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {userSummaries.map((u) => {
            const isExpanded = expandedCallerKey === u.callerKey;
            return (
              <div
                key={u.callerKey}
                className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedCallerKey(isExpanded ? null : u.callerKey)}
                  className="w-full p-3 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {u.callerName}
                      {u.callerUsername ? (
                        <span className="font-normal text-slate-500 ml-1">@{u.callerUsername}</span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      मोबाइल: {u.callerMobile} · अंतिम कॉल: {formatHindiDateTime(u.lastCalledAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <div>
                      <span className="text-xs font-black text-red-700 tabular-nums block">
                        {u.totalCalls} कुल कॉल
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                        {u.uniqueDonorsCalled} अलग रक्तदाता
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-blue-700">
                      {isExpanded ? 'छुपाएं ▲' : 'विवरण ▼'}
                    </span>
                  </div>
                </button>

                {isExpanded && u.calledDonors.length > 0 && (
                  <div className="border-t border-slate-200 bg-white p-3 space-y-1.5">
                    {u.calledDonors.map((cd, idx) => (
                      <div
                        key={`${cd.donorId}-${cd.calledAt}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-100 last:border-b-0"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-red-700 mr-1.5">{cd.donorBloodGroup}</span>
                          <span className="font-bold text-slate-900">{cd.donorName}</span>
                          <span className="text-slate-500"> · {cd.reason}</span>
                        </div>
                        <span className="text-slate-400 tabular-nums shrink-0">
                          {formatHindiDateTime(cd.calledAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {recentLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="font-bold text-slate-900">
                  {log.callerName} ({log.callerMobile}) →{' '}
                  <span className="text-red-700">
                    {log.donorName} ({log.donorBloodGroup})
                  </span>
                </div>
                <div className="text-[11px] text-slate-600">
                  कारण: {log.reason}
                  {log.note ? ` · ${log.note}` : ''}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                {formatHindiDateTime(log.calledAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
