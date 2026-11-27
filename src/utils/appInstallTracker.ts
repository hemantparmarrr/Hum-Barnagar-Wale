import { AppInstallRecord } from '../types';

const DEVICE_ID_STORAGE_KEY = 'bn_device_install_id';
const INSTALLED_FLAG_KEY = 'bn_pwa_installed_confirmed';
const SESSION_PING_KEY = 'bn_install_session_pinged';
const LAST_USER_PING_KEY = 'bn_install_last_user_sig';

export function getOrCreateInstallDeviceId(): string {
  if (typeof window === 'undefined') return 'dev-server';
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    const newId = `dev_${randomPart}`.slice(0, 64);
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, newId);
    return newId;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function isRunningAsInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const standaloneMatch =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
      window.matchMedia?.('(display-mode: minimal-ui)')?.matches;
    const iosStandalone =
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const androidTwa =
      typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
    return Boolean(standaloneMatch || iosStandalone || androidTwa);
  } catch {
    return false;
  }
}

export function isDeviceMarkedInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(INSTALLED_FLAG_KEY) === 'true' || isRunningAsInstalledApp();
  } catch {
    return isRunningAsInstalledApp();
  }
}

export function detectDeviceMetadata(): {
  deviceType: AppInstallRecord['deviceType'];
  os: AppInstallRecord['os'];
  browser: string;
  deviceLabel: string;
  screenSize: string;
} {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'MOBILE',
      os: 'ANDROID',
      browser: 'Other',
      deviceLabel: 'मोबाइल डिवाइस',
      screenSize: '',
    };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const isIPad =
    /ipad/.test(uaLower) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isIPhone = /iphone|ipod/.test(uaLower);
  const isAndroid = /android/.test(uaLower);
  const isAndroidTablet = isAndroid && !/mobile/.test(uaLower);

  let os: AppInstallRecord['os'] = 'OTHER';
  if (isAndroid) os = 'ANDROID';
  else if (isIPhone || isIPad) os = 'IOS';
  else if (/windows/.test(uaLower)) os = 'WINDOWS';
  else if (/mac os x|macintosh/.test(uaLower)) os = 'MACOS';
  else if (/linux/.test(uaLower)) os = 'LINUX';

  let deviceType: AppInstallRecord['deviceType'] = 'DESKTOP';
  if (isIPad || isAndroidTablet || /tablet|playbook|silk/.test(uaLower)) {
    deviceType = 'TABLET';
  } else if (
    isAndroid ||
    isIPhone ||
    /mobile|webos|blackberry|iemobile|opera mini/.test(uaLower)
  ) {
    deviceType = 'MOBILE';
  }

  let browser = 'Browser';
  if (/samsungbrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/edg/i.test(ua)) browser = 'Edge';
  else if (/opr|opera/i.test(ua)) browser = 'Opera';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/crios|chrome/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua)) browser = 'Safari';

  // Extract clean Android model if present in UA (e.g., "; SM-A546E Build/")
  let deviceLabel = 'डेस्कटॉप / कंप्यूटर';
  if (os === 'IOS') {
    deviceLabel = isIPad ? 'iPad (iOS)' : 'iPhone (iOS)';
  } else if (os === 'ANDROID') {
    const modelMatch = ua.match(/Android\s[\d.]+;\s*([^;)]+?)(?:\sBuild\/|\))/i);
    const rawModel = modelMatch?.[1]?.trim();
    if (
      rawModel &&
      rawModel.length >= 2 &&
      rawModel.length <= 40 &&
      !/^k$/i.test(rawModel) &&
      !/^mobile$/i.test(rawModel)
    ) {
      deviceLabel = `Android (${rawModel})`;
    } else {
      deviceLabel = deviceType === 'TABLET' ? 'Android टैबलेट' : 'Android मोबाइल';
    }
  } else if (os === 'WINDOWS') {
    deviceLabel = 'Windows कंप्यूटर';
  } else if (os === 'MACOS') {
    deviceLabel = 'Mac कंप्यूटर';
  } else if (os === 'LINUX') {
    deviceLabel = 'Linux सिस्टम';
  }

  const screenSize =
    window.screen && window.screen.width && window.screen.height
      ? `${window.screen.width}x${window.screen.height}`
      : '';

  return { deviceType, os, browser, deviceLabel, screenSize };
}

export async function reportAppInstallation(options?: {
  installSource?: AppInstallRecord['installSource'];
  force?: boolean;
  user?: {
    id?: string;
    fullName?: string;
    mobile?: string;
    wardLocality?: string;
  } | null;
}): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const isStandalone = isRunningAsInstalledApp();
  const source: AppInstallRecord['installSource'] =
    options?.installSource ||
    (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')
      ? 'ANDROID_TWA'
      : isStandalone
      ? 'STANDALONE_LAUNCH'
      : 'PWA_PROMPT');

  // Persist confirmed install flag on device
  try {
    localStorage.setItem(INSTALLED_FLAG_KEY, 'true');
  } catch {}

  const userSig = options?.user
    ? `${options.user.id || ''}|${options.user.mobile || ''}|${options.user.fullName || ''}`
    : '';

  let isNewSession = false;
  try {
    const alreadyPingedSession = sessionStorage.getItem(SESSION_PING_KEY) === '1';
    const lastUserSig = sessionStorage.getItem(LAST_USER_PING_KEY) || '';
    if (!options?.force && alreadyPingedSession && userSig === lastUserSig) {
      return true;
    }
    isNewSession = !alreadyPingedSession;
    sessionStorage.setItem(SESSION_PING_KEY, '1');
    sessionStorage.setItem(LAST_USER_PING_KEY, userSig);
  } catch {
    isNewSession = true;
  }

  const deviceId = getOrCreateInstallDeviceId();
  const meta = detectDeviceMetadata();

  try {
    const res = await fetch('/api/app-installs/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId,
        deviceType: meta.deviceType,
        os: meta.os,
        browser: meta.browser,
        deviceLabel: meta.deviceLabel,
        screenSize: meta.screenSize,
        installSource: source,
        isNewSession,
        userId: options?.user?.id || undefined,
        userName: options?.user?.fullName || undefined,
        userMobile: options?.user?.mobile || undefined,
        wardLocality: options?.user?.wardLocality || undefined,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function downloadAppInstallsExcelCsv(devices: AppInstallRecord[]) {
  const headers = [
    'क्र.सं.',
    'डिवाइस प्रकार',
    'ऑपरेटिंग सिस्टम (OS)',
    'डिवाइस / मॉडल',
    'ब्राउज़र',
    'इंस्टॉल माध्यम',
    'नागरिक का नाम',
    'मोबाइल नंबर',
    'वार्ड / मोहल्ला',
    'इंस्टॉल दिनांक व समय',
    'अंतिम सक्रिय समय',
    'कुल बार खोला गया',
    'डिवाइस ID',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const formatIst = (iso?: string) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('hi-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const sourceLabels: Record<string, string> = {
    PWA_PROMPT: '1-क्लिक ऐप इंस्टॉल',
    STANDALONE_LAUNCH: 'इंस्टॉल ऐप (होम स्क्रीन)',
    IOS_PROFILE: 'iOS सफारी प्रोफ़ाइल',
    ANDROID_TWA: 'Android ऐप',
  };

  const typeLabels: Record<string, string> = {
    MOBILE: 'मोबाइल',
    TABLET: 'टैबलेट',
    DESKTOP: 'डेस्कटॉप',
  };

  const rows = devices.map((d, idx) => [
    idx + 1,
    typeLabels[d.deviceType] || d.deviceType,
    d.os,
    d.deviceLabel,
    d.browser,
    sourceLabels[d.installSource] || d.installSource,
    d.userName || 'अतिथि (बिना लॉगिन)',
    d.userMobile ? `'${d.userMobile}` : '-',
    d.wardLocality || '-',
    formatIst(d.installedAt),
    formatIst(d.lastActiveAt),
    d.openCount || 1,
    d.deviceId,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStr = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Hum_Barnagar_Wale_Mobile_App_Installs_${todayStr}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
