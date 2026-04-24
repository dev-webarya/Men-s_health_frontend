import React from 'react';
import { usePrivacy } from '../../context/PrivacyContext';

export default function AnonymousToggle({ label = 'Consult Anonymously', showInfo = true }) {
  const { isAnonymous, toggleAnonymous } = usePrivacy();

  return (
    <div className="flex items-start gap-3 p-4 bg-purple-50 border border-purple-100 rounded-xl">
      <button
        onClick={toggleAnonymous}
        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-300 ${isAnonymous ? 'bg-purple-600' : 'bg-slate-200'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${isAnonymous ? 'translate-x-5' : ''}`} />
      </button>
      <div>
        <p className="text-base font-semibold text-slate-800">{label}</p>
        {showInfo && (
          <p className="text-base text-slate-500 mt-0.5">
            Your name will appear as <span className="font-medium text-purple-700">User1234</span> and contact details will be hidden from the doctor.
          </p>
        )}
        {isAnonymous && (
          <p className="text-base text-purple-700 mt-1 font-medium">? Anonymous mode is active</p>
        )}
      </div>
    </div>
  );
}


