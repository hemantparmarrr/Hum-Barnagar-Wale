import React, { useEffect, useState } from 'react';
import { Award, Download, FileImage, FileText, X, CheckCircle2 } from 'lucide-react';
import {
  DonationCertificateInput,
  renderDonationCertificateDataUrl,
  downloadDonationCertificateImage,
  downloadDonationCertificatePdf,
} from '../utils/donationCertificate';

interface DonationCertificateModalProps {
  certificate: DonationCertificateInput | null;
  onClose: () => void;
}

export const DonationCertificateModal: React.FC<DonationCertificateModalProps> = ({
  certificate,
  onClose,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloadingType, setDownloadingType] = useState<'PDF' | 'IMAGE' | null>(null);
  const [downloadedMsg, setDownloadedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!certificate) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    setDownloadedMsg(null);
    renderDonationCertificateDataUrl(certificate)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [certificate]);

  if (!certificate) return null;

  const handleDownloadPdf = async () => {
    setDownloadingType('PDF');
    try {
      await downloadDonationCertificatePdf(certificate);
      setDownloadedMsg('PDF प्रमाण-पत्र डाउनलोड हो गया है!');
      window.setTimeout(() => setDownloadedMsg(null), 3500);
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadImage = async () => {
    setDownloadingType('IMAGE');
    try {
      await downloadDonationCertificateImage(certificate);
      setDownloadedMsg('PNG फोटो प्रमाण-पत्र डाउनलोड हो गया है!');
      window.setTimeout(() => setDownloadedMsg(null), 3500);
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl border border-amber-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-emerald-800 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black leading-tight">
                जनसहयोग सम्मान प्रमाण-पत्र (Donation Certificate)
              </h3>
              <p className="text-[11px] text-blue-100 font-mono">
                रसीद क्र.: {certificate.receiptNumber} · ₹{certificate.amount.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Certificate Live Preview */}
        <div className="p-4 sm:p-5 bg-slate-100 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-amber-300 bg-white shadow-md flex items-center justify-center min-h-[240px] sm:min-h-[360px]">
            {loadingPreview ? (
              <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
                <div className="w-8 h-8 rounded-full border-3 border-amber-500 border-t-transparent animate-spin" />
                <span className="text-xs font-bold">प्रमाण-पत्र तैयार हो रहा है...</span>
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`Donation Certificate ${certificate.receiptNumber}`}
                className="w-full h-auto block select-none"
              />
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                प्रमाण-पत्र प्रीव्यू लोड नहीं हो सका। आप नीचे से सीधे PDF या Image डाउनलोड कर सकते हैं।
              </div>
            )}
          </div>

          {downloadedMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{downloadedMsg}</span>
            </div>
          )}

          {/* Download Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
              <button
                type="button"
                disabled={downloadingType !== null}
                onClick={handleDownloadPdf}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-blue-700 hover:from-blue-900 hover:to-blue-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-4 h-4" />
                <span>
                  {downloadingType === 'PDF'
                    ? 'PDF तैयार हो रहा है...'
                    : 'PDF प्रमाण-पत्र डाउनलोड करें'}
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={downloadingType !== null}
                onClick={handleDownloadImage}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <FileImage className="w-4 h-4" />
                <span>
                  {downloadingType === 'IMAGE'
                    ? 'इमेज तैयार हो रही है...'
                    : 'इमेज (PNG) डाउनलोड करें'}
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
            >
              बंद करें
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
