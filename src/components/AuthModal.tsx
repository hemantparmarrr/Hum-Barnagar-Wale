import React, { useState } from 'react';
import {
  UserPlus,
  LogIn,
  X,
  KeyRound,
  User,
  MapPin,
  Lock,
  Droplet,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  Mail,
  Phone,
} from 'lucide-react';
import { User as UserType, BloodGroup, UserGender } from '../types';
import { BADNAGAR_WARDS } from '../data/seedData';
import {
  sendFirebasePhoneOtp,
  verifyFirebasePhoneOtp,
  saveVerifiedCitizenToFirestore,
  validateIndianMobileNumber,
  validateEmailAddress,
  signInWithGooglePopup,
} from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserType) => void;
  initialMode?: 'SIGNIN' | 'SIGNUP';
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

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialMode = 'SIGNUP',
}) => {
  const [mode, setMode] = useState<'SIGNIN' | 'SIGNUP' | 'FORGOT_PASSWORD' | 'GOOGLE_PROFILE_UPDATE'>(initialMode);
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [showEmailSignUpFallback, setShowEmailSignUpFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sign In Form State
  const [signInMobile, setSignInMobile] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInOtp, setSignInOtp] = useState('');
  const [signInOtpSent, setSignInOtpSent] = useState(false);
  const [usingFirebaseSms, setUsingFirebaseSms] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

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
  const [isGoogleVerified, setIsGoogleVerified] = useState(false);
  const [verifiedFirebaseUid, setVerifiedFirebaseUid] = useState<string | null>(null);

  // Mandatory Profile Update State after Direct Google Login
  const [googleProfileForm, setGoogleProfileForm] = useState({
    fullName: '',
    username: '',
    mobile: '',
    ward: BADNAGAR_WARDS[0],
    wardLocality: '',
    email: '',
    gender: '' as UserGender | '',
    bloodGroup: '' as BloodGroup | '',
    password: '',
  });

  // Forgot Password State (Email OTP Verification before Password Change)
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotEmailAddress, setForgotEmailAddress] = useState('');
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [forgotOtpVerified, setForgotOtpVerified] = useState(false);
  const [verifyingForgotOtp, setVerifyingForgotOtp] = useState(false);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  if (!isOpen) return null;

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

    try {
      const registeredUsers: UserType[] = JSON.parse(
        localStorage.getItem('bn_registered_users') || '[]'
      );
      const updated = [
        ...registeredUsers.filter((u) => String(u.mobile || '').replace(/\D/g, '') !== cleanMobile),
        data.user,
      ];
      localStorage.setItem('bn_registered_users', JSON.stringify(updated));
    } catch {}

    if (clientSheetUrl) {
      try {
        fetch(clientSheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            ...params,
            mobile: cleanMobile,
            username: data.user.username,
            id: data.user.id,
            entryType: 'CITIZEN',
            source: params.googleAuth
              ? 'Hum Barnagar Wale (Google Sign-Up Modal)'
              : 'Hum Barnagar Wale (Email OTP Verified Sign-Up Modal)',
            timestamp: new Date().toISOString(),
          }),
        }).catch(() => {});
      } catch {}
    }

    if (params.firebaseUid) {
      saveVerifiedCitizenToFirestore({
        uid: params.firebaseUid,
        username: data.user.username || cleanUsername || `nagrik_${cleanMobile.slice(-4)}`,
        fullName: data.user.fullName,
        wardLocality: data.user.wardLocality,
      }).catch(() => {});
    }

    const finalUser: UserType =
      String(data.user.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
        ? { ...data.user, role: 'SUPER_ADMIN' }
        : data.user;
    onAuthSuccess(finalUser);
    onClose();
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
          `आपकी ईमेल आईडी (${emailCheck.cleanEmail}) के इनबॉक्स (Mail Inbox) में 6-अंकीय सत्यापन OTP भेज दिया गया है।`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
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
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  // Continue with Google -> Opens Mandatory Profile Update Screen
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
        if (mode === 'SIGNUP') {
          setShowEmailSignUpFallback(true);
        }
        return;
      }

      const googleEmail = googleRes.email;
      const googleName = googleRes.displayName || '';
      const googleUid = googleRes.uid || null;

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
            'आपकी यह यूजर ID एडमिन द्वारा बैन (प्रतिबंधित) कर दी गई है।'
        );
        return;
      }
      const existingUser: UserType | null = checkData?.user || null;
      const existingCleanMob = String(existingUser?.mobile || '').replace(/\D/g, '');
      const hasRealCompleteMobile =
        existingCleanMob.length === 10 && !/^99999000\d{2}$/.test(existingCleanMob);

      if (
        mode === 'SIGNIN' &&
        existingUser &&
        existingUser.fullName?.trim() &&
        existingUser.wardLocality?.trim() &&
        hasRealCompleteMobile &&
        (existingUser.gender === 'MALE' ||
          existingUser.gender === 'FEMALE' ||
          existingUser.gender === 'OTHER')
      ) {
        const directUser: UserType =
          String(existingUser.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
            ? { ...existingUser, role: 'SUPER_ADMIN' }
            : existingUser;
        onAuthSuccess(directUser);
        onClose();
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
        ward: BADNAGAR_WARDS[0],
        wardLocality: existingUser?.wardLocality || '',
        email: googleEmail,
        gender: (existingUser?.gender as UserGender) || '',
        bloodGroup: (existingUser?.bloodGroup as BloodGroup) || '',
        password: (existingUser as any)?.password || '',
      });

      setIsEmailVerified(true);
      setIsGoogleVerified(true);
      setVerifiedFirebaseUid(googleUid);
      setMode('GOOGLE_PROFILE_UPDATE');

      setSuccessMsg(
        `Google खाता (${googleEmail}) से लॉगिन सफल! आगे बढ़ने के लिए कृपया नीचे अपनी प्रोफाइल की सभी जानकारी भरें।`
      );
    } catch (err: any) {
      const msg =
        err?.name === 'AbortError'
          ? 'सर्वर से जवाब मिलने में समय लग रहा है। कृपया पुनः प्रयास करें अथवा नीचे ईमेल OTP से साइन अप करें।'
          : err?.message || 'Google से जुड़ने में त्रुटि हुई।';
      setErrorMsg(msg);
      if (mode === 'SIGNUP') {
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

    if (!googleProfileForm.gender) {
      setErrorMsg('कृपया लिंग (पुरुष / महिला / अन्य) का चयन करें।');
      return;
    }

    if (!googleProfileForm.wardLocality.trim()) {
      setErrorMsg('कृपया अपना पता / वार्ड लिखें।');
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

    if (!googleProfileForm.password.trim() || googleProfileForm.password.trim().length < 4) {
      setErrorMsg('कृपया कम से कम 4 अक्षरों का पासवर्ड बनाएं।');
      return;
    }

    setLoading(true);
    try {
      const clientSheetUrl =
        localStorage.getItem('bn_google_sheet_url') ||
        (import.meta as any).env?.VITE_GOOGLE_SHEET_WEBAPP_URL ||
        '';

      const combinedWardAddress = googleProfileForm.wardLocality.trim() || 'बड़नगर';

      const res = await fetchWithClientTimeout(
        '/api/auth/google-profile-complete',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: googleProfileForm.fullName.trim(),
            mobile: mobileCheck.cleanMobile,
            wardLocality: combinedWardAddress,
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

      const verifiedUser: UserType =
        String(data.user.email || '').trim().toLowerCase() === 'hemantparmarrr@gmail.com'
          ? { ...data.user, role: 'SUPER_ADMIN' }
          : data.user;

      try {
        const existingUsers: UserType[] = JSON.parse(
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
      onClose();
    } catch (err: any) {
      const msg =
        err?.name === 'AbortError'
          ? 'सर्वर से जवाब आने में अधिक समय लगा। कृपया पुनः "प्रोफाइल अपडेट करें" दबाएं।'
          : err?.message || 'प्रोफाइल अपडेट करने में त्रुटि हुई।';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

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
      setErrorMsg('कृपया अपना पता / वार्ड लिखें।');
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
      setErrorMsg('कृपया अपनी यूजर ID दर्ज करें।');
      return;
    }

    if (!signUpForm.password || signUpForm.password.trim().length < 4) {
      setErrorMsg('कृपया कम से कम 4 अक्षरों का पासवर्ड बनाएं।');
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
      setErrorMsg(err.message || 'पंजीकरण करने में त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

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

      const fbResult = await sendFirebasePhoneOtp(cleanMobile, 'firebase-recaptcha-modal');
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

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      let firebaseVerifiedOtp = false;
      if (useOtpLogin) {
        if (!signInOtp || signInOtp.length !== 6) {
          setErrorMsg('कृपया मोबाइल के SMS में प्राप्त 6-अंकों का OTP दर्ज करें।');
          return;
        }
        if (usingFirebaseSms) {
          const fbVerify = await verifyFirebasePhoneOtp(signInOtp);
          if (!fbVerify.verified) {
            setErrorMsg(
              fbVerify.errorMessage ||
                'गलत OTP कोड! कृपया अपने मोबाइल पर प्राप्त सही 6-अंकीय OTP दर्ज करें।'
            );
            return;
          }
          firebaseVerifiedOtp = true;
        }
      }

      const res = await fetchWithClientTimeout(
        '/api/auth/signin',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: signInMobile.trim(),
            mobile: signInMobile.trim(),
            password: useOtpLogin ? undefined : signInPassword,
            otp: useOtpLogin ? signInOtp : undefined,
            firebaseVerified: firebaseVerifiedOtp,
          }),
        },
        8000
      );

      const data = await res.json();
      if (data.success && data.user) {
        onAuthSuccess(data.user);
        onClose();
      } else {
        setErrorMsg(data.message || 'लॉगिन में त्रुटि हुई।');
        if (data.requireSignup && !data.isBanned && !data.accountDeleted) {
          setSignUpForm((prev) => ({ ...prev, mobile: signInMobile }));
          setMode('SIGNUP');
        }
      }
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में असमर्थ।');
    } finally {
      setLoading(false);
    }
  };

  // Step 1 of Forgot Password: Send 6-Digit OTP to Registered Mail ID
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

      setForgotEmailAddress(data.email || cleanId);
      setForgotOtpSent(true);
      setForgotOtpInput('');
      setSuccessMsg(
        data.message ||
          `पासवर्ड बदलने हेतु 6-अंकीय OTP कोड आपकी पंजीकृत ईमेल आईडी (${data.email || cleanId}) के इनबॉक्स (Mail Inbox) में भेज दिया गया है।`
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 of Forgot Password: Verify 6-Digit Email OTP to Unlock Password Change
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
          identifier: forgotEmailAddress || forgotIdentifier.trim(),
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
          'ईमेल OTP सफलतापूर्वक सत्यापित हो गया है! ✓ अब आप नीचे अपना नया पासवर्ड बना सकते हैं।'
      );
    } catch {
      setErrorMsg('सर्वर से संपर्क करने में त्रुटि हुई।');
    } finally {
      setVerifyingForgotOtp(false);
    }
  };

  // Step 3 of Forgot Password: Change Password after Email OTP is verified
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!forgotOtpVerified) {
      setErrorMsg('नया पासवर्ड बनाने से पहले कृपया अपनी ईमेल आईडी पर प्राप्त 6-अंकीय OTP वेरीफाई करें।');
      return;
    }
    if (!forgotNewPassword || forgotNewPassword.length < 4) {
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
          identifier: forgotEmailAddress || forgotIdentifier.trim(),
          otp: forgotOtpInput.replace(/\D/g, '').trim(),
          newPassword: forgotNewPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg('पासवर्ड सफलतापूर्वक बदल दिया गया है!');
        if (data.user) {
          const existingUsers: UserType[] = JSON.parse(
            localStorage.getItem('bn_registered_users') || '[]'
          );
          const updated = [
            ...existingUsers.filter((u) => u.id !== data.user.id),
            data.user,
          ];
          localStorage.setItem('bn_registered_users', JSON.stringify(updated));
          onAuthSuccess(data.user);
          onClose();
        } else {
          setMode('SIGNIN');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl w-full max-w-md max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl relative text-slate-900 font-sans">
        {/* Close Button (Hidden when completing mandatory Google Profile Update) */}
        {mode !== 'GOOGLE_PROFILE_UPDATE' && (
          <button
            onClick={onClose}
            className="absolute right-4 top-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Modal Brand Lockup */}
        <div className="text-center space-y-1.5 pt-1">
          <img
            src="/emblem-256.png"
            alt="Hum Barnagar Wale Logo"
            decoding="async"
            className="w-16 h-16 rounded-full object-cover shadow-md mx-auto border-2 border-amber-400"
          />
          <h2 className="text-lg font-black tracking-tight text-slate-900">
            {mode === 'GOOGLE_PROFILE_UPDATE'
              ? 'प्रोफाइल अपडेट करें (सभी जानकारी भरें)'
              : mode === 'SIGNUP'
              ? 'नागरिक खाता बनाएं (Sign Up)'
              : mode === 'FORGOT_PASSWORD'
              ? 'पासवर्ड रीसेट करें'
              : 'खाते में प्रवेश करें (Sign In)'}
          </h2>
          <p className="text-xs text-slate-500">
            {mode === 'GOOGLE_PROFILE_UPDATE'
              ? 'आगे बढ़ने के लिए कृपया नीचे दी गई सभी जानकारी भरना अनिवार्य है'
              : mode === 'SIGNUP'
              ? 'Google से 1-क्लिक में सीधा सुरक्षित खाता बनाएं'
              : 'Google से अथवा यूजर ID/पासवर्ड से लॉगिन करें'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        {mode !== 'GOOGLE_PROFILE_UPDATE' && (
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('SIGNUP');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                mode === 'SIGNUP'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>नया खाता (Sign Up)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('SIGNIN');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                mode === 'SIGNIN' || mode === 'FORGOT_PASSWORD'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>साइन इन (Sign In)</span>
            </button>
          </div>
        )}

        <div id="firebase-recaptcha-modal" />

        {/* Error Alert if any */}
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Alert if any */}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* MANDATORY PROFILE UPDATE SCREEN AFTER DIRECT GOOGLE LOGIN */}
        {mode === 'GOOGLE_PROFILE_UPDATE' && (
          <form onSubmit={handleCompleteGoogleProfile} className="space-y-3 pt-1">
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-blue-700 shrink-0" />
                <span className="text-xs font-bold text-slate-900 truncate">
                  {googleProfileForm.email}
                </span>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                सत्यापित ✓
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                1. पूरा नाम (Full Name) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="अपना पूरा नाम लिखें"
                  value={googleProfileForm.fullName}
                  onChange={(e) =>
                    setGoogleProfileForm({ ...googleProfileForm, fullName: e.target.value })
                  }
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                2. पता / क्षेत्र लिखें (Address / मोहल्ला) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  list="badnagar-localities-auth-modal"
                  value={googleProfileForm.wardLocality}
                  onChange={(e) =>
                    setGoogleProfileForm({ ...googleProfileForm, wardLocality: e.target.value })
                  }
                  placeholder="मोहल्ला, कॉलोनी या घर का पता"
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white text-slate-900"
                />
                <datalist id="badnagar-localities-auth-modal">
                  {BADNAGAR_WARDS.map((w) => (
                    <option key={w} value={w} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                3. 10-अंकों का मोबाइल नंबर (Mobile) <span className="text-red-500">*</span>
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
                  placeholder="10 अंकों का मोबाइल नंबर"
                  value={googleProfileForm.mobile}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setGoogleProfileForm({ ...googleProfileForm, mobile: val });
                    setErrorMsg(null);
                  }}
                  className="w-full pl-16 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 font-mono bg-white"
                />
              </div>
            </div>

            {/* Gender Selection (Male / Female / Other) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                लिंग चुनें (Male / Female / Other) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setGoogleProfileForm({ ...googleProfileForm, gender: 'MALE' })
                  }
                  className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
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
                  className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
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
                  className={`py-2 px-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                    googleProfileForm.gender === 'OTHER'
                      ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-purple-50'
                  }`}
                >
                  🧑 अन्य (Other)
                </button>
              </div>
              {googleProfileForm.gender === 'FEMALE' && (
                <p className="mt-1.5 text-[11px] font-semibold text-pink-800 bg-pink-50 border border-pink-200 rounded-xl px-2.5 py-1.5">
                  महिला सदस्यों की निजता व सुरक्षा हेतु रक्त की जानकारी सार्वजनिक रक्तदाता सूची में नहीं जोड़ी जाती है।
                </p>
              )}
            </div>

            <div className={`grid gap-2 ${googleProfileForm.gender === 'FEMALE' ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {googleProfileForm.gender !== 'FEMALE' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4. रक्त समूह
                  </label>
                  <select
                    value={googleProfileForm.bloodGroup}
                    onChange={(e) =>
                      setGoogleProfileForm({
                        ...googleProfileForm,
                        bloodGroup: e.target.value as BloodGroup,
                      })
                    }
                    className="w-full px-2 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    <option value="">-- चुनें --</option>
                    {bloodGroups.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {googleProfileForm.gender === 'FEMALE' ? '4.' : '5.'} यूजर ID (@id) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="user_bng"
                  value={googleProfileForm.username}
                  onChange={(e) =>
                    setGoogleProfileForm({
                      ...googleProfileForm,
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                    })
                  }
                  className="w-full px-2 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {googleProfileForm.gender === 'FEMALE' ? '5.' : '6.'} पासवर्ड <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="4+ अक्षर"
                  value={googleProfileForm.password}
                  onChange={(e) =>
                    setGoogleProfileForm({
                      ...googleProfileForm,
                      password: e.target.value,
                    })
                  }
                  className="w-full px-2 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                />
              </div>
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
              className="w-full py-3 font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>
                {loading ? 'प्रोफाइल सेव हो रही है...' : 'प्रोफाइल अपडेट करें एवं आगे बढ़ें →'}
              </span>
            </button>
          </form>
        )}

        {/* SIGN UP WITH GOOGLE + EMAIL OTP FALLBACK */}
        {mode === 'SIGNUP' && (
          <div className="py-2 space-y-4">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 mb-0.5 shadow-2xs">
                <UserPlus className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Google से सीधा खाता बनाएं
              </h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                नया नागरिक खाता बनाने हेतु नीचे <strong>Continue with Google</strong> पर क्लिक करें। Google लॉगिन के तुरंत बाद नाम, पता व मोबाइल नंबर भरकर अपनी प्रोफाइल सुरक्षित करें।
              </p>
            </div>

            <button
              type="button"
              onClick={handleContinueWithGoogle}
              disabled={googleLoading || loading}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border-2 border-slate-300 hover:border-blue-500 shadow-xs transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
              >
                {showEmailSignUpFallback
                  ? '▲ ईमेल OTP फॉर्म छिपाएं'
                  : 'Google पॉपअप नहीं खुल रहा? ईमेल OTP व मोबाइल से साइन अप करें ↓'}
              </button>
            </div>

            {showEmailSignUpFallback && (
              <form
                onSubmit={handleSignUp}
                className="space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-left"
              >
                <p className="text-[11px] font-black text-slate-800">
                  ईमेल OTP द्वारा सीधा नागरिक साइन अप
                </p>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    1. ईमेल आईडी सत्यापित करें *
                  </label>
                  <div className="flex gap-1.5">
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
                      className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white disabled:bg-slate-100"
                    />
                    {!isEmailVerified ? (
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={sendingEmailOtp}
                        className="px-2.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        {sendingEmailOtp ? 'भेजा जा रहा...' : emailOtpSent ? 'पुनः OTP' : 'OTP भेजें'}
                      </button>
                    ) : (
                      <span className="px-2.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap">
                        सत्यापित ✓
                      </span>
                    )}
                  </div>
                  {emailOtpSent && !isEmailVerified && (
                    <div className="flex gap-1.5 mt-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={emailOtpInput}
                        onChange={(e) =>
                          setEmailOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="6-अंकीय ईमेल OTP"
                        className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-mono tracking-widest bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyEmailOtp}
                        disabled={verifyingEmailOtp || emailOtpInput.length !== 6}
                        className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        {verifyingEmailOtp ? 'जाँच...' : 'वेरीफाई ✓'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={signUpForm.fullName}
                    onChange={(e) => setSignUpForm({ ...signUpForm, fullName: e.target.value })}
                    placeholder="पूरा नाम *"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  />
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
                    placeholder="10-अंकीय मोबाइल *"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                  />
                </div>

                <input
                  type="text"
                  required
                  list="badnagar-wards-modal-email"
                  value={signUpForm.wardLocality}
                  onChange={(e) => setSignUpForm({ ...signUpForm, wardLocality: e.target.value })}
                  placeholder="पता / मोहल्ला / ग्राम *"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
                <datalist id="badnagar-wards-modal-email">
                  {BADNAGAR_WARDS.map((w) => (
                    <option key={w} value={w} />
                  ))}
                </datalist>

                {/* Gender Selection (Male / Female / Other) */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    लिंग चुनें (Male / Female / Other) *
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSignUpForm({ ...signUpForm, gender: 'MALE' })}
                      className={`py-2 px-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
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
                      className={`py-2 px-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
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
                      className={`py-2 px-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        signUpForm.gender === 'OTHER'
                          ? 'bg-purple-600 text-white border-purple-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-purple-50'
                      }`}
                    >
                      🧑 अन्य (Other)
                    </button>
                  </div>
                  {signUpForm.gender === 'FEMALE' && (
                    <p className="mt-1 text-[10px] font-semibold text-pink-800 bg-pink-50 border border-pink-200 rounded-lg px-2 py-1">
                      महिला सदस्यों की रक्त जानकारी रक्तदाता सूची में नहीं जोड़ी जाएगी।
                    </p>
                  )}
                </div>

                <div className={`grid gap-1.5 ${signUpForm.gender === 'FEMALE' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {signUpForm.gender !== 'FEMALE' && (
                    <select
                      value={signUpForm.bloodGroup}
                      onChange={(e) =>
                        setSignUpForm({ ...signUpForm, bloodGroup: e.target.value as BloodGroup })
                      }
                      className="w-full px-1.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      {bloodGroups.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  )}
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
                    placeholder="यूजर ID *"
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                  />
                  <input
                    type="password"
                    required
                    value={signUpForm.password}
                    onChange={(e) => setSignUpForm({ ...signUpForm, password: e.target.value })}
                    placeholder="पासवर्ड *"
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  />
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

            <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                <span className="block text-emerald-600 font-bold">✓ 1-क्लिक साइन अप</span>
                <span className="text-slate-500 text-[10px]">सीधा Google प्रमाणीकरण</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                <span className="block text-blue-700 font-bold">✓ प्रोफाइल सेटअप</span>
                <span className="text-slate-500 text-[10px]">नाम, पता व मोबाइल नंबर</span>
              </div>
            </div>

            <div className="pt-2 text-center text-xs text-slate-500 border-t border-slate-100">
              पहले से खाता पंजीकृत है?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('SIGNIN');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="font-bold text-orange-600 hover:underline cursor-pointer"
              >
                साइन इन करें
              </button>
            </div>
          </div>
        )}

        {/* SIGN IN FORM */}
        {mode === 'SIGNIN' && (
          <form onSubmit={handleSignIn} className="space-y-3 pt-1">
            {/* Google Sign In Button */}
            <div>
              <button
                type="button"
                onClick={handleContinueWithGoogle}
                disabled={googleLoading || loading}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border-2 border-slate-300 hover:border-blue-500 shadow-2xs transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                    ? 'Google से लॉगिन हो रहा है...'
                    : 'Continue with Google (गूगल से सीधे लॉगिन)'}
                </span>
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-[10px] font-bold text-slate-400 uppercase">
                  अथवा यूजर ID / मोबाइल नंबर व पासवर्ड से
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                यूजर ID, ईमेल अथवा पंजीकृत मोबाइल नंबर *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="अपनी @यूजर_ID, ईमेल अथवा मोबाइल नंबर दर्ज करें"
                  value={signInMobile}
                  onChange={(e) => setSignInMobile(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>
            </div>

            {!useOtpLogin ? (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    सुरक्षा पिन / पासवर्ड *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                    setForgotIdentifier(signInMobile);
                      setForgotEmailAddress('');
                      setForgotOtpSent(false);
                      setForgotOtpVerified(false);
                      setForgotOtpInput('');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setMode('FORGOT_PASSWORD');
                    }}
                    className="text-[11px] font-bold text-orange-600 hover:underline"
                  >
                    पासवर्ड भूल गए? (ईमेल OTP से बदलें)
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    placeholder="पासवर्ड दर्ज करें"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    मोबाइल SMS में प्राप्त 6-अंकीय ओटीपी *
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseOtpLogin(false)}
                    className="text-[11px] text-blue-600 hover:underline"
                  >
                    पासवर्ड से लॉगिन करें
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="6-अंकों का OTP"
                    value={signInOtp}
                    onChange={(e) => setSignInOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="flex-1 p-2.5 text-xs font-mono font-bold tracking-widest text-center rounded-xl border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleSendSignInOtp}
                    disabled={sendingOtp}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    {sendingOtp ? 'भेजा जा रहा...' : signInOtpSent ? 'पुनः भेजें' : 'OTP भेजें'}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'प्रवेश हो रहा है...' : 'साइन इन करें'}</span>
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FLOW (EMAIL OTP VERIFICATION REQUIRED BEFORE PASSWORD CHANGE) */}
        {mode === 'FORGOT_PASSWORD' && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-orange-600" />
                ईमेल OTP द्वारा पासवर्ड बदलें (Forgot Password)
              </span>
              <button
                type="button"
                onClick={() => {
                  setMode('SIGNIN');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>वापस जाएं</span>
              </button>
            </div>

            {!forgotOtpSent ? (
              <form onSubmit={handleSendForgotOtp} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    पंजीकृत ईमेल आईडी (Mail ID), यूजर ID अथवा मोबाइल नंबर *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="अपनी ईमेल आईडी (जैसे name@gmail.com) या @username दर्ज करें"
                      className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition"
                >
                  {loading ? 'ईमेल इनबॉक्स में OTP भेजा जा रहा है...' : 'ईमेल (Mail ID) पर 6-अंकीय OTP भेजें'}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                {/* Step 1: Enter & Verify Email OTP */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700">
                      ईमेल आईडी: <strong className="text-blue-800 font-mono">{forgotEmailAddress}</strong>
                    </span>
                    {forgotOtpVerified ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>OTP सत्यापित ✓</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setForgotOtpSent(false);
                          setForgotOtpVerified(false);
                        }}
                        className="text-[10px] font-bold text-blue-600 hover:underline"
                      >
                        ईमेल बदलें / पुनः भेजें
                      </button>
                    )}
                  </div>

                  {!forgotOtpVerified && (
                    <>
                      <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-[11px] font-semibold text-blue-900">
                        📩 आपकी ईमेल आईडी के <strong>इनबॉक्स (Mail Inbox)</strong> में 6-अंकीय OTP भेजा गया है। कृपया अपना मेल इनबॉक्स (या Spam फोल्डर) चेक करें और नीचे OTP दर्ज करें:
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          ईमेल इनबॉक्स में प्राप्त 6-अंकों का OTP कोड दर्ज करें *
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={forgotOtpInput}
                            onChange={(e) =>
                              setForgotOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="6-अंकों का ईमेल OTP"
                            className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 font-mono font-bold tracking-widest bg-white"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyForgotOtp}
                            disabled={
                              verifyingForgotOtp ||
                              forgotOtpInput.replace(/\D/g, '').length !== 6
                            }
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50 whitespace-nowrap"
                          >
                            {verifyingForgotOtp ? 'जाँच...' : 'OTP वेरीफाई करें ✓'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Step 2: Unlocked ONLY after Email OTP is verified */}
                {forgotOtpVerified ? (
                  <form onSubmit={handleResetPassword} className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        नया पासवर्ड बनाएं (New Password) *
                      </label>
                      <input
                        type="password"
                        required
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="कम से कम 4 अक्षर"
                        className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        नया पासवर्ड पुनः लिखें (Confirm Password) *
                      </label>
                      <input
                        type="password"
                        required
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        placeholder="पुष्टि करें"
                        className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition"
                    >
                      {loading ? 'पासवर्ड बदला जा रहा है...' : 'पासवर्ड बदलें एवं लॉगिन करें'}
                    </button>
                  </form>
                ) : (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
                    नोट: ऊपर अपनी ईमेल आईडी पर प्राप्त 6-अंकीय OTP कोड डालकर &quot;OTP वेरीफाई करें ✓&quot; दबाने के बाद ही नया पासवर्ड बनाने का विकल्प खुलेगा।
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Continue as Guest Skip (Hidden when completing mandatory Google Profile Update) */}
        {mode !== 'GOOGLE_PROFILE_UPDATE' && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
            >
              अभी छोड़ें, अतिथि (Guest) के रूप में देखें →
            </button>
          </div>
        )}

        {/* WhatsApp Support & Helpline */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 text-center">
          <a
            href={`https://wa.me/918770533925?text=${encodeURIComponent(
              `आपका बड़नगर वाले सामाजिक संस्था की वेबसाइट पर स्वागत हे आप गूगल साइन पर क्लिक कर आपकी जानकारी दर्ज कर वेबसाइट का उपयोग कर पाएंगे। किसी भी असुविधा होने पर 8770533925 पर व्हाट्सएप करे ।\nबड़नगर वाले सामाजिक संस्था द्वारा संचालित हम बड़नगर वाले के सभी सोशल मीडिया प्लेटफार्म से आप अवश्य जुड़े और अन्य से भी साझा करे ।\n\nफॉलो करें अन्य सोशल मीडिया पर.......\n\nवेबसाइट ->\nhttps://humbarnagarwale.ai.studio\n\nफेसबुक ग्रुप लिंक -> https://www.facebook.com/groups/humbarnagarwale\n\nफेसबुक पेज लिंक -> https://www.facebook.com/humbarnagarwale\n\nट्विटर लिंक -> https://twitter.com/humbarnagarwale\n\nइंस्टाग्राम लिंक -> https://www.instagram.com/humbarnagarwale\n\nथ्रेड लिंक >\nhttps://www.threads.net/@humbarnagarwale\n\nव्हाट्सएप लिंक-> https://whatsapp.com/channel/0029Va5p6DR8qJ02kyH8Jz1s\n\nयूट्यूब लिंक -> https://youtube.com/@humbarnagarwale?sub_confirmation=l\n\nबड़नगर बिज़नेस क्लब फेसबुक ग्रुप -> https://www.facebook.com/share/g/Cp7M7dnn52MVJdkp/`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 shadow-xs transition-all w-full"
          >
            <div className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs shrink-0 group-hover:scale-110 transition-transform">
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black text-emerald-950">हम बड़नगर वाले व्हाट्सएप्प पर उपलब्ध</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-xs tracking-wide text-emerald-900">8770533925</span>
                <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded-full">व्हाट्सएप्प करें</span>
              </div>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
};
