const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/api\/?$/, '');
const API_V1_URL = `${API_BASE_URL}/api/v1`;

function getStoredUser() {
  try {
    const session = JSON.parse(localStorage.getItem('mh_session') || 'null');
    return session?.user || JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const token = await getBackendAccessToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_V1_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.detail || data?.message || `Request failed with ${response.status}`);
  }

  return data;
}

async function getBackendAccessToken() {
  const currentToken = localStorage.getItem('access_token');
  if (currentToken && !currentToken.startsWith('mock_')) {
    return currentToken;
  }

  const user = getStoredUser();
  throw new Error(
    user?.email
      ? 'Backend login token missing. Please login with backend credentials before using chat consultation APIs.'
      : 'Please login before using chat consultation APIs.'
  );
}

export const chatConsultationApi = {
  submitIntake(payload) {
    return request('/chat-consultations/intake', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getIntake(consultationId) {
    return request(`/chat-consultations/${consultationId}/intake`);
  },

  savePayment(consultationId, payload) {
    return request(`/chat-consultations/${consultationId}/payment`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getFlow(consultationId) {
    return request(`/chat-consultations/${consultationId}/flow`);
  },

  getAvailableDoctors(params = {}) {
    const query = new URLSearchParams();
    query.set('concern_category_id', params.concernCategoryId || params.concernCategory || 'sexual-health');
    if (params.preferredLanguage) query.set('preferred_language', params.preferredLanguage);
    if (params.city) query.set('city', params.city);
    if (params.instantEnabled !== undefined) query.set('instant_enabled', String(params.instantEnabled));
    return request(`/chat-consultations/available-doctors?${query.toString()}`);
  },

  autoAssignDoctor(consultationId, payload) {
    return request(`/chat-consultations/${consultationId}/auto-assign-doctor`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createSession(consultationId) {
    return request(`/chat-consultations/${consultationId}/create-session`, { method: 'POST' });
  },

  joinSession(consultationId) {
    return request(`/chat-consultations/${consultationId}/join`, { method: 'POST' });
  },

  startSession(consultationId) {
    return request(`/chat-consultations/${consultationId}/start`, { method: 'POST' });
  },

  fetchMessages(consultationId) {
    return request(`/chat-consultations/${consultationId}/messages`);
  },

  sendMessage(consultationId, payload) {
    return request(`/chat-consultations/${consultationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  uploadAttachment(consultationId, file, content) {
    const formData = new FormData();
    formData.append('file', file);
    if (content) formData.append('content', content);
    return request(`/chat-consultations/${consultationId}/attachments`, {
      method: 'POST',
      body: formData,
    });
  },

  markMessageRead(consultationId, messageId) {
    return request(`/chat-consultations/${consultationId}/messages/${messageId}/read`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
  },

  sendTyping(consultationId, isTyping) {
    return request(`/chat-consultations/${consultationId}/typing`, {
      method: 'POST',
      body: JSON.stringify({ is_typing: isTyping }),
    });
  },

  getStatus(consultationId) {
    return request(`/chat-consultations/${consultationId}/status`);
  },

  endSession(consultationId, reason) {
    return request(`/chat-consultations/${consultationId}/end`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};
