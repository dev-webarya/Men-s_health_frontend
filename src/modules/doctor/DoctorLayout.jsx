import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';

const doctorNav = [
  { to: '/doctor', end: true, label: 'Dashboard' },
  { to: '/doctor/requests',      label: 'Instant Requests',    badge: '5', badgeColor: 'bg-red-100 text-red-700' },
  { to: '/doctor/ongoing',       label: 'Consultations' },
  { to: '/doctor/chat',          label: 'Chat Consultations', badge: '2', badgeColor: 'bg-teal-100 text-teal-700' },
  { to: '/doctor/completed',     label: 'Completed' },
  { to: '/doctor/prescriptions', label: 'Prescriptions' },
  { to: '/doctor/messages',      label: 'Messages',           badge: '3', badgeColor: 'bg-blue-100 text-blue-700' },
  { to: '/doctor/calls',         label: 'Audio & Video Calls' },
  { to: '/doctor/patients',      label: 'Patients' },
  { to: '/doctor/followups',     label: 'Follow-ups',         badge: '4', badgeColor: 'bg-orange-100 text-orange-700' },
  { to: '/doctor/schedule',      label: 'Availability' },
  { to: '/doctor/notifications', label: 'Notifications',      badge: '7', badgeColor: 'bg-purple-100 text-purple-700' },
  { to: '/doctor/profile',       label: 'Profile' },
];

export default function DoctorLayout() {
  const { isAuthenticated, isDoctor } = useAuth();
  if (!isAuthenticated) return <Navigate to="/doctor/login" replace />;
  if (!isDoctor) return <Navigate to="/doctor/login" replace />;
  return (
    <PanelLayout navItems={doctorNav} role="doctor">
      <Outlet />
    </PanelLayout>
  );
}


