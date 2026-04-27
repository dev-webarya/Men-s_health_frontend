import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';

const adminNav = [
  { to: '/admin', end: true, label: 'Dashboard' },
  { to: '/admin/patients', label: 'Patients', badge: '3', badgeColor: 'bg-blue-100 text-blue-700' },
  { to: '/admin/doctors', label: 'Doctors', badge: '2', badgeColor: 'bg-emerald-100 text-emerald-700' },
  { to: '/admin/consultations', label: 'Consultations' },
  { to: '/admin/messages', label: 'Messages', badge: '5', badgeColor: 'bg-orange-100 text-orange-700' },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/ratings', label: 'Ratings' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/profile', label: 'My Profile' },
];

export default function AdminLayout() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <PanelLayout navItems={adminNav} role="admin">
      <Outlet />
    </PanelLayout>
  );
}