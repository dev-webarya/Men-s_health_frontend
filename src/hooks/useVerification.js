import { useState, useCallback, useEffect } from 'react';
import { authService } from '../services/api';
import { adminApi } from '../apis/backendEndpoints';

// ════════════════════════════════════════════════════════════════════════════
// useVerification Hook
// ════════════════════════════════════════════════════════════════════════════

export function useVerification() {
  const [isVerified, setIsVerified] = useState(() => authService.isVerified());
  const [verificationStatus, setVerificationStatus] = useState(() => {
    const user = authService.getCurrentUser();
    return user?.verification_status || 'pending';
  });

  const checkVerification = useCallback(() => {
    const verified = authService.isVerified();
    const user = authService.getCurrentUser();
    
    setIsVerified(verified);
    setVerificationStatus(user?.verification_status || 'pending');
    
    return {
      isVerified: verified,
      status: user?.verification_status,
    };
  }, []);

  return {
    isVerified,
    verificationStatus,
    checkVerification,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// useAdminVerification Hook
// ════════════════════════════════════════════════════════════════════════════

export function useAdminVerification() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const verifyUser = useCallback(async (userId, status, reason = null) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await adminApi.updatePatientVerification(userId, { status, ...(reason ? { reason } : {}) });
      setSuccess('Verification updated successfully');
      setLoading(false);
      return { success: true, data };
    } catch (err) {
      setError(err.message || 'Unable to update verification');
      setLoading(false);
      return { success: false, message: err.message || 'Unable to update verification' };
    }
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  return {
    loading,
    error,
    success,
    verifyUser,
    clearMessages,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// Mock Data for Demo
// ════════════════════════════════════════════════════════════════════════════

const MOCK_DOCTORS = [
  {
    id: 'doc_001',
    name: 'Dr. Rajesh Kumar',
    email: 'rajesh.kumar@clinic.com',
    phone: '+91-9876543210',
    city: 'Mumbai',
    specialty: 'Cardiology',
    experience_years: 12,
    degree: 'MD Cardiology',
    registration_number: 'MCI/2010/45678',
    hospital: 'Apollo Hospitals, Mumbai',
    degreeCert: { name: 'MD_Cardiology_Degree.pdf', size: '2.4 MB', type: 'application/pdf' },
    regProof: { name: 'MCI_Registration_2010.pdf', size: '1.8 MB', type: 'application/pdf' },
    idProof: { name: 'Aadhaar_Card_Dr_Rajesh.pdf', size: '1.2 MB', type: 'application/pdf' },
    created_at: '2026-04-15T10:30:00Z',
    verification_status: 'pending',
    avatar: '👨‍⚕️'
  },
  {
    id: 'doc_002',
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@clinic.com',
    phone: '+91-9876543211',
    city: 'Delhi',
    specialty: 'Dermatology',
    experience_years: 8,
    degree: 'MD Dermatology',
    registration_number: 'MCI/2014/12345',
    hospital: 'Fortis Healthcare, Delhi',
    degreeCert: { name: 'MD_Dermatology_Degree.pdf', size: '2.1 MB', type: 'application/pdf' },
    regProof: { name: 'MCI_Registration_2014.pdf', size: '1.5 MB', type: 'application/pdf' },
    idProof: null,
    created_at: '2026-04-18T14:15:00Z',
    verification_status: 'pending',
    avatar: '👩‍⚕️'
  },
  {
    id: 'doc_003',
    name: 'Dr. Amit Verma',
    email: 'amit.verma@hospital.com',
    phone: '+91-9876543212',
    city: 'Bangalore',
    specialty: 'Urology',
    experience_years: 15,
    degree: 'MS Urology',
    registration_number: 'MCI/2008/78901',
    hospital: 'Manipal Hospital, Bangalore',
    degreeCert: { name: 'MS_Urology_Degree.pdf', size: '3.2 MB', type: 'application/pdf' },
    regProof: null,
    idProof: null,
    created_at: '2026-04-20T09:00:00Z',
    verification_status: 'pending',
    avatar: '�‍⚕️'
  }
];

const MOCK_PATIENTS = [
  {
    id: 'pat_001',
    alias: 'Patient-A1',
    name: 'Arjun Singh',
    fullName: 'Arjun Singh',
    email: 'arjun.singh@gmail.com',
    phone: '+91-8765432100',
    mobile: '+91-8765432100',
    city: 'Bangalore',
    dob: '1985-06-15',
    gender: 'male',
    status: 'pending',
    medical_history: 'Diabetes Type 2, Hypertension',
    allergies: 'Penicillin, Sulfa drugs',
    language: 'English',
    anonymous_mode: false,
    documents: [{ label: 'ID Proof', name: 'aadhar_arjun.pdf', url: '' }],
    healthInfo: {
      drinks: false,
      smokes: false,
      hasDisease: true,
      diseaseDetail: 'Diabetes Type 2, Hypertension',
      takesMedicine: true,
      medicineDetail: 'Regular medication',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    created_at: '2026-04-12T09:20:00Z',
    registrationDate: '2026-04-12T09:20:00Z',
    verification_status: 'pending',
    avatar: '👨'
  },
  {
    id: 'pat_002',
    alias: 'Patient-B2',
    name: 'Sneha Patel',
    fullName: 'Sneha Patel',
    email: 'sneha.patel@gmail.com',
    phone: '+91-8765432101',
    mobile: '+91-8765432101',
    city: 'Pune',
    dob: '1990-03-22',
    gender: 'female',
    status: 'pending',
    medical_history: 'Asthma, Migraine',
    allergies: 'Aspirin',
    language: 'Marathi',
    anonymous_mode: true,
    documents: [{ label: 'ID Proof', name: 'aadhar_sneha.pdf', url: '' }],
    healthInfo: {
      drinks: false,
      smokes: false,
      hasDisease: true,
      diseaseDetail: 'Asthma, Migraine',
      takesMedicine: false,
      medicineDetail: '',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    created_at: '2026-04-16T11:45:00Z',
    registrationDate: '2026-04-16T11:45:00Z',
    verification_status: 'pending',
    avatar: '👩'
  },
  {
    id: 'pat_003',
    name: 'Vikram Reddy',
    email: 'vikram.reddy@gmail.com',
    phone: '+91-8765432102',
    city: 'Hyderabad',
    dob: '1988-09-10',
    gender: 'male',
    medical_history: 'No significant history',
    allergies: 'Shellfish',
    language: 'Telugu',
    anonymous_mode: false,
    documents: ['Aadhar Card', 'Vaccination Certificate'],
    created_at: '2026-04-19T16:30:00Z',
    verification_status: 'pending',
    avatar: '👨'
  }
];

// ════════════════════════════════════════════════════════════════════════════
// useAdminUsers Hook - Fetch and manage users
// ════════════════════════════════════════════════════════════════════════════

export function useAdminUsers(userType = 'patients') {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchUsers = useCallback(async (filter = null) => {
    setLoading(true);
    setError(null);

    try {
      const status = filter === 'all' || !filter ? 'all' : filter;
      const params = { status_filter: status };
      const data = userType === 'doctors'
        ? await adminApi.getDoctorVerifications(params)
        : await adminApi.getPatientVerifications(params);
      setUsers(data.users || []);
    } catch (err) {
      setUsers([]);
      setError(err.message || 'Unable to load verification users');
    }

    setLoading(false);
  }, [userType]);

  const handleFilterChange = useCallback((filter) => {
    setStatusFilter(filter);
    fetchUsers(filter);
  }, [fetchUsers]);

  const handleVerifyUser = useCallback(async (userId, status, reason = null) => {
    const payload = { status, ...(reason ? { reason } : {}) };
    const data = userType === 'doctors'
      ? await adminApi.updateDoctorVerification(userId, payload)
      : await adminApi.updatePatientVerification(userId, payload);

    setUsers(prevUsers => prevUsers.map(user =>
      user.id === userId
        ? { ...user, ...data, is_verified: status === 'approved', verification_status: status, status }
        : user
    ));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin-verification-updated', {
        detail: { userType, userId, status },
      }));
    }

    return { success: true, data };
  }, [userType]);

  // Refresh on mount
  const refresh = useCallback(() => {
    fetchUsers(statusFilter === 'all' ? null : statusFilter);
  }, [fetchUsers, statusFilter]);

  return {
    users,
    loading,
    error,
    statusFilter,
    fetchUsers,
    handleFilterChange,
    handleVerifyUser,
    refresh,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// useDashboardStats Hook
// ════════════════════════════════════════════════════════════════════════════

export function useDashboardStats() {
  const [stats, setStats] = useState({
    total_patients: 0,
    total_doctors: 0,
    pending_patients: 0,
    pending_doctors: 0,
    approved_patients: 0,
    approved_doctors: 0,
    active_consultations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await adminApi.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard stats');
    }

    setLoading(false);
  }, []);

  return {
    stats,
    loading,
    error,
    fetchStats,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// useAdminProfile Hook
// ════════════════════════════════════════════════════════════════════════════

export function useAdminProfile() {
  const [profile, setProfile] = useState(() => authService.getCurrentUser());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await adminApi.getProfile();
        if (!mounted) return;
        setProfile(data);
        localStorage.setItem('user', JSON.stringify(data));
      } catch (err) {
        if (!mounted) return;
        setError(err.message || 'Unable to load admin profile');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const updateProfile = useCallback(async (data) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const updatedProfile = await adminApi.updateProfile(data);
      setProfile(updatedProfile);
      localStorage.setItem('user', JSON.stringify(updatedProfile));
      setSuccess('Profile updated successfully');
      setLoading(false);
      return { success: true, data: updatedProfile, message: 'Profile updated successfully' };
    } catch (err) {
      const message = err.message || 'Unable to update profile';
      setError(message);
      setLoading(false);
      return { success: false, message };
    }
  }, []);

  const changePassword = useCallback(async (oldPassword, newPassword) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await adminApi.changePassword({
        currentPassword: oldPassword,
        newPassword,
        confirmPassword: newPassword,
      });
      setSuccess(result?.message || 'Password changed successfully');
      setLoading(false);
      return { success: true, ...(result || {}), message: result?.message || 'Password changed successfully' };
    } catch (err) {
      const message = err.message || 'Unable to change password';
      setError(message);
      setLoading(false);
      return { success: false, message };
    }
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  return {
    profile,
    loading,
    error,
    success,
    updateProfile,
    changePassword,
    clearMessages,
  };
}
