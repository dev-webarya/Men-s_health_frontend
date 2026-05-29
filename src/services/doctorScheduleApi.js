const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/api\/?$/, '');
const API_V1_URL = `${API_BASE_URL}/api/v1`;

function getStoredToken() {
  return localStorage.getItem('access_token');
}

function getBackendAccessToken() {
  const token = getStoredToken();
  if (token && !token.startsWith('mock_')) return token;
  return null;
}

async function request(path, options = {}) {
  const token = getBackendAccessToken();
  if (!token) {
    throw new Error('Backend login token missing. Please login with backend doctor credentials to sync schedule.');
  }

  const response = await fetch(`${API_V1_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.detail || data?.message || `Request failed with ${response.status}`);
  }

  return data;
}

export function hasDoctorScheduleBackendToken() {
  return Boolean(getBackendAccessToken());
}

export const doctorScheduleApi = {
  getOptions() {
    return request('/doctors/schedule/options');
  },

  getSchedule() {
    return request('/doctors/schedule');
  },

  saveSchedule(schedule, templateName = null, timezone = 'Asia/Kolkata') {
    return request('/doctors/schedule', {
      method: 'PUT',
      body: JSON.stringify({ schedule, templateName, timezone }),
    });
  },

  updateDay(day, payload) {
    return request(`/doctors/schedule/day/${encodeURIComponent(day)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  applyTemplate(templateName, timezone = 'Asia/Kolkata') {
    return request('/doctors/schedule/template', {
      method: 'POST',
      body: JSON.stringify({ templateName, timezone }),
    });
  },

  resetSchedule() {
    return request('/doctors/schedule/reset', { method: 'POST' });
  },

  getPublicSchedule(doctorId) {
    return request(`/doctors/${encodeURIComponent(doctorId)}/schedule`);
  },

  getAvailableSlots(doctorId, date, mode = 'Video') {
    const query = new URLSearchParams({ date, mode });
    return request(`/doctors/${encodeURIComponent(doctorId)}/available-slots?${query.toString()}`);
  },
};
