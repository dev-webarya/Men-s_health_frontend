import { useState } from 'react';
import { CheckCircle, FileText, Star } from 'lucide-react';
import { patientApi } from '../../apis/backendEndpoints';

function saveLocalRating(ratingData) {
  if (typeof window === 'undefined') return;
  try {
    const stored = JSON.parse(window.localStorage.getItem('consultationRatings') || '[]');
    const exists = stored.some((item) => item.consultationId === ratingData.consultationId);
    if (!exists) {
      window.localStorage.setItem('consultationRatings', JSON.stringify([...stored, ratingData]));
    }
  } catch {
    // Local rating fallback is best-effort only.
  }
}

function formatDuration(totalSeconds = 0) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function ConsultationCompletedScreen({
  consultationId,
  consultationType = 'video',
  doctorId,
  doctorName = 'Doctor',
  duration = 0,
  reportsCount = 0,
  onBackToPayment,
  backButtonLabel = 'Back to payment',
}) {
  const [showPrescription, setShowPrescription] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [ratingError, setRatingError] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const readableTypeMap = {
    audio: 'audio',
    chat: 'chat',
    message: 'message',
    video: 'video',
  };
  const readableType = readableTypeMap[consultationType] || 'video';
  const hasDoctorReplyAction = consultationType === 'chat' || consultationType === 'message';
  const doctorReplyPath = consultationType === 'chat' ? '/patient/chat-history' : '/patient/messages';

  const handleSubmitRating = async () => {
    if (rating === 0) return;
    setRatingError('');
    setIsSubmittingRating(true);
    try {
      const ratingData = {
        consultationId: consultationId || `${consultationType}-${doctorId || doctorName}`,
        doctorId: String(doctorId || ''),
        doctorName,
        consultationType,
        rating,
        review,
        createdAt: new Date().toISOString(),
      };
      await patientApi.submitDoctorRating(ratingData);
      saveLocalRating(ratingData);
      setRatingSubmitted(true);
    } catch (error) {
      if (error.status === 404 || /not found/i.test(String(error.message || ''))) {
        saveLocalRating({
          consultationId: consultationId || `${consultationType}-${doctorId || doctorName}`,
          doctorId: String(doctorId || ''),
          doctorName,
          consultationType,
          rating,
          review,
          createdAt: new Date().toISOString(),
        });
        setRatingSubmitted(true);
        setRatingError('Rating saved locally. Please restart backend to sync the new ratings API.');
      } else {
        setRatingError(error.message || 'Unable to submit rating. Please try again.');
      }
    } finally {
      setIsSubmittingRating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl sm:p-8">
        {onBackToPayment && (
          <button
            type="button"
            onClick={onBackToPayment}
            className="mb-5 inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            {backButtonLabel}
          </button>
        )}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle className="h-11 w-11" />
        </div>

        <h2 className="mt-5 text-3xl font-bold text-slate-950 sm:text-4xl">Consultation completed</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
          Your private {readableType} consultation with {doctorName} has ended.
        </p>

        <div className="mt-7 rounded-2xl bg-slate-50 p-5 text-left text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Duration</span>
            <span className="font-bold text-slate-950">{formatDuration(duration)}</span>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-slate-500">Reports shared</span>
            <span className="font-bold text-slate-950">{reportsCount}</span>
          </div>
        </div>

        {showPrescription && (
          <div className="mt-5 rounded-2xl border border-teal-100 bg-teal-50 p-5 text-left">
            <div className="flex items-center gap-2 text-teal-800">
              <FileText className="h-5 w-5" />
              <h3 className="font-bold">Prescription preview</h3>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p><span className="font-semibold">Doctor:</span> {doctorName}</p>
              <p><span className="font-semibold">Advice:</span> Follow the consultation guidance discussed during the call.</p>
              <p><span className="font-semibold">Follow-up:</span> Recommended if symptoms continue or worsen.</p>
            </div>
          </div>
        )}

        {showRatingForm && (
        <div className="mt-6 rounded-2xl border border-slate-200 p-5 text-left">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-bold text-slate-950">Rate your doctor</h3>
              <p className="mt-1 text-sm text-slate-500">Your feedback helps improve care quality.</p>
            </div>
            {ratingSubmitted && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                Rating submitted
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => {
                  setRating(value);
                  setRatingSubmitted(false);
                }}
                className="rounded-full p-1 transition hover:bg-amber-50"
                aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
              >
                <Star
                  className={`h-7 w-7 ${
                    value <= (hoverRating || rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-sm font-semibold text-slate-600">
              {rating ? `${rating}/5` : 'Select rating'}
            </span>
          </div>

          <textarea
            value={review}
            onChange={(event) => {
              setReview(event.target.value);
              setRatingSubmitted(false);
            }}
            placeholder="Write an optional review..."
            rows={3}
            className="mt-4 w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
          />

          <button
            type="button"
            onClick={handleSubmitRating}
            disabled={rating === 0 || isSubmittingRating}
            className="mt-3 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmittingRating ? 'Submitting...' : ratingSubmitted ? 'Rating submitted' : 'Submit rating'}
          </button>
          {ratingError && <p className="mt-2 text-sm font-semibold text-red-600">{ratingError}</p>}
        </div>
        )}

        <div className={`mt-6 grid gap-3 ${hasDoctorReplyAction ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          <button
            type="button"
            onClick={() => setShowPrescription((current) => !current)}
            className="rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            View prescription
          </button>
          <button
            type="button"
            onClick={() => { window.location.href = '/patient'; }}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Go to dashboard
          </button>
          {hasDoctorReplyAction && (
            <button
              type="button"
              onClick={() => { window.location.href = doctorReplyPath; }}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              View doctor reply
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRatingForm((current) => !current)}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Doctor rating
          </button>
        </div>
      </div>
    </div>
  );
}
