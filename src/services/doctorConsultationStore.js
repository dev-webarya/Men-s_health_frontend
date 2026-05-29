const STORAGE_KEY = 'mh_doctor_consultation_requests_v1';
const STORE_EVENT = 'mh:doctor-consultation-requests-updated';

const ACTIVE_REQUEST_STATUSES = new Set(['created', 'awaiting_payment', 'scheduled', 'in_waiting_room']);
const OPEN_REQUEST_STATUSES = new Set(['created', 'awaiting_payment', 'scheduled', 'in_waiting_room', 'provider_assigned']);

function nowIso() {
  return new Date().toISOString();
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readStoredRequests() {
  if (!canUseStorage()) return [];

  writeStoredRequests([], { silent: true });
  return [];
}

function writeStoredRequests(requests, options = {}) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests.map(normalizeRequest)));
  if (!options.silent) notifyStoreChanged();
}

function notifyStoreChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STORE_EVENT));
}

function sortNewestFirst(a, b) {
  return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
}

function normalizeType(type) {
  const value = String(type || 'Consultation').toLowerCase();
  if (value === 'chat') return 'Chat';
  if (value === 'message') return 'Message';
  if (value === 'audio') return 'Audio';
  if (value === 'video') return 'Video';
  if (value === 'clinic') return 'Clinic';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function buildPatientCode(intakeData = {}) {
  const data = intakeData || {};
  const phoneSuffix = String(data.phoneNumber || data.phone || '').replace(/\D/g, '').slice(-4);
  if (phoneSuffix) return `User${phoneSuffix}`;
  return `User${Math.floor(1000 + Math.random() * 9000)}`;
}

function buildPatientName(intakeData = {}) {
  const data = intakeData || {};
  if (data.useAlias && data.aliasName) return data.aliasName;
  return data.fullName || data.name || 'Anonymous patient';
}

function buildDetail(intakeData = {}) {
  const data = intakeData || {};
  const parts = [
    data.description,
    data.duration ? `Duration: ${data.duration}` : '',
    data.severity ? `Severity: ${data.severity}` : '',
  ].filter(Boolean);

  return parts.join(' | ') || 'Patient submitted a consultation request.';
}

function isUrgent(intakeData = {}) {
  const data = intakeData || {};
  const severity = String(data.severity || '').toLowerCase();
  return severity === 'high' || severity === 'severe' || severity === 'urgent';
}

function normalizeRequest(request = {}) {
  const createdAt = request.createdAt || nowIso();
  const intakeData = request.intakeData
    ? {
        ...request.intakeData,
        files: Array.from(request.intakeData.files || []).map((file, index) => {
          if (typeof file === 'string') return file;
          return {
            name: file?.name || file?.fileName || `uploaded-file-${index + 1}`,
            size: file?.size || 0,
            type: file?.type || '',
            lastModified: file?.lastModified || null,
          };
        }),
      }
    : null;

  return {
    id: String(request.id || request.consultationId || `request-${Date.now()}`),
    consultationId: request.consultationId ? String(request.consultationId) : String(request.id || ''),
    type: normalizeType(request.type),
    patient: request.patient || buildPatientCode(intakeData),
    patientName: request.patientName || buildPatientName(intakeData),
    concern: request.concern || intakeData?.concernCategory || intakeData?.issueTitle || 'General Health Concern',
    detail: request.detail || buildDetail(intakeData),
    age: request.age || intakeData?.age || '',
    language: request.language || intakeData?.language || 'English',
    urgent: Boolean(request.urgent || isUrgent(intakeData)),
    fee: Number(request.fee ?? request.doctor?.price ?? 0),
    status: request.status || 'created',
    paymentStatus: request.paymentStatus || 'pending',
    paymentData: request.paymentData || null,
    intakeData,
    schedule: request.schedule || null,
    doctorId: request.doctorId || request.doctor?.id || '',
    doctorName: request.doctorName || request.doctor?.name || 'Assigned Doctor',
    doctorSpecialty: request.doctorSpecialty || request.doctor?.specialty || '',
    source: request.source || 'patient',
    notificationRead: Boolean(request.notificationRead),
    notificationArchived: Boolean(request.notificationArchived),
    acceptedAt: request.acceptedAt || null,
    declinedAt: request.declinedAt || null,
    createdAt,
    updatedAt: request.updatedAt || createdAt,
  };
}

export function getDoctorConsultationRequests() {
  return readStoredRequests();
}

export function createDoctorConsultationRequest(payload) {
  const requests = readStoredRequests();
  const nextRequest = normalizeRequest({
    ...payload,
    status: payload.status || 'created',
    createdAt: payload.createdAt || nowIso(),
    updatedAt: nowIso(),
    notificationRead: false,
    notificationArchived: false,
  });

  const existingIndex = requests.findIndex((request) => (
    request.id === nextRequest.id ||
    (nextRequest.consultationId && request.consultationId === nextRequest.consultationId)
  ));

  const nextRequests = existingIndex >= 0
    ? requests.map((request, index) => index === existingIndex ? normalizeRequest({ ...request, ...nextRequest }) : request)
    : [nextRequest, ...requests];

  writeStoredRequests(nextRequests.sort(sortNewestFirst));
  return nextRequest;
}

export function updateDoctorConsultationRequest(id, updates = {}) {
  const requests = readStoredRequests();
  let updatedRequest = null;
  const nextRequests = requests.map((request) => {
    if (request.id !== id && request.consultationId !== id) return request;
    updatedRequest = normalizeRequest({
      ...request,
      ...updates,
      updatedAt: nowIso(),
    });
    return updatedRequest;
  });

  writeStoredRequests(nextRequests.sort(sortNewestFirst));
  return updatedRequest;
}

export function markDoctorRequestAccepted(id) {
  return updateDoctorConsultationRequest(id, {
    status: 'provider_assigned',
    notificationRead: true,
    acceptedAt: nowIso(),
  });
}

export function markDoctorRequestDeclined(id) {
  return updateDoctorConsultationRequest(id, {
    status: 'declined',
    notificationRead: true,
    declinedAt: nowIso(),
  });
}

export function markDoctorNotificationRead(notificationId) {
  const requestId = String(notificationId).replace(/^request:/, '');
  return updateDoctorConsultationRequest(requestId, { notificationRead: true });
}

export function archiveDoctorNotification(notificationId) {
  const requestId = String(notificationId).replace(/^request:/, '');
  return updateDoctorConsultationRequest(requestId, { notificationArchived: true, notificationRead: true });
}

export function markAllDoctorNotificationsRead() {
  const requests = readStoredRequests().map((request) => normalizeRequest({
    ...request,
    notificationRead: true,
    updatedAt: nowIso(),
  }));
  writeStoredRequests(requests.sort(sortNewestFirst));
}

export function clearDoctorNotifications() {
  const requests = readStoredRequests().map((request) => normalizeRequest({
    ...request,
    notificationArchived: true,
    notificationRead: true,
    updatedAt: nowIso(),
  }));
  writeStoredRequests(requests.sort(sortNewestFirst));
}

export function updateDoctorRequestPayment(id, paymentData = {}, status) {
  return updateDoctorConsultationRequest(id, {
    paymentStatus: 'paid',
    paymentData,
    status: status || 'in_waiting_room',
    notificationRead: false,
    notificationArchived: false,
  });
}

export function subscribeDoctorConsultationRequests(callback) {
  if (typeof window === 'undefined') return () => {};

  const handleUpdate = () => callback(getDoctorConsultationRequests());
  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY) handleUpdate();
  };

  window.addEventListener(STORE_EVENT, handleUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(STORE_EVENT, handleUpdate);
    window.removeEventListener('storage', handleStorage);
  };
}

export function formatRequestTime(createdAt) {
  const createdTime = new Date(createdAt || Date.now()).getTime();
  const diffMs = Math.max(0, Date.now() - createdTime);
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export function getDoctorNotifications(requests = readStoredRequests()) {
  return requests
    .filter((request) => !request.notificationArchived)
    .filter((request) => OPEN_REQUEST_STATUSES.has(request.status))
    .map((request) => {
      const mode = request.type.toLowerCase();
      const waiting = request.status === 'in_waiting_room';
      const scheduled = request.status === 'scheduled';
      const title = waiting
        ? `Patient Waiting for ${request.type} Consultation`
        : scheduled
          ? `Scheduled ${request.type} Consultation`
          : `New ${request.type} Consultation Request`;

      return {
        id: `request:${request.id}`,
        requestId: request.id,
        type: 'consultation',
        subtype: waiting ? 'waiting' : 'new_request',
        title,
        message: waiting
          ? `${request.patient} is waiting for your ${mode} consultation`
          : `${request.patient} has requested a ${mode} consultation for ${request.concern}`,
        details: [
          request.age ? `Patient age: ${request.age}` : '',
          request.language ? `Preferred language: ${request.language}` : '',
          request.urgent ? 'Urgency: High' : 'Urgency: Normal',
          request.paymentStatus === 'paid' ? 'Payment: verified' : 'Payment: pending',
        ].filter(Boolean).join(' | '),
        time: formatRequestTime(request.createdAt),
        isRead: request.notificationRead,
        action: waiting ? 'Join Now' : request.status === 'provider_assigned' ? 'View' : 'Accept',
        actionLink: waiting ? '/doctor/ongoing' : '/doctor/requests',
        iconKey: request.type.toLowerCase(),
        createdAt: request.createdAt,
      };
    })
    .sort(sortNewestFirst);
}

export function getDoctorRequestStats(requests = readStoredRequests()) {
  const openRequests = requests.filter((request) => OPEN_REQUEST_STATUSES.has(request.status));
  const activeRequests = requests.filter((request) => ACTIVE_REQUEST_STATUSES.has(request.status));
  const notifications = getDoctorNotifications(requests);

  return {
    openCount: openRequests.length,
    pendingCount: activeRequests.length,
    waitingCount: requests.filter((request) => request.status === 'in_waiting_room').length,
    unreadNotifications: notifications.filter((notification) => !notification.isRead).length,
    unreadMessages: requests.filter((request) => request.type === 'Message' && OPEN_REQUEST_STATUSES.has(request.status)).length,
    chatRequests: requests.filter((request) => request.type === 'Chat' && OPEN_REQUEST_STATUSES.has(request.status)).length,
    followupsDue: 0,
  };
}
