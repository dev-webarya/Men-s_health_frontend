import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { formatConsultationType } from '../../utils/consultationRatings';

export default function RatingModal({
  consultationType,
  doctorName,
  isOpen,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setRating(0);
    setReview('');
    setError('');
    onClose?.();
  };

  const handleSubmit = () => {
    if (!rating) {
      setError('Please choose a star rating.');
      return;
    }

    setError('');
    onSubmit?.({ rating, review });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Rate Your Doctor</h2>
            <p className="mt-1 text-sm text-slate-500">
              {`${formatConsultationType(consultationType)} consultation with ${doctorName || 'your doctor'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div>
            <p className="text-sm font-semibold text-slate-700">Your rating</p>
            <div className="mt-3 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= rating;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className={`rounded-full p-2 transition-colors ${
                      active ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'
                    }`}
                  >
                    <Star className="h-7 w-7" fill={active ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700" htmlFor="rating-review">
              Review
            </label>
            <textarea
              id="rating-review"
              rows={4}
              value={review}
              onChange={(event) => setReview(event.target.value)}
              placeholder="Optional feedback"
              className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition-colors focus:border-teal-500"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
