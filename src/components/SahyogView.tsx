import React, { useState, useEffect } from 'react';
import {
  HeartHandshake,
  ShieldCheck,
  CreditCard,
  Lock,
  Receipt,
  FileCheck2,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  QrCode,
  Smartphone,
  Copy,
  Check,
  Settings,
  Upload,
  Trash2,
  PlusCircle,
  ExternalLink,
  Share2,
  LogIn,
  Download,
  Award,
  FileText,
  FileImage,
} from 'lucide-react';
import { DonationCampaign, DonationTransaction, User as UserType } from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import { saveAdminSettingToFirestore } from '../firebase';
import { DonationCertificateModal } from './DonationCertificateModal';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import { downloadAdminCsv } from '../utils/adminExport';
import {
  DonationCertificateInput,
  transactionToCertificateInput,
  downloadDonationCertificatePdf,
  downloadDonationCertificateImage,
} from '../utils/donationCertificate';

interface SahyogViewProps {
  campaigns: DonationCampaign[];
  transactions: DonationTransaction[];
  onContribute: (params: {
    campaignId: string;
    campaignTitle?: string;
    amount: number;
    donorName: string;
    donorMobile: string;
    isAnonymous: boolean;
    utrNumber?: string;
    paymentMethod?: 'UPI_APP' | 'QR_CODE';
  }) => Promise<{ receiptNumber: string }>;
  currentUser?: UserType | null;
  isAdmin?: boolean;
  onUpdateTransactionUtr?: (receiptNumber: string, utrNumber: string) => void;
  onOpenAuthModal?: () => void;
}

export const SahyogView: React.FC<SahyogViewProps> = ({
  campaigns,
  transactions,
  onContribute,
  currentUser,
  isAdmin = false,
  onUpdateTransactionUtr,
  onOpenAuthModal,
}) => {
  const canViewDonorList = Boolean(
    isAdmin ||
      (currentUser &&
        ['SUPER_ADMIN', 'MAIN_ADMIN', 'PUBLIC_GRIEVANCE_ADMIN', 'DONATION_CAMPAIGN_ADMIN'].includes(
          currentUser.role || ''
        ))
  );
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    campaigns[0]?.id || 'direct-upi-donation'
  );
  const [selectedCertificate, setSelectedCertificate] = useState<DonationCertificateInput | null>(null);
  const [downloadingCertKey, setDownloadingCertKey] = useState<string | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number>(11000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [donorName, setDonorName] = useState<string>(currentUser ? currentUser.fullName : '');
  const [donorMobile, setDonorMobile] = useState<string>(currentUser ? currentUser.mobile : '');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'UPI_APP' | 'QR_CODE'>('UPI_APP');
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);
  const [copiedSectionLink, setCopiedSectionLink] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const transactionsPagination = useListPagination(transactions, {
    initialCount: 12,
    step: 12,
  });

  // UPI & QR Code Config (Synced with Backend + LocalStorage v2 fallback)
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
  const [paymentNote, setPaymentNote] = useState<string>('बड़नगर वाले सामाजिक संस्था जनसहयोग');

  // Super Admin UPI Settings Modal/Drawer State
  const [showAdminConfig, setShowAdminConfig] = useState<boolean>(false);
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [configSavedMsg, setConfigSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      if (!donorName) setDonorName(currentUser.fullName);
      if (!donorMobile) setDonorMobile(currentUser.mobile);
    }
  }, [currentUser]);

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
                note: paymentNote,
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
            if (pc.note) {
              setPaymentNote(pc.note);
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

  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [successReceipt, setSuccessReceipt] = useState<{
    receiptNumber: string;
    amount: number;
    campaignTitle: string;
    utrNumber?: string;
    donorName?: string;
    donorMobile?: string;
    createdAt?: string;
  } | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<'CONTRIBUTE' | 'EXPENSES' | 'DONORS'>('CONTRIBUTE');

  const presetAmounts = [11000, 5100, 2100, 1100, 501, 251];

  const currentCampaign = campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || null;
  const activeAmount = customAmount ? Math.max(1, parseFloat(customAmount) || 0) : selectedAmount;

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

  const handleCopySectionLink = () => {
    const shareUrl = `${window.location.origin}/sahyog`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedSectionLink(true);
    setTimeout(() => setCopiedSectionLink(false), 2500);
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
    setSavingConfig(true);
    setConfigSavedMsg(null);
    const nowTs = Date.now();
    try {
      localStorage.setItem('bn_upi_id_v2', upiId.trim());
      localStorage.setItem('bn_payee_name_v2', payeeName.trim());
      localStorage.setItem('bn_custom_qr_url_v2', customQrImageUrl);
      localStorage.setItem('bn_upi_config_customized', 'true');
      localStorage.setItem('bn_upi_config_updated_at', String(nowTs));
      try {
        const rawLocks = JSON.parse(localStorage.getItem('bn_admin_lock_timestamps') || '{}');
        const nextLocks = rawLocks && typeof rawLocks === 'object' ? rawLocks : {};
        nextLocks.upiPaymentConfig = nowTs;
        localStorage.setItem('bn_admin_lock_timestamps', JSON.stringify(nextLocks));
      } catch {}

      const upiPayload = {
        upiId: upiId.trim(),
        payeeName: payeeName.trim(),
        customQrImageUrl,
        note: paymentNote,
        isCustomized: true,
        updatedAt: new Date(nowTs).toISOString(),
      };
      saveAdminSettingToFirestore(
        'upiPaymentConfig',
        upiPayload,
        currentUser?.fullName || 'सुपर एडमिन',
        nowTs,
        true
      );

      await fetch('/api/sahyog/payment-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(upiPayload),
      });
      setConfigSavedMsg('UPI ID एवं QR कोड सेटिंग स्थायी रूप से सेव हो गई है!');
      setTimeout(() => setConfigSavedMsg(null), 3500);
    } catch {
      setConfigSavedMsg('सेटिंग लोकल में सेव कर दी गई है।');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleContributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const finalAmount = customAmount ? parseFloat(customAmount) : selectedAmount;
    if (!finalAmount || finalAmount < 1) {
      setFormError('कृपया न्यूनतम ₹1 की मान्य सहयोग राशि चुनें या दर्ज करें।');
      return;
    }

    setProcessing(true);
    try {
      const targetTitle = currentCampaign
        ? currentCampaign.title
        : 'हम बड़नगर वाले - प्रत्यक्ष जनसहयोग एवं सेवा कोष';

      const resolvedDonorName = isAnonymous
        ? 'गुमनाम दानदाता'
        : donorName.trim() || (currentUser ? currentUser.fullName : 'सहयोगी नागरिक');
      const resolvedDonorMobile =
        donorMobile.trim() || (currentUser ? currentUser.mobile : '98260XXXXX');

      const res = await onContribute({
        campaignId: currentCampaign?.id || 'direct-upi-donation',
        campaignTitle: targetTitle,
        amount: finalAmount,
        donorName: resolvedDonorName,
        donorMobile: resolvedDonorMobile,
        isAnonymous,
        utrNumber: utrNumber.trim() || undefined,
        paymentMethod: paymentMode,
      });

      setSuccessReceipt({
        receiptNumber: res.receiptNumber,
        amount: finalAmount,
        campaignTitle: targetTitle,
        utrNumber: utrNumber.trim() || undefined,
        donorName: resolvedDonorName,
        donorMobile: resolvedDonorMobile,
        createdAt: new Date().toISOString(),
      });
      setCustomAmount('');
      setUtrNumber('');
    } catch {
      setFormError('रसीद जनरेट करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setProcessing(false);
    }
  };

  // Generate and download a high-resolution official Digital Paavti Receipt PDF (with full Hindi/Devanagari support)
  const handleDownloadReceiptPdf = (receiptData?: {
    receiptNumber: string;
    amount: number;
    campaignTitle: string;
    utrNumber?: string;
    donorName?: string;
    donorMobile?: string;
    createdAt?: string;
  }) => {
    const target = receiptData || successReceipt;
    if (!target) return;

    setDownloadingPdf(true);
    try {
      const canvas = document.createElement('canvas');
      const W = 1200;
      const H = 1520;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White page background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // Outer decorative border
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 8;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(48, 48, W - 96, H - 96);

      // Top Header Banner
      const headerGrad = ctx.createLinearGradient(56, 56, W - 56, 260);
      headerGrad.addColorStop(0, '#1e3a8a');
      headerGrad.addColorStop(0.55, '#1d4ed8');
      headerGrad.addColorStop(1, '#065f46');
      ctx.fillStyle = headerGrad;
      ctx.fillRect(56, 56, W - 112, 210);

      // Header Text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('बड़नगर वाले सामाजिक संस्था द्वारा संचालित', W / 2, 108);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(payeeName || 'हम बड़नगर वाले — जनसहयोग कोष', W / 2, 165);

      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(
        'डिजिटल पावती रसीद (OFFICIAL DIGITAL DONATION RECEIPT)',
        W / 2,
        212
      );

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 18px monospace';
      ctx.fillText(`Official UPI ID: ${upiId}`, W / 2, 246);

      // Receipt Number & Date Bar
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(76, 290, W - 152, 74);
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 2;
      ctx.strokeRect(76, 290, W - 152, 74);

      const formattedDate = new Date(target.createdAt || Date.now()).toLocaleDateString('hi-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#065f46';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(`पावती रसीद क्र.: ${target.receiptNumber}`, 100, 336);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(`दिनांक: ${formattedDate}`, W - 100, 336);

      // Amount Highlight Card
      ctx.fillStyle = '#f0fdf4';
      ctx.fillRect(76, 390, W - 152, 145);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.strokeRect(76, 390, W - 152, 145);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('प्राप्त जनसहयोग राशि (DONATION AMOUNT)', W / 2, 435);

      ctx.fillStyle = '#064e3b';
      ctx.font = '900 58px sans-serif';
      ctx.fillText(`₹ ${target.amount.toLocaleString('en-IN')}/-`, W / 2, 508);

      // Details Table Rows
      const finalDonor =
        target.donorName ||
        (isAnonymous ? 'गुमनाम दानदाता' : donorName.trim() || 'सहयोगी नागरिक');
      const finalMobile = target.donorMobile || donorMobile.trim() || '—';
      const finalUtr = target.utrNumber?.trim() || 'दर्ज नहीं किया गया';

      const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
        { label: 'संस्था का नाम (Organization)', value: payeeName },
        { label: 'सहयोगकर्ता / दानदाता का नाम (Donor Name)', value: finalDonor, highlight: true },
        { label: 'मोबाइल नंबर (Mobile Number)', value: finalMobile },
        {
          label: 'UPI ट्रांजेक्शन / UTR नंबर (Transaction Ref)',
          value: finalUtr,
          highlight: true,
        },
        {
          label: 'भुगतान माध्यम (Payment Mode)',
          value: paymentMode === 'QR_CODE' ? 'UPI QR Code Scan' : 'Direct UPI App Transfer',
        },
        { label: 'जनसहयोग अभियान / कोष (Campaign)', value: target.campaignTitle },
        { label: 'रसीद स्थिति (Status)', value: 'डिजिटल पावती जारी (Digital Receipt Issued)' },
      ];

      let startY = 570;
      const rowHeight = 84;

      rows.forEach((row, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
        ctx.fillRect(76, startY, W - 152, rowHeight);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(76, startY, W - 152, rowHeight);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(row.label, 102, startY + 50);

        ctx.textAlign = 'right';
        ctx.fillStyle = row.highlight ? '#1e3a8a' : '#0f172a';
        ctx.font = row.highlight ? '900 24px sans-serif' : 'bold 22px sans-serif';
        const displayVal =
          row.value.length > 42 ? `${row.value.slice(0, 42)}...` : row.value;
        ctx.fillText(displayVal, W - 102, startY + 50);

        startY += rowHeight;
      });

      // Important Verification Notice Box
      const noticeY = startY + 28;
      ctx.fillStyle = '#fef2f2';
      ctx.fillRect(76, noticeY, W - 152, 80);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.strokeRect(76, noticeY, W - 152, 80);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText(
        'नोट: बिना वैध UPI ट्रांजेक्शन नंबर (UTR) वाली रसीद मान्य नहीं होगी।',
        W / 2,
        noticeY + 50
      );

      // Thank You & Official Seal Footer
      const footerY = noticeY + 125;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#065f46';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(
        '🙏 आपके अमूल्य जनसहयोग हेतु हार्दिक धन्यवाद एवं साधुवाद! 🙏',
        W / 2,
        footerY
      );

      ctx.fillStyle = '#475569';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(
        '"अपना बड़नगर, अपना परिवार — सेवा, सहयोग और समाधान"',
        W / 2,
        footerY + 42
      );

      ctx.fillStyle = '#64748b';
      ctx.font = '500 17px sans-serif';
      ctx.fillText(
        'यह कंप्यूटर जनित डिजिटल पावती रसीद है। संस्था के बैंक/UPI खाते में राशि मिलान के अधीन मान्य।',
        W / 2,
        footerY + 85
      );

      // Convert Canvas to JPEG bytes and wrap inside a valid single-page PDF 1.4 binary document
      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const base64Data = jpegDataUrl.split(',')[1] || '';
      const binaryStr = atob(base64Data);
      const jpegBytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        jpegBytes[i] = binaryStr.charCodeAt(i);
      }

      const pageW = 595;
      const pageH = 754;
      const encoder = new TextEncoder();
      const chunks: Uint8Array[] = [];
      const offsets: number[] = [0];
      let bytePos = 0;

      const pushStr = (s: string) => {
        const arr = encoder.encode(s);
        chunks.push(arr);
        bytePos += arr.length;
      };
      const pushBytes = (arr: Uint8Array) => {
        chunks.push(arr);
        bytePos += arr.length;
      };

      pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

      // 1 0 obj: Catalog
      offsets[1] = bytePos;
      pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

      // 2 0 obj: Pages
      offsets[2] = bytePos;
      pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

      // 3 0 obj: Page
      offsets[3] = bytePos;
      pushStr(
        `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`
      );

      // 4 0 obj: Image XObject (DCTDecode JPEG)
      offsets[4] = bytePos;
      pushStr(
        `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      );
      pushBytes(jpegBytes);
      pushStr('\nendstream\nendobj\n');

      // 5 0 obj: Page Content Stream
      const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets[5] = bytePos;
      pushStr(
        `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
      );

      // Xref Table
      const xrefOffset = bytePos;
      pushStr('xref\n0 6\n0000000000 65535 f \n');
      for (let i = 1; i <= 5; i++) {
        const padded = String(offsets[i]).padStart(10, '0');
        pushStr(`${padded} 00000 n \n`);
      }

      pushStr(
        `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
      );

      const pdfBlob = new Blob(chunks as BlobPart[], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `JanSahyog-Receipt-${target.receiptNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const currentCampaignTransactions = currentCampaign
    ? transactions.filter((t) => t.campaignId === currentCampaign.id)
    : transactions;

  const percent = currentCampaign
    ? Math.min(100, Math.round((currentCampaign.collectedAmount / currentCampaign.targetAmount) * 100))
    : 0;

  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('sahyog', {
    title: 'जनसहयोग (Donation)',
    subtitle:
      'सीधे अपने मोबाइल के UPI ऐप (PhonePe, Google Pay, Paytm) या QR कोड (बारकोड) स्कैन करके सहयोग करें',
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-amber-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleCopySectionLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs shadow-2xs transition cursor-pointer"
            >
              {copiedSectionLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>जनसहयोग लिंक कॉपी हो गया!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>जनसहयोग लिंक शेयर करें</span>
                </>
              )}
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
                  onClick={() => setShowAdminConfig(!showAdminConfig)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-xs transition cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>
                    {showAdminConfig ? 'सेटिंग बंद करें' : 'UPI ID व QR कोड सेटिंग (Super Admin)'}
                  </span>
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

      {/* Public Guest Access Info Banner (When viewing & donating without Sign Up / Login) */}
      {!currentUser && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-950 text-[10px] font-black">
                <span>🔓 बिना साइन अप / बिना लॉगिन जनसहयोग (Donation) सेक्शन खुला है</span>
              </div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                आप बिना साइन अप के भी सेक्शन देख सकते हैं, डोनेशन कर सकते हैं और अपनी डिजिटल पावती रसीद तुरंत प्राप्त कर सकते हैं
              </h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                नीचे सहयोग राशि चुनें, UPI ऐप (PhonePe, GPay, Paytm) या बारकोड (QR Code) से भुगतान करें और अपना नाम व ट्रांजेक्शन नंबर भरकर पावती रसीद डाउनलोड करें।
              </p>
            </div>
          </div>
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 shadow-xs cursor-pointer transition"
            >
              <LogIn className="w-4 h-4" />
              <span>लॉगिन / साइन अप (वैकल्पिक)</span>
            </button>
          )}
        </div>
      )}

      {/* Super Admin UPI & QR Code Configuration Panel */}
      {isAdmin && showAdminConfig && (
        <form
          onSubmit={handleSaveAdminPaymentConfig}
          className="bg-slate-900 text-white rounded-2xl border-2 border-amber-400 p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="text-sm font-black text-amber-300">
                  सुपर एडमिन: डोनेशन UPI ID और बारकोड (QR Code) सेटिंग
                </h2>
                <p className="text-[11px] text-slate-300">
                  यहाँ अपनी संस्था/बैंक की UPI ID लिखें या अपना QR कोड फोटो अपलोड करें — नागरिक सीधे उसी पर पेमेंट करेंगे
                </p>
              </div>
            </div>
          </div>

          {configSavedMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{configSavedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">
                1. आपकी आधिकारिक UPI ID (उदा. 8770533925@ybl या name@sbi) *
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="उदा. 8770533925@ybl"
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
                placeholder="उदा. Hum Barnagar Wale"
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-600 text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-xl p-4 border border-slate-700 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-amber-300 block">
                  3. कस्टम QR कोड (बारकोड) फोटो अपलोड करें (वैकल्पिक)
                </span>
                <span className="text-[11px] text-slate-300">
                  यदि आप PhonePe / Google Pay / बैंक का अपना खुद का QR फोटो अपलोड करते हैं तो वही दिखेगा, अन्यथा आपकी UPI ID से ऑटोमैटिक QR कोड बन जाएगा।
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
                  ✓ आपका कस्टम QR कोड अपलोड है। सेव बटन दबाकर इसे लागू करें।
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdminConfig(false)}
              className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
            >
              बंद करें
            </button>
            <button
              type="submit"
              disabled={savingConfig}
              className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black shadow-sm cursor-pointer"
            >
              {savingConfig ? 'सेव हो रहा है...' : 'UPI व QR सेटिंग सहेजें'}
            </button>
          </div>
        </form>
      )}

      {/* DIRECT UPI APP & QR CODE DONATION HUB (Always visible) */}
      <div className="bg-white rounded-2xl border-2 border-emerald-600/30 overflow-hidden shadow-sm">
        <div className="bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-emerald-800 text-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 bg-amber-400 text-slate-950 text-[11px] font-black rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% सीधा एवं सुरक्षित भुगतान (Zero Commission)
            </span>
            <span className="text-xs text-blue-100 font-mono">
              UPI ID: <strong className="text-amber-300">{upiId}</strong>
            </span>
          </div>
          <h2 className="text-lg md:text-xl font-black mt-2.5">
            {payeeName} — प्रत्यक्ष जनसहयोग एवं सेवा कोष
          </h2>
          <p className="text-xs text-blue-100 mt-1 leading-relaxed">
            नीचे सहयोग राशि चुनकर सीधे अपने <strong>UPI ऐप (PhonePe / GPay / Paytm)</strong> से या <strong>QR कोड (बारकोड)</strong> स्कैन करके भुगतान करें और तुरंत अपनी डिजिटल रसीद प्राप्त करें।
          </p>
        </div>

        <div className="p-5 md:p-6 space-y-6">
          {successReceipt ? (
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <div>
                <h3 className="text-base font-black text-emerald-950">
                  आपका जनसहयोग दर्ज हो गया है! हार्दिक धन्यवाद एवं साधुवाद 🙏
                </h3>
                <p className="text-xs text-emerald-800 mt-1">
                  {payeeName} द्वारा आपकी डिजिटल पावती रसीद जनरेट कर दी गई है:
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-emerald-300 max-w-md mx-auto space-y-2 text-left text-xs shadow-2xs">
                <div className="text-center pb-2 mb-1 border-b border-emerald-100">
                  <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wider">
                    डिजिटल पावती रसीद (जनसहयोग / Donation Receipt)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">संस्था का नाम:</span>
                  <span className="font-black text-slate-900">{payeeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">पावती रसीद संख्या:</span>
                  <span className="font-mono font-black text-slate-900">{successReceipt.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">सहयोगकर्ता का नाम:</span>
                  <span className="font-bold text-slate-900">
                    {successReceipt.donorName ||
                      (isAnonymous ? 'गुमनाम दानदाता' : donorName || 'सहयोगी नागरिक')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">सहयोग राशि:</span>
                  <span className="font-black text-emerald-700 text-sm">₹{successReceipt.amount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                  <span className="text-slate-600 font-bold">ट्रांजेक्शन नंबर (UTR / Ref नं.):</span>
                  <span className="font-mono font-black text-[#1e3a8a]">
                    {successReceipt.utrNumber || 'दर्ज नहीं किया गया'}
                  </span>
                </div>

                {/* Option to enter or update Transaction Number directly inside the Paavti Receipt */}
                <div className="pt-2 mt-2 border-t border-slate-200 space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-700">
                    पावती रसीद में ट्रांजेक्शन नंबर (Transaction / UTR No.) जोड़ें या सुधारें:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="यहाँ 12 अंकों का UPI ट्रांजेक्शन नंबर लिखें"
                      value={successReceipt.utrNumber || ''}
                      onChange={(e) => {
                        const nextUtr = e.target.value;
                        setSuccessReceipt({
                          ...successReceipt,
                          utrNumber: nextUtr,
                        });
                        if (onUpdateTransactionUtr) {
                          onUpdateTransactionUtr(successReceipt.receiptNumber, nextUtr);
                        }
                        fetch(
                          `/api/sahyog/transactions/${encodeURIComponent(successReceipt.receiptNumber)}/utr`,
                          {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ utrNumber: nextUtr }),
                          }
                        ).catch(() => {});
                      }}
                      className="flex-1 text-xs p-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-1 border-t border-slate-100">
                  <span className="text-slate-500">कोष / अभियान:</span>
                  <span className="font-bold text-slate-800 text-right">{successReceipt.campaignTitle}</span>
                </div>

                <div className="p-2.5 mt-2 rounded-lg bg-red-50 border border-red-300 text-red-800 text-[11px] font-black text-center">
                  नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handleDownloadReceiptPdf()}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-2 shadow-md border border-emerald-400"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloadingPdf
                      ? 'PDF रसीद तैयार हो रही है...'
                      : 'डिजिटल रसीद (PDF) डाउनलोड करें'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCertificate({
                      receiptNumber: successReceipt.receiptNumber,
                      donorName:
                        successReceipt.donorName ||
                        (isAnonymous ? 'सम्माननीय सहयोगी नागरिक' : donorName || 'सहयोगी नागरिक'),
                      donorMobile: successReceipt.donorMobile || donorMobile || undefined,
                      amount: successReceipt.amount,
                      campaignTitle: successReceipt.campaignTitle,
                      transactionRef: successReceipt.utrNumber || undefined,
                      createdAt: successReceipt.createdAt,
                      organizationName: payeeName,
                      isAnonymous,
                    })
                  }
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <Award className="w-4 h-4" />
                  <span>सम्मान प्रमाण-पत्र (PDF / इमेज)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>पावती रसीद प्रिंट करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSuccessReceipt(null)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  अन्य सहयोग प्रदान करें
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Step 1: Select Amount */}
              <div className="space-y-3">
                <label className="block text-xs font-black text-slate-900 uppercase tracking-wider">
                  चरण 1: सहयोग राशि चुनें (₹)
                </label>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {presetAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        selectedAmount === amt && !customAmount
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs scale-[1.02]'
                          : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-500">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    placeholder="अथवा अपनी इच्छानुसार कोई भी राशि लिखें (उदा. 500, 1100, 5100)"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(0);
                    }}
                    className="w-full pl-8 pr-4 py-2.5 text-xs font-bold rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  />
                </div>
              </div>

              {/* Step 2: Direct UPI App AND QR Code / Barcode Section */}
              <div className="space-y-4">
                <label className="block text-xs font-black text-slate-900 uppercase tracking-wider">
                  चरण 2: सीधे UPI ऐप से या बारकोड (QR कोड) स्कैन करके भुगतान करें
                </label>

                <div className="grid grid-cols-2 gap-2.5 p-1 bg-slate-100 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('UPI_APP')}
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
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
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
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
                  <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 md:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <span className="text-xs font-black text-slate-900 block">
                          संस्था का नाम: <span className="text-[#1e3a8a] text-sm">{payeeName}</span>
                        </span>
                        <span className="text-[11px] text-slate-600">
                          आधिकारिक UPI ID: <strong className="font-mono text-slate-900">{upiId}</strong>
                        </span>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-black text-xs self-start sm:self-auto">
                        राशि: ₹{activeAmount}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                      {/* Left: Direct UPI App Deep-Link Buttons */}
                      <div className="lg:col-span-7 space-y-3">
                        <p className="text-xs font-bold text-slate-700">
                          1. मोबाइल के किसी भी UPI ऐप बटन पर टैप करके सीधे ₹{activeAmount} भेजें:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <a
                            href={upiDeepLink}
                            className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#5f259f] hover:bg-[#4b1c7d] text-white font-bold text-xs shadow-xs transition"
                          >
                            <div className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4 shrink-0" />
                              <span>PhonePe से ₹{activeAmount} भेजें</span>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          </a>

                          <a
                            href={upiDeepLink}
                            className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs shadow-xs transition"
                          >
                            <div className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4 shrink-0" />
                              <span>Google Pay से ₹{activeAmount} भेजें</span>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          </a>

                          <a
                            href={upiDeepLink}
                            className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#002970] hover:bg-[#001d52] text-white font-bold text-xs shadow-xs transition"
                          >
                            <div className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4 shrink-0" />
                              <span>Paytm से ₹{activeAmount} भेजें</span>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          </a>

                          <a
                            href={upiDeepLink}
                            className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition"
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
                            <span className="text-slate-500">UPI ID: </span>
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
                          2. बारकोड / QR कोड स्कैन करें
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
                        आधिकारिक UPI बारकोड / QR स्कैनर (₹{activeAmount})
                      </span>
                      <h3 className="text-base font-black text-[#1e3a8a]">
                        {payeeName}
                      </h3>
                      <p className="text-xs text-slate-600">
                        किसी भी UPI ऐप (PhonePe, GPay, Paytm, BHIM) से नीचे दिया गया बारकोड स्कैन करें
                      </p>
                      <p className="text-xs font-mono font-bold text-slate-900">
                        UPI ID: {upiId}
                      </p>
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

              {/* Step 3: Donor Details & Instant Digital Receipt */}
              <form onSubmit={handleContributeSubmit} className="space-y-3.5 pt-2 border-t border-slate-200">
                <div className="space-y-2">
                  <label className="block text-xs font-black text-slate-900 uppercase tracking-wider">
                    चरण 3: भुगतान के बाद अपनी डिजिटल पावती रसीद (Receipt) प्राप्त करें
                  </label>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-red-700 text-xs font-black flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-red-600 shrink-0" />
                    <span>नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।</span>
                  </div>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">आपका नाम</label>
                    <input
                      type="text"
                      placeholder="उदा. अमित पोरवाल"
                      disabled={isAnonymous}
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                    <input
                      type="tel"
                      placeholder="10 अंकों का मोबाइल नंबर"
                      value={donorMobile}
                      onChange={(e) => setDonorMobile(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ट्रांजेक्शन नंबर (Transaction / UTR नं.)
                    </label>
                    <input
                      type="text"
                      placeholder="12 अंकों का UPI ट्रांजेक्शन नं. लिखें"
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="anonDonor"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                  />
                  <label htmlFor="anonDonor" className="text-xs text-slate-700">
                    सार्वजनिक दानदाता सूची में मेरा नाम गोपनीय रखें (गुमनाम दाता / Anonymous)
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  {processing ? <Clock className="w-4 h-4 animate-spin" /> : <Receipt className="w-4 h-4" />}
                  <span>
                    मैंने ₹{activeAmount} का भुगतान कर दिया है — डिजिटल पावती रसीद प्राप्त करें
                  </span>
                </button>

                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-black text-center">
                  नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी।
                </div>

                <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>सीधा संस्था खाते में UPI अंतरण | 100% सुरक्षित प्रशासनिक लेखा-जोखा</span>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Campaign Selector if specific campaigns exist */}
      {campaigns.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-4">
          <div className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-1 bg-green-100 text-green-800 text-[11px] font-bold rounded-lg flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                प्रशासनिक सत्यापन पूर्ण
              </span>
              {currentCampaign && (
                <span className="text-xs text-slate-500 font-medium">
                  लाभार्थी: <strong>{currentCampaign.beneficiaryName}</strong> ({currentCampaign.wardLocality.split('(')[0]})
                </span>
              )}
            </div>

            {campaigns.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {campaigns.map((camp) => (
                  <button
                    key={camp.id}
                    type="button"
                    onClick={() => {
                      setSelectedCampaignId(camp.id);
                      setSuccessReceipt(null);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 ${
                      camp.id === currentCampaign?.id
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {camp.title.length > 35 ? `${camp.title.slice(0, 35)}...` : camp.title}
                  </button>
                ))}
              </div>
            )}

            {currentCampaign && (
              <>
                <h2 className="text-base md:text-lg font-bold text-slate-900 leading-snug">
                  {currentCampaign.title}
                </h2>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentCampaign.description}
                </p>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-semibold">
                      लक्ष्य राशि: ₹{currentCampaign.targetAmount.toLocaleString('en-IN')}
                    </span>
                    <span className="text-emerald-700 font-black tabular-nums">
                      प्राप्त: ₹{currentCampaign.collectedAmount.toLocaleString('en-IN')} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 tabular-nums pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" />
                      कुल दाता: {currentCampaign.donorCount} नागरिक
                    </span>
                    <span>
                      शेष आवश्यक: ₹{Math.max(0, currentCampaign.targetAmount - currentCampaign.collectedAmount).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Citizen's Personal Donation History & Downloadable Certificates */}
      {currentUser && (() => {
        const cleanUserMob = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
        const cleanUserName = (currentUser.fullName || '').trim().toLowerCase();
        const myDonations = transactions.filter((tx) => {
          const txMob = String(tx.donorMobile || '').replace(/\D/g, '').slice(-10);
          const txName = (tx.donorName || '').trim().toLowerCase();
          return (
            (cleanUserMob.length === 10 && txMob === cleanUserMob) ||
            (cleanUserName.length > 0 && txName === cleanUserName)
          );
        });
        if (myDonations.length === 0) return null;
        return (
          <div className="bg-white rounded-2xl border-2 border-amber-300 p-4 sm:p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    मेरा जनसहयोग इतिहास एवं प्रमाण-पत्र (My Donation History)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    प्रत्येक सफल योगदान के लिए सम्मान प्रमाण-पत्र (PDF या PNG इमेज) तुरंत डाउनलोड करें
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                कुल योगदान: {myDonations.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {myDonations.map((tx) => {
                const isSuccessful = tx.status === 'SUCCESS' || !tx.status;
                const certInput = transactionToCertificateInput(tx, payeeName);
                return (
                  <div
                    key={tx.id}
                    className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-slate-900">{tx.receiptNumber}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            isSuccessful
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isSuccessful ? 'सफल योगदान ✓' : tx.status}
                        </span>
                      </div>
                      <p className="font-bold text-slate-800">{tx.campaignTitle}</p>
                      <span className="text-[10px] text-slate-500 block">
                        दिनांक:{' '}
                        {new Date(tx.createdAt).toLocaleDateString('hi-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                      <span className="font-black text-emerald-700 text-sm mr-1">
                        ₹{tx.amount.toLocaleString('en-IN')}
                      </span>
                      {isSuccessful && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedCertificate(certInput)}
                            className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer transition shadow-2xs"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>प्रमाण-पत्र देखें</span>
                          </button>
                          <button
                            type="button"
                            disabled={downloadingCertKey === `my-${tx.id}-pdf`}
                            onClick={async () => {
                              setDownloadingCertKey(`my-${tx.id}-pdf`);
                              try {
                                await downloadDonationCertificatePdf(certInput);
                              } finally {
                                setDownloadingCertKey(null);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition disabled:opacity-60"
                            title="PDF प्रमाण-पत्र डाउनलोड करें"
                          >
                            <FileText className="w-3 h-3" />
                            <span>{downloadingCertKey === `my-${tx.id}-pdf` ? '...' : 'PDF'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={downloadingCertKey === `my-${tx.id}-png`}
                            onClick={async () => {
                              setDownloadingCertKey(`my-${tx.id}-png`);
                              try {
                                await downloadDonationCertificateImage(certInput);
                              } finally {
                                setDownloadingCertKey(null);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition disabled:opacity-60"
                            title="PNG इमेज प्रमाण-पत्र डाउनलोड करें"
                          >
                            <FileImage className="w-3 h-3" />
                            <span>{downloadingCertKey === `my-${tx.id}-png` ? '...' : 'PNG'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Dedicated Online जनसहयोग पावती रसीद एवं दानदाता सूची Card (केवल एडमिन को ही दिखे - कभी डिलीट न हो) */}
      {canViewDonorList && (
        <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-900">
                जनसहयोग (Donation) पावती रसीद एवं दानदाता सूची
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black border border-amber-300">
                केवल एडमिन हेतु दृश्य • स्थायी रिकॉर्ड (कभी डिलीट नहीं होता)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    downloadAdminCsv(
                      '/api/sahyog/transactions/export.csv',
                      currentUser,
                      `Hum_Barnagar_Wale_Donations_${Date.now()}.csv`
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  Excel डाउनलोड करें
                </button>
              )}
              <span className="text-[11px] font-bold text-slate-600">
                कुल प्रविष्टियां: {transactions.length}
              </span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
            नोट: बिना ट्रांजेक्शन नंबर वाली रसीद मान्य नहीं होगी। यह दानदाता एवं पावती रसीद सूची स्थायी रूप से सुरक्षित है तथा कभी डिलीट नहीं होती है।
          </div>

          {transactions.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-1">
              <p className="font-semibold text-slate-700">वर्तमान में कोई जनसहयोग (Donation) प्रविष्टि उपलब्ध नहीं है।</p>
              <p className="text-[11px] text-slate-400">
                नागरिकों द्वारा UPI या QR कोड से किए गए सभी सहयोग व डिजिटल रसीदें यहाँ स्थायी रूप से स्वतः प्रदर्शित होंगी।
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {transactionsPagination.visibleItems.map((tx) => {
                const hasValidUtr = Boolean(
                  tx.gatewayPaymentId && !String(tx.gatewayPaymentId).startsWith('upi_')
                );
                const isSuccessful = tx.status === 'SUCCESS' || !tx.status;
                const certInput = transactionToCertificateInput(tx, payeeName);
                return (
                  <div
                    key={tx.id}
                    className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">{tx.donorName}</span>
                        {tx.donorMobile && (
                          <span className="text-[10px] font-mono text-slate-500">({tx.donorMobile})</span>
                        )}
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold border ${
                            hasValidUtr
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {hasValidUtr ? 'ट्रांजेक्शन नंबर दर्ज' : 'बिना ट्रांजेक्शन नं. (अमान्य)'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-600">
                        रसीद: <strong>{tx.receiptNumber}</strong> · ट्रांजेक्शन नं.:{' '}
                        <strong className={hasValidUtr ? 'text-blue-800' : 'text-red-600'}>
                          {hasValidUtr ? tx.gatewayPaymentId : 'दर्ज नहीं'}
                        </strong>
                      </div>
                      <span className="text-[10px] text-slate-400 block">{tx.campaignTitle}</span>
                    </div>
                    <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-1.5">
                      <div className="sm:text-right">
                        <span className="font-bold text-emerald-700 block">
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(tx.createdAt).toLocaleDateString('hi-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      {isSuccessful && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedCertificate(certInput)}
                            className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer transition"
                            title="दान प्रमाण-पत्र देखें व डाउनलोड करें"
                          >
                            <Award className="w-3 h-3" />
                            <span>प्रमाण-पत्र</span>
                          </button>
                          <button
                            type="button"
                            disabled={downloadingCertKey === `adm-${tx.id}-pdf`}
                            onClick={async () => {
                              setDownloadingCertKey(`adm-${tx.id}-pdf`);
                              try {
                                await downloadDonationCertificatePdf(certInput);
                              } finally {
                                setDownloadingCertKey(null);
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white text-[10px] font-bold cursor-pointer transition disabled:opacity-60"
                            title="PDF डाउनलोड करें"
                          >
                            {downloadingCertKey === `adm-${tx.id}-pdf` ? '...' : 'PDF'}
                          </button>
                          <button
                            type="button"
                            disabled={downloadingCertKey === `adm-${tx.id}-png`}
                            onClick={async () => {
                              setDownloadingCertKey(`adm-${tx.id}-png`);
                              try {
                                await downloadDonationCertificateImage(certInput);
                              } finally {
                                setDownloadingCertKey(null);
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer transition disabled:opacity-60"
                            title="PNG इमेज डाउनलोड करें"
                          >
                            {downloadingCertKey === `adm-${tx.id}-png` ? '...' : 'PNG'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
              <ListSeeMoreBar
                visibleCount={transactionsPagination.visibleCount}
                totalCount={transactionsPagination.totalCount}
                hasMore={transactionsPagination.hasMore}
                canCollapse={transactionsPagination.canCollapse}
                remainingCount={transactionsPagination.remainingCount}
                step={12}
                itemLabel="दान प्रविष्टियाँ"
                onShowMore={transactionsPagination.showMore}
                onShowAll={transactionsPagination.showAll}
                onShowLess={transactionsPagination.showLess}
              />
            </>
          )}
        </div>
      )}

      {/* Downloadable Donation Certificate Preview & Export Modal */}
      <DonationCertificateModal
        certificate={selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
      />
    </div>
  );
};
