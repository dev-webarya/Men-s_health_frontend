import React, { useState } from 'react';
import { authApi } from '../../apis/backendEndpoints';

export default function ForgotPasswordModal({ isOpen, onClose, role = 'patient' }) {
  // Steps: 1=email, 2=otp, 3=new password, 4=success
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
    resetState();
  };

  const resetState = () => {
    setStep(1);
    setEmail('');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setResendTimer(0);
  };

  const validateEmail = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validateOtp = () => /^\d{6}$/.test(otp);
  const validatePassword = () => newPassword.length >= 6;

  // Step 1: Request OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!validateEmail()) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    
    try {
      await authApi.requestForgotPasswordOtp({ email, role });
      
      setStep(2);
      setResendTimer(60); // 60 seconds rate limit
      const interval = setInterval(() => {
        setResendTimer(t => {
          if (t <= 1) clearInterval(interval);
          return t - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!validateOtp()) {
      setError('Enter a valid 6-digit OTP');
      return;
    }
    
    setError('');
    setLoading(true);
    
    try {
      await authApi.verifyForgotPasswordOtp({ email, otp, role });
      setStep(3); // Move to password reset
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!validatePassword()) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setLoading(true);
    
    try {
      await authApi.resetForgotPassword({
        email,
        otp,
        new_password: newPassword,
        confirm_password: confirmPassword,
        role,
      });
      setStep(4); // Success
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">Forgot Password</h2>
            <p className="text-base text-slate-400 mt-0.5">We'll send an OTP to your {role} email</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >✕</button>
        </div>

        <div className="px-6 py-5">
          {error && (
            <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* Step 1: Enter Email */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-base font-medium text-slate-600 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/40 focus:border-[#00b8a7]"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !email}
                className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-semibold py-2.5 rounded-xl text-base transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Sending OTP…
                  </>
                ) : 'Send OTP'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full text-slate-500 text-base hover:underline"
              >
                Back to login
              </button>
            </form>
          )}

          {/* Step 2: Enter OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center mb-4">
                <p className="text-sm text-slate-500">
                  OTP sent to <span className="font-medium text-slate-700">{email}</span>
                </p>
              </div>
              <div>
                <label className="block text-base font-medium text-slate-600 mb-1">
                  Enter OTP <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  maxLength={6}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/40 focus:border-[#00b8a7] text-center tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-semibold py-2.5 rounded-xl text-base transition-colors disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-slate-500 text-sm hover:underline"
                >
                  Change email
                </button>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={resendTimer > 0 || loading}
                  className="text-[#00b8a7] text-sm font-medium disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: New Password */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-base font-medium text-slate-600 mb-1">
                  New Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  minLength={6}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/40 focus:border-[#00b8a7]"
                />
              </div>
              <div>
                <label className="block text-base font-medium text-slate-600 mb-1">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/40 focus:border-[#00b8a7]"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !newPassword || !confirmPassword}
                className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-semibold py-2.5 rounded-xl text-base transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Resetting…
                  </>
                ) : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full text-slate-500 text-base hover:underline"
              >
                Back to OTP
              </button>
            </form>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-semibold text-slate-800 text-base mb-1">Password Reset!</p>
              <p className="text-base text-slate-500 mb-5">
                Your password has been reset successfully. You can now log in with your new password.
              </p>
              <button
                onClick={handleClose}
                className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-semibold py-2.5 rounded-xl text-base transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
