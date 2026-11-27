import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Smartphone,
  X,
  CheckCircle2,
  ExternalLink,
  Copy,
  RefreshCw,
  Share,
  MoreVertical,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { reportAppInstallation } from '../utils/appInstallTracker';

interface PWAInstallButtonProps {
  variant?: 'header' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isIOSSafari,
    isIOSChrome,
    isAndroid,
    isInIframe,
    isInAppBrowser,
    install,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [installingNative, setInstallingNative] = useState(false);

  // If already running as an installed standalone PWA, hide button
  if (isInstalled) {
    return null;
  }

  const getCurrentUrl = () => {
    if (typeof window !== 'undefined' && window.location?.href) {
      return window.location.href;
    }
    return 'https://humbarnagarwale.ai.studio/';
  };

  const getOriginParam = () => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://humbarnagarwale.ai.studio';
    return encodeURIComponent(origin);
  };

  const getAndroidChromeIntentUrl = () => {
    try {
      const current = new URL(getCurrentUrl());
      const scheme = current.protocol.replace(':', '') || 'https';
      return `intent://${current.host}${current.pathname}${current.search}${current.hash}#Intent;scheme=${scheme};package=com.android.chrome;end`;
    } catch {
      return getCurrentUrl();
    }
  };

  const handleInstallClick = async () => {
    // 1. Trigger native 1-click browser install prompt whenever available
    if (isInstallable && !isInIframe) {
      setInstallingNative(true);
      try {
        const result = await install();
        if (result === 'accepted') {
          setShowGuideModal(false);
          return;
        }
        if (result === 'dismissed') {
          return;
        }
      } finally {
        setInstallingNative(false);
      }
    }

    // 2. Otherwise show reliable, platform-specific install guide (no broken .html download)
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    const url = getCurrentUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 3000);
      } catch {
        setCopiedLink(false);
      }
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installingNative}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-slate-950 text-xs sm:text-sm font-black shadow-md transition cursor-pointer disabled:opacity-70"
          title="हम बड़नगर वाले मोबाइल ऐप इंस्टॉल करें (Android & iOS)"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{installingNative ? 'इंस्टॉल खुल रहा है...' : 'मोबाइल ऐप डाउनलोड करें'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installingNative}
          className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] sm:text-xs font-black shadow-xs transition-colors whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[36px] cursor-pointer disabled:opacity-70"
          title="एंड्रॉयड, iOS और कंप्यूटर पर ऐप इंस्टॉल करें"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{installingNative ? 'इंस्टॉल...' : 'ऐप डाउनलोड'}</span>
        </button>
      )}

      {showGuideModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            onClick={() => setShowGuideModal(false)}
          >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl text-slate-900 border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <img
                  src="/emblem-256.png"
                  alt="हम बड़नगर वाले"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    हम बड़नगर वाले ऐप इंस्टॉल करें
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    सीधे मोबाइल होम स्क्रीन पर जोड़ें (बिना Play Store / APK के)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && !isInIframe && (
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-300 space-y-2.5">
                <p className="text-xs font-black text-orange-950">
                  ✅ 1-क्लिक ऐप इंस्टॉल तैयार है!
                </p>
                <button
                  type="button"
                  onClick={handleInstallClick}
                  disabled={installingNative}
                  className="w-full py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-70"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{installingNative ? 'इंस्टॉल खुल रहा है...' : 'अभी 1-क्लिक में ऐप इंस्टॉल करें'}</span>
                </button>
              </div>
            )}

            {isInIframe ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-3">
                <p className="font-black text-amber-900">
                  🔗 ऐप इंस्टॉल करने के लिए कृपया इसे नए ब्राउज़र टैब में खोलें
                </p>
                <p className="text-[11px] leading-relaxed text-amber-800">
                  एम्बेडेड प्रीव्यू विंडो के अंदर ब्राउज़र ऐप इंस्टॉल की अनुमति नहीं देता। नीचे दिए बटन से नया टैब खोलें — वहाँ 1-क्लिक में ऐप इंस्टॉल हो जाएगा।
                </p>
                <a
                  href={getCurrentUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>नए टैब में खोलें और ऐप इंस्टॉल करें</span>
                </a>
              </div>
            ) : isInAppBrowser ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2.5">
                <p className="font-black text-amber-900">
                  ⚠️ यह लिंक WhatsApp / Instagram / Facebook के अंदर खुला है
                </p>
                <p className="text-[11px] leading-relaxed text-amber-900">
                  इन-ऐप ब्राउज़र में मोबाइल ऐप इंस्टॉल नहीं होता। इंस्टॉल करने के लिए:
                </p>
                {isIOS ? (
                  <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-bold text-slate-800">
                    <li>
                      नीचे दाईं ओर <strong>Safari (🧭 कम्पास)</strong> आइकन या ऊपर <strong>••• → Open in Safari</strong> दबाएं
                    </li>
                    <li>
                      Safari में खुलने के बाद नीचे <strong>Share (⬆️)</strong> बटन दबाएं
                    </li>
                    <li>
                      <strong>&quot;Add to Home Screen&quot; → &quot;Add&quot;</strong> दबाएं — ऐप iPhone पर इंस्टॉल हो जाएगी!
                    </li>
                  </ol>
                ) : (
                  <div className="space-y-2.5">
                    {isAndroid && (
                      <a
                        href={getAndroidChromeIntentUrl()}
                        className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition"
                      >
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        <span>सीधे Chrome ब्राउज़र में खोलें</span>
                      </a>
                    )}
                    <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-bold text-slate-800">
                      <li>
                        या ऊपर दाईं ओर <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-300">⋮</span> मेनू पर टैप करें
                      </li>
                      <li>
                        <strong>&quot;Open in Chrome&quot;</strong> या <strong>&quot;Open in Browser&quot;</strong> चुनें
                      </li>
                      <li>
                        Chrome में खुलने पर <strong>&quot;ऐप डाउनलोड&quot;</strong> दबाएं
                      </li>
                    </ol>
                  </div>
                )}
              </div>
            ) : isIOS ? (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-slate-900 space-y-3">
                <p className="font-black text-[#1e3a8a]">
                  🍎 iPhone / iPad (iOS) पर ऐप इंस्टॉल करने का सही तरीका:
                </p>

                {isIOSChrome ? (
                  <div className="p-2.5 rounded-lg bg-white border border-blue-200 space-y-1.5">
                    <p className="text-[11px] font-black text-orange-700">
                      आप अभी iPhone में Chrome ब्राउज़र उपयोग कर रहे हैं:
                    </p>
                    <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-semibold text-slate-700 leading-relaxed">
                      <li>
                        ऊपर दाईं ओर एड्रेस बार के पास <Share className="w-3.5 h-3.5 inline text-[#1e3a8a] mx-0.5" /> <strong>Share</strong> बटन दबाएं
                      </li>
                      <li>
                        नीचे स्क्रॉल करके <strong>&quot;Add to Home Screen&quot;</strong> चुनें → फिर <strong>&quot;Add&quot;</strong> दबाएं
                      </li>
                      <li>
                        यदि विकल्प न दिखे तो नीचे <strong>&quot;लिंक कॉपी करें&quot;</strong> दबाकर इसे <strong>Safari</strong> ब्राउज़र में खोलें
                      </li>
                    </ol>
                  </div>
                ) : (
                  <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-semibold text-slate-700 leading-relaxed">
                    <li>
                      <strong>Safari</strong> ब्राउज़र में नीचे बीच में <Share className="w-3.5 h-3.5 inline text-[#1e3a8a] mx-0.5" /> <strong>Share</strong> बटन (बॉक्स से ऊपर तीर) दबाएं
                    </li>
                    <li>
                      मेनू को ऊपर स्क्रॉल करें और <strong>&quot;Add to Home Screen&quot; (होम स्क्रीन पर जोड़ें)</strong> पर टैप करें
                    </li>
                    <li>
                      ऊपर दाईं ओर <strong>&quot;Add&quot; (जोड़ें)</strong> दबाएं — ऐप आइकन सीधे iPhone होम स्क्रीन पर जुड़ जाएगा!
                    </li>
                  </ol>
                )}

                {isIOSSafari && (
                  <div className="pt-2 border-t border-blue-200/70 space-y-1.5">
                    <a
                      href={`/api/app/download/ios?origin=${getOriginParam()}`}
                      onClick={() => {
                        reportAppInstallation({ installSource: 'IOS_PROFILE', force: true });
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-white hover:bg-blue-100/60 border border-blue-300 text-[#1e3a8a] text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>वैकल्पिक: iOS ऐप प्रोफ़ाइल इंस्टॉल करें</span>
                    </a>
                    <p className="text-[10px] text-slate-600 leading-snug">
                      प्रोफ़ाइल डाउनलोड में <strong>Allow</strong> दबाएं → फिर iPhone की <strong>Settings → Profile Downloaded</strong> (या General → VPN &amp; Device Management) में जाकर <strong>Install</strong> दबाएं।
                    </p>
                  </div>
                )}
              </div>
            ) : isAndroid ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-slate-900 space-y-2.5">
                <p className="font-black text-emerald-900 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Android मोबाइल पर सीधे ऐप इंस्टॉल करें:</span>
                </p>
                <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-semibold text-slate-700 leading-relaxed">
                  <li>
                    ब्राउज़र (Chrome) में ऊपर दाईं ओर{' '}
                    <MoreVertical className="w-3.5 h-3.5 inline text-slate-800" /> <strong>(3 डॉट्स मेनू)</strong> दबाएं
                  </li>
                  <li>
                    <strong>&quot;Install app&quot;</strong> या <strong>&quot;Add to Home screen&quot; (होम स्क्रीन में जोड़ें)</strong> पर टैप करें
                  </li>
                  <li>
                    <strong>&quot;Install&quot;</strong> दबाएं — असली ऐप आइकन आपके फोन में जुड़ जाएगा!
                  </li>
                </ol>
                <p className="text-[10px] text-emerald-800 font-bold">
                  नोट: यदि पहले से इंस्टॉल है, तो ऐप आपके फोन के App Drawer / Home Screen में मौजूद है।
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 space-y-2">
                <p className="font-black text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>ब्राउज़र से 1-क्लिक में ऐप इंस्टॉल करें:</span>
                </p>
                <ol className="text-[11px] space-y-1.5 list-decimal list-inside font-semibold text-slate-700 leading-relaxed">
                  <li>
                    Chrome / Edge में ऊपर एड्रेस बार के दाईं ओर <strong>Install (⊕ / ⬇️)</strong> आइकन पर क्लिक करें
                  </li>
                  <li>
                    या <strong>⋮ मेनू → Save and share → Install page as app...</strong> चुनें
                  </li>
                </ol>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>{copiedLink ? 'लिंक कॉपी हुआ ✓' : 'लिंक कॉपी करें'}</span>
              </button>

              {isInstallable && !isInIframe ? (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-black flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>इंस्टॉल करें</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="py-2 px-3 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>पेज रीफ्रेश करें</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition cursor-pointer"
            >
              बंद करें
            </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
