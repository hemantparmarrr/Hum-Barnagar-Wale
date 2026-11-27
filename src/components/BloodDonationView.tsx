import React, { useState, useEffect } from 'react';
import { Droplet, Plus, Phone, Hospital, AlertCircle, Heart, FileSpreadsheet, Download, Edit3, Trash2, Eye, EyeOff, Calendar, MapPin, ChevronDown, ChevronUp, ShieldCheck, Lock, RefreshCw, X } from 'lucide-react';
import { BloodDonor, BloodRequest, BloodGroup, User } from '../types';
import { BADNAGAR_WARDS } from '../data/seedData';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

interface BloodDonationViewProps {
  donors: BloodDonor[];
  requests: BloodRequest[];
  currentUser?: User | null;
  isAdmin?: boolean;
  onRegisterDonor: (donorData: {
    fullName: string;
    bloodGroup: BloodGroup;
    wardLocality: string;
    mobile: string;
    consentPublicContact: boolean;
    donationCount?: number;
    lastDonatedDate?: string;
  }) => Promise<void>;
  onUpdateDonor?: (id: string, donorData: Partial<BloodDonor>) => Promise<void>;
  onDeleteDonor?: (id: string) => Promise<void>;
  onSubmitRequest: (requestData: {
    requesterName: string;
    contactNumber: string;
    patientName: string;
    bloodGroup: BloodGroup;
    unitsRequired: number;
    hospitalName: string;
    hospitalLocality?: string;
    urgencyLevel: 'CRITICAL' | 'URGENT' | 'ROUTINE';
    notes?: string;
  }) => Promise<void>;
  onUpdateRequest?: (id: string, requestData: Partial<BloodRequest>) => Promise<void>;
  onDeleteRequest?: (id: string) => Promise<void>;
  onOpenAuthModal?: () => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

function maskDonorMobile(rawPhone?: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  if (digits.length < 4) return '••••••••••';
  return `+91 ••••• ••${digits.slice(-3)}`;
}

function generateFourDigitCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const CALL_REASONS = [
  'आपातकालीन रक्त आवश्यकता (अस्पताल भर्ती)',
  'मरीज के लिए ब्लड बैंक समन्वय',
  'रक्तदान शिविर / सामुदायिक सहयोग',
  'अन्य चिकित्सीय सहायता',
];

export const BloodDonationView: React.FC<BloodDonationViewProps> = ({
  donors,
  requests,
  currentUser,
  isAdmin = false,
  onRegisterDonor,
  onUpdateDonor,
  onDeleteDonor,
  onSubmitRequest,
  onUpdateRequest,
  onDeleteRequest,
  onOpenAuthModal,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const cleanUserMobile = React.useMemo(
    () => String(currentUser?.mobile || '').replace(/\D/g, '').slice(-10),
    [currentUser?.mobile]
  );

  const myDonorRecords = React.useMemo(() => {
    if (cleanUserMobile.length !== 10) return [];
    return donors.filter(
      (d) => String(d.mobile || '').replace(/\D/g, '').slice(-10) === cleanUserMobile
    );
  }, [donors, cleanUserMobile]);

  const myDonorRecord = myDonorRecords[0] || null;
  const isCurrentUserFemale = currentUser?.gender === 'FEMALE';
  const [confirmDeleteBanner, setConfirmDeleteBanner] = useState(false);
  const [confirmDeleteCardId, setConfirmDeleteCardId] = useState<string | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [deletingDonor, setDeletingDonor] = useState(false);
  const [donorRemovedNotice, setDonorRemovedNotice] = useState<string | null>(null);
  const [donorFormError, setDonorFormError] = useState<string | null>(null);

  // Verified Click-to-Call privacy gate state (prevents public number scraping & unwanted calls)
  const [callModalDonor, setCallModalDonor] = useState<BloodDonor | null>(null);
  const [callReason, setCallReason] = useState<string>(CALL_REASONS[0]);
  const [callNote, setCallNote] = useState<string>('');
  const [callExpectedCode, setCallExpectedCode] = useState<string>(() => generateFourDigitCode());
  const [callInputCode, setCallInputCode] = useState<string>('');
  const [callVerifying, setCallVerifying] = useState<boolean>(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [verifiedDialNumber, setVerifiedDialNumber] = useState<string | null>(null);

  const openClickToCallModal = (donor: BloodDonor) => {
    setCallModalDonor(donor);
    setCallReason(CALL_REASONS[0]);
    setCallNote('');
    setCallExpectedCode(generateFourDigitCode());
    setCallInputCode('');
    setCallError(null);
    setVerifiedDialNumber(null);
  };

  const handleConfirmVerifiedCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callModalDonor || !currentUser) return;
    if (callInputCode.trim() !== callExpectedCode) {
      setCallError('कृपया स्क्रीन पर दिख रहा सही 4 अंकों का वेरिफिकेशन कोड लिखें।');
      return;
    }
    setCallVerifying(true);
    setCallError(null);
    try {
      const res = await fetch(
        `/api/blood/donors/${encodeURIComponent(callModalDonor.id)}/click-to-call`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': String(currentUser.id || ''),
            'x-user-mobile': String(currentUser.mobile || ''),
            'x-user-username': String(currentUser.username || ''),
            'x-user-email': String(currentUser.email || ''),
          },
          body: JSON.stringify({
            callerUserId: currentUser.id,
            callerName: currentUser.fullName,
            callerMobile: currentUser.mobile,
            callerUsername: currentUser.username,
            callerEmail: currentUser.email,
            reason: callReason,
            note: callNote.trim(),
            verificationCode: callInputCode.trim(),
            expectedCode: callExpectedCode,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.dialNumber) {
        setCallError(data?.message || 'वेरिफिकेशन असफल रहा। कृपया पुनः प्रयास करें।');
        setCallExpectedCode(generateFourDigitCode());
        setCallInputCode('');
        return;
      }
      const cleanDial = String(data.dialNumber).replace(/\D/g, '').slice(-10);
      setVerifiedDialNumber(cleanDial);
      // Immediately invoke native phone dialer
      try {
        window.location.href = `tel:+91${cleanDial}`;
      } catch {}
    } catch {
      setCallError('नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।');
    } finally {
      setCallVerifying(false);
    }
  };

  const handleConfirmRemoveDonorIds = async (ids: string[]) => {
    if (!onDeleteDonor || ids.length === 0) return;
    setDeletingDonor(true);
    try {
      for (const targetId of ids) {
        await onDeleteDonor(targetId);
      }
      setConfirmDeleteBanner(false);
      setConfirmDeleteCardId(null);
      setConfirmDeleteInModal(false);
      setShowRegisterModal(false);
      setEditingDonorId(null);
      setDonorRemovedNotice('आपकी रक्त की जानकारी रक्तदान सेक्शन से सफलतापूर्वक हटा दी गई है।');
      window.setTimeout(() => setDonorRemovedNotice(null), 5000);
    } finally {
      setDeletingDonor(false);
    }
  };
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedLocality, setSelectedLocality] = useState<string>('ALL');
  const [isLocalitySectionOpen, setIsLocalitySectionOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'DONORS' | 'REQUESTS'>('DONORS');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [editingDonorId, setEditingDonorId] = useState<string | null>(null);
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);
  const [latestUrgentAlert, setLatestUrgentAlert] = useState<{
    patientName: string;
    bloodGroup: BloodGroup;
    locality: string;
    hospitalName: string;
    contactNumber: string;
    matchedDonors: BloodDonor[];
  } | null>(null);

  // Admin toggle to show or hide donation count across the donor list
  const [showDonationCount, setShowDonationCount] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bn_blood_show_donation_count') !== 'false';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    fetch('/api/blood/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && typeof data?.settings?.showDonationCount === 'boolean') {
          setShowDonationCount(data.settings.showDonationCount);
          try {
            localStorage.setItem(
              'bn_blood_show_donation_count',
              String(data.settings.showDonationCount)
            );
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const handleToggleDonationCountVisibility = async () => {
    const nextVal = !showDonationCount;
    setShowDonationCount(nextVal);
    try {
      localStorage.setItem('bn_blood_show_donation_count', String(nextVal));
    } catch {}
    try {
      await fetch('/api/blood/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showDonationCount: nextVal }),
      });
    } catch {}
  };

  // Form states
  const [donorForm, setDonorForm] = useState({
    fullName: '',
    bloodGroup: 'O+' as BloodGroup,
    wardLocality: BADNAGAR_WARDS[0],
    address: '',
    mobile: '',
    consentPublicContact: true,
    donationCount: 1,
    lastDonatedDate: '',
  });

  const [requestForm, setRequestForm] = useState({
    requesterName: '',
    contactNumber: '',
    patientName: '',
    bloodGroup: 'A+' as BloodGroup,
    unitsRequired: 1,
    hospitalName: 'सामुदायिक स्वास्थ्य केंद्र (सिविल अस्पताल) बड़नगर',
    hospitalLocality: 'बड़नगर',
    urgencyLevel: 'CRITICAL' as 'CRITICAL' | 'URGENT' | 'ROUTINE',
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const openEditDonorModal = (d: BloodDonor) => {
    setEditingDonorId(d.id);
    setDonorForm({
      fullName: d.fullName,
      bloodGroup: d.bloodGroup,
      wardLocality: d.wardLocality || BADNAGAR_WARDS[0],
      address: '',
      mobile: d.mobile,
      consentPublicContact: d.consentPublicContact,
      donationCount: d.donationCount ?? 1,
      lastDonatedDate: d.lastDonatedDate || '',
    });
    setConfirmDeleteInModal(false);
    setShowRegisterModal(true);
  };

  const openEditRequestModal = (r: BloodRequest) => {
    setEditingRequestId(r.id);
    setRequestForm({
      requesterName: r.requesterName,
      contactNumber: r.contactNumber,
      patientName: r.patientName,
      bloodGroup: r.bloodGroup,
      unitsRequired: r.unitsRequired,
      hospitalName: r.hospitalName,
      hospitalLocality: r.hospitalLocality || 'बड़नगर',
      urgencyLevel: r.urgencyLevel,
      notes: r.notes || '',
    });
    setShowRequestModal(true);
  };

  // रक्तदाताओं की सूची को एक्सेल (MS Excel compatible UTF-8 BOM CSV) में डाउनलोड करने का फ़ंक्शन (केवल एडमिन हेतु)
  const handleExportToExcel = () => {
    if (!isAdmin) return;
    const listToExport = filteredDonors.length > 0 ? filteredDonors : donors;
    if (listToExport.length === 0) {
      return;
    }

    // UTF-8 BOM जोड़ें जिससे Microsoft Excel में हिंदी (Devanagari) अक्षर स्पष्ट रूप से खुलें
    const bom = '\uFEFF';
    const headers = [
      'क्रमांक (S.No)',
      'रक्त समूह (Blood Group)',
      'रक्तदाता का पूरा नाम (Full Name)',
      'पता / स्थान (Address)',
      'मोबाइल नंबर (Mobile Number)',
      'उपलब्धता स्थिति (Availability)',
      'सार्वजनिक संपर्क सहमति (Public Contact)',
      'कुल रक्तदान संख्या (Donations)',
      'अंतिम रक्तदान दिनांक (Last Donated Date)',
      'पंजीकरण दिनांक (Registration Date)',
    ];

    const rows = listToExport.map((d, index) => [
      index + 1,
      '"' + d.bloodGroup + '"',
      '"' + (d.fullName || '').replace(/"/g, '""') + '"',
      '"' + (d.wardLocality || 'बड़नगर').replace(/"/g, '""') + '"',
      '"' + "'" + (d.mobile || '') + '"', // ' लगाने से एक्सेल में शून्य नहीं कटता
      '"' + (d.isAvailable ? 'उपलब्ध (Available)' : 'अनुपलब्ध') + '"',
      '"' + (d.consentPublicContact ? 'सार्वजनिक स्वीकृत' : 'केवल आपातकालीन') + '"',
      d.donationCount || 1,
      '"' + (d.lastDonatedDate || '-') + '"',
      '"' + new Date(d.createdAt).toLocaleDateString('hi-IN') + '"',
    ]);

    const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const groupSuffix = selectedGroup === 'ALL' ? 'Sabhi_Samuh' : selectedGroup.replace('+', 'Pos').replace('-', 'Neg');
    link.setAttribute('download', 'Hum_Barnagar_Wale_Raktdata_' + groupSuffix + '_' + new Date().toISOString().slice(0, 10) + '.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 4000);
  };

  const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // Dynamically extract all unique localities from donors sorted by count descending
  const localityStats = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of donors) {
      const loc = (d.wardLocality || 'बड़नगर').trim();
      if (loc) {
        counts.set(loc, (counts.get(loc) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([locality, count]) => ({ locality, count }))
      .sort((a, b) => b.count - a.count);
  }, [donors]);

  const filteredDonors = donors.filter((d) => {
    if (selectedGroup !== 'ALL' && d.bloodGroup !== selectedGroup) return false;
    if (selectedLocality !== 'ALL') {
      const donorLoc = (d.wardLocality || '').trim().toLowerCase();
      const targetLoc = selectedLocality.trim().toLowerCase();
      if (donorLoc !== targetLoc && !donorLoc.includes(targetLoc)) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchName = (d.fullName || '').toLowerCase().includes(q);
      const matchLocality = (d.wardLocality || '').toLowerCase().includes(q);
      const matchMobile = isAdmin ? (d.mobile || '').toLowerCase().includes(q) : false;
      const matchGroup = (d.bloodGroup || '').toLowerCase().includes(q);
      if (!matchName && !matchLocality && !matchMobile && !matchGroup) return false;
    }
    return true;
  });

  const donorPagination = useListPagination(filteredDonors, {
    initialCount: 12,
    step: 12,
    resetKey: `${selectedGroup}|${selectedLocality}|${searchQuery}|${activeTab}`,
  });

  const requestPagination = useListPagination(requests, {
    initialCount: 10,
    step: 10,
    resetKey: activeTab,
  });

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorForm.fullName || !donorForm.mobile) return;
    setSubmitting(true);
    setDonorFormError(null);
    try {
      const combinedWard = donorForm.address.trim()
        ? `${donorForm.wardLocality} - ${donorForm.address.trim()}`
        : donorForm.wardLocality;
      const parsedCount = Math.max(0, Math.floor(Number(donorForm.donationCount ?? 1)));
      const cleanLastDate = donorForm.lastDonatedDate.trim() || undefined;
      if (editingDonorId && onUpdateDonor) {
        await onUpdateDonor(editingDonorId, {
          fullName: donorForm.fullName.trim(),
          bloodGroup: donorForm.bloodGroup,
          wardLocality: combinedWard,
          mobile: donorForm.mobile.trim(),
          consentPublicContact: donorForm.consentPublicContact,
          donationCount: parsedCount,
          lastDonatedDate: cleanLastDate,
        });
      } else {
        await onRegisterDonor({
          ...donorForm,
          fullName: donorForm.fullName.trim(),
          mobile: donorForm.mobile.trim(),
          wardLocality: combinedWard,
          donationCount: parsedCount,
          lastDonatedDate: cleanLastDate,
        });
      }
      setShowRegisterModal(false);
      setEditingDonorId(null);
      setDonorForm({
        fullName: '',
        bloodGroup: 'O+',
        wardLocality: BADNAGAR_WARDS[0],
        address: '',
        mobile: '',
        consentPublicContact: true,
        donationCount: 1,
        lastDonatedDate: '',
      });
    } catch (err: any) {
      setDonorFormError(err?.message || 'रक्तदाता पंजीकरण में समस्या आई।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestForm.patientName || !requestForm.contactNumber) return;
    setSubmitting(true);
    try {
      const loc = (requestForm.hospitalLocality || 'बड़नगर').trim();
      const locLower = loc.toLowerCase();
      const groupMatched = donors.filter(
        (d) => d.isAvailable && d.bloodGroup === requestForm.bloodGroup
      );
      const locAndGroupMatched = groupMatched.filter((d) => {
        const dl = (d.wardLocality || '').toLowerCase();
        return !locLower || dl.includes(locLower) || locLower.includes(dl);
      });
      const finalMatched = locAndGroupMatched.length > 0 ? locAndGroupMatched : groupMatched;

      if (editingRequestId && onUpdateRequest) {
        await onUpdateRequest(editingRequestId, requestForm);
      } else {
        await onSubmitRequest(requestForm);
      }

      setLatestUrgentAlert({
        patientName: requestForm.patientName,
        bloodGroup: requestForm.bloodGroup,
        locality: loc,
        hospitalName: requestForm.hospitalName,
        contactNumber: requestForm.contactNumber,
        matchedDonors: finalMatched,
      });

      // Trigger Browser / PWA Push Notification for local blood donors if permitted
      try {
        if (typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification(
              `🚨 आपातकालीन रक्त अलर्ट: ${requestForm.bloodGroup} (${loc})`,
              {
                body: `मरीज "${requestForm.patientName}" को ${requestForm.hospitalName} (${loc}) में ${requestForm.unitsRequired} यूनिट ${requestForm.bloodGroup} रक्त की तुरंत आवश्यकता है। (${finalMatched.length} स्थानीय रक्तदाताओं को सूचित किया गया)`,
                icon: '/pwa-192x192.png',
              }
            );
          }
        }
      } catch {}

      setShowRequestModal(false);
      setEditingRequestId(null);
      setRequestForm({
        requesterName: '',
        contactNumber: '',
        patientName: '',
        bloodGroup: 'A+',
        unitsRequired: 1,
        hospitalName: 'सामुदायिक स्वास्थ्य केंद्र (सिविल अस्पताल) बड़नगर',
        hospitalLocality: 'बड़नगर',
        urgencyLevel: 'CRITICAL',
        notes: '',
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('blood', {
    title: 'रक्तदान एवं आपातकालीन सेवा',
    subtitle: 'बड़नगर व आसपास के रक्तदाताओं से सीधा संपर्क एवं जीवनरक्षक आपातकालीन सहायता',
  });

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Droplet className="w-6 h-6 text-red-600 fill-current shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <SectionHeaderEditButton
                  isEditing={isEditingHeader}
                  onToggle={() => setIsEditingHeader(!isEditingHeader)}
                  variant="light"
                />
                <button
                  type="button"
                  onClick={handleToggleDonationCountVisibility}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    showDonationCount
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-slate-800 hover:bg-slate-900 text-white border-slate-700'
                  }`}
                  title="रक्तदाता सूची में 'कितनी बार रक्तदान किया' संख्या को हाईड या अनहाईड करें"
                >
                  {showDonationCount ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                      <span>रक्तदान संख्या हाईड करें</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-amber-300" />
                      <span>रक्तदान संख्या दिखाएं (अभी हाईड है)</span>
                    </>
                  )}
                </button>
              </>
            )}
            {isAdmin && (
              <button
                onClick={handleExportToExcel}
                title="रक्तदाताओं की पूरी सूची एक्सल (.csv) फ़ाइल में डाउनलोड करें (केवल एडमिन)"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs whitespace-nowrap border border-emerald-600 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                <span>{downloadSuccess ? 'डाउनलोड पूर्ण ✓' : 'एक्सल (Excel) डाउनलोड'}</span>
              </button>
            )}
            {(!isCurrentUserFemale || isAdmin) && (
              <button
                onClick={() => {
                  setDonorFormError(null);
                  if (myDonorRecord && !isCurrentUserFemale) {
                    openEditDonorModal(myDonorRecord);
                  } else {
                    setEditingDonorId(null);
                    setDonorForm({
                      fullName: isCurrentUserFemale ? '' : currentUser?.fullName || '',
                      bloodGroup: (currentUser?.bloodGroup as BloodGroup) || 'O+',
                      wardLocality: currentUser?.wardLocality || BADNAGAR_WARDS[0],
                      address: '',
                      mobile: isCurrentUserFemale ? '' : currentUser?.mobile || '',
                      consentPublicContact: true,
                      donationCount: 1,
                      lastDonatedDate: '',
                    });
                    setShowRegisterModal(true);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                {myDonorRecord && !isCurrentUserFemale ? (
                  <>
                    <Edit3 className="w-4 h-4" />
                    <span>मेरा रक्तदाता विवरण एडिट करें</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>रक्तदाता बनें</span>
                  </>
                )}
              </button>
            )}
            <button
              onClick={() => {
                setEditingRequestId(null);
                setShowRequestModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
            >
              <AlertCircle className="w-4 h-4" />
              <span>रक्त आवश्यकता दर्ज करें</span>
            </button>
          </div>
        </div>

        {isCurrentUserFemale && (
          <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200 text-xs text-pink-900 font-semibold flex items-start gap-2">
            <Heart className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
            <span>
              महिला सदस्यों की निजता व सुरक्षा हेतु महिला सदस्यों के रक्त की जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाती है। आवश्यकता होने पर आप किसी भी मरीज के लिए "रक्त आवश्यकता दर्ज करें" का उपयोग कर सकती हैं।
            </span>
          </div>
        )}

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

      {/* 🚨 Automated Urgent Blood Request Push & Locality Alert Banner */}
      {(latestUrgentAlert || requests.some((r) => r.status === 'OPEN')) && (
        <div className="rounded-2xl bg-gradient-to-r from-red-700 via-rose-600 to-orange-600 text-white p-4 shadow-md border-2 border-red-300 space-y-3">
          {(() => {
            const activeAlert =
              latestUrgentAlert ||
              (() => {
                const openReq = requests.find((r) => r.status === 'OPEN') || requests[0];
                if (!openReq) return null;
                const loc = openReq.hospitalLocality || 'बड़नगर';
                const locLower = loc.toLowerCase();
                const gMatched = donors.filter(
                  (d) => d.isAvailable && d.bloodGroup === openReq.bloodGroup
                );
                const lgMatched = gMatched.filter((d) =>
                  (d.wardLocality || '').toLowerCase().includes(locLower)
                );
                return {
                  patientName: openReq.patientName,
                  bloodGroup: openReq.bloodGroup,
                  locality: loc,
                  hospitalName: openReq.hospitalName,
                  contactNumber: openReq.contactNumber,
                  matchedDonors: lgMatched.length > 0 ? lgMatched : gMatched,
                };
              })();

            if (!activeAlert) return null;

            return (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-red-700 text-[10px] font-black uppercase tracking-wide">
                      <span>🚨 स्वचालित रक्तदाता क्षेत्र अलर्ट (Automated Donor Locality Alert)</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black leading-snug">
                      आपातकालीन आवश्यकता: रक्त समूह <span className="underline">{activeAlert.bloodGroup}</span> • क्षेत्र: <span className="underline">{activeAlert.locality}</span>
                    </h3>
                    <p className="text-xs text-red-100">
                      मरीज: <strong>{activeAlert.patientName}</strong> • अस्पताल: {activeAlert.hospitalName} • क्षेत्र ({activeAlert.locality}) के <strong>{activeAlert.matchedDonors.length} पंजीकृत रक्तदाताओं</strong> को पुश नोटिफिकेशन व अलर्ट भेजा गया है।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGroup(activeAlert.bloodGroup);
                        const hasExactLoc = localityStats.some(
                          (l) => l.locality.toLowerCase() === activeAlert.locality.toLowerCase()
                        );
                        setSelectedLocality(hasExactLoc ? activeAlert.locality : 'ALL');
                        setActiveTab('DONORS');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-red-700 text-xs font-black shadow-xs transition cursor-pointer"
                    >
                      मिलान किए गए रक्तदाता देखें ({activeAlert.matchedDonors.length})
                    </button>
                    <a
                      href={`tel:${activeAlert.contactNumber}`}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1 shadow-xs"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>अनुरोधकर्ता को कॉल करें</span>
                    </a>
                    {latestUrgentAlert && (
                      <button
                        type="button"
                        onClick={() => setLatestUrgentAlert(null)}
                        className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {activeAlert.matchedDonors.length > 0 && (
                  <div className="pt-2 border-t border-white/20 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-amber-200">
                      सूचित किए गए प्रमुख क्षेत्रीय रक्तदाता ({activeAlert.bloodGroup}):
                    </span>
                    {activeAlert.matchedDonors.slice(0, 6).map((md) => (
                      <button
                        key={md.id}
                        type="button"
                        onClick={() => openClickToCallModal(md)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition cursor-pointer"
                      >
                        <Phone className="w-3 h-3 text-amber-200 shrink-0" />
                        <span>{md.fullName} ({md.wardLocality})</span>
                        <span className="font-mono text-amber-200 text-[10px]">
                          {isAdmin ? md.mobile : maskDonorMobile(md.mobile)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Segmented Tab Bar */}
      {(() => {
        const bloodTabItems = orderSubSectionItems(
          [
            {
              id: 'blood_donors',
              tab: 'DONORS' as const,
              label: 'उपलब्ध रक्तदाता',
              fullLabel: `उपलब्ध रक्तदाता (${filteredDonors.length})`,
            },
            {
              id: 'blood_requests',
              tab: 'REQUESTS' as const,
              label: 'आपातकालीन आवश्यकताएं',
              fullLabel: `आपातकालीन आवश्यकताएं (${requests.length})`,
            },
          ],
          subSectionOrder
        );
        const visibleBloodTabs = bloodTabItems.filter((t) => !hiddenSubSections.includes(t.id));
        const effectiveBloodTabs = visibleBloodTabs.length > 0 ? visibleBloodTabs : bloodTabItems;
        const hiddenBloodSubCount = bloodTabItems.filter((t) =>
          hiddenSubSections.includes(t.id)
        ).length;
        const activeVisibleTab = effectiveBloodTabs.some((t) => t.tab === activeTab)
          ? activeTab
          : effectiveBloodTabs[0].tab;
        if (activeVisibleTab !== activeTab) {
          queueMicrotask(() => setActiveTab(activeVisibleTab));
        }

        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl max-w-sm flex-1 min-w-[240px]">
                {effectiveBloodTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.tab)}
                    className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                      activeVisibleTab === t.tab
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.fullLabel}
                  </button>
                ))}
              </div>
              {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                <InlineSubSectionBarTrigger
                  hiddenCount={hiddenBloodSubCount}
                  isOpen={showSubBarControls}
                  onClick={() => setShowSubBarControls((prev) => !prev)}
                />
              )}
            </div>
            {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
              <InlineSubSectionBarControls
                title="रक्तदान सेक्शन — लेफ्ट-राइट टैब क्रम व हाइड (Admin)"
                items={bloodTabItems.map((t) => ({ id: t.id, label: t.label }))}
                hiddenSubSections={hiddenSubSections}
                onToggleHidden={onToggleSubSectionHidden}
                onMoveOrder={onUpdateSubSectionOrder}
                isOpen={showSubBarControls}
                onClose={() => setShowSubBarControls(false)}
              />
            )}
          </div>
        );
      })()}

      {activeTab === 'DONORS' && (
        <div className="space-y-4">
          {/* Confirmation toast after user removes their own blood donor info */}
          {donorRemovedNotice && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-900 flex items-center justify-between gap-2 shadow-2xs">
              <span>✅ {donorRemovedNotice}</span>
              <button
                type="button"
                onClick={() => setDonorRemovedNotice(null)}
                className="text-emerald-700 hover:text-emerald-950 font-black px-1.5 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Logged-in User's Own Matched Blood Donor Self-Edit & Remove Card */}
          {myDonorRecord && (
            <div className="bg-gradient-to-r from-red-50 via-rose-50 to-amber-50 border-2 border-red-200 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex flex-col items-center justify-center font-black text-base shrink-0 shadow-xs">
                    <span>{myDonorRecord.bloodGroup}</span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black">
                        आपका रक्तदाता प्रोफाइल (मोबाइल नंबर मिलान ✓)
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-600">
                        📞 {myDonorRecord.mobile}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900">
                      {myDonorRecord.fullName}{' '}
                      <span className="text-xs font-semibold text-slate-600">
                        ({myDonorRecord.wardLocality || 'बड़नगर'})
                      </span>
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 pt-0.5">
                      <span>
                        🩸 रक्त समूह: <strong className="text-red-700">{myDonorRecord.bloodGroup}</strong>
                      </span>
                      <span>
                        ❤️ कितनी बार दिया: <strong className="text-red-700">{myDonorRecord.donationCount ?? 1} बार</strong>
                      </span>
                      <span>
                        📅 आखरी बार कब दिया था:{' '}
                        <strong className="text-slate-900">
                          {myDonorRecord.lastDonatedDate || 'दिनांक जोड़ें'}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditDonorModal(myDonorRecord)}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>जानकारी एडिट करें</span>
                  </button>
                  {onDeleteDonor && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBanner((prev) => !prev)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-red-700 border border-red-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>रक्त की जानकारी हटाएं</span>
                    </button>
                  )}
                </div>
              </div>

              {confirmDeleteBanner && onDeleteDonor && (
                <div className="pt-2.5 border-t border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white/80 rounded-xl p-3">
                  <p className="text-xs font-bold text-red-900">
                    क्या आप वाकई रक्तदान सेक्शन से अपनी रक्त की जानकारी ({myDonorRecord.mobile}) हटाना चाहते हैं?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={deletingDonor}
                      onClick={() => setConfirmDeleteBanner(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      रद्द करें
                    </button>
                    <button
                      type="button"
                      disabled={deletingDonor}
                      onClick={() =>
                        handleConfirmRemoveDonorIds(myDonorRecords.map((r) => r.id))
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                    >
                      {deletingDonor ? 'हटाया जा रहा है...' : 'हाँ, जानकारी हटाएं'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Excel & Google Sheets Live Sync Banner (केवल एडमिन को ही दिखे) */}
          {isAdmin && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5 flex-wrap">
                    <span>रक्तदाता सूची एक्सल एवं गूगल शीट पर भी उपलब्ध</span>
                    <span className="text-[10px] bg-emerald-200/80 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">केवल एडमिन हेतु</span>
                  </h4>
                  <p className="text-[11px] text-emerald-800 leading-tight mt-0.5">
                    सभी रक्त समूह (A+, A-, B+, B-, O+, O-, AB+, AB-) का डेटा सीधे Google Sheets / Excel में सुरक्षित रूप से दर्ज होता है। आप 1-क्लिक में पूरी सूची एक्सेल फ़ाइल में डाउनलोड कर सकते हैं।
                  </p>
                </div>
              </div>
              <button
                onClick={handleExportToExcel}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold rounded-xl transition shrink-0 flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>एक्सल फाइल</span>
              </button>
            </div>
          )}

          {/* Combined Blood Group + Locality (पता / गाँव / शहर) + Search Filter Box */}
          <div className="space-y-3.5 bg-slate-50/90 p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black text-slate-900 block">
                  रक्त समूह (Blood Group) एवं स्थान/पता (Locality) से रक्तदाता खोजें
                </span>
                <span className="text-[11px] text-slate-500">
                  कुल पंजीकृत रक्तदाता: <strong>{donors.length}</strong> • वर्तमान फ़िल्टर में उपलब्ध: <strong>{filteredDonors.length}</strong>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {/* Locality Dropdown Filter */}
                <select
                  value={selectedLocality}
                  onChange={(e) => setSelectedLocality(e.target.value)}
                  aria-label="स्थान / गाँव / वार्ड चुनें"
                  className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:border-red-600 cursor-pointer"
                >
                  <option value="ALL">📍 सभी स्थान / गाँव ({donors.length})</option>
                  {localityStats.map((locItem) => (
                    <option key={locItem.locality} value={locItem.locality}>
                      📍 {locItem.locality} ({locItem.count} रक्तदाता)
                    </option>
                  ))}
                </select>

                {/* Search Input */}
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="नाम, पता या मोबाइल नंबर खोजें..."
                  className="w-full sm:w-64 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-red-600"
                />

                {(selectedGroup !== 'ALL' || selectedLocality !== 'ALL' || searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroup('ALL');
                      setSelectedLocality('ALL');
                      setSearchQuery('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition cursor-pointer shrink-0"
                  >
                    फ़िल्टर रीसेट ✕
                  </button>
                )}
              </div>
            </div>

            {/* 1. Blood Group Filter Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-600 block">
                1. रक्त समूह (Blood Group) चुनें:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setSelectedGroup('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    selectedGroup === 'ALL'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  सभी समूह ({donors.length})
                </button>
                {bloodGroups.map((bg) => {
                  const groupCount = donors.filter((d) => d.bloodGroup === bg).length;
                  return (
                    <button
                      key={bg}
                      onClick={() => setSelectedGroup(bg)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        selectedGroup === bg
                          ? 'bg-red-600 text-white border-red-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {bg} ({groupCount})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Compact Collapsible Locality / City Selector (क्लिक करने पर ही गाँव/शहर के नाम दिखें) */}
            <div className="pt-2 border-t border-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsLocalitySectionOpen((prev) => !prev)}
                  className={`inline-flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer shadow-2xs ${
                    selectedLocality !== 'ALL'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : isLocalitySectionOpen
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>2. पता / शहर चुनें:</span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        selectedLocality !== 'ALL'
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {selectedLocality === 'ALL'
                        ? `सभी गाँव / शहर (${localityStats.length})`
                        : `📍 ${selectedLocality}`}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold opacity-90">
                    <span>{isLocalitySectionOpen ? 'बंद करें' : 'चुनें'}</span>
                    {isLocalitySectionOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {selectedLocality !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocality('ALL');
                      setIsLocalitySectionOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                  >
                    सभी शहर दिखाएं ✕
                  </button>
                )}
              </div>

              {isLocalitySectionOpen && (
                <div className="mt-2.5 p-3 rounded-xl bg-white border border-emerald-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold pb-1 border-b border-slate-100">
                    <span>गाँव / शहर / कॉलोनी पर क्लिक करके रक्तदाता फ़िल्टर करें:</span>
                    <button
                      type="button"
                      onClick={() => setIsLocalitySectionOpen(false)}
                      className="text-slate-600 hover:text-slate-900 font-black cursor-pointer"
                    >
                      ✕ बंद करें
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLocality('ALL');
                        setIsLocalitySectionOpen(false);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        selectedLocality === 'ALL'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      सभी क्षेत्र ({donors.length})
                    </button>
                    {localityStats.map((locItem) => (
                      <button
                        key={locItem.locality}
                        type="button"
                        onClick={() => {
                          setSelectedLocality(locItem.locality);
                          setIsLocalitySectionOpen(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          selectedLocality === locItem.locality
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        📍 {locItem.locality} ({locItem.count})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Donors List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {donorPagination.visibleItems.map((donor, idx) => {
              const cleanDonorMobile = String(donor.mobile || '').replace(/\D/g, '').slice(-10);
              const isOwnDonorCard =
                cleanUserMobile.length === 10 && cleanDonorMobile === cleanUserMobile;
              const canEditDonor = isAdmin || isOwnDonorCard;

              return (
                <div
                  key={donor.id}
                  className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-3 flex flex-col justify-between ${
                    isOwnDonorCard
                      ? 'border-red-400 ring-2 ring-red-100'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900">
                            <span className="text-xs font-mono text-slate-400 mr-1.5">#{idx + 1}</span>
                            {donor.fullName}
                          </h3>
                          {isOwnDonorCard && (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-black">
                              आपका कार्ड
                            </span>
                          )}
                        </div>
                        {donor.wardLocality && (
                          <p className="text-xs font-semibold text-slate-600 mt-0.5">
                            पता: <span className="text-slate-800">{donor.wardLocality}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center font-black text-sm shrink-0">
                          {donor.bloodGroup}
                        </div>
                        {canEditDonor && (
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => openEditDonorModal(donor)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                              title="नाम, रक्त समूह, कितनी बार दिया व अंतिम दिनांक एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              {isOwnDonorCard && !isAdmin && <span>एडिट</span>}
                            </button>
                            {(isAdmin || isOwnDonorCard) && onDeleteDonor && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isOwnDonorCard) {
                                    setConfirmDeleteCardId((prev) =>
                                      prev === donor.id ? null : donor.id
                                    );
                                  } else {
                                    onDeleteDonor(donor.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                                title="रक्त की जानकारी हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {isOwnDonorCard && !isAdmin && <span>हटाएं</span>}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isOwnDonorCard && confirmDeleteCardId === donor.id && onDeleteDonor && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 space-y-2">
                        <p className="text-[11px] font-bold text-red-900 leading-snug">
                          मोबाइल नंबर मिलान सत्यापित ✓ — क्या आप अपनी यह रक्त जानकारी हटाना चाहते हैं?
                        </p>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={deletingDonor}
                            onClick={() => setConfirmDeleteCardId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                          >
                            रद्द करें
                          </button>
                          <button
                            type="button"
                            disabled={deletingDonor}
                            onClick={() => handleConfirmRemoveDonorIds([donor.id])}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
                          >
                            {deletingDonor ? 'हटा रहा है...' : 'हाँ, हटाएं'}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="text-xs text-slate-500 space-y-1.5">
                      {(showDonationCount || canEditDonor) && (
                        <div className="flex items-center justify-between gap-2 bg-rose-50/70 px-2.5 py-1.5 rounded-xl border border-rose-100">
                          <div className="flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 text-red-500 fill-current" />
                            <span className="font-bold text-slate-800">
                              कुल रक्तदान: <strong className="text-red-600">{donor.donationCount ?? 1} बार</strong>
                            </span>
                            {!showDonationCount && isAdmin && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                                पब्लिक से हाईड
                              </span>
                            )}
                          </div>
                          {canEditDonor && onUpdateDonor && (
                            <div className="flex items-center gap-1">
                              {(donor.donationCount ?? 1) > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateDonor(donor.id, {
                                      donationCount: Math.max(0, (donor.donationCount ?? 1) - 1),
                                    })
                                  }
                                  className="px-1.5 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-black text-slate-700 cursor-pointer"
                                  title="रक्तदान संख्या घटाएं"
                                >
                                  -1
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDonor(donor.id, {
                                    donationCount: (donor.donationCount ?? 1) + 1,
                                  })
                                }
                                className="px-2 py-0.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold transition cursor-pointer"
                                title="रक्तदान करने की संख्या में +1 जोड़ें"
                              >
                                +1 बार जोड़ें
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>
                            आखरी बार रक्तदान:{' '}
                            <strong className="text-slate-800">
                              {donor.lastDonatedDate || 'दिनांक दर्ज नहीं'}
                            </strong>
                          </span>
                        </span>
                        {canEditDonor && (
                          <button
                            type="button"
                            onClick={() => openEditDonorModal(donor)}
                            className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                          >
                            विवरण बदलें ✎
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-xs min-w-0">
                      <span className="text-slate-400 text-[10px] block">
                        संपर्क नंबर {isAdmin || isOwnDonorCard ? '' : '(गोपनीय सुरक्षा)'}
                      </span>
                      <span className="font-mono font-bold text-slate-800 tabular-nums">
                        {isAdmin || isOwnDonorCard ? donor.mobile : maskDonorMobile(donor.mobile)}
                      </span>
                    </div>
                    {donor.consentPublicContact ? (
                      <button
                        type="button"
                        onClick={() => openClickToCallModal(donor)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {currentUser ? (
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>Click to Call</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-medium">
                        गोपनीय (प्रशासनिक सहमति)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <ListSeeMoreBar
            totalCount={donorPagination.totalCount}
            visibleCount={donorPagination.visibleCount}
            remainingCount={donorPagination.remainingCount}
            hasMore={donorPagination.hasMore}
            canCollapse={donorPagination.canCollapse}
            step={donorPagination.step}
            itemLabel="रक्तदाता"
            onShowMore={donorPagination.showMore}
            onShowAll={donorPagination.showAll}
            onShowLess={donorPagination.showLess}
          />

          {filteredDonors.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Droplet className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">इस वर्ग में कोई रक्तदाता उपलब्ध नहीं है।</p>
              <button
                onClick={() => {
                  setSelectedGroup('ALL');
                }}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                सभी रक्तदाता देखें
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'REQUESTS' && (
        <div className="space-y-3">
          {requestPagination.visibleItems.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-red-200 p-4 shadow-2xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-600 text-white">
                    {req.bloodGroup} • {req.unitsRequired} यूनिट
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    मरीज: {req.patientName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
                    {req.urgencyLevel === 'CRITICAL' ? 'अति तात्कालिक (Critical)' : 'आवश्यक'}
                  </span>
                  {(() => {
                    const isOwnRequest =
                      cleanUserMobile.length === 10 &&
                      String(req.contactNumber || '').replace(/\D/g, '').slice(-10) ===
                        cleanUserMobile;
                    if (!isAdmin && !isOwnRequest) return null;
                    return (
                      <>
                        {onUpdateRequest && (
                          <button
                            type="button"
                            onClick={() => openEditRequestModal(req)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                            title="रक्त आवश्यकता एडिट करें"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteRequest && (
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(req.id)}
                            className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                            title="रक्त आवश्यकता हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Hospital className="w-4 h-4 text-slate-500" />
                  <span>अस्पताल: {req.hospitalName} ({req.hospitalLocality})</span>
                </div>
                {req.notes && <p className="text-slate-500 pl-5.5">{req.notes}</p>}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  <span>अनुरोधकर्ता: <strong>{req.requesterName}</strong></span>
                </div>
                <a
                  href={`tel:${req.contactNumber}`}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>तुरंत संपर्क करें ({req.contactNumber})</span>
                </a>
              </div>
            </div>
          ))}
          <ListSeeMoreBar
            totalCount={requestPagination.totalCount}
            visibleCount={requestPagination.visibleCount}
            remainingCount={requestPagination.remainingCount}
            hasMore={requestPagination.hasMore}
            canCollapse={requestPagination.canCollapse}
            step={requestPagination.step}
            itemLabel="रक्त अनुरोध"
            onShowMore={requestPagination.showMore}
            onShowAll={requestPagination.showAll}
            onShowLess={requestPagination.showLess}
          />
        </div>
      )}

      {/* Modal: Register or Edit Donor */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Droplet className="w-4 h-4 text-red-600 fill-current" />
                {editingDonorId ? 'रक्तदाता विवरण एडिट करें' : 'रक्तदाता के रूप में पंजीकरण'}
              </h3>
              <button onClick={() => setShowRegisterModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {donorFormError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  ⚠️ {donorFormError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पूरा नाम *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. राहुल शर्मा"
                  value={donorForm.fullName}
                  onChange={(e) => setDonorForm({ ...donorForm, fullName: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">रक्त समूह *</label>
                  <select
                    value={donorForm.bloodGroup}
                    onChange={(e) => setDonorForm({ ...donorForm, bloodGroup: e.target.value as BloodGroup })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    {bloodGroups.map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                  <input
                    type="tel"
                    required
                    readOnly={Boolean(editingDonorId && !isAdmin)}
                    placeholder="10 अंकों का नंबर"
                    value={donorForm.mobile}
                    onChange={(e) => setDonorForm({ ...donorForm, mobile: e.target.value })}
                    className={`w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 ${
                      editingDonorId && !isAdmin ? 'bg-slate-100 text-slate-600' : ''
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">शहर / क्षेत्र चुनें *</label>
                  <select
                    value={donorForm.wardLocality}
                    onChange={(e) => setDonorForm({ ...donorForm, wardLocality: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    {!BADNAGAR_WARDS.includes(donorForm.wardLocality) && donorForm.wardLocality && (
                      <option value={donorForm.wardLocality}>{donorForm.wardLocality}</option>
                    )}
                    {BADNAGAR_WARDS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पता / मोहल्ला / गाँव (Address)</label>
                  <input
                    type="text"
                    placeholder="मोहल्ला / कॉलोनी / गाँव लिखें"
                    value={donorForm.address}
                    onChange={(e) => setDonorForm({ ...donorForm, address: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    कितनी बार रक्तदान किया है? *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={donorForm.donationCount}
                    onChange={(e) =>
                      setDonorForm({
                        ...donorForm,
                        donationCount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    आखरी बार कब दिया था? (दिनांक)
                  </label>
                  <input
                    type="date"
                    value={donorForm.lastDonatedDate}
                    onChange={(e) =>
                      setDonorForm({
                        ...donorForm,
                        lastDonatedDate: e.target.value,
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="consentContact"
                  checked={donorForm.consentPublicContact}
                  onChange={(e) => setDonorForm({ ...donorForm, consentPublicContact: e.target.checked })}
                  className="rounded border-slate-300 text-red-600 focus:ring-red-500 h-4 w-4"
                />
                <label htmlFor="consentContact" className="text-xs text-slate-700">
                  आपातकालीन स्थिति में मेरा मोबाइल नंबर सार्वजनिक रूप से प्रदर्शित करने की सहमति देता हूँ।
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  {submitting
                    ? 'सेव हो रहा है...'
                    : editingDonorId
                      ? 'बदलाव सेव करें'
                      : 'पंजीकरण पूर्ण करें'}
                </button>
              </div>

              {editingDonorId &&
                onDeleteDonor &&
                (isAdmin ||
                  (cleanUserMobile.length === 10 &&
                    String(donorForm.mobile || '').replace(/\D/g, '').slice(-10) ===
                      cleanUserMobile)) && (
                  <div className="pt-2 border-t border-slate-200">
                    {!confirmDeleteInModal ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(true)}
                        className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>रक्तदान सूची से मेरी रक्त की जानकारी हटाएं</span>
                      </button>
                    ) : (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 space-y-2">
                        <p className="text-[11px] font-bold text-red-900">
                          क्या आप पक्का अपनी रक्त की जानकारी हटाना चाहते हैं?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={deletingDonor}
                            onClick={() => setConfirmDeleteInModal(false)}
                            className="flex-1 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            नहीं, रहने दें
                          </button>
                          <button
                            type="button"
                            disabled={deletingDonor}
                            onClick={() => handleConfirmRemoveDonorIds([editingDonorId])}
                            className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                          >
                            {deletingDonor ? 'हटा रहा है...' : 'हाँ, हटाएं'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </form>
          </div>
        </div>
      )}

      {/* Modal: Emergency Blood Request */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-orange-600" />
                रक्त आवश्यकता अनुरोध दर्ज करें
              </h3>
              <button onClick={() => setShowRequestModal(false)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मरीज का नाम व आयु *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. रमेश जी पाटीदार (आयु 45 वर्ष)"
                  value={requestForm.patientName}
                  onChange={(e) => setRequestForm({ ...requestForm, patientName: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">रक्त समूह *</label>
                  <select
                    value={requestForm.bloodGroup}
                    onChange={(e) => setRequestForm({ ...requestForm, bloodGroup: e.target.value as BloodGroup })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    {bloodGroups.map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">यूनिट आवश्यकता *</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={requestForm.unitsRequired}
                    onChange={(e) => setRequestForm({ ...requestForm, unitsRequired: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अस्पताल का नाम *</label>
                  <input
                    type="text"
                    required
                    value={requestForm.hospitalName}
                    onChange={(e) => setRequestForm({ ...requestForm, hospitalName: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">क्षेत्र / गाँव / वार्ड (रक्तदाता अलर्ट हेतु) *</label>
                  <input
                    type="text"
                    list="blood-request-localities"
                    required
                    placeholder="उदा. बड़नगर, जलोदिया, लोहाना"
                    value={requestForm.hospitalLocality}
                    onChange={(e) => setRequestForm({ ...requestForm, hospitalLocality: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                  <datalist id="blood-request-localities">
                    {localityStats.map((l) => (
                      <option key={l.locality} value={l.locality} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अनुरोधकर्ता का नाम *</label>
                  <input
                    type="text"
                    required
                    placeholder="आपका नाम"
                    value={requestForm.requesterName}
                    onChange={(e) => setRequestForm({ ...requestForm, requesterName: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कॉलिंग नंबर *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10 अंकों का मोबाइल"
                    value={requestForm.contactNumber}
                    onChange={(e) => setRequestForm({ ...requestForm, contactNumber: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">चिकित्सीय टिप्पणी / कारण</label>
                <input
                  type="text"
                  placeholder="उदा. आपातकालीन प्रसव / दुर्घटना सर्जरी"
                  value={requestForm.notes}
                  onChange={(e) => setRequestForm({ ...requestForm, notes: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold"
                >
                  {submitting ? 'प्रसारित किया जा रहा है...' : 'अनुरोध प्रसारित करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Verified User-Only Click-to-Call Privacy Gate Modal */}
      {callModalDonor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => !callVerifying && setCallModalDonor(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-slate-200 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0 font-black text-xs border border-red-100">
                  {callModalDonor.bloodGroup}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {callModalDonor.fullName} — Click to Call
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {callModalDonor.wardLocality || 'बड़नगर'} · {maskDonorMobile(callModalDonor.mobile)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={callVerifying}
                onClick={() => setCallModalDonor(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!currentUser ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
                  <div className="flex items-center gap-2 font-black text-amber-900">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>सत्यापित यूजर वेरिफिकेशन आवश्यक</span>
                  </div>
                  <p className="leading-relaxed text-amber-900/90">
                    रक्तदाताओं की निजता की सुरक्षा और अनचाही/स्पैम कॉल्स रोकने के लिए मोबाइल नंबर सार्वजनिक नहीं दिखाए जाते। केवल पोर्टल पर लॉगिन/पंजीकृत नागरिक ही रक्तदाता को कॉल कर सकते हैं।
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCallModalDonor(null)}
                    className="flex-1 min-h-[42px] py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    बंद करें
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCallModalDonor(null);
                      onOpenAuthModal?.();
                    }}
                    className="flex-1 min-h-[42px] py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer"
                  >
                    लॉगिन / वेरिफिकेशन करें
                  </button>
                </div>
              </div>
            ) : verifiedDialNumber ? (
              <div className="space-y-4 text-center py-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 mx-auto flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-900">
                    वेरिफिकेशन सफल — कॉल कनेक्ट करें
                  </h4>
                  <p className="text-xs text-slate-600">
                    यदि फोन डायलर अपने आप नहीं खुला हो, तो नीचे दिए गए बटन पर टैप करें।
                  </p>
                </div>
                <a
                  href={`tel:+91${verifiedDialNumber}`}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <Phone className="w-4 h-4" />
                  <span>अभी कॉल करें ({callModalDonor.fullName})</span>
                </a>
                <button
                  type="button"
                  onClick={() => setCallModalDonor(null)}
                  className="w-full min-h-[40px] py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  बंद करें
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmVerifiedCall} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>सत्यापित कॉलर पहचान</span>
                  </div>
                  <p className="text-slate-700">
                    {currentUser.fullName} · <span className="font-mono">{currentUser.mobile}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    अनचाही कॉल्स रोकने हेतु यह कॉल सुरक्षा रिकॉर्ड में दर्ज रहेगी।
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    कॉल करने का उद्देश्य *
                  </label>
                  <select
                    value={callReason}
                    onChange={(e) => setCallReason(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    {CALL_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अस्पताल / मरीज का नाम (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    maxLength={150}
                    value={callNote}
                    onChange={(e) => setCallNote(e.target.value)}
                    placeholder="उदा. सिविल अस्पताल बड़नगर / मरीज का नाम"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>

                {/* Simple 4-digit anti-bot human verification */}
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-emerald-950">
                      बेसिक वेरिफिकेशन कोड दर्ज करें *
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-3 py-1 rounded-lg bg-white border border-emerald-300 font-mono text-sm font-black tracking-[0.25em] text-emerald-900 select-none tabular-nums"
                        aria-label={`वेरिफिकेशन कोड ${callExpectedCode}`}
                      >
                        {callExpectedCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCallExpectedCode(generateFourDigitCode());
                          setCallInputCode('');
                        }}
                        className="p-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        title="नया कोड"
                        aria-label="नया वेरिफिकेशन कोड"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={callInputCode}
                    onChange={(e) => setCallInputCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="ऊपर लिखे 4 अंक यहाँ भरें"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-emerald-300 bg-white text-sm font-mono font-black tracking-widest text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>

                {callError && (
                  <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {callError}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={callVerifying}
                    onClick={() => setCallModalDonor(null)}
                    className="flex-1 min-h-[44px] py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={callVerifying || callInputCode.length < 4}
                    className="flex-1 min-h-[44px] py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{callVerifying ? 'सत्यापन हो रहा है...' : 'सत्यापित कर कॉल करें'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
