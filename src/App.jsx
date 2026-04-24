import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PrivacyProvider } from './context/PrivacyContext';
import { ConsultationProvider } from './context/ConsultationContext';
import { ConsultationRatingProvider } from './context/ConsultationRatingContext';
import AppRoutes from './routes';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PrivacyProvider>
          <ConsultationRatingProvider>
            <ConsultationProvider>
              <AppRoutes />
            </ConsultationProvider>
          </ConsultationRatingProvider>
        </PrivacyProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;


