import React, { createContext, useContext, useState } from 'react';

const ConsultationContext = createContext(null);

export function ConsultationProvider({ children }) {
  const [consultationType, setConsultationType] = useState(null);
  const [consultationMode, setConsultationMode] = useState('instant'); // instant | scheduled
  const [formData, setFormData] = useState({
    age: '', gender: '', mobile: '', email: '', problem: '', anonymous: false,
  });
  const [step, setStep] = useState(1); // 1: form, 2: selection, 3: consultation

  const updateFormData = (updates) => setFormData(prev => ({ ...prev, ...updates }));
  const resetConsultation = () => {
    setConsultationType(null);
    setConsultationMode('instant');
    setFormData({ age: '', gender: '', mobile: '', email: '', problem: '', anonymous: false });
    setStep(1);
  };

  return (
    <ConsultationContext.Provider value={{
      consultationType, setConsultationType,
      consultationMode, setConsultationMode,
      formData, updateFormData,
      step, setStep,
      resetConsultation,
    }}>
      {children}
    </ConsultationContext.Provider>
  );
}

export function useConsultation() {
  const ctx = useContext(ConsultationContext);
  if (!ctx) throw new Error('useConsultation must be used within ConsultationProvider');
  return ctx;
}

export default ConsultationContext;


