import React, { useState } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import ConsentModal from '../privacy/ConsentModal';

const CONSULT_ROUTES = ['/video', '/audio', '/chat', '/message'];

// Create a context to communicate step from VideoPage to Layout
export const ConsultationStepContext = React.createContext(null);

export function useConsultationStep() {
  return React.useContext(ConsultationStepContext);
}

export default function ConsultationLayout() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const step = searchParams.get('step');
  const [currentStep, setCurrentStep] = useState('landing');
  const isActiveConsult = CONSULT_ROUTES.includes(location.pathname) && step && step !== 'select';

  // Hide navbar and footer during video/audio call
  const hideNavbar = (location.pathname === '/video' || location.pathname === '/audio') && currentStep === 'call';
  const hideFooter = (location.pathname === '/video' || location.pathname === '/audio') && currentStep !== 'landing' && currentStep !== 'completed';

  return (
    <ConsultationStepContext.Provider value={{ currentStep, setCurrentStep }}>
      <div className="min-h-screen flex flex-col bg-slate-50">
        {!hideNavbar && <Navbar />}
        <main className="flex-1">
          <Outlet />
        </main>
        {!isActiveConsult && !hideFooter && <Footer />}
        <ConsentModal />
      </div>
    </ConsultationStepContext.Provider>
  );
}
