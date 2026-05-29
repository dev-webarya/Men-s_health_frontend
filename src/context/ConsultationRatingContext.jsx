/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  PATIENT_APPOINTMENTS,
  getStoredThreads,
} from '../modules/patient/patientPanelData';
import { patientApi } from '../apis/backendEndpoints';
import {
  buildAppointmentConsultation,
  buildMessageConsultation,
  calculateDoctorRatingSummary,
  markConsultationAsRated,
  readStoredConsultations,
  readStoredRatings,
  sortConsultations,
  upsertConsultationRecord,
  writeStoredConsultations,
  writeStoredRatings,
} from '../utils/consultationRatings';

const ConsultationRatingContext = createContext(null);

function applyRatedState(consultations, ratings) {
  const ratedIds = new Set(ratings.map((item) => item.consultationId));

  return sortConsultations(
    consultations.map((item) => ({
      ...item,
      isRated: item.isRated || ratedIds.has(item.id),
    }))
  );
}

export function ConsultationRatingProvider({ children }) {
  const [ratings, setRatings] = useState(() => readStoredRatings());
  const [consultations, setConsultations] = useState(() => {
    let seededConsultations = readStoredConsultations();

    PATIENT_APPOINTMENTS.forEach((appointment) => {
      const record = buildAppointmentConsultation(appointment);
      if (record) {
        seededConsultations = upsertConsultationRecord(seededConsultations, record);
      }
    });

    getStoredThreads().forEach((thread) => {
      const record = buildMessageConsultation(thread);
      if (record) {
        seededConsultations = upsertConsultationRecord(seededConsultations, record);
      }
    });

    writeStoredConsultations(seededConsultations);
    return applyRatedState(seededConsultations, readStoredRatings());
  });

  const refreshFromStorage = useCallback(() => {
    const storedConsultations = readStoredConsultations();
    const storedRatings = readStoredRatings();

    setRatings(storedRatings);
    setConsultations(applyRatedState(storedConsultations, storedRatings));
  }, []);

  const syncConsultation = useCallback((consultation) => {
    const nextConsultations = upsertConsultationRecord(readStoredConsultations(), consultation);
    writeStoredConsultations(nextConsultations);
    refreshFromStorage();
  }, [refreshFromStorage]);

  const syncConsultations = useCallback((items = []) => {
    let nextConsultations = readStoredConsultations();

    items.forEach((item) => {
      nextConsultations = upsertConsultationRecord(nextConsultations, item);
    });

    writeStoredConsultations(nextConsultations);
    refreshFromStorage();
  }, [refreshFromStorage]);

  const submitRating = useCallback(({ consultationId, doctorId, doctorName, rating, review = '' }) => {
    const currentConsultations = readStoredConsultations();
    const targetConsultation = currentConsultations.find((item) => item.id === consultationId);

    if (!targetConsultation || targetConsultation.status !== 'completed') {
      return { success: false, message: 'Consultation is not ready for rating.' };
    }

    const existingRatings = readStoredRatings();
    const hasExistingRating = existingRatings.some((item) => item.consultationId === consultationId);

    if (targetConsultation.isRated || hasExistingRating) {
      return { success: false, message: 'This consultation has already been rated.' };
    }

    const ratingData = {
      consultationId,
      doctorId: doctorId || targetConsultation.doctorId,
      doctorName: doctorName || targetConsultation.doctorName,
      consultationType: targetConsultation.type,
      rating: Number(rating),
      review: review.trim(),
      createdAt: new Date().toISOString(),
    };

    const nextRatings = [...existingRatings, ratingData];
    const nextConsultations = markConsultationAsRated(currentConsultations, consultationId);

    writeStoredRatings(nextRatings);
    writeStoredConsultations(nextConsultations);
    refreshFromStorage();
    patientApi.submitDoctorRating(ratingData).catch((error) => {
      console.error('Unable to sync doctor rating:', error);
    });

    return { success: true };
  }, [refreshFromStorage]);

  const getConsultation = useCallback(
    (consultationId) => consultations.find((item) => item.id === consultationId) || null,
    [consultations]
  );

  const getDoctorRatingSummary = useCallback(
    (doctorId, doctorName = '') => calculateDoctorRatingSummary(ratings, doctorId, doctorName),
    [ratings]
  );

  const value = useMemo(() => ({
    consultations,
    ratings,
    getConsultation,
    getDoctorRatingSummary,
    refreshFromStorage,
    submitRating,
    syncConsultation,
    syncConsultations,
  }), [
    consultations,
    ratings,
    getConsultation,
    getDoctorRatingSummary,
    refreshFromStorage,
    submitRating,
    syncConsultation,
    syncConsultations,
  ]);

  return (
    <ConsultationRatingContext.Provider value={value}>
      {children}
    </ConsultationRatingContext.Provider>
  );
}

export function useConsultationRatings() {
  const context = useContext(ConsultationRatingContext);
  if (!context) {
    throw new Error('useConsultationRatings must be used within ConsultationRatingProvider');
  }

  return context;
}

export default ConsultationRatingContext;
