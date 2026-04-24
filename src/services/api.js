import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// ════════════════════════════════════════════════════════════════════════════
// AXIOS INSTANCE WITH INTERCEPTORS
// ════════════════════════════════════════════════════════════════════════════

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// Handle 401 responses
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ════════════════════════════════════════════════════════════════════════════
// AUTH SERVICES
// ════════════════════════════════════════════════════════════════════════════

export const authService = {
  /**
   * Register new patient or doctor
   * Returns user with is_verified=false
   */
  register: async (data) => {
    try {
      const response = await api.post('/auth/register', data);
      return {
        success: true,
        data: response.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Registration failed',
      };
    }
  },

  /**
   * Login with verification check
   * Blocks login if is_verified=false
   */
  login: async (email, password, role) => {
    try {
      const response = await api.post('/auth/login', {
        email,
        password,
        role,
      });

      // Store token
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify({
        id: response.data.user_id,
        email: response.data.email,
        name: response.data.name,
        role: response.data.role,
        is_verified: response.data.is_verified,
        verification_status: response.data.verification_status,
      }));

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      const message = error.response?.data?.detail || 'Login failed';

      // Check for specific verification errors
      if (message.includes('pending admin verification')) {
        return {
          success: false,
          message: message,
          type: 'pending_verification',
        };
      } else if (message.includes('rejected')) {
        return {
          success: false,
          message: message,
          type: 'rejected',
        };
      }

      return {
        success: false,
        message: message,
      };
    }
  },

  logout: () => {
    localStorage.clear();
  },

  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  getToken: () => localStorage.getItem('access_token'),

  isAuthenticated: () => !!localStorage.getItem('access_token'),

  isVerified: () => {
    const user = authService.getCurrentUser();
    return user?.is_verified || false;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// ADMIN SERVICES
// ════════════════════════════════════════════════════════════════════════════

export const adminService = {
  /**
   * Get all patients with optional status filter
   */
  getPatients: async (status = null) => {
    try {
      const params = status ? { status } : {};
      const response = await api.get('/admin/patients', { params });
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Failed to fetch patients',
      };
    }
  },

  /**
   * Get all doctors with optional status filter
   */
  getDoctors: async (status = null) => {
    try {
      const params = status ? { status } : {};
      const response = await api.get('/admin/doctors', { params });
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Failed to fetch doctors',
      };
    }
  },

  /**
   * Verify or reject a user
   * status: "approved" | "rejected"
   */
  verifyUser: async (userId, status, reason = null) => {
    try {
      const response = await api.put(`/admin/verify-user/${userId}`, {
        status,
        reason,
      });
      return {
        success: true,
        data: response.data,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Verification failed',
      };
    }
  },

  /**
   * Get dashboard statistics
   */
  getDashboardStats: async () => {
    try {
      const response = await api.get('/admin/dashboard-stats');
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Failed to fetch stats',
      };
    }
  },

  /**
   * Update admin profile
   */
  updateAdminProfile: async (data) => {
    try {
      const response = await api.put('/admin/profile', data);
      return {
        success: true,
        data: response.data,
        message: 'Profile updated successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Update failed',
      };
    }
  },

  /**
   * Change admin password
   */
  changePassword: async (oldPassword, newPassword) => {
    try {
      const response = await api.post('/admin/change-password', {
        old_password: oldPassword,
        new_password: newPassword,
      });
      return {
        success: true,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Password change failed',
      };
    }
  },
};

export default api;
