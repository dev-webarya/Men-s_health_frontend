import React, { useState } from 'react';
import { useAdminProfile } from '../../hooks/useVerification';

/**
 * Admin Change Password Page
 * Secure password change functionality
 */
export default function AdminChangePassword() {
  const { loading, error, success, changePassword, clearMessages } = useAdminProfile();
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [formData, setFormData] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setFormError('');
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const validateForm = () => {
    if (!formData.current.trim()) {
      setFormError('Current password is required');
      return false;
    }
    if (formData.new.length < 8) {
      setFormError('New password must be at least 8 characters');
      return false;
    }
    if (formData.new !== formData.confirm) {
      setFormError('New passwords do not match');
      return false;
    }
    if (formData.current === formData.new) {
      setFormError('New password must be different from current password');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const result = await changePassword(formData.current, formData.new);
    
    if (result.success) {
      setFormData({ current: '', new: '', confirm: '' });
      setTimeout(clearMessages, 3000);
    }
  };

  const PasswordField = ({ label, name, required = true }) => (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <input
          type={showPasswords[name] ? 'text' : 'password'}
          name={name}
          value={formData[name]}
          onChange={handleChange}
          placeholder={`Enter ${label.toLowerCase()}`}
          className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 pr-10"
        />
        <button
          type="button"
          onClick={() => togglePasswordVisibility(name)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        >
          {showPasswords[name] ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M15.171 13.576l1.074-1.074a2 2 0 00-2.828-2.828l-1.074 1.074a4 4 0 01-5.656-5.656l1.07-1.07A10.003 10.003 0 0110 3c4.478 0 8.268 2.943 9.542 7a9.972 9.972 0 01-.9 1.85l-.36-.36z" clipRule="evenodd" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Change Password</h1>
        <p className="text-slate-500 mt-1">Update your admin account password to keep it secure</p>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex justify-between items-center">
          <span>{error}</span>
          <button onClick={clearMessages} className="text-red-700 hover:text-red-800">✕</button>
        </div>
      )}
      {formError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex justify-between items-center">
          <span>{formError}</span>
          <button onClick={() => setFormError('')} className="text-red-700 hover:text-red-800">✕</button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-700 flex justify-between items-center">
          <span>{success}</span>
          <button onClick={clearMessages} className="text-emerald-700 hover:text-emerald-800">✕</button>
        </div>
      )}

      {/* Change Password Form */}
      <div className="bg-white rounded-2xl border border-slate-100 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Current Password */}
          <PasswordField label="Current Password" name="current" />

          {/* Divider */}
          <div className="border-t border-slate-100 pt-6">
            <h3 className="font-semibold text-slate-800 mb-4">New Password</h3>
          </div>

          {/* New Password */}
          <PasswordField label="New Password" name="new" />

          {/* Password Requirements */}
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
            <p className="text-sm font-semibold text-slate-700 mb-2">Password Requirements:</p>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className={formData.new.length >= 8 ? 'text-emerald-600' : ''}>
                ✓ At least 8 characters
              </li>
              <li className={/[A-Z]/.test(formData.new) ? 'text-emerald-600' : ''}>
                ✓ At least one uppercase letter
              </li>
              <li className={/[0-9]/.test(formData.new) ? 'text-emerald-600' : ''}>
                ✓ At least one number
              </li>
              <li className={/[^A-Za-z0-9]/.test(formData.new) ? 'text-emerald-600' : ''}>
                ✓ At least one special character
              </li>
            </ul>
          </div>

          {/* Confirm Password */}
          <PasswordField label="Confirm New Password" name="confirm" />

          {/* Form Actions */}
          <div className="flex gap-3 pt-6 border-t border-slate-100">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Change Password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormData({ current: '', new: '', confirm: '' });
                setFormError('');
              }}
              className="px-6 py-3 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Security Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="space-y-3">
          <h3 className="font-semibold text-blue-900 flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zm-11-1a1 1 0 11-2 0 1 1 0 012 0zM10 9a1 1 0 100-2 1 1 0 000 2zm3 1a1 1 0 11-2 0 1 1 0 012 0z" clipRule="evenodd" />
            </svg>
            Password Security Tips
          </h3>
          <ul className="space-y-2 text-sm text-blue-800 list-disc list-inside">
            <li>Use a unique password not used on other accounts</li>
            <li>Avoid using personal information (name, birthdate, etc.)</li>
            <li>Don't share your password with anyone</li>
            <li>Change your password every 3 months</li>
            <li>If compromised, change it immediately</li>
          </ul>
        </div>
      </div>

      {/* Last Changed Info */}
      <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
        <p className="text-sm text-slate-600">
          <span className="font-semibold">Last changed:</span> Never
        </p>
      </div>
    </div>
  );
}
