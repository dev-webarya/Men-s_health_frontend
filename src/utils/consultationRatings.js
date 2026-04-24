const CONSULTATIONS_STORAGE_KEY = 'mens_health_consultations';
const RATINGS_STORAGE_KEY = 'mens_health_ratings';

const RATEABLE_TYPES = ['video', 'audio', 'chat', 'message'];

function parseStoredArray(key) {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toTimestamp(value) {
  if (!value) return Date.now();

  const date = new Date(value);
  const time = date.getTime();

  return Number.isNaN(time) ? Date.now() : time;
}

export function normalizeConsultationType(type) {
  const normalized = String(type || '').trim().toLowerCase();
  return RATEABLE_TYPES.includes(normalized) ? normalized : null;
}

export function formatConsultationType(type) {
  const normalized = normalizeConsultationType(type);
  if (!normalized) return 'Consultation';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function isRateableConsultationType(type) {
  return Boolean(normalizeConsultationType(type));
}

export function normalizeDoctorId(doctorId, doctorName = '') {
  if (doctorId !== undefined && doctorId !== null && doctorId !== '') {
    return String(doctorId);
  }

  const slug = String(doctorName)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug ? `doctor-${slug}` : 'doctor-unknown';
}

export function readStoredConsultations() {
  return parseStoredArray(CONSULTATIONS_STORAGE_KEY);
}

export function writeStoredConsultations(consultations) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CONSULTATIONS_STORAGE_KEY, JSON.stringify(consultations));
}

export function readStoredRatings() {
  return parseStoredArray(RATINGS_STORAGE_KEY);
}

export function writeStoredRatings(ratings) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(ratings));
}

export function normalizeConsultationRecord(record) {
  const normalizedType = normalizeConsultationType(record?.type);
  if (!record?.id || !normalizedType) return null;

  const status = record.status === 'completed' ? 'completed' : 'active';
  const createdAt = record.createdAt || new Date().toISOString();
  const completedAt = status === 'completed'
    ? (record.completedAt || createdAt)
    : null;

  return {
    id: String(record.id),
    type: normalizedType,
    doctorId: normalizeDoctorId(record.doctorId, record.doctorName),
    doctorName: record.doctorName || 'Assigned Doctor',
    specialty: record.specialty || '',
    title: record.title || `${formatConsultationType(normalizedType)} consultation`,
    status,
    isRated: Boolean(record.isRated),
    createdAt,
    completedAt,
  };
}

export function sortConsultations(consultations) {
  return [...consultations].sort((left, right) => {
    const leftTime = toTimestamp(left.completedAt || left.createdAt);
    const rightTime = toTimestamp(right.completedAt || right.createdAt);
    return rightTime - leftTime;
  });
}

export function upsertConsultationRecord(records, record) {
  const normalized = normalizeConsultationRecord(record);
  if (!normalized) return records;

  const nextRecords = [...records];
  const existingIndex = nextRecords.findIndex((item) => item.id === normalized.id);

  if (existingIndex === -1) {
    nextRecords.push(normalized);
    return sortConsultations(nextRecords);
  }

  const existing = nextRecords[existingIndex];
  nextRecords[existingIndex] = {
    ...existing,
    ...normalized,
    status: normalized.status === 'completed' || existing.status === 'completed'
      ? 'completed'
      : 'active',
    isRated: Boolean(existing.isRated || normalized.isRated),
    createdAt: existing.createdAt || normalized.createdAt,
    completedAt: normalized.status === 'completed'
      ? (normalized.completedAt || existing.completedAt || normalized.createdAt)
      : (existing.completedAt || null),
  };

  return sortConsultations(nextRecords);
}

export function markConsultationAsRated(records, consultationId) {
  return sortConsultations(
    records.map((item) => (
      item.id === consultationId
        ? { ...item, isRated: true, status: 'completed' }
        : item
    ))
  );
}

export function buildAppointmentConsultation(appointment) {
  if (!isRateableConsultationType(appointment?.type)) return null;

  const timestamp = `${appointment.date || ''} ${appointment.time && appointment.time !== 'Async' ? appointment.time : ''}`.trim();
  const status = appointment.status === 'completed' ? 'completed' : 'active';

  return normalizeConsultationRecord({
    id: `appointment-${appointment.id}`,
    type: appointment.type,
    doctorId: appointment.doctorId,
    doctorName: appointment.doctor,
    specialty: appointment.specialty,
    title: appointment.concern,
    status,
    createdAt: timestamp || undefined,
    completedAt: status === 'completed' ? (timestamp || undefined) : null,
  });
}

export function buildMessageConsultation(thread) {
  const hasDoctorReply = Array.isArray(thread?.messages)
    && thread.messages.some((message) => String(message.sender || '').toLowerCase() === 'doctor');

  const status = thread?.status === 'Replied' || hasDoctorReply ? 'completed' : 'active';

  return normalizeConsultationRecord({
    id: thread?.id,
    type: 'message',
    doctorId: thread?.doctorId,
    doctorName: thread?.doctor,
    specialty: thread?.specialty,
    title: thread?.subject,
    status,
    createdAt: thread?.messages?.[0]?.timestamp || thread?.lastUpdated,
    completedAt: status === 'completed' ? (thread?.lastUpdated || thread?.messages?.[0]?.timestamp) : null,
  });
}

export function buildChatHistoryConsultation(chat) {
  return normalizeConsultationRecord({
    id: `chat-history-${chat?.id}`,
    type: 'chat',
    doctorId: chat?.doctorId,
    doctorName: chat?.doctor,
    specialty: chat?.specialty,
    title: chat?.messages?.[chat.messages.length - 1]?.text || 'Chat consultation',
    status: 'completed',
    createdAt: chat?.date,
    completedAt: chat?.date,
  });
}

export function calculateDoctorRatingSummary(ratings, doctorId, doctorName = '') {
  const normalizedDoctorId = normalizeDoctorId(doctorId, doctorName);
  const doctorRatings = ratings.filter(
    (item) => normalizeDoctorId(item.doctorId, item.doctorName) === normalizedDoctorId
  );

  if (doctorRatings.length === 0) {
    return {
      averageRating: null,
      totalReviews: 0,
    };
  }

  const total = doctorRatings.reduce((sum, item) => sum + Number(item.rating || 0), 0);

  return {
    averageRating: Number((total / doctorRatings.length).toFixed(1)),
    totalReviews: doctorRatings.length,
  };
}
