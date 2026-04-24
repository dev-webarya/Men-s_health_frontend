import React from 'react';
import { Outlet } from 'react-router-dom';
import ConsentModal from '../privacy/ConsentModal';

export default function ConsultationFullLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <main className="flex-1">
        <Outlet />
      </main>
      <ConsentModal />
    </div>
  );
}
