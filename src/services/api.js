// API Services - Mock Only (No Backend)
// All API calls are simulated with local data
const RAW_API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');
const API_BASE_URL = RAW_API_BASE_URL.endsWith('/api/v1')
  ? RAW_API_BASE_URL
  : `${RAW_API_BASE_URL}/api/v1`;

const getStoredToken = () => localStorage.getItem('access_token');
const hasBackendToken = () => {
  const token = getStoredToken();
  return Boolean(token && !token.startsWith('mock_'));
};

async function backendRequest(path, options = {}) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || data.message || 'Request failed');
  }
  return data;
}

// ════════════════════════════════════════════════════════════════════════════
// MOCK AUTH SERVICES
// ════════════════════════════════════════════════════════════════════════════

export const authService = {
  getCurrentUser: () => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  },

  isAuthenticated: () => {
    return Boolean(localStorage.getItem('access_token'));
  },

  isVerified: () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      return Boolean(
        user?.is_verified ||
        user?.verified ||
        user?.verification_status === 'approved' ||
        user?.verification_status === 'verified'
      );
    } catch {
      return false;
    }
  },

  /**
   * Register new patient or doctor (Mock)
   */
  register: async (data) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    return {
      success: true,
      data: {
        user: {
          id: 'mock_' + Date.now(),
          email: data.email,
          name: data.name,
          role: data.role || 'patient',
          is_verified: true,
        },
        access_token: 'mock_token_' + Date.now(),
      },
      message: 'Registration successful',
    };
  },

  /**
   * Login (Mock)
   */
  login: async (email, password, role) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const mockUser = {
      id: 'mock_' + Date.now(),
      email: email,
      name: email.split('@')[0],
      role: role || 'patient',
      is_verified: true,
      verification_status: 'approved',
    };
    
    const access_token = 'mock_token_' + Date.now();
    
    // Store token
    localStorage.setItem('access_token', access_token);
    localStorage.setItem('user', JSON.stringify(mockUser));

    return {
      success: true,
      data: {
        user: mockUser,
        access_token,
      },
    };
  },
  
  /**
   * Logout (Mock)
   */
  logout: async () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('mh_session');
    return { success: true };
  },
  
  /**
   * Admin Login (Mock)
   */
  adminLogin: async (email, password) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (email === 'menshealth@gmail.com' && password === 'Mens@123') {
      const access_token = 'mock_admin_token_' + Date.now();
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('user', JSON.stringify({
        id: 'admin_001',
        email,
        name: 'Admin User',
        role: 'admin',
      }));
      
      return {
        success: true,
        data: {
          access_token,
          user: {
            id: 'admin_001',
            email,
            name: 'Admin User',
            role: 'admin',
          }
        }
      };
    }
    
    return {
      success: false,
      message: 'Invalid admin credentials',
    };
  }
};

// ════════════════════════════════════════════════════════════════════════════
// MOCK CONSULTATION SERVICES
// ════════════════════════════════════════════════════════════════════════════

export const consultationService = {
  getConsultations: async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      success: true,
      data: [],
    };
  },
  
  createConsultation: async (data) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      success: true,
      data: {
        id: 'mock_consult_' + Date.now(),
        ...data,
        status: 'pending',
        created_at: new Date().toISOString(),
      },
    };
  },
};

// ════════════════════════════════════════════════════════════════════════════
// MOCK ADMIN SERVICES
// ════════════════════════════════════════════════════════════════════════════

export const adminService = {
  getAdminProfile: async () => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/profile');
        localStorage.setItem('user', JSON.stringify(data));
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: authService.getCurrentUser() };
  },

  getAdminSettings: async () => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/settings');
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: null };
  },

  updateAdminSettings: async (settings) => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/settings', {
          method: 'PUT',
          body: JSON.stringify(settings),
        });
        return { success: true, data, message: 'Settings saved' };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: settings, message: 'Settings saved' };
  },

  getAdminNotifications: async (type = 'all') => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest(`/admins/notifications?type=${encodeURIComponent(type)}`);
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: null };
  },

  updateNotificationTemplate: async (templateId, updates) => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest(`/admins/notifications/templates/${encodeURIComponent(templateId)}`, {
          method: 'PATCH',
          body: JSON.stringify(updates),
        });
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: { id: templateId, ...updates } };
  },

  sendAdminNotification: async (payload) => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/notifications/send', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        return data;
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return {
      success: true,
      message: 'Notification sent successfully',
      notification: {
        id: `notification_${Date.now()}`,
        time: new Date().toISOString(),
        type: payload.type || 'system',
        audience: payload.target || 'all',
        channel: payload.channel || 'Push + Email',
        status: 'Delivered',
        message: payload.message,
        neutral: payload.neutral ?? true,
      },
    };
  },

  getAdminRatings: async (status = 'all', search = '') => {
    if (hasBackendToken()) {
      try {
        const query = new URLSearchParams({ status_filter: status, search });
        const data = await backendRequest(`/admins/ratings?${query.toString()}`);
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: null };
  },

  updateRatingStatus: async (ratingId, status) => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest(`/admins/ratings/${encodeURIComponent(ratingId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: { id: ratingId, status } };
  },

  getAdminPayments: async (status = 'all', search = '') => {
    if (hasBackendToken()) {
      try {
        const query = new URLSearchParams({ status_filter: status, search });
        const data = await backendRequest(`/admins/payments?${query.toString()}`);
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: null };
  },

  updatePaymentStatus: async (paymentId, status, reason = '') => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest(`/admins/payments/${encodeURIComponent(paymentId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status, reason }),
        });
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: { id: paymentId, status } };
  },

  getPaymentInvoiceUrl: (paymentId) => {
    return `${API_BASE_URL}/admins/payments/${encodeURIComponent(paymentId)}/invoice`;
  },

  getAdminRealtimeUrl: () => {
    const token = getStoredToken();
    if (!token || token.startsWith('mock_')) return null;
    const wsBase = API_BASE_URL.replace(/^http/i, 'ws');
    return `${wsBase}/ws/admin?token=${encodeURIComponent(token)}`;
  },

  getAdminDashboard: async () => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/dashboard');
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    return { success: true, data: null };
  },

  getPatients: async (status = null, search = '') => {
    if (hasBackendToken()) {
      try {
        const query = new URLSearchParams();
        query.set('status_filter', status || 'all');
        if (search) query.set('search', search);
        const data = await backendRequest(`/admins/verification/patients?${query.toString()}`);
        return { success: true, data: data.users || [], meta: data.stats || null };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true, data: [] };
  },
  
  getDoctors: async (status = null, search = '') => {
    if (hasBackendToken()) {
      try {
        const query = new URLSearchParams();
        query.set('status_filter', status || 'all');
        if (search) query.set('search', search);
        const data = await backendRequest(`/admins/verification/doctors?${query.toString()}`);
        return { success: true, data: data.users || [], meta: data.stats || null };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    await new Promise(resolve => setTimeout(resolve, 300));
    return { success: true, data: [] };
  },
  
  verifyUser: async (userId, status, reason = null, userType = 'patients') => {
    if (hasBackendToken()) {
      try {
        const typePath = userType === 'doctors' ? 'doctors' : 'patients';
        const data = await backendRequest(`/admins/verification/${typePath}/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status, reason }),
        });
        return {
          success: true,
          data,
          message: `${typePath === 'doctors' ? 'Doctor' : 'Patient'} ${status} successfully`,
        };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    await new Promise(resolve => setTimeout(resolve, 500));
    return {
      success: true,
      data: { userId, status, reason },
      message: `User ${status} successfully`,
    };
  },
  
  getDashboardStats: async () => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/dashboard/stats');
        return { success: true, data };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      success: true,
      data: {
        totalPatients: 0,
        totalDoctors: 0,
        pendingVerifications: 0,
        totalConsultations: 0,
      }
    };
  },

  updateAdminProfile: async (data) => {
    if (hasBackendToken()) {
      try {
        const updatedUser = await backendRequest('/admins/profile', {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return {
          success: true,
          data: updatedUser,
          message: 'Profile updated successfully',
        };
      } catch (error) {
        return { success: false, message: error.message };
      }
    }

    await new Promise(resolve => setTimeout(resolve, 300));
    const currentUser = authService.getCurrentUser() || {
      id: 'admin_001',
      role: 'admin',
    };
    const updatedUser = { ...currentUser, ...data };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    return {
      success: true,
      data: updatedUser,
      message: 'Profile updated successfully',
    };
  },

  changePassword: async (oldPassword, newPassword) => {
    if (hasBackendToken()) {
      try {
        const data = await backendRequest('/admins/change-password', {
          method: 'PUT',
          body: JSON.stringify({
            currentPassword: oldPassword,
            newPassword,
            confirmPassword: newPassword,
          }),
        });
        return data;
      } catch (error) {
        return { success: false, message: error.message };
      }
    }

    await new Promise(resolve => setTimeout(resolve, 300));
    if (!oldPassword || !newPassword) {
      return {
        success: false,
        message: 'Current password and new password are required',
      };
    }
    return {
      success: true,
      message: 'Password changed successfully',
    };
  },
};

// Default export
export default {
  authService,
  consultationService,
  adminService,
};
