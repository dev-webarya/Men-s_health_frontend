const FIRST_CONSULTATION_BOOKED_KEY = 'mh_first_consultation_booked_v1';

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function isFirstConsultationOfferAvailable() {
  if (!canUseStorage()) return true;
  return !window.localStorage.getItem(FIRST_CONSULTATION_BOOKED_KEY);
}

export function markFirstConsultationBooked(source = 'consultation') {
  if (!canUseStorage()) return;

  window.localStorage.setItem(
    FIRST_CONSULTATION_BOOKED_KEY,
    JSON.stringify({
      source,
      bookedAt: new Date().toISOString(),
    })
  );
}
