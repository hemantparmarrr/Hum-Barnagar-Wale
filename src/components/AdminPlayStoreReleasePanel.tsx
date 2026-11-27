import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FolderArchive,
  History,
  KeyRound,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { auth, saveAdminSettingToFirestore } from '../firebase';

export interface PlayStoreReleaseHistoryItem {
  versionCode: number;
  versionName: string;
  trigger: 'INIT' | 'AUTO_SERVER_UPDATE' | 'AUTO_BUILD_PUBLISH' | 'ADMIN_MANUAL' | string;
  note: string;
  at: string;
}

export interface PlayStoreReleaseInfo {
  packageId: string;
  appName: string;
  launcherName: string;
  liveSiteUrl: string;
  versionCode: number;
  versionName: string;
  sha256CertFingerprints: string[];
  lastUpdatedAt: string;
  lastUpdatedReason: string;
  releaseHistory: PlayStoreReleaseHistoryItem[];
}

interface AdminPlayStoreReleasePanelProps {
  currentUser?: {
    id?: string;
    fullName?: string;
    mobile?: string;
    email?: string;
    username?: string;
  } | null;
}

function buildAdminHeaders(currentUser?: AdminPlayStoreReleasePanelProps['currentUser']): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (currentUser?.id) headers['x-admin-user-id'] = String(currentUser.id);
  if (currentUser?.mobile) headers['x-admin-mobile'] = String(currentUser.mobile);
  if (currentUser?.email) headers['x-admin-email'] = String(currentUser.email);
  if (currentUser?.username) headers['x-admin-username'] = String(currentUser.username);
  if (!headers['x-admin-email'] && auth.currentUser?.email) {
    headers['x-admin-email'] = auth.currentUser.email;
  }
  return headers;
}

export const AdminPlayStoreReleasePanel: React.FC<AdminPlayStoreReleasePanelProps> = ({
  currentUser,
}) => {
  const [releaseInfo, setReleaseInfo] = useState<PlayStoreReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingFormat, setDownloadingFormat] = useState<
    null | 'aab' | 'apk' | 'bundle-zip' | 'android-project'
  >(null);
  const [bumping, setBumping] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [bumpNote, setBumpNote] = useState('');

  // Editable Play Store config fields
  const [packageId, setPackageId] = useState('in.humbarnagarwale.app');
  const [appName, setAppName] = useState('हम बड़नगर वाले');
  const [launcherName, setLauncherName] = useState('बड़नगर वाले');
  const [liveSiteUrl, setLiveSiteUrl] = useState('');
  const [sha256Input, setSha256Input] = useState('');

  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  const fetchReleaseInfo = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/playstore-release/info', {
        headers: buildAdminHeaders(currentUser),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setNotice({
          type: 'error',
          text: data?.message || 'Play Store रिलीज़ जानकारी लोड करने में त्रुटि हुई।',
        });
        return;
      }
      const info: PlayStoreReleaseInfo = data.release;
      setReleaseInfo(info);
      setPackageId(info.packageId || 'in.humbarnagarwale.app');
      setAppName(info.appName || 'हम बड़नगर वाले');
      setLauncherName(info.launcherName || 'बड़नगर वाले');
      const detectedOrigin =
        typeof window !== 'undefined' && /^https:\/\//i.test(window.location.origin)
          ? window.location.origin
          : '';
      setLiveSiteUrl(
        info.liveSiteUrl && /^https:\/\//i.test(info.liveSiteUrl) && !info.liveSiteUrl.includes('localhost')
          ? info.liveSiteUrl
          : detectedOrigin || info.liveSiteUrl || 'https://humbarnagarwale.ai.studio'
      );
      setSha256Input((info.sha256CertFingerprints || []).join('\n'));
    } catch {
      setNotice({
        type: 'error',
        text: 'सर्वर से Play Store वर्जन जानकारी प्राप्त नहीं हो सकी।',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReleaseInfo();
  }, [currentUser?.id, currentUser?.email]);

  const persistVersionToCloud = (info: PlayStoreReleaseInfo) => {
    try {
      saveAdminSettingToFirestore(
        'appReleaseVersionConfig',
        info,
        currentUser?.fullName || 'सुपर एडमिन',
        Date.now(),
        true
      );
    } catch {
      // non-blocking cloud backup
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);
    try {
      const fingerprints = sha256Input
        .split(/[\n,]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const res = await fetch('/api/admin/playstore-release/settings', {
        method: 'POST',
        headers: buildAdminHeaders(currentUser),
        body: JSON.stringify({
          packageId: packageId.trim(),
          appName: appName.trim(),
          launcherName: launcherName.trim(),
          liveSiteUrl: liveSiteUrl.trim(),
          sha256CertFingerprints: fingerprints,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setNotice({
          type: 'error',
          text: data?.message || 'सेटिंग्स सहेजने में त्रुटि हुई।',
        });
        return;
      }
      setReleaseInfo(data.release);
      persistVersionToCloud(data.release);
      setNotice({
        type: 'success',
        text: 'Play Store पैकेज सेटिंग्स एवं /.well-known/assetlinks.json सफलतापूर्वक अपडेट हो गए हैं!',
      });
    } catch {
      setNotice({ type: 'error', text: 'सेटिंग्स सहेजने में नेटवर्क त्रुटि हुई।' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleManualBump = async () => {
    setBumping(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/playstore-release/bump', {
        method: 'POST',
        headers: buildAdminHeaders(currentUser),
        body: JSON.stringify({
          note: bumpNote.trim() || 'एडमिन द्वारा नया Play Store रिलीज़ वर्जन जारी (+0.00.001)',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setNotice({
          type: 'error',
          text: data?.message || 'वर्जन अपडेट करने में त्रुटि हुई।',
        });
        return;
      }
      setReleaseInfo(data.release);
      setBumpNote('');
      persistVersionToCloud(data.release);
      setNotice({
        type: 'success',
        text: `नया वर्जन v${data.release.versionName} (versionCode: ${data.release.versionCode}) सफलतापूर्वक तैयार हो गया है!`,
      });
    } catch {
      setNotice({ type: 'error', text: 'वर्जन अपडेट करने में त्रुटि हुई।' });
    } finally {
      setBumping(false);
    }
  };

  const handleDownloadBuild = async (format: 'aab' | 'apk' | 'bundle-zip' | 'android-project') => {
    setDownloadingFormat(format);
    setNotice({
      type: 'info',
      text:
        format === 'android-project'
          ? `वर्जन v${releaseInfo?.versionName || '1.00.001'} का Android Studio / Gradle प्रोजेक्ट तैयार किया जा रहा है...`
          : `वर्जन v${releaseInfo?.versionName || '1.00.001'} की ताज़ा ${format.toUpperCase()} फाइल बिल्ड की जा रही है (कृपया 15–30 सेकंड प्रतीक्षा करें)...`,
    });
    try {
      const res = await fetch('/api/admin/playstore-release/build-download', {
        method: 'POST',
        headers: buildAdminHeaders(currentUser),
        body: JSON.stringify({
          format,
          siteUrl: liveSiteUrl.trim(),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('application/json')) {
        const errData = await res.json().catch(() => null);
        setNotice({
          type: 'error',
          text:
            errData?.message ||
            'क्लाउड बिल्डर से फाइल डाउनलोड नहीं हो सकी। कृपया नीचे दिए गए Android Studio सोर्स किट (.ZIP) या सही लाइव HTTPS URL की जाँच करें।',
        });
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const fallbackExt =
        format === 'aab'
          ? '.aab'
          : format === 'apk'
            ? '.apk'
            : format === 'bundle-zip'
              ? '-PlayStore-Bundle.zip'
              : '-Android-Studio-Kit.zip';
      const filename =
        match?.[1] ||
        `HumBarnagarWale-v${releaseInfo?.versionName || '1.00.001'}${fallbackExt}`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setNotice({
        type: 'success',
        text: `डाउनलोड शुरू हो गया: ${filename} (हमेशा ताज़ा अपडेटेड वर्जन v${releaseInfo?.versionName || '1.00.001'})`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'फाइल बिल्ड/डाउनलोड में नेटवर्क त्रुटि आई। कृपया पुनः प्रयास करें या Android Studio सोर्स किट डाउनलोड करें।',
      });
    } finally {
      setDownloadingFormat(null);
    }
  };

  if (loading && !releaseInfo) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600 mx-auto" />
        <p className="text-xs font-bold text-slate-600">
          Play Store रिलीज़ वर्जन व बिल्ड जानकारी लोड हो रही है...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Hero Banner — Admin Only Play Store Release Hub */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white p-5 sm:p-6 border border-indigo-700/60 shadow-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-black">
              <Lock className="w-3.5 h-3.5" />
              <span>केवल अधिकृत एडमिन के लिए सुरक्षित — Play Store Release Hub</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-emerald-400 shrink-0" />
              <span>Google Play Store ऐप बिल्ड (.AAB / .APK) व ऑटो-वर्जन सेंटर</span>
            </h2>
            <p className="text-xs text-blue-200 max-w-2xl leading-relaxed">
              यह फाइल केवल एडमिन डाउनलोड कर सकते हैं। हर बार वेबसाइट अपडेट या पब्लिश होने पर इसका वर्जन स्वतः{' '}
              <strong className="text-amber-300">+0.00.001</strong> से बढ़ता है (1.00.001 से प्रारंभ) और हमेशा ताज़ा लाइव वेबसाइट से जुड़ा पैकेज तैयार होता है।
            </p>
          </div>

          {/* Live Version Readout Badge */}
          <div className="bg-white/10 backdrop-blur-xs border-2 border-emerald-400/60 rounded-2xl px-4 py-3 text-center min-w-[185px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              वर्तमान लाइव ऐप वर्जन
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-white mt-0.5">
              v{releaseInfo?.versionName || '1.00.001'}
            </div>
            <div className="text-[11px] text-blue-200 font-semibold mt-0.5">
              versionCode: <span className="font-mono text-amber-300">{releaseInfo?.versionCode || 1}</span> • स्टेप +0.00.001
            </div>
          </div>
        </div>

        {/* Auto-Increment Info Strip + Manual +0.00.001 Bump */}
        <div className="bg-slate-950/50 border border-white/10 rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-slate-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white">
                ऑटो-वर्जन अपडेट सक्रिय है (1.00.001 → 1.00.002 → 1.00.003 ...)
              </div>
              <div className="text-[11px] text-slate-300">
                अंतिम अपडेट: {releaseInfo?.lastUpdatedAt ? new Date(releaseInfo.lastUpdatedAt).toLocaleString('hi-IN') : 'अभी'} —{' '}
                {releaseInfo?.lastUpdatedReason}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={bumpNote}
              onChange={(e) => setBumpNote(e.target.value)}
              placeholder="नए वर्जन का नोट (वैकल्पिक)"
              maxLength={120}
              className="text-xs px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400 w-52"
            />
            <button
              type="button"
              onClick={handleManualBump}
              disabled={bumping}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {bumping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowUpCircle className="w-3.5 h-3.5" />}
              <span>+0.00.001 नया वर्जन बढ़ाएं</span>
            </button>
            <button
              type="button"
              onClick={fetchReleaseInfo}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="रीफ्रेश करें"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Status Notice */}
      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-start gap-2.5 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : notice.type === 'error'
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : 'bg-blue-50 border-blue-300 text-blue-950'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : notice.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{notice.text}</span>
        </div>
      )}

      {/* Primary Download Action Cards (Strictly Admin-Only) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Play Store .AAB Download */}
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-black">
                GOOGLE PLAY STORE अनिवार्य फॉर्मेट
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                v{releaseInfo?.versionName}
              </span>
            </div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-600" />
              <span>Android App Bundle (.AAB फाइल)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Google Play Console पर सीधे अपलोड करने हेतु तैयार ताज़ा अपडेटेड <strong>.aab</strong> फाइल (वर्जन{' '}
              <strong className="font-mono">{releaseInfo?.versionName}</strong>,{' '}
              <strong className="font-mono">versionCode {releaseInfo?.versionCode}</strong>)।
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => handleDownloadBuild('aab')}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {downloadingFormat === 'aab' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>ताज़ा .AAB बिल्ड तैयार हो रहा है...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>.AAB फाइल डाउनलोड करें (v{releaseInfo?.versionName})</span>
              </>
            )}
          </button>
        </div>

        {/* Card 2: Direct Android .APK Download */}
        <div className="bg-white rounded-2xl border-2 border-blue-500 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-900 text-[10px] font-black">
                टेस्टिंग व डायरेक्ट Android इंस्टॉल
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                v{releaseInfo?.versionName}
              </span>
            </div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-600" />
              <span>Android APK पैकेज (.APK फाइल)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Play Store पर डालने से पहले अपने Android फोन में सीधे इंस्टॉल कर टेस्ट करने के लिए ताज़ा अपडेटेड{' '}
              <strong>.apk</strong> फाइल।
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => handleDownloadBuild('apk')}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {downloadingFormat === 'apk' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>ताज़ा .APK बिल्ड तैयार हो रहा है...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>.APK फाइल डाउनलोड करें (v{releaseInfo?.versionName})</span>
              </>
            )}
          </button>
        </div>

        {/* Card 3: Complete Signed Play Store Bundle ZIP (.AAB + .APK + Keystore + AssetLinks) */}
        <div className="bg-white rounded-2xl border border-indigo-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FolderArchive className="w-4 h-4 text-indigo-600" />
              <span>संपूर्ण Play Store रिलीज़ पैकेज (.AAB + .APK + Keystore + AssetLinks)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              एक ही ZIP में साइन्ड <strong>.aab</strong>, <strong>.apk</strong>, <strong>signing.keystore</strong> (भविष्य के अपडेट्स के लिए अनिवार्य) व <strong>assetlinks.json</strong> एक साथ डाउनलोड करें।
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => handleDownloadBuild('bundle-zip')}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {downloadingFormat === 'bundle-zip' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>पैकेज तैयार हो रहा है...</span>
              </>
            ) : (
              <>
                <FolderArchive className="w-4 h-4" />
                <span>पूरा Play Store Bundle (.ZIP) डाउनलोड करें</span>
              </>
            )}
          </button>
        </div>

        {/* Card 4: Always-Updated Android Studio / Gradle Project Kit */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-orange-600" />
              <span>Android Studio / Gradle सोर्स किट (ऑफलाइन बिल्ड बैकअप)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              कंप्यूटर/Android Studio या GitHub Actions में अपने खुद के Keystore से साइन करने हेतु हमेशा-अपडेटेड प्रोजेक्ट (वर्जन{' '}
              <strong className="font-mono">{releaseInfo?.versionName}</strong>, WebView + TWA + UPI/Call/WhatsApp सपोर्ट सहित)।
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => handleDownloadBuild('android-project')}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {downloadingFormat === 'android-project' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>सोर्स किट तैयार हो रही है...</span>
              </>
            ) : (
              <>
                <Code2 className="w-4 h-4" />
                <span>Android Studio सोर्स किट (.ZIP) डाउनलोड करें</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Play Store Package Configuration + AssetLinks SHA-256 */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <span>Play Store पैकेज कॉन्फ़िगरेशन व Digital Asset Links</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              लाइव HTTPS वेबसाइट URL और Google Play Console का SHA-256 फ़िंगरप्रिंट यहाँ सहेजें ताकि ऐप बिना एड्रेस बार के फुल-स्क्रीन चले।
            </p>
          </div>
          <a
            href="/.well-known/assetlinks.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline"
          >
            <span>assetlinks.json देखें</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              लाइव पब्लिश्ड वेबसाइट URL (HTTPS अनिवार्य) *
            </label>
            <input
              type="url"
              value={liveSiteUrl}
              onChange={(e) => setLiveSiteUrl(e.target.value)}
              placeholder="https://humbarnagarwale.ai.studio"
              required
              className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Android Package ID (Play Store Application ID) *
            </label>
            <input
              type="text"
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              placeholder="in.humbarnagarwale.app"
              required
              className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              ऐप का पूरा नाम (App Name)
            </label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="हम बड़नगर वाले"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              आइकन के नीचे छोटा नाम (Launcher Name, ≤12 अक्षर)
            </label>
            <input
              type="text"
              value={launcherName}
              onChange={(e) => setLauncherName(e.target.value)}
              maxLength={20}
              placeholder="बड़नगर वाले"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Play Console SHA-256 Certificate Fingerprints (प्रति पंक्ति एक — फुल-स्क्रीन TWA के लिए)
            </label>
            <textarea
              rows={2}
              value={sha256Input}
              onChange={(e) => setSha256Input(e.target.value)}
              placeholder="उदाहरण: AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99"
              className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs disabled:opacity-60 cursor-pointer"
          >
            {savingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Play Store सेटिंग्स सहेजें</span>
          </button>
        </div>
      </form>

      {/* Version Release History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-blue-700" />
          <span>वर्जन इतिहास (Version History — हर अपडेट पर +0.00.001)</span>
        </h3>
        <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
          {(releaseInfo?.releaseHistory || []).map((entry, idx) => (
            <div key={`${entry.versionCode}-${idx}`} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-900 font-mono font-black">
                  v{entry.versionName}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  vc:{entry.versionCode}
                </span>
                <span className="text-slate-800 font-semibold">{entry.note}</span>
              </div>
              <span className="text-[11px] text-slate-400">
                {entry.at ? new Date(entry.at).toLocaleString('hi-IN') : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
