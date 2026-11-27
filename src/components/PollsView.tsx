import React, { useState, useEffect } from 'react';
import {
  Vote,
  MessageSquarePlus,
  MessageSquare,
  ThumbsUp,
  CheckCircle2,
  Send,
  User as UserIcon,
  Calendar,
  Share2,
  Check,
  Edit3,
  Trash2,
  Plus,
} from 'lucide-react';
import { CivicPoll, CitizenOpinion, User as UserType } from '../types';
import { BADNAGAR_WARDS } from '../data/seedData';
import { ListSeeMoreBar, useListPagination } from './ListSeeMoreBar';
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

interface PollsViewProps {
  polls: CivicPoll[];
  opinions?: CitizenOpinion[];
  isAdmin?: boolean;
  onVote: (pollId: string, optionId: number) => Promise<void>;
  onSubmitOpinion?: (data: {
    authorName: string;
    authorUsername?: string;
    mobile: string;
    wardLocality: string;
    topic: string;
    opinion: string;
  }) => Promise<void>;
  onUpdateOpinion?: (id: string, data: Partial<CitizenOpinion>) => Promise<void>;
  onDeleteOpinion?: (id: string) => Promise<void>;
  onAddPoll?: (poll: {
    question: string;
    category: string;
    endDate: string;
    options: string[];
  }) => Promise<void>;
  onUpdatePoll?: (id: string, data: Partial<CivicPoll>) => Promise<void>;
  onDeletePoll?: (id: string) => Promise<void>;
  onLikeOpinion?: (id: string) => Promise<void>;
  currentUser?: UserType | null;
  activeSubTab?: 'OPINIONS' | 'POLLS';
  onSubTabChange?: (tab: 'OPINIONS' | 'POLLS') => void;
  hiddenSubSections?: string[];
  onToggleSubSectionHidden?: (subId: string) => void;
  subSectionOrder?: string[];
  onUpdateSubSectionOrder?: (orderedIds: string[]) => void;
}

export const PollsView: React.FC<PollsViewProps> = ({
  polls,
  opinions = [],
  isAdmin = false,
  onVote,
  onSubmitOpinion,
  onUpdateOpinion,
  onDeleteOpinion,
  onAddPoll,
  onUpdatePoll,
  onDeletePoll,
  onLikeOpinion,
  currentUser,
  activeSubTab,
  onSubTabChange,
  hiddenSubSections = [],
  onToggleSubSectionHidden,
  subSectionOrder,
  onUpdateSubSectionOrder,
}) => {
  const [showSubBarControls, setShowSubBarControls] = useState(false);
  const hideOpinions = hiddenSubSections.includes('polls_opinions');
  const hidePolls = hiddenSubSections.includes('polls_voting');
  const orderedPollSubs = orderSubSectionItems(
    [
      { id: 'polls_opinions', tab: 'OPINIONS' as const, label: 'जनता की राय व सुझाव' },
      { id: 'polls_voting', tab: 'POLLS' as const, label: 'सक्रिय जनमत पोल' },
    ],
    subSectionOrder
  );
  const hiddenPollSubCount = orderedPollSubs.filter((s) =>
    hiddenSubSections.includes(s.id)
  ).length;
  const [activeTab, setActiveTab] = useState<'OPINIONS' | 'POLLS'>(
    activeSubTab || (hideOpinions && !hidePolls ? 'POLLS' : 'OPINIONS')
  );
  const [votingId, setVotingId] = useState<string | null>(null);
  const [showOpinionModal, setShowOpinionModal] = useState<boolean>(false);
  const [editingOpinionId, setEditingOpinionId] = useState<string | null>(null);
  const [showPollModal, setShowPollModal] = useState<boolean>(false);
  const [editingPollId, setEditingPollId] = useState<string | null>(null);
  const [pollForm, setPollForm] = useState({
    question: '',
    category: 'नगर विकास व यातायात',
    endDate: '30 दिवस',
    option1: 'हाँ, पूर्णतः सहमत',
    option2: 'नहीं, असहमत',
    option3: 'आंशिक सुधार आवश्यक',
  });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [copiedLinkType, setCopiedLinkType] = useState<'OPINIONS' | 'POLLS' | null>(null);

  const opinionsPagination = useListPagination(opinions, {
    initialCount: 10,
    step: 10,
    resetKey: activeTab,
  });

  const pollsPagination = useListPagination(polls, {
    initialCount: 10,
    step: 10,
    resetKey: activeTab,
  });

  useEffect(() => {
    if (activeSubTab && activeSubTab !== activeTab) {
      setActiveTab(activeSubTab);
    }
  }, [activeSubTab]);

  useEffect(() => {
    if (activeTab === 'OPINIONS' && hideOpinions && !hidePolls) {
      setActiveTab('POLLS');
    } else if (activeTab === 'POLLS' && hidePolls && !hideOpinions) {
      setActiveTab('OPINIONS');
    }
  }, [activeTab, hideOpinions, hidePolls]);

  const handleSelectTab = (nextTab: 'OPINIONS' | 'POLLS') => {
    setActiveTab(nextTab);
    if (onSubTabChange) {
      onSubTabChange(nextTab);
    }
  };

  const PUBLIC_SITE_ORIGIN = 'https://humbarnagarwale.ai.studio';
  const opinionsDirectUrl = `${PUBLIC_SITE_ORIGIN}/opinions`;
  const pollsDirectUrl = `${PUBLIC_SITE_ORIGIN}/polls`;

  const handleShareSubSection = async (type: 'OPINIONS' | 'POLLS') => {
    const url = type === 'OPINIONS' ? opinionsDirectUrl : pollsDirectUrl;
    const title =
      type === 'OPINIONS'
        ? 'हम बड़नगर वाले — जनता की राय व सुझाव मंच'
        : 'हम बड़नगर वाले — सक्रिय जनमत पोल (Civic Polls)';
    const payload = `${title}\n${url}`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch {}
    }

    try {
      await navigator.clipboard.writeText(payload);
      setCopiedLinkType(type);
      setTimeout(() => setCopiedLinkType(null), 2500);
    } catch {
      const input = document.createElement('textarea');
      input.value = payload;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedLinkType(type);
      setTimeout(() => setCopiedLinkType(null), 2500);
    }
  };

  // Account-derived identity (automatically taken from logged-in account)
  const accountName = currentUser?.fullName || 'बड़नगर नागरिक';
  const accountUsername = (currentUser?.username || currentUser?.id || 'citizen').replace(/^@+/, '');
  const accountMobile = currentUser?.mobile || '';

  // Opinion Form State (Ward + Address)
  const [wardLocality, setWardLocality] = useState<string>(
    currentUser?.wardLocality || BADNAGAR_WARDS[0]
  );
  const [addressDetail, setAddressDetail] = useState<string>('');
  const [topic, setTopic] = useState<string>('यातायात व पार्किंग सुधार');
  const [opinionText, setOpinionText] = useState<string>('');

  useEffect(() => {
    if (currentUser?.wardLocality) {
      setWardLocality(currentUser.wardLocality);
    }
  }, [currentUser]);

  const topicOptions = [
    'यातायात व पार्किंग सुधार',
    'सड़क एवं डिवाइडर निर्माण',
    'स्वच्छता एवं कचरा प्रबंधन',
    'पेयजल आपूर्ति व जल संरक्षण',
    'स्ट्रीट लाइट व सुरक्षा',
    'बाजार व्यवस्था व अतिक्रमण',
    'पार्क, खेल मैदान व हरियाली',
    'स्वास्थ्य, अस्पताल व दवाएं',
    'अन्य जनहित सुझाव',
  ];

  const handleVoteClick = async (pollId: string, optionId: number) => {
    setVotingId(pollId);
    try {
      await onVote(pollId, optionId);
    } catch {
      // handled
    } finally {
      setVotingId(null);
    }
  };

  const openEditOpinionModal = (op: CitizenOpinion) => {
    setEditingOpinionId(op.id);
    setTopic(op.topic || topicOptions[0]);
    setOpinionText(op.opinion);
    setWardLocality(op.wardLocality || BADNAGAR_WARDS[0]);
    setAddressDetail('');
    setShowOpinionModal(true);
  };

  const handleOpinionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opinionText.trim()) return;

    const combinedWardAndAddress = addressDetail.trim()
      ? `${wardLocality} — ${addressDetail.trim()}`
      : wardLocality;

    setSubmitting(true);
    try {
      if (editingOpinionId && onUpdateOpinion) {
        await onUpdateOpinion(editingOpinionId, {
          topic,
          opinion: opinionText.trim(),
          wardLocality: combinedWardAndAddress,
        });
      } else if (onSubmitOpinion) {
        await onSubmitOpinion({
          authorName: accountName.trim(),
          authorUsername: accountUsername.trim(),
          mobile: accountMobile.trim() || '98260XXXXX',
          wardLocality: combinedWardAndAddress,
          topic,
          opinion: opinionText.trim(),
        });
      }
      setOpinionText('');
      setAddressDetail('');
      setEditingOpinionId(null);
      setShowOpinionModal(false);
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const openAddPollModal = () => {
    setEditingPollId(null);
    setPollForm({
      question: '',
      category: 'नगर विकास व यातायात',
      endDate: '30 दिवस',
      option1: 'हाँ, पूर्णतः सहमत',
      option2: 'नहीं, असहमत',
      option3: 'आंशिक सुधार आवश्यक',
    });
    setShowPollModal(true);
  };

  const openEditPollModal = (poll: CivicPoll) => {
    setEditingPollId(poll.id);
    setPollForm({
      question: poll.question,
      category: poll.category,
      endDate: poll.endDate,
      option1: poll.options[0]?.text || 'हाँ',
      option2: poll.options[1]?.text || 'नहीं',
      option3: poll.options[2]?.text || '',
    });
    setShowPollModal(true);
  };

  const handlePollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pollForm.question.trim()) return;
    setSubmitting(true);
    try {
      const optTexts = [pollForm.option1, pollForm.option2, pollForm.option3]
        .map((s) => s.trim())
        .filter(Boolean);
      if (editingPollId && onUpdatePoll) {
        const existing = polls.find((p) => p.id === editingPollId);
        const updatedOptions = optTexts.map((text, idx) => ({
          id: idx + 1,
          text,
          votes: existing?.options[idx]?.votes || 0,
        }));
        await onUpdatePoll(editingPollId, {
          question: pollForm.question.trim(),
          category: pollForm.category.trim(),
          endDate: pollForm.endDate.trim() || '30 दिवस',
          options: updatedOptions,
        });
      } else if (onAddPoll) {
        await onAddPoll({
          question: pollForm.question.trim(),
          category: pollForm.category.trim(),
          endDate: pollForm.endDate.trim() || '30 दिवस',
          options: optTexts.length >= 2 ? optTexts : ['हाँ', 'नहीं'],
        });
      }
      setShowPollModal(false);
      setEditingPollId(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (id: string) => {
    if (likedMap[id]) return;
    setLikedMap((prev) => ({ ...prev, [id]: true }));
    if (onLikeOpinion) {
      await onLikeOpinion(id);
    }
  };

  const activeHeaderKey = activeTab === 'OPINIONS' ? 'opinions' : 'polls';
  const {
    title: headerTitle,
    subtitle: headerSubtitle,
    isEditing: isEditingHeader,
    setIsEditing: setIsEditingHeader,
    saveHeader,
  } = usePermanentSectionHeader(activeHeaderKey, {
    title: activeTab === 'OPINIONS' ? 'जनता की राय व विचार मंच' : 'जनमत पोल (Civic Polls)',
    subtitle:
      'बड़नगर के विकास, सुविधाओं व नियमों पर नागरिकों के स्वतंत्र विचार, सुझाव एवं जनमत (दोनों सेक्शन की अलग-अलग लिंक उपलब्ध)',
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Vote className="w-6 h-6 text-teal-600 shrink-0" />
              <h1 className="text-xl font-black text-slate-900">{headerTitle}</h1>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <SectionHeaderEditButton
                isEditing={isEditingHeader}
                onToggle={() => setIsEditingHeader(!isEditingHeader)}
                variant="light"
              />
            )}
            {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
              <InlineSubSectionBarTrigger
                hiddenCount={hiddenPollSubCount}
                isOpen={showSubBarControls}
                onClick={() => setShowSubBarControls((prev) => !prev)}
              />
            )}
            {isAdmin && onAddPoll && (
              <button
                type="button"
                onClick={openAddPollModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>नया पोल जोड़ें (Admin)</span>
              </button>
            )}
            <button
              onClick={() => {
                setEditingOpinionId(null);
                setOpinionText('');
                setShowOpinionModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>अपनी राय लिखें</span>
            </button>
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

      {isAdmin && (onToggleSubSectionHidden || onUpdateSubSectionOrder) && (
        <InlineSubSectionBarControls
          title="पोल व जनता की राय — सब-सेक्शन आगे-पीछे व हाइड (Admin)"
          items={orderedPollSubs.map((s) => ({ id: s.id, label: s.label }))}
          hiddenSubSections={hiddenSubSections}
          onToggleHidden={onToggleSubSectionHidden}
          onMoveOrder={onUpdateSubSectionOrder}
          isOpen={showSubBarControls}
          onClose={() => setShowSubBarControls(false)}
        />
      )}

      {/* Main Switcher Cards with Separate Direct Links for Opinions & Polls (Ordered by Admin) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {orderedPollSubs.map((sub, idx) => {
          if (hiddenSubSections.includes(sub.id)) return null;
          if (sub.tab === 'OPINIONS') {
            return (
              <div
                key={sub.id}
                onClick={() => handleSelectTab('OPINIONS')}
                className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                  activeTab === 'OPINIONS'
                    ? 'border-teal-600 bg-teal-50/70 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`p-2 rounded-xl ${
                        activeTab === 'OPINIONS'
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-xs sm:text-sm font-black text-slate-900">
                        {idx + 1}. जनता की राय व सुझाव ({opinions.length})
                      </h2>
                      <span className="text-[10px] font-mono text-teal-800">/opinions</span>
                    </div>
                  </div>
                  {activeTab === 'OPINIONS' && (
                    <span className="px-2 py-0.5 rounded-full bg-teal-700 text-white text-[10px] font-bold">
                      सक्रिय
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-teal-200/60">
                  <span className="text-[11px] text-slate-600">नागरिकों के खुले विचार</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShareSubSection('OPINIONS');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-300 text-teal-900 hover:bg-teal-100 text-[11px] font-bold transition cursor-pointer"
                  >
                    {copiedLinkType === 'OPINIONS' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">राय लिंक कॉपी!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3 h-3 text-teal-700" />
                        <span>जनता की राय लिंक शेयर करें</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          }
          return (
            <div
              key={sub.id}
              onClick={() => handleSelectTab('POLLS')}
              className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                activeTab === 'POLLS'
                  ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`p-2 rounded-xl ${
                      activeTab === 'POLLS'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Vote className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-black text-slate-900">
                      {idx + 1}. सक्रिय जनमत पोल ({polls.length})
                    </h2>
                    <span className="text-[10px] font-mono text-indigo-800">/polls</span>
                  </div>
                </div>
                {activeTab === 'POLLS' && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-700 text-white text-[10px] font-bold">
                    सक्रिय
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-indigo-200/60">
                <span className="text-[11px] text-slate-600">वोटिंग एवं जनमत प्रतिशत</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShareSubSection('POLLS');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-900 hover:bg-indigo-100 text-[11px] font-bold transition cursor-pointer"
                >
                  {copiedLinkType === 'POLLS' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700">पोल लिंक कॉपी!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3 h-3 text-indigo-700" />
                      <span>पोल सेक्शन लिंक शेयर करें</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tab 1: Citizen Written Opinions */}
      {activeTab === 'OPINIONS' && !hideOpinions && (
        <div className="space-y-4">
          {opinions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-3">
              <div className="w-14 h-14 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mx-auto border border-teal-200">
                <MessageSquarePlus className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  वर्तमान में कोई नागरिक राय दर्ज नहीं है
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  बड़नगर नगर पालिका, सड़क, सफाई, पेयजल, पार्क अथवा यातायात व्यवस्था पर अपनी राय व सुझाव सीधे लिखें। पहली राय आप दर्ज करें!
                </p>
              </div>
              <button
                onClick={() => setShowOpinionModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>यहाँ अपनी राय लिखें</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {opinionsPagination.visibleItems.map((op) => (
                <div
                  key={op.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                        {op.topic}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(op.createdAt).toLocaleDateString('hi-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        {(() => {
                          const normMob = (m?: string) => String(m || '').replace(/\D/g, '').slice(-10);
                          const cleanUMob = normMob(currentUser?.mobile);
                          const isOpinionOwner = Boolean(
                            currentUser &&
                              ((op.authorUserId && currentUser.id && op.authorUserId === currentUser.id) ||
                                (cleanUMob.length === 10 && normMob(op.mobile) === cleanUMob) ||
                                (op.authorUsername &&
                                  currentUser.username &&
                                  op.authorUsername.toLowerCase() === currentUser.username.toLowerCase()) ||
                                (op.authorName &&
                                  currentUser.fullName &&
                                  op.authorName.trim() === currentUser.fullName.trim()))
                          );
                          if (!isAdmin && !isOpinionOwner) return null;
                          return (
                            <>
                              {onUpdateOpinion && (
                                <button
                                  type="button"
                                  onClick={() => openEditOpinionModal(op)}
                                  className="p-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                                  title="राय एडिट करें"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteOpinion && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteOpinion(op.id)}
                                  className="p-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                                  title="राय हटाएं"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <p className="text-xs text-slate-800 leading-relaxed font-normal whitespace-pre-wrap">
                      "{op.opinion}"
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center flex-wrap gap-1.5 font-bold text-slate-900 text-xs">
                        <UserIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>{op.authorName}</span>
                        {op.authorUsername && (
                          <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                            @{op.authorUsername.replace(/^@+/, '')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 block">
                        {op.wardLocality}
                      </span>
                    </div>

                    <button
                      onClick={() => handleLike(op.id)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                        likedMap[op.id]
                          ? 'bg-teal-50 text-teal-700 border-teal-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <ThumbsUp className={`w-3 h-3 ${likedMap[op.id] ? 'fill-teal-600' : ''}`} />
                      <span>{op.likes || 0} समर्थन</span>
                    </button>
                  </div>
                </div>
              ))}
              </div>
              <ListSeeMoreBar
                visibleCount={opinionsPagination.visibleCount}
                totalCount={opinionsPagination.totalCount}
                hasMore={opinionsPagination.hasMore}
                canCollapse={opinionsPagination.canCollapse}
                remainingCount={opinionsPagination.remainingCount}
                step={10}
                itemLabel="राय व सुझाव"
                onShowMore={opinionsPagination.showMore}
                onShowAll={opinionsPagination.showAll}
                onShowLess={opinionsPagination.showLess}
              />
            </>
          )}
        </div>
      )}

      {/* Tab 2: Civic Polls */}
      {activeTab === 'POLLS' && !hidePolls && (
        <div className="space-y-4">
          {polls.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <Vote className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">वर्तमान में कोई जनमत संग्रह (Poll) सक्रिय नहीं है</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                नगर पालिका अथवा संस्था द्वारा नए विषय पर मतदान प्रारंभ होने पर यहाँ प्रदर्शित किया जाएगा।
              </p>
            </div>
          ) : (
            <>
              {pollsPagination.visibleItems.map((poll) => {
              const hasVoted = poll.userVotedOption !== undefined;
              return (
                <div
                  key={poll.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-100">
                      {poll.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">
                        कुल मत: <strong>{poll.totalVotes}</strong>
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditPollModal(poll)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                            title="एडमिन: पोल एडिट करें"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {onDeletePoll && (
                            <button
                              type="button"
                              onClick={() => onDeletePoll(poll.id)}
                              className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer"
                              title="एडमिन: पोल हटाएं"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <h2 className="text-sm md:text-base font-bold text-slate-900 leading-snug">
                    {poll.question}
                  </h2>

                  <div className="space-y-2.5">
                    {poll.options.map((option) => {
                      const votePercent =
                        poll.totalVotes > 0
                          ? Math.round((option.votes / poll.totalVotes) * 100)
                          : 0;
                      const isSelected = poll.userVotedOption === option.id;

                      return (
                        <button
                          key={option.id}
                          onClick={() => handleVoteClick(poll.id, option.id)}
                          disabled={hasVoted || votingId === poll.id}
                          className={`w-full p-3 rounded-xl border text-left transition relative overflow-hidden flex flex-col justify-center ${
                            isSelected
                              ? 'border-teal-600 bg-teal-50/50'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          {hasVoted && (
                            <div
                              className="absolute inset-y-0 left-0 bg-teal-100/60 -z-0 transition-all duration-500"
                              style={{ width: `${votePercent}%` }}
                            />
                          )}

                          <div className="relative z-10 flex items-center justify-between text-xs font-semibold text-slate-800">
                            <div className="flex items-center gap-2">
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />}
                              <span>{option.text}</span>
                            </div>
                            {hasVoted && (
                              <span className="text-teal-900 font-mono font-bold shrink-0 ml-2">
                                {votePercent}% ({option.votes})
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {hasVoted ? '✓ आपका मत दर्ज हो चुका है' : 'विकल्प पर क्लिक करके अपना मत दें'}
                    </span>
                    <span>समाप्ति: {poll.endDate}</span>
                  </div>
                </div>
              );
            })}
              <ListSeeMoreBar
                visibleCount={pollsPagination.visibleCount}
                totalCount={pollsPagination.totalCount}
                hasMore={pollsPagination.hasMore}
                canCollapse={pollsPagination.canCollapse}
                remainingCount={pollsPagination.remainingCount}
                step={10}
                itemLabel="जनमत पोल"
                onShowMore={pollsPagination.showMore}
                onShowAll={pollsPagination.showAll}
                onShowLess={pollsPagination.showLess}
              />
            </>
          )}
        </div>
      )}

      {/* Modal: Write / Edit Your Opinion */}
      {showOpinionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MessageSquarePlus className="w-4 h-4 text-teal-600" />
                <span>
                  {editingOpinionId ? 'राय व सुझाव एडिट करें' : 'अपनी राय व सुझाव दर्ज करें'}
                </span>
              </h3>
              <button
                onClick={() => {
                  setShowOpinionModal(false);
                  setEditingOpinionId(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleOpinionSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    आपका नाम (अकाउंट से)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={accountName}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 font-bold cursor-not-allowed focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    यूजर ID (अकाउंट से)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`@${accountUsername}`}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-100 text-teal-800 font-mono font-bold cursor-not-allowed focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">वार्ड का चयन *</label>
                  <select
                    value={wardLocality}
                    onChange={(e) => setWardLocality(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                  >
                    {BADNAGAR_WARDS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पता / मोहल्ला / कॉलोनी</label>
                  <input
                    type="text"
                    placeholder="उदा. गांधी चौक, स्टेशन रोड, बड़नगर"
                    value={addressDetail}
                    onChange={(e) => setAddressDetail(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">राय का विषय / संदर्भ <span className="text-red-500">*</span></label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none bg-white"
                >
                  {topicOptions.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  अपनी राय अथवा सुझाव का विस्तार से विवरण <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="बड़नगर के विकास, सड़क, स्वच्छता अथवा सुविधा पर अपने विचार लिखें..."
                  value={opinionText}
                  onChange={(e) => setOpinionText(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-teal-600 leading-relaxed"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowOpinionModal(false);
                    setEditingOpinionId(null);
                  }}
                  className="flex-1 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'सहेज रहे हैं...' : editingOpinionId ? 'बदलाव सहेजें' : 'राय प्रेषित करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Civic Poll (Admin) */}
      {showPollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Vote className="w-4 h-4 text-indigo-600" />
                <span>{editingPollId ? 'जनमत पोल एडिट करें (Admin)' : 'नया जनमत पोल जोड़ें (Admin)'}</span>
              </h3>
              <button
                onClick={() => {
                  setShowPollModal(false);
                  setEditingPollId(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePollSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पोल का प्रश्न *</label>
                <textarea
                  rows={2}
                  required
                  value={pollForm.question}
                  onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                  placeholder="उदा. क्या बड़नगर मुख्य बाजार में शाम 5 से 8 बजे तक चार-पहिया वाहनों का प्रवेश नियंत्रित होना चाहिए?"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">श्रेणी</label>
                  <input
                    type="text"
                    value={pollForm.category}
                    onChange={(e) => setPollForm({ ...pollForm, category: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">समाप्ति अवधि</label>
                  <input
                    type="text"
                    value={pollForm.endDate}
                    onChange={(e) => setPollForm({ ...pollForm, endDate: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">मतदान विकल्प *</label>
                <input
                  type="text"
                  required
                  placeholder="विकल्प 1"
                  value={pollForm.option1}
                  onChange={(e) => setPollForm({ ...pollForm, option1: e.target.value })}
                  className="w-full text-xs p-2 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="विकल्प 2"
                  value={pollForm.option2}
                  onChange={(e) => setPollForm({ ...pollForm, option2: e.target.value })}
                  className="w-full text-xs p-2 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="विकल्प 3 (वैकल्पिक)"
                  value={pollForm.option3}
                  onChange={(e) => setPollForm({ ...pollForm, option3: e.target.value })}
                  className="w-full text-xs p-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPollModal(false);
                    setEditingPollId(null);
                  }}
                  className="flex-1 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  {submitting ? 'सहेज रहे हैं...' : 'पोल सहेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
