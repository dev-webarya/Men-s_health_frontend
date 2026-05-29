import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const doctorMessageAPI = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

export const doctorMessageService = {
  /**
   * Get all message threads for doctor
   * @param {Object} params - Query parameters
   * @param {string} params.status - Filter by status
   * @param {string} params.search - Search text
   * @param {number} params.skip - Pagination skip
   * @param {number} params.limit - Pagination limit
   * @returns {Promise}
   */
  async getDoctorMessageThreads(params = {}) {
    try {
      const response = await doctorMessageAPI.get('/doctor/messages', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching message threads:', error);
      throw error;
    }
  },

  /**
   * Get details of a specific message thread
   * @param {string} threadId - Thread ID
   * @returns {Promise}
   */
  async getDoctorMessageThreadDetails(threadId) {
    try {
      const response = await doctorMessageAPI.get(`/doctor/messages/${threadId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching thread details:', error);
      throw error;
    }
  },

  /**
   * Send doctor reply to a message thread
   * @param {string} threadId - Thread ID
   * @param {Object} payload - Reply payload
   * @param {string} payload.message - Reply message text
   * @param {Array} payload.attachments - Optional file attachments
   * @returns {Promise}
   */
  async sendDoctorReply(threadId, payload) {
    try {
      const response = await doctorMessageAPI.post(`/doctor/messages/${threadId}/reply`, payload);
      return response.data;
    } catch (error) {
      console.error('Error sending reply:', error);
      throw error;
    }
  },

  /**
   * Upload attachment to message thread
   * @param {string} threadId - Thread ID
   * @param {File} file - File to upload
   * @returns {Promise}
   */
  async uploadMessageAttachment(threadId, file) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await doctorMessageAPI.post(
        `/doctor/messages/${threadId}/upload-attachment`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return response.data;
    } catch (error) {
      console.error('Error uploading attachment:', error);
      throw error;
    }
  },

  /**
   * Mark message thread as read
   * @param {string} threadId - Thread ID
   * @returns {Promise}
   */
  async markThreadRead(threadId) {
    try {
      const response = await doctorMessageAPI.patch(`/doctor/messages/${threadId}/mark-read`);
      return response.data;
    } catch (error) {
      console.error('Error marking thread as read:', error);
      throw error;
    }
  },

  /**
   * Close a message thread
   * @param {string} threadId - Thread ID
   * @param {Object} payload - Optional payload with closing reason
   * @returns {Promise}
   */
  async closeMessageThread(threadId, payload = {}) {
    try {
      const response = await doctorMessageAPI.patch(`/doctor/messages/${threadId}/close`, payload);
      return response.data;
    } catch (error) {
      console.error('Error closing thread:', error);
      throw error;
    }
  },

  /**
   * Recommend follow-up for a message thread
   * @param {string} threadId - Thread ID
   * @param {Object} payload - Follow-up details
   * @param {string} payload.followup_period - e.g., "7 days", "2 weeks"
   * @param {string} payload.notes - Optional notes
   * @returns {Promise}
   */
  async recommendFollowup(threadId, payload) {
    try {
      const response = await doctorMessageAPI.post(`/doctor/messages/${threadId}/recommend-followup`, payload);
      return response.data;
    } catch (error) {
      console.error('Error recommending follow-up:', error);
      throw error;
    }
  },

  /**
   * Convert message thread to live consultation
   * @param {string} threadId - Thread ID
   * @param {string} mode - Consultation mode: "video", "audio", or "chat"
   * @param {Object} payload - Optional additional data
   * @returns {Promise}
   */
  async convertThreadToConsultation(threadId, mode, payload = {}) {
    try {
      const response = await doctorMessageAPI.post(
        `/doctor/messages/${threadId}/convert-to-consultation`,
        { mode, ...payload }
      );
      return response.data;
    } catch (error) {
      console.error('Error converting thread to consultation:', error);
      throw error;
    }
  },

  /**
   * Create prescription from message thread
   * @param {string} threadId - Thread ID
   * @param {Object} payload - Prescription details
   * @param {string} payload.medication - Medication name
   * @param {string} payload.dosage - Dosage information
   * @param {string} payload.duration - Duration
   * @param {string} payload.instructions - Usage instructions
   * @returns {Promise}
   */
  async createPrescriptionFromThread(threadId, payload) {
    try {
      const response = await doctorMessageAPI.post(
        `/doctor/messages/${threadId}/create-prescription`,
        payload
      );
      return response.data;
    } catch (error) {
      console.error('Error creating prescription:', error);
      throw error;
    }
  },

  /**
   * Save draft reply
   * @param {string} threadId - Thread ID
   * @param {Object} payload - Draft data
   * @param {string} payload.draft_text - Draft message text
   * @returns {Promise}
   */
  async saveDraft(threadId, payload) {
    try {
      const response = await doctorMessageAPI.post(`/doctor/messages/${threadId}/save-draft`, payload);
      return response.data;
    } catch (error) {
      console.error('Error saving draft:', error);
      throw error;
    }
  },

  /**
   * Get draft for a thread
   * @param {string} threadId - Thread ID
   * @returns {Promise}
   */
  async getDraft(threadId) {
    try {
      const response = await doctorMessageAPI.get(`/doctor/messages/${threadId}/draft`);
      return response.data;
    } catch (error) {
      console.error('Error fetching draft:', error);
      throw error;
    }
  },

  /**
   * Delete draft for a thread
   * @param {string} threadId - Thread ID
   * @returns {Promise}
   */
  async deleteDraft(threadId) {
    try {
      const response = await doctorMessageAPI.delete(`/doctor/messages/${threadId}/draft`);
      return response.data;
    } catch (error) {
      console.error('Error deleting draft:', error);
      throw error;
    }
  },
};

export default doctorMessageService;
