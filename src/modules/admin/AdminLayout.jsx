import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../apis/backendEndpoints';

const adminNav = [
  { to: '/admin', end: true, label: 'Dashboard' },
  { to: '/admin/patients', label: 'Patients', badgeColor: 'bg-blue-100 text-blue-700' },
  { to: '/admin/doctors', label: 'Doctors', badgeColor: 'bg-emerald-100 text-emerald-700' },
  { to: '/admin/consultations', label: 'Consultations' },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/ratings', label: 'Ratings' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/profile', label: 'My Profile' },
];

export default function AdminLayout() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [pendingCounts, setPendingCounts] = useState({ patients: null, doctors: null });

  const fetchVerificationCounts = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    try {
      const [patients, doctors] = await Promise.all([
        adminApi.getPatientVerifications({ status_filter: 'pending' }),
        adminApi.getDoctorVerifications({ status_filter: 'pending' }),
      ]);
      setPendingCounts({
        patients: patients?.stats?.pending ?? patients?.users?.length ?? 0,
        doctors: doctors?.stats?.pending ?? doctors?.users?.length ?? 0,
      });
    } catch {
      setPendingCounts({ patients: null, doctors: null });
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    fetchVerificationCounts();
    if (typeof window === 'undefined') return undefined;
    window.addEventListener('admin-verification-updated', fetchVerificationCounts);
    return () => window.removeEventListener('admin-verification-updated', fetchVerificationCounts);
  }, [fetchVerificationCounts]);

  const navItems = adminNav.map(item => {
    if (item.to === '/admin/patients') {
      return { ...item, badge: pendingCounts.patients === null ? '' : String(pendingCounts.patients) };
    }
    if (item.to === '/admin/doctors') {
      return { ...item, badge: pendingCounts.doctors === null ? '' : String(pendingCounts.doctors) };
    }
    return item;
  });

  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <PanelLayout navItems={navItems} role="admin">
      <Outlet />
    </PanelLayout>
  );
}
