import React from 'react';

export default function PrivacyBadge({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'px-2.5 py-1 text-base gap-1',
    md: 'px-3 py-1.5 text-base gap-1.5',
    lg: 'px-4 py-2 text-base gap-2',
  };
  return (
    <div className={`inline-flex items-center bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full font-medium ${sizes[size]} ${className}`}>
      <svg className="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 1a9 9 0 100 18A9 9 0 0010 1zm0 2a7 7 0 110 14A7 7 0 0110 3zm-1 7.414l-2-2L5.586 9.83 9 13.243l5.657-5.657-1.414-1.414L9 10.414z" clipRule="evenodd" />
      </svg>
      100% Confidential
    </div>
  );
}

export function ShieldBadge({ text = '256-bit Encrypted', className = '' }) {
  return (
    <div className={`inline-flex items-center gap-1.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-full px-3 py-1.5 text-base font-medium ${className}`}>
      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
      </svg>
      {text}
    </div>
  );
}

export function AnonymousBadge({ className = '' }) {
  return (
    <div className={`inline-flex items-center gap-1.5 bg-purple-50 border border-purple-100 text-purple-700 rounded-full px-3 py-1.5 text-base font-medium ${className}`}>
      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
      </svg>
      Anonymous Mode
    </div>
  );
}


