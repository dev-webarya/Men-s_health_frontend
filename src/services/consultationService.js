// API configuration (using Vite environment variables)
const API_BASE_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/v1`;

// Get auth token from localStorage or context
const getAuthToken = () => {
  return localStorage.getItem('adminToken') || sessionStorage.getItem('adminToken');
};

// Consultation Service
export const consultationService = {
  
  /**
   * Fetch all consultations with optional filters
   */
  getAllConsultations: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.status_filter) params.append('status_filter', filters.status_filter);
      if (filters.type_filter) params.append('type_filter', filters.type_filter);
      if (filters.search) params.append('search', filters.search);

      const response = await fetch(
        `${API_BASE_URL}/admin/consultations?${params}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch consultations: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching consultations:', error);
      throw error;
    }
  },

  /**
   * Get a specific consultation by ID
   */
  getConsultationById: async (consultationId) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/consultations/${consultationId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch consultation: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching consultation detail:', error);
      throw error;
    }
  },

  /**
   * Assign a doctor to a consultation
   */
  assignDoctor: async (consultationId, doctorId, note = '') => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/consultations/${consultationId}/assign`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`,
          },
          body: JSON.stringify({
            doctor_id: doctorId,
            note: note,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to assign doctor: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error assigning doctor:', error);
      throw error;
    }
  },

  /**
   * Update consultation status
   */
  updateStatus: async (consultationId, status, reason = '') => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/consultations/${consultationId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`,
          },
          body: JSON.stringify({
            status: status,
            reason: reason,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to update status: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating consultation status:', error);
      throw error;
    }
  },
};

export default consultationService;
