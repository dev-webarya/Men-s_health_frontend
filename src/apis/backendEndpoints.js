const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');
const API_V1_URL = `${API_BASE_URL}/api/v1`;

export function resolveBackendUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
  return url;
}

function getStoredToken() {
  const directToken = localStorage.getItem('access_token') || localStorage.getItem('token');
  if (directToken) return directToken;
  try {
    const session = JSON.parse(localStorage.getItem('mh_session') || 'null');
    return session?.user?.access_token || session?.access_token || '';
  } catch {
    return '';
  }
}

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
}

async function request(path, options = {}, baseUrl = API_V1_URL) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    const error = new Error(data?.detail || data?.message || `Request failed with ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

async function download(path, options = {}, baseUrl = API_V1_URL) {
  const token = getStoredToken();
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text ? { message: text } : null;
    }
    const error = new Error(data?.detail || data?.message || `Download failed with ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  return { blob, filename: match?.[1] || 'download' };
}

const api = {
  get: (path, params, authToken) => request(`${path}${buildQuery(params)}`, authOptions(authToken)),
  post: (path, data, authToken) => request(path, authOptions(authToken, { method: 'POST', body: data instanceof FormData ? data : JSON.stringify(data || {}) })),
  put: (path, data, authToken) => request(path, authOptions(authToken, { method: 'PUT', body: data instanceof FormData ? data : JSON.stringify(data || {}) })),
  patch: (path, data, authToken) => request(path, authOptions(authToken, { method: 'PATCH', body: data instanceof FormData ? data : JSON.stringify(data || {}) })),
  delete: (path) => request(path, { method: 'DELETE' }),
  download: (path) => download(path),
  rootGet: (path, params) => request(`${path}${buildQuery(params)}`, {}, API_BASE_URL),
  rootPost: (path, data) => request(path, { method: 'POST', body: data instanceof FormData ? data : JSON.stringify(data || {}) }, API_BASE_URL),
};

function authOptions(authToken, options = {}) {
  return authToken
    ? { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${authToken}` } }
    : options;
}

function websocketUrl(path, params = {}) {
  const explicitToken = params?.token;
  const { token: _token, ...restParams } = params || {};
  const token = explicitToken || getStoredToken();
  const query = buildQuery({ ...restParams, ...(token ? { token } : {}) });
  return `${API_BASE_URL.replace(/^http/i, 'ws')}${path}${query}`;
}

export const rootApi = {
  root: () => api.rootGet('/'),
  health: () => api.rootGet('/health'),
  apiHealth: () => api.get('/health'),
};

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  registerPatient: (data) => api.post('/auth/register/patient', data),
  registerDoctor: (data) => api.post('/auth/register/doctor', data),
  uploadDoctorDocuments: (doctorId, formData) => api.post(`/upload/doctor-documents/${doctorId}`, formData),
  logout: (data) => api.post('/auth/logout', data),
  requestForgotPasswordOtp: (data) => api.post('/auth/forgot-password/request-otp', data),
  verifyForgotPasswordOtp: (data) => api.post('/auth/forgot-password/verify-otp', data),
  resetForgotPassword: (data) => api.post('/auth/forgot-password/reset-password', data),
};

export const adminApi = {
  getProfile: () => api.get('/admin/profile'),
  getAdminsProfile: () => api.get('/admins/profile'),
  updateProfile: (data) => api.put('/admin/profile', data),
  updateAdminsProfile: (data) => api.put('/admins/profile', data),
  changePassword: (data) => api.put('/admin/change-password', data),
  changeAdminsPassword: (data) => api.put('/admins/change-password', data),
  getSettings: () => api.get('/admin/settings'),
  getAdminsSettings: () => api.get('/admins/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
  updateAdminsSettings: (data) => api.put('/admins/settings', data),
  getNotifications: (params) => api.get('/admin/notifications', params),
  getAdminsNotifications: (params) => api.get('/admins/notifications', params),
  sendNotification: (data) => api.post('/admin/notifications/send', data),
  sendAdminsNotification: (data) => api.post('/admins/notifications/send', data),
  createNotificationTemplate: (data) => api.post('/admin/notifications/templates', data),
  createAdminsNotificationTemplate: (data) => api.post('/admins/notifications/templates', data),
  updateNotificationTemplate: (templateId, data) => api.patch(`/admin/notifications/templates/${templateId}`, data),
  updateAdminsNotificationTemplate: (templateId, data) => api.patch(`/admins/notifications/templates/${templateId}`, data),
  getRatings: (params) => api.get('/admin/ratings', params),
  getAdminsRatings: (params) => api.get('/admins/ratings', params),
  updateRatingStatus: (ratingId, data) => api.patch(`/admin/ratings/${ratingId}/status`, data),
  updateAdminsRatingStatus: (ratingId, data) => api.patch(`/admins/ratings/${ratingId}/status`, data),
  getPayments: (params) => api.get('/admin/payments', params),
  getAdminsPayments: (params) => api.get('/admins/payments', params),
  getPaymentById: (paymentId) => api.get(`/admin/payments/${paymentId}`),
  getAdminsPaymentById: (paymentId) => api.get(`/admins/payments/${paymentId}`),
  updatePaymentStatus: (paymentId, data) => api.patch(`/admin/payments/${paymentId}/status`, data),
  updateAdminsPaymentStatus: (paymentId, data) => api.patch(`/admins/payments/${paymentId}/status`, data),
  downloadPaymentInvoice: (paymentId) => api.download(`/admin/payments/${encodeURIComponent(paymentId)}/invoice`),
  downloadAdminsPaymentInvoice: (paymentId) => api.download(`/admins/payments/${encodeURIComponent(paymentId)}/invoice`),
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  getAdminsDashboardStats: () => api.get('/admins/dashboard/stats'),
  getDashboard: () => api.get('/admin/dashboard'),
  getAdminsDashboard: () => api.get('/admins/dashboard'),
  getDoctorVerifications: (params) => api.get('/admin/verification/doctors', params),
  getAdminsDoctorVerifications: (params) => api.get('/admins/verification/doctors', params),
  getDoctors: (params) => api.get('/admin/doctors', params),
  getPatientVerifications: (params) => api.get('/admin/verification/patients', params),
  getAdminsPatientVerifications: (params) => api.get('/admins/verification/patients', params),
  getPatients: (params) => api.get('/admin/patients', params),
  updateDoctorVerification: (userId, data) => api.patch(`/admin/verification/doctors/${userId}`, data),
  updateAdminsDoctorVerification: (userId, data) => api.patch(`/admins/verification/doctors/${userId}`, data),
  updatePatientVerification: (userId, data) => api.patch(`/admin/verification/patients/${userId}`, data),
  updateAdminsPatientVerification: (userId, data) => api.patch(`/admins/verification/patients/${userId}`, data),
  websocketUrl: (params) => websocketUrl('/ws/admin', params),
  apiWebsocketUrl: (params) => websocketUrl('/api/v1/ws/admin', params),
};

export const adminConsultationApi = {
  getConsultations: (params) => api.get('/admin/consultations', params),
  getConsultationById: (consultationId) => api.get(`/admin/consultations/${consultationId}`),
  assignDoctor: (consultationId, data) => api.patch(`/admin/consultations/${consultationId}/assign`, data),
  updateStatus: (consultationId, data) => api.patch(`/admin/consultations/${consultationId}/status`, data),
};

export const adminAppointmentApi = {
  getAppointments: (params) => api.get('/admin/appointments', params),
  getAppointmentById: (appointmentId) => api.get(`/admin/appointments/${appointmentId}`),
  assignDoctor: (appointmentId, data) => api.patch(`/admin/appointments/${appointmentId}/assign`, data),
  updateStatus: (appointmentId, data) => api.patch(`/admin/appointments/${appointmentId}/status`, data),
  createAppointment: (data) => api.post('/admin/appointments', data),
};

export const patientApi = {
  getProfile: () => api.get('/patients/profile'),
  updateProfile: (data) => api.put('/patients/profile', data),
  changePassword: (data) => api.put('/patients/change-password', data),
  getConsultations: () => api.get('/patients/consultations'),
  getDashboard: () => api.get('/patients/dashboard'),
  getConsultationById: (consultationId) => api.get(`/patients/consultations/${consultationId}`),
  getChatHistory: (params) => api.get('/patients/chat-history', params),
  getAppointments: (params) => api.get('/patients/appointments', params),
  createAppointment: (data) => api.post('/patients/appointments', data),
  updateAppointment: (appointmentId, data) => api.put(`/patients/appointments/${appointmentId}`, data),
  completeAppointment: (appointmentId) => api.post(`/patients/appointments/${appointmentId}/complete`),
  cancelAppointment: (appointmentId) => api.delete(`/patients/appointments/${appointmentId}`),
  getMessageThreads: () => api.get('/patients/messages/threads'),
  getMessageThread: (threadId) => api.get(`/patients/messages/threads/${threadId}`),
  createMessageThread: (data) => api.post('/patients/messages/threads', data),
  addMessageToThread: (threadId, data) => api.post(`/patients/messages/threads/${threadId}/messages`, data),
  submitDoctorRating: async (data) => {
    try {
      return await api.rootPost('/patients/ratings', data);
    } catch (error) {
      if (error.status !== 404 && !/not found/i.test(String(error.message || ''))) throw error;
      return api.post('/patients/ratings', data);
    }
  },
  getDoctorRatings: (doctorId) => api.get(`/patients/doctors/${doctorId}/ratings`),
  getPrescriptions: () => api.get('/patients/prescriptions'),
  getPrescriptionById: (prescriptionId) => api.get(`/patients/prescriptions/${prescriptionId}`),
  downloadPrescription: (prescriptionId) => api.get(`/patients/prescriptions/${prescriptionId}/download`),
  getReports: () => api.get('/patients/reports'),
  uploadReport: (formData) => api.post('/patients/reports/upload', formData),
  downloadReport: (reportId) => api.get(`/patients/reports/${reportId}/download`),
  deleteReport: (reportId) => api.delete(`/patients/reports/${reportId}`),
  getSettings: () => api.get('/patients/settings'),
  updateSettings: (data) => api.put('/patients/settings', data),
  getReminders: () => api.get('/patients/reminders'),
  createReminder: (data) => api.post('/patients/reminders', data),
  updateReminder: (reminderId, data) => api.put(`/patients/reminders/${reminderId}`, data),
  deleteReminder: (reminderId) => api.delete(`/patients/reminders/${reminderId}`),
};

export const doctorApi = {
  getProfile: () => api.get('/doctors/profile'),
  updateProfile: (data) => api.put('/doctors/profile', data),
  getDashboard: () => api.get('/doctors/dashboard'),
  getMessages: (params) => api.get('/doctors/messages', params),
  getMessagesSummary: () => api.get('/doctors/messages/summary'),
  getChatConsultations: (params) => api.get('/doctors/chat-consultations', params),
  getCalls: (params) => api.get('/doctors/calls', params),
  joinCall: (consultationId, data) => api.post(`/doctors/calls/${consultationId}/join`, data),
  endCall: (consultationId, data) => api.post(`/doctors/calls/${consultationId}/end`, data),
  createCallNote: (consultationId, data) => api.post(`/doctors/calls/${consultationId}/notes`, data),
  createCallPrescription: (consultationId, data) => api.post(`/doctors/calls/${consultationId}/prescriptions`, data),
  createCallFollowUp: (consultationId, data) => api.post(`/doctors/calls/${consultationId}/follow-ups`, data),
  joinChatConsultation: (consultationId, data) => api.post(`/doctors/chat-consultations/${consultationId}/join`, data),
  endChatConsultation: (consultationId, data) => api.post(`/doctors/chat-consultations/${consultationId}/end`, data),
  createChatNote: (consultationId, data) => api.post(`/doctors/chat-consultations/${consultationId}/notes`, data),
  createChatPrescription: (consultationId, data) => api.post(`/doctors/chat-consultations/${consultationId}/prescriptions`, data),
  createChatFollowUp: (consultationId, data) => api.post(`/doctors/chat-consultations/${consultationId}/follow-ups`, data),
  createMessageNote: (threadId, data) => api.post(`/doctors/messages/${threadId}/notes`, data),
  createMessagePrescription: (threadId, data) => api.post(`/doctors/messages/${threadId}/prescriptions`, data),
  createMessageFollowUp: (threadId, data) => api.post(`/doctors/messages/${threadId}/follow-ups`, data),
  getSettings: () => api.get('/doctors/settings'),
  updateSettings: (data) => api.put('/doctors/settings', data),
  getScheduleOptions: () => api.get('/doctors/schedule/options'),
  getSchedule: () => api.get('/doctors/schedule'),
  updateSchedule: (data) => api.put('/doctors/schedule', data),
  updateScheduleDay: (day, data) => api.patch(`/doctors/schedule/day/${day}`, data),
  applyScheduleTemplate: (data) => api.post('/doctors/schedule/template', data),
  resetSchedule: () => api.post('/doctors/schedule/reset'),
  getPublicSchedule: (doctorId) => api.get(`/doctors/${doctorId}/schedule`),
  getPublicAvailableSlots: (doctorId, params) => api.get(`/doctors/${doctorId}/available-slots`, params),
  changePassword: (data) => api.put('/doctors/change-password', data),
  getNotifications: (params) => api.get('/doctors/notifications', params),
  getPrescriptions: (params) => api.get('/doctors/prescriptions', params),
  createPrescription: (data) => api.post('/doctors/prescriptions', data),
  getFollowUps: (params) => api.get('/doctors/follow-ups', params),
  completeFollowUp: (followUpId) => api.patch(`/doctors/follow-ups/${followUpId}/complete`, {}),
  getEarnings: (params) => api.get('/doctors/earnings', params),
  getConsultationRequests: (params) => api.get('/doctors/consultation-requests', params),
  getRequests: (params) => api.get('/doctors/requests', params),
  getRequestById: (requestId) => api.get(`/doctors/requests/${requestId}`),
  getPatients: (params) => api.get('/doctors/patients', params),
  getPatientById: (patientId) => api.get(`/doctors/patients/${patientId}`),
  bookPatientFollowUp: (patientId, data) => api.post(`/doctors/patients/${patientId}/follow-ups`, data),
  acceptRequest: (requestId, data) => api.patch(`/doctors/requests/${requestId}/accept`, data),
  declineRequest: (requestId, data) => api.patch(`/doctors/requests/${requestId}/decline`, data),
  startRequest: (requestId, data) => api.patch(`/doctors/requests/${requestId}/start`, data),
  acceptConsultationRequest: (requestId, data) => api.patch(`/doctors/consultation-requests/${requestId}/accept`, data),
  declineConsultationRequest: (requestId, data) => api.patch(`/doctors/consultation-requests/${requestId}/decline`, data),
  markNotificationRead: (notificationId) => api.patch(`/doctors/notifications/${notificationId}/read`, {}),
  markAllNotificationsRead: () => api.patch('/doctors/notifications/read-all', {}),
  deleteNotification: (notificationId) => api.delete(`/doctors/notifications/${notificationId}`),
  clearNotifications: () => api.delete('/doctors/notifications'),
  uploadProfileDocuments: (formData) => api.post('/doctors/profile/documents', formData),
};

export const messageConsultationApi = {
  getAvailableDoctors: () => api.get('/message-consultation/available-doctors'),
  autoAssignDoctor: (data) => api.post('/message-consultation/auto-assign-doctor', data),
  createThread: (data) => api.post('/message-consultation/threads', data),
  submitIntake: (data) => api.post('/message-consultation/intake', data),
  createRazorpayOrder: (threadId, data) => api.post(`/message-consultation/threads/${threadId}/razorpay-order`, data),
  savePayment: (threadId, data) => api.post(`/message-consultation/threads/${threadId}/payment`, data),
  sendMessage: (threadId, data) => api.post(`/message-consultation/threads/${threadId}/messages`, data),
  getPatientThreads: () => api.get('/message-consultation/patient/threads'),
  getDoctorThreads: () => api.get('/message-consultation/doctor/threads'),
  getThread: (threadId) => api.get(`/message-consultation/threads/${threadId}`),
  getThreadFlow: (threadId) => api.get(`/message-consultation/threads/${threadId}/flow`),
  closeThread: (threadId, data) => api.patch(`/message-consultation/threads/${threadId}/close`, data),
  adminAssignThread: (threadId, data) => api.patch(`/message-consultation/admin/threads/${threadId}/assign`, data),
  convertThread: (threadId, data) => api.post(`/message-consultation/threads/${threadId}/convert`, data),
};

function consultationApiFactory(basePath, wsPath) {
  return {
    submitIntake: (data, authToken) => api.post(`${basePath}/intake`, data, authToken),
    getAvailableDoctors: (params, authToken) => api.get(`${basePath}/available-doctors`, params, authToken),
    getIntake: (consultationId, authToken) => api.get(`${basePath}/${consultationId}/intake`, undefined, authToken),
    savePayment: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/payment`, data, authToken),
    getFlow: (consultationId, authToken) => api.get(`${basePath}/${consultationId}/flow`, undefined, authToken),
    autoAssignDoctor: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/auto-assign-doctor`, data, authToken),
    createSession: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/create-session`, data, authToken),
    joinSession: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/join`, data, authToken),
    startSession: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/start`, data, authToken),
    openConsultStep: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/consult`, data, authToken),
    endSession: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/end`, data, authToken),
    rejoinSession: (consultationId, data, authToken) => api.post(`${basePath}/${consultationId}/rejoin`, data, authToken),
    getStatus: (consultationId, authToken) => api.get(`${basePath}/${consultationId}/status`, undefined, authToken),
    websocketUrl: (roomId, params) => websocketUrl(`${wsPath}/${roomId}`, params),
    apiWebsocketUrl: (roomId, params) => websocketUrl(`/api/v1${wsPath}/${roomId}`, params),
  };
}

export const videoConsultationApi = {
  ...consultationApiFactory('/video-consultations', '/ws/video-consultations'),
  saveFaceRevealConsent: (consultationId, data) => api.post(`/video-consultations/${consultationId}/face-reveal-consent`, data),
};

export const audioConsultationApi = {
  ...consultationApiFactory('/audio-consultations', '/ws/audio-consultations'),
  uploadAttachment: (consultationId, formData, authToken) => api.post(`/audio-consultations/${consultationId}/attachments`, formData, authToken),
  updateParticipantState: (consultationId, data, authToken) => api.patch(`/audio-consultations/${consultationId}/participant-state`, data, authToken),
  holdSession: (consultationId, data, authToken) => api.post(`/audio-consultations/${consultationId}/hold`, data, authToken),
};

export const chatConsultationApi = {
  ...consultationApiFactory('/chat-consultations', '/ws/chat-consultations'),
  getMessages: (consultationId, authToken) => api.get(`/chat-consultations/${consultationId}/messages`, undefined, authToken),
  sendMessage: (consultationId, data, authToken) => api.post(`/chat-consultations/${consultationId}/messages`, data, authToken),
  uploadAttachment: (consultationId, formData, authToken) => api.post(`/chat-consultations/${consultationId}/attachments`, formData, authToken),
  markMessageRead: (consultationId, messageId, data = {}, authToken) => api.patch(`/chat-consultations/${consultationId}/messages/${messageId}/read`, data, authToken),
  sendTyping: (consultationId, data, authToken) => api.post(`/chat-consultations/${consultationId}/typing`, data, authToken),
};

export const paymentApi = {
  createRazorpayOrder: (data) => api.post('/payments/razorpay/order', data),
};

export const prescriptionApi = {
  createPrescription: (consultationId, data) => api.post(`/prescriptions/${consultationId}`, data),
  getByConsultation: (consultationId) => api.get(`/prescriptions/consultation/${consultationId}`),
};

export const uploadApi = {
  uploadDoctorDocuments: (doctorId, formData) => api.post(`/upload/doctor-documents/${doctorId}`, formData),
  uploadSingleFile: (formData) => api.post('/upload/single', formData),
};

export const legacyUserApi = {
  getMe: () => api.get('/me'),
  getAllUsers: () => api.get('/all'),
  getDoctors: () => api.get('/doctors'),
};

export const legacyConsultationApi = {
  createConsultation: (data) => api.post('/', data),
  getMyConsultations: () => api.get('/my-consultations'),
};

export default {
  rootApi,
  authApi,
  adminApi,
  adminConsultationApi,
  adminAppointmentApi,
  patientApi,
  doctorApi,
  messageConsultationApi,
  videoConsultationApi,
  audioConsultationApi,
  chatConsultationApi,
  paymentApi,
  prescriptionApi,
  uploadApi,
  legacyUserApi,
  legacyConsultationApi,
};
