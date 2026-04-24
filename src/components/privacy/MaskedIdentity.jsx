import React from 'react';
import { usePrivacy } from '../../context/PrivacyContext';

export default function MaskedIdentity({ name, phone, email }) {
  const { isAnonymous, maskName, maskPhone, maskEmail } = usePrivacy();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
      <p className="text-base font-semibold text-slate-500 uppercase tracking-wide mb-3">
        How doctors will see you
      </p>
      {name && (
        <div className="flex items-center justify-between">
          <span className="text-base text-slate-500">Name</span>
          <span className="text-base font-medium text-slate-800">
            {isAnonymous ? (
              <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">{maskName(name)}</span>
            ) : name}
          </span>
        </div>
      )}
      {phone && (
        <div className="flex items-center justify-between">
          <span className="text-base text-slate-500">Phone</span>
          <span className="text-base font-medium text-slate-800">
            {isAnonymous ? (
              <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">{maskPhone(phone)}</span>
            ) : phone}
          </span>
        </div>
      )}
      {email && (
        <div className="flex items-center justify-between">
          <span className="text-base text-slate-500">Email</span>
          <span className="text-base font-medium text-slate-800">
            {isAnonymous ? (
              <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">{maskEmail(email)}</span>
            ) : email}
          </span>
        </div>
      )}
      {isAnonymous && (
        <div className="mt-2 pt-2 border-t border-slate-100">
          <p className="text-base text-purple-600 flex items-center gap-1">
            <span>??</span> Anonymous mode is active
          </p>
        </div>
      )}
    </div>
  );
}


