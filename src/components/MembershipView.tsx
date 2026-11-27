import React, { useState, useEffect, useRef } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  Users,
  UserCheck,
  Store,
  Edit3,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  Phone,
  FileText,
  Trash2,
  Search,
  Sparkles,
  Download,
  Lock,
  Unlock,
  Save,
  X,
  BadgeCheck,
  Droplet,
  Mail,
  QrCode,
  Smartphone,
  Copy,
  Check,
  Settings,
  Upload,
  ExternalLink,
  Receipt,
  Calendar,
  FileSpreadsheet,
  LayoutGrid,
  Briefcase,
} from 'lucide-react';
import {
  User,
  SansthaMember,
  MembershipRules,
  MembershipType,
  BusinessListing,
  PendingListingForSahyog,
} from '../types';
import {
  saveAbandonedFormDraft,
  clearAbandonedFormDraft,
} from '../utils/abandonedDraftTracker';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';

export const formatDobDisplay = (dob?: string): string => {
  if (!dob || !dob.trim()) return '';
  const trimmed = dob.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  return trimmed;
};

export const downloadMembersExcelCsv = (
  allMembers: SansthaMember[],
  mode: 'ALL' | 'INDIVIDUAL' | 'BUSINESS'
) => {
  const bom = '\uFEFF';
  let headers: string[] = [];
  let rows: (string | number)[][] = [];
  let filename = `Hum_Barnagar_Wale_Members_${Date.now()}.csv`;

  if (mode === 'INDIVIDUAL') {
    const indList = allMembers.filter((m) => m.type === 'INDIVIDUAL');
    headers = [
      'क्रमांक',
      'सदस्यता क्रमांक',
      'सदस्यता प्रकार',
      'संस्था सदस्य का नाम',
      'जन्मदिनांक (DOB)',
      'कार्य (Work)',
      'मोबाइल नंबर',
      'पता / वार्ड / मोहल्ला',
      'यूज़र आईडी',
      'रक्त समूह',
      'ईमेल आईडी',
      'सदस्यता शुल्क (₹)',
      'UPI ट्रांजेक्शन / UTR नं.',
      'पावती रसीद नं.',
      'पंजीकरण दिनांक',
    ];
    rows = indList.map((m, idx) => [
      idx + 1,
      `"${m.membershipNumber || ''}"`,
      '"संस्था सदस्य (व्यक्तिगत)"',
      `"${(m.fullName || '').replace(/"/g, '""')}"`,
      `"${(formatDobDisplay(m.dob) || '-').replace(/"/g, '""')}"`,
      `"${(m.work || '-').replace(/"/g, '""')}"`,
      `"'${m.mobile || ''}"`,
      `"${(m.wardLocality || '').replace(/"/g, '""')}"`,
      `"${m.username ? '@' + m.username : '-'}"`,
      `"${m.bloodGroup || '-'}"`,
      `"${m.email || '-'}"`,
      `"${m.amountPaid ? '₹' + m.amountPaid : '₹1100'}"`,
      `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
      `"${m.receiptNumber || '-'}"`,
      `"${m.createdAt ? new Date(m.createdAt).toLocaleDateString('hi-IN') : '-'}"`,
    ]);
    filename = `Sanstha_Sadasya_Individual_Excel_${Date.now()}.csv`;
  } else if (mode === 'BUSINESS') {
    const bizList = allMembers.filter((m) => m.type === 'BUSINESS');
    headers = [
      'क्रमांक',
      'सदस्यता क्रमांक',
      'सदस्यता प्रकार',
      'दुकान / प्रतिष्ठान का नाम',
      'दुकान मालिक का नाम',
      'जन्मदिनांक (DOB)',
      'दुकान का पता',
      'मोबाइल नंबर',
      'यूज़र आईडी',
      'सदस्यता शुल्क (₹)',
      'UPI ट्रांजेक्शन / UTR नं.',
      'पावती रसीद नं.',
      'पंजीकरण दिनांक',
    ];
    rows = bizList.map((m, idx) => [
      idx + 1,
      `"${m.membershipNumber || ''}"`,
      '"व्यवसायिक सदस्य (Business)"',
      `"${(m.shopName || '-').replace(/"/g, '""')}"`,
      `"${(m.ownerName || m.fullName || '').replace(/"/g, '""')}"`,
      `"${(formatDobDisplay(m.dob) || '-').replace(/"/g, '""')}"`,
      `"${(m.shopAddress || m.wardLocality || '').replace(/"/g, '""')}"`,
      `"'${m.mobile || ''}"`,
      `"${m.username ? '@' + m.username : '-'}"`,
      `"${m.amountPaid ? '₹' + m.amountPaid : '₹6000'}"`,
      `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
      `"${m.receiptNumber || '-'}"`,
      `"${m.createdAt ? new Date(m.createdAt).toLocaleDateString('hi-IN') : '-'}"`,
    ]);
    filename = `Vyavsayik_Sadasya_Business_Excel_${Date.now()}.csv`;
  } else {
    headers = [
      'क्रमांक',
      'सदस्यता क्रमांक',
      'सदस्यता प्रकार',
      'सदस्य / दुकान मालिक का नाम',
      'जन्मदिनांक (DOB)',
      'कार्य (व्यक्तिगत)',
      'दुकान / प्रतिष्ठान का नाम (व्यवसायिक)',
      'पता / दुकान का पता / वार्ड',
      'मोबाइल नंबर',
      'यूज़र आईडी',
      'रक्त समूह',
      'ईमेल आईडी',
      'सदस्यता शुल्क (₹)',
      'UPI ट्रांजेक्शन / UTR नं.',
      'पावती रसीद नं.',
      'पंजीकरण दिनांक',
    ];
    rows = allMembers.map((m, idx) => [
      idx + 1,
      `"${m.membershipNumber || ''}"`,
      `"${m.type === 'BUSINESS' ? 'व्यवसायिक सदस्य (Business)' : 'संस्था सदस्य (व्यक्तिगत)'}"`,
      `"${(m.ownerName || m.fullName || '').replace(/"/g, '""')}"`,
      `"${(formatDobDisplay(m.dob) || '-').replace(/"/g, '""')}"`,
      `"${(m.work || '-').replace(/"/g, '""')}"`,
      `"${(m.shopName || '-').replace(/"/g, '""')}"`,
      `"${(m.shopAddress || m.wardLocality || '').replace(/"/g, '""')}"`,
      `"'${m.mobile || ''}"`,
      `"${m.username ? '@' + m.username : '-'}"`,
      `"${m.bloodGroup || '-'}"`,
      `"${m.email || '-'}"`,
      `"${m.amountPaid ? '₹' + m.amountPaid : m.type === 'BUSINESS' ? '₹6000' : '₹1100'}"`,
      `"${m.utrNumber ? "'" + m.utrNumber : '-'}"`,
      `"${m.receiptNumber || '-'}"`,
      `"${m.createdAt ? new Date(m.createdAt).toLocaleDateString('hi-IN') : '-'}"`,
    ]);
    filename = `Sanstha_Aur_Vyavsayik_Sadasya_All_Excel_${Date.now()}.csv`;
  }

  const csvContent = bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

interface MembershipViewProps {
  currentUser: User | null;
  members: SansthaMember[];
  rules: MembershipRules;
  isAdmin?: boolean;
  canEditRules?: boolean;
  canDeleteMember?: boolean;
  onRegisterOrUpdateMember: (
    data: Omit<SansthaMember, 'id' | 'membershipNumber' | 'createdAt'> & { id?: string }
  ) => Promise<SansthaMember | void>;
  onContribute?: (params: {
    campaignId: string;
    campaignTitle?: string;
    amount: number;
    donorName: string;
    donorMobile: string;
    isAnonymous: boolean;
    utrNumber?: string;
    paymentMethod?: 'UPI_APP' | 'QR_CODE';
  }) => Promise<{ receiptNumber: string }>;
  onUpdateRules?: (rules: { individualRules: string; businessRules: string }) => Promise<void>;
  onDeleteMember?: (id: string) => Promise<void>;
  activeMembershipType?: MembershipType;
  onMembershipTypeChange?: (type: MembershipType) => void;
  pendingBusinessDraft?: BusinessListing | null;
  onCompletePendingBusiness?: (
    businessId: string,
    membershipMeta: {
      membershipId?: string;
      receiptNumber?: string;
      utrNumber?: string;
    }
  ) => Promise<void>;
  onClearPendingBusiness?: () => void;
  pendingListing?: PendingListingForSahyog | null;
  onCompletePendingListing?: (
    listing: PendingListingForSahyog,
    membershipMeta: {
      membershipId?: string;
      receiptNumber?: string;
      utrNumber?: string;
    }
  ) => Promise<void>;
  onClearPendingListing?: () => void;
}

export const MembershipView: React.FC<MembershipViewProps> = ({
  currentUser,
  members,
  rules,
  isAdmin = false,
  canEditRules = false,
  canDeleteMember = false,
  onRegisterOrUpdateMember,
  onContribute,
  onUpdateRules,
  onDeleteMember,
  activeMembershipType,
  onMembershipTypeChange,
  pendingBusinessDraft,
  onCompletePendingBusiness,
  onClearPendingBusiness,
  pendingListing,
  onCompletePendingListing,
  onClearPendingListing,
}) => {
  const [activeType, setActiveType] = useState<MembershipType>(
    activeMembershipType || 'BUSINESS'
  );
  const [listFilter, setListFilter] = useState<'ALL' | 'INDIVIDUAL' | 'BUSINESS'>('ALL');
  const [adminViewMode, setAdminViewMode] = useState<'EXCEL' | 'CARDS'>('EXCEL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (activeMembershipType && activeMembershipType !== activeType) {
      setActiveType(activeMembershipType);
    }
  }, [activeMembershipType]);

  const selectMembershipType = (nextType: MembershipType) => {
    setActiveType(nextType);
    if (onMembershipTypeChange) {
      onMembershipTypeChange(nextType);
    }
  };

  // Admin Rules Editor State
  const [isEditingRules, setIsEditingRules] = useState(false);
  const [indRulesDraft, setIndRulesDraft] = useState(rules.individualRules);
  const [bizRulesDraft, setBizRulesDraft] = useState(rules.businessRules);
  const [savingRules, setSavingRules] = useState(false);
  const [rulesSavedMsg, setRulesSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditingRules) {
      setIndRulesDraft(rules.individualRules);
      setBizRulesDraft(rules.businessRules);
    }
  }, [rules, isEditingRules]);

  // UPI & QR Code / Barcode Config (Synced with Sahyog / Donation Backend + LocalStorage v2)
  const DEFAULT_QR_URL = '/assets/aistudio/2026-09-20-19-45-27-978_2eb0d6db.jpg';
  const [upiId, setUpiId] = useState<string>(
    () => localStorage.getItem('bn_upi_id_v2') || 'barnagarwalesamajiksansthan@sbi'
  );
  const [payeeName, setPayeeName] = useState<string>(
    () => localStorage.getItem('bn_payee_name_v2') || 'बड़नगर वाले सामाजिक संस्था'
  );
  const [customQrImageUrl, setCustomQrImageUrl] = useState<string>(
    () => localStorage.getItem('bn_custom_qr_url_v2') || DEFAULT_QR_URL
  );
  const [showAdminPaymentConfig, setShowAdminPaymentConfig] = useState<boolean>(false);
  const [savingPaymentConfig, setSavingPaymentConfig] = useState<boolean>(false);
  const [paymentConfigSavedMsg, setPaymentConfigSavedMsg] = useState<string | null>(null);

  // Fixed Default Membership Fees (Individual: ₹1,100 | Business: ₹6,000 — no custom amount input)
  const INDIVIDUAL_MEMBERSHIP_FEE = 1100;
  const BUSINESS_MEMBERSHIP_FEE = 6000;
  const [paymentMode, setPaymentMode] = useState<'UPI_APP' | 'QR_CODE'>('UPI_APP');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);
  const [membershipReceipt, setMembershipReceipt] = useState<{
    membershipNumber: string;
    receiptNumber: string;
    memberType: MembershipType;
    memberName: string;
    dob?: string;
    work?: string;
    shopName?: string;
    mobile: string;
    amount: number;
    utrNumber?: string;
  } | null>(null);

  // Load saved payment config from server (only apply if server was customized by Admin more recently)
  useEffect(() => {
    fetch('/api/sahyog/payment-config')
      .then((r) => r.json())
      .then((data) => {
        if (data?.paymentConfig) {
          const pc = data.paymentConfig;
          const localCustom = localStorage.getItem('bn_upi_config_customized') === 'true';
          const localUpdatedAt = Number(localStorage.getItem('bn_upi_config_updated_at') || '0');
          const serverUpdatedAt = pc.updatedAt ? new Date(pc.updatedAt).getTime() : 0;

          if (localCustom && (!pc.isCustomized || localUpdatedAt > serverUpdatedAt)) {
            fetch('/api/sahyog/payment-config', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                upiId: localStorage.getItem('bn_upi_id_v2') || upiId,
                payeeName: localStorage.getItem('bn_payee_name_v2') || payeeName,
                customQrImageUrl: localStorage.getItem('bn_custom_qr_url_v2') || customQrImageUrl,
                isCustomized: true,
                updatedAt: new Date(localUpdatedAt || Date.now()).toISOString(),
              }),
            }).catch(() => {});
            return;
          }

          if (pc.isCustomized) {
            if (pc.upiId) {
              setUpiId(pc.upiId);
              localStorage.setItem('bn_upi_id_v2', pc.upiId);
            }
            if (pc.payeeName) {
              setPayeeName(pc.payeeName);
              localStorage.setItem('bn_payee_name_v2', pc.payeeName);
            }
            if (pc.customQrImageUrl) {
              setCustomQrImageUrl(pc.customQrImageUrl);
              localStorage.setItem('bn_custom_qr_url_v2', pc.customQrImageUrl);
            }
            localStorage.setItem('bn_upi_config_customized', 'true');
            if (serverUpdatedAt > 0) {
              localStorage.setItem('bn_upi_config_updated_at', String(serverUpdatedAt));
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const activeAmount =
    activeType === 'BUSINESS' ? BUSINESS_MEMBERSHIP_FEE : INDIVIDUAL_MEMBERSHIP_FEE;
  const paymentNote =
    activeType === 'BUSINESS'
      ? 'बड़नगर वाले सामाजिक संस्था - व्यावसायिक सहयोग (₹6000)'
      : 'बड़नगर वाले सामाजिक संस्था - व्यक्तिगत सहयोग (₹1100)';

  // Standard NPCI UPI Deep Link
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
    payeeName.trim()
  )}&am=${activeAmount}&cu=INR&tn=${encodeURIComponent(paymentNote)}`;

  // Auto-generated Scannable QR Code for the UPI Deep Link
  const generatedQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=10&data=${encodeURIComponent(
    upiDeepLink
  )}`;

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(upiId.trim()).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (result) {
        setCustomQrImageUrl(result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveAdminPaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaymentConfig(true);
    setPaymentConfigSavedMsg(null);
    const nowTs = Date.now();
    try {
      localStorage.setItem('bn_upi_id_v2', upiId.trim());
      localStorage.setItem('bn_payee_name_v2', payeeName.trim());
      localStorage.setItem('bn_custom_qr_url_v2', customQrImageUrl);
      localStorage.setItem('bn_upi_config_customized', 'true');
      localStorage.setItem('bn_upi_config_updated_at', String(nowTs));

      await fetch('/api/sahyog/payment-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId: upiId.trim(),
          payeeName: payeeName.trim(),
          customQrImageUrl,
          note: paymentNote,
          isCustomized: true,
          updatedAt: new Date(nowTs).toISOString(),
        }),
      });
      setPaymentConfigSavedMsg('UPI ID एवं बारकोड (QR कोड) सेटिंग स्थायी रूप से सेव हो गई है!');
      setTimeout(() => setPaymentConfigSavedMsg(null), 3500);
    } catch {
      setPaymentConfigSavedMsg('सेटिंग लोकल में सेव कर दी गई है।');
    } finally {
      setSavingPaymentConfig(false);
    }
  };

  // Individual Membership Form State (Auto-filled from currentUser ID, with Edit toggle)
  const [isIndividualEditable, setIsIndividualEditable] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | undefined>(undefined);
  const [indFullName, setIndFullName] = useState(currentUser?.fullName || '');
  const [indDob, setIndDob] = useState('');
  const [indWork, setIndWork] = useState('');
  const [indMobile, setIndMobile] = useState(currentUser?.mobile || '');
  const [indWardLocality, setIndWardLocality] = useState(currentUser?.wardLocality || 'बड़नगर');
  const [indBloodGroup, setIndBloodGroup] = useState<string>(currentUser?.bloodGroup || '');
  const [indEmail, setIndEmail] = useState(currentUser?.email || '');

  // Business Membership Form State (Shop Name, Owner Name, DOB, Shop Address, Mobile Number)
  const [editingBizMemberId, setEditingBizMemberId] = useState<string | undefined>(undefined);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState(currentUser?.fullName || '');
  const [bizDob, setBizDob] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [bizMobile, setBizMobile] = useState(currentUser?.mobile || '');

  const [submitting, setSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const effectivePendingListing: PendingListingForSahyog | null =
    pendingListing ||
    (pendingBusinessDraft
      ? {
          module: 'directory',
          requiredMembershipType: 'BUSINESS',
          itemId: pendingBusinessDraft.id,
          title: pendingBusinessDraft.businessName,
          category: pendingBusinessDraft.category,
          ownerName: pendingBusinessDraft.ownerName,
          address: pendingBusinessDraft.address,
          contactNumber: pendingBusinessDraft.contactNumber,
          createdAt: pendingBusinessDraft.createdAt,
        }
      : null);

  const sahyogSubmittedRef = useRef(false);
  const latestSahyogStateRef = useRef({
    activeType,
    currentUser,
    effectivePendingListing,
    indFullName,
    indDob,
    indWork,
    indMobile,
    indWardLocality,
    indBloodGroup,
    indEmail,
    shopName,
    ownerName,
    bizDob,
    shopAddress,
    bizMobile,
    utrNumber,
    paymentMode,
  });

  latestSahyogStateRef.current = {
    activeType,
    currentUser,
    effectivePendingListing,
    indFullName,
    indDob,
    indWork,
    indMobile,
    indWardLocality,
    indBloodGroup,
    indEmail,
    shopName,
    ownerName,
    bizDob,
    shopAddress,
    bizMobile,
    utrNumber,
    paymentMode,
  };

  const persistAbandonedSahyogDraft = (useBeacon = false) => {
    if (sahyogSubmittedRef.current) return;
    const st = latestSahyogStateRef.current;
    if (!st.currentUser) return;
    const pending = st.effectivePendingListing;
    const targetType = pending?.requiredMembershipType || st.activeType;

    if (targetType === 'BUSINESS') {
      const hasTyped = Boolean(
        pending ||
          st.shopName.trim() ||
          st.shopAddress.trim() ||
          st.bizDob.trim() ||
          st.utrNumber.trim()
      );
      if (!hasTyped) return;
      saveAbandonedFormDraft({
        currentUser: st.currentUser,
        module: 'sahyog_business',
        stage: 'LEFT_SAHYOG_FORM',
        linkedItemId: pending?.itemId,
        linkedTitle: pending?.title,
        formData: {
          'संबद्ध सेक्शन':
            pending?.module === 'hospitals'
              ? 'अस्पताल और क्लिनिक'
              : pending?.module === 'directory'
              ? 'स्थानीय बाजार'
              : 'व्यावसायिक सहयोग',
          'संबद्ध प्रविष्टि': pending?.title || '',
          'दुकान/संस्थान का नाम': st.shopName,
          'संचालक का नाम': st.ownerName,
          'जन्म तिथि': st.bizDob,
          'दुकान/संस्थान पता': st.shopAddress,
          'मोबाइल नंबर': st.bizMobile,
          'UTR / ट्रांज़ैक्शन नंबर': st.utrNumber,
          'भुगतान माध्यम': st.paymentMode,
        },
        useBeacon,
      });
    } else {
      const hasTyped = Boolean(
        pending ||
          st.indWork.trim() ||
          st.indDob.trim() ||
          st.utrNumber.trim()
      );
      if (!hasTyped) return;
      saveAbandonedFormDraft({
        currentUser: st.currentUser,
        module: 'sahyog_individual',
        stage: 'LEFT_SAHYOG_FORM',
        linkedItemId: pending?.itemId,
        linkedTitle: pending?.title,
        formData: {
          'संबद्ध सेक्शन':
            pending?.module === 'rentals'
              ? 'किराए पर उपलब्ध'
              : pending?.module === 'avashyakta'
              ? 'आवश्यकता'
              : 'व्यक्तिगत सहयोग',
          'संबद्ध प्रविष्टि': pending?.title || '',
          'पूरा नाम': st.indFullName,
          'जन्म तिथि': st.indDob,
          'कार्य / व्यवसाय': st.indWork,
          'मोबाइल नंबर': st.indMobile,
          'पता / वार्ड': st.indWardLocality,
          'रक्त समूह': st.indBloodGroup,
          'ईमेल': st.indEmail,
          'UTR / ट्रांज़ैक्शन नंबर': st.utrNumber,
          'भुगतान माध्यम': st.paymentMode,
        },
        useBeacon,
      });
    }
  };

  // Auto-select tab and pre-fill fields when arriving from Self-Listing Step 1 (Directory / Hospitals / Rentals / Avashyakta)
  useEffect(() => {
    if (!effectivePendingListing) return;
    sahyogSubmittedRef.current = false;
    const reqType = effectivePendingListing.requiredMembershipType;
    setActiveType(reqType);
    if (onMembershipTypeChange) onMembershipTypeChange(reqType);

    const mob10 = String(effectivePendingListing.contactNumber || '')
      .replace(/\D/g, '')
      .slice(-10);

    if (reqType === 'BUSINESS' && !editingBizMemberId) {
      if (effectivePendingListing.title) setShopName(effectivePendingListing.title);
      if (effectivePendingListing.ownerName) setOwnerName(effectivePendingListing.ownerName);
      if (effectivePendingListing.address) setShopAddress(effectivePendingListing.address);
      if (mob10.length === 10) setBizMobile(mob10);
    } else if (reqType === 'INDIVIDUAL' && !editingMemberId) {
      if (effectivePendingListing.ownerName) setIndFullName(effectivePendingListing.ownerName);
      if (effectivePendingListing.address) setIndWardLocality(effectivePendingListing.address);
      if (mob10.length === 10) setIndMobile(mob10);
      if (effectivePendingListing.title) setIndWork(effectivePendingListing.title);
    }
  }, [effectivePendingListing?.itemId, effectivePendingListing?.module]);

  // Debounced autosave & leave/unload tracking for Sahyog form so Admin sees abandoned Sahyog attempts
  useEffect(() => {
    if (!currentUser) return;
    const timer = setTimeout(() => {
      persistAbandonedSahyogDraft(false);
    }, 1800);
    return () => clearTimeout(timer);
  }, [
    currentUser,
    activeType,
    effectivePendingListing?.itemId,
    indFullName,
    indDob,
    indWork,
    indMobile,
    indWardLocality,
    shopName,
    ownerName,
    bizDob,
    shopAddress,
    bizMobile,
    utrNumber,
  ]);

  useEffect(() => {
    const handleUnload = () => persistAbandonedSahyogDraft(true);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
      persistAbandonedSahyogDraft(false);
    };
  }, []);

  // Sync Individual fields from logged-in user ID when switching to INDIVIDUAL tab (unless editing a specific record)
  useEffect(() => {
    if (currentUser && !editingMemberId) {
      const existingMyIndividual = members.find(
        (m) =>
          m.type === 'INDIVIDUAL' &&
          ((m.userId && m.userId === currentUser.id) ||
            (m.username &&
              currentUser.username &&
              m.username.toLowerCase() === currentUser.username.toLowerCase()) ||
            (m.mobile && m.mobile === currentUser.mobile))
      );

      if (existingMyIndividual) {
        setIndFullName(existingMyIndividual.fullName || currentUser.fullName || '');
        setIndDob(existingMyIndividual.dob || '');
        setIndWork(existingMyIndividual.work || '');
        setIndMobile(existingMyIndividual.mobile || currentUser.mobile || '');
        setIndWardLocality(existingMyIndividual.wardLocality || currentUser.wardLocality || 'बड़नगर');
        setIndBloodGroup(existingMyIndividual.bloodGroup || currentUser.bloodGroup || '');
        setIndEmail(existingMyIndividual.email || currentUser.email || '');
      } else {
        setIndFullName(currentUser.fullName || '');
        setIndMobile(currentUser.mobile || '');
        setIndWardLocality(currentUser.wardLocality || 'बड़नगर');
        setIndBloodGroup(currentUser.bloodGroup || '');
        setIndEmail(currentUser.email || '');
      }
    }
  }, [currentUser, activeType, editingMemberId, members]);

  const myExistingIndividualMember = currentUser
    ? members.find(
        (m) =>
          m.type === 'INDIVIDUAL' &&
          ((m.userId && m.userId === currentUser.id) ||
            (m.username &&
              currentUser.username &&
              m.username.toLowerCase() === currentUser.username.toLowerCase()) ||
            (m.mobile && m.mobile === currentUser.mobile))
      )
    : undefined;

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateRules) return;
    setSavingRules(true);
    setRulesSavedMsg(null);
    try {
      await onUpdateRules({
        individualRules: indRulesDraft.trim(),
        businessRules: bizRulesDraft.trim(),
      });
      setIsEditingRules(false);
      setRulesSavedMsg('✅ व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग के नियम सफलतापूर्वक अपडेट कर दिए गए हैं!');
      setTimeout(() => setRulesSavedMsg(null), 4000);
    } catch {
      setRulesSavedMsg('नियम सहेजने में त्रुटि हुई।');
    } finally {
      setSavingRules(false);
    }
  };

  const handleIndividualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);

    const cleanName = indFullName.trim();
    const cleanMobile = indMobile.replace(/\D/g, '');
    const cleanAddress = indWardLocality.trim();

    if (!cleanName || cleanMobile.length !== 10 || !cleanAddress) {
      setFormNotice({
        type: 'error',
        text: 'कृपया नाम, 10 अंकों का मोबाइल नंबर एवं पता/वार्ड अनिवार्य रूप से भरें।',
      });
      return;
    }

    const finalAmount = INDIVIDUAL_MEMBERSHIP_FEE;

    setSubmitting(true);
    try {
      let generatedReceiptNo = `MEM-RCPT-${Math.floor(100000 + Math.random() * 900000)}`;
      if (onContribute && finalAmount && finalAmount >= 1) {
        try {
          const contribRes = await onContribute({
            campaignId: 'sanstha-membership-fund',
            campaignTitle: `${payeeName} — व्यक्तिगत सहयोग कोष`,
            amount: finalAmount,
            donorName: cleanName,
            donorMobile: cleanMobile,
            isAnonymous: false,
            utrNumber: utrNumber.trim() || undefined,
            paymentMethod: paymentMode,
          });
          if (contribRes?.receiptNumber) {
            generatedReceiptNo = contribRes.receiptNumber;
          }
        } catch {}
      }

      const targetId = editingMemberId || myExistingIndividualMember?.id;
      const savedMember = await onRegisterOrUpdateMember({
        id: targetId,
        type: 'INDIVIDUAL',
        userId: currentUser?.id,
        username: currentUser?.username,
        fullName: cleanName,
        dob: indDob.trim() || undefined,
        work: indWork.trim() || undefined,
        mobile: cleanMobile,
        wardLocality: cleanAddress,
        bloodGroup: indBloodGroup || undefined,
        email: indEmail.trim() || undefined,
        amountPaid: finalAmount,
        utrNumber: utrNumber.trim() || undefined,
        paymentMethod: paymentMode,
        receiptNumber: generatedReceiptNo,
      });

      const finalIndReceiptNo = (savedMember && savedMember.receiptNumber) || generatedReceiptNo;
      const finalIndUtr = utrNumber.trim() || undefined;
      let submittedListingForApproval = false;
      const pendingIndTitle =
        effectivePendingListing?.requiredMembershipType === 'INDIVIDUAL'
          ? effectivePendingListing.title
          : '';
      const pendingIndSectionLabel =
        effectivePendingListing?.module === 'rentals'
          ? 'किराए पर उपलब्ध'
          : effectivePendingListing?.module === 'avashyakta'
          ? 'आवश्यकता'
          : '';

      if (
        effectivePendingListing &&
        effectivePendingListing.requiredMembershipType === 'INDIVIDUAL' &&
        onCompletePendingListing
      ) {
        try {
          await onCompletePendingListing(effectivePendingListing, {
            membershipId: savedMember?.id,
            receiptNumber: finalIndReceiptNo,
            utrNumber: finalIndUtr,
          });
          submittedListingForApproval = true;
        } catch {}
      }

      sahyogSubmittedRef.current = true;
      clearAbandonedFormDraft({
        currentUser,
        module: 'sahyog_individual',
        linkedItemId: effectivePendingListing?.itemId,
      });

      setIsIndividualEditable(false);
      setEditingMemberId(undefined);

      setMembershipReceipt({
        membershipNumber:
          (savedMember && savedMember.membershipNumber) ||
          myExistingIndividualMember?.membershipNumber ||
          `BNG-IND-${Math.floor(1000 + Math.random() * 9000)}`,
        receiptNumber: finalIndReceiptNo,
        memberType: 'INDIVIDUAL',
        memberName: cleanName,
        dob: indDob.trim() || undefined,
        work: indWork.trim() || undefined,
        mobile: cleanMobile,
        amount: finalAmount,
        utrNumber: finalIndUtr,
      });

      setUtrNumber('');
      setFormNotice({
        type: 'success',
        text: submittedListingForApproval
          ? `🎉 बधाई हो! आपका व्यक्तिगत सहयोग दर्ज हो गया है और "${pendingIndTitle}" की जानकारी एडमिन अप्रूवल के लिए भेज दी गई है। एडमिन अप्रूवल के बाद यह ${pendingIndSectionLabel} सेक्शन में लाइव दिखेगी!`
          : targetId
          ? '✅ आपकी व्यक्तिगत सहयोग एवं भुगतान जानकारी सफलतापूर्वक अपडेट कर दी गई है!'
          : '🎉 बधाई हो! व्यक्तिगत सहयोग में आपका पंजीकरण एवं संस्था खाते में सहयोग दर्ज हो गया है।',
      });
      setTimeout(() => setFormNotice(null), 9000);
    } catch (err: any) {
      setFormNotice({
        type: 'error',
        text: err?.message || 'सदस्यता पंजीकरण में त्रुटि हुई।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBusinessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);

    const cleanShop = shopName.trim();
    const cleanOwner = ownerName.trim();
    const cleanAddr = shopAddress.trim();
    const cleanMobile = bizMobile.replace(/\D/g, '');

    if (!cleanShop || !cleanOwner || !cleanAddr || cleanMobile.length !== 10) {
      setFormNotice({
        type: 'error',
        text: 'कृपया दुकान का नाम, दुकान मालिक का नाम, दुकान का पता और 10 अंकों का मोबाइल नंबर सभी कॉलम भरें।',
      });
      return;
    }

    const finalAmount = BUSINESS_MEMBERSHIP_FEE;

    setSubmitting(true);
    try {
      let generatedReceiptNo = `MEM-RCPT-${Math.floor(100000 + Math.random() * 900000)}`;
      if (onContribute && finalAmount && finalAmount >= 1) {
        try {
          const contribRes = await onContribute({
            campaignId: 'sanstha-membership-fund',
            campaignTitle: `${payeeName} — व्यावसायिक सहयोग कोष (${cleanShop})`,
            amount: finalAmount,
            donorName: `${cleanOwner} (${cleanShop})`,
            donorMobile: cleanMobile,
            isAnonymous: false,
            utrNumber: utrNumber.trim() || undefined,
            paymentMethod: paymentMode,
          });
          if (contribRes?.receiptNumber) {
            generatedReceiptNo = contribRes.receiptNumber;
          }
        } catch {}
      }

      const savedMember = await onRegisterOrUpdateMember({
        id: editingBizMemberId,
        type: 'BUSINESS',
        userId: currentUser?.id,
        username: currentUser?.username,
        shopName: cleanShop,
        ownerName: cleanOwner,
        shopAddress: cleanAddr,
        fullName: cleanOwner,
        dob: bizDob.trim() || undefined,
        mobile: cleanMobile,
        wardLocality: cleanAddr,
        amountPaid: finalAmount,
        utrNumber: utrNumber.trim() || undefined,
        paymentMethod: paymentMode,
        receiptNumber: generatedReceiptNo,
      });

      const finalReceiptNo = (savedMember && savedMember.receiptNumber) || generatedReceiptNo;
      const finalUtr = utrNumber.trim() || undefined;
      let submittedForAdminApproval = false;
      const pendingBizModule = effectivePendingListing?.module;

      if (
        effectivePendingListing &&
        effectivePendingListing.requiredMembershipType === 'BUSINESS' &&
        onCompletePendingListing
      ) {
        try {
          await onCompletePendingListing(effectivePendingListing, {
            membershipId: savedMember?.id,
            receiptNumber: finalReceiptNo,
            utrNumber: finalUtr,
          });
          submittedForAdminApproval = true;
        } catch {}
      } else if (pendingBusinessDraft && onCompletePendingBusiness) {
        try {
          await onCompletePendingBusiness(pendingBusinessDraft.id, {
            membershipId: savedMember?.id,
            receiptNumber: finalReceiptNo,
            utrNumber: finalUtr,
          });
          submittedForAdminApproval = true;
        } catch {}
      }

      sahyogSubmittedRef.current = true;
      clearAbandonedFormDraft({
        currentUser,
        module: 'sahyog_business',
        linkedItemId: effectivePendingListing?.itemId,
      });

      setMembershipReceipt({
        membershipNumber:
          (savedMember && savedMember.membershipNumber) ||
          `BNG-BIZ-${Math.floor(1000 + Math.random() * 9000)}`,
        receiptNumber: finalReceiptNo,
        memberType: 'BUSINESS',
        memberName: cleanOwner,
        dob: bizDob.trim() || undefined,
        shopName: cleanShop,
        mobile: cleanMobile,
        amount: finalAmount,
        utrNumber: finalUtr,
      });

      setShopName('');
      setBizDob('');
      setShopAddress('');
      setUtrNumber('');
      setEditingBizMemberId(undefined);
      setFormNotice({
        type: 'success',
        text: submittedForAdminApproval
          ? pendingBizModule === 'hospitals'
            ? `🎉 बधाई हो! आपका व्यावसायिक सहयोग दर्ज हो गया है और आपका अस्पताल/क्लिनिक "${cleanShop}" एडमिन अप्रूवल के लिए भेज दिया गया है। एडमिन के अप्रूवल के बाद यह अस्पताल और क्लिनिक सेक्शन में लाइव हो जाएगा!`
            : `🎉 बधाई हो! आपका व्यावसायिक सहयोग दर्ज हो गया है और आपका व्यापार "${cleanShop}" एडमिन अप्रूवल के लिए भेज दिया गया है। एडमिन के अप्रूवल के बाद यह स्थानीय बाजार में लाइव हो जाएगा!`
          : editingBizMemberId
          ? '✅ व्यावसायिक सहयोग एवं भुगतान की जानकारी सफलतापूर्वक अपडेट कर दी गई है!'
          : '🎉 बधाई हो! आपका व्यावसायिक सहयोग (दुकान/प्रतिष्ठान) एवं भुगतान विवरण सफलतापूर्वक दर्ज कर लिया गया है।',
      });
      setTimeout(() => setFormNotice(null), 9000);
    } catch (err: any) {
      setFormNotice({
        type: 'error',
        text: err?.message || 'व्यावसायिक सहयोग दर्ज करने में त्रुटि हुई।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEditMember = (member: SansthaMember) => {
    setFormNotice(null);
    setMembershipReceipt(null);
    setUtrNumber(member.utrNumber || '');

    if (member.type === 'INDIVIDUAL') {
      selectMembershipType('INDIVIDUAL');
      setEditingMemberId(member.id);
      setIndFullName(member.fullName || '');
      setIndDob(member.dob || '');
      setIndWork(member.work || '');
      setIndMobile(member.mobile || '');
      setIndWardLocality(member.wardLocality || '');
      setIndBloodGroup(member.bloodGroup || '');
      setIndEmail(member.email || '');
      setIsIndividualEditable(true);
    } else {
      selectMembershipType('BUSINESS');
      setEditingBizMemberId(member.id);
      setShopName(member.shopName || '');
      setOwnerName(member.ownerName || member.fullName || '');
      setBizDob(member.dob || '');
      setShopAddress(member.shopAddress || member.wardLocality || '');
      setBizMobile(member.mobile || '');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const individualCount = members.filter((m) => m.type === 'INDIVIDUAL').length;
  const businessCount = members.filter((m) => m.type === 'BUSINESS').length;

  const filteredMembers = members.filter((m) => {
    if (listFilter !== 'ALL' && m.type !== listFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (m.fullName && m.fullName.toLowerCase().includes(q)) ||
      (m.work && m.work.toLowerCase().includes(q)) ||
      (m.shopName && m.shopName.toLowerCase().includes(q)) ||
      (m.ownerName && m.ownerName.toLowerCase().includes(q)) ||
      (m.shopAddress && m.shopAddress.toLowerCase().includes(q)) ||
      (m.wardLocality && m.wardLocality.toLowerCase().includes(q)) ||
      (m.mobile && m.mobile.includes(q)) ||
      (m.membershipNumber && m.membershipNumber.toLowerCase().includes(q)) ||
      (m.username && m.username.toLowerCase().includes(q))
    );
  });

  const membersPagination = useListPagination(filteredMembers, {
    initialCount: 12,
    step: 12,
    resetKey: `${listFilter}|${searchQuery.trim().toLowerCase()}`,
  });

  const activeRulesText =
    activeType === 'INDIVIDUAL' ? rules.individualRules : rules.businessRules;

  const ruleLines = (activeRulesText || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  // Shared Reusable UPI & Barcode Payment Block (Fixed Default Fee: ₹1,100 Individual / ₹6,000 Business)
  const renderUpiBarcodePaymentSection = (membershipLabel: string) => (
    <div className="rounded-2xl border-2 border-emerald-600/30 overflow-hidden bg-white shadow-2xs my-4">
      <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-emerald-800 text-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 bg-amber-400 text-slate-950 text-[11px] font-black rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            सीधा संस्था के खाते में भुगतान (Zero Commission)
          </span>
          <span className="text-xs text-blue-100 font-mono">
            UPI ID: <strong className="text-amber-300">{upiId}</strong>
          </span>
        </div>
        <h4 className="text-base sm:text-lg font-black mt-2">
          {payeeName} — {membershipLabel} निर्धारित शुल्क: ₹{activeAmount.toLocaleString('en-IN')}
        </h4>
        <p className="text-xs text-blue-100 mt-1 leading-relaxed">
          {membershipLabel} की निर्धारित राशि <strong>₹{activeAmount.toLocaleString('en-IN')}</strong> सीधे संस्था के बैंक खाते (<strong>{payeeName}</strong>) में जाएगी। नीचे सीधे अपने{' '}
          <strong>UPI ऐप (PhonePe / GPay / Paytm)</strong> से या <strong>QR कोड (बारकोड)</strong> स्कैन करके भुगतान करें।
        </p>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* Step 1: Fixed Default Membership Fee Display (No custom amount option) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/80 border-2 border-emerald-500/40">
          <div>
            <span className="text-[11px] font-black text-emerald-900 uppercase tracking-wider block">
              निर्धारित {membershipLabel} शुल्क (Fixed Membership Fee)
            </span>
            <p className="text-xs text-slate-600 mt-0.5">
              {activeType === 'BUSINESS'
                ? 'व्यावसायिक सहयोग हेतु निर्धारित सहयोग राशि ₹6,000 है।'
                : 'व्यक्तिगत सहयोग हेतु निर्धारित सहयोग राशि ₹1,100 है।'}
            </p>
          </div>
          <div className="px-5 py-2.5 rounded-xl bg-[#1e3a8a] text-white font-black text-lg sm:text-xl shadow-xs shrink-0 text-center tabular-nums">
            ₹{activeAmount.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Step 2: Direct UPI App AND QR Code / Barcode Section */}
        <div className="space-y-3.5">
          <label className="block text-xs font-black text-slate-900 uppercase tracking-wider">
            चरण 2: संस्था के खाते में सीधे UPI ऐप से या बारकोड (QR कोड) स्कैन करके भुगतान करें
          </label>

          <div className="grid grid-cols-2 gap-2.5 p-1 bg-slate-100 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPaymentMode('UPI_APP')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                paymentMode === 'UPI_APP'
                  ? 'bg-white text-[#1e3a8a] shadow-xs border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>सीधे UPI ऐप व बारकोड से पेमेंट</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMode('QR_CODE')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                paymentMode === 'QR_CODE'
                  ? 'bg-white text-[#1e3a8a] shadow-xs border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-4 h-4 text-orange-600 shrink-0" />
              <span>बड़ा बारकोड / QR कोड स्कैनर</span>
            </button>
          </div>

          {paymentMode === 'UPI_APP' ? (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <span className="text-xs font-black text-slate-900 block">
                    संस्था का खाता नाम: <span className="text-[#1e3a8a] text-sm">{payeeName}</span>
                  </span>
                  <span className="text-[11px] text-slate-600">
                    आधिकारिक UPI ID: <strong className="font-mono text-slate-900">{upiId}</strong>
                  </span>
                </div>
                <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-black text-xs self-start sm:self-auto">
                  सदस्यता राशि: ₹{activeAmount}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {/* Left: Direct UPI App Deep-Link Buttons */}
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-bold text-slate-700">
                    1. मोबाइल के किसी भी UPI ऐप बटन पर टैप करके सीधे संस्था के खाते में ₹{activeAmount} भेजें:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={upiDeepLink}
                      className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#5f259f] hover:bg-[#4b1c7d] text-white font-bold text-xs shadow-xs transition"
                    >
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4 shrink-0" />
                        <span>PhonePe से ₹{activeAmount} भेजें</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    </a>

                    <a
                      href={upiDeepLink}
                      className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs shadow-xs transition"
                    >
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4 shrink-0" />
                        <span>Google Pay से ₹{activeAmount} भेजें</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    </a>

                    <a
                      href={upiDeepLink}
                      className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#002970] hover:bg-[#001d52] text-white font-bold text-xs shadow-xs transition"
                    >
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4 shrink-0" />
                        <span>Paytm से ₹{activeAmount} भेजें</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    </a>

                    <a
                      href={upiDeepLink}
                      className="flex items-center justify-between px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition"
                    >
                      <div className="flex items-center gap-2">
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>BHIM / अन्य UPI ऐप खोलें</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    </a>
                  </div>

                  {/* Copyable UPI ID Bar */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-slate-500">संस्था UPI ID: </span>
                      <strong className="font-mono text-slate-900 select-all">{upiId}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">UPI ID कॉपी हो गई!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>UPI ID कॉपी करें</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Right: Official Uploaded Barcode / QR Code Preview */}
                <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-emerald-500/40 p-4 text-center space-y-2 shadow-2xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black inline-block">
                    2. संस्था का बारकोड / QR कोड स्कैन करें
                  </span>
                  <div className="font-black text-xs text-slate-900">{payeeName}</div>
                  <img
                    src={customQrImageUrl || generatedQrUrl}
                    alt={`${payeeName} UPI QR Code`}
                    className="w-44 h-44 object-contain mx-auto rounded-lg border border-slate-100 p-1"
                  />
                  <div className="text-[11px] font-mono font-bold text-slate-700 break-all">
                    {upiId}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('QR_CODE')}
                    className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    बड़ा बारकोड (Full QR) देखें →
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Full QR Code / Barcode Scanner Section */
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 text-center space-y-4">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-[11px] font-black inline-block">
                  आधिकारिक संस्था UPI बारकोड / QR स्कैनर (₹{activeAmount})
                </span>
                <h3 className="text-base font-black text-[#1e3a8a]">{payeeName}</h3>
                <p className="text-xs text-slate-600">
                  किसी भी UPI ऐप (PhonePe, GPay, Paytm, BHIM) से नीचे दिया गया बारकोड स्कैन करके सदस्यता शुल्क संस्था के खाते में भेजें
                </p>
                <p className="text-xs font-mono font-bold text-slate-900">UPI ID: {upiId}</p>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-emerald-500/50 inline-block shadow-sm mx-auto">
                <img
                  src={customQrImageUrl || generatedQrUrl}
                  alt="UPI Payment QR Code"
                  className="w-64 h-64 object-contain mx-auto"
                />
                <div className="pt-2 mt-2 border-t border-slate-100 text-xs font-black text-slate-800">
                  {payeeName} — ₹{activeAmount}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">UPI ID कॉपी हो गई ({upiId})</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>UPI ID कॉपी करें: {upiId}</span>
                    </>
                  )}
                </button>

                <a
                  href={upiDeepLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>सीधे UPI ऐप में खोलें</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Step 3: Enter UPI Transaction / UTR Number */}
        <div className="bg-amber-50/70 rounded-xl border border-amber-300 p-3.5 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="block text-xs font-black text-slate-900">
              चरण 3: भुगतान के बाद UPI ट्रांजेक्शन नंबर (Transaction / UTR नं.) दर्ज करें:
            </label>
            <span className="text-[11px] font-bold text-red-700">
              नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।
            </span>
          </div>
          <input
            type="text"
            placeholder="यहाँ 12 अंकों का UPI ट्रांजेक्शन / UTR नंबर लिखें (उदा. 426518920123)"
            value={utrNumber}
            onChange={(e) => setUtrNumber(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-blue-600 font-mono"
          />
        </div>
      </div>
    </div>
  );

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    badgeText: headerBadge,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('membership', {
    title: 'संस्था सदस्यता (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग)',
    subtitle: `व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग की राशि सीधे ${payeeName} के खाते में UPI / बारकोड के माध्यम से जमा होती है।`,
    badgeText: 'हम बड़नगर वाले सामाजिक संस्था — आधिकारिक सदस्यता एवं सहयोग पोर्टल',
  });

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1e3a8a] via-indigo-900 to-blue-900 text-white p-5 sm:p-6 shadow-sm border border-blue-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{headerBadge}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-amber-400 shrink-0" />
              <span>{headerTitle}</span>
            </h1>
            <p className="text-xs text-blue-100 leading-relaxed max-w-2xl">
              {headerSubtitle}
            </p>
          </div>

          {/* Live Counts, Admin UPI Settings & Admin CSV Export */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin && (
              <>
                <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                  <div className="text-base font-black text-amber-300 tabular-nums">{individualCount}</div>
                  <div className="text-[10px] text-blue-100 font-semibold">व्यक्तिगत सदस्य</div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                  <div className="text-base font-black text-emerald-300 tabular-nums">{businessCount}</div>
                  <div className="text-[10px] text-blue-100 font-semibold">व्यवसायिक सदस्य</div>
                </div>
              </>
            )}
            {(isAdmin || canEditRules) && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="dark"
              />
            )}
            {(isAdmin || canEditRules) && (
              <button
                type="button"
                onClick={() => setShowAdminPaymentConfig(!showAdminPaymentConfig)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>{showAdminPaymentConfig ? 'UPI सेटिंग बंद करें' : 'UPI / बारकोड सेटिंग'}</span>
              </button>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAdminViewMode('EXCEL');
                    setListFilter('ALL');
                    document
                      .getElementById('admin-membership-excel-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-[#1e3a8a] hover:bg-blue-50 text-xs font-black shadow-xs transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>📊 एडमिन एक्सेल शीट देखें</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadMembersExcelCsv(members, 'INDIVIDUAL')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>संस्था सदस्य Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadMembersExcelCsv(members, 'BUSINESS')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>व्यवसायिक सदस्य Excel</span>
                </button>
              </>
            )}
          </div>
        </div>

        {(isAdmin || canEditRules) && isEditingHeader && (
          <InlineSectionHeaderEditor
            initialTitle={headerTitle}
            initialSubtitle={headerSubtitle}
            initialBadgeText={headerBadge}
            hasBadge={true}
            onSave={saveHeader}
            onCancel={() => setIsEditingHeader(false)}
          />
        )}
      </div>

      {/* Super Admin UPI & QR Code Configuration Panel (Synced with Donation) */}
      {(isAdmin || canEditRules) && showAdminPaymentConfig && (
        <form
          onSubmit={handleSaveAdminPaymentConfig}
          className="bg-slate-900 text-white rounded-2xl border-2 border-amber-400 p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-sm font-black text-amber-300">
                  एडमिन: संस्था खाता UPI ID और बारकोड (QR Code) सेटिंग
                </h2>
                <p className="text-[11px] text-slate-300">
                  यहाँ संस्था के खाते की UPI ID या बारकोड अपडेट करने पर यह डोनेशन और संस्था सदस्यता दोनों जगह लागू होगा
                </p>
              </div>
            </div>
          </div>

          {paymentConfigSavedMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{paymentConfigSavedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">
                1. संस्था की आधिकारिक UPI ID *
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="उदा. barnagarwalesamajiksansthan@sbi"
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-600 text-white text-xs font-mono focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">
                2. संस्था / खाताधारक का नाम (Payee Name) *
              </label>
              <input
                type="text"
                required
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder="उदा. बड़नगर वाले सामाजिक संस्था"
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-600 text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-xl p-4 border border-slate-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-amber-300 block">
                  3. संस्था का QR कोड (बारकोड) फोटो अपलोड करें (वैकल्पिक)
                </span>
                <span className="text-[11px] text-slate-300">
                  अपना बैंक/UPI बारकोड फोटो अपलोड करें, अथवा UPI ID से ऑटोमैटिक बारकोड बन जाएगा।
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>QR फोटो चुनें</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrFileUpload}
                    className="hidden"
                  />
                </label>

                {customQrImageUrl && (
                  <button
                    type="button"
                    onClick={() => setCustomQrImageUrl('')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>हटाएं (ऑटो QR रखें)</span>
                  </button>
                )}
              </div>
            </div>

            {customQrImageUrl && (
              <div className="flex items-center gap-3 pt-2">
                <img
                  src={customQrImageUrl}
                  alt="Custom UPI QR"
                  className="w-24 h-24 object-contain bg-white p-1.5 rounded-xl border border-slate-500"
                />
                <span className="text-xs text-emerald-300 font-semibold">
                  ✓ संस्था का बारकोड (QR कोड) सक्रिय है।
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdminPaymentConfig(false)}
              className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
            >
              बंद करें
            </button>
            <button
              type="submit"
              disabled={savingPaymentConfig}
              className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black shadow-sm cursor-pointer"
            >
              {savingPaymentConfig ? 'सेव हो रहा है...' : 'UPI व बारकोड सेटिंग सहेजें'}
            </button>
          </div>
        </form>
      )}

      {/* Step 2 / 2 Banner when arriving from Self-Listing Step 1 (Directory, Hospitals, Rentals, Avashyakta) */}
      {effectivePendingListing && (
        <div
          className={`rounded-2xl border-2 p-4 sm:p-5 shadow-sm space-y-2.5 ${
            effectivePendingListing.requiredMembershipType === 'INDIVIDUAL'
              ? 'bg-gradient-to-r from-blue-50 via-indigo-50 to-amber-50 border-blue-500'
              : 'bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50 border-emerald-500'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-white text-[10px] font-black ${
                  effectivePendingListing.requiredMembershipType === 'INDIVIDUAL'
                    ? 'bg-[#1e3a8a]'
                    : 'bg-emerald-600'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  चरण 2 / 2 •{' '}
                  {effectivePendingListing.requiredMembershipType === 'INDIVIDUAL'
                    ? 'व्यक्तिगत सहयोग (अंतिम चरण)'
                    : 'व्यावसायिक सहयोग (अंतिम चरण)'}
                </span>
              </span>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                {effectivePendingListing.module === 'hospitals'
                  ? '🏥'
                  : effectivePendingListing.module === 'rentals'
                  ? '🏠'
                  : effectivePendingListing.module === 'avashyakta'
                  ? '🛠️'
                  : '🏪'}{' '}
                "{effectivePendingListing.title}" का विवरण सहेजा जा चुका है — अब{' '}
                {effectivePendingListing.requiredMembershipType === 'INDIVIDUAL'
                  ? 'व्यक्तिगत सहयोग'
                  : 'व्यावसायिक सहयोग'}{' '}
                फॉर्म पूरा करें
              </h2>
              <p className="text-xs text-slate-700 leading-relaxed">
                आपकी जानकारी नीचे अपने आप भर दी गई है। इस फॉर्म को सबमिट करते ही आपका अनुरोध{' '}
                <strong>एडमिन अप्रूवल</strong> के लिए पहुंच जाएगा और एडमिन की स्वीकृति के बाद{' '}
                <strong>
                  {effectivePendingListing.module === 'hospitals'
                    ? 'अस्पताल और क्लिनिक'
                    : effectivePendingListing.module === 'rentals'
                    ? 'किराए पर उपलब्ध'
                    : effectivePendingListing.module === 'avashyakta'
                    ? 'आवश्यकता'
                    : 'स्थानीय बाजार'}
                </strong>{' '}
                सेक्शन में लाइव दिखने लगेगा।
              </p>
            </div>
            {(onClearPendingListing || onClearPendingBusiness) && (
              <button
                type="button"
                onClick={() => {
                  persistAbandonedSahyogDraft(false);
                  if (onClearPendingListing) onClearPendingListing();
                  else if (onClearPendingBusiness) onClearPendingBusiness();
                }}
                className="text-[11px] font-bold text-slate-500 hover:text-red-600 px-2 py-1 rounded-lg border border-slate-200 bg-white cursor-pointer shrink-0"
              >
                ड्राफ्ट हटाएं
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            {effectivePendingListing.category && (
              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-900">
                श्रेणी: {effectivePendingListing.category}
              </span>
            )}
            {effectivePendingListing.ownerName && (
              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800">
                नाम: {effectivePendingListing.ownerName}
              </span>
            )}
            {effectivePendingListing.contactNumber && (
              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800">
                📞 {effectivePendingListing.contactNumber}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Category Switcher Tabs: 1. व्यावसायिक सहयोग (Business) | 2. व्यक्तिगत सहयोग (Individual) */}
      <div className="grid grid-cols-2 gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        <button
          type="button"
          onClick={() => {
            selectMembershipType('BUSINESS');
            setFormNotice(null);
            setMembershipReceipt(null);
          }}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
            activeType === 'BUSINESS'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
          }`}
        >
          <Store className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span>1. व्यावसायिक सहयोग (₹6,000)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            selectMembershipType('INDIVIDUAL');
            setFormNotice(null);
            setMembershipReceipt(null);
          }}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
            activeType === 'INDIVIDUAL'
              ? 'bg-[#1e3a8a] text-white shadow-sm'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
          }`}
        >
          <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span>2. व्यक्तिगत सहयोग (₹1,100)</span>
        </button>
      </div>

      {/* TOP RULES BOX (व्यक्तिगत सहयोग और व्यावसायिक सहयोग के नियम एडमिन अपने हिसाब से ऊपर-ऊपर लिख सके) */}
      <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-black text-amber-950">
                {activeType === 'INDIVIDUAL'
                  ? '📜 व्यक्तिगत सहयोग के नियम एवं दिशा-निर्देश'
                  : '📜 व्यावसायिक सहयोग के नियम एवं दिशा-निर्देश'}
              </h2>
              <p className="text-[11px] text-amber-800">
                व्यावसायिक एवं व्यक्तिगत सहयोग दर्ज करने से पूर्व कृपया नीचे दिए गए नियमों का अध्ययन करें
              </p>
            </div>
          </div>

          {(isAdmin || canEditRules) && (
            <button
              type="button"
              onClick={() => setIsEditingRules(!isEditingRules)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer self-start sm:self-auto"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingRules ? 'नियम एडिटर बंद करें' : '✏️ नियम लिखें / एडिट करें (Admin)'}</span>
            </button>
          )}
        </div>

        {rulesSavedMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{rulesSavedMsg}</span>
          </div>
        )}

        {/* Admin Rules Inline Editor at Top */}
        {(isAdmin || canEditRules) && isEditingRules ? (
          <form onSubmit={handleSaveRules} className="bg-white rounded-xl p-4 border border-amber-300 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>एडमिन नियम संपादन पैनल (व्यक्तिगत सहयोग एवं व्यावसायिक सहयोग नियम अपने हिसाब से ऊपर लिखें)</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-black text-blue-900">
                  1. व्यक्तिगत सहयोग के नियम (Individual Rules):
                </label>
                <textarea
                  rows={6}
                  value={indRulesDraft}
                  onChange={(e) => setIndRulesDraft(e.target.value)}
                  placeholder="व्यक्तिगत सहयोग के नियम यहाँ लिखें (प्रत्येक नियम नई लाइन में लिखें)..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-black text-emerald-900">
                  2. व्यावसायिक सहयोग के नियम (Business Rules):
                </label>
                <textarea
                  rows={6}
                  value={bizRulesDraft}
                  onChange={(e) => setBizRulesDraft(e.target.value)}
                  placeholder="व्यावसायिक सहयोग के नियम यहाँ लिखें (प्रत्येक नियम नई लाइन में लिखें)..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 leading-relaxed"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingRules(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                disabled={savingRules}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingRules ? 'सहेजा जा रहा है...' : 'नियम सुरक्षित करें'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            {ruleLines.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-amber-950 font-medium leading-relaxed">
                {ruleLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-200 text-amber-950 font-bold text-[10px] shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre-wrap">{line.replace(/^\d+[\.\)]\s*/, '')}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-amber-900">कोई नियम निर्धारित नहीं है।</p>
            )}
          </div>
        )}
      </div>

      {/* Form Feedback Banner */}
      {formNotice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
            formNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          <span>{formNotice.text}</span>
          <button
            type="button"
            onClick={() => setFormNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Digital Membership & Payment Receipt Card (Shown after Registration/Payment) */}
      {membershipReceipt && (
        <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-5 sm:p-6 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <div>
            <h3 className="text-base font-black text-emerald-950">
              आपकी संस्था सदस्यता एवं भुगतान दर्ज हो गया है! हार्दिक धन्यवाद 🙏
            </h3>
            <p className="text-xs text-emerald-800 mt-1">
              {payeeName} द्वारा आपकी डिजिटल सदस्यता एवं पावती रसीद जनरेट कर दी गई है:
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-emerald-300 max-w-md mx-auto space-y-2 text-left text-xs shadow-2xs">
            <div className="text-center pb-2 mb-1 border-b border-emerald-100">
              <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wider">
                डिजिटल संस्था सदस्यता एवं पावती रसीद
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">संस्था का खाता:</span>
              <span className="font-black text-slate-900">{payeeName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">सदस्यता क्रमांक:</span>
              <span className="font-mono font-black text-[#1e3a8a]">{membershipReceipt.membershipNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">पावती रसीद संख्या:</span>
              <span className="font-mono font-black text-slate-900">{membershipReceipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">सहयोग श्रेणी:</span>
              <span className="font-bold text-slate-900">
                {membershipReceipt.memberType === 'BUSINESS'
                  ? '🏪 व्यावसायिक सहयोग'
                  : '👤 व्यक्तिगत सहयोग'}
              </span>
            </div>
            {membershipReceipt.shopName && (
              <div className="flex justify-between">
                <span className="text-slate-500">दुकान / प्रतिष्ठान:</span>
                <span className="font-bold text-slate-900">{membershipReceipt.shopName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">सदस्य / मालिक का नाम:</span>
              <span className="font-bold text-slate-900">{membershipReceipt.memberName}</span>
            </div>
            {membershipReceipt.dob && (
              <div className="flex justify-between">
                <span className="text-slate-500">जन्मदिनांक (DOB):</span>
                <span className="font-bold text-slate-900">{formatDobDisplay(membershipReceipt.dob)}</span>
              </div>
            )}
            {membershipReceipt.work && (
              <div className="flex justify-between">
                <span className="text-slate-500">कार्य (Work):</span>
                <span className="font-bold text-slate-900">{membershipReceipt.work}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">जमा सदस्यता राशि:</span>
              <span className="font-black text-emerald-700 text-sm">
                ₹{membershipReceipt.amount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-100">
              <span className="text-slate-600 font-bold">UPI ट्रांजेक्शन नंबर (UTR):</span>
              <span className="font-mono font-black text-[#1e3a8a]">
                {membershipReceipt.utrNumber || 'दर्ज नहीं किया गया'}
              </span>
            </div>
            <div className="p-2 mt-2 rounded-lg bg-red-50 border border-red-300 text-red-800 text-[11px] font-black text-center">
              नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer"
            >
              रसीद प्रिंट / सेव करें
            </button>
            <button
              type="button"
              onClick={() => setMembershipReceipt(null)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
            >
              बंद करें
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: INDIVIDUAL MEMBERSHIP FORM (व्यक्तिगत पर क्लिक करे तो व्यक्ति की जानकारी ID से ही ले ली जाए जिसको एडिट का ऑप्शन रहे + संस्था खाते का बारकोड UPI सेटअप) */}
      {activeType === 'INDIVIDUAL' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#1e3a8a]" />
                  <span>व्यक्तिगत सहयोग फॉर्म (Individual Support)</span>
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                  ID: @{currentUser?.username || currentUser?.id || 'citizen'} से स्वतः प्राप्त
                </span>
              </div>
              <p className="text-xs text-slate-500">
                आपकी जानकारी आपकी यूज़र ID से स्वतः ले ली गई है। यदि आप इसमें कोई बदलाव करना चाहते हैं तो{' '}
                <strong>&quot;जानकारी एडिट करें&quot;</strong> बटन दबाएं।
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsIndividualEditable(!isIndividualEditable)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer self-start sm:self-auto ${
                isIndividualEditable
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                  : 'bg-blue-50 hover:bg-blue-100 text-[#1e3a8a] border-blue-200'
              }`}
            >
              {isIndividualEditable ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>एडिट मोड चालू है (लॉक करें)</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>✏️ जानकारी एडिट करें</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={handleIndividualSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* यूज़र आईडी (Account ID) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  नागरिक यूज़र ID (अकाउंट से)
                </label>
                <input
                  type="text"
                  disabled
                  value={`@${currentUser?.username || currentUser?.id || 'citizen'}`}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-100 text-blue-800 font-mono font-bold cursor-not-allowed"
                />
              </div>

              {/* व्यक्ति का नाम */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  सदस्य का पूरा नाम <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={!isIndividualEditable}
                  value={indFullName}
                  onChange={(e) => setIndFullName(e.target.value)}
                  placeholder="आपका पूरा नाम"
                  className={`w-full text-xs p-2.5 rounded-xl border transition ${
                    isIndividualEditable
                      ? 'border-blue-400 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                  }`}
                />
              </div>

              {/* जन्मदिनांक (Date of Birth) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  जन्मदिनांक (Date of Birth)
                </label>
                <input
                  type="date"
                  value={indDob}
                  onChange={(e) => setIndDob(e.target.value)}
                  placeholder="जन्मदिनांक चुनें"
                  className="w-full text-xs p-2.5 rounded-xl border border-blue-400 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* कार्य (Work / Occupation) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  कार्य (Work / व्यवसाय)
                </label>
                <input
                  type="text"
                  list="individual-work-suggestions"
                  value={indWork}
                  onChange={(e) => setIndWork(e.target.value)}
                  placeholder="जैसे: किसान, नौकरी, व्यापार, शिक्षक, समाजसेवा..."
                  className="w-full text-xs p-2.5 rounded-xl border border-blue-400 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
                <datalist id="individual-work-suggestions">
                  <option value="किसान / कृषि" />
                  <option value="शासकीय नौकरी" />
                  <option value="निजी नौकरी" />
                  <option value="व्यापार / व्यवसाय" />
                  <option value="स्वरोजगार / कारीगर" />
                  <option value="शिक्षक" />
                  <option value="डॉक्टर / स्वास्थ्य सेवा" />
                  <option value="अधिवक्ता / वकील" />
                  <option value="समाजसेवा" />
                  <option value="छात्र / विद्यार्थी" />
                  <option value="गृहिणी" />
                </datalist>
              </div>

              {/* मोबाइल नंबर */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मोबाइल नंबर <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  disabled={!isIndividualEditable}
                  value={indMobile}
                  onChange={(e) => setIndMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10 अंकों का मोबाइल नंबर"
                  className={`w-full text-xs p-2.5 rounded-xl border transition font-mono ${
                    isIndividualEditable
                      ? 'border-blue-400 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                  }`}
                />
              </div>

              {/* पता / वार्ड / मोहल्ला */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पता / वार्ड / मोहल्ला <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={!isIndividualEditable}
                  value={indWardLocality}
                  onChange={(e) => setIndWardLocality(e.target.value)}
                  placeholder="आपका पता या वार्ड"
                  className={`w-full text-xs p-2.5 rounded-xl border transition ${
                    isIndividualEditable
                      ? 'border-blue-400 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                  }`}
                />
              </div>

              {/* रक्त समूह (Blood Group) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  रक्त समूह (Blood Group)
                </label>
                <select
                  disabled={!isIndividualEditable}
                  value={indBloodGroup}
                  onChange={(e) => setIndBloodGroup(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-xl border transition ${
                    isIndividualEditable
                      ? 'border-blue-400 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                  }`}
                >
                  <option value="">चुनें (वैकल्पिक)</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              {/* ईमेल (Email) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ईमेल आईडी (वैकल्पिक)
                </label>
                <input
                  type="email"
                  disabled={!isIndividualEditable}
                  value={indEmail}
                  onChange={(e) => setIndEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className={`w-full text-xs p-2.5 rounded-xl border transition ${
                    isIndividualEditable
                      ? 'border-blue-400 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                  }`}
                />
              </div>
            </div>

            {/* DONATION BARCODE & UPI PAYMENT SETUP FOR INDIVIDUAL MEMBERSHIP */}
            {renderUpiBarcodePaymentSection('व्यक्तिगत सहयोग')}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                {isIndividualEditable ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-amber-800 font-semibold">
                      अब आप किसी भी कॉलम में जानकारी बदलकर सेव कर सकते हैं।
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      जानकारी आपकी ID से भरी गई है। बदलाव हेतु ऊपर &quot;जानकारी एडिट करें&quot; पर क्लिक करें।
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {editingMemberId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMemberId(undefined);
                      setIsIndividualEditable(false);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    रद्द करें
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'दर्ज हो रहा है...'
                      : editingMemberId || myExistingIndividualMember
                      ? `व्यक्तिगत सहयोग व भुगतान (₹${activeAmount}) अपडेट करें`
                      : `मैंने ₹${activeAmount} का भुगतान कर दिया है — व्यक्तिगत सहयोग दर्ज करें`}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: BUSINESS MEMBERSHIP FORM (व्यावसायिक सहयोग में दुकान का नाम, दुकान मालिक का नाम, दुकान का पता और मोबाइल नंबर के कॉलम + संस्था खाते का बारकोड UPI सेटअप) */}
      {activeType === 'BUSINESS' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-700" />
                <span>व्यावसायिक सहयोग फॉर्म (Business / Shop Support)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                कृपया नीचे दिए गए कॉलम में दुकान का नाम, दुकान मालिक का नाम, दुकान का पता और मोबाइल नंबर भरें तथा संस्था के बारकोड/UPI पर सहयोग राशि जमा करें।
              </p>
            </div>
            {editingBizMemberId && (
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
                ✏️ व्यावसायिक सहयोग संपादन मोड
              </span>
            )}
          </div>

          <form onSubmit={handleBusinessSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. दुकान का नाम */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  1. दुकान का नाम (Shop Name) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="उदा. श्री महाकाल किराना एवं जनरल स्टोर"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              {/* 2. दुकान मालिक का नाम */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  2. दुकान मालिक का नाम (Shop Owner Name) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="दुकान संचालक / मालिक का पूरा नाम"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              {/* 3. जन्मदिनांक (Date of Birth) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  3. जन्मदिनांक (Date of Birth)
                </label>
                <input
                  type="date"
                  value={bizDob}
                  onChange={(e) => setBizDob(e.target.value)}
                  placeholder="जन्मदिनांक चुनें"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-medium"
                />
              </div>

              {/* 4. दुकान का पता */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  4. दुकान का पता (Shop Address) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={shopAddress}
                  onChange={(e) => setShopAddress(e.target.value)}
                  placeholder="उदा. गांधी चौक, मुख्य बाजार, बड़नगर"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
                />
              </div>

              {/* 5. मोबाइल नंबर */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  5. मोबाइल नंबर (Mobile Number) <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={bizMobile}
                  onChange={(e) => setBizMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10 अंकों का मोबाइल नंबर"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono"
                />
              </div>
            </div>

            {/* DONATION BARCODE & UPI PAYMENT SETUP FOR BUSINESS MEMBERSHIP */}
            {renderUpiBarcodePaymentSection('व्यावसायिक सहयोग')}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {editingBizMemberId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBizMemberId(undefined);
                    setShopName('');
                    setShopAddress('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  रद्द करें
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <BadgeCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'दर्ज हो रहा है...'
                    : editingBizMemberId
                    ? `व्यावसायिक सहयोग व भुगतान (₹${activeAmount}) अपडेट करें`
                    : `मैंने ₹${activeAmount} का भुगतान कर दिया है — व्यावसायिक सहयोग दर्ज करें`}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REGISTERED MEMBERS EXCEL SHEET & DIRECTORY LIST (VISIBLE ONLY TO ADMIN) */}
      {isAdmin && (
        <div
          id="admin-membership-excel-section"
          className="bg-white rounded-2xl border-2 border-emerald-500 p-4 sm:p-5 space-y-5 shadow-sm"
        >
          {/* Top Excel Header & Download Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-emerald-100">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-emerald-600 text-white shrink-0 shadow-xs">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    📊 संस्था सदस्य और व्यवसायिक सदस्य — एडमिन एक्सेल रजिस्टर ({filteredMembers.length})
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>केवल एडमिन को दृश्यमान (Admin Excel View)</span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  संस्था सदस्य (व्यक्तिगत: <strong>{individualCount}</strong>) एवं व्यवसायिक सदस्य (दुकान/प्रतिष्ठान:{' '}
                  <strong>{businessCount}</strong>) की संपूर्ण जानकारी नीचे एक्सेल शीट तालिका में देखें अथवा 1-क्लिक में Microsoft Excel (.CSV) फाइल डाउनलोड करें।
                </p>
              </div>
            </div>

            {/* 1-Click Separate & Combined Excel Download Buttons */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadMembersExcelCsv(members, 'INDIVIDUAL')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>संस्था सदस्य Excel डाउनलोड ({individualCount})</span>
              </button>
              <button
                type="button"
                onClick={() => downloadMembersExcelCsv(members, 'BUSINESS')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>व्यवसायिक सदस्य Excel डाउनलोड ({businessCount})</span>
              </button>
              <button
                type="button"
                onClick={() => downloadMembersExcelCsv(members, 'ALL')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>संपूर्ण सदस्य Excel ({members.length})</span>
              </button>
            </div>
          </div>

          {/* Sheet Tabs, Search & View Mode Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            {/* Excel Sheet Selector Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setListFilter('ALL')}
                className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                  listFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                <span>दोनों एक्सेल शीट एक साथ ({members.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setListFilter('INDIVIDUAL')}
                className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                  listFilter === 'INDIVIDUAL'
                    ? 'bg-[#1e3a8a] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>शीट 1: संस्था सदस्य (व्यक्तिगत) ({individualCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setListFilter('BUSINESS')}
                className={`px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                  listFilter === 'BUSINESS'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>शीट 2: व्यवसायिक सदस्य ({businessCount})</span>
              </button>
            </div>

            {/* Search & Display Mode Toggle (Excel Table vs Cards) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="नाम, दुकान, मोबाइल या सदस्यता क्र. खोजें..."
                  className="w-full sm:w-60 pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAdminViewMode('EXCEL')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    adminViewMode === 'EXCEL'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>एक्सेल शीट</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminViewMode('CARDS')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    adminViewMode === 'CARDS'
                      ? 'bg-[#1e3a8a] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>कार्ड व्यू</span>
                </button>
              </div>
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">अभी कोई सदस्य सूचीबद्ध नहीं है</p>
              <p className="text-[11px] text-slate-400">
                ऊपर दिए गए फॉर्म से व्यक्तिगत सहयोग या व्यावसायिक सहयोग दर्ज करें।
              </p>
            </div>
          ) : adminViewMode === 'EXCEL' ? (
            <div className="space-y-6">
              {/* EXCEL SHEET 1: SANSTHA SADASYA (INDIVIDUAL MEMBERS) */}
              {(listFilter === 'ALL' || listFilter === 'INDIVIDUAL') && (
                <div className="rounded-2xl border-2 border-blue-200 overflow-hidden bg-white shadow-2xs">
                  <div className="bg-gradient-to-r from-[#1e3a8a] to-blue-800 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-amber-300 shrink-0" />
                      <h4 className="text-xs sm:text-sm font-black">
                        शीट 1: संस्था सदस्य (व्यक्तिगत सदस्य) एक्सेल लिस्ट — कुल{' '}
                        {filteredMembers.filter((m) => m.type === 'INDIVIDUAL').length} सदस्य
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[11px] font-bold">
                        कुल शुल्क: ₹
                        {filteredMembers
                          .filter((m) => m.type === 'INDIVIDUAL')
                          .reduce((sum, m) => sum + (m.amountPaid || 1100), 0)
                          .toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadMembersExcelCsv(members, 'INDIVIDUAL')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Excel डाउनलोड (.CSV)</span>
                      </button>
                    </div>
                  </div>

                  {filteredMembers.filter((m) => m.type === 'INDIVIDUAL').length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      कोई संस्था सदस्य (व्यक्तिगत सदस्य) दर्ज नहीं है।
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-blue-50 text-blue-950 font-black border-b-2 border-blue-200 whitespace-nowrap">
                            <th className="py-2.5 px-3 border-r border-blue-200 text-center">क्र.</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">सदस्यता क्र.</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">संस्था सदस्य का नाम</th>
                            <th className="py-2.5 px-3 border-r border-blue-200 bg-amber-50/70">जन्मदिनांक (DOB)</th>
                            <th className="py-2.5 px-3 border-r border-blue-200 bg-blue-100/60">कार्य (Work)</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">मोबाइल नंबर</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">पता / वार्ड / मोहल्ला</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">यूज़र ID</th>
                            <th className="py-2.5 px-3 border-r border-blue-200 text-center">रक्त समूह</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">ईमेल आईडी</th>
                            <th className="py-2.5 px-3 border-r border-blue-200 text-right">शुल्क (₹)</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">UPI / UTR नं.</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">पावती रसीद क्र.</th>
                            <th className="py-2.5 px-3 border-r border-blue-200">पंजीकरण दिनांक</th>
                            <th className="py-2.5 px-3 text-center">एडमिन एक्शन</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredMembers
                            .filter((m) => m.type === 'INDIVIDUAL')
                            .map((member, idx) => {
                              const canDeleteThis = Boolean(
                                (isAdmin || canDeleteMember) && onDeleteMember
                              );
                              return (
                                <tr
                                  key={member.id}
                                  className="hover:bg-blue-50/40 transition odd:bg-white even:bg-slate-50/60"
                                >
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-500 text-center">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-black text-[#1e3a8a] whitespace-nowrap">
                                    {member.membershipNumber}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap">
                                    {member.fullName}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-amber-900 bg-amber-50/40 whitespace-nowrap">
                                    {member.dob ? formatDobDisplay(member.dob) : '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-semibold text-blue-950 whitespace-nowrap">
                                    {member.work || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-900 whitespace-nowrap">
                                    {member.mobile}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 text-slate-700 min-w-[150px]">
                                    {member.wardLocality || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-blue-700 font-bold whitespace-nowrap">
                                    {member.username ? `@${member.username}` : '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 text-center whitespace-nowrap">
                                    {member.bloodGroup ? (
                                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-black border border-red-200">
                                        {member.bloodGroup}
                                      </span>
                                    ) : (
                                      '-'
                                    )}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                                    {member.email || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-black text-emerald-700 text-right whitespace-nowrap tabular-nums">
                                    ₹{(member.amountPaid || 1100).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-indigo-900 font-bold whitespace-nowrap">
                                    {member.utrNumber || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                                    {member.receiptNumber || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 text-slate-500 whitespace-nowrap">
                                    {member.createdAt
                                      ? new Date(member.createdAt).toLocaleDateString('hi-IN')
                                      : '-'}
                                  </td>
                                  <td className="py-2 px-3 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditMember(member)}
                                        className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition cursor-pointer"
                                      >
                                        ✏️ एडिट
                                      </button>
                                      {canDeleteThis && onDeleteMember && (
                                        <button
                                          type="button"
                                          onClick={() => onDeleteMember(member.id)}
                                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                                        >
                                          🗑️ हटाएं
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* EXCEL SHEET 2: VYAVSAYIK SADASYA (BUSINESS MEMBERS) */}
              {(listFilter === 'ALL' || listFilter === 'BUSINESS') && (
                <div className="rounded-2xl border-2 border-emerald-300 overflow-hidden bg-white shadow-2xs">
                  <div className="bg-gradient-to-r from-emerald-800 to-emerald-700 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-amber-300 shrink-0" />
                      <h4 className="text-xs sm:text-sm font-black">
                        शीट 2: व्यवसायिक सदस्य (दुकान / प्रतिष्ठान) एक्सेल लिस्ट — कुल{' '}
                        {filteredMembers.filter((m) => m.type === 'BUSINESS').length} व्यवसायिक सदस्य
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[11px] font-bold">
                        कुल शुल्क: ₹
                        {filteredMembers
                          .filter((m) => m.type === 'BUSINESS')
                          .reduce((sum, m) => sum + (m.amountPaid || 6000), 0)
                          .toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadMembersExcelCsv(members, 'BUSINESS')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Excel डाउनलोड (.CSV)</span>
                      </button>
                    </div>
                  </div>

                  {filteredMembers.filter((m) => m.type === 'BUSINESS').length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      कोई व्यवसायिक सदस्य (दुकान/प्रतिष्ठान) दर्ज नहीं है।
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-emerald-50 text-emerald-950 font-black border-b-2 border-emerald-200 whitespace-nowrap">
                            <th className="py-2.5 px-3 border-r border-emerald-200 text-center">क्र.</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">सदस्यता क्र.</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">दुकान / प्रतिष्ठान का नाम</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">दुकान मालिक का नाम</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200 bg-amber-50/70">जन्मदिनांक (DOB)</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">दुकान का पता</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">मोबाइल नंबर</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">यूज़र ID</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200 text-right">शुल्क (₹)</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">UPI / UTR नं.</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">पावती रसीद क्र.</th>
                            <th className="py-2.5 px-3 border-r border-emerald-200">पंजीकरण दिनांक</th>
                            <th className="py-2.5 px-3 text-center">एडमिन एक्शन</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredMembers
                            .filter((m) => m.type === 'BUSINESS')
                            .map((member, idx) => {
                              const canDeleteThis = Boolean(
                                (isAdmin || canDeleteMember) && onDeleteMember
                              );
                              return (
                                <tr
                                  key={member.id}
                                  className="hover:bg-emerald-50/40 transition odd:bg-white even:bg-slate-50/60"
                                >
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-500 text-center">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-black text-emerald-800 whitespace-nowrap">
                                    {member.membershipNumber}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-black text-slate-900 whitespace-nowrap">
                                    {member.shopName || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-bold text-emerald-950 whitespace-nowrap">
                                    {member.ownerName || member.fullName || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-amber-900 bg-amber-50/40 whitespace-nowrap">
                                    {member.dob ? formatDobDisplay(member.dob) : '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 text-slate-700 min-w-[160px]">
                                    {member.shopAddress || member.wardLocality || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-900 whitespace-nowrap">
                                    {member.mobile}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-blue-700 font-bold whitespace-nowrap">
                                    {member.username ? `@${member.username}` : '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-black text-emerald-700 text-right whitespace-nowrap tabular-nums">
                                    ₹{(member.amountPaid || 6000).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-indigo-900 font-bold whitespace-nowrap">
                                    {member.utrNumber || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                                    {member.receiptNumber || '-'}
                                  </td>
                                  <td className="py-2 px-3 border-r border-slate-200 text-slate-500 whitespace-nowrap">
                                    {member.createdAt
                                      ? new Date(member.createdAt).toLocaleDateString('hi-IN')
                                      : '-'}
                                  </td>
                                  <td className="py-2 px-3 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditMember(member)}
                                        className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition cursor-pointer"
                                      >
                                        ✏️ एडिट
                                      </button>
                                      {canDeleteThis && onDeleteMember && (
                                        <button
                                          type="button"
                                          onClick={() => onDeleteMember(member.id)}
                                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                                        >
                                          🗑️ हटाएं
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {membersPagination.visibleItems.map((member) => {
                const isMyMembership = Boolean(
                  currentUser &&
                    ((member.userId && member.userId === currentUser.id) ||
                      (member.username &&
                        currentUser.username &&
                        member.username.toLowerCase() === currentUser.username.toLowerCase()) ||
                      (member.mobile && member.mobile === currentUser.mobile))
                );
                const canEditThis = Boolean(isAdmin || isMyMembership);
                const canDeleteThis = Boolean((isAdmin || canDeleteMember) && onDeleteMember);

                return (
                  <div
                    key={member.id}
                    className={`rounded-2xl border p-4 space-y-2.5 transition ${
                      member.type === 'BUSINESS'
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-blue-50/30 border-blue-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              member.type === 'BUSINESS'
                                ? 'bg-emerald-700 text-white'
                                : 'bg-[#1e3a8a] text-white'
                            }`}
                          >
                            {member.type === 'BUSINESS' ? '🏪 व्यवसायिक सदस्य' : '👤 व्यक्तिगत सदस्य'}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {member.membershipNumber}
                          </span>
                          {member.amountPaid && member.amountPaid > 0 && (
                            <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                              शुल्क: ₹{member.amountPaid}
                            </span>
                          )}
                          {member.username && (
                            <span className="text-[10px] font-mono font-bold text-blue-700">
                              @{member.username}
                            </span>
                          )}
                        </div>

                        {member.type === 'BUSINESS' ? (
                          <div className="pt-1">
                            <h4 className="text-sm font-black text-slate-900">{member.shopName}</h4>
                            <p className="text-xs font-bold text-emerald-900">
                              दुकान मालिक: {member.ownerName || member.fullName}
                            </p>
                          </div>
                        ) : (
                          <div className="pt-1">
                            <h4 className="text-sm font-black text-slate-900">{member.fullName}</h4>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canEditThis && (
                          <button
                            type="button"
                            onClick={() => handleStartEditMember(member)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold transition cursor-pointer"
                            title="जानकारी एडिट करें"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>एडिट</span>
                          </button>
                        )}
                        {canDeleteThis && onDeleteMember && (
                          <button
                            type="button"
                            onClick={() => onDeleteMember(member.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                            title="सदस्यता हटाएं (केवल एडमिन)"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>हटाएं</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 pt-1 border-t border-slate-200/70">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">
                          {member.type === 'BUSINESS'
                            ? `दुकान का पता: ${member.shopAddress || member.wardLocality}`
                            : `पता/वार्ड: ${member.wardLocality}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>+91 {member.mobile}</span>
                      </div>
                      {member.dob && (
                        <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>जन्मदिनांक: {formatDobDisplay(member.dob)}</span>
                        </div>
                      )}
                      {member.type === 'INDIVIDUAL' && member.work && (
                        <div className="flex items-center gap-1.5 text-blue-900 font-semibold">
                          <Briefcase className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>कार्य: {member.work}</span>
                        </div>
                      )}
                      {member.type === 'INDIVIDUAL' && member.bloodGroup && (
                        <div className="flex items-center gap-1.5 text-red-700 font-bold">
                          <Droplet className="w-3.5 h-3.5 shrink-0" />
                          <span>रक्त समूह: {member.bloodGroup}</span>
                        </div>
                      )}
                      {member.type === 'INDIVIDUAL' && member.email && (
                        <div className="flex items-center gap-1.5 text-slate-600 truncate">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{member.email}</span>
                        </div>
                      )}
                      {(isAdmin || isMyMembership) && member.utrNumber && (
                        <div className="flex items-center gap-1.5 text-indigo-800 font-mono text-[11px] sm:col-span-2">
                          <Receipt className="w-3.5 h-3.5 shrink-0" />
                          <span>UTR / Txn: {member.utrNumber}</span>
                          {member.receiptNumber && <span>• रसीद: {member.receiptNumber}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
              <ListSeeMoreBar
                visibleCount={membersPagination.visibleCount}
                totalCount={membersPagination.totalCount}
                hasMore={membersPagination.hasMore}
                canCollapse={membersPagination.canCollapse}
                remainingCount={membersPagination.remainingCount}
                step={12}
                itemLabel="सदस्य"
                onShowMore={membersPagination.showMore}
                onShowAll={membersPagination.showAll}
                onShowLess={membersPagination.showLess}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};
