import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';
import {
  FOLLOW_UP_REMINDERS,
  PATIENT_APPOINTMENTS,
  getStoredThreads,
} from './patientPanelData';

export default function PatientLayout() {
  const { isAuthenticated, isPatient } = useAuth();

  const upcomingCount = PATIENT_APPOINTMENTS.filter((item) => item.status === 'upcoming').length;
  const pendingMessages = getStoredThreads().filter((item) => item.status !== 'Replied').length;
  const pendingReminders = FOLLOW_UP_REMINDERS.filter((item) => item.status === 'Pending').length;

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
    { to: '/patient/reports', label: 'Reports' },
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



