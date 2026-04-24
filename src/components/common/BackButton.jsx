import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

const STEP_FLOW = {
  landing: null,
  assign: 'landing',
  booking: 'assign',
  patientInfo: 'booking',
  patientDetails: 'landing',
  phoneVerification: 'landing',
  doctorSelection: 'patientInfo',
  payment: 'doctorSelection',
  consultation: 'payment',
  call: 'booking',
  chat: 'booking',
  completed: 'consultation',
};

export default function BackButton({ show = true, className = '' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentStep = searchParams.get('step') || 'landing';
  const previousStep = STEP_FLOW[currentStep];

  if (!show || currentStep === 'landing' || !previousStep) {
    return null;
  }

  const handleBack = () => {
    if (previousStep === 'landing') {
      navigate('/');
    } else {
      searchParams.set('step', previousStep);
      navigate(`?${searchParams.toString()}`, { replace: false });
    }
  };

  return (
    <button
      onClick={handleBack}
      className={`inline-flex items-center gap-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 px-3 py-2 rounded-lg transition-colors ${className}`}
      title="Go back"
    >
      <ChevronLeft className="w-5 h-5" />
      <span className="text-base font-medium">Back</span>
    </button>
  );
}
