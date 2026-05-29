/* eslint-disable react-refresh/only-export-components, no-unused-vars */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DoctorRegister from '../../pages/auth/DoctorRegister';
// NOTE: Firebase removed - using direct backend auth via AuthContext

// ============================================
// CONSTANTS & CONFIGURATION
// ============================================

const ROLES = [
  { key: 'patient', label: 'Patient', ring: 'ring-teal-500 border-teal-500' },
  { key: 'doctor', label: 'Doctor', ring: 'ring-emerald-500 border-emerald-500' },
];

// Validation patterns
const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian mobile
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// ============================================
// REUSABLE COMPONENTS
// ============================================

const Toggle = ({ on, onToggle, label }) => (
  <button type="button" onClick={onToggle} className="flex items-center gap-3 w-full">
    <span className={`relative w-10 h-5 rounded-full transition-colors ${on ? 'bg-teal-500' : 'bg-gray-300'}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </span>
    <span className="text-sm text-gray-700">{label}</span>
  </button>
);

const ErrorAlert = ({ message, onDismiss }) => (
  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
    <svg className="w-5 h-5 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <p className="text-sm text-red-700 flex-1">{message}</p>
    {onDismiss && (
      <button onClick={onDismiss} className="text-red-500 hover:text-red-700 shrink-0">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    )}
  </div>
);

// ============================================
// CUSTOM HOOK FOR FORM STATE
// ============================================

const useFormState = (initialState) => {
  const [formData, setFormData] = useState(initialState);
  const [errors, setErrors] = useState({});

  const setValue = useCallback((name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const setFieldError = useCallback((name, error) => {
    setErrors(prev => ({ ...prev, [name]: error }));
  }, []);

  const clearErrors = useCallback(() => setErrors({}), []);

  return { formData, errors, setValue, setFieldError, clearErrors, setFormData };
};

// Patient Registration Form Component
// NOTE: Using direct backend auth via AuthContext (Firebase removed)
function PatientForm({ onClose, onSwitchToLogin }) {
  const { register } = useAuth();
  const navigate = useNavigate();
  const abortControllerRef = useRef(null);

  const { formData, errors, setValue, setFieldError, clearErrors } = useFormState({
    mobile: '',
    displayName: '',
    dob: '',
    email: '',
    password: '',
    confirmPassword: '',
    drinks: false,
    smokes: false,
    hasDisease: false,
    diseaseDetail: '',
    takesMedicine: false,
    medicineDetail: '',
    agreeTerms: false,
    agreeNotEmergency: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  /**
   * Comprehensive validation with detailed errors
   */
  const validate = useCallback(() => {
    const newErrors = {};

    // Mobile validation
    if (!formData.mobile) {
      newErrors.mobile = 'Mobile number is required';
    } else if (!PHONE_REGEX.test(formData.mobile)) {
      newErrors.mobile = 'Enter valid 10-digit Indian mobile number';
    }

    // Name validation
    if (!formData.displayName.trim()) {
      newErrors.displayName = 'Full name is required';
    } else if (formData.displayName.trim().length < 2) {
      newErrors.displayName = 'Name must be at least 2 characters';
    }

    // Email validation (mandatory for account creation)
    if (!formData.email) {
      newErrors.email = 'Email is required for account creation';
    } else if (!EMAIL_REGEX.test(formData.email)) {
      newErrors.email = 'Enter valid email address';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!PASSWORD_REGEX.test(formData.password)) {
      newErrors.password = 'Password must be 8+ chars with uppercase, number & special char';
    }

    // Confirm password
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Consent validation
    if (!formData.agreeTerms) {
      newErrors.agreeTerms = 'You must agree to Terms & Conditions';
    }
    if (!formData.agreeNotEmergency) {
      newErrors.agreeNotEmergency = 'You must acknowledge this is not for emergency use';
    }

    return newErrors;
  }, [formData]);

  /**
   * Event handlers with useCallback
   */
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setValue(name, type === 'checkbox' ? checked : value);
  }, [setValue]);

  const handleMobileChange = useCallback((e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
    setValue('mobile', value);
  }, [setValue]);

  /**
   * Patient registration handler - direct backend API call
   */
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    // Validate all fields
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      Object.entries(newErrors).forEach(([key, value]) => {
        setFieldError(key, value);
      });
      // Focus first error
      const firstError = Object.keys(newErrors)[0];
      const element = document.querySelector(`[name="${firstError}"]`);
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    clearErrors();
    setError('');
    setLoading(true);

    // Register using AuthContext (direct backend API)
    const result = await register(formData.email, formData.password, {
      name: formData.displayName,
      phone: formData.mobile,
      role: 'patient',
      dob: formData.dob,
      health_info: {
        drinks: formData.drinks,
        smokes: formData.smokes,
        has_disease: formData.hasDisease,
        disease_detail: formData.diseaseDetail,
        takes_medicine: formData.takesMedicine,
        medicine_detail: formData.medicineDetail,
      },
      agree_terms: formData.agreeTerms,
      agree_not_emergency: formData.agreeNotEmergency,
    });
    
    setLoading(false);
    
    if (result.success) {
      onClose();
      navigate('/patient');
    } else {
      setError(result.message || 'Registration failed. Please try again.');
    }
  }, [formData, validate, clearErrors, setFieldError, onClose, navigate, register]);

  return (
    <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-5 bg-white">
      {error && <ErrorAlert message={error} onDismiss={() => setError('')} />}

      {/* 1. Mobile Number */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Mobile Number <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-2">
          <span className="flex items-center px-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 text-sm shrink-0">+91</span>
          <input
            type="tel"
            name="mobile"
            value={formData.mobile}
            onChange={handleMobileChange}
            placeholder="9876543210"
            maxLength={10}
            className={`flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${
              errors.mobile ? 'border-red-500' : 'border-gray-300'
            }`}
          />
        </div>
        {errors.mobile && <p className="text-red-500 text-xs">{errors.mobile}</p>}
      </div>

      {/* 2. Registration Fields */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">Registration Details</h3>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input 
            name="displayName"
            value={formData.displayName} 
            onChange={handleChange}
            placeholder="Your full name"
            className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${
              errors.displayName ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.displayName && <p className="text-red-500 text-xs mt-1">{errors.displayName}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
            <input 
              type="date"
              name="dob"
              value={formData.dob} 
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input 
              type="email"
              name="email"
              value={formData.email} 
              onChange={handleChange}
              placeholder="you@email.com"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password <span className="text-red-500">*</span>
            </label>
            <input 
              type="password"
              name="password"
              value={formData.password} 
              onChange={handleChange}
              placeholder="Min 8 characters"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.password ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <input 
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword} 
              onChange={handleChange}
              placeholder="Repeat password"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
          </div>
        </div>
      </div>

      {/* 3. Health Information */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">
          Health Information <span className="text-gray-400 font-normal">(optional)</span>
        </h3>
        
        <Toggle 
          on={formData.drinks} 
          onToggle={() => setValue('drinks', !formData.drinks)} 
          label="Do you drink alcohol?" 
        />
        <Toggle 
          on={formData.smokes} 
          onToggle={() => setValue('smokes', !formData.smokes)} 
          label="Do you smoke?" 
        />
        
        <div className="space-y-2">
          <Toggle 
            on={formData.hasDisease} 
            onToggle={() => setValue('hasDisease', !formData.hasDisease)} 
            label="Any existing disease?" 
          />
          {formData.hasDisease && (
            <input 
              name="diseaseDetail"
              value={formData.diseaseDetail}
              onChange={handleChange}
              placeholder="e.g. Diabetes, Hypertension"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ml-12"
            />
          )}
        </div>

        <div className="space-y-2">
          <Toggle 
            on={formData.takesMedicine} 
            onToggle={() => setValue('takesMedicine', !formData.takesMedicine)} 
            label="Taking any medicines?" 
          />
          {formData.takesMedicine && (
            <input 
              name="medicineDetail"
              value={formData.medicineDetail}
              onChange={handleChange}
              placeholder="e.g. Metformin, Aspirin"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ml-12"
            />
          )}
        </div>
      </div>

      {/* 4. Consent */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">
          Consent <span className="text-red-500">*</span>
        </h3>
        
        <label className="flex items-start gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            name="agreeTerms"
            checked={formData.agreeTerms}
            onChange={handleChange}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-sm text-gray-600">
            I agree to the <span className="text-teal-600 font-medium">Terms & Conditions</span> and <span className="text-teal-600 font-medium">Privacy Policy</span>
          </span>
        </label>
        {errors.agreeTerms && <p className="text-red-500 text-xs ml-7">{errors.agreeTerms}</p>}

        <label className="flex items-start gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            name="agreeNotEmergency"
            checked={formData.agreeNotEmergency}
            onChange={handleChange}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-sm text-gray-600">
            I understand this platform is <span className="font-medium text-amber-600">not for emergency use</span>. I agree to seek immediate medical attention for emergencies.
          </span>
        </label>
        {errors.agreeNotEmergency && <p className="text-red-500 text-xs ml-7">{errors.agreeNotEmergency}</p>}
      </div>

      {/* 5. Submit Button */}
      <button 
        type="submit"
        disabled={loading}
        className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold text-base transition-all flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Creating Account...</span>
          </>
        ) : (
          'Create Account'
        )}
      </button>

      {/* Footer */}
      <div className="text-center pt-2">
        <p className="text-sm text-gray-500">
          Already have an account?{' '}
          <button 
            type="button" 
            onClick={() => { onClose(); onSwitchToLogin?.(); }} 
            className="text-teal-600 font-medium hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </form>
  );
}

export default function RegisterModal({ isOpen, onClose, onSwitchToLogin }) {
  const [role, setRole] = useState('patient');

  if (!isOpen) return null;
  
  const isDoctor = role === 'doctor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      
      <div className={`relative bg-white rounded-xl shadow-xl w-full ${isDoctor ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] flex flex-col overflow-hidden`}>
        {/* Header with Role Toggle - Just like Login */}
        <div className="flex flex-col px-5 py-4 border-b border-gray-200 bg-white flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Create Account</h2>
              <p className="text-sm text-gray-500">Register as {role === 'patient' ? 'Patient' : 'Doctor'}</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400">✕</button>
          </div>
          
          {/* Role Toggle - Same style as Login */}
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(r => {
              const sel = role === r.key;
              return (
                <button
                  key={r.key}
                  onClick={() => setRole(r.key)}
                  className={`py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                    sel ? `ring-2 ${r.ring} text-gray-900` : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
        {/* Body - Patient or Doctor Form */}
        {role === 'patient' ? (
          <PatientForm onClose={onClose} onSwitchToLogin={onSwitchToLogin} />
        ) : (
          <div className="overflow-y-auto flex-1 bg-gray-50">
            <DoctorRegister onSubmit={() => { onClose(); }} />
          </div>
        )}
      </div>
    </div>
  );
}
