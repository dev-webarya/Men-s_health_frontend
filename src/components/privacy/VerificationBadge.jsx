import React from 'react';

/**
 * VerificationBadge Component
 * Shows user verification status
 */
export default function VerificationBadge({ verified, status = 'pending', size = 'md' }) {
  const normalizedStatus = verified || status === 'approved' ? 'approved' : status;
  const sizes = {
    xs: 'text-xs px-2 py-0.5',
    sm: 'text-sm px-2.5 py-1',
    md: 'text-base px-3 py-1.5',
    lg: 'text-base px-4 py-2',
  };

  // Approved
  if (normalizedStatus === 'approved') {
    return (
      <div className={`rounded-full font-semibold ${sizes[size]} bg-emerald-100 text-emerald-700 flex items-center gap-1 whitespace-nowrap`}>
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
        Approved
      </div>
    );
  }

  // Rejected
  if (normalizedStatus === 'rejected') {
    return (
      <div className={`rounded-full font-semibold ${sizes[size]} bg-red-100 text-red-700 flex items-center gap-1 whitespace-nowrap`}>
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        Rejected
      </div>
    );
  }

  // Pending (default)
  return (
    <div className={`rounded-full font-semibold ${sizes[size]} bg-orange-100 text-orange-700 flex items-center gap-1 whitespace-nowrap`}>
      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      Pending
    </div>
  );
}

/**
 * StatusBadge Component
 * Simple status indicator badge
 */
export function StatusBadge({ status, type = 'verification' }) {
  const configs = {
    verification: {
      approved: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: '✓', label: 'Approved' },
      pending: { bg: 'bg-orange-100', text: 'text-orange-700', icon: '⏳', label: 'Pending' },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', icon: '✕', label: 'Rejected' },
    },
    account: {
      active: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: '●', label: 'Active' },
      inactive: { bg: 'bg-slate-100', text: 'text-slate-600', icon: '○', label: 'Inactive' },
      banned: { bg: 'bg-red-100', text: 'text-red-700', icon: '⛔', label: 'Banned' },
    },
  };

  const config = configs[type]?.[status];
  if (!config) return null;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${config.bg} ${config.text}`}>
      {config.icon}
      {config.label}
    </span>
  );
}

// Named export for compatibility
export { VerificationBadge };

