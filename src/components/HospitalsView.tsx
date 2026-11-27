import React, { useState, useMemo, useEffect } from 'react';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  HospitalCardRatingStrip,
  HospitalPatientReviewsModal,
} from './HospitalPatientReviewsModal';
import {
  Hospital,
  Plus,
  Search,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Edit3,
  Trash2,
  Navigation,
  Stethoscope,
  BedDouble,
  Ambulance,
  ShieldCheck,
  Pill,
  Activity,
  X,
  Crosshair,
  Loader2,
  MessageCircle,
  Sparkles,
  ImagePlus,
  IndianRupee,
  Building2,
  UserCheck,
  UserPlus,
  Users,
  Share2,
  Check,
  GraduationCap,
  BadgeCheck,
  ChevronRight,
  Star,
  MessageSquare,
} from 'lucide-react';
import {
  HospitalAvailabilityStatus,
  HospitalDoctor,
  HospitalListing,
  User as UserType,
} from '../types';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  saveAbandonedFormDraft,
  clearAbandonedFormDraft,
} from '../utils/abandonedDraftTracker';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

interface HospitalsViewProps {
  hospitals: HospitalListing[];
  currentUser?: UserType | null;
  isAdmin?: boolean;
  highlightedHospitalId?: string | null;
  onClearHighlightedHospital?: () => void;
  onAddHospital?: (
    hospital: Omit<HospitalListing, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateHospital?: (id: string, hospital: Partial<HospitalListing>) => Promise<void>;
  onDeleteHospital?: (id: string) => Promise<void>;
  onStartSelfListing?: (
    hospital: Omit<HospitalListing, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onOpenAuthModal?: () => void;
  onSubmitDoctorReview?: (
    hospitalId: string,
    doctorId: string,
    review: { rating: number; comment: string; userName: string }
  ) => Promise<void>;
  onDeleteDoctorReview?: (hospitalId: string, doctorId: string, reviewId: string) => Promise<void>;
  onSubmitHospitalReview?: (
    hospitalId: string,
    review: { rating: number; comment: string; userName: string; visitType?: string }
  ) => Promise<void>;
  onDeleteHospitalReview?: (hospitalId: string, reviewId: string) => Promise<void>;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

const HOSPITAL_TYPE_OPTIONS = [
  'मल्टीस्पेशलिटी अस्पताल',
  'निजी अस्पताल (Private)',
  'शासकीय अस्पताल (Govt)',
  'क्लिनिक / नर्सिंग होम',
  'मातृ एवं शिशु अस्पताल',
  'नेत्र / दंत चिकित्सालय',
  'पैथोलॉजी / डायग्नोस्टिक',
];

const FACILITY_OPTIONS = [
  '24x7 इमरजेंसी',
  'ICU / वेंटिलेटर',
  'ऑपरेशन थिएटर (OT)',
  'एम्बुलेंस सेवा',
  'पैथोलॉजी लैब',
  'डिजिटल एक्स-रे',
  'सोनोग्राफी (USG)',
  'ECG / CT स्कैन',
  'प्रसूति एवं डिलीवरी',
  'NICU (नवजात शिशु)',
  'ऑक्सीजन सप्लाई',
  'ब्लड सहायता',
  'मेडिकल स्टोर / फार्मेसी',
  'जनरल व प्राइवेट वार्ड',
  'आयुष्मान / कैशलेस इलाज',
  'पार्किंग व व्हीलचेयर',
];

const SPECIALTY_OPTIONS = [
  'जनरल फिजिशियन',
  'स्त्री एवं प्रसूति रोग',
  'बाल रोग विशेषज्ञ',
  'हड्डी एवं जोड़ रोग',
  'जनरल सर्जरी',
  'हृदय रोग (Cardiology)',
  'नेत्र रोग',
  'दंत चिकित्सा',
  'कान-नाक-गला (ENT)',
  'त्वचा रोग',
  'फिजियोथेरेपी',
  'आयुर्वेद / होम्योपैथी',
];

const BARNAGAR_AREA_CHIPS = [
  'स्टेशन रोड',
  'कोर्ट रोड',
  'बस स्टैंड',
  'एम.जी. रोड',
  'मंडी रोड',
  'उज्जैन रोड',
  'बदनावर रोड',
  'इंदौर रोड',
  'डाबरी चौक',
  'सुभाष चौक',
  'बड़नगर क्षेत्र',
];

const OPD_TIMING_PRESETS = [
  '24 घंटे (24x7 खुला)',
  'सुबह 9:00 – रात 9:00',
  'सुबह 10:00 – शाम 6:00',
  'सुबह 9:00 – 2:00 व शाम 5:00 – 8:00',
  'सोम–शनि (रविवार आपातकाल)',
];

const BED_CAPACITY_CHIPS = ['5+ बेड', '10+ बेड', '20+ बेड', '50+ बेड', '100+ बेड'];

const FEE_CHIPS = ['निःशुल्क (शासकीय)', '₹100', '₹200', '₹300', '₹500'];

const PAYMENT_MODE_OPTIONS = [
  'नकद (Cash)',
  'UPI / PhonePe',
  'आयुष्मान भारत कार्ड',
  'हेल्थ इंश्योरेंस',
];

const DOCTOR_DEGREE_CHIPS = [
  'MBBS',
  'MD',
  'MS',
  'BDS',
  'MDS',
  'BAMS',
  'BHMS',
  'DGO',
  'DCH',
  'BPT',
];

const DOCTOR_TIME_PRESETS = [
  'सुबह 10:00 – दोपहर 2:00',
  'शाम 5:00 – रात 8:00',
  'सुबह 10–2 व शाम 5–8',
  'सुबह 9:00 – शाम 6:00',
  '24x7 ऑन कॉल',
];

const AVAILABILITY_STATUS_OPTIONS: {
  id: HospitalAvailabilityStatus;
  label: string;
  shortLabel: string;
  activeClass: string;
  badgeClass: string;
}[] = [
  {
    id: 'OPEN_24X7',
    label: '24x7 खुला (आपातकालीन)',
    shortLabel: '24x7 खुला',
    activeClass: 'bg-emerald-600 text-white border-emerald-700 shadow-xs',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    id: 'OPEN_NOW',
    label: 'अभी खुला है (OPD चालू)',
    shortLabel: 'खुला है',
    activeClass: 'bg-blue-600 text-white border-blue-700 shadow-xs',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  {
    id: 'ON_CALL',
    label: 'कॉल / अपॉइंटमेंट पर',
    shortLabel: 'कॉल पर उपलब्ध',
    activeClass: 'bg-amber-500 text-white border-amber-600 shadow-xs',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'CLOSED',
    label: 'अस्थायी बंद',
    shortLabel: 'बंद है',
    activeClass: 'bg-rose-600 text-white border-rose-700 shadow-xs',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
];

const compressHospitalPhoto = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const MAX_DIM = 960;
          let width = img.width;
          let height = img.height;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(reader.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(reader.result as string);
        }
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('फोटो पढ़ने में त्रुटि हुई'));
    reader.readAsDataURL(file);
  });
};

type HospitalFormState = Omit<HospitalListing, 'id' | 'createdAt' | 'updatedAt'>;

const createEmptyHospitalForm = (): HospitalFormState => ({
  name: '',
  hospitalType: HOSPITAL_TYPE_OPTIONS[0],
  chiefDoctor: '',
  phoneNumber: '',
  emergencyPhone: '',
  whatsappNumber: '',
  area: '',
  address: '',
  landmark: '',
  mapUrl: '',
  latitude: undefined,
  longitude: undefined,
  availabilityStatus: 'OPEN_24X7',
  opdTimings: OPD_TIMING_PRESETS[0],
  isOpen24x7: true,
  bedsAvailable: true,
  bedCapacityLabel: '',
  icuAvailable: false,
  doctorAvailableNow: true,
  ambulanceReady: false,
  ayushmanAccepted: false,
  pharmacy24x7: false,
  facilities: ['24x7 इमरजेंसी'],
  specialties: [],
  doctors: [],
  consultationFee: '',
  paymentModes: ['नकद (Cash)', 'UPI / PhonePe'],
  photoUrl: '',
  notes: '',
});

export const HospitalsView: React.FC<HospitalsViewProps> = ({
  hospitals,
  currentUser = null,
  isAdmin = false,
  highlightedHospitalId = null,
  onClearHighlightedHospital,
  onAddHospital,
  onUpdateHospital,
  onDeleteHospital,
  onStartSelfListing,
  onOpenAuthModal,
  onSubmitDoctorReview,
  onDeleteDoctorReview,
  onSubmitHospitalReview,
  onDeleteHospitalReview,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const [reviewModalHospitalId, setReviewModalHospitalId] = useState<string | null>(null);
  const activeReviewHospital = useMemo(
    () => (reviewModalHospitalId ? hospitals.find((h) => h.id === reviewModalHospitalId) || null : null),
    [hospitals, reviewModalHospitalId]
  );
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<
    'ALL' | 'OPEN_24X7' | 'BEDS' | 'ICU' | 'AYUSHMAN' | 'AMBULANCE'
  >('ALL');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingHospitalId, setEditingHospitalId] = useState<string | null>(null);
  const [formState, setFormState] = useState<HospitalFormState>(createEmptyHospitalForm());
  const [customFacilityInput, setCustomFacilityInput] = useState('');
  const [customSpecialtyInput, setCustomSpecialtyInput] = useState('');
  const [capturingGps, setCapturingGps] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Share link feedback
  const [copiedHospitalId, setCopiedHospitalId] = useState<string | null>(null);

  // Doctors Management Modal state (Admin & Assigned Promoter only)
  const [doctorsModalHospitalId, setDoctorsModalHospitalId] = useState<string | null>(null);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [doctorForm, setDoctorForm] = useState<{
    name: string;
    degree: string;
    specialty: string;
    visitingTime: string;
    photoUrl: string;
    isVerified: boolean;
  }>({
    name: '',
    degree: '',
    specialty: '',
    visitingTime: '',
    photoUrl: '',
    isVerified: false,
  });
  const [uploadingDoctorPhoto, setUploadingDoctorPhoto] = useState(false);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [doctorFormError, setDoctorFormError] = useState<string | null>(null);
  const [togglingVerifyDocKey, setTogglingVerifyDocKey] = useState<string | null>(null);
  const [selectedDoctorDetail, setSelectedDoctorDetail] = useState<{
    hospitalId: string;
    doctorId: string;
  } | null>(null);

  // Patient Rating & Feedback state for Doctor Details View
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewHoverRating, setReviewHoverRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewPatientName, setReviewPatientName] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const RATING_LABELS: Record<number, string> = {
    1: 'सुधार की आवश्यकता',
    2: 'औसत अनुभव',
    3: 'ठीक अनुभव',
    4: 'अच्छा अनुभव',
    5: 'बहुत बढ़िया / उत्कृष्ट',
  };

  useEffect(() => {
    if (!selectedDoctorDetail) return;
    setReviewError(null);
    setReviewSuccess(null);
    setReviewHoverRating(0);
    if (currentUser?.fullName) {
      setReviewPatientName(currentUser.fullName);
    }
  }, [selectedDoctorDetail?.hospitalId, selectedDoctorDetail?.doctorId, currentUser?.fullName]);

  const doctorsModalHospital = useMemo(
    () => hospitals.find((h) => h.id === doctorsModalHospitalId) || null,
    [hospitals, doctorsModalHospitalId]
  );

  const activeDoctorDetail = useMemo(() => {
    if (!selectedDoctorDetail) return null;
    const hospital = hospitals.find((h) => h.id === selectedDoctorDetail.hospitalId);
    if (!hospital) return null;
    const doctor = (hospital.doctors || []).find((d) => d.id === selectedDoctorDetail.doctorId);
    if (!doctor) return null;
    return { hospital, doctor };
  }, [hospitals, selectedDoctorDetail]);

  const handleDoctorReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoctorDetail || !onSubmitDoctorReview) return;
    const cleanComment = reviewComment.trim();
    const cleanName = (reviewPatientName || currentUser?.fullName || '').trim() || 'बड़नगर मरीज';
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError('कृपया 1 से 5 स्टार के बीच रेटिंग चुनें।');
      return;
    }
    if (cleanComment.length < 2) {
      setReviewError('कृपया डॉक्टर के साथ अपना अनुभव या सुझाव लिखें।');
      return;
    }
    setSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      await onSubmitDoctorReview(activeDoctorDetail.hospital.id, activeDoctorDetail.doctor.id, {
        rating: reviewRating,
        comment: cleanComment,
        userName: cleanName,
      });
      setReviewComment('');
      setReviewRating(5);
      setReviewSuccess('आपकी रेटिंग और फीडबैक सफलतापूर्वक दर्ज हो गया है! धन्यवाद।');
      window.setTimeout(() => setReviewSuccess(null), 4000);
    } catch (err: any) {
      setReviewError(err?.message || 'रेटिंग सहेजने में समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteDoctorReviewClick = async (reviewId: string) => {
    if (!activeDoctorDetail || !onDeleteDoctorReview) return;
    setDeletingReviewId(reviewId);
    setReviewError(null);
    try {
      await onDeleteDoctorReview(activeDoctorDetail.hospital.id, activeDoctorDetail.doctor.id, reviewId);
    } catch (err: any) {
      setReviewError(err?.message || 'समीक्षा हटाने में समस्या आई।');
    } finally {
      setDeletingReviewId(null);
    }
  };

  // Scroll smoothly to deep-linked hospital/clinic card
  useEffect(() => {
    if (!highlightedHospitalId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`hospital-card-${highlightedHospitalId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [highlightedHospitalId, hospitals.length]);

  // Admin Promoter Assignment Modal state
  const [promoterModalHospital, setPromoterModalHospital] = useState<HospitalListing | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<UserType[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [promoterForm, setPromoterForm] = useState<{
    promoterUserId: string;
    promoterName: string;
    promoterUsername: string;
    promoterMobile: string;
  }>({
    promoterUserId: '',
    promoterName: '',
    promoterUsername: '',
    promoterMobile: '',
  });
  const [savingPromoter, setSavingPromoter] = useState(false);
  const [promoterMessage, setPromoterMessage] = useState<string | null>(null);

  const normalizeMobile10 = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);

  const isAssignedPromoter = (h: HospitalListing): boolean => {
    if (!currentUser) return false;
    const myId = String(currentUser.id || '').trim();
    const myMobile = normalizeMobile10(currentUser.mobile);
    const myUsername = String(currentUser.username || '').trim().replace(/^@+/, '').toLowerCase();

    const pId = String(h.promoterUserId || '').trim();
    const pMobile = normalizeMobile10(h.promoterMobile);
    const pUsername = String(h.promoterUsername || '').trim().replace(/^@+/, '').toLowerCase();

    if (pId && myId && pId === myId) return true;
    if (pMobile && myMobile && pMobile.length === 10 && pMobile === myMobile) return true;
    if (pUsername && myUsername && pUsername === myUsername) return true;
    return false;
  };

  const canEditHospital = (h: HospitalListing): boolean => {
    return Boolean(isAdmin || isAssignedPromoter(h));
  };

  const openPromoterModal = async (h: HospitalListing) => {
    setPromoterModalHospital(h);
    setPromoterForm({
      promoterUserId: h.promoterUserId || '',
      promoterName: h.promoterName || '',
      promoterUsername: (h.promoterUsername || '').replace(/^@+/, ''),
      promoterMobile: h.promoterMobile || '',
    });
    setUserSearchQuery('');
    setPromoterMessage(null);
    if (registeredUsers.length === 0) {
      setLoadingUsers(true);
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.users)) {
            setRegisteredUsers(data.users);
          }
        }
      } catch {
        // Ignore fetch errors; admin can still type manually
      } finally {
        setLoadingUsers(false);
      }
    }
  };

  const handleSavePromoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoterModalHospital || !onUpdateHospital) return;
    const cleanName = promoterForm.promoterName.trim();
    const cleanMobile = normalizeMobile10(promoterForm.promoterMobile);
    const cleanUsername = promoterForm.promoterUsername.trim().replace(/^@+/, '').toLowerCase();
    if (!cleanName || (!cleanMobile && !cleanUsername)) {
      setPromoterMessage('कृपया प्रमोटर का नाम और 10 अंकों का मोबाइल नंबर या यूजर ID चुनें/दर्ज करें।');
      return;
    }
    setSavingPromoter(true);
    setPromoterMessage(null);
    try {
      await onUpdateHospital(promoterModalHospital.id, {
        promoterUserId: promoterForm.promoterUserId || undefined,
        promoterName: cleanName,
        promoterUsername: cleanUsername || undefined,
        promoterMobile: cleanMobile || undefined,
        promoterAssignedAt: new Date().toISOString(),
      });
      setPromoterModalHospital(null);
    } catch (err: any) {
      setPromoterMessage(err?.message || 'प्रमोटर सहेजने में समस्या आई।');
    } finally {
      setSavingPromoter(false);
    }
  };

  const handleRemovePromoter = async () => {
    if (!promoterModalHospital || !onUpdateHospital) return;
    setSavingPromoter(true);
    try {
      await onUpdateHospital(promoterModalHospital.id, {
        promoterUserId: '',
        promoterName: '',
        promoterUsername: '',
        promoterMobile: '',
        promoterAssignedAt: '',
      });
      setPromoterModalHospital(null);
    } finally {
      setSavingPromoter(false);
    }
  };

  const filteredRegisteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return registeredUsers.slice(0, 12);
    return registeredUsers
      .filter((u) => {
        const hay = `${u.fullName || ''} ${u.mobile || ''} ${u.username || ''} ${u.wardLocality || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 20);
  }, [registeredUsers, userSearchQuery]);

  const {
    title: rawHeaderTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader('hospitals', {
    title: 'अस्पताल और क्लिनिक',
    subtitle:
      'बड़नगर के अस्पताल और क्लिनिक — उपलब्धता, चिकित्सा सुविधाएँ, डॉक्टर, परामर्श समय और सीधा गूगल मैप लोकेशन',
  });

  const headerTitle =
    rawHeaderTitle === 'बड़नगर अस्पताल निर्देशिका' ? 'अस्पताल और क्लिनिक' : rawHeaderTitle;

  const buildHospitalDraftPayload = (s: HospitalFormState): Record<string, unknown> => ({
    'अस्पताल/क्लिनिक का नाम': s.name,
    'अस्पताल प्रकार': s.hospitalType,
    'मुख्य डॉक्टर': s.chiefDoctor,
    'संपर्क नंबर': s.phoneNumber,
    'इमरजेंसी नंबर': s.emergencyPhone,
    'WhatsApp नंबर': s.whatsappNumber,
    'क्षेत्र': s.area,
    'पूरा पता': s.address,
    'लैंडमार्क': s.landmark,
    'OPD समय': s.opdTimings,
    'परामर्श शुल्क': s.consultationFee,
    'सुविधाएँ': s.facilities,
    'विशेषज्ञता': s.specialties,
    'विशेष नोट्स': s.notes,
    'फोटो': s.photoUrl,
  });

  const persistHospitalHalfFilledDraft = (useBeacon = false) => {
    if (editingHospitalId || isAdmin || !currentUser) return;
    saveAbandonedFormDraft({
      currentUser,
      module: 'hospitals',
      stage: 'HALF_FILLED_FORM',
      formData: buildHospitalDraftPayload(formState),
      ignoreKeysForMeaningfulness: ['अस्पताल प्रकार', 'OPD समय', 'सुविधाएँ'],
      useBeacon,
    });
  };

  useEffect(() => {
    if (!showFormModal || editingHospitalId || isAdmin || !currentUser) return;
    const timer = setTimeout(() => {
      persistHospitalHalfFilledDraft(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [showFormModal, editingHospitalId, isAdmin, currentUser, formState]);

  useEffect(() => {
    if (!showFormModal || editingHospitalId || isAdmin || !currentUser) return;
    const handleUnload = () => persistHospitalHalfFilledDraft(true);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [showFormModal, editingHospitalId, isAdmin, currentUser, formState]);

  const closeHospitalFormModal = () => {
    persistHospitalHalfFilledDraft(false);
    setShowFormModal(false);
    setEditingHospitalId(null);
  };

  const openAddModal = () => {
    if (!isAdmin && !currentUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setEditingHospitalId(null);
    const empty = createEmptyHospitalForm();
    if (!isAdmin && currentUser?.mobile) {
      empty.phoneNumber = String(currentUser.mobile).replace(/\D/g, '').slice(-10);
    }
    setFormState(empty);
    setCustomFacilityInput('');
    setCustomSpecialtyInput('');
    setGpsStatusMsg(null);
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (h: HospitalListing) => {
    setEditingHospitalId(h.id);
    setFormState({
      name: h.name || '',
      hospitalType: h.hospitalType || HOSPITAL_TYPE_OPTIONS[0],
      chiefDoctor: h.chiefDoctor || '',
      phoneNumber: h.phoneNumber || '',
      emergencyPhone: h.emergencyPhone || '',
      whatsappNumber: h.whatsappNumber || '',
      area: h.area || '',
      address: h.address || '',
      landmark: h.landmark || '',
      mapUrl: h.mapUrl || '',
      latitude: h.latitude,
      longitude: h.longitude,
      availabilityStatus: h.availabilityStatus || 'OPEN_24X7',
      opdTimings: h.opdTimings || '',
      isOpen24x7: Boolean(h.isOpen24x7),
      bedsAvailable: Boolean(h.bedsAvailable),
      bedCapacityLabel: h.bedCapacityLabel || '',
      icuAvailable: Boolean(h.icuAvailable),
      doctorAvailableNow: Boolean(h.doctorAvailableNow),
      ambulanceReady: Boolean(h.ambulanceReady),
      ayushmanAccepted: Boolean(h.ayushmanAccepted),
      pharmacy24x7: Boolean(h.pharmacy24x7),
      facilities: Array.isArray(h.facilities) ? [...h.facilities] : [],
      specialties: Array.isArray(h.specialties) ? [...h.specialties] : [],
      doctors: Array.isArray(h.doctors) ? [...h.doctors] : [],
      consultationFee: h.consultationFee || '',
      paymentModes: Array.isArray(h.paymentModes) ? [...h.paymentModes] : [],
      photoUrl: h.photoUrl || '',
      notes: h.notes || '',
    });
    setCustomFacilityInput('');
    setCustomSpecialtyInput('');
    setGpsStatusMsg(null);
    setFormError(null);
    setShowFormModal(true);
  };

  const resetDoctorForm = () => {
    setEditingDoctorId(null);
    setDoctorForm({
      name: '',
      degree: '',
      specialty: '',
      visitingTime: '',
      photoUrl: '',
      isVerified: false,
    });
    setDoctorFormError(null);
  };

  const openDoctorsModal = (h: HospitalListing) => {
    if (!canEditHospital(h)) return;
    setDoctorsModalHospitalId(h.id);
    resetDoctorForm();
  };

  const handleDoctorPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoctorPhoto(true);
    setDoctorFormError(null);
    try {
      const compressed = await compressHospitalPhoto(file);
      setDoctorForm((prev) => ({ ...prev, photoUrl: compressed }));
    } catch {
      setDoctorFormError('डॉक्टर की फोटो अपलोड करने में समस्या आई।');
    } finally {
      setUploadingDoctorPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorsModalHospital || !onUpdateHospital || !canEditHospital(doctorsModalHospital)) return;
    const cleanName = doctorForm.name.trim();
    const cleanDegree = doctorForm.degree.trim();
    const cleanTime = doctorForm.visitingTime.trim();
    if (!cleanName) {
      setDoctorFormError('कृपया डॉक्टर का नाम दर्ज करें।');
      return;
    }
    if (!cleanDegree) {
      setDoctorFormError('कृपया डॉक्टर की डिग्री चुनें या दर्ज करें।');
      return;
    }
    if (!cleanTime) {
      setDoctorFormError('कृपया डॉक्टर के देखने का समय चुनें या दर्ज करें।');
      return;
    }

    const existingDoctors = Array.isArray(doctorsModalHospital.doctors)
      ? [...doctorsModalHospital.doctors]
      : [];
    const existingEditingDoc = editingDoctorId
      ? existingDoctors.find((d) => d.id === editingDoctorId)
      : undefined;

    const nextDoctor: HospitalDoctor = {
      id: editingDoctorId || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      degree: cleanDegree,
      specialty: doctorForm.specialty.trim() || undefined,
      visitingTime: cleanTime,
      photoUrl: doctorForm.photoUrl.trim() || undefined,
      isVerified: isAdmin ? Boolean(doctorForm.isVerified) : Boolean(existingEditingDoc?.isVerified),
    };

    const nextDoctors = editingDoctorId
      ? existingDoctors.map((d) => (d.id === editingDoctorId ? nextDoctor : d))
      : [...existingDoctors, nextDoctor];

    setSavingDoctor(true);
    setDoctorFormError(null);
    try {
      await onUpdateHospital(doctorsModalHospital.id, { doctors: nextDoctors });
      resetDoctorForm();
    } catch (err: any) {
      setDoctorFormError(err?.message || 'डॉक्टर की जानकारी सहेजने में त्रुटि हुई।');
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleToggleDoctorVerified = async (hospital: HospitalListing, doctorId: string) => {
    if (!isAdmin || !onUpdateHospital) return;
    const key = `${hospital.id}:${doctorId}`;
    const existingDoctors = Array.isArray(hospital.doctors) ? hospital.doctors : [];
    const target = existingDoctors.find((d) => d.id === doctorId);
    if (!target) return;

    const nextVerified = !Boolean(target.isVerified);
    const nextDoctors = existingDoctors.map((d) =>
      d.id === doctorId ? { ...d, isVerified: nextVerified } : d
    );

    setTogglingVerifyDocKey(key);
    try {
      await onUpdateHospital(hospital.id, { doctors: nextDoctors });
      if (editingDoctorId === doctorId && doctorsModalHospitalId === hospital.id) {
        setDoctorForm((prev) => ({ ...prev, isVerified: nextVerified }));
      }
    } finally {
      setTogglingVerifyDocKey(null);
    }
  };

  const handleDeleteDoctor = async (doctorId: string) => {
    if (!doctorsModalHospital || !onUpdateHospital || !canEditHospital(doctorsModalHospital)) return;
    const nextDoctors = (doctorsModalHospital.doctors || []).filter((d) => d.id !== doctorId);
    setSavingDoctor(true);
    try {
      await onUpdateHospital(doctorsModalHospital.id, { doctors: nextDoctors });
      if (editingDoctorId === doctorId) resetDoctorForm();
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleShareHospital = async (h: HospitalListing) => {
    const shareUrl = `${window.location.origin}/hospitals/${encodeURIComponent(h.id)}`;
    const doctorsCount = Array.isArray(h.doctors) ? h.doctors.length : 0;
    const shareLines = [
      `🏥 ${h.name} (${h.hospitalType})`,
      h.chiefDoctor ? `👨‍⚕️ मुख्य डॉक्टर: ${h.chiefDoctor}` : '',
      doctorsCount > 0 ? `🩺 डॉक्टरों की संख्या: ${doctorsCount}` : '',
      `📞 संपर्क: ${h.phoneNumber}`,
      h.opdTimings ? `⏰ समय: ${h.opdTimings}` : '',
      `📍 पता: ${h.address}`,
      `पूरी जानकारी व लोकेशन देखें:`,
    ].filter(Boolean);
    const shareBody = shareLines.join('\n');
    const shareText = `${shareBody} ${shareUrl}`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${h.name} — बड़नगर अस्पताल और क्लिनिक`,
          text: shareBody,
          url: shareUrl,
        });
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopiedHospitalId(h.id);
      window.setTimeout(() => {
        setCopiedHospitalId((prev) => (prev === h.id ? null : prev));
      }, 2800);
    } catch {
      setCopiedHospitalId(h.id);
      window.setTimeout(() => {
        setCopiedHospitalId((prev) => (prev === h.id ? null : prev));
      }, 2800);
    }
  };

  const toggleArrayChip = (
    field: 'facilities' | 'specialties' | 'paymentModes',
    value: string
  ) => {
    setFormState((prev) => {
      const list = prev[field];
      const exists = list.includes(value);
      return {
        ...prev,
        [field]: exists ? list.filter((item) => item !== value) : [...list, value],
      };
    });
  };

  const handleAddCustomFacility = () => {
    const val = customFacilityInput.trim();
    if (!val) return;
    if (!formState.facilities.includes(val)) {
      setFormState((prev) => ({ ...prev, facilities: [...prev.facilities, val] }));
    }
    setCustomFacilityInput('');
  };

  const handleAddCustomSpecialty = () => {
    const val = customSpecialtyInput.trim();
    if (!val) return;
    if (!formState.specialties.includes(val)) {
      setFormState((prev) => ({ ...prev, specialties: [...prev.specialties, val] }));
    }
    setCustomSpecialtyInput('');
  };

  const handleCaptureGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatusMsg('आपके ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है। कृपया Google Maps लिंक पेस्ट करें।');
      return;
    }
    setCapturingGps(true);
    setGpsStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const googleMapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
        setFormState((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng,
          mapUrl: googleMapsLink,
        }));
        setGpsStatusMsg(`लोकेशन कैप्चर हो गई (${lat}, ${lng})`);
        setCapturingGps(false);
      },
      () => {
        setGpsStatusMsg('लोकेशन अनुमति नहीं मिली। कृपया ब्राउज़र में Location ON करें या Google Maps लिंक डालें।');
        setCapturingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressHospitalPhoto(file);
      setFormState((prev) => ({ ...prev, photoUrl: compressed }));
    } catch {
      setFormError('फोटो अपलोड करने में समस्या आई।');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isAdmin && !editingHospitalId && !currentUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    if (!formState.name.trim()) {
      setFormError('कृपया अस्पताल या क्लिनिक का नाम दर्ज करें।');
      return;
    }
    if (!formState.phoneNumber.trim()) {
      setFormError('कृपया मुख्य संपर्क फोन नंबर दर्ज करें।');
      return;
    }

    const cleanAddress =
      formState.address.trim() ||
      (formState.area ? `${formState.area}, बड़नगर` : 'बड़नगर, जिला उज्जैन');

    const payload: HospitalFormState = {
      ...formState,
      name: formState.name.trim(),
      chiefDoctor: formState.chiefDoctor?.trim() || undefined,
      phoneNumber: formState.phoneNumber.trim(),
      emergencyPhone: formState.emergencyPhone?.trim() || undefined,
      whatsappNumber: formState.whatsappNumber?.trim() || undefined,
      area: formState.area?.trim() || undefined,
      address: cleanAddress,
      landmark: formState.landmark?.trim() || undefined,
      mapUrl: formState.mapUrl?.trim() || undefined,
      opdTimings: formState.opdTimings?.trim() || undefined,
      bedCapacityLabel: formState.bedCapacityLabel?.trim() || undefined,
      consultationFee: formState.consultationFee?.trim() || undefined,
      photoUrl: formState.photoUrl?.trim() || undefined,
      notes: formState.notes?.trim() || undefined,
      isOpen24x7: formState.availabilityStatus === 'OPEN_24X7' || formState.isOpen24x7,
    };

    setSubmitting(true);
    try {
      if (editingHospitalId && onUpdateHospital) {
        await onUpdateHospital(editingHospitalId, payload);
      } else if (isAdmin && onAddHospital) {
        await onAddHospital(payload);
      } else if (onStartSelfListing) {
        await onStartSelfListing(payload);
        clearAbandonedFormDraft({
          currentUser,
          module: 'hospitals',
          stage: 'HALF_FILLED_FORM',
        });
      }
      setShowFormModal(false);
      setEditingHospitalId(null);
      setFormState(createEmptyHospitalForm());
    } catch (err: any) {
      setFormError(err?.message || 'अस्पताल जानकारी सहेजने में त्रुटि हुई।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusSwitch = async (
    hospital: HospitalListing,
    nextStatus: HospitalAvailabilityStatus
  ) => {
    if (!canEditHospital(hospital) || !onUpdateHospital) return;
    await onUpdateHospital(hospital.id, {
      availabilityStatus: nextStatus,
      isOpen24x7: nextStatus === 'OPEN_24X7',
    });
  };

  const publicHospitals = useMemo(
    () =>
      hospitals.filter(
        (h) => !h.isHidden && (!h.approvalStatus || h.approvalStatus === 'APPROVED')
      ),
    [hospitals]
  );

  const focusedHospitalObj = useMemo(
    () =>
      highlightedHospitalId
        ? publicHospitals.find((h) => h.id === highlightedHospitalId)
        : undefined,
    [highlightedHospitalId, publicHospitals]
  );

  const filteredHospitals = useMemo(() => {
    if (focusedHospitalObj) return [focusedHospitalObj];
    return publicHospitals.filter((h) => {
      if (selectedType !== 'ALL' && h.hospitalType !== selectedType) return false;
      if (quickFilter === 'OPEN_24X7' && h.availabilityStatus !== 'OPEN_24X7' && !h.isOpen24x7)
        return false;
      if (quickFilter === 'BEDS' && !h.bedsAvailable) return false;
      if (quickFilter === 'ICU' && !h.icuAvailable) return false;
      if (quickFilter === 'AYUSHMAN' && !h.ayushmanAccepted) return false;
      if (quickFilter === 'AMBULANCE' && !h.ambulanceReady) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const haystack = [
          h.name,
          h.hospitalType,
          h.chiefDoctor || '',
          h.address,
          h.area || '',
          h.landmark || '',
          h.phoneNumber,
          ...(h.facilities || []),
          ...(h.specialties || []),
          ...(h.doctors || []).map((d) => `${d.name} ${d.degree} ${d.specialty || ''} ${d.visitingTime}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [hospitals, focusedHospitalObj, selectedType, quickFilter, search]);

  const hospitalPagination = useListPagination(filteredHospitals, {
    initialCount: 10,
    step: 10,
    resetKey: `${selectedType}|${quickFilter}|${search}|${highlightedHospitalId || ''}`,
  });

  const getStatusMeta = (status: HospitalAvailabilityStatus) =>
    AVAILABILITY_STATUS_OPTIONS.find((s) => s.id === status) || AVAILABILITY_STATUS_OPTIONS[0];

  const buildMapsHref = (h: HospitalListing): string => {
    if (h.mapUrl && /^https?:\/\//i.test(h.mapUrl)) return h.mapUrl;
    if (typeof h.latitude === 'number' && typeof h.longitude === 'number') {
      return `https://www.google.com/maps?q=${h.latitude},${h.longitude}`;
    }
    const query = encodeURIComponent(`${h.name}, ${h.address || 'बड़नगर, मध्य प्रदेश'}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Hospital className="w-6 h-6 text-emerald-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
              {publicHospitals.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {publicHospitals.length} अस्पताल व क्लिनिक
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="light"
              />
            )}
            {(isAdmin ? onAddHospital : onStartSelfListing) && (
              <button
                type="button"
                onClick={openAddModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {isAdmin
                    ? 'नया अस्पताल / क्लिनिक जोड़ें (Admin)'
                    : currentUser
                    ? 'अस्पताल / क्लिनिक जोड़ें'
                    : 'लॉगिन कर अस्पताल / क्लिनिक जोड़ें'}
                </span>
              </button>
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

      {/* Empty State when no hospitals have been added yet */}
      {publicHospitals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-10 text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
            <Hospital className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-base font-black text-slate-900">
              अभी कोई अस्पताल या क्लिनिक सूचीबद्ध नहीं है
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isAdmin
                ? 'यह "अस्पताल और क्लिनिक" सेक्शन अभी खाली है। नीचे दिए गए बटन पर क्लिक करके अस्पताल या क्लिनिक की प्रोफाइल बनाएं।'
                : 'लॉगिन कर अपने अस्पताल या क्लिनिक की जानकारी जोड़ें — व्यावसायिक सहयोग फॉर्म व एडमिन अप्रूवल के बाद यह यहाँ लाइव हो जाएगा।'}
            </p>
          </div>
          {(isAdmin ? onAddHospital : onStartSelfListing) && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>पहला अस्पताल / क्लिनिक जोड़ें</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Search & Quick Click Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="अस्पताल या क्लिनिक का नाम, डॉक्टर, सुविधा (ICU, एक्स-रे), या क्षेत्र से खोजें..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
              />
            </div>

            {/* Availability & Facility Quick Filter Bar + Hospital Type Filter */}
            {(() => {
              const quickFilterBase = [
                { id: 'hosp_qf:OPEN_24X7', filterKey: 'OPEN_24X7' as const, label: '🟢 24x7 खुले' },
                { id: 'hosp_qf:BEDS', filterKey: 'BEDS' as const, label: '🛏️ बेड उपलब्ध' },
                { id: 'hosp_qf:ICU', filterKey: 'ICU' as const, label: '🏥 ICU / वेंटिलेटर' },
                { id: 'hosp_qf:AYUSHMAN', filterKey: 'AYUSHMAN' as const, label: '💳 आयुष्मान मान्य' },
                { id: 'hosp_qf:AMBULANCE', filterKey: 'AMBULANCE' as const, label: '🚑 एम्बुलेंस तैयार' },
              ];
              const typeFilterBase = HOSPITAL_TYPE_OPTIONS.map((t) => ({
                id: `hosp_type:${t}`,
                typeKey: t,
                label: t,
              }));
              const orderedQuickFilters = orderSubSectionItems(quickFilterBase, subSectionOrder);
              const orderedTypeFilters = orderSubSectionItems(typeFilterBase, subSectionOrder);
              const visibleQuickFilters = orderedQuickFilters.filter(
                (f) => !hiddenSubSections.includes(f.id)
              );
              const visibleTypeFilters = orderedTypeFilters.filter(
                (t) => !hiddenSubSections.includes(t.id)
              );
              const allControlItems = [
                ...orderedQuickFilters.map((f) => ({ id: f.id, label: f.label })),
                ...orderedTypeFilters.map((t) => ({ id: t.id, label: t.label })),
              ];
              const hiddenHospBarCount = allControlItems.filter((it) =>
                hiddenSubSections.includes(it.id)
              ).length;

              return (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setQuickFilter('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                          quickFilter === 'ALL'
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        सभी अस्पताल व क्लिनिक
                      </button>
                      {visibleQuickFilters.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setQuickFilter(f.filterKey)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                            quickFilter === f.filterKey
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                      <InlineSubSectionBarTrigger
                        hiddenCount={hiddenHospBarCount}
                        isOpen={showSubBarControls}
                        onClick={() => setShowSubBarControls((prev) => !prev)}
                      />
                    )}
                  </div>

                  {/* Hospital Type Filter */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setSelectedType('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                        selectedType === 'ALL'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      सभी प्रकार
                    </button>
                    {visibleTypeFilters.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedType(t.typeKey)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                          selectedType === t.typeKey
                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
                    <InlineSubSectionBarControls
                      title="अस्पताल व क्लिनिक — लेफ्ट-राइट फ़िल्टर लाइन आगे-पीछे व हाइड (Admin)"
                      items={allControlItems}
                      hiddenSubSections={hiddenSubSections}
                      onToggleHidden={(subId) => {
                        if (
                          quickFilter !== 'ALL' &&
                          `hosp_qf:${quickFilter}` === subId &&
                          !hiddenSubSections.includes(subId)
                        ) {
                          setQuickFilter('ALL');
                        }
                        if (
                          selectedType !== 'ALL' &&
                          `hosp_type:${selectedType}` === subId &&
                          !hiddenSubSections.includes(subId)
                        ) {
                          setSelectedType('ALL');
                        }
                        onToggleSubSectionHidden?.(subId);
                      }}
                      onMoveOrder={onUpdateSubSectionOrder}
                      isOpen={showSubBarControls}
                      onClose={() => setShowSubBarControls(false)}
                    />
                  )}
                </div>
              );
            })()}
          </div>

          {/* Focused Single Hospital Top Bar (when opened via /hospitals/:id) */}
          {focusedHospitalObj && (
            <div className="rounded-2xl border-2 border-blue-400 bg-blue-50/90 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[11px] font-black text-blue-900 block">
                  🏥 चयनित अस्पताल / क्लिनिक: {focusedHospitalObj.name}
                </span>
                <span className="text-[11px] text-slate-600 block">
                  {focusedHospitalObj.address}
                </span>
              </div>
              {onClearHighlightedHospital && (
                <button
                  type="button"
                  onClick={onClearHighlightedHospital}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-blue-300 text-slate-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
                >
                  ← सभी अस्पताल व क्लिनिक देखें
                </button>
              )}
            </div>
          )}

          {/* Hospital Cards Grid */}
          {filteredHospitals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              चयनित फ़िल्टर या खोज के अनुसार कोई अस्पताल नहीं मिला।
            </div>
          ) : (
            <>
            <div className={`grid grid-cols-1 ${focusedHospitalObj ? '' : 'md:grid-cols-2'} gap-4`}>
              {hospitalPagination.visibleItems.map((h) => {
                const statusMeta = getStatusMeta(h.availabilityStatus);
                const dialNumber = h.phoneNumber.replace(/[^0-9+]/g, '');
                const whatsappClean = (h.whatsappNumber || '').replace(/[^0-9]/g, '');
                const mapsHref = buildMapsHref(h);

                const isMyPromotedClinic = isAssignedPromoter(h);
                const canEditThisCard = canEditHospital(h);
                const isHighlighted = Boolean(highlightedHospitalId && highlightedHospitalId === h.id);

                return (
                  <div
                    key={h.id}
                    id={`hospital-card-${h.id}`}
                    className={`bg-white rounded-2xl border shadow-2xs overflow-hidden flex flex-col justify-between transition ${
                      isHighlighted
                        ? 'border-blue-600 ring-4 ring-blue-100 shadow-md'
                        : isMyPromotedClinic
                          ? 'border-emerald-400 ring-2 ring-emerald-100'
                          : 'border-slate-200'
                    }`}
                  >
                    {h.photoUrl && (
                      <div className="h-40 w-full bg-slate-100 overflow-hidden relative">
                        <img
                          src={h.photoUrl}
                          alt={h.name}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2.5 left-2.5 text-[10px] font-bold px-2.5 py-1 rounded-lg border shadow-xs ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.shortLabel}
                        </span>
                      </div>
                    )}

                    <div className="p-4 space-y-3 flex-1">
                      {/* Promoter Banner when current user is the assigned promoter */}
                      {isMyPromotedClinic && !isAdmin && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                          <div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-900">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>आप इस अस्पताल/क्लिनिक के प्रमोटर हैं</span>
                          </div>
                          {onUpdateHospital && (
                            <button
                              type="button"
                              onClick={() => openEditModal(h)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shrink-0 transition"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>जानकारी अपडेट करें</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Title & Admin/Promoter Controls */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-100">
                              {h.hospitalType}
                            </span>
                            {!h.photoUrl && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.shortLabel}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-black text-slate-900 mt-1 leading-snug">
                            {h.name}
                          </h3>
                          {h.chiefDoctor && (
                            <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5 font-medium">
                              <Stethoscope className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{h.chiefDoctor}</span>
                            </p>
                          )}
                        </div>

                        {(isAdmin || isMyPromotedClinic) && (
                          <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                            {canEditThisCard && onUpdateHospital && (
                              <button
                                type="button"
                                onClick={() => openDoctorsModal(h)}
                                className="px-2 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-600 hover:text-white transition cursor-pointer"
                                title="डॉक्टरों की सूची जोड़ें या बदलें"
                              >
                                <Stethoscope className="w-3.5 h-3.5" />
                                <span>
                                  डॉक्टर सूची{h.doctors && h.doctors.length > 0 ? ` (${h.doctors.length})` : ''}
                                </span>
                              </button>
                            )}
                            {isAdmin && onUpdateHospital && (
                              <button
                                type="button"
                                onClick={() => openPromoterModal(h)}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                                  h.promoterName
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-600 hover:text-white'
                                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-600 hover:text-white'
                                }`}
                                title={
                                  h.promoterName
                                    ? 'अस्पताल/क्लिनिक प्रमोटर बदलें'
                                    : 'अस्पताल/क्लिनिक प्रमोटर बनाएं'
                                }
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>{h.promoterName ? 'प्रमोटर बदलें' : 'प्रमोटर बनाएं'}</span>
                              </button>
                            )}
                            {canEditThisCard && onUpdateHospital && (
                              <button
                                type="button"
                                onClick={() => openEditModal(h)}
                                className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                                title="जानकारी अपडेट करें"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && onDeleteHospital && (
                              <button
                                type="button"
                                onClick={() => onDeleteHospital(h.id)}
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                                title="अस्पताल/क्लिनिक हटाएं (Admin)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Assigned Promoter Info Pill (visible to Admin & Promoter) */}
                      {(isAdmin || isMyPromotedClinic) && h.promoterName && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-indigo-900">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="font-bold truncate">
                              प्रमोटर: {h.promoterName}
                              {h.promoterUsername ? ` (@${h.promoterUsername})` : ''}
                              {h.promoterMobile ? ` • ${h.promoterMobile}` : ''}
                            </span>
                          </div>
                          {isAdmin && onUpdateHospital && (
                            <button
                              type="button"
                              onClick={() => openPromoterModal(h)}
                              className="text-[10px] font-bold text-indigo-700 hover:underline cursor-pointer shrink-0"
                            >
                              प्रबंधित करें
                            </button>
                          )}
                        </div>
                      )}

                      {/* Admin & Promoter 1-Click Availability Switcher on Card */}
                      {canEditThisCard && onUpdateHospital && (
                        <div className="flex flex-wrap items-center gap-1 p-2 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-500 mr-1">
                            त्वरित स्थिति बदलें:
                          </span>
                          {AVAILABILITY_STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleQuickStatusSwitch(h, opt.id)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                                h.availabilityStatus === opt.id
                                  ? opt.activeClass
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {opt.shortLabel}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Live Availability Indicators */}
                      <div className="flex flex-wrap gap-1.5">
                        {h.bedsAvailable && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <BedDouble className="w-3 h-3" />
                            <span>बेड उपलब्ध{h.bedCapacityLabel ? ` (${h.bedCapacityLabel})` : ''}</span>
                          </span>
                        )}
                        {h.icuAvailable && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200">
                            <Activity className="w-3 h-3" />
                            <span>ICU उपलब्ध</span>
                          </span>
                        )}
                        {h.doctorAvailableNow && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>डॉक्टर उपलब्ध</span>
                          </span>
                        )}
                        {h.ambulanceReady && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200">
                            <Ambulance className="w-3 h-3" />
                            <span>एम्बुलेंस तैयार</span>
                          </span>
                        )}
                        {h.ayushmanAccepted && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                            <ShieldCheck className="w-3 h-3" />
                            <span>आयुष्मान मान्य</span>
                          </span>
                        )}
                        {h.pharmacy24x7 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200">
                            <Pill className="w-3 h-3" />
                            <span>24x7 मेडिकल</span>
                          </span>
                        )}
                      </div>

                      {/* Timing, Address & Fee */}
                      <div className="space-y-1.5 text-xs text-slate-600">
                        {h.opdTimings && (
                          <div className="flex items-start gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>समय: {h.opdTimings}</span>
                          </div>
                        )}
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span className="leading-snug">
                            {h.address}
                            {h.landmark ? ` (पास: ${h.landmark})` : ''}
                          </span>
                        </div>
                        {h.consultationFee && (
                          <div className="flex items-center gap-1.5">
                            <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>परामर्श शुल्क: {h.consultationFee}</span>
                          </div>
                        )}
                      </div>

                      {/* Facilities Chips */}
                      {h.facilities && h.facilities.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 block">
                            उपलब्ध सुविधाएँ:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {h.facilities.map((fac) => (
                              <span
                                key={fac}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                ✓ {fac}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Specialties Chips */}
                      {h.specialties && h.specialties.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 block">
                            विशेषज्ञ विभाग:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {h.specialties.map((sp) => (
                              <span
                                key={sp}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50/70 text-indigo-800 border border-indigo-100"
                              >
                                {sp}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Doctors List Section */}
                      {((h.doctors && h.doctors.length > 0) || canEditThisCard) && (
                        <div className="space-y-2 p-3 rounded-xl bg-teal-50/50 border border-teal-100">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black text-teal-950 flex items-center gap-1.5">
                              <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                              <span>
                                डॉक्टरों की सूची{h.doctors && h.doctors.length > 0 ? ` (${h.doctors.length})` : ''}
                              </span>
                            </span>
                            {canEditThisCard && onUpdateHospital && (
                              <button
                                type="button"
                                onClick={() => openDoctorsModal(h)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold transition cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>डॉक्टर जोड़ें</span>
                              </button>
                            )}
                          </div>

                          {h.doctors && h.doctors.length > 0 ? (
                            <div className="space-y-2">
                              {h.doctors.map((doc) => (
                                <button
                                  key={doc.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedDoctorDetail({ hospitalId: h.id, doctorId: doc.id })
                                  }
                                  className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl bg-white border border-teal-100 hover:border-teal-400 hover:bg-teal-50/40 shadow-2xs transition cursor-pointer group"
                                  title="डॉक्टर का पूरा विवरण देखें"
                                >
                                  <div className="relative shrink-0">
                                    {doc.photoUrl ? (
                                      <img
                                        src={doc.photoUrl}
                                        alt={doc.name}
                                        className="w-11 h-11 rounded-full object-cover border-2 border-teal-200"
                                      />
                                    ) : (
                                      <div className="w-11 h-11 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center">
                                        <Stethoscope className="w-5 h-5" />
                                      </div>
                                    )}
                                    {doc.isVerified && (
                                      <span
                                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center ring-2 ring-white"
                                        title="सत्यापित डॉक्टर (Verified)"
                                      >
                                        <BadgeCheck className="w-3 h-3" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-xs font-black text-slate-900 truncate">
                                        {doc.name}
                                      </span>
                                      {doc.isVerified && (
                                        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                          <BadgeCheck className="w-3 h-3 text-blue-600 shrink-0" />
                                          <span>Verified</span>
                                        </span>
                                      )}
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                                        {doc.degree}
                                      </span>
                                    </div>
                                    {doc.specialty && (
                                      <div className="text-[10px] font-semibold text-indigo-700 truncate">
                                        {doc.specialty}
                                      </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                      <div className="text-[10px] text-slate-600 flex items-center gap-1 min-w-0">
                                        <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                                        <span className="truncate">देखने का समय: {doc.visitingTime}</span>
                                      </div>
                                      {doc.reviews && doc.reviews.length > 0 ? (
                                        <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                                          <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-400" />
                                          <span>
                                            {(
                                              doc.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
                                              doc.reviews.length
                                            ).toFixed(1)}
                                          </span>
                                          <span className="text-amber-700/80 font-semibold">
                                            ({doc.reviews.length})
                                          </span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 shrink-0">
                                          <Star className="w-2.5 h-2.5 text-amber-400" />
                                          <span>रेटिंग दें</span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="shrink-0 flex items-center gap-0.5 text-[10px] font-bold text-teal-700 group-hover:translate-x-0.5 transition">
                                    <span className="hidden sm:inline">विवरण</span>
                                    <ChevronRight className="w-4 h-4" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-teal-800/80">
                              अभी कोई डॉक्टर सूचीबद्ध नहीं है — ऊपर "डॉक्टर जोड़ें" पर क्लिक कर डॉक्टर का नाम, डिग्री, देखने का समय व फोटो जोड़ें।
                            </p>
                          )}
                        </div>
                      )}

                      {h.notes && (
                        <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-relaxed">
                          {h.notes}
                        </p>
                      )}

                      {/* Hospital & Clinic Star Rating + Short Patient Review Strip */}
                      <HospitalCardRatingStrip
                        hospital={h}
                        onOpenReviews={(hosp) => setReviewModalHospitalId(hosp.id)}
                      />
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block">मुख्य संपर्क</span>
                        <span className="font-mono text-sm font-black text-slate-900">
                          {h.phoneNumber}
                        </span>
                        {h.emergencyPhone && (
                          <span className="text-[10px] text-red-600 font-mono block">
                            आपातकाल: {h.emergencyPhone}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={`tel:${dialNumber}`}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>कॉल</span>
                        </a>
                        {whatsappClean && (
                          <a
                            href={`https://wa.me/${whatsappClean.length === 10 ? `91${whatsappClean}` : whatsappClean}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center gap-1 shadow-xs"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>लोकेशन</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleShareHospital(h)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 shadow-xs border transition cursor-pointer ${
                            copiedHospitalId === h.id
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                          }`}
                          title="अस्पताल/क्लिनिक की लिंक शेयर करें"
                        >
                          {copiedHospitalId === h.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>लिंक कॉपी हुई!</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3.5 h-3.5 text-[#1e3a8a]" />
                              <span>शेयर</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <ListSeeMoreBar
              totalCount={hospitalPagination.totalCount}
              visibleCount={hospitalPagination.visibleCount}
              remainingCount={hospitalPagination.remainingCount}
              hasMore={hospitalPagination.hasMore}
              canCollapse={hospitalPagination.canCollapse}
              step={hospitalPagination.step}
              itemLabel="अस्पताल / क्लिनिक"
              onShowMore={hospitalPagination.showMore}
              onShowAll={hospitalPagination.showAll}
              onShowLess={hospitalPagination.showLess}
            />
            </>
          )}
        </>
      )}

      {/* Admin & Promoter Click-Driven Form Modal */}
      {showFormModal &&
        (isAdmin ||
          Boolean(
            editingHospitalId &&
              hospitals.some((item) => item.id === editingHospitalId && isAssignedPromoter(item))
          )) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-emerald-700 to-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Hospital className="w-5 h-5 text-emerald-200 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black truncate">
                    {editingHospitalId
                      ? isAdmin
                        ? 'अस्पताल / क्लिनिक की जानकारी एडिट करें (Admin)'
                        : 'अपने अस्पताल / क्लिनिक की जानकारी अपडेट करें (प्रमोटर)'
                      : 'नया अस्पताल / क्लिनिक जोड़ें — 1-क्लिक फॉर्म'}
                  </h3>
                  <p className="text-[11px] text-emerald-100 truncate">
                    {!isAdmin && !editingHospitalId
                      ? 'चरण 1 / 2 • जानकारी भरने के बाद सीधे व्यावसायिक सहयोग फॉर्म पर पहुंचेंगे (एडमिन अप्रूवल बाद लाइव)'
                      : 'सुविधाएँ, अवेलेबिलिटी, विभाग और लोकेशन बस क्लिक करके चुनें'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeHospitalFormModal}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {formError}
                </div>
              )}

              {/* Section 1: Basic Info + Hospital Type Click Chips */}
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>1. अस्पताल की मूल जानकारी</span>
                </h4>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अस्पताल / क्लिनिक का नाम *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. श्री महाकाल मल्टीस्पेशलिटी अस्पताल / सिविल अस्पताल बड़नगर"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    अस्पताल का प्रकार (क्लिक कर चुनें) *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {HOSPITAL_TYPE_OPTIONS.map((typeOpt) => {
                      const active = formState.hospitalType === typeOpt;
                      return (
                        <button
                          key={typeOpt}
                          type="button"
                          onClick={() => setFormState({ ...formState, hospitalType: typeOpt })}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {typeOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      मुख्य डॉक्टर / संचालक (वैकल्पिक)
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. डॉ. राजेश शर्मा (MD, Medicine)"
                      value={formState.chiefDoctor || ''}
                      onChange={(e) => setFormState({ ...formState, chiefDoctor: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      मुख्य फोन नंबर *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="उदा. 07367-222410 या 98260XXXXX"
                      value={formState.phoneNumber}
                      onChange={(e) => setFormState({ ...formState, phoneNumber: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      आपातकालीन / वैकल्पिक नंबर
                    </label>
                    <input
                      type="tel"
                      placeholder="24x7 इमरजेंसी नंबर"
                      value={formState.emergencyPhone || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, emergencyPhone: e.target.value })
                      }
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp नंबर (रिपोर्ट / अपॉइंटमेंट)
                    </label>
                    <input
                      type="tel"
                      placeholder="10 अंकों का WhatsApp नंबर"
                      value={formState.whatsappNumber || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, whatsappNumber: e.target.value })
                      }
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Availability & Timings (1-Click Controls) */}
              <div className="space-y-3 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200">
                <h4 className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>2. अवेलेबिलिटी व समय (1-क्लिक चुनें)</span>
                </h4>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    वर्तमान अवेलेबिलिटी स्थिति:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {AVAILABILITY_STATUS_OPTIONS.map((opt) => {
                      const active = formState.availabilityStatus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({
                              ...prev,
                              availabilityStatus: opt.id,
                              isOpen24x7: opt.id === 'OPEN_24X7',
                              opdTimings:
                                opt.id === 'OPEN_24X7' && !prev.opdTimings
                                  ? OPD_TIMING_PRESETS[0]
                                  : prev.opdTimings,
                            }))
                          }
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer text-center ${
                            active
                              ? opt.activeClass
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick ON/OFF Availability Toggle Cards */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    त्वरित अवेलेबिलिटी विकल्प (क्लिक कर ON / OFF करें):
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { key: 'bedsAvailable' as const, label: '🛏️ बेड उपलब्ध' },
                      { key: 'icuAvailable' as const, label: '🏥 ICU / वेंटिलेटर' },
                      { key: 'doctorAvailableNow' as const, label: '👨‍⚕️ डॉक्टर अभी उपलब्ध' },
                      { key: 'ambulanceReady' as const, label: '🚑 एम्बुलेंस तैयार' },
                      { key: 'ayushmanAccepted' as const, label: '💳 आयुष्मान कार्ड मान्य' },
                      { key: 'pharmacy24x7' as const, label: '💊 24x7 मेडिकल स्टोर' },
                    ].map((toggle) => {
                      const on = Boolean(formState[toggle.key]);
                      return (
                        <button
                          key={toggle.key}
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({ ...prev, [toggle.key]: !prev[toggle.key] }))
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-between gap-1.5 transition cursor-pointer ${
                            on
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          <span className="truncate">{toggle.label}</span>
                          <span className="text-[10px] font-black shrink-0">
                            {on ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bed Capacity Quick Chips */}
                {formState.bedsAvailable && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      बेड क्षमता (क्लिक चुनें या लिखें):
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {BED_CAPACITY_CHIPS.map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({
                              ...prev,
                              bedCapacityLabel: prev.bedCapacityLabel === cap ? '' : cap,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            formState.bedCapacityLabel === cap
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          {cap}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* OPD Timings Quick Presets + Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    OPD / खुलने का समय (प्रीसेट क्लिक करें या लिखें):
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {OPD_TIMING_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFormState({ ...formState, opdTimings: preset })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          formState.opdTimings === preset
                            ? 'bg-blue-600 text-white border-blue-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="उदा. सुबह 9:00 से रात 9:00 (आपातकाल 24 घंटे)"
                    value={formState.opdTimings || ''}
                    onChange={(e) => setFormState({ ...formState, opdTimings: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Section 3: Facilities Multi-Select Chips */}
              <div className="space-y-3 p-4 rounded-2xl bg-blue-50/40 border border-blue-200">
                <h4 className="text-xs font-black text-blue-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>3. अस्पताल में क्या-क्या सुविधाएँ हैं? (क्लिक कर चुनें)</span>
                </h4>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...FACILITY_OPTIONS, ...formState.facilities])).map((fac) => {
                    const active = formState.facilities.includes(fac);
                    return (
                      <button
                        key={fac}
                        type="button"
                        onClick={() => toggleArrayChip('facilities', fac)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {fac}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="कोई अन्य सुविधा लिखकर जोड़ें..."
                    value={customFacilityInput}
                    onChange={(e) => setCustomFacilityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomFacility();
                      }
                    }}
                    className="flex-1 text-xs px-3 py-2 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomFacility}
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    + जोड़ें
                  </button>
                </div>
              </div>

              {/* Section 4: Specialties / Departments Click Chips */}
              <div className="space-y-3 p-4 rounded-2xl bg-indigo-50/40 border border-indigo-200">
                <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-indigo-600" />
                  <span>4. विशेषज्ञ विभाग / डॉक्टर श्रेणियाँ (क्लिक कर चुनें)</span>
                </h4>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...SPECIALTY_OPTIONS, ...formState.specialties])).map((sp) => {
                    const active = formState.specialties.includes(sp);
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => toggleArrayChip('specialties', sp)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {sp}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="अन्य विभाग जोड़ें (उदा. न्यूरो, कैंसर)..."
                    value={customSpecialtyInput}
                    onChange={(e) => setCustomSpecialtyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSpecialty();
                      }
                    }}
                    className="flex-1 text-xs px-3 py-2 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSpecialty}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    + जोड़ें
                  </button>
                </div>
              </div>

              {/* Section 5: Location (Area Chips + 1-Click GPS + Google Maps Link) */}
              <div className="space-y-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-red-600" />
                    <span>5. लोकेशन एवं पता (1-क्लिक GPS + एरिया चुनें)</span>
                  </h4>
                  <button
                    type="button"
                    disabled={capturingGps}
                    onClick={handleCaptureGpsLocation}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {capturingGps ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5" />
                    )}
                    <span>मेरी वर्तमान GPS लोकेशन लें</span>
                  </button>
                </div>

                {gpsStatusMsg && (
                  <p className="text-[11px] font-semibold text-emerald-800 bg-white px-3 py-1.5 rounded-lg border border-emerald-200">
                    📍 {gpsStatusMsg}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    प्रमुख क्षेत्र (1-क्लिक चुनें):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BARNAGAR_AREA_CHIPS.map((area) => {
                      const active = formState.area === area;
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({
                              ...prev,
                              area: active ? '' : area,
                              address:
                                !prev.address.trim() || prev.address === `${prev.area}, बड़नगर`
                                  ? active
                                    ? ''
                                    : `${area}, बड़नगर`
                                  : prev.address,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-amber-600 text-white border-amber-700'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {area}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      पूरा पता
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. कोर्ट रोड, बड़नगर (जिला उज्जैन)"
                      value={formState.address}
                      onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      नज़दीकी पहचान / लैंडमार्क
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. बस स्टैंड के सामने / पेट्रोल पंप के पास"
                      value={formState.landmark || ''}
                      onChange={(e) => setFormState({ ...formState, landmark: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-amber-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Google Maps लोकेशन लिंक (या ऊपर GPS बटन दबाएँ)
                  </label>
                  <input
                    type="url"
                    placeholder="https://maps.google.com/..."
                    value={formState.mapUrl || ''}
                    onChange={(e) => setFormState({ ...formState, mapUrl: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              {/* Section 6: Fee, Payment, Photo & Notes */}
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                  <span>6. शुल्क, भुगतान, फोटो व अन्य विवरण (वैकल्पिक)</span>
                </h4>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    परामर्श शुल्क (OPD Fee — क्लिक कर चुनें या लिखें):
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {FEE_CHIPS.map((fee) => (
                      <button
                        key={fee}
                        type="button"
                        onClick={() =>
                          setFormState((prev) => ({
                            ...prev,
                            consultationFee: prev.consultationFee === fee ? '' : fee,
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          formState.consultationFee === fee
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {fee}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="उदा. ₹200 (7 दिन तक पुनः जांच निःशुल्क)"
                    value={formState.consultationFee || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, consultationFee: e.target.value })
                    }
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    भुगतान सुविधा (क्लिक कर चुनें):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PAYMENT_MODE_OPTIONS.map((pm) => {
                      const active = formState.paymentModes.includes(pm);
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => toggleArrayChip('paymentModes', pm)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-slate-800 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {pm}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अस्पताल की फोटो (वैकल्पिक)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <ImagePlus className="w-4 h-4 text-emerald-600" />
                      <span>{uploadingPhoto ? 'अपलोड हो रहा है...' : 'फोटो चुनें'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    {formState.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormState({ ...formState, photoUrl: '' })}
                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        फोटो हटाएं
                      </button>
                    )}
                  </div>
                  {formState.photoUrl && (
                    <img
                      src={formState.photoUrl}
                      alt="अस्पताल प्रीव्यू"
                      className="mt-2 h-28 w-full object-cover rounded-xl border border-slate-200"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    अतिरिक्त जानकारी / विशेष नोट
                  </label>
                  <textarea
                    rows={2}
                    placeholder="उदा. हर रविवार निःशुल्क स्वास्थ्य जांच शिविर / विशेष सूचना..."
                    value={formState.notes || ''}
                    onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-emerald-600 resize-y"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-2.5 pt-2 sticky bottom-0 bg-white py-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeHospitalFormModal}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingPhoto}
                  className="flex-[2] py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'सहेजा जा रहा है...'
                    : editingHospitalId
                      ? 'बदलाव सहेजें'
                      : isAdmin
                        ? 'अस्पताल / क्लिनिक जानकारी सहेजें'
                        : 'आगे बढ़ें → व्यावसायिक सहयोग फॉर्म'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Promoter Assignment Modal */}
      {promoterModalHospital && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingPromoter) {
              setPromoterModalHospital(null);
            }
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-700 to-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserPlus className="w-5 h-5 text-indigo-200 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black truncate">
                    अस्पताल / क्लिनिक प्रमोटर बनाएं
                  </h3>
                  <p className="text-[11px] text-indigo-100 truncate">
                    {promoterModalHospital.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingPromoter}
                onClick={() => setPromoterModalHospital(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePromoter} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 leading-relaxed">
                प्रमोटर बनने के बाद चयनित यूज़र लॉगिन करके केवल अपने इस अस्पताल/क्लिनिक की सुविधाएँ,
                डॉक्टर उपलब्धता, बेड/ICU स्टेटस, समय, फोन और लोकेशन स्वयं अपडेट कर सकेंगे।
              </p>

              {promoterMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                  ⚠️ {promoterMessage}
                </div>
              )}

              {/* Registered Users 1-Click Picker */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span>पंजीकृत यूज़र खोजें और क्लिक कर चुनें</span>
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="नाम, मोबाइल नंबर या @username से खोजें..."
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/60">
                  {loadingUsers ? (
                    <div className="p-3 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>पंजीकृत यूज़र लोड हो रहे हैं...</span>
                    </div>
                  ) : filteredRegisteredUsers.length === 0 ? (
                    <div className="p-3 text-center text-[11px] text-slate-500">
                      कोई पंजीकृत यूज़र नहीं मिला — नीचे सीधे विवरण भरें।
                    </div>
                  ) : (
                    filteredRegisteredUsers.map((u) => {
                      const isSelected =
                        (promoterForm.promoterUserId && promoterForm.promoterUserId === u.id) ||
                        (normalizeMobile10(promoterForm.promoterMobile) &&
                          normalizeMobile10(promoterForm.promoterMobile) ===
                            normalizeMobile10(u.mobile));
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            setPromoterForm({
                              promoterUserId: u.id,
                              promoterName: u.fullName || '',
                              promoterUsername: (u.username || '').replace(/^@+/, ''),
                              promoterMobile: normalizeMobile10(u.mobile),
                            })
                          }
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-900 font-bold'
                              : 'hover:bg-white text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{u.fullName}</div>
                            <div className="text-[10px] text-slate-500 font-mono truncate">
                              {u.mobile}
                              {u.username ? ` • @${u.username}` : ''}
                            </div>
                          </div>
                          {isSelected ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0">
                              चयनित ✓
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-indigo-600 shrink-0">
                              चुनें
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Manual / Selected Promoter Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    प्रमोटर का पूरा नाम *
                  </label>
                  <input
                    type="text"
                    required
                    value={promoterForm.promoterName}
                    onChange={(e) =>
                      setPromoterForm({ ...promoterForm, promoterName: e.target.value })
                    }
                    placeholder="उदा. डॉ. राजेश शर्मा / अस्पताल प्रबंधक"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    मोबाइल नंबर (लॉगिन मैच) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={promoterForm.promoterMobile}
                    onChange={(e) =>
                      setPromoterForm({
                        ...promoterForm,
                        promoterMobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      })
                    }
                    placeholder="10 अंकों का मोबाइल नंबर"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    यूजर ID (@username)
                  </label>
                  <input
                    type="text"
                    value={promoterForm.promoterUsername}
                    onChange={(e) =>
                      setPromoterForm({
                        ...promoterForm,
                        promoterUsername: e.target.value.replace(/^@+/, '').toLowerCase(),
                      })
                    }
                    placeholder="उदा. drsharma"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                {promoterModalHospital.promoterName && (
                  <button
                    type="button"
                    disabled={savingPromoter}
                    onClick={handleRemovePromoter}
                    className="px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition"
                  >
                    प्रमोटर हटाएं
                  </button>
                )}
                <button
                  type="button"
                  disabled={savingPromoter}
                  onClick={() => setPromoterModalHospital(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingPromoter}
                  className="flex-[1.5] py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {savingPromoter ? 'सहेजा जा रहा है...' : 'प्रमोटर सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doctors List Management Modal (Admin & Assigned Promoter Only) */}
      {doctorsModalHospital && canEditHospital(doctorsModalHospital) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingDoctor) {
              setDoctorsModalHospitalId(null);
              resetDoctorForm();
            }
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-teal-700 to-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Stethoscope className="w-5 h-5 text-teal-200 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black truncate">
                    डॉक्टरों की सूची प्रबंधन ({isAdmin ? 'Admin' : 'प्रमोटर'})
                  </h3>
                  <p className="text-[11px] text-teal-100 truncate">
                    {doctorsModalHospital.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingDoctor}
                onClick={() => {
                  setDoctorsModalHospitalId(null);
                  resetDoctorForm();
                }}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Add / Edit Doctor Form */}
              <form
                onSubmit={handleSaveDoctor}
                className="space-y-3.5 p-4 rounded-2xl bg-teal-50/50 border border-teal-200"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-black text-teal-950 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-teal-700" />
                    <span>{editingDoctorId ? 'डॉक्टर की जानकारी एडिट करें' : 'नया डॉक्टर जोड़ें'}</span>
                  </h4>
                  {editingDoctorId && (
                    <button
                      type="button"
                      onClick={resetDoctorForm}
                      className="text-[11px] font-bold text-slate-600 hover:underline cursor-pointer"
                    >
                      नया डॉक्टर फॉर्म खोलें
                    </button>
                  )}
                </div>

                {doctorFormError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    ⚠️ {doctorFormError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      डॉक्टर का नाम *
                    </label>
                    <input
                      type="text"
                      required
                      value={doctorForm.name}
                      onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                      placeholder="उदा. डॉ. राजेश शर्मा"
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      विशेषज्ञता / विभाग (वैकल्पिक)
                    </label>
                    <input
                      type="text"
                      value={doctorForm.specialty}
                      onChange={(e) => setDoctorForm({ ...doctorForm, specialty: e.target.value })}
                      placeholder="उदा. बाल रोग / स्त्री रोग / फिजिशियन"
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                {/* Degree 1-Click Chips + Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    डॉक्टर की डिग्री (क्लिक चुनें या लिखें) *
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {DOCTOR_DEGREE_CHIPS.map((deg) => {
                      const active = doctorForm.degree.toUpperCase() === deg;
                      return (
                        <button
                          key={deg}
                          type="button"
                          onClick={() =>
                            setDoctorForm((prev) => ({
                              ...prev,
                              degree: prev.degree.trim()
                                ? prev.degree.includes(deg)
                                  ? prev.degree
                                  : `${prev.degree}, ${deg}`
                                : deg,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-teal-600 text-white border-teal-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50'
                          }`}
                        >
                          {deg}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    required
                    value={doctorForm.degree}
                    onChange={(e) => setDoctorForm({ ...doctorForm, degree: e.target.value })}
                    placeholder="उदा. MBBS, MD (Medicine)"
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-teal-600"
                  />
                </div>

                {/* Visiting Time Presets + Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    देखने का समय (प्रीसेट क्लिक करें या लिखें) *
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {DOCTOR_TIME_PRESETS.map((tm) => (
                      <button
                        key={tm}
                        type="button"
                        onClick={() => setDoctorForm({ ...doctorForm, visitingTime: tm })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          doctorForm.visitingTime === tm
                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                        }`}
                      >
                        {tm}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    value={doctorForm.visitingTime}
                    onChange={(e) => setDoctorForm({ ...doctorForm, visitingTime: e.target.value })}
                    placeholder="उदा. सुबह 10:00 से 2:00 व शाम 5:00 से 8:00"
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-teal-600"
                  />
                </div>

                {/* Doctor Photo Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    डॉक्टर की फोटो (वैकल्पिक)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {doctorForm.photoUrl ? (
                      <img
                        src={doctorForm.photoUrl}
                        alt="डॉक्टर प्रीव्यू"
                        className="w-14 h-14 rounded-full object-cover border-2 border-teal-300 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-white border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-teal-600" />
                        <span>{uploadingDoctorPhoto ? 'अपलोड हो रहा...' : 'फोटो चुनें'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleDoctorPhotoUpload}
                        />
                      </label>
                      {doctorForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setDoctorForm({ ...doctorForm, photoUrl: '' })}
                          className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          फोटो हटाएं
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Admin-only Verified Doctor Badge Toggle */}
                {isAdmin && (
                  <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-blue-950 flex items-center gap-1.5">
                        <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>सत्यापित डॉक्टर बैज (Verified Badge) — केवल एडमिन</span>
                      </div>
                      <p className="text-[11px] text-blue-800 mt-0.5">
                        चालू करने पर डॉक्टर की प्रोफाइल और विवरण पेज पर नीला Verified बैज स्पष्ट दिखेगा।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDoctorForm((prev) => ({ ...prev, isVerified: !prev.isVerified }))
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border transition shrink-0 cursor-pointer flex items-center gap-1.5 ${
                        doctorForm.isVerified
                          ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-100'
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{doctorForm.isVerified ? 'Verified ✓' : 'Verify करें'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingDoctor || uploadingDoctorPhoto}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  {savingDoctor
                    ? 'सहेजा जा रहा है...'
                    : editingDoctorId
                      ? 'डॉक्टर जानकारी अपडेट करें'
                      : '+ डॉक्टर सूची में जोड़ें'}
                </button>
              </form>

              {/* Existing Doctors List */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-slate-800">
                  जुड़े हुए डॉक्टर ({doctorsModalHospital.doctors?.length || 0})
                </h4>
                {!doctorsModalHospital.doctors || doctorsModalHospital.doctors.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    अभी इस अस्पताल/क्लिनिक में कोई डॉक्टर नहीं जोड़ा गया है।
                  </div>
                ) : (
                  <div className="space-y-2">
                    {doctorsModalHospital.doctors.map((doc) => {
                      const verifyKey = `${doctorsModalHospital.id}:${doc.id}`;
                      const isToggling = togglingVerifyDocKey === verifyKey;
                      return (
                        <div
                          key={doc.id}
                          className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {doc.photoUrl ? (
                              <img
                                src={doc.photoUrl}
                                alt={doc.name}
                                className="w-11 h-11 rounded-full object-cover border border-teal-200 shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                                <Stethoscope className="w-5 h-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-black text-slate-900 truncate">
                                  {doc.name}
                                </span>
                                {doc.isVerified && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                    <BadgeCheck className="w-3 h-3 text-blue-600" />
                                    <span>Verified</span>
                                  </span>
                                )}
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                                  {doc.degree}
                                </span>
                              </div>
                              {doc.specialty && (
                                <div className="text-[10px] font-semibold text-indigo-700 truncate">
                                  {doc.specialty}
                                </div>
                              )}
                              <div className="text-[10px] text-slate-500">
                                ⏰ {doc.visitingTime}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isAdmin && (
                              <button
                                type="button"
                                disabled={savingDoctor || isToggling}
                                onClick={() => handleToggleDoctorVerified(doctorsModalHospital, doc.id)}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-black border transition cursor-pointer inline-flex items-center gap-1 ${
                                  doc.isVerified
                                    ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700'
                                    : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-600 hover:text-white'
                                }`}
                                title={
                                  doc.isVerified
                                    ? 'Verified बैज हटाएं (Admin)'
                                    : 'डॉक्टर को Verified करें (Admin)'
                                }
                              >
                                <BadgeCheck className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {isToggling
                                    ? '...'
                                    : doc.isVerified
                                      ? 'सत्यापित'
                                      : 'Verify'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={savingDoctor}
                              onClick={() => {
                                setEditingDoctorId(doc.id);
                                setDoctorForm({
                                  name: doc.name,
                                  degree: doc.degree,
                                  specialty: doc.specialty || '',
                                  visitingTime: doc.visitingTime,
                                  photoUrl: doc.photoUrl || '',
                                  isVerified: Boolean(doc.isVerified),
                                });
                                setDoctorFormError(null);
                              }}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                              title="डॉक्टर एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={savingDoctor}
                              onClick={() => handleDeleteDoctor(doc.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                              title="डॉक्टर हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Doctor Details View Modal */}
      {activeDoctorDetail && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedDoctorDetail(null)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#1e3a8a] via-blue-800 to-teal-700 text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  {activeDoctorDetail.doctor.photoUrl ? (
                    <img
                      src={activeDoctorDetail.doctor.photoUrl}
                      alt={activeDoctorDetail.doctor.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-white/80 shadow-md"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center text-white">
                      <Stethoscope className="w-8 h-8" />
                    </div>
                  )}
                  {activeDoctorDetail.doctor.isVerified && (
                    <span
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center ring-2 ring-white shadow-sm"
                      title="सत्यापित डॉक्टर (Verified)"
                    >
                      <BadgeCheck className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-base sm:text-lg font-black leading-tight">
                      {activeDoctorDetail.doctor.name}
                    </h3>
                    {activeDoctorDetail.doctor.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-500/95 text-white text-[11px] font-black border border-blue-200/60 shadow-xs">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-teal-100 mt-0.5">
                    {activeDoctorDetail.doctor.degree}
                    {activeDoctorDetail.doctor.specialty
                      ? ` • ${activeDoctorDetail.doctor.specialty}`
                      : ''}
                  </p>
                  <p className="text-[11px] text-blue-100/90 mt-0.5 truncate">
                    {activeDoctorDetail.hospital.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoctorDetail(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Prominent Verified Status Banner */}
              {activeDoctorDetail.doctor.isVerified ? (
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <BadgeCheck className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-blue-950">
                      सत्यापित डॉक्टर प्रोफाइल (Verified Doctor)
                    </div>
                    <p className="text-[11px] text-blue-800 leading-snug">
                      इस डॉक्टर की डिग्री और जानकारी हम बड़नगर वाले एडमिन टीम द्वारा सत्यापित की गई है।
                    </p>
                  </div>
                </div>
              ) : isAdmin ? (
                <div className="p-3 rounded-2xl bg-slate-50 border border-dashed border-slate-300 flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span>यह डॉक्टर प्रोफाइल अभी सत्यापित (Verified) नहीं है।</span>
                </div>
              ) : null}

              {/* Admin 1-Click Verify Toggle directly inside Doctor Details View */}
              {isAdmin && onUpdateHospital && (
                <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                  <div className="text-xs font-bold text-indigo-950">
                    एडमिन सत्यापन नियंत्रण (Admin Control)
                  </div>
                  <button
                    type="button"
                    disabled={
                      togglingVerifyDocKey ===
                      `${activeDoctorDetail.hospital.id}:${activeDoctorDetail.doctor.id}`
                    }
                    onClick={() =>
                      handleToggleDoctorVerified(
                        activeDoctorDetail.hospital,
                        activeDoctorDetail.doctor.id
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5 shadow-xs ${
                      activeDoctorDetail.doctor.isVerified
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <BadgeCheck className="w-4 h-4" />
                    <span>
                      {togglingVerifyDocKey ===
                      `${activeDoctorDetail.hospital.id}:${activeDoctorDetail.doctor.id}`
                        ? 'अपडेट हो रहा है...'
                        : activeDoctorDetail.doctor.isVerified
                          ? 'सत्यापन हटाएं (Unverify)'
                          : 'Verified बैज दें'}
                    </span>
                  </button>
                </div>
              )}

              {/* Doctor Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-teal-600" />
                    <span>डिग्री / योग्यता</span>
                  </div>
                  <div className="text-xs font-black text-slate-900">
                    {activeDoctorDetail.doctor.degree}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>देखने का समय (OPD)</span>
                  </div>
                  <div className="text-xs font-black text-slate-900">
                    {activeDoctorDetail.doctor.visitingTime}
                  </div>
                </div>

                {activeDoctorDetail.doctor.specialty && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-0.5 sm:col-span-2">
                    <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                      <Stethoscope className="w-3.5 h-3.5 text-indigo-600" />
                      <span>विशेषज्ञता / विभाग</span>
                    </div>
                    <div className="text-xs font-black text-indigo-900">
                      {activeDoctorDetail.doctor.specialty}
                    </div>
                  </div>
                )}
              </div>

              {/* Hospital / Clinic Details Card */}
              <div className="p-3.5 rounded-2xl bg-teal-50/60 border border-teal-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-teal-950">
                    <Building2 className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>{activeDoctorDetail.hospital.name}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white text-teal-800 border border-teal-200">
                    {activeDoctorDetail.hospital.hospitalType}
                  </span>
                </div>
                <div className="flex items-start gap-1.5 text-xs text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  <span>
                    {activeDoctorDetail.hospital.address}
                    {activeDoctorDetail.hospital.landmark
                      ? ` (पास: ${activeDoctorDetail.hospital.landmark})`
                      : ''}
                  </span>
                </div>
                {activeDoctorDetail.hospital.consultationFee && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-700">
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>परामर्श शुल्क: {activeDoctorDetail.hospital.consultationFee}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`tel:${activeDoctorDetail.hospital.phoneNumber.replace(/[^0-9+]/g, '')}`}
                  className="flex-1 min-w-[120px] py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Phone className="w-4 h-4" />
                  <span>अपॉइंटमेंट / कॉल करें</span>
                </a>
                {activeDoctorDetail.hospital.whatsappNumber && (
                  <a
                    href={`https://wa.me/${(() => {
                      const w = activeDoctorDetail.hospital.whatsappNumber.replace(/\D/g, '');
                      return w.length === 10 ? `91${w}` : w;
                    })()}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                )}
                <a
                  href={
                    activeDoctorDetail.hospital.mapUrl?.trim() ||
                    (typeof activeDoctorDetail.hospital.latitude === 'number' &&
                    typeof activeDoctorDetail.hospital.longitude === 'number'
                      ? `https://www.google.com/maps/search/?api=1&query=${activeDoctorDetail.hospital.latitude},${activeDoctorDetail.hospital.longitude}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${activeDoctorDetail.hospital.name} ${activeDoctorDetail.hospital.address} Barnagar Ujjain`
                        )}`)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Navigation className="w-4 h-4" />
                  <span>लोकेशन</span>
                </a>
              </div>

              {/* Patient Rating & Feedback Section */}
              {(() => {
                const docReviews = Array.isArray(activeDoctorDetail.doctor.reviews)
                  ? activeDoctorDetail.doctor.reviews
                  : [];
                const totalReviews = docReviews.length;
                const avgRating =
                  totalReviews > 0
                    ? docReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalReviews
                    : 0;
                const displayRating = reviewHoverRating || reviewRating;

                return (
                  <div className="pt-3 border-t border-slate-200 space-y-3.5">
                    {/* Rating Summary Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-amber-600 shrink-0" />
                        <h4 className="text-xs sm:text-sm font-black text-slate-900">
                          मरीजों की रेटिंग और फीडबैक
                        </h4>
                      </div>
                      {totalReviews > 0 ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= Math.round(avgRating)
                                    ? 'text-amber-500 fill-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-black text-amber-950">
                            {avgRating.toFixed(1)}
                          </span>
                          <span className="text-[10px] font-bold text-amber-800">
                            ({totalReviews} समीक्षाएँ)
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          अभी कोई समीक्षा नहीं
                        </span>
                      )}
                    </div>

                    {/* Submit 1-5 Star Rating & Suggestion Form */}
                    {onSubmitDoctorReview && (
                      <form
                        onSubmit={handleDoctorReviewSubmit}
                        className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-amber-950">
                            अपना अनुभव साझा करें (1–5 स्टार रेटिंग दें)
                          </span>
                          <span className="text-[11px] font-bold text-amber-800">
                            {displayRating}★ — {RATING_LABELS[displayRating]}
                          </span>
                        </div>

                        {/* Interactive 5-Star Selector */}
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((starNum) => {
                            const filled = starNum <= displayRating;
                            return (
                              <button
                                key={starNum}
                                type="button"
                                onMouseEnter={() => setReviewHoverRating(starNum)}
                                onMouseLeave={() => setReviewHoverRating(0)}
                                onClick={() => setReviewRating(starNum)}
                                className="p-1 rounded-lg hover:scale-110 transition cursor-pointer focus:outline-none"
                                aria-label={`${starNum} स्टार रेटिंग दें`}
                              >
                                <Star
                                  className={`w-7 h-7 transition ${
                                    filled
                                      ? 'text-amber-500 fill-amber-400 drop-shadow-2xs'
                                      : 'text-slate-300 hover:text-amber-300'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        {reviewError && (
                          <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                            ⚠️ {reviewError}
                          </div>
                        )}
                        {reviewSuccess && (
                          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                            ✓ {reviewSuccess}
                          </div>
                        )}

                        {!currentUser?.fullName && (
                          <input
                            type="text"
                            value={reviewPatientName}
                            onChange={(e) => setReviewPatientName(e.target.value)}
                            placeholder="आपका नाम (उदा. राजेश पाटीदार)"
                            className="w-full text-xs p-2.5 rounded-xl bg-white border border-amber-200 focus:outline-none focus:border-amber-500"
                          />
                        )}

                        <textarea
                          rows={2}
                          required
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="डॉक्टर के व्यवहार, इलाज और समय के बारे में अपना अनुभव व सुझाव लिखें..."
                          className="w-full text-xs p-2.5 rounded-xl bg-white border border-amber-200 focus:outline-none focus:border-amber-500 resize-none"
                        />

                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                        >
                          <Star className="w-3.5 h-3.5 fill-white" />
                          <span>
                            {submittingReview ? 'सहेजा जा रहा है...' : 'रेटिंग और सुझाव सबमिट करें'}
                          </span>
                        </button>
                      </form>
                    )}

                    {/* Reviews List */}
                    {docReviews.length > 0 && (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                        {docReviews.map((rev) => {
                          const myMob = normalizeMobile10(currentUser?.mobile);
                          const revMob = normalizeMobile10(rev.userMobile);
                          const canDeleteRev =
                            Boolean(onDeleteDoctorReview) &&
                            (isAdmin ||
                              (currentUser?.id && rev.userId === currentUser.id) ||
                              (myMob.length === 10 && revMob === myMob));
                          return (
                            <div
                              key={rev.id}
                              className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-black text-slate-900 truncate">
                                      {rev.userName}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-black">
                                      {rev.rating}★
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                      <Star
                                        key={n}
                                        className={`w-3 h-3 ${
                                          n <= rev.rating
                                            ? 'text-amber-500 fill-amber-400'
                                            : 'text-slate-300'
                                        }`}
                                      />
                                    ))}
                                    <span className="text-[10px] text-slate-400 ml-1">
                                      {new Date(rev.updatedAt || rev.createdAt).toLocaleDateString(
                                        'hi-IN',
                                        {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                        }
                                      )}
                                    </span>
                                  </div>
                                </div>
                                {canDeleteRev && (
                                  <button
                                    type="button"
                                    disabled={deletingReviewId === rev.id}
                                    onClick={() => handleDeleteDoctorReviewClick(rev.id)}
                                    className="p-1 rounded-lg text-rose-500 hover:bg-rose-100 transition cursor-pointer shrink-0 disabled:opacity-50"
                                    title="समीक्षा हटाएं"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {rev.comment}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
      {/* Hospital & Clinic Patient Star Rating & Short Experience Review Modal */}
      {onSubmitHospitalReview && (
        <HospitalPatientReviewsModal
          hospital={activeReviewHospital}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onClose={() => setReviewModalHospitalId(null)}
          onSubmitHospitalReview={onSubmitHospitalReview}
          onDeleteHospitalReview={onDeleteHospitalReview}
        />
      )}
    </div>
  );
};
