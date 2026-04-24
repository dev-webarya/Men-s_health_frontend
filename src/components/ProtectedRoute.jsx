import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../services/api';

// ════════════════════════════════════════════════════════════════════════════
// ProtectedRoute Component
// ════════════════════════════════════════════════════════════════════════════

export function ProtectedRoute({ children, requireVerification = true }) {
  const isAuthenticated = authService.isAuthenticated();
  const user = authService.getCurrentUser();
  const isVerified = authService.isVerified();

  // Not authenticated - redirect to login
  if (!isAuthenticated) {
    return <Navigate to={`/${user?.role || 'patient'}/login`} replace />;
  }

  // Authenticated but not verified
  if (requireVerification && !isVerified) {
    return <PendingVerificationPage user={user} />;
  }

  return children;
}

// ════════════════════════════════════════════════════════════════════════════
// PendingVerificationPage Component
// ════════════════════════════════════════════════════════════════════════════

export function PendingVerificationPage({ user }) {
  const handleLogout = () => {
    authService.logout();
    window.location.href = '/';
  };

  if (!user) return null;

  if (user.verification_status === 'rejected') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-slate-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-lg border border-red-100 p-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-slate-800 mb-2">Access Denied</h1>
              <p className="text-slate-500 text-base mb-6">
                Your account has been rejected by our admin team.
              </p>
              <p className="text-slate-400 text-sm mb-6">
                If you believe this is an error, please contact support.
              </p>
              <button
                onClick={handleLogout}
                className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pending verification
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-lg border border-orange-100 p-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <svg className="w-8 h-8 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">Pending Verification</h1>
            <p className="text-slate-500 text-base mb-2">
              Welcome, <span className="font-semibold">{user.name}</span>!
            </p>
            <p className="text-slate-500 text-base mb-6">
              Your account is currently awaiting admin verification. This typically takes 1-2 business days.
            </p>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-orange-800">
                ✓ Account created successfully<br/>
                ⏳ Awaiting admin approval<br/>
                📧 We'll notify you via email once verified
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full bg-slate-600 text-white py-3 rounded-xl font-semibold hover:bg-slate-700 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// AdminProtectedRoute Component
// ════════════════════════════════════════════════════════════════════════════

export function AdminProtectedRoute({ children }) {
  const isAuthenticated = authService.isAuthenticated();
  const user = authService.getCurrentUser();

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
