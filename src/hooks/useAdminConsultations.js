import { useState, useEffect, useCallback } from 'react';
import consultationService from '../services/consultationService';

/**
 * Custom hook for managing admin consultations
 */
export const useAdminConsultations = () => {
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusFilters, setStatusFilters] = useState([]);
  const [typeFilters, setTypeFilters] = useState([]);

  /**
   * Fetch consultations with filters
   */
  const fetchConsultations = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await consultationService.getAllConsultations(filters);
      setConsultations(data.data || []);
      setStatusFilters(data.status_filters || []);
      setTypeFilters(data.type_filters || []);
      return data;
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch consultations:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Get consultation detail
   */
  const getDetail = useCallback(async (consultationId) => {
    try {
      return await consultationService.getConsultationById(consultationId);
    } catch (err) {
      console.error('Failed to fetch consultation detail:', err);
      throw err;
    }
  }, []);

  /**
   * Assign doctor to consultation
   */
  const assignDoctor = useCallback(async (consultationId, doctorId, note = '') => {
    setLoading(true);
    setError(null);
    try {
      const updatedConsultation = await consultationService.assignDoctor(
        consultationId,
        doctorId,
        note
      );
      
      // Update local state
      setConsultations(prev =>
        prev.map(c =>
          c.id === consultationId
            ? { ...c, ...updatedConsultation }
            : c
        )
      );
      
      return updatedConsultation;
    } catch (err) {
      setError(err.message);
      console.error('Failed to assign doctor:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Update consultation status
   */
  const updateStatus = useCallback(async (consultationId, status, reason = '') => {
    setLoading(true);
    setError(null);
    try {
      const updatedConsultation = await consultationService.updateStatus(
        consultationId,
        status,
        reason
      );
      
      // Update local state
      setConsultations(prev =>
        prev.map(c =>
          c.id === consultationId
            ? { ...c, ...updatedConsultation }
            : c
        )
      );
      
      return updatedConsultation;
    } catch (err) {
      setError(err.message);
      console.error('Failed to update status:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    consultations,
    loading,
    error,
    statusFilters,
    typeFilters,
    fetchConsultations,
    getDetail,
    assignDoctor,
    updateStatus,
  };
};

export default useAdminConsultations;
