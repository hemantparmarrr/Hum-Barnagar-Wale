import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MonitorSmartphone,
  MoreVertical,
  Share,
  Smartphone,
  Sparkles,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const DISMISS_SESSION_PREFIX = 'bn_install_prompt_dismissed_v2:';

/**
 * Detects if the visitor arrived on a shared/deep-linked website option URL
 * (any non-root section/item route or shared query parameter).
 */
function detectSharedOptionVisit(): { isSharedLink: boolean; routeKey: string } {
  if (typeof window === 'undefined') {
    return { isSharedLink: false, routeKey: '/' };
  }
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  const params = new URLSearchParams(search);

  const hasSharedParam =
    params.has('shared') ||
    params.has('share') ||
    params.has('ref') ||
    params.has('section') ||
    params.has('tab') ||
    params.has('post') ||
    params.has('news') ||
    params.has('darshan') ||
    params.has('newspaperId') ||
    params.has('item') ||
    params.has('product') ||
    params.has('ticket') ||
    params.has('biz') ||
    params.has('hospital') ||
    params.has('worker') ||
    params.has('job') ||
    params.has('lost') ||
    params.has('poll') ||
    params.has('route');

  const isNonRootOption = pathname !== '/';
  const isSharedLink = isNonRootOption || hasSharedParam || Boolean(hash && hash !== '#');
  return {
    isSharedLink,
    routeKey: `${pathname}${search}`,
  };
}

/**
 * Automatic PWA install prompt shown immediately to visitors who do NOT have
 * the app installed — on ANY shared website option link (mobile, tablet, or desktop)
 * as well as mobile visitors opening the site directly.
 */
export const MobileAutoInstallPrompt: React.FC = () => {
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

  const initialVisit = useMemo(() => detectSharedOptionVisit(), []);
  const [routeKey, setRouteKey] = useState<string>(initialVisit.routeKey);
  const [isSharedLinkVisit, setIsSharedLinkVisit] = useState<boolean>(initialVisit.isSharedLink);

  const [isVisible, setIsVisible] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);
  const [showManualSteps, setShowManualSteps] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isDismissedForKey = (key: string): boolean => {
    try {
      return sessionStorage.getItem(`${DISMISS_SESSION_PREFIX}${key}`) === '1';
    } catch {
      return false;
    }
  };

  const [dismissedInSession, setDismissedInSession] = useState<boolean>(() =>
    isDismissedForKey(initialVisit.routeKey)
  );

  // Detect browser navigation (e.g. popstate) to a new shared link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncVisit = () => {
      const next = detectSharedOptionVisit();
      setRouteKey(next.routeKey);
      setIsSharedLinkVisit(next.isSharedLink);
      setDismissedInSession(isDismissedForKey(next.routeKey));
    };
    window.addEventListener('popstate', syncVisit);
    return () => window.removeEventListener('popstate', syncVisit);
  }, []);

  const isMobileViewportOrDevice = () => {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent || '';
    const isMobileUa = /android|iphone|ipad|ipod|mobile|blackberry|iemobile|opera mini/i.test(ua);
    return isMobileUa || isAndroid || isIOS || window.innerWidth <= 820;
  };

  // Show popup whenever app is NOT installed AND either:
  // (a) visitor opened ANY shared website option link (works on mobile, tablet & desktop), OR
  // (b) visitor is on a mobile device without the installed app
  const shouldTriggerPopup = isSharedLinkVisit || isMobileViewportOrDevice();

  useEffect(() => {
    if (isInstalled || dismissedInSession) {
      setIsVisible(false);
      return;
    }
    if (!shouldTriggerPopup) {
      return;
    }

    const delayMs = isSharedLinkVisit ? 320 : 550;
    const timer = window.setTimeout(() => {
      if (!isInstalled && !dismissedInSession) {
        setIsVisible(true);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isInstalled, isAndroid, isIOS, dismissedInSession, shouldTriggerPopup, isSharedLinkVisit, routeKey]);

  // If native beforeinstallprompt becomes ready shortly after load and user hasn't dismissed, surface immediately
  useEffect(() => {
    if (isInstallable && !isInstalled && !dismissedInSession && shouldTriggerPopup) {
      setIsVisible(true);
    }
  }, [isInstallable, isInstalled, dismissedInSession, shouldTriggerPopup]);

  const handleDismiss = () => {
    setIsVisible(false);
    setDismissedInSession(true);
    try {
      sessionStorage.setItem(`${DISMISS_SESSION_PREFIX}${routeKey}`, '1');
    } catch {
      // ignore storage failure in private browsing
    }
  };

  const getCurrentUrl = () => {
    if (typeof window === 'undefined') return 'https://humbarnagarwale.ai.studio/';
    return window.location.href;
  };

  const getAndroidChromeIntentUrl = () => {
    if (typeof window === 'undefined') return '#';
    const hostAndPath = `${window.location.host}${window.location.pathname}${window.location.search}`;
    const scheme = window.location.protocol.replace(':', '') || 'https';
    return `intent://${hostAndPath}#Intent;scheme=${scheme};package=com.android.chrome;end`;
  };

  const handleCopyLink = async () => {
    const url = getCurrentUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  const handlePrimaryInstall = async () => {
    if (isInstallable && !isInIframe) {
      setIsInstalling(true);
      const outcome = await install();
      setIsInstalling(false);
      if (outcome === 'accepted') {
        setInstallSuccess(true);
        window.setTimeout(() => {
          setIsVisible(false);
        }, 2200);
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }
    setShowManualSteps(true);
  };

  if (!isVisible || isInstalled) return null;

  const isDesktopBrowser = !isAndroid && !isIOS && !isMobileViewportOrDevice();

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bn-mobile-install-title"
      onClick={handleDismiss}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-t-4 border-orange-500 overflow-hidden animate-in slide-in-from-bottom-6 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Brand Strip */}
        <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-indigo-900 px-4 py-3 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-orange-500/95 text-white shrink-0">
              {isSharedLinkVisit ? (
                <Link2 className="w-3.5 h-3.5" />
              ) : isDesktopBrowser ? (
                <MonitorSmartphone className="w-3.5 h-3.5" />
              ) : (
                <Smartphone className="w-3.5 h-3.5" />
              )}
            </span>
            <span className="text-xs font-extrabold tracking-wide truncate">
              {isSharedLinkVisit
                ? 'शेयर लिंक खुली है — हम बड़नगर वाले ऐप इंस्टॉल करें'
                : 'बिना Play Store — सीधे फोन में ऐप चलाएं'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="बंद करें"
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content */}
        <div className="p-4 sm:p-5 space-y-4">
          {installSuccess ? (
            <div className="py-5 text-center space-y-2.5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                ऐप इंस्टॉल हो रहा है!
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                कुछ सेकंड में आपके डिवाइस की होम स्क्रीन पर <strong>हम बड़नगर वाले</strong> का ऐप आइकन जुड़ जाएगा।
              </p>
            </div>
          ) : (
            <>
              {/* App Identity Row */}
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-50 to-blue-50 border-2 border-orange-200 p-1.5 shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src="/pwa-192x192.png"
                    alt="हम बड़नगर वाले ऐप आइकन"
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h2
                    id="bn-mobile-install-title"
                    className="text-lg font-black text-slate-900 leading-snug"
                  >
                    ऐप इंस्टॉल करें
                  </h2>
                  <p className="text-xs font-semibold text-blue-800">
                    हम बड़नगर वाले — बड़नगर का अपना डिजिटल ऐप
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    {isSharedLinkVisit
                      ? 'यह शेयर किया गया पेज ऐप में और तेज़ी से खुलेगा। बिना Play Store के 1 क्लिक में इंस्टॉल करें।'
                      : 'दुकानें, डॉक्टर, बस-ट्रेन, मंडी भाव व खबरें सीधे फोन के होम स्क्रीन से 1 क्लिक में खोलें।'}
                  </p>
                </div>
              </div>

              {/* 3 Compact Benefits */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-blue-50 border border-blue-100 p-2 text-center">
                  <Zap className="w-4 h-4 text-blue-700 mx-auto mb-1" />
                  <div className="text-[11px] font-bold text-slate-800 leading-tight">तुरंत खुलेगा</div>
                </div>
                <div className="rounded-xl bg-orange-50 border border-orange-100 p-2 text-center">
                  <Sparkles className="w-4 h-4 text-orange-600 mx-auto mb-1" />
                  <div className="text-[11px] font-bold text-slate-800 leading-tight">मुफ्त व हल्का</div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2 text-center">
                  <Wifi className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                  <div className="text-[11px] font-bold text-slate-800 leading-tight">कम नेटवर्क में चले</div>
                </div>
              </div>

              {/* Platform-Aware Action Area */}
              {isInAppBrowser && isAndroid ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed">
                    आप अभी WhatsApp / Facebook के अंदर हैं। 1-क्लिक ऐप इंस्टॉल करने के लिए नीचे क्लिक करके <strong>Chrome</strong> में खोलें:
                  </div>
                  <a
                    href={getAndroidChromeIntentUrl()}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Chrome में खोलें व ऐप इंस्टॉल करें</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handlePrimaryInstall}
                    disabled={isInstalling}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-red-600 hover:from-orange-600 hover:to-red-700 disabled:opacity-70 text-white font-extrabold text-sm shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {isInstalling
                        ? 'इंस्टॉल शुरू हो रहा है...'
                        : isInstallable && !isInIframe
                          ? 'अभी ऐप इंस्टॉल करें (1-क्लिक)'
                          : isIOS
                            ? 'iPhone में ऐप जोड़ें (आसान तरीका)'
                            : isDesktopBrowser
                              ? 'ऐप इंस्टॉल करें (कंप्यूटर / ब्राउज़र में)'
                              : 'ऐप इंस्टॉल करें (होम स्क्रीन पर जोड़ें)'}
                    </span>
                  </button>

                  {showManualSteps && (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5 text-xs text-slate-800">
                      {isIOS ? (
                        <>
                          <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                            <Share className="w-4 h-4 text-blue-700" />
                            <span>
                              {isIOSSafari
                                ? 'Safari में होम स्क्रीन पर जोड़ने के 3 कदम:'
                                : isIOSChrome
                                  ? 'iPhone Chrome / Safari में जोड़ने का तरीका:'
                                  : 'iPhone में ऐप इंस्टॉल करने के 3 कदम:'}
                            </span>
                          </div>
                          <ol className="space-y-1.5 list-decimal list-inside text-slate-700 leading-relaxed">
                            <li>
                              नीचे (या ऊपर) दिए <strong>Share (⬆️)</strong> बटन पर टैप करें।
                            </li>
                            <li>
                              सूची में नीचे जाकर <strong>“Add to Home Screen”</strong> चुनें।
                            </li>
                            <li>
                              ऊपर दाईं ओर <strong>“Add”</strong> दबाएं — ऐप आइकन फोन में जुड़ जाएगा।
                            </li>
                          </ol>
                        </>
                      ) : isDesktopBrowser ? (
                        <>
                          <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                            <MonitorSmartphone className="w-4 h-4 text-blue-700" />
                            <span>Chrome / Edge में ऐप इंस्टॉल करने के 2 कदम:</span>
                          </div>
                          <ol className="space-y-1.5 list-decimal list-inside text-slate-700 leading-relaxed">
                            <li>
                              ब्राउज़र के ऊपर एड्रेस बार में दाईं ओर दिखने वाले <strong>Install (⊕)</strong> आइकन पर क्लिक करें।
                            </li>
                            <li>
                              या ऊपर <strong>⋮ (मेनू) → Save and share / Apps → Install “हम बड़नगर वाले”</strong> चुनें।
                            </li>
                          </ol>
                        </>
                      ) : (
                        <>
                          <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                            <MoreVertical className="w-4 h-4 text-blue-700" />
                            <span>Android फोन में 2 सेकंड में ऐप इंस्टॉल करें:</span>
                          </div>
                          <ol className="space-y-1.5 list-decimal list-inside text-slate-700 leading-relaxed">
                            <li>
                              ब्राउज़र में सबसे ऊपर दाईं ओर <strong>⋮ (तीन बिंदु)</strong> पर क्लिक करें।
                            </li>
                            <li>
                              <strong>“Install app”</strong> या <strong>“Add to Home screen”</strong> चुनें और <strong>Install</strong> दबाएं।
                            </li>
                          </ol>
                        </>
                      )}

                      {(isInIframe || isInAppBrowser) && (
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="w-full py-2 px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedUrl ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>लिंक कॉपी हो गया — Chrome में खोलें</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>यह पेज लिंक कॉपी करें</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Secondary Dismiss Button */}
              <button
                type="button"
                onClick={handleDismiss}
                className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                अभी नहीं, वेबसाइट पर जारी रखें
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
