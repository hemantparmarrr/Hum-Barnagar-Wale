import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
import {
  HandHeart,
  GraduationCap,
  Users2,
  HelpCircle,
  Plus,
  Phone,
  Briefcase,
  MapPin,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  Building,
  Award,
  Upload,
  Download,
  Trash2,
  Camera,
  X,
  Edit3,
  Share2,
  Check,
  Sparkles,
  Save,
  Link2,
  Copy,
  LogIn,
  UserPlus,
} from 'lucide-react';
import {
  SocialAssistanceRequest,
  JobListing,
  VolunteerRegistration,
  LostFoundItem,
  User,
} from '../types';
import { BADNAGAR_WARDS } from '../data/seedData';
import {
  usePermanentSectionHeader,
  SectionHeaderEditButton,
  InlineSectionHeaderEditor,
} from './SectionSubSectionsManager';
import {
  InlineSubSectionBarControls,
  InlineSubSectionBarTrigger,
  orderSubSectionItems,
} from './InlineSubSectionBarControls';

interface MoreServicesViewProps {
  initialService?: string;
  assistanceRequests: SocialAssistanceRequest[];
  jobs: JobListing[];
  volunteers: VolunteerRegistration[];
  lostFoundItems: LostFoundItem[];
  onSubmitAssistance: (data: Omit<SocialAssistanceRequest, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  onUpdateAssistance?: (id: string, data: Partial<SocialAssistanceRequest>) => Promise<void> | void;
  onDeleteAssistance?: (id: string) => Promise<void> | void;
  onSubmitJob: (data: Omit<JobListing, 'id' | 'createdAt'> & { id?: string }) => Promise<JobListing | void>;
  onUpdateJob?: (id: string, data: Partial<JobListing>) => Promise<void> | void;
  onSubmitVolunteer: (data: Omit<VolunteerRegistration, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateVolunteer?: (id: string, data: Partial<VolunteerRegistration>) => Promise<void> | void;
  onSubmitLostFound: (
    data: Omit<LostFoundItem, 'id' | 'status' | 'createdAt'>
  ) => Promise<LostFoundItem | void>;
  onUpdateLostFound?: (id: string, data: Partial<LostFoundItem>) => Promise<void> | void;
  onDeleteLostFound?: (id: string) => Promise<void> | void;
  isAdmin?: boolean;
  onDeleteJob?: (id: string) => Promise<void> | void;
  onFulfillJob?: (id: string) => Promise<{ success: boolean; count?: number; message?: string }>;
  onDeleteVolunteer?: (id: string) => Promise<void> | void;
  disabledSections?: string[];
  onSectionChange?: (sectionId: string) => void;
  selectedLostFoundId?: string;
  onSelectLostFound?: (id: string | null) => void;
  selectedJobId?: string;
  onSelectJob?: (id: string | null) => void;
  currentUser?: User | null;
  onOpenAuthModal?: (mode?: 'SIGNIN' | 'SIGNUP') => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export const MoreServicesView: React.FC<MoreServicesViewProps> = ({
  initialService = 'assistance',
  assistanceRequests,
  jobs,
  volunteers,
  lostFoundItems,
  onSubmitAssistance,
  onUpdateAssistance,
  onDeleteAssistance,
  onSubmitJob,
  onUpdateJob,
  onSubmitVolunteer,
  onUpdateVolunteer,
  onSubmitLostFound,
  onUpdateLostFound,
  onDeleteLostFound,
  isAdmin = false,
  onDeleteJob,
  onFulfillJob,
  onDeleteVolunteer,
  disabledSections = [],
  onSectionChange,
  selectedLostFoundId,
  onSelectLostFound,
  selectedJobId,
  onSelectJob,
  currentUser,
  onOpenAuthModal,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(
    initialService === 'lost-found' ? 'assistance' : initialService || 'assistance'
  );
  const [assistanceSubTab, setAssistanceSubTab] = useState<'REQUESTS' | 'LOST_FOUND'>(
    initialService === 'lost-found' || Boolean(selectedLostFoundId) || !currentUser
      ? 'LOST_FOUND'
      : 'REQUESTS'
  );

  React.useEffect(() => {
    if (initialService === 'lost-found') {
      setActiveSection('assistance');
      setAssistanceSubTab('LOST_FOUND');
    } else if (initialService) {
      setActiveSection(initialService);
      if (initialService === 'assistance') {
        setAssistanceSubTab(selectedLostFoundId || !currentUser ? 'LOST_FOUND' : 'REQUESTS');
      }
    }
  }, [initialService, selectedLostFoundId, currentUser]);

  const normMob10 = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
  const cleanCurrentMobile = normMob10(currentUser?.mobile);
  const isEntryCreator = (entry: {
    authorUserId?: string;
    authorMobile?: string;
    contactNumber?: string;
    mobile?: string;
    authorUsername?: string;
  }) => {
    if (!currentUser) return false;
    if (entry.authorUserId && currentUser.id && entry.authorUserId === currentUser.id) return true;
    if (
      entry.authorUsername &&
      currentUser.username &&
      entry.authorUsername.toLowerCase() === currentUser.username.toLowerCase()
    ) {
      return true;
    }
    if (cleanCurrentMobile.length === 10) {
      if (
        normMob10(entry.authorMobile) === cleanCurrentMobile ||
        normMob10(entry.contactNumber) === cleanCurrentMobile ||
        normMob10(entry.mobile) === cleanCurrentMobile
      ) {
        return true;
      }
    }
    return false;
  };

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const [copiedLfId, setCopiedLfId] = useState<string | null>(null);
  const [copiedDirectUrlId, setCopiedDirectUrlId] = useState<string | null>(null);
  const [createdLfShareItem, setCreatedLfShareItem] = useState<LostFoundItem | null>(null);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);
  const [copiedJobDirectUrlId, setCopiedJobDirectUrlId] = useState<string | null>(null);
  const [createdJobShareItem, setCreatedJobShareItem] = useState<JobListing | null>(null);

  // संस्था द्वारा रोजगार उपलब्ध करवाया गया काउंटर (डिफ़ॉल्ट 371, एडमिन द्वारा संपादन योग्य, हर रोजगार मिल गया/दे दिया पर +1)
  const [swarojgarPlacedCount, setSwarojgarPlacedCount] = useState<number>(() => {
    try {
      const cached = Number(localStorage.getItem('bn_swarojgar_placed_count'));
      if (Number.isFinite(cached) && cached >= 0) return Math.floor(cached);
    } catch {}
    return 371;
  });
  const [isEditingPlacedCount, setIsEditingPlacedCount] = useState(false);
  const [placedCountInput, setPlacedCountInput] = useState<string>('371');
  const [savingPlacedCount, setSavingPlacedCount] = useState(false);
  const [placedCountFeedback, setPlacedCountFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmFulfillJobId, setConfirmFulfillJobId] = useState<string | null>(null);
  const [fulfillingJobId, setFulfillingJobId] = useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      try {
        const res = await fetch('/api/jobs/placement-stats');
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.success && typeof json.count === 'number' && Number.isFinite(json.count)) {
          const val = Math.max(0, Math.floor(json.count));
          setSwarojgarPlacedCount(val);
          try {
            localStorage.setItem('bn_swarojgar_placed_count', String(val));
          } catch {}
        }
      } catch {}
    };
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [activeSection]);

  const handleSavePlacedCount = async () => {
    const parsed = Number(String(placedCountInput || '').trim());
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0 || parsed > 10000000) {
      setPlacedCountFeedback({
        type: 'error',
        text: 'कृपया 0 या उससे अधिक एक मान्य पूर्ण संख्या दर्ज करें।',
      });
      return;
    }
    setSavingPlacedCount(true);
    setPlacedCountFeedback(null);
    try {
      const res = await fetch('/api/jobs/placement-stats', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count: parsed,
          actorUserId: currentUser?.id,
          actorUsername: currentUser?.username,
          actorMobile: currentUser?.mobile,
          actorEmail: currentUser?.email,
          actorName: currentUser?.fullName || 'एडमिन',
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success && typeof json.count === 'number') {
        setSwarojgarPlacedCount(json.count);
        try {
          localStorage.setItem('bn_swarojgar_placed_count', String(json.count));
        } catch {}
        setIsEditingPlacedCount(false);
        setPlacedCountFeedback({
          type: 'success',
          text: json.message || `संख्या ${json.count} पर अपडेट कर दी गई है।`,
        });
      } else {
        setPlacedCountFeedback({
          type: 'error',
          text: json?.message || 'संख्या अपडेट नहीं हो सकी।',
        });
      }
    } catch {
      setPlacedCountFeedback({
        type: 'error',
        text: 'सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setSavingPlacedCount(false);
    }
  };

  const handleConfirmFulfillJob = async (job: JobListing) => {
    if (!onFulfillJob) return;
    setFulfillingJobId(job.id);
    setPlacedCountFeedback(null);
    try {
      const result = await onFulfillJob(job.id);
      if (result.success) {
        const nextCount = typeof result.count === 'number' ? result.count : swarojgarPlacedCount + 1;
        setSwarojgarPlacedCount(nextCount);
        try {
          localStorage.setItem('bn_swarojgar_placed_count', String(nextCount));
        } catch {}
        setConfirmFulfillJobId(null);
        setPlacedCountFeedback({
          type: 'success',
          text:
            result.message ||
            (job.entryType === 'JOB_SEEKER'
              ? `बधाई हो! रोजगार मिल गया दर्ज हुआ — पोस्ट हटा दी गई और संस्था की संख्या ${nextCount} हो गई।`
              : `धन्यवाद! रोजगार दे दिया दर्ज हुआ — पोस्ट हटा दी गई और संस्था की संख्या ${nextCount} हो गई।`),
        });
      } else {
        setPlacedCountFeedback({
          type: 'error',
          text: result.message || 'अपडेट करने में समस्या आई। कृपया पुनः प्रयास करें।',
        });
      }
    } finally {
      setFulfillingJobId(null);
    }
  };

  // Admin Editable Header/Guidelines for Main More Section + 4 Inner Service Sections (Permanent Server + Local Sync)
  const {
    title: moreHeaderTitle,
    subtitle: moreHeaderSubtitle,
    isEditing: isEditingMoreHeader,
    setIsEditing: setIsEditingMoreHeader,
    saveHeader: saveMoreHeader,
  } = usePermanentSectionHeader('more', {
    title: 'सामाजिक व सामुदायिक सेवाएं',
    subtitle:
      'जरूरतमंदों की सहायता, स्थानीय स्व-रोजगार, समाज सेवी पंजीकरण एवं खोया-पाया सहायता केंद्र',
  });

  const {
    title: aidBannerTitle,
    subtitle: aidBannerDesc,
    isEditing: isEditingAidBanner,
    setIsEditing: setIsEditingAidBanner,
    saveHeader: saveAidHeader,
  } = usePermanentSectionHeader('assistance', {
    title: localStorage.getItem('bn_aid_banner_title') || 'जरूरतमंदों की सहायता डेस्क',
    subtitle:
      localStorage.getItem('bn_aid_banner_desc') ||
      'चिकित्सा, राशन, शिक्षा एवं तात्कालिक राहत हेतु खुला आवेदन। यदि बड़नगर नगर अथवा आसपास किसी नागरिक, परिवार या वृद्धजन को आकस्मिक सहायता की आवश्यकता है, तो यहाँ आवेदन दर्ज करें।',
  });

  const {
    title: jobsHeaderTitle,
    subtitle: jobsHeaderSubtitle,
    isEditing: isEditingJobsHeader,
    setIsEditing: setIsEditingJobsHeader,
    saveHeader: saveJobsHeader,
  } = usePermanentSectionHeader('jobs', {
    title: 'बड़नगर स्व-रोजगार एवं कार्य अवसर मंच',
    subtitle: 'कार्य चाहने वाले युवाओं व कारीगरों का बायोडाटा (रिज्यूम) एवं स्थानीय रोजगार अवसर',
  });

  const {
    title: volHeaderTitle,
    subtitle: volHeaderSubtitle,
    isEditing: isEditingVolHeader,
    setIsEditing: setIsEditingVolHeader,
    saveHeader: saveVolHeader,
  } = usePermanentSectionHeader('volunteers', {
    title: 'बड़नगर समाज सेवी दल',
    subtitle: 'आपदा राहत, स्वच्छता व सामाजिक सेवा कार्यों में निस्वार्थ भागीदारी',
  });

  const {
    title: lfHeaderTitle,
    subtitle: lfHeaderSubtitle,
    isEditing: isEditingLfHeader,
    setIsEditing: setIsEditingLfHeader,
    saveHeader: saveLfHeader,
  } = usePermanentSectionHeader('lost-found', {
    title: 'बड़नगर खोया-पाया केंद्र',
    subtitle:
      'गुम हुए आवश्यक दस्तावेज, चाबी, वाहन अथवा सामग्री की सूचना (हर विवरण की अपनी अलग शेयर लिंक है)',
  });

  // Editing an individual Assistance / Job / Volunteer / LostFound Request (Admin)
  const [editingAidId, setEditingAidId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editingVolId, setEditingVolId] = useState<string | null>(null);
  const [editingLfId, setEditingLfId] = useState<string | null>(null);

  // Job filter state
  const [jobFilter, setJobFilter] = useState<'ALL' | 'SEEKER' | 'OFFER'>('ALL');

  // Modal states: 'NONE' | 'ASSISTANCE' | 'JOB_SEEKER' | 'JOB_OFFER' | 'VOLUNTEER' | 'LOST_FOUND'
  const [modalType, setModalType] = useState<
    'NONE' | 'ASSISTANCE' | 'JOB_SEEKER' | 'JOB_OFFER' | 'VOLUNTEER' | 'LOST_FOUND'
  >('NONE');
  const [submitting, setSubmitting] = useState(false);

  // Forms states (All include Ward + Address)
  const [aidForm, setAidForm] = useState({
    requesterName: '',
    contactNumber: '',
    assistanceType: 'चिकित्सा सहायता' as any,
    wardLocality: BADNAGAR_WARDS[0],
    address: '',
    description: '',
    imageUrl: '',
    urgency: 'NORMAL' as 'HIGH' | 'NORMAL',
  });

  // Job Seeker Form (कार्य की आवश्यकता है - बायोडाटा / रिज्यूम)
  const [jobSeekerForm, setJobSeekerForm] = useState({
    candidateName: '',
    contactNumber: '',
    wardLocality: BADNAGAR_WARDS[0],
    address: '',
    workTrade: '',
    qualification: '',
    experience: '',
    expectedSalary: '',
    resumeDetails: '',
    resumeFileName: '',
    resumeData: '',
    resumeFileSize: '',
  });

  // Job Offer Form (रोजगार उपलब्ध है - नियोक्ता / दुकानदार - बिना वार्ड के)
  const [jobOfferForm, setJobOfferForm] = useState({
    title: '',
    businessOrEmployer: '',
    jobType: 'पूर्णकालिक' as any,
    location: 'बड़नगर',
    salaryRange: '',
    contactNumber: '',
    description: '',
  });

  const [volForm, setVolForm] = useState({
    fullName: '',
    mobile: '',
    wardLocality: BADNAGAR_WARDS[0],
    address: '',
    preferredSeva: ['सामान्य जनसेवा', 'रक्तदान शिविर'],
    availability: 'सप्ताहांत (शनिवार / रविवार)',
    pastExperience: '',
  });

  const [lfForm, setLfForm] = useState({
    type: 'LOST' as 'LOST' | 'FOUND',
    title: '',
    category: 'दस्तावेज (आधार/वोटर)' as any,
    ward: BADNAGAR_WARDS[0],
    locality: 'गांधी चौक बड़नगर',
    description: '',
    contactName: '',
    contactNumber: '',
    date: new Date().toISOString().split('T')[0],
    imageUrl: '',
  });
  const [previewLfImage, setPreviewLfImage] = useState<string | null>(null);

  React.useEffect(() => {
    if (modalType === 'NONE' && !previewLfImage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalType, previewLfImage]);

  const allSections = orderSubSectionItems(
    [
      { id: 'assistance', label: 'सहायता मांगे', icon: HandHeart },
      { id: 'jobs', label: 'स्व-रोजगार', icon: GraduationCap },
      { id: 'volunteers', label: 'समाज सेवी बनें', icon: Users2 },
    ],
    subSectionOrder
  );

  const controllableMoreSubs = orderSubSectionItems(
    [
      { id: 'assistance', label: 'सहायता मांगे' },
      { id: 'jobs', label: 'स्व-रोजगार' },
      { id: 'volunteers', label: 'समाज सेवी बनें' },
      { id: 'lost-found', label: 'खोया-पाया केंद्र' },
    ],
    subSectionOrder
  );
  const hiddenMoreSubCount = controllableMoreSubs.filter((s) =>
    hiddenSubSections.includes(s.id)
  ).length;

  const sections = allSections.filter((s) => {
    if (hiddenSubSections.includes(s.id)) return false;
    if (!isAdmin && disabledSections && disabledSections.includes(s.id)) return false;
    return true;
  });

  const hideLostFoundSub = hiddenSubSections.includes('lost-found');

  React.useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === activeSection)) {
      setActiveSection(sections[0].id);
    }
  }, [sections, activeSection]);

  React.useEffect(() => {
    if (hideLostFoundSub && assistanceSubTab === 'LOST_FOUND') {
      setAssistanceSubTab('REQUESTS');
    }
  }, [hideLostFoundSub, assistanceSubTab]);

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('कृपया 20 MB से छोटी रिज्यूम फाइल (PDF / DOC / फोटो) चुनें।');
      e.target.value = '';
      return;
    }
    const sizeFormatted =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setJobSeekerForm((prev) => ({
        ...prev,
        resumeFileName: file.name,
        resumeData: dataUrl,
        resumeFileSize: sizeFormatted,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAidPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('कृपया 10 MB से छोटी फोटो चुनें।');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setAidForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const openAddAidModal = () => {
    setEditingAidId(null);
    setAidForm({
      requesterName: '',
      contactNumber: '',
      assistanceType: 'चिकित्सा सहायता',
      wardLocality: BADNAGAR_WARDS[0],
      address: '',
      description: '',
      imageUrl: '',
      urgency: 'NORMAL',
    });
    setModalType('ASSISTANCE');
  };

  const openEditAidModal = (req: SocialAssistanceRequest) => {
    setEditingAidId(req.id);
    setAidForm({
      requesterName: req.requesterName,
      contactNumber: req.contactNumber,
      assistanceType: req.assistanceType,
      wardLocality: req.wardLocality || BADNAGAR_WARDS[0],
      address: req.address || '',
      description: req.description,
      imageUrl: req.imageUrl || '',
      urgency: req.urgency || 'NORMAL',
    });
    setModalType('ASSISTANCE');
  };

  const handleAidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fullWardLocality = aidForm.address.trim()
        ? `${aidForm.wardLocality} — ${aidForm.address.trim()}`
        : aidForm.wardLocality;

      if (editingAidId && onUpdateAssistance) {
        await onUpdateAssistance(editingAidId, {
          requesterName: aidForm.requesterName,
          contactNumber: aidForm.contactNumber,
          assistanceType: aidForm.assistanceType,
          wardLocality: fullWardLocality,
          address: aidForm.address.trim() || undefined,
          description: aidForm.description,
          imageUrl: aidForm.imageUrl || undefined,
          urgency: aidForm.urgency,
        });
      } else {
        await onSubmitAssistance({
          requesterName: aidForm.requesterName,
          contactNumber: aidForm.contactNumber,
          assistanceType: aidForm.assistanceType,
          wardLocality: fullWardLocality,
          address: aidForm.address.trim() || undefined,
          description: aidForm.description,
          imageUrl: aidForm.imageUrl || undefined,
          urgency: aidForm.urgency,
        });
      }
      setModalType('NONE');
      setEditingAidId(null);
      setAidForm({
        requesterName: '',
        contactNumber: '',
        assistanceType: 'चिकित्सा सहायता',
        wardLocality: BADNAGAR_WARDS[0],
        address: '',
        description: '',
        imageUrl: '',
        urgency: 'NORMAL',
      });
    } catch {
      alert('अनुरोध दर्ज करने में त्रुटि। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanJobOfferLocation = (loc?: string): string => {
    if (!loc) return 'बड़नगर';
    return (
      loc
        .replace(/^वार्ड[^—-]*[—-]\s*/i, '')
        .replace(/^वार्ड\s*\d+\s*\(([^)]+)\)$/i, '$1')
        .trim() || 'बड़नगर'
    );
  };

  const getJobDirectUrl = (job: JobListing): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/jobs/${encodeURIComponent(job.id)}`;
  };

  const ensureJobSyncedForPreview = (job: JobListing) => {
    try {
      fetch('/api/jobs/sync-permanent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobs: [job] }),
      }).catch(() => {});
    } catch {}
  };

  const handleCopyJobDirectLink = async (job: JobListing) => {
    const directUrl = getJobDirectUrl(job);
    ensureJobSyncedForPreview(job);
    if (onSelectJob) {
      onSelectJob(job.id);
    }
    try {
      await navigator.clipboard.writeText(directUrl);
    } catch {
      const input = document.createElement('textarea');
      input.value = directUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedJobDirectUrlId(job.id);
    setTimeout(() => setCopiedJobDirectUrlId(null), 2500);
  };

  const handleShareJobItem = async (job: JobListing) => {
    const directUrl = getJobDirectUrl(job);
    ensureJobSyncedForPreview(job);
    if (onSelectJob) {
      onSelectJob(job.id);
    }
    if (navigator.share) {
      try {
        await navigator.share({
          url: directUrl,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(directUrl);
    } catch {
      const input = document.createElement('textarea');
      input.value = directUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedJobId(job.id);
    setTimeout(() => setCopiedJobId(null), 2500);
  };

  const openEditJobModal = (job: JobListing) => {
    setEditingJobId(job.id);
    if (job.entryType === 'JOB_SEEKER') {
      setJobSeekerForm({
        candidateName: job.businessOrEmployer,
        contactNumber: job.contactNumber,
        wardLocality: BADNAGAR_WARDS[0],
        address: job.location,
        workTrade: job.title,
        qualification: job.qualification || '',
        experience: job.experience || '',
        expectedSalary: job.salaryRange || '',
        resumeDetails: job.resumeDetails || job.description,
        resumeFileName: job.resumeFileName || '',
        resumeData: job.resumeData || '',
        resumeFileSize: job.resumeFileSize || '',
      });
      setModalType('JOB_SEEKER');
    } else {
      setJobOfferForm({
        title: job.title,
        businessOrEmployer: job.businessOrEmployer,
        jobType: job.jobType,
        location: cleanJobOfferLocation(job.location),
        salaryRange: job.salaryRange,
        contactNumber: job.contactNumber,
        description: job.description,
      });
      setModalType('JOB_OFFER');
    }
  };

  const openEditVolModal = (vol: VolunteerRegistration) => {
    setEditingVolId(vol.id);
    setVolForm({
      fullName: vol.fullName,
      mobile: vol.mobile,
      wardLocality: BADNAGAR_WARDS[0],
      address: vol.wardLocality,
      preferredSeva: vol.preferredSeva,
      availability: vol.availability,
      pastExperience: vol.pastExperience || '',
    });
    setModalType('VOLUNTEER');
  };

  const openEditLfModal = (item: LostFoundItem) => {
    setEditingLfId(item.id);
    setLfForm({
      type: item.type,
      title: item.title,
      category: item.category,
      ward: item.ward || BADNAGAR_WARDS[0],
      locality: item.address || item.locality,
      description: item.description,
      contactName: item.contactName || '',
      contactNumber: item.contactNumber,
      date: item.date,
      imageUrl: item.imageUrl || '',
    });
    setModalType('LOST_FOUND');
  };

  const handleJobSeekerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fullLocation = jobSeekerForm.address.trim()
        ? `${jobSeekerForm.wardLocality} — ${jobSeekerForm.address.trim()}`
        : jobSeekerForm.wardLocality;

      const generatedId = editingJobId || `job-${Date.now()}`;
      const payload = {
        id: generatedId,
        title: jobSeekerForm.workTrade,
        businessOrEmployer: jobSeekerForm.candidateName,
        jobType: 'कार्य की आवश्यकता' as any,
        location: fullLocation,
        salaryRange: jobSeekerForm.expectedSalary || 'परस्पर सहमति अनुसार',
        contactNumber: jobSeekerForm.contactNumber,
        description:
          jobSeekerForm.resumeDetails ||
          `${jobSeekerForm.candidateName} को ${jobSeekerForm.workTrade} के कार्य की आवश्यकता है।`,
        entryType: 'JOB_SEEKER' as const,
        qualification: jobSeekerForm.qualification,
        experience: jobSeekerForm.experience,
        resumeDetails: jobSeekerForm.resumeDetails,
        resumeFileName: jobSeekerForm.resumeFileName || undefined,
        resumeData: jobSeekerForm.resumeData || undefined,
        resumeFileSize: jobSeekerForm.resumeFileSize || undefined,
      };

      if (editingJobId && onUpdateJob) {
        await onUpdateJob(editingJobId, payload);
        const updatedJob: JobListing = {
          ...payload,
          id: editingJobId,
          createdAt: new Date().toISOString(),
        };
        ensureJobSyncedForPreview(updatedJob);
        setCreatedJobShareItem(updatedJob);
        if (onSelectJob) onSelectJob(editingJobId);
      } else {
        const created = await onSubmitJob(payload);
        const finalCreated: JobListing =
          created && typeof created === 'object' && 'id' in created
            ? created
            : {
                ...payload,
                id: generatedId,
                createdAt: new Date().toISOString(),
              };
        ensureJobSyncedForPreview(finalCreated);
        setCreatedJobShareItem(finalCreated);
        if (onSelectJob) onSelectJob(finalCreated.id);
      }
      setModalType('NONE');
      setEditingJobId(null);
      setJobSeekerForm({
        candidateName: '',
        contactNumber: '',
        wardLocality: BADNAGAR_WARDS[0],
        address: '',
        workTrade: '',
        qualification: '',
        experience: '',
        expectedSalary: '',
        resumeDetails: '',
        resumeFileName: '',
        resumeData: '',
        resumeFileSize: '',
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleJobOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanLoc = cleanJobOfferLocation(jobOfferForm.location);
      const generatedId = editingJobId || `job-${Date.now()}`;

      const payload = {
        id: generatedId,
        title: jobOfferForm.title,
        businessOrEmployer: jobOfferForm.businessOrEmployer,
        jobType: jobOfferForm.jobType,
        location: cleanLoc,
        salaryRange: jobOfferForm.salaryRange || 'योग्यतानुसार मानदेय',
        contactNumber: jobOfferForm.contactNumber,
        description: jobOfferForm.description,
        entryType: 'JOB_OFFER' as const,
      };

      if (editingJobId && onUpdateJob) {
        await onUpdateJob(editingJobId, payload);
        const updatedJob: JobListing = {
          ...payload,
          id: editingJobId,
          createdAt: new Date().toISOString(),
        };
        ensureJobSyncedForPreview(updatedJob);
        setCreatedJobShareItem(updatedJob);
        if (onSelectJob) onSelectJob(editingJobId);
      } else {
        const created = await onSubmitJob(payload);
        const finalCreated: JobListing =
          created && typeof created === 'object' && 'id' in created
            ? created
            : {
                ...payload,
                id: generatedId,
                createdAt: new Date().toISOString(),
              };
        ensureJobSyncedForPreview(finalCreated);
        setCreatedJobShareItem(finalCreated);
        if (onSelectJob) onSelectJob(finalCreated.id);
      }
      setModalType('NONE');
      setEditingJobId(null);
      setJobOfferForm({
        title: '',
        businessOrEmployer: '',
        jobType: 'पूर्णकालिक',
        location: 'बड़नगर',
        salaryRange: '',
        contactNumber: '',
        description: '',
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleVolSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fullWardAddr = volForm.address.trim()
        ? `${volForm.wardLocality} — ${volForm.address.trim()}`
        : volForm.wardLocality;

      const payload = {
        fullName: volForm.fullName,
        mobile: volForm.mobile,
        wardLocality: fullWardAddr,
        preferredSeva: volForm.preferredSeva,
        availability: volForm.availability,
        pastExperience: volForm.pastExperience || undefined,
      };

      if (editingVolId && onUpdateVolunteer) {
        await onUpdateVolunteer(editingVolId, payload);
      } else {
        await onSubmitVolunteer(payload);
      }
      setModalType('NONE');
      setEditingVolId(null);
      setVolForm({
        fullName: '',
        mobile: '',
        wardLocality: BADNAGAR_WARDS[0],
        address: '',
        preferredSeva: ['सामान्य जनसेवा', 'रक्तदान शिविर'],
        availability: 'सप्ताहांत (शनिवार / रविवार)',
        pastExperience: '',
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleLfPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setLfForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const getLostFoundDirectUrl = (item: LostFoundItem): string => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : PUBLIC_SITE_ORIGIN;
    return `${origin}/lost-found/${encodeURIComponent(item.id)}`;
  };

  const buildLostFoundShareText = (item: LostFoundItem, includeUrl = true): string => {
    const directUrl = getLostFoundDirectUrl(item);
    const typeLabel = item.type === 'LOST' ? 'गुम हुआ (खोया)' : 'मिला (पाया गया)';
    const linkLine = includeUrl ? `\nसीधी लिंक: ${directUrl}` : `\nसीधी लिंक:`;
    return `हम बड़नगर वाले — बड़नगर खोया-पाया केंद्र (${typeLabel})\nशीर्षक: ${item.title}\nस्थान/वार्ड: ${item.locality}\nविवरण: ${item.description}\nसंपर्क: ${item.contactName ? `${item.contactName} (${item.contactNumber})` : item.contactNumber}${linkLine}`;
  };

  const handleCopyLostFoundDirectLink = async (item: LostFoundItem) => {
    const shareText = buildLostFoundShareText(item, true);
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const input = document.createElement('textarea');
      input.value = shareText;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedDirectUrlId(item.id);
    setTimeout(() => setCopiedDirectUrlId(null), 2500);
  };

  const handleLfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const combinedLoc = lfForm.locality.trim()
        ? `${lfForm.ward} — ${lfForm.locality.trim()}`
        : lfForm.ward;

      const payload = {
        ...lfForm,
        locality: combinedLoc,
        address: lfForm.locality.trim(),
        contactName: lfForm.contactName.trim() || (currentUser?.fullName || 'नागरिक'),
        imageUrl: lfForm.imageUrl || undefined,
      };

      if (editingLfId && onUpdateLostFound) {
        await onUpdateLostFound(editingLfId, payload);
        const updatedItem: LostFoundItem = {
          id: editingLfId,
          ...payload,
          status: 'OPEN',
          createdAt: new Date().toISOString(),
        };
        setCreatedLfShareItem(updatedItem);
        if (onSelectLostFound) onSelectLostFound(editingLfId);
      } else {
        const created = await onSubmitLostFound(payload);
        const finalCreated: LostFoundItem =
          created && typeof created === 'object' && 'id' in created
            ? created
            : {
                id: `lf-${Date.now()}`,
                ...payload,
                status: 'OPEN',
                createdAt: new Date().toISOString(),
              };
        setCreatedLfShareItem(finalCreated);
        if (onSelectLostFound) onSelectLostFound(finalCreated.id);
      }
      setModalType('NONE');
      setEditingLfId(null);
      setLfForm({
        type: 'LOST',
        title: '',
        category: 'दस्तावेज (आधार/वोटर)',
        ward: BADNAGAR_WARDS[0],
        locality: 'गांधी चौक बड़नगर',
        description: '',
        contactName: '',
        contactNumber: '',
        date: new Date().toISOString().split('T')[0],
        imageUrl: '',
      });
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareLostFoundItem = async (item: LostFoundItem) => {
    const directUrl = getLostFoundDirectUrl(item);
    const typeLabel = item.type === 'LOST' ? 'गुम हुआ (खोया)' : 'मिला (पाया गया)';
    const shareBody = buildLostFoundShareText(item, false);
    const shareText = buildLostFoundShareText(item, true);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `हम बड़नगर वाले — ${item.title} (${typeLabel})`,
          text: shareBody,
          url: directUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedLfId(item.id);
      setTimeout(() => setCopiedLfId(null), 2500);
    } catch {
      const input = document.createElement('textarea');
      input.value = shareText;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedLfId(item.id);
      setTimeout(() => setCopiedLfId(null), 2500);
    }
  };

  const selectedJobItem = selectedJobId ? jobs.find((j) => j.id === selectedJobId) : undefined;

  const filteredJobs = selectedJobItem
    ? [selectedJobItem]
    : [...jobs]
        .filter((job) => {
          if (jobFilter === 'SEEKER') return job.entryType === 'JOB_SEEKER';
          if (jobFilter === 'OFFER') return job.entryType === 'JOB_OFFER' || !job.entryType;
          return true;
        })
        .sort((a, b) => {
          if (selectedJobId) {
            if (a.id === selectedJobId) return -1;
            if (b.id === selectedJobId) return 1;
          }
          return 0;
        });

  const selectedLfItem = selectedLostFoundId
    ? lostFoundItems.find((i) => i.id === selectedLostFoundId)
    : undefined;

  const sortedLostFoundItems = selectedLfItem
    ? [selectedLfItem]
    : [...lostFoundItems].sort((a, b) => {
        if (selectedLostFoundId) {
          if (a.id === selectedLostFoundId) return -1;
          if (b.id === selectedLostFoundId) return 1;
        }
        return 0;
      });

  const jobsPagination = useListPagination(filteredJobs, {
    initialCount: 10,
    step: 10,
    resetKey: `${jobFilter}|${activeSection}|${selectedJobId || ''}`,
  });

  const volunteersPagination = useListPagination(volunteers, {
    initialCount: 12,
    step: 12,
    resetKey: activeSection,
  });

  const lostFoundPagination = useListPagination(sortedLostFoundItems, {
    initialCount: 10,
    step: 10,
    resetKey: `${activeSection}|${assistanceSubTab}|${selectedLostFoundId || ''}`,
  });

  const isDirectMoreItemFocused = Boolean(
    (activeSection === 'jobs' && selectedJobItem) ||
      ((activeSection === 'lost-found' ||
        (activeSection === 'assistance' && assistanceSubTab === 'LOST_FOUND')) &&
        selectedLfItem)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900">{moreHeaderTitle}</h1>
            <p className="text-xs text-slate-600 mt-0.5">{moreHeaderSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingMoreHeader}
                onToggle={() => setIsEditingMoreHeader(!isEditingMoreHeader)}
                variant="light"
              />
            )}
            {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
              <InlineSubSectionBarTrigger
                hiddenCount={hiddenMoreSubCount}
                isOpen={showSubBarControls}
                onClick={() => setShowSubBarControls((prev) => !prev)}
              />
            )}
          </div>
        </div>
        {isAdmin && isEditingMoreHeader && (
          <InlineSectionHeaderEditor
            initialTitle={moreHeaderTitle}
            initialSubtitle={moreHeaderSubtitle}
            hasBadge={false}
            onSave={saveMoreHeader}
            onCancel={() => setIsEditingMoreHeader(false)}
          />
        )}
      </div>

      {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
        <InlineSubSectionBarControls
          title="अन्य सेवाएँ — सब-सेक्शन आगे-पीछे व हाइड (Admin)"
          items={controllableMoreSubs}
          hiddenSubSections={hiddenSubSections}
          onToggleHidden={onToggleSubSectionHidden}
          onMoveOrder={onUpdateSubSectionOrder}
          isOpen={showSubBarControls}
          onClose={() => setShowSubBarControls(false)}
        />
      )}

      {/* Sub-navigation Tabs (Hidden in Public View or Focused Direct-Link Item View) */}
      {currentUser && !isDirectMoreItemFocused && (
        <div
          className={`grid gap-2 ${
            sections.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
          }`}
        >
          {sections.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => {
                  setActiveSection(sec.id);
                  if (sec.id === 'assistance') {
                    setAssistanceSubTab('REQUESTS');
                  }
                  if (onSectionChange) {
                    onSectionChange(sec.id);
                  }
                }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isActive
                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Sub-Section Switcher inside "सहायता मांगे" (सहायता मांगें + खोया-पाया केंद्र) */}
      {activeSection === 'assistance' && currentUser && !hideLostFoundSub && (
        <div className="bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setAssistanceSubTab('REQUESTS');
              if (onSectionChange) onSectionChange('assistance');
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
              assistanceSubTab === 'REQUESTS'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700'
            }`}
          >
            <HandHeart className="w-4 h-4 shrink-0" />
            <span>सहायता मांगे</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                assistanceSubTab === 'REQUESTS'
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {assistanceRequests.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAssistanceSubTab('LOST_FOUND');
              if (onSectionChange) onSectionChange('lost-found');
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
              assistanceSubTab === 'LOST_FOUND'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>खोया-पाया केंद्र</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                assistanceSubTab === 'LOST_FOUND'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {lostFoundItems.length}
            </span>
          </button>
        </div>
      )}

      {/* 1. सहायता मांगे (जरूरतमंदों की सहायता) */}
      {activeSection === 'assistance' && currentUser && assistanceSubTab === 'REQUESTS' && (
        <div className="space-y-4">
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                  <HandHeart className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>{aidBannerTitle}</span>
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                  {aidBannerDesc}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                {isAdmin && (
                  <SectionHeaderEditButton
                    isEditing={isEditingAidBanner}
                    onToggle={() => setIsEditingAidBanner(!isEditingAidBanner)}
                    variant="light"
                  />
                )}
                <button
                  onClick={openAddAidModal}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>सहायता मांगें / आवेदन करें</span>
                </button>
              </div>
            </div>

            {isAdmin && isEditingAidBanner && (
              <InlineSectionHeaderEditor
                initialTitle={aidBannerTitle}
                initialSubtitle={aidBannerDesc}
                hasBadge={false}
                onSave={async (next) => {
                  try {
                    localStorage.setItem('bn_aid_banner_title', next.title);
                    localStorage.setItem('bn_aid_banner_desc', next.subtitle);
                  } catch {}
                  await saveAidHeader(next);
                }}
                onCancel={() => setIsEditingAidBanner(false)}
              />
            )}
          </div>

          {assistanceRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <HandHeart className="w-10 h-10 text-rose-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">वर्तमान में कोई सहायता अनुरोध दर्ज नहीं है</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {aidBannerDesc}
              </p>
              <div className="pt-2">
                <button
                  onClick={openAddAidModal}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>सहायता आवेदन दर्ज करें</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {assistanceRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded border border-rose-100">
                        {req.assistanceType}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {req.status === 'PENDING' ? 'प्रक्रियाधीन' : req.status}
                        </span>
                        {(isAdmin || isEntryCreator(req)) && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditAidModal(req)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs transition cursor-pointer"
                              title="इस सहायता विवरण को एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {onDeleteAssistance && (
                              <button
                                type="button"
                                onClick={() => onDeleteAssistance(req.id)}
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs transition cursor-pointer"
                                title="हटाएं"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {req.imageUrl && (
                      <div
                        onClick={() => setPreviewLfImage(req.imageUrl!)}
                        className="w-full h-44 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer relative group"
                      >
                        <img
                          src={req.imageUrl}
                          alt={req.requesterName}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded font-medium">
                          फोटो बड़ा देखें
                        </span>
                      </div>
                    )}

                    <h3 className="text-sm font-bold text-slate-900">{req.requesterName}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {req.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span>{req.wardLocality}</span>
                    </span>
                    <a href={`tel:${req.contactNumber}`} className="text-rose-600 font-bold flex items-center gap-1 shrink-0">
                      <Phone className="w-3 h-3" />
                      <span>संपर्क ({req.contactNumber})</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. स्व-रोजगार (बड़नगर स्व-रोजगार एवं कार्य अवसर मंच) */}
      {activeSection === 'jobs' && (
        <div className="space-y-4">
          {/* संस्था द्वारा रोजगार उपलब्ध करवाया गया — टॉप काउंटर बैनर */}
          <div className="rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white p-3.5 sm:p-4 shadow-sm border border-emerald-600/60">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-amber-300" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-black tracking-tight text-white">
                    संस्था द्वारा रोजगार उपलब्ध करवाया गया
                  </span>
                  {!isEditingPlacedCount && (
                    <span className="px-3.5 py-1 rounded-xl bg-white text-emerald-900 font-black text-lg sm:text-2xl tabular-nums shadow-xs border border-emerald-200 leading-none">
                      {swarojgarPlacedCount}
                    </span>
                  )}
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2">
                  {!isEditingPlacedCount ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPlacedCountInput(String(swarojgarPlacedCount));
                        setIsEditingPlacedCount(true);
                        setPlacedCountFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition shadow-xs cursor-pointer"
                      title="एडमिन: रोजगार संख्या बदलें"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>संख्या बदलें</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 bg-white/15 p-1.5 rounded-xl border border-white/25">
                      <input
                        type="number"
                        min={0}
                        max={10000000}
                        step={1}
                        value={placedCountInput}
                        onChange={(e) => setPlacedCountInput(e.target.value)}
                        className="w-24 px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-black text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-300"
                        aria-label="रोजगार उपलब्ध संख्या"
                      />
                      <button
                        type="button"
                        disabled={savingPlacedCount}
                        onClick={handleSavePlacedCount}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingPlacedCount ? 'सेव...' : 'सेव करें'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingPlacedCount}
                        onClick={() => setIsEditingPlacedCount(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>रद्द</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {placedCountFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2 border ${
                placedCountFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {placedCountFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{placedCountFeedback.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setPlacedCountFeedback(null)}
                className="text-slate-500 hover:text-slate-800 px-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{jobsHeaderTitle}</h2>
                <p className="text-xs text-slate-500">{jobsHeaderSubtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <SectionHeaderEditButton
                    isEditing={isEditingJobsHeader}
                    onToggle={() => setIsEditingJobsHeader(!isEditingJobsHeader)}
                    variant="light"
                  />
                )}
                <button
                  onClick={() => setModalType('JOB_SEEKER')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>कार्य चाहिए (रिज्यूम जोड़ें)</span>
                </button>
                <button
                  onClick={() => setModalType('JOB_OFFER')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>रोजगार / कार्य पोस्ट करें</span>
                </button>
              </div>
            </div>
            {isAdmin && isEditingJobsHeader && (
              <InlineSectionHeaderEditor
                initialTitle={jobsHeaderTitle}
                initialSubtitle={jobsHeaderSubtitle}
                hasBadge={false}
                onSave={saveJobsHeader}
                onCancel={() => setIsEditingJobsHeader(false)}
              />
            )}
          </div>

          {/* Sub-filter tabs */}
          <div className="flex items-center gap-2 text-xs border-b border-slate-200 pb-2">
            <span className="text-slate-400 font-medium">फ़िल्टर:</span>
            <button
              onClick={() => setJobFilter('ALL')}
              className={`px-3 py-1 rounded-lg font-semibold transition ${
                jobFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              सभी प्रविष्टियां ({jobs.length})
            </button>
            <button
              onClick={() => setJobFilter('SEEKER')}
              className={`px-3 py-1 rounded-lg font-semibold transition ${
                jobFilter === 'SEEKER'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              कार्य की आवश्यकता है / रिज्यूम ({jobs.filter((j) => j.entryType === 'JOB_SEEKER').length})
            </button>
            <button
              onClick={() => setJobFilter('OFFER')}
              className={`px-3 py-1 rounded-lg font-semibold transition ${
                jobFilter === 'OFFER'
                  ? 'bg-blue-700 text-white shadow-2xs'
                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
              }`}
            >
              कार्य उपलब्ध / रिक्तियां ({jobs.filter((j) => j.entryType !== 'JOB_SEEKER').length})
            </button>
          </div>

          {/* Newly Created Job Share Link Banner */}
          {createdJobShareItem && (
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-4 space-y-3 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 text-[10px] font-black">
                      ✅ रोजगार पोस्ट जुड़ गई — अलग शेयर लिंक तैयार है!
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900">
                      &ldquo;{createdJobShareItem.title}&rdquo; की अलग लिंक बन गई है (शेयर करने पर लिंक प्रिव्यू में पूरी जानकारी दिखेगी):
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedJobShareItem(null)}
                  className="text-slate-400 hover:text-slate-700 text-xs font-black px-1.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-emerald-300 text-xs font-mono text-emerald-950 break-all">
                {getJobDirectUrl(createdJobShareItem)}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShareJobItem(createdJobShareItem)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>
                    {copiedJobId === createdJobShareItem.id
                      ? 'शेयर लिंक कॉपी हो गई!'
                      : 'शेयर करें'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Selected Job Highlight Banner (when opened via /jobs/:id) */}
          {selectedJobItem && (
            <div className="rounded-2xl border-2 border-blue-400 bg-blue-50/90 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-200 text-blue-950 text-[10px] font-black uppercase">
                  <Sparkles className="w-3 h-3 text-blue-800" />
                  <span>सीधी लिंक से खुली हुई रोजगार पोस्ट</span>
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedJobItem.title} — {selectedJobItem.businessOrEmployer}
                </h3>
                <p className="text-xs text-slate-600">
                  वेतन: {selectedJobItem.salaryRange} • स्थान: {selectedJobItem.entryType === 'JOB_SEEKER' ? selectedJobItem.location : cleanJobOfferLocation(selectedJobItem.location)} • संपर्क: {selectedJobItem.contactNumber}
                </p>
                {isAdmin && (
                  <div className="inline-flex items-center gap-1.5 flex-wrap mt-1 px-2.5 py-1 rounded-lg bg-indigo-100/90 border border-indigo-300 text-[11px] font-bold text-indigo-950">
                    <span>👤 पोस्टकर्ता यूजर ID (एडमिन):</span>
                    <span className="font-mono font-black text-indigo-900 bg-white px-1.5 py-0.5 rounded border border-indigo-200 select-all">
                      {selectedJobItem.authorUsername
                        ? `@${String(selectedJobItem.authorUsername).replace(/^@+/, '')}`
                        : selectedJobItem.authorUserId || 'उपलब्ध नहीं'}
                    </span>
                    {selectedJobItem.authorName && (
                      <span className="text-slate-700 font-semibold">({selectedJobItem.authorName})</span>
                    )}
                  </div>
                )}
              </div>
              {onSelectJob && (
                <button
                  type="button"
                  onClick={() => onSelectJob(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-blue-300 text-slate-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer self-start sm:self-auto"
                >
                  सभी रोजगार पोस्ट देखें
                </button>
              )}
            </div>
          )}

          {filteredJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-3">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                {jobFilter === 'SEEKER'
                  ? 'वर्तमान में कोई कार्य आवश्यकता (रिज्यूम) दर्ज नहीं है'
                  : jobFilter === 'OFFER'
                  ? 'वर्तमान में कोई रोजगार रिक्ति उपलब्ध नहीं है'
                  : 'वर्तमान में कोई स्व-रोजगार प्रविष्टि उपलब्ध नहीं है'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                यदि आपको नगर में किसी भी प्रकार के कार्य, नौकरी अथवा सेवा देने हेतु अवसर चाहिए, तो अपना विवरण और बायोडाटा (रिज्यूम) यहाँ जोड़ें। नगर के व्यापारी व संस्थान आपसे सीधे संपर्क कर सकेंगे।
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  onClick={() => setModalType('JOB_SEEKER')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  <span>कार्य की आवश्यकता दर्ज करें (रिज्यूम जोड़ें)</span>
                </button>
                <button
                  onClick={() => setModalType('JOB_OFFER')}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>कार्य / रोजगार उपलब्ध कराएं</span>
                </button>
              </div>
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {jobsPagination.visibleItems.map((job) => {
                const isSeeker = job.entryType === 'JOB_SEEKER';
                const isSelected = selectedJobId === job.id;
                const jobDirectUrl = getJobDirectUrl(job);
                const displayLocation = isSeeker
                  ? job.location
                  : cleanJobOfferLocation(job.location);
                return (
                  <div
                    key={job.id}
                    className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-2.5 flex flex-col justify-between transition ${
                      isSelected
                        ? 'border-2 border-blue-500 ring-2 ring-blue-300/40 bg-blue-50/15'
                        : isSeeker
                        ? 'border-emerald-200 hover:border-emerald-300'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded inline-flex items-center gap-1 ${
                                isSeeker
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {isSeeker ? <FileText className="w-3 h-3" /> : <Building className="w-3 h-3" />}
                              <span>{isSeeker ? 'कार्य की आवश्यकता है (बायोडाटा / रिज्यूम)' : 'कार्य / रोजगार उपलब्ध'}</span>
                            </span>
                            {isSelected && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black">
                                चयनित पोस्ट
                              </span>
                            )}
                          </div>
                          <h3 className="text-xs font-bold text-slate-900 pt-1">
                            {job.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            {job.jobType}
                          </span>
                          {(isAdmin || isEntryCreator(job)) && (
                            <button
                              type="button"
                              onClick={() => openEditJobModal(job)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-[11px] font-bold transition shadow-2xs cursor-pointer"
                              title="इस रोजगार प्रविष्टि को एडिट करें"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>एडिट</span>
                            </button>
                          )}
                          {(isAdmin || isEntryCreator(job)) && onDeleteJob && (
                            <button
                              type="button"
                              onClick={() => onDeleteJob(job.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition shadow-2xs cursor-pointer"
                              title="इस रोजगार प्रविष्टि को स्थायी रूप से हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>हटाएं</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="flex items-center gap-1 font-medium text-slate-800">
                          {isSeeker ? <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Building className="w-3.5 h-3.5 text-blue-600" />}
                          {isSeeker ? `अभ्यर्थी: ${job.businessOrEmployer}` : `संस्थान: ${job.businessOrEmployer}`}
                        </span>
                        <span className="flex items-center gap-1 text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {displayLocation}
                        </span>
                      </div>

                      {/* Admin-only Poster User ID Badge */}
                      {isAdmin && (
                        <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-950">
                          <span className="font-black text-amber-900">
                            👤 पोस्टकर्ता यूजर ID (एडमिन):
                          </span>
                          <span className="font-mono font-black px-2 py-0.5 rounded-md bg-white border border-amber-300 text-blue-800 select-all">
                            {job.authorUsername
                              ? `@${String(job.authorUsername).replace(/^@+/, '')}`
                              : job.authorUserId || 'अतिथि / बिना लॉगिन'}
                          </span>
                          {job.authorName && (
                            <span className="text-slate-700 font-bold">
                              • {job.authorName}
                            </span>
                          )}
                          {job.authorMobile && (
                            <span className="font-mono text-slate-600">
                              ({job.authorMobile})
                            </span>
                          )}
                        </div>
                      )}

                      {(job.qualification || job.experience) && (
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {job.qualification && (
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium flex items-center gap-1">
                              <Award className="w-3 h-3 text-slate-500 shrink-0" />
                              योग्यता: {job.qualification}
                            </span>
                          )}
                          {job.experience && (
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                              अनुभव: {job.experience}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Attached Hiring Poster / Job Photo (clickable to view full size) */}
                      {job.imageUrl && (
                        <div
                          onClick={() => setPreviewLfImage(job.imageUrl!)}
                          className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 cursor-pointer group relative"
                          title="पूरा पोस्टर बड़ा करके देखें"
                        >
                          <img
                            src={job.imageUrl}
                            alt={`${job.businessOrEmployer} — ${job.title}`}
                            className="w-full max-h-80 object-contain bg-white group-hover:opacity-95 transition"
                            loading="lazy"
                          />
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold">
                            पोस्टर बड़ा देखें
                          </span>
                        </div>
                      )}

                      {/* Description or Resume details */}
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                        <p className="whitespace-pre-line">
                          {job.resumeDetails || job.description}
                        </p>
                      </div>

                      {/* Resume Download / View Button if Seeker has uploaded resume */}
                      {isSeeker && (job.resumeData || job.resumeFileName) && (
                        <div className="pt-0.5">
                          <a
                            href={job.resumeData || '#'}
                            download={job.resumeFileName || 'बायोडाटा.pdf'}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition shadow-2xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>संलग्न रिज्यूम देखें / डाउनलोड ({job.resumeFileName || 'बायोडाटा'})</span>
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 space-y-2.5 text-xs">
                      {/* Direct Shareable Link Box for Every Job Post */}
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex items-center gap-1 text-[10px] font-black text-slate-700">
                          <Link2 className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>
                            {isSeeker
                              ? 'इस रोजगार आवश्यकता पोस्ट की लिंक:'
                              : 'इस रोजगार उपलब्ध पोस्ट की लिंक (प्रिव्यू सहित शेयर करें):'}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-blue-900 bg-white px-2 py-1 rounded border border-slate-200 truncate">
                          {jobDirectUrl}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleShareJobItem(job)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs"
                          >
                            {copiedJobId === job.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" />
                                <span>शेयर लिंक कॉपी!</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3.5 h-3.5" />
                                <span>शेयर करें</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* पोस्ट डालने वाले (एवं एडमिन) के लिए: रोजगार मिल गया / रोजगार दे दिया विकल्प */}
                      {(isEntryCreator(job) || isAdmin) && onFulfillJob && (
                        <div className="pt-1">
                          {confirmFulfillJobId === job.id ? (
                            <div className="rounded-xl p-2.5 bg-amber-50 border border-amber-300 space-y-2">
                              <p className="text-[11px] font-bold text-amber-950 leading-snug">
                                {isSeeker
                                  ? 'क्या आपको रोजगार मिल गया है? कन्फर्म करते ही यह पोस्ट स्वरोजगार और सोशल पोस्ट दोनों से हट जाएगी तथा संस्था की रोजगार संख्या +1 बढ़ जाएगी।'
                                  : 'क्या आपने इस कार्य हेतु रोजगार दे दिया है? कन्फर्म करते ही यह पोस्ट स्वरोजगार और सोशल पोस्ट दोनों से हट जाएगी तथा संस्था की रोजगार संख्या +1 बढ़ जाएगी।'}
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={fulfillingJobId === job.id}
                                  onClick={() => handleConfirmFulfillJob(job)}
                                  className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>
                                    {fulfillingJobId === job.id
                                      ? 'अपडेट हो रहा है...'
                                      : isSeeker
                                      ? 'हाँ, रोजगार मिल गया'
                                      : 'हाँ, रोजगार दे दिया'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  disabled={fulfillingJobId === job.id}
                                  onClick={() => setConfirmFulfillJobId(null)}
                                  className="py-1.5 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-[11px] font-bold transition cursor-pointer"
                                >
                                  रद्द करें
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmFulfillJobId(job.id)}
                              className={`w-full py-2 px-3 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer ${
                                isSeeker
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-teal-600 hover:bg-teal-700'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isSeeker ? 'रोजगार मिल गया' : 'रोजगार दे दिया'}</span>
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[11px] text-slate-500 block">
                            {isSeeker ? 'अपेक्षित मानदेय:' : 'प्रस्तावित वेतन:'}
                          </span>
                          <span className="font-bold text-emerald-700">{job.salaryRange}</span>
                        </div>
                        <a
                          href={`tel:${job.contactNumber}`}
                          className={`px-3 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition ${
                            isSeeker ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                          }`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{isSeeker ? 'सीधे संपर्क करें' : 'आवेदन / संपर्क'}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <ListSeeMoreBar
              totalCount={jobsPagination.totalCount}
              visibleCount={jobsPagination.visibleCount}
              remainingCount={jobsPagination.remainingCount}
              hasMore={jobsPagination.hasMore}
              canCollapse={jobsPagination.canCollapse}
              step={jobsPagination.step}
              itemLabel="रोजगार विवरण"
              onShowMore={jobsPagination.showMore}
              onShowAll={jobsPagination.showAll}
              onShowLess={jobsPagination.showLess}
            />
            </>
          )}
        </div>
      )}

      {/* 3. समाज सेवी बनें */}
      {activeSection === 'volunteers' && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{volHeaderTitle}</h2>
                <p className="text-xs text-slate-500">{volHeaderSubtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {isAdmin && (
                  <SectionHeaderEditButton
                    isEditing={isEditingVolHeader}
                    onToggle={() => setIsEditingVolHeader(!isEditingVolHeader)}
                    variant="light"
                  />
                )}
                <button
                  onClick={() => setModalType('VOLUNTEER')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>समाज सेवी बनें / पंजीकरण करें</span>
                </button>
              </div>
            </div>
            {isAdmin && isEditingVolHeader && (
              <InlineSectionHeaderEditor
                initialTitle={volHeaderTitle}
                initialSubtitle={volHeaderSubtitle}
                hasBadge={false}
                onSave={saveVolHeader}
                onCancel={() => setIsEditingVolHeader(false)}
              />
            )}
          </div>

          {volunteers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <Users2 className="w-10 h-10 text-amber-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">वर्तमान में बड़नगर समाज सेवी दल की सूची खाली है</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                नगर में स्वच्छता अभियान, आपदा राहत, रक्तदान शिविर एवं धार्मिक मेलों में सहयोग देने के इच्छुक नागरिक 'समाज सेवी बनें' बटन द्वारा अपना नाम दर्ज करें।
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setModalType('VOLUNTEER')}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>समाज सेवी के रूप में नाम जोड़ें</span>
                </button>
              </div>
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {volunteersPagination.visibleItems.map((vol) => (
                <div key={vol.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{vol.fullName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{vol.wardLocality}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{vol.availability}</span>
                      {(isAdmin || isEntryCreator(vol)) && (
                        <button
                          type="button"
                          onClick={() => openEditVolModal(vol)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-[11px] font-bold transition shadow-2xs cursor-pointer"
                          title="समाज सेवी विवरण एडिट करें"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>एडिट</span>
                        </button>
                      )}
                      {(isAdmin || isEntryCreator(vol)) && onDeleteVolunteer && (
                        <button
                          type="button"
                          onClick={() => onDeleteVolunteer(vol.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition shadow-2xs cursor-pointer"
                          title="समाज सेवी को सूची से स्थायी रूप से हटाएं"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>हटाएं</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {vol.preferredSeva.map((s, idx) => (
                      <span key={idx} className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded">
                        {s}
                      </span>
                    ))}
                  </div>
                  {vol.pastExperience && (
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 mt-1">
                      <span className="font-bold text-[10px] text-amber-900 block mb-0.5">
                        पूर्व समाज सेवा का अनुभव:
                      </span>
                      <p className="text-[11px] leading-relaxed whitespace-pre-line text-slate-700">
                        {vol.pastExperience}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <ListSeeMoreBar
              totalCount={volunteersPagination.totalCount}
              visibleCount={volunteersPagination.visibleCount}
              remainingCount={volunteersPagination.remainingCount}
              hasMore={volunteersPagination.hasMore}
              canCollapse={volunteersPagination.canCollapse}
              step={volunteersPagination.step}
              itemLabel="समाज सेवी"
              onShowMore={volunteersPagination.showMore}
              onShowAll={volunteersPagination.showAll}
              onShowLess={volunteersPagination.showLess}
            />
            </>
          )}
        </div>
      )}

      {/* 1B. खोया-पाया केंद्र (सहायता मांगे का सब-सेक्शन) */}
      {activeSection === 'assistance' && !hideLostFoundSub && (!currentUser || assistanceSubTab === 'LOST_FOUND') && (
        <div className="space-y-4">
          {/* Top Sign Up / Login Prompt Banner for Unauthenticated Visitors */}
          {!currentUser && (
            <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white border-2 border-amber-400/80 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[10px] font-black">
                    <span>【 🔓 पब्लिक व्यू (केवल देखने हेतु) 】</span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-white leading-snug">
                    पूरी वेबसाइट देखने के लिए साइन अप करें — पब्लिक व्यू में आप खोया-पाया सूचनाएं केवल देख सकते हैं
                  </h3>
                  <p className="text-[11px] text-blue-100 leading-relaxed">
                    खोया-पाया केंद्र की सभी सूचनाएं बिना साइन अप के देखी व शेयर की जा सकती हैं। नया विवरण जोड़ने व पूरी वेबसाइट देखने के लिए कृपया <strong>साइन अप (Sign Up)</strong> या <strong>लॉगिन (Login)</strong> करें।
                  </p>
                </div>
              </div>
              {onOpenAuthModal && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('SIGNUP')}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>साइन अप करें (Sign Up)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('SIGNIN')}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>लॉगिन करें (Login)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{lfHeaderTitle}</h2>
                <p className="text-xs text-slate-500">{lfHeaderSubtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {isAdmin && (
                  <SectionHeaderEditButton
                    isEditing={isEditingLfHeader}
                    onToggle={() => setIsEditingLfHeader(!isEditingLfHeader)}
                    variant="light"
                  />
                )}
                {currentUser ? (
                  <button
                    onClick={() => {
                      setEditingLfId(null);
                      setModalType('LOST_FOUND');
                    }}
                    className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>खोया-पाया विवरण जोड़ें</span>
                  </button>
                ) : (
                  onOpenAuthModal && (
                    <button
                      type="button"
                      onClick={() => onOpenAuthModal('SIGNUP')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-black transition shadow-xs cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>विवरण जोड़ने हेतु साइन अप करें</span>
                    </button>
                  )
                )}
              </div>
            </div>
            {isAdmin && isEditingLfHeader && (
              <InlineSectionHeaderEditor
                initialTitle={lfHeaderTitle}
                initialSubtitle={lfHeaderSubtitle}
                hasBadge={false}
                onSave={saveLfHeader}
                onCancel={() => setIsEditingLfHeader(false)}
              />
            )}
          </div>

          {/* Newly Added Lost & Found Item Separate Shareable Link Banner */}
          {createdLfShareItem && (
            <div className="rounded-2xl border-2 border-emerald-500 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 p-4 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 text-[10px] font-black">
                      ✅ खोया-पाया विवरण जुड़ गया — अलग शेयर लिंक तैयार है!
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900">
                      &ldquo;{createdLfShareItem.title}&rdquo; की अलग लिंक बन गई है, इसे कॉपी या शेयर करें:
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedLfShareItem(null)}
                  className="text-slate-400 hover:text-slate-700 text-xs font-black px-1.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-emerald-300 text-xs font-mono text-emerald-950 break-all">
                {getLostFoundDirectUrl(createdLfShareItem)}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyLostFoundDirectLink(createdLfShareItem)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-400 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedDirectUrlId === createdLfShareItem.id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>लिंक कॉपी हो गई!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-emerald-700" />
                      <span>इस विवरण की लिंक कॉपी करें</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleShareLostFoundItem(createdLfShareItem)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>WhatsApp / अन्य ऐप पर लिंक शेयर करें</span>
                </button>
              </div>
            </div>
          )}

          {/* Selected Lost-Found Highlight Banner (when opened via /lost-found/:id) */}
          {selectedLfItem && (
            <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/90 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase">
                  <Sparkles className="w-3 h-3 text-amber-800" />
                  <span>सीधी लिंक से खुला हुआ खोया-पाया विवरण</span>
                </div>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedLfItem.title} ({selectedLfItem.type === 'LOST' ? 'गुम हुआ' : 'मिला हुआ'})
                </h3>
                <p className="text-xs text-slate-600">
                  स्थान: {selectedLfItem.locality} • संपर्क: {selectedLfItem.contactNumber}
                </p>
              </div>
              {onSelectLostFound && (
                <button
                  type="button"
                  onClick={() => onSelectLostFound(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 text-slate-800 text-xs font-bold hover:bg-amber-100 transition cursor-pointer self-start sm:self-auto"
                >
                  सभी खोया-पाया विवरण देखें
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedLostFoundItems.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
                <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-700">वर्तमान में कोई खोया-पाया विवरण दर्ज नहीं है</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  यदि नगर में आपका कोई आवश्यक दस्तावेज, चाबी अथवा सामग्री गुम हुई हो या मिली हो, तो 'विवरण जोड़ें' बटन से यहाँ दर्ज करें।
                </p>
              </div>
            ) : (
              lostFoundPagination.visibleItems.map((item) => {
                const isSelected = selectedLostFoundId === item.id;
                const itemDirectUrl = getLostFoundDirectUrl(item);
                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-2.5 flex flex-col justify-between transition ${
                      isSelected
                        ? 'border-2 border-amber-500 ring-2 ring-amber-300/40 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              item.type === 'LOST' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
                            }`}
                          >
                            {item.type === 'LOST' ? 'गुम हुआ (खोया)' : 'मिला (पाया गया)'}
                          </span>
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                              चयनित
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400">{item.date}</span>
                          {(isAdmin || isEntryCreator(item)) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditLfModal(item)}
                                className="p-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                                title="खोया-पाया विवरण एडिट करें"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {onDeleteLostFound && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteLostFound(item.id)}
                                  className="p-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                                  title="खोया-पाया विवरण हटाएं"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {item.imageUrl && (
                        <div
                          onClick={() => setPreviewLfImage(item.imageUrl!)}
                          className="relative w-full h-44 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer group"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md font-medium">
                            फोटो बड़ा देखें
                          </span>
                        </div>
                      )}
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 pt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.locality}</span>
                      </div>
                    </div>

                    {/* Separate Direct Shareable Link Box + Call Action on Every Lost & Found Item */}
                    <div className="pt-2.5 border-t border-slate-100 space-y-2 text-xs">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex items-center gap-1 text-[10px] font-black text-slate-700">
                          <Link2 className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>इस खोया-पाया विवरण की अलग लिंक:</span>
                        </div>
                        <div className="text-[10px] font-mono text-blue-900 bg-white px-2 py-1 rounded border border-slate-200 truncate">
                          {itemDirectUrl}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyLostFoundDirectLink(item)}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-white hover:bg-blue-50 text-slate-800 border border-slate-300 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                          >
                            {copiedDirectUrlId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">लिंक कॉपी हुई!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-blue-700" />
                                <span>लिंक कॉपी करें</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareLostFoundItem(item)}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs"
                          >
                            {copiedLfId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" />
                                <span>शेयर लिंक कॉपी!</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3.5 h-3.5" />
                                <span>लिंक शेयर करें</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-end">
                        <a
                          href={`tel:${item.contactNumber}`}
                          className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>
                            संपर्क करें: {item.contactName ? `${item.contactName} (${item.contactNumber})` : item.contactNumber}
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <ListSeeMoreBar
            totalCount={lostFoundPagination.totalCount}
            visibleCount={lostFoundPagination.visibleCount}
            remainingCount={lostFoundPagination.remainingCount}
            hasMore={lostFoundPagination.hasMore}
            canCollapse={lostFoundPagination.canCollapse}
            step={lostFoundPagination.step}
            itemLabel="खोया-पाया सूचनाएं"
            onShowMore={lostFoundPagination.showMore}
            onShowAll={lostFoundPagination.showAll}
            onShowLess={lostFoundPagination.showLess}
          />
        </div>
      )}

      {/* Lightbox Image Preview (for both Assistance & Lost-Found photos) */}
      {previewLfImage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
            onClick={() => setPreviewLfImage(null)}
          >
            <div className="relative max-w-2xl w-full max-h-[90dvh] flex flex-col items-center">
              <button
                type="button"
                onClick={() => setPreviewLfImage(null)}
                className="self-end mb-2 bg-white/20 hover:bg-white/30 text-white rounded-full p-2 transition"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={previewLfImage}
                alt="Preview"
                className="max-w-full max-h-[80dvh] object-contain rounded-2xl shadow-2xl bg-white"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>,
          document.body
        )}

      {/* Modals based on modalType — portaled to document.body so fixed inset-0 ALWAYS centers right on the user's current screen regardless of scroll or turbo mode */}
      {modalType !== 'NONE' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setModalType('NONE');
                setEditingAidId(null);
              }
            }}
          >
            <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl max-h-[88dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                {modalType === 'ASSISTANCE' &&
                  (editingAidId ? 'सहायता विवरण एडिट करें (Admin)' : 'सामाजिक सहायता हेतु आवेदन')}
                {modalType === 'JOB_SEEKER' && 'कार्य की आवश्यकता दर्ज करें (रिज्यूम / बायोडाटा)'}
                {modalType === 'JOB_OFFER' && 'रोजगार / कार्य अवसर पोस्ट करें'}
                {modalType === 'VOLUNTEER' && 'समाज सेवी के रूप में पंजीकरण'}
                {modalType === 'LOST_FOUND' && 'खोया-पाया विवरण दर्ज करें'}
              </h3>
              <button
                onClick={() => {
                  setModalType('NONE');
                  setEditingAidId(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Assistance Request Modal (With Ward + Address AND Optional Photo) */}
            {modalType === 'ASSISTANCE' && (
              <form onSubmit={handleAidSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">आवेदक / लाभार्थी का नाम *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. शांता बाई"
                    value={aidForm.requesterName}
                    onChange={(e) => setAidForm({ ...aidForm, requesterName: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">सहायता प्रकार *</label>
                    <select
                      value={aidForm.assistanceType}
                      onChange={(e) => setAidForm({ ...aidForm, assistanceType: e.target.value as any })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      <option value="चिकित्सा सहायता">चिकित्सा सहायता</option>
                      <option value="राशन व भोजन">राशन व भोजन</option>
                      <option value="शिक्षा व पाठ्य सामग्री">शिक्षा व पाठ्य सामग्री</option>
                      <option value="वृद्धजन सहायता">वृद्धजन सहायता</option>
                      <option value="अन्य">अन्य</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10 अंकों का नंबर"
                      value={aidForm.contactNumber}
                      onChange={(e) => setAidForm({ ...aidForm, contactNumber: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Ward + Address Option */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">वार्ड का चयन *</label>
                    <select
                      value={aidForm.wardLocality}
                      onChange={(e) => setAidForm({ ...aidForm, wardLocality: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      {BADNAGAR_WARDS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">पता / मोहल्ला / गली *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. गांधी चौक के पास, बड़नगर"
                      value={aidForm.address}
                      onChange={(e) => setAidForm({ ...aidForm, address: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">आवश्यकता का पूरा विवरण *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="पारिवारिक स्थिति एवं आवश्यक सहयोग का विवरण..."
                    value={aidForm.description}
                    onChange={(e) => setAidForm({ ...aidForm, description: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                {/* Optional Photo Upload for Assistance Request */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    फोटो लगाएं (वैकल्पिक — अनिवार्य नहीं है)
                  </label>
                  {!aidForm.imageUrl ? (
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-rose-300 hover:border-rose-500 rounded-xl cursor-pointer bg-rose-50/40 hover:bg-rose-50/80 transition p-3 text-center">
                      <Camera className="w-5 h-5 text-rose-600 mb-1" />
                      <span className="text-xs font-bold text-rose-900">
                        फोटो चुनने के लिए क्लिक करें (वैकल्पिक)
                      </span>
                      <span className="text-[10px] text-rose-700 mt-0.5">
                        बिना फोटो के भी आवेदन भेजा जा सकता है
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAidPhotoUpload}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-rose-300 bg-slate-50">
                      <img
                        src={aidForm.imageUrl}
                        alt="Aid preview"
                        className="w-full h-32 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setAidForm({ ...aidForm, imageUrl: '' })}
                        className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>फोटो हटाएं</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalType('NONE');
                      setEditingAidId(null);
                    }}
                    className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {submitting
                      ? 'प्रक्रियाधीन...'
                      : editingAidId
                      ? 'बदलाव सहेजें'
                      : 'आवेदन भेजें'}
                  </button>
                </div>
              </form>
            )}

            {/* Job Seeker Modal (कार्य की आवश्यकता है - बायोडाटा / रिज्यूम) */}
            {modalType === 'JOB_SEEKER' && (
              <form onSubmit={handleJobSeekerSubmit} className="space-y-3">
                <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs text-emerald-900 leading-snug">
                  बड़नगर के नागरिक व युवा जिन्हें किसी भी प्रकार के कार्य, नौकरी अथवा सेवा देने हेतु रोजगार चाहिए, वे अपना बायोडाटा यहाँ जोड़ें।
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">आपका नाम *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. राहुल वर्मा"
                      value={jobSeekerForm.candidateName}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, candidateName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10 अंकों का नंबर"
                      value={jobSeekerForm.contactNumber}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, contactNumber: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    किस कार्य की आवश्यकता है / आपका हुनर *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. कंप्यूटर ऑपरेटर / एकाउंट्स / सेल्समैन / वाहन चालक / इलेक्ट्रीशियन"
                    value={jobSeekerForm.workTrade}
                    onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, workTrade: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">शैक्षणिक योग्यता</label>
                    <input
                      type="text"
                      placeholder="उदा. 12वीं / आईटीआई / बी.कॉम"
                      value={jobSeekerForm.qualification}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, qualification: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">कार्य अनुभव</label>
                    <input
                      type="text"
                      placeholder="उदा. 2 वर्ष का अनुभव / फ्रेशर"
                      value={jobSeekerForm.experience}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, experience: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Ward + Address alongside each other */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">वार्ड का चयन *</label>
                    <select
                      value={jobSeekerForm.wardLocality}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, wardLocality: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      {BADNAGAR_WARDS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">अपना पता / मोहल्ला *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. चमार बावड़ी, बड़नगर"
                      value={jobSeekerForm.address}
                      onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, address: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">अपेक्षित मानदेय</label>
                  <input
                    type="text"
                    placeholder="उदा. ₹10,000 - ₹12,000"
                    value={jobSeekerForm.expectedSalary}
                    onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, expectedSalary: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    बायोडाटा / कार्य विवरण व दक्षता *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="उदा. एमएस ऑफिस व टेली का ज्ञान, पूर्व में 2 वर्ष मेडिकल स्टोर पर बिलिंग का कार्य किया है। समय पर कार्य करने में दक्ष।"
                    value={jobSeekerForm.resumeDetails}
                    onChange={(e) => setJobSeekerForm({ ...jobSeekerForm, resumeDetails: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                {/* रिज्यूम फाइल अपलोड (PDF, DOC, फोटो) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    रिज्यूम / सीवी फाइल अपलोड करें (वैकल्पिक - PDF, DOC, फोटो)
                  </label>

                  {jobSeekerForm.resumeFileName ? (
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 shadow-2xs">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-emerald-950 truncate block">
                            {jobSeekerForm.resumeFileName}
                          </span>
                          <span className="text-[10px] text-emerald-700 block">
                            साइज़: {jobSeekerForm.resumeFileSize} • अपलोड तैयार
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setJobSeekerForm((prev) => ({
                            ...prev,
                            resumeFileName: '',
                            resumeData: '',
                            resumeFileSize: '',
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition shrink-0 ml-2 border border-red-200"
                        title="हटाएं"
                      >
                        हटाएं ✕
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-xl bg-emerald-50/40 hover:bg-emerald-50/70 cursor-pointer transition text-center group">
                      <Upload className="w-5 h-5 text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-bold text-emerald-900">
                        रिज्यूम फाइल चुनें (क्लिक करें)
                      </span>
                      <span className="text-[10px] text-emerald-700 mt-0.5">
                        PDF, DOC, DOCX, JPG या PNG (अधिकतम 20 MB)
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                        onChange={handleResumeUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType('NONE')}
                    className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'सहेज रहे हैं...' : 'कार्य आवश्यकता व रिज्यूम दर्ज करें'}
                  </button>
                </div>
              </form>
            )}

            {/* Job Offer Modal (रोजगार सूचना - नियोक्ता) */}
            {modalType === 'JOB_OFFER' && (
              <form onSubmit={handleJobOfferSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पद / कार्य का नाम *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. सेल्समैन / कंप्यूटर ऑपरेटर / हेल्पर"
                    value={jobOfferForm.title}
                    onChange={(e) => setJobOfferForm({ ...jobOfferForm, title: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान / फर्म / नियोक्ता का नाम *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. श्रीजी ट्रेडर्स, सराफा बाजार"
                    value={jobOfferForm.businessOrEmployer}
                    onChange={(e) => setJobOfferForm({ ...jobOfferForm, businessOrEmployer: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">कार्य प्रकार *</label>
                    <select
                      value={jobOfferForm.jobType}
                      onChange={(e) => setJobOfferForm({ ...jobOfferForm, jobType: e.target.value as any })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      <option value="पूर्णकालिक">पूर्णकालिक (Full Time)</option>
                      <option value="अंशकालिक">अंशकालिक (Part Time)</option>
                      <option value="दिहाड़ी/ठेका">दिहाड़ी / ठेका</option>
                      <option value="ट्यूशन/शिक्षण">ट्यूशन / शिक्षण</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">प्रस्तावित वेतन</label>
                    <input
                      type="text"
                      placeholder="उदा. ₹10,000 प्रतिमाह"
                      value={jobOfferForm.salaryRange}
                      onChange={(e) => setJobOfferForm({ ...jobOfferForm, salaryRange: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">दुकान / कार्यस्थल का पता *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. सराफा बाजार, बड़नगर"
                    value={jobOfferForm.location}
                    onChange={(e) => setJobOfferForm({ ...jobOfferForm, location: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">संपर्क नंबर *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10 अंकों का नंबर"
                    value={jobOfferForm.contactNumber}
                    onChange={(e) => setJobOfferForm({ ...jobOfferForm, contactNumber: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कार्य का विवरण व पात्रता *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="आवश्यक योग्यता, कार्य समय, अवकाश आदि..."
                    value={jobOfferForm.description}
                    onChange={(e) => setJobOfferForm({ ...jobOfferForm, description: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType('NONE')}
                    className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
                  >
                    {submitting ? 'पोस्ट हो रहा है...' : 'रोजगार पोस्ट करें'}
                  </button>
                </div>
              </form>
            )}

            {/* Samaj Sevi (Volunteer) Registration Modal */}
            {modalType === 'VOLUNTEER' && (
              <form onSubmit={handleVolSubmit} className="space-y-3">
                <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-900 leading-snug">
                  बड़नगर नगर के समग्र विकास, स्वच्छता, रक्तदान एवं आपदा राहत में निस्वार्थ सहयोग हेतु समाज सेवी के रूप में जुड़ें।
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">पूरा नाम *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. राहुल शर्मा"
                      value={volForm.fullName}
                      onChange={(e) => setVolForm({ ...volForm, fullName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10 अंकों का नंबर"
                      value={volForm.mobile}
                      onChange={(e) => setVolForm({ ...volForm, mobile: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Ward + Address alongside each other */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">आपका वार्ड *</label>
                    <select
                      value={volForm.wardLocality}
                      onChange={(e) => setVolForm({ ...volForm, wardLocality: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      {BADNAGAR_WARDS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">पूरा पता / मोहल्ला *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. स्टेशन रोड, बड़नगर"
                      value={volForm.address}
                      onChange={(e) => setVolForm({ ...volForm, address: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">सेवा देने हेतु समय / उपलब्धता</label>
                  <input
                    type="text"
                    placeholder="उदा. सप्ताहांत (शनिवार / रविवार) अथवा सायंकाल"
                    value={volForm.availability}
                    onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                {/* पूर्व में समाज सेवा की गई है तो उसकी जानकारी लिखने का ऑप्शन */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    पूर्व में की गई समाज सेवा का अनुभव / विवरण (वैकल्पिक)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="उदा. पूर्व में रक्तदान शिविरों का संचालन किया, कोरोना काल में भोजन वितरण किया, धार्मिक मेलों व नगर उत्सवों में सेवा दी, आदि..."
                    value={volForm.pastExperience}
                    onChange={(e) => setVolForm({ ...volForm, pastExperience: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType('NONE')}
                    className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold cursor-pointer"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'पंजीकरण हो रहा है...' : 'समाज सेवी के रूप में पंजीकरण करें'}
                  </button>
                </div>
              </form>
            )}

            {/* Lost & Found Modal (With Ward + Address) */}
            {modalType === 'LOST_FOUND' && (
              <form onSubmit={handleLfSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">प्रकार *</label>
                  <select
                    value={lfForm.type}
                    onChange={(e) => setLfForm({ ...lfForm, type: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                  >
                    <option value="LOST">खोया (गुम हुआ सामान)</option>
                    <option value="FOUND">पाया (मिला हुआ सामान)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">सामग्री का शीर्षक *</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. काले रंग का पर्स / वाहन चाबी"
                    value={lfForm.title}
                    onChange={(e) => setLfForm({ ...lfForm, title: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>

                {/* Ward + Address alongside each other */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">वार्ड का चयन *</label>
                    <select
                      value={lfForm.ward}
                      onChange={(e) => setLfForm({ ...lfForm, ward: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                    >
                      {BADNAGAR_WARDS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">स्थान / पता *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. सिविल अस्पताल प्रतीक्षालय"
                      value={lfForm.locality}
                      onChange={(e) => setLfForm({ ...lfForm, locality: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">संपर्क व्यक्ति का नाम</label>
                    <input
                      type="text"
                      placeholder="आपका नाम"
                      value={lfForm.contactName}
                      onChange={(e) => setLfForm({ ...lfForm, contactName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">संपर्क मोबाइल *</label>
                    <input
                      type="tel"
                      required
                      placeholder="मोबाइल नंबर"
                      value={lfForm.contactNumber}
                      onChange={(e) => setLfForm({ ...lfForm, contactNumber: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">विस्तृत पहचान व विवरण *</label>
                  <textarea
                    rows={2}
                    required
                    value={lfForm.description}
                    onChange={(e) => setLfForm({ ...lfForm, description: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    फोटो जोड़ें (वस्तु / दस्तावेज / सामग्री की फोटो)
                  </label>
                  {!lfForm.imageUrl ? (
                    <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition p-3 text-center">
                      <Camera className="w-6 h-6 text-slate-500 mb-1" />
                      <span className="text-xs font-semibold text-slate-700">फोटो अपलोड करने के लिए यहाँ क्लिक करें</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG या कैमरा फोटो (अधिकतम 10 MB)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLfPhotoUpload}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-50">
                      <img
                        src={lfForm.imageUrl}
                        alt="Uploaded preview"
                        className="w-full h-36 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setLfForm({ ...lfForm, imageUrl: '' })}
                        className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>फोटो हटाएं</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType('NONE')}
                    className="flex-1 py-2 border rounded-xl text-xs text-slate-600 font-semibold"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
                  >
                    {submitting ? 'सहेज रहे हैं...' : 'विवरण दर्ज करें'}
                  </button>
                </div>
              </form>
            )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
