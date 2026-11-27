import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  collection,
  getDocs,
  getDocFromServer,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'hi';

export function validateEmailAddress(rawEmail: string): {
  valid: boolean;
  cleanEmail: string;
  message?: string;
} {
  const clean = String(rawEmail || '').trim().toLowerCase();
  if (!clean || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(clean)) {
    return {
      valid: false,
      cleanEmail: clean,
      message: 'कृपया अपनी मान्य ईमेल आईडी (जैसे name@gmail.com) दर्ज करें।',
    };
  }
  return { valid: true, cleanEmail: clean };
}

export async function signInWithGooglePopup(timeoutMs = 18000): Promise<{
  success: boolean;
  uid?: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  errorCode?: string;
  errorMessage?: string;
  hindiDiagnostic?: string;
}> {
  let unsubscribeAuth: (() => void) | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const previousUid = auth.currentUser?.uid || null;

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const popupPromise = signInWithPopup(auth, provider).then((res) => res.user);

    // Fallback recovery: if popup communication drops after auth succeeds (common in PWA/iframe/mobile WebViews),
    // catch the resulting Firebase auth state change or timeout cleanly so UI never hangs forever.
    let settleFromAuth: ((u: typeof auth.currentUser) => void) | null = null;
    let rejectFromTimeout: ((err: unknown) => void) | null = null;
    const authChangeOrTimeoutPromise = new Promise<typeof auth.currentUser>((resolve, reject) => {
      settleFromAuth = resolve;
      rejectFromTimeout = reject;
    });

    let settled = false;
    unsubscribeAuth = onAuthStateChanged(auth, (fbUser) => {
      if (settled || !fbUser?.email) return;
      if (fbUser.uid !== previousUid) {
        settled = true;
        settleFromAuth?.(fbUser);
      }
    });

    timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (auth.currentUser?.email && auth.currentUser.uid !== previousUid) {
        settleFromAuth?.(auth.currentUser);
        return;
      }
      const timeoutErr: any = new Error('Google sign-in popup timed out');
      timeoutErr.code = 'auth/popup-timeout';
      rejectFromTimeout?.(timeoutErr);
    }, timeoutMs);

    const user = await Promise.race([popupPromise, authChangeOrTimeoutPromise]);
    if (!user || !user.email) {
      throw Object.assign(new Error('No Google email returned'), { code: 'auth/no-email' });
    }
    return {
      success: true,
      uid: user.uid,
      email: (user.email || '').trim().toLowerCase(),
      displayName: (user.displayName || '').trim(),
      photoURL: user.photoURL || undefined,
    };
  } catch (err: any) {
    // One last check: if popup threw cancelled/closed/network error right after Firebase saved auth.currentUser
    if (
      auth.currentUser?.email &&
      auth.currentUser.uid !== previousUid &&
      (err?.code === 'auth/popup-timeout' || err?.code === 'auth/cancelled-popup-request')
    ) {
      return {
        success: true,
        uid: auth.currentUser.uid,
        email: (auth.currentUser.email || '').trim().toLowerCase(),
        displayName: (auth.currentUser.displayName || '').trim(),
        photoURL: auth.currentUser.photoURL || undefined,
      };
    }

    const code = err?.code || '';
    const msg = err?.message || '';
    console.warn('[Firebase Google Auth] Error:', code, msg);
    let hindiDiagnostic =
      'Google साइन-इन पॉपअप पूरा नहीं हो सका। कृपया पुनः प्रयास करें अथवा नीचे "ईमेल OTP से साइन अप करें" विकल्प का उपयोग करें।';
    if (code === 'auth/popup-closed-by-user') {
      hindiDiagnostic =
        'Google साइन-इन पॉपअप बंद हो गया था। कृपया पुनः "Continue with Google" दबाएं अथवा नीचे ईमेल OTP से सीधे साइन अप करें।';
    } else if (code === 'auth/popup-blocked') {
      hindiDiagnostic =
        'ब्राउज़र ने Google पॉपअप ब्लॉक कर दिया है। कृपया पॉपअप की अनुमति दें अथवा नीचे दिए गए ईमेल OTP विकल्प से सीधे साइन अप करें।';
    } else if (code === 'auth/popup-timeout') {
      hindiDiagnostic =
        'Google पॉपअप खुलने/जुड़ने में अधिक समय लग रहा है (मोबाइल ब्राउज़र या पॉपअप अवरोध के कारण)। आप तुरंत नीचे ईमेल OTP विकल्प से साइन अप कर सकते हैं।';
    } else if (code === 'auth/unauthorized-domain') {
      hindiDiagnostic = `वर्तमान डोमेन (${window.location.hostname}) Google पॉपअप के लिए अधिकृत नहीं है। कृपया नीचे दिए गए ईमेल OTP विकल्प से तुरंत साइन अप करें।`;
    } else if (code === 'auth/operation-not-supported-in-this-environment') {
      hindiDiagnostic =
        'इस ब्राउज़र/ऐप व्यू में Google पॉपअप समर्थित नहीं है। कृपया नीचे ईमेल OTP विकल्प से तुरंत साइन अप करें।';
    }
    return {
      success: false,
      errorCode: code,
      errorMessage: msg,
      hindiDiagnostic,
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (typeof unsubscribeAuth === 'function') {
      try {
        unsubscribeAuth();
      } catch {}
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;
let activeConfirmationResult: ConfirmationResult | null = null;

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId || 'mimetic-inn-zf38q';

/**
 * Strict Indian 10-digit mobile number validation to reject fake, dummy, repetitive, or invalid numbers.
 */
export function validateIndianMobileNumber(rawMobile: string): {
  valid: boolean;
  cleanMobile: string;
  message?: string;
} {
  const clean = String(rawMobile || '').replace(/\D/g, '');
  if (clean.length !== 10 || !/^[6-9]\d{9}$/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'कृपया 10-अंकों का वास्तविक भारतीय मोबाइल नंबर (6, 7, 8 या 9 से शुरू होने वाला) दर्ज करें।',
    };
  }

  // Reject numbers with 6 or more identical consecutive digits (e.g. 9999999999, 9888888888, 9000000000)
  if (/(\d)\1{5,}/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य या काल्पनिक प्रतीत होता है। कृपया अपना वास्तविक चालू मोबाइल नंबर दर्ज करें।',
    };
  }

  // Reject numbers with fewer than 3 distinct digits across all 10 digits (e.g. 9898989898, 9090909090)
  const uniqueDigits = new Set(clean.split('')).size;
  if (uniqueDigits < 3) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य या गलत प्रतीत होता है। कृपया अपना सही 10-अंकीय मोबाइल नंबर दर्ज करें।',
    };
  }

  // Reject repeating 2-digit pairs 4+ times (e.g. 9898989812, 9191919191)
  if (/(\d{2})\1{3,}/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर अमान्य पैटर्न का है। कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें।',
    };
  }

  // Reject obvious sequential numbers
  const sequentialPatterns = [
    '9876543210',
    '8765432109',
    '7654321098',
    '6543210987',
    '6789012345',
    '7890123456',
    '8901234567',
    '9012345678',
    '9123456789',
    '8123456789',
    '7123456789',
    '6123456789',
  ];
  if (sequentialPatterns.includes(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'क्रमिक (Sequential) या काल्पनिक मोबाइल नंबर मान्य नहीं है। कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें।',
    };
  }

  // Reject numbers starting with 6000, 7000, 8000, 90000 or ending with 00000
  if (/^[6-9]0000/.test(clean) || /00000$/.test(clean)) {
    return {
      valid: false,
      cleanMobile: clean,
      message:
        'यह मोबाइल नंबर सक्रिय भारतीय टेलीकॉम नंबर नहीं है। कृपया सही मोबाइल नंबर दर्ज करें।',
    };
  }

  return { valid: true, cleanMobile: clean };
}

export function clearFirebaseRecaptcha() {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {}
    activeRecaptchaVerifier = null;
  }
}

export async function sendFirebasePhoneOtp(
  cleanMobile10Digit: string,
  recaptchaContainerId: string
): Promise<{
  success: boolean;
  usedFirebaseSms: boolean;
  errorCode?: string;
  errorMessage?: string;
  hindiDiagnostic?: string;
}> {
  const validation = validateIndianMobileNumber(cleanMobile10Digit);
  if (!validation.valid) {
    return {
      success: false,
      usedFirebaseSms: false,
      errorCode: 'auth/invalid-phone-number',
      errorMessage: validation.message,
      hindiDiagnostic: validation.message,
    };
  }

  try {
    clearFirebaseRecaptcha();

    const containerEl = document.getElementById(recaptchaContainerId);
    if (containerEl) {
      containerEl.innerHTML = '';
    }

    activeRecaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
    });

    const phoneNumberE164 = `+91${validation.cleanMobile}`;
    const confirmation = await signInWithPhoneNumber(
      auth,
      phoneNumberE164,
      activeRecaptchaVerifier
    );
    activeConfirmationResult = confirmation;

    return {
      success: true,
      usedFirebaseSms: true,
    };
  } catch (err: any) {
    clearFirebaseRecaptcha();
    const code = err?.code || '';
    const msg = err?.message || '';
    console.warn('[Firebase Phone Auth] SMS Dispatch Error:', code, msg);

    let hindiDiagnostic =
      'मोबाइल पर वास्तविक SMS भेजने में तकनीकी समस्या आई। कृपया नीचे दिए गए SMS/Firebase सेटअप की जाँच करें।';

    if (code === 'auth/invalid-phone-number') {
      hindiDiagnostic =
        'यह मोबाइल नंबर अमान्य है। कृपया 10-अंकों का सही और चालू मोबाइल नंबर दर्ज करें।';
    } else if (code === 'auth/operation-not-allowed') {
      hindiDiagnostic =
        `Firebase Console (प्रोजेक्ट: ${FIREBASE_PROJECT_ID}) में "Phone" (मोबाइल SMS) साइन-इन प्रोवाइडर अभी चालू (Enable) नहीं है या सेव नहीं किया गया है।`;
    } else if (code === 'auth/unauthorized-domain') {
      hindiDiagnostic =
        `वर्तमान डोमेन (${window.location.hostname}) को Firebase Console -> Authentication -> Settings -> Authorized domains में जोड़ना आवश्यक है।`;
    } else if (
      code === 'auth/billing-not-enabled' ||
      msg.toLowerCase().includes('billing')
    ) {
      hindiDiagnostic =
        'वास्तविक मोबाइल नंबर पर SMS भेजने के लिए Firebase में Blaze (Pay-as-you-go) प्लान या नीचे दिए गए SMS Gateway (Fast2SMS / 2Factor) की API Key आवश्यक है।';
    } else if (code === 'auth/too-many-requests' || code === 'auth/quota-exceeded') {
      hindiDiagnostic =
        'इस नंबर पर बहुत अधिक बार प्रयास किया गया है या दैनिक निःशुल्क SMS कोटा पूरा हो गया है। कृपया कुछ समय बाद प्रयास करें या SMS Gateway Key जोड़ें।';
    } else if (code === 'auth/captcha-check-failed' || code === 'auth/network-request-failed') {
      hindiDiagnostic =
        `reCAPTCHA या डोमेन सत्यापन विफल रहा (${window.location.hostname})। कृपया Firebase Console के Authorized Domains में इस डोमेन को जोड़ें या नीचे Fast2SMS API Key सेट करें।`;
    }

    return {
      success: false,
      usedFirebaseSms: false,
      errorCode: code,
      errorMessage: msg,
      hindiDiagnostic,
    };
  }
}

export async function verifyFirebasePhoneOtp(
  otpCode: string
): Promise<{
  verified: boolean;
  uid?: string;
  idToken?: string;
  errorMessage?: string;
}> {
  if (!activeConfirmationResult) {
    return { verified: false, errorMessage: 'NO_FIREBASE_CONFIRMATION' };
  }
  try {
    const credential = await activeConfirmationResult.confirm(otpCode.trim());
    const idToken = await credential.user.getIdToken();
    return {
      verified: true,
      uid: credential.user.uid,
      idToken,
    };
  } catch (err: any) {
    return {
      verified: false,
      errorMessage:
        err?.code === 'auth/invalid-verification-code'
          ? 'गलत OTP कोड! कृपया अपने मोबाइल के SMS इनबॉक्स में प्राप्त सही 6-अंकीय OTP दर्ज करें।'
          : err?.code === 'auth/code-expired'
          ? 'OTP की समय-सीमा समाप्त हो गई है। कृपया पुनः OTP भेजें।'
          : 'अमान्य OTP कोड। कृपया अपने मोबाइल पर प्राप्त सही OTP दर्ज करें।',
    };
  }
}

export async function saveVerifiedCitizenToFirestore(params: {
  uid: string;
  username: string;
  fullName: string;
  wardLocality: string;
}) {
  const path = `users/${params.uid}`;
  try {
    await setDoc(doc(db, 'users', params.uid), {
      uid: params.uid.slice(0, 128),
      username: params.username
        .replace(/[^a-zA-Z0-9_]/g, '')
        .slice(0, 25)
        .padEnd(3, '0'),
      fullName: params.fullName.trim().slice(0, 100),
      wardLocality: params.wardLocality.trim().slice(0, 120),
      isMobileVerified: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function isFirebaseSuperAdminSignedIn(): boolean {
  const email = (auth.currentUser?.email || '').trim().toLowerCase();
  return Boolean(
    auth.currentUser &&
      auth.currentUser.emailVerified &&
      email === 'hemantparmarrr@gmail.com'
  );
}

export interface CloudAdminSettingEntry {
  settingKey: string;
  payload: any;
  isCustomized: boolean;
  updatedAtMs: number;
  updatedBy: string;
}

export async function saveAdminSettingToFirestore(
  settingKey: string,
  payload: unknown,
  updatedBy = 'सुपर एडमिन',
  updatedAtMs = Date.now(),
  isCustomized = true
): Promise<boolean> {
  if (!isFirebaseSuperAdminSignedIn()) {
    return false;
  }
  const cleanKey = settingKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!cleanKey) return false;
  const serialized = JSON.stringify(payload);
  if (!serialized || serialized.length > 880000) {
    return false;
  }
  const path = `app_settings/${cleanKey}`;
  try {
    await setDoc(doc(db, 'app_settings', cleanKey), {
      settingKey: cleanKey,
      payloadJson: serialized,
      isCustomized: Boolean(isCustomized),
      updatedAtMs: Math.max(1, Math.floor(updatedAtMs)),
      updatedBy: String(updatedBy || 'सुपर एडमिन').trim().slice(0, 120) || 'सुपर एडमिन',
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged structured error via handleFirestoreError; avoid breaking offline/local saves
    }
    return false;
  }
}

export async function loadAllAdminSettingsFromFirestore(): Promise<
  Record<string, CloudAdminSettingEntry>
> {
  const result: Record<string, CloudAdminSettingEntry> = {};
  const path = 'app_settings';
  try {
    const snap = await getDocs(collection(db, path));
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data || typeof data.payloadJson !== 'string') return;
      try {
        const parsed = JSON.parse(data.payloadJson);
        result[docSnap.id] = {
          settingKey: String(data.settingKey || docSnap.id),
          payload: parsed,
          isCustomized: Boolean(data.isCustomized),
          updatedAtMs: Number(data.updatedAtMs || 0),
          updatedBy: String(data.updatedBy || 'सुपर एडमिन'),
        };
      } catch {}
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Non-fatal if offline or rules not yet deployed
    }
  }
  return result;
}
