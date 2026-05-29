import React, { useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';
import { patientApi } from '../../apis/backendEndpoints';

export default function PatientLayout() {
  const { isAuthenticated, isPatient } = useAuth();
  const [pendingReminders, setPendingReminders] = useState(0);
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [pendingMessages, setPendingMessages] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !isPatient) return;

    patientApi.getReminders()
      .then((items) => {
        setPendingReminders((Array.isArray(items) ? items : []).filter(
          (item) => String(item.status || '').toLowerCase() === 'pending'
        ).length);
      })
      .catch(() => {});

    patientApi.getAppointments()
      .then((items) => {
        setUpcomingCount((Array.isArray(items) ? items : []).filter(
          (item) => String(item.status || '').toLowerCase() === 'upcoming'
        ).length);
      })
      .catch(() => {});

    patientApi.getMessageThreads()
      .then((items) => {
        setPendingMessages((Array.isArray(items) ? items : []).filter(
          (item) => String(item.status || '').toLowerCase() !== 'replied'
        ).length);
      })
      .catch(() => {});
  }, [isAuthenticated, isPatient]);

  const patientNav = [
    { to: '/patient', end: true, label: 'Dashboard' },
    {
      to: '/patient/appointments',
      label: 'Appointments',
      badge: upcomingCount ? String(upcomingCount) : undefined,
      badgeColor: 'bg-teal-100 text-teal-700',
    },
    {
      to: '/patient/messages',
      label: 'Messages',
      badge: pendingMessages ? String(pendingMessages) : undefined,
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    { to: '/patient/chat-history', label: 'Chat History' },
    {
      to: '/patient/reminders',
      label: 'Follow-Up Reminders',
      badge: pendingReminders ? String(pendingReminders) : undefined,
      badgeColor: 'bg-orange-100 text-orange-700',
    },
    { to: '/patient/prescriptions', label: 'Prescriptions' },
    { to: '/patient/profile', label: 'My Profile' },
    { to: '/patient/settings', label: 'Settings' },
  ];

  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!isPatient) return <Navigate to="/" replace />;
  return (
    <PanelLayout navItems={patientNav} role="patient">
      <Outlet />
    </PanelLayout>
  );
}

