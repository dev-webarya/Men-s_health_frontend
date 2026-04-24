import React from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import ConsentModal from '../privacy/ConsentModal';

const CONSULT_ROUTES = ['/video', '/audio', '/chat', '/message'];

export default function MainLayout() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const step = searchParams.get('step');
  const isActiveConsult = CONSULT_ROUTES.includes(location.pathname) && step && step !== 'select';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {!isActiveConsult && <Footer />}
      <ConsentModal />
    </div>
  );
}


