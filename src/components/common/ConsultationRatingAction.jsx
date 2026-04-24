import React, { useEffect, useRef, useState } from 'react';
import RatingModal from './RatingModal';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';

export default function ConsultationRatingAction({
  consultationId,
  autoOpen = false,
  buttonClassName = '',
  alreadyRatedClassName = '',
  showAlreadyRated = true,
}) {
  const { getConsultation, submitRating } = useConsultationRatings();
  const consultation = getConsultation(consultationId);
  const [isOpen, setIsOpen] = useState(false);
  const lastAutoOpenedId = useRef(null);

  useEffect(() => {
    if (
      autoOpen
      && lastAutoOpenedId.current !== consultationId
      && consultation?.status === 'completed'
      && !consultation?.isRated
    ) {
      lastAutoOpenedId.current = consultationId;
      const timer = window.setTimeout(() => {
        setIsOpen(true);
      }, 0);

      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [autoOpen, consultation?.isRated, consultation?.status, consultationId]);

  if (!consultation || consultation.status !== 'completed') {
    return null;
  }

  if (consultation.isRated) {
    if (!showAlreadyRated) return null;

    return (
      <span
        className={alreadyRatedClassName || 'inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'}
      >
        Already rated
      </span>
    );
  }

  const handleSubmit = ({ rating, review }) => {
    const result = submitRating({
      consultationId: consultation.id,
      doctorId: consultation.doctorId,
      doctorName: consultation.doctorName,
      rating,
      review,
    });

    if (result.success) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={buttonClassName || 'inline-flex items-center rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-700'}
      >
        Rate Your Doctor
      </button>

      <RatingModal
        key={`${consultation.id}-${isOpen ? 'open' : 'closed'}`}
        consultationType={consultation.type}
        doctorName={consultation.doctorName}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSubmit={handleSubmit}
      />
    </>
  );
}
