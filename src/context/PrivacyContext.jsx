import React, { createContext, useContext, useState } from 'react';

const PrivacyContext = createContext(null);

export function PrivacyProvider({ children }) {
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const maskName = (name) => {
    if (!isAnonymous) return name;
    return 'User' + Math.floor(1000 + Math.random() * 9000);
  };

  const maskPhone = (phone) => {
    if (!isAnonymous || !phone) return phone;
    return '****' + phone.slice(-4);
  };

  const maskEmail = (email) => {
    if (!isAnonymous || !email) return email;
    const [local, domain] = email.split('@');
    return local[0] + '***@' + domain;
  };

  const toggleAnonymous = () => setIsAnonymous(prev => !prev);

  const giveConsent = () => {
    setConsentGiven(true);
    setShowConsentModal(false);
  };

  const requestConsent = () => setShowConsentModal(true);

  return (
    <PrivacyContext.Provider value={{
      isAnonymous, toggleAnonymous,
      consentGiven, showConsentModal,
      giveConsent, requestConsent, setShowConsentModal,
      maskName, maskPhone, maskEmail,
    }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const ctx = useContext(PrivacyContext);
  if (!ctx) throw new Error('usePrivacy must be used within PrivacyProvider');
  return ctx;
}

export default PrivacyContext;


