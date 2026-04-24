import React from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { usePrivacy } from '../../context/PrivacyContext';

export default function ConsentModal() {
  const { showConsentModal, setShowConsentModal, giveConsent } = usePrivacy();

  return (
    <Modal isOpen={showConsentModal} onClose={() => setShowConsentModal(false)} title="" hideClose size="md">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
          </svg>
        </div>
        <h2 className="text-base font-bold text-slate-800 mb-2">Your Privacy Matters</h2>
        <p className="text-slate-500 text-base">Before starting your consultation, please review our privacy terms.</p>
      </div>

      <div className="bg-slate-50 rounded-xl p-4 mb-5 space-y-3">
        {[
          { icon: '??', text: 'All consultations are completely private and encrypted end-to-end.' },
          { icon: '??', text: 'Your identity is never shared with any third party without your consent.' },
          { icon: '??', text: 'You can enable anonymous mode to hide your personal details from the doctor.' },
          { icon: '???', text: 'Your health records are stored securely and only accessible by you.' },
          { icon: '?', text: 'You can delete your data at any time from your account settings.' },
        ].map((item, i) => (
          <div key={i} className="flex items-start gap-3">
            <span className="text-base flex-shrink-0">{item.icon}</span>
            <p className="text-base text-slate-600">{item.text}</p>
          </div>
        ))}
      </div>

      <p className="text-base text-slate-400 text-center mb-5">
        By proceeding, you agree to our{' '}
        <a href="/privacy-policy" className="text-blue-600 hover:underline">Privacy Policy</a>
        {' '}and{' '}
        <a href="/terms" className="text-blue-600 hover:underline">Terms of Service</a>.
      </p>

      <div className="flex flex-col gap-2">
        <Button variant="primary" fullWidth onClick={giveConsent}>
          I Understand & Agree to Proceed
        </Button>
        <Button variant="ghost" fullWidth onClick={() => setShowConsentModal(false)}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}


