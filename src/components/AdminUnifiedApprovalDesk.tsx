import React, { useState, useEffect, useCallback } from 'react';
import {
  Store,
  Hospital,
  Home,
  Wrench,
  CheckCircle,
  XCircle,
  RefreshCw,
  Phone,
  Trash2,
  Clock,
  AlertTriangle,
  User as UserIcon,
  FileText,
} from 'lucide-react';
import {
  AbandonedFormDraft,
  AvashyaktaWorkerProfile,
  BusinessListing,
  HospitalListing,
  RentalItem,
  User,
} from '../types';
import { sanitizeImageSrc } from '../utils/security';

interface AdminUnifiedApprovalDeskProps {
  currentUser: User | null | undefined;
  businesses: BusinessListing[];
  hospitals?: HospitalListing[];
  avashyaktaList?: AvashyaktaWorkerProfile[];
  onApproveBusiness?: (id: string) => Promise<void>;
  onRejectBusiness?: (id: string) => Promise<void>;
  onApproveHospital?: (id: string) => Promise<void>;
  onRejectHospital?: (id: string) => Promise<void>;
  onApproveAvashyakta?: (id: string) => Promise<void>;
  onRejectAvashyakta?: (id: string) => Promise<void>;
  onApproveRental?: (id: string) => Promise<void>;
  onRejectRental?: (id: string) => Promise<void>;
}

type UnifiedApprovalRow = {
  module: 'directory' | 'hospitals' | 'rentals' | 'avashyakta';
  moduleLabel: string;
  sahyogLabel: string;
  id: string;
  title: string;
  subtitle: string;
  contactNumber?: string;
  address?: string;
  description?: string;
  imageUrl?: string;
  receiptNumber?: string;
  utrNumber?: string;
  submittedByName?: string;
  submittedByUsername?: string;
  submittedByMobile?: string;
  approvalStatus: 'PENDING_APPROVAL' | 'PENDING_PAYMENT';
  createdAt?: string;
};

const MODULE_META: Record<
  UnifiedApprovalRow['module'],
  { label: string; sahyog: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  directory: {
    label: 'स्थानीय बाजार',
    sahyog: 'व्यावसायिक सहयोग',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    Icon: Store,
  },
  hospitals: {
    label: 'अस्पताल और क्लिनिक',
    sahyog: 'व्यावसायिक सहयोग',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Icon: Hospital,
  },
  rentals: {
    label: 'किराए पर उपलब्ध',
    sahyog: 'व्यक्तिगत सहयोग',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    Icon: Home,
  },
  avashyakta: {
    label: 'आवश्यकता',
    sahyog: 'व्यक्तिगत सहयोग',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-200',
    Icon: Wrench,
  },
};

function formatTimeIst(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('hi-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdminUnifiedApprovalDesk: React.FC<AdminUnifiedApprovalDeskProps> = ({
  currentUser,
  businesses,
  hospitals = [],
  avashyaktaList = [],
  onApproveBusiness,
  onRejectBusiness,
  onApproveHospital,
  onRejectHospital,
  onApproveAvashyakta,
  onRejectAvashyakta,
  onApproveRental,
  onRejectRental,
}) => {
  const [subTab, setSubTab] = useState<'APPROVALS' | 'ABANDONED'>('APPROVALS');
  const [moduleFilter, setModuleFilter] = useState<
    'ALL' | 'directory' | 'hospitals' | 'rentals' | 'avashyakta'
  >('ALL');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [processingKey, setProcessingKey] = useState<string | null>(null);

  const [serverPendingRentals, setServerPendingRentals] = useState<RentalItem[]>([]);
  const [serverPendingPaymentRentals, setServerPendingPaymentRentals] = useState<RentalItem[]>([]);
  const [serverPendingHospitals, setServerPendingHospitals] = useState<HospitalListing[]>([]);
  const [serverPendingPaymentHospitals, setServerPendingPaymentHospitals] = useState<HospitalListing[]>([]);
  const [serverPendingAvashyakta, setServerPendingAvashyakta] = useState<AvashyaktaWorkerProfile[]>([]);
  const [serverPendingPaymentAvashyakta, setServerPendingPaymentAvashyakta] = useState<AvashyaktaWorkerProfile[]>([]);
  const [abandonedDrafts, setAbandonedDrafts] = useState<AbandonedFormDraft[]>([]);

  const buildHeaders = useCallback(
    (): Record<string, string> => ({
      'Content-Type': 'application/json',
      'x-admin-user-id': String(currentUser?.id || ''),
      'x-admin-mobile': String(currentUser?.mobile || ''),
      'x-admin-email': String(currentUser?.email || ''),
      'x-admin-username': String(currentUser?.username || ''),
    }),
    [currentUser]
  );

  const fetchUnifiedQueue = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/pending-approvals', {
        headers: buildHeaders(),
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.success) {
        setServerPendingRentals(Array.isArray(json.pendingApproval?.rentals) ? json.pendingApproval.rentals : []);
        setServerPendingPaymentRentals(Array.isArray(json.pendingPayment?.rentals) ? json.pendingPayment.rentals : []);
        setServerPendingHospitals(Array.isArray(json.pendingApproval?.hospitals) ? json.pendingApproval.hospitals : []);
        setServerPendingPaymentHospitals(Array.isArray(json.pendingPayment?.hospitals) ? json.pendingPayment.hospitals : []);
        setServerPendingAvashyakta(Array.isArray(json.pendingApproval?.avashyakta) ? json.pendingApproval.avashyakta : []);
        setServerPendingPaymentAvashyakta(Array.isArray(json.pendingPayment?.avashyakta) ? json.pendingPayment.avashyakta : []);
        setAbandonedDrafts(Array.isArray(json.abandonedDrafts) ? json.abandonedDrafts : []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, [currentUser, buildHeaders]);

  useEffect(() => {
    fetchUnifiedQueue();
  }, [fetchUnifiedQueue]);

  // Merge prop + server items cleanly by ID
  const mergeById = <T extends { id: string }>(a: T[], b: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of b) map.set(item.id, item);
    for (const item of a) map.set(item.id, item);
    return Array.from(map.values());
  };

  const allHospitalsPending = mergeById(
    hospitals.filter((h) => h.approvalStatus === 'PENDING_APPROVAL'),
    serverPendingHospitals
  );
  const allHospitalsPayment = mergeById(
    hospitals.filter((h) => h.approvalStatus === 'PENDING_PAYMENT'),
    serverPendingPaymentHospitals
  );
  const allAvashyaktaPending = mergeById(
    avashyaktaList.filter((w) => w.approvalStatus === 'PENDING_APPROVAL'),
    serverPendingAvashyakta
  );
  const allAvashyaktaPayment = mergeById(
    avashyaktaList.filter((w) => w.approvalStatus === 'PENDING_PAYMENT'),
    serverPendingPaymentAvashyakta
  );

  const mapBusinessRow = (
    b: BusinessListing,
    status: 'PENDING_APPROVAL' | 'PENDING_PAYMENT'
  ): UnifiedApprovalRow => ({
    module: 'directory',
    moduleLabel: MODULE_META.directory.label,
    sahyogLabel: MODULE_META.directory.sahyog,
    id: b.id,
    title: b.businessName,
    subtitle: `${b.category} • संचालक: ${b.ownerName}`,
    contactNumber: b.contactNumber,
    address: b.address,
    description: b.description,
    imageUrl: b.imageUrl,
    receiptNumber: b.membershipReceiptNumber,
    utrNumber: b.membershipUtrNumber,
    submittedByName: b.ownerName,
    submittedByUsername: b.ownerUsername,
    submittedByMobile: b.ownerMobile || b.contactNumber,
    approvalStatus: status,
    createdAt: b.createdAt,
  });

  const mapHospitalRow = (
    h: HospitalListing,
    status: 'PENDING_APPROVAL' | 'PENDING_PAYMENT'
  ): UnifiedApprovalRow => ({
    module: 'hospitals',
    moduleLabel: MODULE_META.hospitals.label,
    sahyogLabel: MODULE_META.hospitals.sahyog,
    id: h.id,
    title: h.name,
    subtitle: `${h.hospitalType}${h.chiefDoctor ? ` • डॉ. ${h.chiefDoctor}` : ''}`,
    contactNumber: h.phoneNumber,
    address: h.address,
    description: h.notes || (h.facilities || []).join(', '),
    imageUrl: h.photoUrl,
    receiptNumber: h.membershipReceiptNumber,
    utrNumber: h.membershipUtrNumber,
    submittedByName: h.submittedByName || h.chiefDoctor,
    submittedByUsername: h.submittedByUsername,
    submittedByMobile: h.submittedByMobile || h.phoneNumber,
    approvalStatus: status,
    createdAt: h.createdAt,
  });

  const mapAvashyaktaRow = (
    w: AvashyaktaWorkerProfile,
    status: 'PENDING_APPROVAL' | 'PENDING_PAYMENT'
  ): UnifiedApprovalRow => ({
    module: 'avashyakta',
    moduleLabel: MODULE_META.avashyakta.label,
    sahyogLabel: MODULE_META.avashyakta.sahyog,
    id: w.id,
    title: w.name,
    subtitle: `${w.category} • अनुभव: ${w.experience || 'अनुभवी'}`,
    contactNumber: w.mobile,
    address: w.address,
    description: w.skills || w.description,
    imageUrl: w.imageUrl,
    receiptNumber: w.membershipReceiptNumber,
    utrNumber: w.membershipUtrNumber,
    submittedByName: w.submittedByName || w.name,
    submittedByUsername: w.submittedByUsername || w.ownerUsername,
    submittedByMobile: w.submittedByMobile || w.mobile,
    approvalStatus: status,
    createdAt: w.createdAt,
  });

  const mapRentalRow = (
    r: RentalItem,
    status: 'PENDING_APPROVAL' | 'PENDING_PAYMENT'
  ): UnifiedApprovalRow => ({
    module: 'rentals',
    moduleLabel: MODULE_META.rentals.label,
    sahyogLabel: MODULE_META.rentals.sahyog,
    id: r.id,
    title: r.title,
    subtitle: `${r.categoryTitle || 'किराया'} • ₹${r.rentPrice} (${r.rentUnit}) • ${r.ownerName}`,
    contactNumber: r.contactNumber,
    address: r.locationOrWard,
    description: r.description,
    imageUrl: r.imageUrl || r.images?.[0],
    receiptNumber: r.membershipReceiptNumber,
    utrNumber: r.membershipUtrNumber,
    submittedByName: r.submittedByName || r.ownerName,
    submittedByUsername: r.submittedByUsername || r.addedByUsername,
    submittedByMobile: r.submittedByMobile || r.contactNumber,
    approvalStatus: status,
    createdAt: r.createdAt,
  });

  const pendingApprovalRows: UnifiedApprovalRow[] = [
    ...businesses
      .filter((b) => b.approvalStatus === 'PENDING_APPROVAL')
      .map((b) => mapBusinessRow(b, 'PENDING_APPROVAL')),
    ...allHospitalsPending.map((h) => mapHospitalRow(h, 'PENDING_APPROVAL')),
    ...serverPendingRentals.map((r) => mapRentalRow(r, 'PENDING_APPROVAL')),
    ...allAvashyaktaPending.map((w) => mapAvashyaktaRow(w, 'PENDING_APPROVAL')),
  ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const pendingPaymentRows: UnifiedApprovalRow[] = [
    ...businesses
      .filter((b) => b.approvalStatus === 'PENDING_PAYMENT')
      .map((b) => mapBusinessRow(b, 'PENDING_PAYMENT')),
    ...allHospitalsPayment.map((h) => mapHospitalRow(h, 'PENDING_PAYMENT')),
    ...serverPendingPaymentRentals.map((r) => mapRentalRow(r, 'PENDING_PAYMENT')),
    ...allAvashyaktaPayment.map((w) => mapAvashyaktaRow(w, 'PENDING_PAYMENT')),
  ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const filteredApprovals =
    moduleFilter === 'ALL'
      ? pendingApprovalRows
      : pendingApprovalRows.filter((r) => r.module === moduleFilter);

  const handleApproveRow = async (row: UnifiedApprovalRow) => {
    const key = `${row.module}:${row.id}`;
    setProcessingKey(key);
    try {
      if (row.module === 'directory' && onApproveBusiness) {
        await onApproveBusiness(row.id);
      } else if (row.module === 'hospitals' && onApproveHospital) {
        await onApproveHospital(row.id);
      } else if (row.module === 'avashyakta' && onApproveAvashyakta) {
        await onApproveAvashyakta(row.id);
      } else if (row.module === 'rentals') {
        if (onApproveRental) {
          await onApproveRental(row.id);
        } else {
          const res = await fetch(`/api/rentals/items/${encodeURIComponent(row.id)}/approve`, {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify({ approvedBy: currentUser?.fullName || 'सुपर एडमिन' }),
          });
          if (!res.ok) throw new Error('अप्रूव करने में त्रुटि');
        }
      }
      setNotice(`✅ "${row.title}" (${row.moduleLabel}) को अप्रूव कर लाइव कर दिया गया है!`);
      await fetchUnifiedQueue();
    } catch (err: any) {
      setNotice(`⚠️ ${err?.message || 'अप्रूव करने में समस्या आई।'}`);
    } finally {
      setProcessingKey(null);
    }
  };

  const handleRejectRow = async (row: UnifiedApprovalRow) => {
    const key = `${row.module}:${row.id}`;
    setProcessingKey(key);
    try {
      if (row.module === 'directory' && onRejectBusiness) {
        await onRejectBusiness(row.id);
      } else if (row.module === 'hospitals' && onRejectHospital) {
        await onRejectHospital(row.id);
      } else if (row.module === 'avashyakta' && onRejectAvashyakta) {
        await onRejectAvashyakta(row.id);
      } else if (row.module === 'rentals') {
        if (onRejectRental) {
          await onRejectRental(row.id);
        } else {
          const res = await fetch(`/api/rentals/items/${encodeURIComponent(row.id)}/reject`, {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify({ rejectedBy: currentUser?.fullName || 'सुपर एडमिन' }),
          });
          if (!res.ok) throw new Error('अस्वीकार करने में त्रुटि');
        }
      }
      setNotice(`❌ "${row.title}" (${row.moduleLabel}) का अनुरोध अस्वीकार कर हटा दिया गया।`);
      await fetchUnifiedQueue();
    } catch (err: any) {
      setNotice(`⚠️ ${err?.message || 'अस्वीकार करने में समस्या आई।'}`);
    } finally {
      setProcessingKey(null);
    }
  };

  const handleDeleteAbandonedDraft = async (draftId: string) => {
    setProcessingKey(`draft:${draftId}`);
    try {
      const res = await fetch(`/api/admin/abandoned-drafts/${encodeURIComponent(draftId)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });
      if (res.ok) {
        setAbandonedDrafts((prev) => prev.filter((d) => d.id !== draftId));
      }
    } finally {
      setProcessingKey(null);
    }
  };

  const totalAbandonedCount = abandonedDrafts.length + pendingPaymentRows.length;

  return (
    <div className="bg-white rounded-2xl border-2 border-emerald-300 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              ✅ स्व-पंजीकरण अप्रूवल एवं अधूरे फॉर्म मॉनिटरिंग डेस्क (सभी 4 सेक्शन)
            </h2>
            <p className="text-[11px] text-slate-600 font-semibold">
              किराए पर उपलब्ध • आवश्यकता • स्थानीय बाजार • अस्पताल और क्लिनिक — सहयोग के बाद अप्रूवल व छोड़े गए अधूरे फॉर्म
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchUnifiedQueue}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-50 text-xs font-black cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>रिफ्रेश करें</span>
        </button>
      </div>

      {/* Main Sub-Tabs */}
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('APPROVALS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              subTab === 'APPROVALS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            <span>अप्रूवल हेतु लंबित ({pendingApprovalRows.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('ABANDONED')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              subTab === 'ABANDONED'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>अधूरे व छोड़े गए फॉर्म / सहयोग ({totalAbandonedCount})</span>
          </button>
        </div>

        {subTab === 'APPROVALS' && (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {(
              [
                ['ALL', 'सभी'],
                ['rentals', 'किराए पर'],
                ['avashyakta', 'आवश्यकता'],
                ['directory', 'बाजार'],
                ['hospitals', 'अस्पताल/क्लिनिक'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setModuleFilter(key)}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                  moduleFilter === key
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 space-y-4">
        {notice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-700 hover:text-emerald-950 font-black px-1.5 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* TAB 1: PENDING APPROVALS */}
        {subTab === 'APPROVALS' && (
          <>
            {filteredApprovals.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredApprovals.map((row) => {
                  const meta = MODULE_META[row.module];
                  const Icon = meta.Icon;
                  const key = `${row.module}:${row.id}`;
                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        {row.imageUrl ? (
                          <img
                            src={sanitizeImageSrc(row.imageUrl)}
                            alt={row.title}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-white text-slate-600 flex items-center justify-center border border-slate-200 shrink-0">
                            <Icon className="w-6 h-6" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded border ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-200">
                              ✓ {row.sahyogLabel} पूर्ण
                            </span>
                          </div>

                          <h3 className="text-sm font-black text-slate-900 truncate">{row.title}</h3>
                          <p className="text-[11px] font-bold text-slate-700">{row.subtitle}</p>
                          {row.contactNumber && (
                            <p className="text-[11px] font-bold text-slate-700">
                              📞 {row.contactNumber}
                              {row.submittedByUsername ? ` • @${row.submittedByUsername}` : ''}
                            </p>
                          )}
                          {row.address && (
                            <p className="text-[11px] text-slate-600">📍 {row.address}</p>
                          )}

                          {(row.receiptNumber || row.utrNumber) && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {row.receiptNumber && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                                  रसीद: {row.receiptNumber}
                                </span>
                              )}
                              {row.utrNumber && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-300">
                                  UTR: {row.utrNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {row.description && (
                        <p className="text-[11px] text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 line-clamp-2">
                          {row.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={processingKey === key}
                          onClick={() => handleApproveRow(row)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>
                            {processingKey === key ? 'अप्रूव हो रहा है...' : 'अप्रूव करें व लाइव करें'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={processingKey === key}
                          onClick={() => handleRejectRow(row)}
                          className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>अस्वीकार</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 font-semibold py-2">
                वर्तमान में कोई पूर्ण किया गया अनुरोध एडमिन अप्रूवल हेतु लंबित नहीं है।
              </p>
            )}
          </>
        )}

        {/* TAB 2: ABANDONED HALF-FILLED FORMS & LEFT SAHYOG FORMS */}
        {subTab === 'ABANDONED' && (
          <div className="space-y-4">
            {/* Part A: Submitted Step 1 but Left Sahyog Form (PENDING_PAYMENT) */}
            {pendingPaymentRows.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    मुख्य फॉर्म भरा, पर सहयोग फॉर्म अधूरा छोड़ा ({pendingPaymentRows.length})
                  </span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pendingPaymentRows.map((row) => {
                    const meta = MODULE_META[row.module];
                    const key = `${row.module}:${row.id}`;
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-amber-300 bg-amber-50/60 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded border ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">
                                {row.sahyogLabel} छोड़ा गया
                              </span>
                            </div>
                            <h4 className="text-sm font-black text-slate-900 truncate">
                              {row.title}
                            </h4>
                            <p className="text-[11px] font-bold text-slate-700">{row.subtitle}</p>
                          </div>
                          {row.createdAt && (
                            <span className="text-[10px] text-slate-500 font-semibold shrink-0 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimeIst(row.createdAt)}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-700 bg-white rounded-lg p-2.5 border border-amber-200 space-y-1">
                          <p className="font-bold flex items-center gap-1">
                            <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                            <span>
                              यूजर: {row.submittedByName || 'नागरिक'}
                              {row.submittedByUsername ? ` (@${row.submittedByUsername})` : ''}
                            </span>
                          </p>
                          {row.contactNumber && <p>📞 मोबाइल: {row.contactNumber}</p>}
                          {row.address && <p>📍 पता: {row.address}</p>}
                          {row.description && <p className="text-slate-600">📝 {row.description}</p>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {row.contactNumber && (
                            <a
                              href={`tel:${row.contactNumber}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>कॉल करें</span>
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={processingKey === key}
                            onClick={() => handleApproveRow(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>सीधे अप्रूव करें</span>
                          </button>
                          <button
                            type="button"
                            disabled={processingKey === key}
                            onClick={() => handleRejectRow(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>हटाएं</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Part B: Half-Filled Form Drafts & Left Sahyog Form Drafts */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-rose-600" />
                <span>
                  आधे भरे फॉर्म व छोड़े गए सहयोग फॉर्म का यूजर डेटा ({abandonedDrafts.length})
                </span>
              </h3>

              {abandonedDrafts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {abandonedDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-white">
                              {draft.moduleLabel}
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                                draft.stage === 'LEFT_SAHYOG_FORM'
                                  ? 'bg-rose-100 text-rose-800 border-rose-200'
                                  : 'bg-amber-100 text-amber-900 border-amber-200'
                              }`}
                            >
                              {draft.stage === 'LEFT_SAHYOG_FORM'
                                ? 'सहयोग फॉर्म छोड़ा'
                                : 'आधा फॉर्म छोड़ा'}
                            </span>
                          </div>
                          <p className="text-xs font-black text-slate-900">
                            👤 {draft.userName}
                            {draft.username ? ` (@${draft.username})` : ''}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-600">
                            {draft.userMobile ? `📞 ${draft.userMobile}` : ''}
                            {draft.userWard ? ` • 📍 ${draft.userWard}` : ''}
                            {draft.userEmail ? ` • ✉️ ${draft.userEmail}` : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0 space-y-1">
                          <span className="block text-[10px] text-slate-500 font-semibold">
                            {formatTimeIst(draft.updatedAt)}
                          </span>
                          <button
                            type="button"
                            disabled={processingKey === `draft:${draft.id}`}
                            onClick={() => handleDeleteAbandonedDraft(draft.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-slate-200 text-[10px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>हटाएं</span>
                          </button>
                        </div>
                      </div>

                      {draft.linkedTitle && (
                        <div className="text-[11px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-lg">
                          संबद्ध प्रविष्टि: {draft.linkedTitle}
                        </div>
                      )}

                      {Object.keys(draft.formData || {}).length > 0 && (
                        <div className="bg-white rounded-lg border border-slate-200 p-2.5 space-y-1">
                          <p className="text-[10px] font-black text-slate-500 uppercase">
                            यूजर द्वारा भरी गई अधूरी जानकारी:
                          </p>
                          <div className="grid grid-cols-1 gap-1 text-[11px]">
                            {Object.entries(draft.formData).map(([k, v]) => (
                              <div
                                key={k}
                                className="flex flex-wrap gap-1 border-b border-slate-100 last:border-0 pb-1 last:pb-0"
                              >
                                <span className="font-bold text-slate-700">{k}:</span>
                                <span className="text-slate-900 break-words">{v}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {draft.userMobile && (
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${draft.userMobile}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>यूजर को कॉल करें</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 font-semibold py-2">
                  अभी कोई अधूरा छोड़ा गया फॉर्म दर्ज नहीं है।
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
