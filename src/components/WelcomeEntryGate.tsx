import React, { useState } from 'react';
import {
  UserPlus,
  LogIn,
  ShieldCheck,
  User as UserIcon,
  MapPin,
  Lock,
  Droplet,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  Mail,
  Phone,
  Store,
  HeartHandshake,
  HelpCircle,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { User, BloodGroup, UserGender } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { BADNAGAR_WARDS } from '../data/seedData';
import {
  sendFirebasePhoneOtp,
  verifyFirebasePhoneOtp,
  saveVerifiedCitizenToFirestore,
  validateIndianMobileNumber,
  validateEmailAddress,
  signInWithGooglePopup,
} from '../firebase';

interface WelcomeEntryGateProps {
  onAuthSuccess: (user: User) => void;
  onOpenAdmin: () => void;
  initialIncompleteUser?: User | null;
  onOpenPublicView?: (section?: string) => void;
  onBrowseDirectoryWithoutLogin?: () => void;
  onBrowseSahyogWithoutLogin?: () => void;
  onBrowseLostFoundWithoutLogin?: () => void;
  viewMode?: 'mobile' | 'desktop';
  onToggleViewMode?: () => void;
}

async function fetchWithClientTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export const WelcomeEntryGate: React.FC<WelcomeEntryGateProps> = ({
  onAuthSuccess,
  initialIncompleteUser,
  onOpenPublicView,
  onBrowseDirectoryWithoutLogin,
  onBrowseSahyogWithoutLogin,
  onBrowseLostFoundWithoutLogin,
  viewMode = 'mobile',
  onToggleViewMode,
}) => {
  const [activeTab, setActiveTab] = useState<'SIGNUP' | 'SIGNIN' | 'FORGOT_PASSWORD' | 'GOOGLE_PROFILE_UPDATE'>(
    initialIncompleteUser ? 'GOOGLE_PROFILE_UPDATE' : 'SIGNUP'
  );
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [showEmailSignUpFallback, setShowEmailSignUpFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sign Up Form State (Mandatory: fullName, gender, wardLocality, mobile + Email OTP Verify)
  const [signUpForm, setSignUpForm] = useState({
    fullName: '',
    username: '',
    mobile: '',
    wardLocality: '',
    email: '',
    gender: '' as UserGender | '',
    bloodGroup: 'O+' as BloodGroup,
    password: '',
  });

  // Email OTP Verification State for Sign Up
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isGoogleVerified, setIsGoogleVerified] = useState(Boolean(initialIncompleteUser));
  const [verifiedFirebaseUid, setVerifiedFirebaseUid] = useState<string | null>(null);

  // Mandatory Profile Update State after Direct Google Login
  const [googleProfileForm, setGoogleProfileForm] = useState<{
    fullName: string;
    username: string;
    mobile: string;
    wardLocality: string;
    email: string;
    gender: UserGender | '';
    bloodGroup: BloodGroup | '';
    password: string;
  }>({
    fullName: initialIncompleteUser?.fullName || '',
    username: initialIncompleteUser?.username || '',
    mobile:
      initialIncompleteUser?.mobile && String(initialIncompleteUser.mobile).replace(/\D/g, '').length === 10
        ? String(initialIncompleteUser.mobile).replace(/\D/g, '')
        : '',
    wardLocality: initialIncompleteUser?.wardLocality || '',
    email: initialIncompleteUser?.email || '',
    gender: (initialIncompleteUser?.gender || '') as UserGender | '',
    bloodGroup: (initialIncompleteUser?.bloodGroup || '') as BloodGroup | '',
    password: initialIncompleteUser?.password || '',
  });

  // Sign In Form State
  const [signInMobile, setSignInMobile] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInOtp, setSignInOtp] = useState('');
  const [signInOtpSent, setSignInOtpSent] = useState(false);
  const [usingFirebaseSms, setUsingFirebaseSms] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // Forgot Password via Mail ID OTP State
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotOtpVerified, setForgotOtpVerified] = useState(false);
  const [verifyingForgotOtp, setVerifyingForgotOtp] = useState(false);
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // Complete registration & save permanently to Admin Excel Register
  const executeRegistration = async (params: {
    fullName: string;
    mobile: string;
    wardLocality: string;
    email: string;
    username?: string;
    gender: UserGender;
    bloodGroup?: BloodGroup;
    password?: string;
    googleAuth?: boolean;
    firebaseUid?: string | null;
  }) => {
    const mobileCheck = validateIndianMobileNumber(params.mobile);
    if (!mobileCheck.valid) {
      throw new Error(mobileCheck.message || 'कृपया मान्य 10-अंकों का मोबाइल नंबर दर्ज करें।');
    }
    const cleanMobile = mobileCheck.cleanMobile;

    const cleanUsername = (params.username || '').trim().replace(/^@+/, '').toLowerCase();
    if (cleanUsername && !/^[a-zA-Z0-9_]{3,25}$/.test(cleanUsername)) {
      throw new Error('यूजर ID में केवल 3 से 25 अंग्रेजी अक्षर, अंक अथवा अंडरस्कोर (_) होने चाहिए।');
    }

    const clientSheetUrl =
      localStorage.getItem('bn_google_sheet_url') ||
      (import.meta as any).env?.VITE_GOOGLE_SHEET_WEBAPP_URL ||
      '';

    const res = await fetchWithClientTimeout(
      '/api/auth/signup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: params.fullName.trim(),
          mobile: cleanMobile,
          wardLocality: params.wardLocality.trim(),
          email: params.email.trim().toLowerCase(),
          username: cleanUsername || undefined,
          gender: params.gender,
          bloodGroup: params.gender === 'FEMALE' ? undefined : (params.bloodGroup || 'O+'),
          password: params.password && params.password.trim().length >= 4 ? params.password.trim() : cleanMobile.slice(-4),
          emailVerified: true,
          googleAuth: Boolean(params.googleAuth),
          firebaseUid: params.firebaseUid || undefined,
          sheetWebhookUrl: clientSheetUrl || undefined,
        }),
      },
      10000
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.user) {
      throw new Error(
        data.message || 'पंजीकरण करने में त्रुटि हुई अथवा यह मोबाइल/ईमेल पहले से पंजीकृत है।'
      );
    }

    const verifiedUser: User = data.user;

    // Save permanently to registered users list in localStorage immediately
    try {
      const existingUsers: User[] = JSON.parse(
        localStorage.getItem('bn_registered_users') || '[]'
      );
      const updated = [
        ...existingUsers.filter((u) => String(u.mobile || '').replace(/\D/g, '') !== cleanMobile),
        verifiedUser,
      ];
      localStorage.setItem('bn_registered_users', JSON.stringify(updated));
    } catch {}

    // Direct client sync to Google Sheet Web App in background (if configured)
    if (clientSheetUrl) {
      try {
        fetch(clientSheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            ...params,
            mobile: cleanMobile,
            username: verifiedUser.username,
            id: verifiedUser.id,
            entryType: 'CITIZEN',
            source: params.googleAuth
              ? 'Hum Barnagar Wale (Google Sign-Up)'
              : 'Hum Barnagar Wale (Email OTP Verified Sign-Up)',
            timestamp: new Date().toISOString(),
          }),
        }).catch(() => {});
      } catch {}
    }

    // Save to Firestore in background if authenticated via Firebase
    if (params.firebaseUid) {
      saveVerifiedCitizenToFirestore({
        uid: params.firebaseUid,
        username: verifiedUser.username || cleanUsername || `nagrik_${cleanMobile.slice(-4)}`,
        fullName: verifiedUser.fullName,
        wardLocality: verifiedUser.wardLocality,
      }).catch(() => {});
    }

    onAuthSuccess(verifiedUser);
  };

  // Step 1 of Email Verification: Send 6-Digit OTP to Email Inbox
  const handleSendEmailOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const emailCheck = validateEmailAddress(signUpForm.email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.message || 'कृपया अपनी मान्य ईमेल आईडी (जैसे name@gmail.com) दर्ज करें।');
      return;
    }

    setSendingEmailOtp(true);
    setIsEmailVerified(false);
    try {
      const clientSheetUrl =
        localStorage.getItem('bn_google_sheet_url') ||
        (import.meta as any).env?.VITE_GOOGLE_SHEET_WEBAPP_URL ||
        '';
      const res = await fetchWithClientTimeout(
        '/api/auth/email/send-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailCheck.cleanEmail,
            sheetWebhookUrl: clientSheetUrl || undefined,
          }),
        },
        8000
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'ईमेल इनबॉक्स में OTP भेजने में त्रुटि हुई।');
        return;
      }
      setSignUpForm((prev) => ({ ...prev, email: emailCheck.cleanEmail }));
      setEmailOtpSent(true);
      setEmailOtpInput('');
      setSuccessMsg(
        data.message ||
          `आपकी ईमेल आईडी (${emailCheck.cleanEmail}) के इनबॉक्स (Mail Inbox) में 6-अंकीय सत्यापन OTP भेज दिया गया है। कृपया अपना ईमेल इनबॉक्स चेक करें और OTP दर्ज करें।`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setSendingEmailOtp(false);
    }
  };

  // Step 2 of Email Verification: Verify 6-Digit Email OTP
  const handleVerifyEmailOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const emailCheck = validateEmailAddress(signUpForm.email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.message || 'कृपया अपनी मान्य ईमेल आईडी दर्ज करें।');
      return;
    }

    const cleanOtp = emailOtpInput.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg('कृपया ईमेल इनबॉक्स में प्राप्त 6-अंकों का OTP कोड दर्ज करें।');
      return;
    }

    setVerifyingEmailOtp(true);
    try {
      const res = await fetchWithClientTimeout(
        '/api/auth/email/verify-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailCheck.cleanEmail,
            otp: cleanOtp,
          }),
        },
        8000
      );
      const data = await res.json();
      if (!res.ok || !data.success || !data.verified) {
        setErrorMsg(data.message || 'गलत ईमेल OTP कोड! कृपया अपने मेल इनबॉक्स में प्राप्त सही 6-अंकीय OTP दर्ज करें।');
        return;
      }

      setIsEmailVerified(true);
      setEmailOtpSent(false);
      setSuccessMsg(
        data.message ||
          `ईमेल आईडी (${emailCheck.cleanEmail}) OTP द्वारा सफलतापूर्वक सत्यापित हो गई है! ✓`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  // Continue with Google -> Opens Mandatory Profile Update Screen after Google Login
  const handleContinueWithGoogle = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGoogleLoading(true);

    try {
      const googleRes = await signInWithGooglePopup(18000);
      if (!googleRes.success || !googleRes.email) {
        setErrorMsg(
          googleRes.hindiDiagnostic ||
            'Google से ईमेल प्राप्त नहीं हुआ। कृपया पुनः प्रयास करें अथवा नीचे दिए गए ईमेल OTP विकल्प से सीधे साइन अप करें।'
        );
        if (activeTab === 'SIGNUP') {
          setShowEmailSignUpFallback(true);
        }
        return;
      }

      const googleEmail = googleRes.email;
      const googleName = googleRes.displayName || '';
      const googleUid = googleRes.uid || null;

      // Check with backend if this Google user has any saved profile details
      const checkRes = await fetchWithClientTimeout(
        '/api/auth/google-check',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: googleEmail,
            displayName: googleName,
            firebaseUid: googleUid,
          }),
        },
        8000
      );
      const checkData = await checkRes.json().catch(() => ({}));
      if (!checkRes.ok || checkData?.isBanned) {
        setErrorMsg(
          checkData?.message ||
            'आपकी यह यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है अथवा सत्यापन विफल रहा।'
        );
        return;
      }

      const existingUser: User | null = checkData?.user || null;
      const existingCleanMob = String(existingUser?.mobile || '').replace(/\D/g, '');
      const hasRealCompleteMobile =
        existingCleanMob.length === 10 && !/^99999000\d{2}$/.test(existingCleanMob);

      // Fast direct entry when signing in with an already-complete non-placeholder Google account
      if (
        activeTab === 'SIGNIN' &&
        existingUser &&
        existingUser.fullName?.trim() &&
        existingUser.wardLocality?.trim() &&
        hasRealCompleteMobile &&
        (existingUser.gender === 'MALE' ||
          existingUser.gender === 'FEMALE' ||
          existingUser.gender === 'OTHER')
      ) {
        const directUser: User =
          String(existingUser.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
            ? { ...existingUser, role: 'SUPER_ADMIN' }
            : existingUser;
        onAuthSuccess(directUser);
        return;
      }

      const suggestedUsername =
        existingUser?.username ||
        googleEmail
          .split('@')[0]
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 20);

      setGoogleProfileForm({
        fullName: existingUser?.fullName || googleName || '',
        username: suggestedUsername,
        mobile: hasRealCompleteMobile ? existingCleanMob : '',
        wardLocality: existingUser?.wardLocality || '',
        email: googleEmail,
        gender: (existingUser?.gender as UserGender) || '',
        bloodGroup: (existingUser?.bloodGroup as BloodGroup) || '',
        password: existingUser?.password || '',
      });

      setIsEmailVerified(true);
      setIsGoogleVerified(true);
      setVerifiedFirebaseUid(googleUid);

      // Immediately open the mandatory Profile Update screen so the user fills all info before proceeding
      setActiveTab('GOOGLE_PROFILE_UPDATE');
      setSuccessMsg(
        `Google खाता (${googleEmail}) से लॉगिन सफल हुआ! आगे बढ़ने के लिए कृपया नीचे अपनी प्रोफाइल की सभी जानकारी भरें।`
      );
    } catch (err: any) {
      const msg =
        err?.name === 'AbortError'
          ? 'सर्वर से जवाब मिलने में समय लग रहा है। कृपया पुनः प्रयास करें अथवा नीचे ईमेल OTP से साइन अप करें।'
          : err?.message || 'Google से जुड़ने में त्रुटि हुई। कृपया पुनः प्रयास करें।';
      setErrorMsg(msg);
      if (activeTab === 'SIGNUP') {
        setShowEmailSignUpFallback(true);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // Handle Mandatory Google Profile Update Submission
  const handleCompleteGoogleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!googleProfileForm.fullName.trim()) {
      setErrorMsg('कृपया अपना पूरा नाम लिखें।');
      return;
    }

    if (!googleProfileForm.wardLocality.trim()) {
      setErrorMsg('कृपया अपना पता / क्षेत्र लिखें।');
      return;
    }

    const mobileCheck = validateIndianMobileNumber(googleProfileForm.mobile);
    if (!mobileCheck.valid) {
      setErrorMsg(mobileCheck.message || 'कृपया 10-अंकों का मान्य मोबाइल नंबर दर्ज करें।');
      return;
    }

    const cleanUsername = googleProfileForm.username.trim().replace(/^@+/, '').toLowerCase();
    if (!cleanUsername || !/^[a-zA-Z0-9_]{3,25}$/.test(cleanUsername)) {
      setErrorMsg('कृपया 3 से 25 अक्षरों की मान्य यूजर ID (@username) दर्ज करें।');
      return;
    }

    if (!googleProfileForm.gender) {
      setErrorMsg('कृपया लिंग (पुरुष / महिला / अन्य) का चयन करें।');
      return;
    }

    if (!googleProfileForm.password || googleProfileForm.password.trim().length < 4) {
      setErrorMsg('कृपया सुरक्षा हेतु कम से कम 4 अक्षरों का पासवर्ड बनाएं।');
      return;
    }

    setLoading(true);
    try {
      const clientSheetUrl =
        localStorage.getItem('bn_google_sheet_url') ||
        (import.meta as any).env?.VITE_GOOGLE_SHEET_WEBAPP_URL ||
        '';

      const res = await fetchWithClientTimeout(
        '/api/auth/google-profile-complete',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: googleProfileForm.fullName.trim(),
            mobile: mobileCheck.cleanMobile,
            wardLocality: googleProfileForm.wardLocality.trim(),
            email: googleProfileForm.email.trim().toLowerCase(),
            username: cleanUsername,
            gender: googleProfileForm.gender,
            bloodGroup:
              googleProfileForm.gender === 'FEMALE' ? undefined : googleProfileForm.bloodGroup,
            password: googleProfileForm.password.trim(),
            firebaseUid: verifiedFirebaseUid || undefined,
            sheetWebhookUrl: clientSheetUrl || undefined,
          }),
        },
        10000
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.user) {
        throw new Error(data.message || 'प्रोफाइल अपडेट करने में त्रुटि हुई।');
      }

      const verifiedUser: User =
        String(data.user.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
          ? { ...data.user, role: 'SUPER_ADMIN' }
          : data.user;

      try {
        const existingUsers: User[] = JSON.parse(
          localStorage.getItem('bn_registered_users') || '[]'
        );
        const updated = [
          ...existingUsers.filter((u) => String(u.mobile || '').replace(/\D/g, '') !== mobileCheck.cleanMobile),
          verifiedUser,
        ];
        localStorage.setItem('bn_registered_users', JSON.stringify(updated));
      } catch {}

      if (verifiedFirebaseUid) {
        saveVerifiedCitizenToFirestore({
          uid: verifiedFirebaseUid,
          username: verifiedUser.username || cleanUsername,
          fullName: verifiedUser.fullName,
          wardLocality: verifiedUser.wardLocality,
        }).catch(() => {});
      }

      onAuthSuccess(verifiedUser);
    } catch (err: any) {
      const msg =
        err?.name === 'AbortError'
          ? 'सर्वर से जवाब आने में अधिक समय लगा। कृपया पुनः "प्रोफाइल अपडेट करें" दबाएं।'
          : err?.message || 'प्रोफाइल अपडेट करने में त्रुटि हुई। कृपया पुनः प्रयास करें।';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  // Handle Sign Up Form Submit
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!signUpForm.fullName.trim()) {
      setErrorMsg('कृपया अपना पूरा नाम लिखें।');
      return;
    }

    if (!signUpForm.gender) {
      setErrorMsg('कृपया लिंग (पुरुष / महिला / अन्य) चुनें।');
      return;
    }

    const mobileCheck = validateIndianMobileNumber(signUpForm.mobile);
    if (!mobileCheck.valid) {
      setErrorMsg(mobileCheck.message || 'कृपया 10-अंकों का सही मोबाइल नंबर लिखें।');
      return;
    }

    if (!signUpForm.wardLocality || !signUpForm.wardLocality.trim()) {
      setErrorMsg('कृपया अपना पता / क्षेत्र लिखें।');
      return;
    }

    const emailCheck = validateEmailAddress(signUpForm.email);
    if (!emailCheck.valid) {
      setErrorMsg('कृपया अपनी मान्य ईमेल आईडी दर्ज करें अथवा "Continue with Google" पर क्लिक करें।');
      return;
    }

    if (!isEmailVerified) {
      setErrorMsg(
        'साइन अप करने से पहले कृपया अपनी ईमेल आईडी पर OTP भेजकर ईमेल वेरीफाई करें, अथवा ऊपर "Continue with Google" पर क्लिक करें।'
      );
      return;
    }

    if (!signUpForm.username || !signUpForm.username.trim()) {
      setErrorMsg('कृपया अपनी यूजर ID (@पहचान) दर्ज करें।');
      return;
    }

    if (!signUpForm.password || signUpForm.password.trim().length < 4) {
      setErrorMsg('कृपया सुरक्षा हेतु कम से कम 4 अक्षरों का पासवर्ड बनाएं।');
      return;
    }

    setLoading(true);
    try {
      await executeRegistration({
        fullName: signUpForm.fullName,
        mobile: mobileCheck.cleanMobile,
        wardLocality: signUpForm.wardLocality,
        email: emailCheck.cleanEmail,
        username: signUpForm.username,
        gender: signUpForm.gender,
        bloodGroup: signUpForm.gender === 'FEMALE' ? undefined : signUpForm.bloodGroup,
        password: signUpForm.password,
        googleAuth: isGoogleVerified,
        firebaseUid: verifiedFirebaseUid,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'पंजीकरण करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setLoading(false);
    }
  };

  // Send OTP for Sign In (Optional for existing users)
  const handleSendSignInOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const mobileValidation = validateIndianMobileNumber(signInMobile);
    if (!mobileValidation.valid) {
      setErrorMsg(
        mobileValidation.message || 'कृपया OTP लॉगिन हेतु 10-अंकों का मान्य पंजीकृत मोबाइल नंबर दर्ज करें।'
      );
      return;
    }
    const cleanMobile = mobileValidation.cleanMobile;

    setSendingOtp(true);
    setUsingFirebaseSms(false);
    setSignInOtpSent(false);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: cleanMobile, purpose: 'SIGNIN' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'यह मोबाइल नंबर पंजीकृत नहीं है अथवा OTP भेजने में त्रुटि हुई।');
        return;
      }

      if (data.smsDelivered === true) {
        setSignInOtpSent(true);
        setSuccessMsg(
          `लॉगिन OTP आपके पंजीकृत मोबाइल नंबर +91 ${cleanMobile} के SMS इनबॉक्स पर भेज दिया गया है।`
        );
        return;
      }

      const fbResult = await sendFirebasePhoneOtp(cleanMobile, 'firebase-recaptcha-entry');
      if (fbResult.usedFirebaseSms) {
        setUsingFirebaseSms(true);
        setSignInOtpSent(true);
        setSuccessMsg(
          `लॉगिन OTP आपके पंजीकृत मोबाइल नंबर +91 ${cleanMobile} के SMS इनबॉक्स पर भेज दिया गया है।`
        );
      } else {
        setErrorMsg(
          'मोबाइल SMS उपलब्ध नहीं है। कृपया पासवर्ड से अथवा ऊपर "Continue with Google" से साइन इन करें।'
        );
      }
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setSendingOtp(false);
    }
  };

  // Handle Sign In Submission
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const queryId = signInMobile.trim();
      if (!queryId) {
        throw new Error('कृपया यूजर ID, ईमेल अथवा 10-अंकों का मोबाइल नंबर दर्ज करें');
      }

      let firebaseVerifiedOtp = false;
      if (useOtpLogin) {
        if (!signInOtp || signInOtp.length !== 6) {
          throw new Error('कृपया मोबाइल के SMS में प्राप्त 6-अंकों का OTP दर्ज करें');
        }
        if (usingFirebaseSms) {
          const fbVerify = await verifyFirebasePhoneOtp(signInOtp);
          if (!fbVerify.verified) {
            throw new Error(
              fbVerify.errorMessage ||
                'गलत OTP कोड! कृपया अपने मोबाइल पर प्राप्त सही 6-अंकीय OTP दर्ज करें।'
            );
          }
          firebaseVerifiedOtp = true;
        }
      } else {
        if (!signInPassword) {
          throw new Error('कृपया अपना पासवर्ड दर्ज करें');
        }
      }

      // Check pre-configured admin accounts directly for instant response
      const cleanQ = queryId.replace(/^@+/, '').toLowerCase();
      if (
        !useOtpLogin &&
        (cleanQ === 'humbarnagarwale' || cleanQ === 'admin_badnagar') &&
        signInPassword === 'Badnagar@2026'
      ) {
        const adminUser: User = {
          id: 'adm-super-1',
          fullName: 'हम बड़नगर वाले',
          username: 'humbarnagarwale',
          mobile: '9999900001',
          wardLocality: 'बड़नगर',
          role: 'SUPER_ADMIN',
          isMobileVerified: true,
          isVerified: true,
          createdAt: '2026-01-01T00:00:00Z',
        };
        onAuthSuccess(adminUser);
        return;
      }
      if (!useOtpLogin && cleanQ === 'prashasan_bng' && signInPassword === 'Prashasan@2026') {
        const nodalUser: User = {
          id: 'adm-nodal-2',
          fullName: 'प्रशासनिक नोडल अधिकारी',
          username: 'prashasan_bng',
          mobile: '9999900002',
          wardLocality: 'नगर पालिका परिषद बड़नगर',
          role: 'PUBLIC_GRIEVANCE_ADMIN',
          isMobileVerified: true,
          isVerified: true,
          createdAt: '2026-01-01T00:00:00Z',
        };
        onAuthSuccess(nodalUser);
        return;
      }
      if (!useOtpLogin && cleanQ === 'mandi_admin' && signInPassword === 'Mandi@2026') {
        const mandiUser: User = {
          id: 'adm-mandi-3',
          fullName: 'कृषि उपज मंडी व व्यापार प्रबंधक',
          username: 'mandi_admin',
          mobile: '9999900003',
          wardLocality: 'कृषि उपज मंडी बड़नगर',
          role: 'MAIN_ADMIN',
          isMobileVerified: true,
          isVerified: true,
          createdAt: '2026-01-01T00:00:00Z',
        };
        onAuthSuccess(mandiUser);
        return;
      }

      // Try server API
      let signedInUser: User | null = null;
      try {
        const res = await fetchWithClientTimeout(
          '/api/auth/signin',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              identifier: queryId,
              mobile: queryId,
              password: signInPassword,
              otp: useOtpLogin ? signInOtp : undefined,
              firebaseVerified: firebaseVerifiedOtp,
            }),
          },
          8000
        );

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            signedInUser = data.user;
          }
        } else {
          const errData = await res.json().catch(() => null);
          if (errData?.message) throw new Error(errData.message);
        }
      } catch (apiErr: any) {
        if (apiErr.message && !apiErr.message.includes('fetch')) {
          throw apiErr;
        }
      }

      if (!signedInUser && !useOtpLogin) {
        const registeredUsers: User[] = JSON.parse(
          localStorage.getItem('bn_registered_users') || '[]'
        );
        const matched = registeredUsers.find(
          (u) =>
            (u.mobile === queryId ||
              (u.username && u.username.toLowerCase() === cleanQ) ||
              (u.email && u.email.toLowerCase() === cleanQ)) &&
            (!(u as any).password || (u as any).password === signInPassword)
        );
        if (matched) {
          signedInUser =
            String(matched.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
              ? { ...matched, role: 'SUPER_ADMIN' }
              : matched;
        }
      }

      if (signedInUser) {
        onAuthSuccess(signedInUser);
      } else {
        throw new Error('खाता नहीं मिला अथवा पासवर्ड गलत है। कृपया पुनः प्रयास करें।');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'साइन इन करने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password - Step 1: Send 6-Digit OTP to Registered Mail ID
  const handleSendForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanId = forgotIdentifier.trim();
    if (!cleanId) {
      setErrorMsg('कृपया अपनी पंजीकृत ईमेल आईडी (Mail ID), यूजर ID अथवा मोबाइल नंबर दर्ज करें।');
      return;
    }

    setLoading(true);
    setForgotOtpVerified(false);
    try {
      const clientSheetUrl =
        localStorage.getItem('bn_google_sheet_url') ||
        (import.meta as any).env?.VITE_GOOGLE_SHEET_WEBAPP_URL ||
        '';
      const res = await fetchWithClientTimeout(
        '/api/auth/forgot-password/send-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: cleanId,
            sheetWebhookUrl: clientSheetUrl || undefined,
          }),
        },
        8000
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'इस ईमेल आईडी / यूजर ID से कोई खाता नहीं मिला।');
        return;
      }

      setForgotOtpSent(true);
      setForgotOtpVerified(false);
      setForgotOtpInput('');
      setForgotEmail(data.email || cleanId);
      setSuccessMsg(
        data.message ||
          `पासवर्ड बदलने हेतु 6-अंकीय OTP आपकी ईमेल आईडी (${data.email || cleanId}) के इनबॉक्स (Mail Inbox) में भेज दिया गया है। कृपया अपना ईमेल इनबॉक्स चेक करें और प्राप्त OTP दर्ज करें।`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password - Step 2: Verify 6-Digit Email OTP before unlocking New Password fields
  const handleVerifyForgotOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanOtp = forgotOtpInput.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg('कृपया ईमेल इनबॉक्स में प्राप्त 6-अंकों का OTP कोड दर्ज करें।');
      return;
    }

    setVerifyingForgotOtp(true);
    try {
      const res = await fetch('/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          email: forgotEmail.trim() || undefined,
          otp: cleanOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.verified) {
        setErrorMsg(data.message || 'गलत ईमेल OTP कोड! कृपया अपने मेल इनबॉक्स में प्राप्त सही 6-अंकीय OTP दर्ज करें।');
        return;
      }

      setForgotOtpVerified(true);
      setSuccessMsg(
        data.message ||
          'ईमेल OTP सफलतापूर्वक सत्यापित हो गया है! ✓ अब नीचे अपना नया पासवर्ड बनाएं।'
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setVerifyingForgotOtp(false);
    }
  };

  // Handle Forgot Password - Step 3: Change Password after Email OTP Verification
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanOtp = forgotOtpInput.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg('कृपया ईमेल पर प्राप्त 6-अंकों का OTP दर्ज करें।');
      return;
    }
    if (!forgotOtpVerified) {
      setErrorMsg('पासवर्ड बदलने से पहले कृपया ईमेल पर प्राप्त 6-अंकीय OTP को "OTP वेरीफाई करें" बटन दबाकर सत्यापित करें।');
      return;
    }
    if (!forgotNewPassword || forgotNewPassword.trim().length < 4) {
      setErrorMsg('कृपया कम से कम 4 अक्षरों का नया पासवर्ड दर्ज करें।');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg('नया पासवर्ड और पुष्टि पासवर्ड समान नहीं हैं।');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          email: forgotEmail.trim() || undefined,
          otp: cleanOtp,
          newPassword: forgotNewPassword.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg('आपका पासवर्ड सफलतापूर्वक बदल दिया गया है! अब आप नए पासवर्ड से प्रवेश कर रहे हैं...');
        if (data.user) {
          // Update localStorage & Admin permanent Excel registry with new password
          try {
            const existingUsers: User[] = JSON.parse(
              localStorage.getItem('bn_registered_users') || '[]'
            );
            const cleanM = String(data.user.mobile || '').replace(/\D/g, '');
            const updated = [
              ...existingUsers.filter((u) => String(u.mobile || '').replace(/\D/g, '') !== cleanM),
              data.user,
            ];
            localStorage.setItem('bn_registered_users', JSON.stringify(updated));
            fetch('/api/users/sync-permanent', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ users: updated }),
            }).catch(() => {});
          } catch {}

          setTimeout(() => {
            onAuthSuccess(data.user);
          }, 600);
        } else {
          setActiveTab('SIGNIN');
          setSignInMobile(forgotIdentifier.trim());
          setSignInPassword(forgotNewPassword);
        }
      } else {
        setErrorMsg(data.message || 'पासवर्ड बदलने में त्रुटि हुई।');
      }
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Background Subtle Ambience */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#0f172a] opacity-95"></div>
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Form Centerpiece */}
      <div className="relative z-10 max-w-xl w-full mx-auto p-4 sm:p-6 my-auto">
        {onToggleViewMode && (
          <div className="flex justify-end mb-3">
            <button
              type="button"
              onClick={onToggleViewMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold backdrop-blur-sm transition cursor-pointer"
            >
              {viewMode === 'mobile' ? (
                <>
                  <Monitor className="w-3.5 h-3.5 text-amber-300" />
                  <span>डेस्कटॉप व्यू में खोलें</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-amber-300" />
                  <span>मोबाइल व्यू में खोलें</span>
                </>
              )}
            </button>
          </div>
        )}
        {/* App Identity Banner */}
        <div className="text-center mb-6 space-y-2">
          <div className="inline-flex items-center justify-center mb-2">
            <img
              src="/emblem-256.png"
              alt="Hum Barnagar Wale Logo"
              decoding="async"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover shadow-2xl border-4 border-amber-400 shadow-orange-500/30 hover:scale-105 transition-transform"
            />
          </div>

          <div className="flex items-center justify-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold tracking-wide">
              बड़नगर वाले सामाजिक संस्था द्वारा संचालित
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Hum Barnagar Wale
          </h1>
          <p className="text-lg font-bold text-orange-400">
            हम बड़नगर वाले
          </p>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            &quot;अपना बड़नगर, अपना परिवार — सेवा, सहयोग और समाधान&quot;
          </p>
          <div className="pt-2 flex justify-center">
            <PWAInstallButton variant="banner" />
          </div>
        </div>

        {/* Security & Profile Assurance Notice */}
        <div className="mb-5 rounded-2xl bg-blue-950/80 border border-blue-500/30 p-3.5 sm:p-4 text-xs text-blue-100 flex items-start gap-3 backdrop-blur-md shadow-sm">
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-white text-xs sm:text-sm">
              सुरक्षित नागरिक प्रवेश (Google से सीधा साइन अप व लॉगिन)
            </p>
            <p className="text-slate-300 leading-relaxed text-[11px] sm:text-xs">
              सीधे <strong>Continue with Google</strong> पर क्लिक कर नया नागरिक खाता बनाएं। Google लॉगिन के तुरंत बाद नाम, पता/क्षेत्र व मोबाइल नंबर भरकर ऐप में प्रवेश करें।
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* Tab Switcher (Hidden when completing mandatory Google Profile Update) */}
          {activeTab !== 'GOOGLE_PROFILE_UPDATE' ? (
            <div className="grid grid-cols-2 p-1.5 bg-slate-100 border-b border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('SIGNUP');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'SIGNUP'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>नया खाता बनाएं (Sign Up)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('SIGNIN');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'SIGNIN' || activeTab === 'FORGOT_PASSWORD'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>साइन इन करें (Sign In)</span>
              </button>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-[#1e3a8a] to-blue-800 px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <h3 className="text-sm font-black tracking-tight">
                    प्रोफाइल अपडेट करें (आवश्यक जानकारी भरें)
                  </h3>
                  <p className="text-[11px] text-blue-100">
                    आगे बढ़ने के लिए नीचे दी गई सभी जानकारी भरना अनिवार्य है
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-bold">
                Google लॉगिन सफल ✓
              </span>
            </div>
          )}

          <div className="p-5 sm:p-6">
            <div id="firebase-recaptcha-entry" />

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* MANDATORY PROFILE UPDATE SCREEN AFTER DIRECT GOOGLE LOGIN */}
            {activeTab === 'GOOGLE_PROFILE_UPDATE' && (
              <form onSubmit={handleCompleteGoogleProfile} className="space-y-4">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-blue-700 shrink-0" />
                    <div className="truncate">
                      <p className="text-[10px] font-bold text-blue-600 uppercase">
                        सत्यापित Google ईमेल
                      </p>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {googleProfileForm.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('SIGNUP');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-[11px] font-bold text-blue-700 hover:underline shrink-0 cursor-pointer"
                  >
                    बदलें
                  </button>
                </div>

                {/* Mandatory 1: Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. आपका पूरा नाम (Full Name) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={googleProfileForm.fullName}
                      onChange={(e) =>
                        setGoogleProfileForm({ ...googleProfileForm, fullName: e.target.value })
                      }
                      placeholder="अपना पूरा नाम लिखें"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>

                {/* Mandatory 2: Address / Locality */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. अपना पूरा पता / क्षेत्र (Address) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      list="badnagar-wards-google-profile"
                      value={googleProfileForm.wardLocality}
                      onChange={(e) =>
                        setGoogleProfileForm({ ...googleProfileForm, wardLocality: e.target.value })
                      }
                      placeholder="अपना पता लिखें (मोहल्ला, कॉलोनी अथवा ग्राम)"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                    />
                    <datalist id="badnagar-wards-google-profile">
                      {BADNAGAR_WARDS.map((w) => (
                        <option key={w} value={w} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Mandatory 3: 10-Digit Mobile Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    3. 10-अंकों का मोबाइल नंबर (Mobile Number) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <span className="absolute left-8 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 font-mono">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={googleProfileForm.mobile}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setGoogleProfileForm({ ...googleProfileForm, mobile: val });
                        setErrorMsg(null);
                      }}
                      placeholder="अपना 10-अंकों का मोबाइल नंबर लिखें"
                      className="w-full pl-16 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono bg-white"
                    />
                  </div>
                </div>

                {/* Gender Selection (Male / Female / Other) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    लिंग चुनें (Male / Female / Other) <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setGoogleProfileForm({ ...googleProfileForm, gender: 'MALE' })
                      }
                      className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                        googleProfileForm.gender === 'MALE'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                      }`}
                    >
                      👨 पुरुष (Male)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGoogleProfileForm({
                          ...googleProfileForm,
                          gender: 'FEMALE',
                          bloodGroup: '',
                        })
                      }
                      className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                        googleProfileForm.gender === 'FEMALE'
                          ? 'bg-pink-600 text-white border-pink-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-pink-50'
                      }`}
                    >
                      👩 महिला (Female)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGoogleProfileForm({ ...googleProfileForm, gender: 'OTHER' })
                      }
                      className={`py-2.5 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                        googleProfileForm.gender === 'OTHER'
                          ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-purple-50'
                      }`}
                    >
                      🧑 अन्य (Other)
                    </button>
                  </div>
                  {googleProfileForm.gender === 'FEMALE' && (
                    <p className="mt-1.5 text-[11px] font-semibold text-pink-800 bg-pink-50 border border-pink-200 rounded-xl px-3 py-2">
                      महिला सदस्यों की निजता व सुरक्षा हेतु रक्त की जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाती है।
                    </p>
                  )}
                </div>

                {/* 4, 5 & 6: Blood Group (Males only), Unique User ID and Password */}
                <div className={`grid grid-cols-1 gap-3 ${googleProfileForm.gender === 'FEMALE' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
                  {googleProfileForm.gender !== 'FEMALE' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        4. रक्त समूह (Blood)
                      </label>
                      <div className="relative">
                        <Droplet className="w-4 h-4 text-red-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={googleProfileForm.bloodGroup}
                          onChange={(e) =>
                            setGoogleProfileForm({
                              ...googleProfileForm,
                              bloodGroup: e.target.value as BloodGroup,
                            })
                          }
                          className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                        >
                          <option value="">-- चुनें --</option>
                          {bloodGroups.map((bg) => (
                            <option key={bg} value={bg}>
                              {bg}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {googleProfileForm.gender === 'FEMALE' ? '4.' : '5.'} यूजर ID (@username) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs select-none">
                        @
                      </span>
                      <input
                        type="text"
                        required
                        value={googleProfileForm.username}
                        onChange={(e) =>
                          setGoogleProfileForm({
                            ...googleProfileForm,
                            username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                          })
                        }
                        placeholder="user_bng"
                        className="w-full pl-7 pr-2.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {googleProfileForm.gender === 'FEMALE' ? '5.' : '6.'} पासवर्ड बनाएं <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={googleProfileForm.password}
                        onChange={(e) =>
                          setGoogleProfileForm({
                            ...googleProfileForm,
                            password: e.target.value,
                          })
                        }
                        placeholder="कम से कम 4 अक्षर"
                        className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold">
                  नोट: उपरोक्त जानकारी व पासवर्ड भरने के बाद ही आप ऐप में आगे बढ़ सकेंगे।
                </div>

                <button
                  type="submit"
                  disabled={
                    loading ||
                    !googleProfileForm.fullName.trim() ||
                    !googleProfileForm.gender ||
                    !googleProfileForm.wardLocality.trim() ||
                    googleProfileForm.mobile.replace(/\D/g, '').length !== 10 ||
                    !googleProfileForm.username.trim() ||
                    googleProfileForm.password.trim().length < 4
                  }
                  className="w-full py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <span>प्रोफाइल सेव हो रही है...</span>
                  ) : (
                    <>
                      <span>प्रोफाइल अपडेट करें एवं आगे बढ़ें</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* TAB 1: SIGN UP WITH GOOGLE + EMAIL OTP FALLBACK */}
            {activeTab === 'SIGNUP' && (
              <div className="py-2 space-y-4">
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 mb-1 shadow-xs">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Google से सीधा खाता बनाएं
                  </h3>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    नया नागरिक खाता बनाने हेतु नीचे <strong>Continue with Google</strong> पर क्लिक करें। Google लॉगिन के तुरंत बाद नाम, पता/क्षेत्र व मोबाइल नंबर भरकर अपनी प्रोफाइल सुरक्षित करें।
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleContinueWithGoogle}
                  disabled={googleLoading || loading}
                  className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border-2 border-slate-300 hover:border-blue-500 shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>
                    {googleLoading
                      ? 'Google पॉपअप खुल रहा है (प्रतीक्षा करें)...'
                      : 'Continue with Google (गूगल से साइन अप करें)'}
                  </span>
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmailSignUpFallback((prev) => !prev);
                      setErrorMsg(null);
                    }}
                    className="text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                  >
                    {showEmailSignUpFallback
                      ? '▲ ईमेल OTP साइन अप फॉर्म छिपाएं'
                      : 'Google पॉपअप नहीं खुल रहा? ईमेल OTP व मोबाइल से साइन अप करें ↓'}
                  </button>
                </div>

                {showEmailSignUpFallback && (
                  <form
                    onSubmit={handleSignUp}
                    className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left"
                  >
                    <p className="text-xs font-black text-slate-800">
                      ईमेल OTP द्वारा सीधा नागरिक साइन अप
                    </p>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        1. ईमेल आईडी सत्यापित करें (Email Verify) *
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="email"
                          required
                          disabled={isEmailVerified}
                          value={signUpForm.email}
                          onChange={(e) => {
                            setSignUpForm({ ...signUpForm, email: e.target.value });
                            setIsEmailVerified(false);
                          }}
                          placeholder="name@gmail.com"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white disabled:bg-slate-100"
                        />
                        {!isEmailVerified ? (
                          <button
                            type="button"
                            onClick={handleSendEmailOtp}
                            disabled={sendingEmailOtp}
                            className="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            {sendingEmailOtp ? 'भेजा जा रहा...' : emailOtpSent ? 'पुनः OTP' : 'OTP भेजें'}
                          </button>
                        ) : (
                          <span className="px-3 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap">
                            सत्यापित ✓
                          </span>
                        )}
                      </div>
                      {emailOtpSent && !isEmailVerified && (
                        <div className="flex gap-2 mt-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={emailOtpInput}
                            onChange={(e) =>
                              setEmailOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="मेल इनबॉक्स में प्राप्त 6-अंकीय OTP"
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono tracking-widest bg-white"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyEmailOtp}
                            disabled={verifyingEmailOtp || emailOtpInput.length !== 6}
                            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            {verifyingEmailOtp ? 'जाँच...' : 'OTP वेरीफाई ✓'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          2. पूरा नाम *
                        </label>
                        <input
                          type="text"
                          required
                          value={signUpForm.fullName}
                          onChange={(e) =>
                            setSignUpForm({ ...signUpForm, fullName: e.target.value })
                          }
                          placeholder="आपका पूरा नाम"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          3. 10-अंकीय मोबाइल *
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          maxLength={10}
                          value={signUpForm.mobile}
                          onChange={(e) =>
                            setSignUpForm({
                              ...signUpForm,
                              mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                            })
                          }
                          placeholder="10 अंकों का नंबर"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        4. पता / मोहल्ला / ग्राम *
                      </label>
                      <input
                        type="text"
                        required
                        list="badnagar-wards-email-signup"
                        value={signUpForm.wardLocality}
                        onChange={(e) =>
                          setSignUpForm({ ...signUpForm, wardLocality: e.target.value })
                        }
                        placeholder="मोहल्ला, कॉलोनी या ग्राम"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <datalist id="badnagar-wards-email-signup">
                        {BADNAGAR_WARDS.map((w) => (
                          <option key={w} value={w} />
                        ))}
                      </datalist>
                    </div>

                    {/* Gender Selection (Male / Female / Other) */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        5. लिंग चुनें (Male / Female / Other) *
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSignUpForm({ ...signUpForm, gender: 'MALE' })}
                          className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                            signUpForm.gender === 'MALE'
                              ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                          }`}
                        >
                          👨 पुरुष (Male)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSignUpForm({ ...signUpForm, gender: 'FEMALE' })}
                          className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                            signUpForm.gender === 'FEMALE'
                              ? 'bg-pink-600 text-white border-pink-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-pink-50'
                          }`}
                        >
                          👩 महिला (Female)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSignUpForm({ ...signUpForm, gender: 'OTHER' })}
                          className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                            signUpForm.gender === 'OTHER'
                              ? 'bg-purple-600 text-white border-purple-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-purple-50'
                          }`}
                        >
                          🧑 अन्य (Other)
                        </button>
                      </div>
                      {signUpForm.gender === 'FEMALE' && (
                        <p className="mt-1 text-[10px] font-semibold text-pink-800 bg-pink-50 border border-pink-200 rounded-lg px-2.5 py-1.5">
                          महिला सदस्यों की निजता हेतु रक्त की जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाएगी।
                        </p>
                      )}
                    </div>

                    <div className={`grid gap-2 ${signUpForm.gender === 'FEMALE' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      {signUpForm.gender !== 'FEMALE' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            रक्त समूह
                          </label>
                          <select
                            value={signUpForm.bloodGroup}
                            onChange={(e) =>
                              setSignUpForm({
                                ...signUpForm,
                                bloodGroup: e.target.value as BloodGroup,
                              })
                            }
                            className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          >
                            {bloodGroups.map((bg) => (
                              <option key={bg} value={bg}>
                                {bg}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          यूजर ID *
                        </label>
                        <input
                          type="text"
                          required
                          value={signUpForm.username}
                          onChange={(e) =>
                            setSignUpForm({
                              ...signUpForm,
                              username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                            })
                          }
                          placeholder="user_bng"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          पासवर्ड *
                        </label>
                        <input
                          type="password"
                          required
                          value={signUpForm.password}
                          onChange={(e) =>
                            setSignUpForm({ ...signUpForm, password: e.target.value })
                          }
                          placeholder="4+ अक्षर"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !isEmailVerified}
                      className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {loading ? 'खाता बनाया जा रहा है...' : 'नागरिक खाता बनाएं एवं प्रवेश करें →'}
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-center">
                    <span className="block text-emerald-700 font-bold text-xs mb-0.5">✓ 1-क्लिक साइन अप</span>
                    <span className="text-[10px] text-slate-500">सीधा सुरक्षित Google लॉगिन</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-center">
                    <span className="block text-blue-700 font-bold text-xs mb-0.5">✓ प्रोफाइल सेटअप</span>
                    <span className="text-[10px] text-slate-500">नाम, पता, मोबाइल व पासवर्ड</span>
                  </div>
                </div>

                <div className="pt-3 text-center text-xs text-slate-500 border-t border-slate-100">
                  पहले से खाता पंजीकृत है?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('SIGNIN');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    साइन इन करें (Sign In)
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: SIGN IN FORM */}
            {activeTab === 'SIGNIN' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                {/* Direct Google Sign In Button */}
                <div>
                  <button
                    type="button"
                    onClick={handleContinueWithGoogle}
                    disabled={googleLoading || loading}
                    className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border-2 border-slate-300 hover:border-blue-500 shadow-xs transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>
                      {googleLoading
                        ? 'Google खाते से लॉगिन हो रहा है...'
                        : 'Continue with Google (गूगल से सीधे लॉगिन करें)'}
                    </span>
                  </button>

                  <div className="relative flex py-2.5 items-center">
                    <div className="flex-grow border-t border-slate-200"></div>
                    <span className="flex-shrink mx-3 text-[11px] font-bold text-slate-400 uppercase">
                      अथवा यूजर ID / मोबाइल नंबर व पासवर्ड से साइन इन करें
                    </span>
                    <div className="flex-grow border-t border-slate-200"></div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    यूजर ID, ईमेल अथवा पंजीकृत मोबाइल नंबर <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={signInMobile}
                      onChange={(e) => setSignInMobile(e.target.value)}
                      placeholder="अपनी @यूजर_ID, ईमेल अथवा 10-अंकीय मोबाइल नंबर दर्ज करें"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    अपनी यूजर ID (@username), ईमेल या मोबाइल नंबर से प्रवेश करें, अथवा ऊपर <strong>Continue with Google</strong> दबाएं।
                  </p>
                </div>

                {!useOtpLogin ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        पासवर्ड <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setForgotIdentifier(signInMobile);
                            setForgotOtpSent(false);
                            setForgotOtpVerified(false);
                            setForgotOtpInput('');
                            setErrorMsg(null);
                            setSuccessMsg(null);
                            setActiveTab('FORGOT_PASSWORD');
                          }}
                          className="text-[11px] font-bold text-orange-600 hover:underline cursor-pointer"
                        >
                          पासवर्ड भूल गए? (Forgot Password)
                        </button>
                      </div>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        placeholder="आपका पासवर्ड"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        मोबाइल SMS में प्राप्त OTP (6-अंक) <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setUseOtpLogin(false)}
                        className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        पासवर्ड से लॉगिन करें
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={signInOtp}
                          onChange={(e) => setSignInOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="मोबाइल पर प्राप्त 6-अंकीय OTP"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono tracking-widest"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendSignInOtp}
                        disabled={sendingOtp}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        {sendingOtp ? 'भेजा जा रहा...' : signInOtpSent ? 'पुनः भेजें' : 'OTP भेजें'}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>प्रमाणीकरण हो रहा है...</span>
                  ) : (
                    <>
                      <span>साइन इन करें एवं ऐप में प्रवेश करें</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* TAB 3: FORGOT PASSWORD VIA EMAIL OTP FLOW */}
            {activeTab === 'FORGOT_PASSWORD' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <RefreshCw className="w-4 h-4 text-orange-600" />
                    <span>ईमेल OTP द्वारा पासवर्ड रीसेट (Forgot Password)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('SIGNIN');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>साइन इन पर वापस जाएं</span>
                  </button>
                </div>

                {!forgotOtpSent ? (
                  <form onSubmit={handleSendForgotOtp} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        आपकी पंजीकृत ईमेल आईडी (Mail ID), यूजर ID अथवा मोबाइल नंबर <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="अपनी पंजीकृत ईमेल आईडी (name@gmail.com) या @यूजर_ID लिखें"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        आपकी पंजीकृत ईमेल आईडी (Mail ID) के इनबॉक्स में 6-अंकीय OTP भेजा जाएगा, जिसे डालने के बाद ही पासवर्ड बदला जा सकेगा।
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                    >
                      {loading ? 'ईमेल इनबॉक्स में OTP भेजा जा रहा है...' : 'ईमेल आईडी पर OTP भेजें'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-3">
                    {/* Step 2: Enter & Verify Email OTP */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-blue-700" />
                          <span>ईमेल: {forgotEmail || forgotIdentifier}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotOtpSent(false);
                            setForgotOtpVerified(false);
                            setForgotOtpInput('');
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          बदलें / पुनः भेजें
                        </button>
                      </div>

                      {!forgotOtpVerified && (
                        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 font-semibold">
                          📩 आपकी ईमेल आईडी के <strong>इनबॉक्स (Mail Inbox)</strong> में 6-अंकीय पासवर्ड रीसेट OTP भेजा गया है। कृपया अपना मेल इनबॉक्स (या Spam फोल्डर) चेक करें और नीचे OTP दर्ज करें:
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          ईमेल इनबॉक्स में प्राप्त 6-अंकों का OTP कोड दर्ज करें *
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            disabled={forgotOtpVerified}
                            maxLength={6}
                            value={forgotOtpInput}
                            onChange={(e) =>
                              setForgotOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="6-अंकों का ईमेल OTP"
                            className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white disabled:bg-slate-100"
                          />
                          {!forgotOtpVerified ? (
                            <button
                              type="button"
                              onClick={handleVerifyForgotOtp}
                              disabled={
                                verifyingForgotOtp || forgotOtpInput.replace(/\D/g, '').length !== 6
                              }
                              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              {verifyingForgotOtp ? 'जाँच हो रही...' : 'OTP वेरीफाई करें ✓'}
                            </button>
                          ) : (
                            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-1 whitespace-nowrap">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>ईमेल OTP सत्यापित ✓</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Step 3: Unlocked only after Email OTP is verified */}
                    {forgotOtpVerified ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              नया पासवर्ड बनाएं *
                            </label>
                            <input
                              type="password"
                              required
                              value={forgotNewPassword}
                              onChange={(e) => setForgotNewPassword(e.target.value)}
                              placeholder="कम से कम 4 अक्षर"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              नया पासवर्ड पुनः लिखें *
                            </label>
                            <input
                              type="password"
                              required
                              value={forgotConfirmPassword}
                              onChange={(e) => setForgotConfirmPassword(e.target.value)}
                              placeholder="पुष्टि करें"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                        >
                          {loading ? 'पासवर्ड बदला जा रहा है...' : 'पासवर्ड बदलें एवं लॉगिन करें'}
                        </button>
                      </>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold text-center">
                        नया पासवर्ड बनाने के लिए कृपया पहले ऊपर 6-अंकीय ईमेल OTP डालकर <strong>&quot;OTP वेरीफाई करें ✓&quot;</strong> पर क्लिक करें।
                      </div>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* WhatsApp Support & Helpline */}
            <div className="mt-5 pt-4 border-t border-slate-200/80 text-center">
              <a
                href={`https://wa.me/918770533925?text=${encodeURIComponent(
                  `आपका बड़नगर वाले सामाजिक संस्था की वेबसाइट पर स्वागत हे आप गूगल साइन पर क्लिक कर आपकी जानकारी दर्ज कर वेबसाइट का उपयोग कर पाएंगे। किसी भी असुविधा होने पर 8770533925 पर व्हाट्सएप करे ।\nबड़नगर वाले सामाजिक संस्था द्वारा संचालित हम बड़नगर वाले के सभी सोशल मीडिया प्लेटफार्म से आप अवश्य जुड़े और अन्य से भी साझा करे ।\n\nफॉलो करें अन्य सोशल मीडिया पर.......\n\nवेबसाइट ->\nhttps://humbarnagarwale.ai.studio\n\nफेसबुक ग्रुप लिंक -> https://www.facebook.com/groups/humbarnagarwale\n\nफेसबुक पेज लिंक -> https://www.facebook.com/humbarnagarwale\n\nट्विटर लिंक -> https://twitter.com/humbarnagarwale\n\nइंस्टाग्राम लिंक -> https://www.instagram.com/humbarnagarwale\n\nथ्रेड लिंक >\nhttps://www.threads.net/@humbarnagarwale\n\nव्हाट्सएप लिंक-> https://whatsapp.com/channel/0029Va5p6DR8qJ02kyH8Jz1s\n\nयूट्यूब लिंक -> https://youtube.com/@humbarnagarwale?sub_confirmation=l\n\nबड़नगर बिज़नेस क्लब फेसबुक ग्रुप -> https://www.facebook.com/share/g/Cp7M7dnn52MVJdkp/`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 shadow-xs transition-all w-full"
              >
                <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs shrink-0 group-hover:scale-110 transition-transform">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-emerald-950">हम बड़नगर वाले व्हाट्सएप्प पर उपलब्ध</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-sm tracking-wide text-emerald-900">8770533925</span>
                    <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded-full">व्हाट्सएप्प करें</span>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Single Bracketed Public View Box on Sign Up Page (Below Sign Up Card) */}
        {(onOpenPublicView ||
          onBrowseDirectoryWithoutLogin ||
          onBrowseSahyogWithoutLogin ||
          onBrowseLostFoundWithoutLogin) && (
          <div className="mt-5 rounded-2xl bg-gradient-to-br from-slate-900/95 via-[#1e3a8a]/90 to-slate-900/95 border-2 border-amber-400/90 p-3.5 sm:p-4 shadow-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/15 pb-2.5">
              <div className="space-y-0.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black tracking-wide shadow-2xs">
                  <span>【 🔓 पब्लिक व्यू (Public View — बिना साइन अप) 】</span>
                </div>
                <p className="text-[11px] sm:text-xs text-amber-100 font-semibold leading-snug pt-0.5">
                  इसमें क्लिक करने पर पब्लिक एक्सेस वाले सेक्शन दिखेंगे (पब्लिक व्यू में केवल देख सकेंगे, पूरी वेबसाइट देखने के लिए ऊपर साइन अप करें)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onOpenPublicView) {
                    onOpenPublicView('famous');
                  } else if (onBrowseDirectoryWithoutLogin) {
                    onBrowseDirectoryWithoutLogin();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-black text-xs shrink-0 flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition"
              >
                <span>【 पब्लिक व्यू खोलें 】</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Public Access Sections Inside the Single Bracket */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[
                { id: 'famous', label: '🛕 बड़नगर प्रसिद्ध', sub: 'मंदिर, खान-पान व गौरव' },
                { id: 'transport', label: '🚌 वाहन समय सारणी', sub: 'बस एवं ट्रेन समय सारणी' },
                { id: 'contacts', label: '🏥 अस्पताल जरूरी संपर्क', sub: 'आपातकालीन नंबर' },
                { id: 'about-sanstha', label: '🏛️ संस्था के बारे में', sub: 'हम बड़नगर वाले परिचय' },
                { id: 'avashyakta', label: '🛠️ आवश्यकता है', sub: 'पलम्बर, इलेक्ट्रिशियन, कारीगर' },
                { id: 'directory', label: '🏪 स्थानीय बाजार', sub: 'प्रतिष्ठान व प्रोडक्ट्स' },
                { id: 'sahyog', label: '🤝 जनसहयोग (Donation)', sub: 'देखें व डोनेशन करें' },
              ].map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    if (onOpenPublicView) {
                      onOpenPublicView(sec.id);
                    } else if (sec.id === 'sahyog' && onBrowseSahyogWithoutLogin) {
                      onBrowseSahyogWithoutLogin();
                    } else if (sec.id === 'lost-found' && onBrowseLostFoundWithoutLogin) {
                      onBrowseLostFoundWithoutLogin();
                    } else if (onBrowseDirectoryWithoutLogin) {
                      onBrowseDirectoryWithoutLogin();
                    }
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 hover:border-amber-300/70 text-left transition flex flex-col justify-between cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] sm:text-xs font-extrabold text-white group-hover:text-amber-300 truncate">
                      {sec.label}
                    </span>
                    <ArrowRight className="w-3 h-3 text-amber-300 shrink-0 opacity-80 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <span className="text-[10px] text-blue-200 truncate mt-0.5">{sec.sub}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer Credit, Mandatory Legal Pages & Badnagar Pride */}
        <footer className="mt-6 pt-4 border-t border-white/10 text-center space-y-2.5">
          <nav
            aria-label="कानूनी एवं संस्था लिंक"
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-bold text-slate-300"
          >
            {[
              { id: 'privacy-policy', href: '/privacy-policy', label: 'Privacy Policy (गोपनीयता नीति)' },
              { id: 'terms-and-conditions', href: '/terms-and-conditions', label: 'Terms & Conditions (नियम एवं शर्तें)' },
              { id: 'disclaimer', href: '/disclaimer', label: 'Disclaimer (अस्वीकरण)' },
              { id: 'about-sanstha', href: '/about-us', label: 'About Us (हमारे बारे में)' },
            ].map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  if (onOpenPublicView) {
                    e.preventDefault();
                    onOpenPublicView(item.id);
                  }
                }}
                className="hover:text-amber-300 underline-offset-4 hover:underline transition"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <p className="text-xs text-slate-400">
            बड़नगर वाले सामाजिक संस्था द्वारा संचालित · बड़नगर, जिला उज्जैन (म.प्र.)
          </p>
          <p className="text-[11px] text-slate-500">
            &quot;सेवा ही संकल्प, नागरिक सशक्तिकरण ही ध्येय&quot;
          </p>
        </footer>
      </div>
    </div>
  );
};
