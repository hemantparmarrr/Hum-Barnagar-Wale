import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Star, Trash2, X } from 'lucide-react';
import { HospitalListing, ItemFeedbackReview, User as UserType } from '../types';

const HOSPITAL_RATING_LABELS: Record<number, string> = {
  1: 'सुधार की आवश्यकता',
  2: 'सामान्य से कम',
  3: 'संतोषजनक सेवा',
  4: 'अच्छा अनुभव',
  5: 'उत्कृष्ट सेवा व व्यवहार',
};

const VISIT_TYPE_OPTIONS = [
  'ओपीडी परामर्श',
  'आपातकालीन सेवा',
  'भर्ती / ऑपरेशन',
  'जाँच / पैथोलॉजी लैब',
  'मातृ एवं शिशु देखभाल',
  'दवाई व स्टाफ व्यवहार',
];

function formatReviewDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('hi-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function computeHospitalRatingStats(reviews?: ItemFeedbackReview[]) {
  const list = Array.isArray(reviews) ? reviews : [];
  if (list.length === 0) {
    return {
      count: 0,
      average: 0,
      countsByStar: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
    };
  }
  const countsByStar: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of list) {
    const val = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    sum += val;
    countsByStar[val] = (countsByStar[val] || 0) + 1;
  }
  return {
    count: list.length,
    average: sum / list.length,
    countsByStar,
  };
}

interface HospitalCardRatingStripProps {
  hospital: HospitalListing;
  onOpenReviews: (hospital: HospitalListing) => void;
}

/**
 * Clean, zero-pill Star Rating + Latest Patient Experience strip
 * embedded directly inside every Hospital & Clinic listing card.
 */
export const HospitalCardRatingStrip: React.FC<HospitalCardRatingStripProps> = ({
  hospital,
  onOpenReviews,
}) => {
  const reviews = Array.isArray(hospital.reviews) ? hospital.reviews : [];
  const { count, average } = useMemo(() => computeHospitalRatingStats(reviews), [reviews]);
  const latestReview = reviews[0] || null;

  return (
    <div className="pt-3 border-t border-slate-100 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-0.5 shrink-0" aria-label={count > 0 ? `${average.toFixed(1)} स्टार रेटिंग` : 'अभी रेटिंग नहीं'}>
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = count > 0 && star <= Math.round(average);
              return (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    filled ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                  }`}
                />
              );
            })}
          </div>
          {count > 0 ? (
            <div className="flex items-center gap-1.5 text-xs text-slate-600 min-w-0">
              <span className="font-black text-slate-900 tabular-nums">
                {average.toFixed(1)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenReviews(hospital)}
                className="font-semibold text-slate-600 hover:text-slate-900 hover:underline truncate cursor-pointer tabular-nums"
              >
                {count} मरीज अनुभव
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-500 truncate">
              अभी कोई अनुभव दर्ज नहीं
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenReviews(hospital)}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>{count > 0 ? 'रेटिंग व अनुभव लिखें' : 'पहला अनुभव लिखें'}</span>
        </button>
      </div>

      {latestReview && (
        <button
          type="button"
          onClick={() => onOpenReviews(hospital)}
          className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 transition cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="font-bold text-slate-800 truncate">
              {latestReview.userName}
              {latestReview.visitType ? ` · ${latestReview.visitType}` : ''}
            </span>
            <span className="font-bold text-amber-700 tabular-nums shrink-0">
              {latestReview.rating}★
            </span>
          </div>
          <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
            “{latestReview.comment}”
          </p>
        </button>
      )}
    </div>
  );
};

interface HospitalPatientReviewsModalProps {
  hospital: HospitalListing | null;
  currentUser?: UserType | null;
  isAdmin?: boolean;
  onClose: () => void;
  onSubmitHospitalReview: (
    hospitalId: string,
    review: { rating: number; comment: string; userName: string; visitType?: string }
  ) => Promise<void>;
  onDeleteHospitalReview?: (hospitalId: string, reviewId: string) => Promise<void>;
}

export const HospitalPatientReviewsModal: React.FC<HospitalPatientReviewsModalProps> = ({
  hospital,
  currentUser = null,
  isAdmin = false,
  onClose,
  onSubmitHospitalReview,
  onDeleteHospitalReview,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [patientName, setPatientName] = useState<string>('');
  const [visitType, setVisitType] = useState<string>(VISIT_TYPE_OPTIONS[0]);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const reviews = useMemo(
    () => (hospital && Array.isArray(hospital.reviews) ? hospital.reviews : []),
    [hospital]
  );

  const { count, average, countsByStar } = useMemo(
    () => computeHospitalRatingStats(reviews),
    [reviews]
  );

  const myExistingReview = useMemo(() => {
    if (!currentUser || reviews.length === 0) return null;
    const cleanUserMobile = String(currentUser.mobile || '').replace(/\D/g, '').slice(-10);
    return (
      reviews.find((r) => {
        if (currentUser.id && r.userId === currentUser.id) return true;
        if (
          cleanUserMobile.length === 10 &&
          r.userMobile &&
          String(r.userMobile).replace(/\D/g, '').slice(-10) === cleanUserMobile
        ) {
          return true;
        }
        return false;
      }) || null
    );
  }, [currentUser, reviews]);

  useEffect(() => {
    if (!hospital) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    if (myExistingReview) {
      setRating(myExistingReview.rating || 5);
      setPatientName(myExistingReview.userName || currentUser?.fullName || '');
      setVisitType(myExistingReview.visitType || VISIT_TYPE_OPTIONS[0]);
      setComment(myExistingReview.comment || '');
    } else {
      setRating(5);
      setPatientName(currentUser?.fullName || '');
      setVisitType(VISIT_TYPE_OPTIONS[0]);
      setComment('');
    }
  }, [hospital?.id, myExistingReview?.id, currentUser?.fullName]);

  if (!hospital) return null;

  const activeStarPreview = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanComment = comment.trim();
    if (cleanComment.length < 2) {
      setErrorMsg('कृपया अपना संक्षिप्त अनुभव (कम से कम 2 अक्षर) लिखें।');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onSubmitHospitalReview(hospital.id, {
        rating,
        comment: cleanComment.slice(0, 400),
        userName: patientName.trim() || currentUser?.fullName || 'बड़नगर मरीज',
        visitType,
      });
      setSuccessMsg(
        myExistingReview
          ? 'आपका अनुभव और स्टार रेटिंग अपडेट हो गई!'
          : 'आपकी स्टार रेटिंग और अनुभव सफलतापूर्वक जुड़ गया!'
      );
      if (!myExistingReview) {
        setComment('');
      }
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'रेटिंग सहेजने में त्रुटि आई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!onDeleteHospitalReview) return;
    setDeletingId(reviewId);
    setErrorMsg(null);
    try {
      await onDeleteHospitalReview(hospital.id, reviewId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'समीक्षा हटाने में त्रुटि आई।');
    } finally {
      setDeletingId(null);
    }
  };

  const cleanCurrentMobile = String(currentUser?.mobile || '').replace(/\D/g, '').slice(-10);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-3.5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-black text-slate-900 truncate">
              {hospital.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {hospital.hospitalType} · मरीजों की स्टार रेटिंग व अनुभव
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="बंद करें"
            className="w-9 h-9 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Rating Overview Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pb-4 border-b border-slate-100 items-center">
            <div className="sm:col-span-5 text-center sm:text-left space-y-1">
              <div className="flex items-baseline justify-center sm:justify-start gap-1.5">
                <span className="text-3xl font-black text-slate-900 tabular-nums">
                  {count > 0 ? average.toFixed(1) : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-500">/ 5</span>
              </div>
              <div className="flex items-center justify-center sm:justify-start gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      count > 0 && s <= Math.round(average)
                        ? 'text-amber-500 fill-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                {count > 0 ? `कुल ${count} मरीज अनुभव` : 'पहली रेटिंग दें'}
              </p>
            </div>

            <div className="sm:col-span-7 space-y-1.5">
              {[5, 4, 3, 2, 1].map((starNum) => {
                const c = countsByStar[starNum] || 0;
                const pct = count > 0 ? Math.round((c / count) * 100) : 0;
                return (
                  <div key={starNum} className="flex items-center gap-2 text-xs">
                    <span className="w-6 font-bold text-slate-700 tabular-nums shrink-0">
                      {starNum}★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-[11px] text-slate-500 tabular-nums shrink-0">
                      {c}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Patient Review Composer Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-black text-slate-900">
                {myExistingReview ? 'अपना अनुभव अपडेट करें' : 'अपना अनुभव व स्टार रेटिंग लिखें'}
              </h4>
              <span className="text-xs font-bold text-amber-700">
                {HOSPITAL_RATING_LABELS[activeStarPreview]}
              </span>
            </div>

            {/* Interactive 1–5 Star Touch Selector */}
            <div className="flex items-center gap-1" role="radiogroup" aria-label="स्टार रेटिंग चुनें">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= activeStarPreview;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} स्टार`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-amber-50 transition cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-transform duration-150 ${
                        active
                          ? 'text-amber-500 fill-amber-400 scale-105'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मरीज / परिजन का नाम *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="आपका नाम"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  विज़िट / सेवा का प्रकार
                </label>
                <select
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-teal-700"
                >
                  {VISIT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  संक्षिप्त अनुभव (Review) *
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {comment.length}/400
                </span>
              </div>
              <textarea
                rows={3}
                required
                maxLength={400}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="डॉक्टर का व्यवहार, साफ-सफाई, प्रतीक्षा समय या इलाज का अपना संक्षिप्त अनुभव लिखें..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-teal-700"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-black transition cursor-pointer"
            >
              {submitting
                ? 'सहेजा जा रहा है...'
                : myExistingReview
                ? 'अपनी रेटिंग व अनुभव अपडेट करें'
                : 'स्टार रेटिंग व अनुभव प्रकाशित करें'}
            </button>
          </form>

          {/* Existing Patient Reviews List */}
          <div className="space-y-3">
            <h4 className="text-sm font-black text-slate-900">
              मरीजों के अनुभव ({count})
            </h4>

            {reviews.length === 0 ? (
              <div className="py-6 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                अभी इस अस्पताल/क्लिनिक के लिए कोई अनुभव दर्ज नहीं है। ऊपर स्टार चुनकर पहला अनुभव साझा करें।
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => {
                  const isOwnRev = Boolean(
                    currentUser &&
                      ((currentUser.id && rev.userId === currentUser.id) ||
                        (cleanCurrentMobile.length === 10 &&
                          rev.userMobile &&
                          String(rev.userMobile).replace(/\D/g, '').slice(-10) ===
                            cleanCurrentMobile))
                  );
                  const canDelete = Boolean(onDeleteHospitalReview && (isAdmin || isOwnRev));

                  return (
                    <article key={rev.id} className="py-3 first:pt-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-bold text-slate-900">{rev.userName}</span>
                            {rev.visitType && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-slate-500">{rev.visitType}</span>
                              </>
                            )}
                            {rev.createdAt && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-slate-400">
                                  {formatReviewDate(rev.updatedAt || rev.createdAt)}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 mt-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= Math.round(rev.rating || 0)
                                    ? 'text-amber-500 fill-amber-400'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === rev.id}
                            onClick={() => handleDelete(rev.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0 disabled:opacity-50"
                            title="समीक्षा हटाएं"
                            aria-label="समीक्षा हटाएं"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {rev.comment}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
