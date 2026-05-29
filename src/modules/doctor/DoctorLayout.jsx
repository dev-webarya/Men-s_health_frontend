import React, { useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { useAuth } from '../../context/AuthContext';
import { doctorApi } from '../../apis/backendEndpoints';
import {
  countOpenFollowups,
  countPendingRequests,
  countUnreadNotifications,
} from '../../utils/doctorPanelData';

const baseDoctorNav = [
  { to: '/doctor/dashboard', end: true, label: 'Dashboard' },
  { to: '/doctor/instant-requests', label: 'Instant Requests', badgeKey: 'pendingCount', badgeColor: 'bg-red-100 text-red-700' },
  { to: '/doctor/consultations', label: 'Consultations' },
  { to: '/doctor/patients',      label: 'Patients' },
  { to: '/doctor/prescriptions', label: 'Prescriptions' },
  { to: '/doctor/follow-ups',    label: 'Follow-ups',         badgeKey: 'followupsDue', badgeColor: 'bg-orange-100 text-orange-700' },
  { to: '/doctor/availability',  label: 'Availability' },
  { to: '/doctor/earnings',      label: 'Earnings' },
  { to: '/doctor/notifications', label: 'Notifications',      badgeKey: 'unreadNotifications', badgeColor: 'bg-purple-100 text-purple-700' },
  { to: '/doctor/profile-verification', label: 'Profile & Verification' },
];

export default function DoctorLayout() {
  const { isAuthenticated, isDoctor } = useAuth();
  const [sidebarCounts, setSidebarCounts] = useState({
    pendingCount: 0,
    followupsDue: 0,
    unreadNotifications: 0,
  });

  useEffect(() => {
    if (!isAuthenticated || !isDoctor) return undefined;
    let mounted = true;
    const loadSidebarCounts = async () => {
      const [requestsResult, followupsResult, notificationsResult] = await Promise.allSettled([
        doctorApi.getRequests({ type: 'All', status: 'all' }),
        doctorApi.getFollowUps({ tab: 'All' }),
        doctorApi.getNotifications({ filter: 'all' }),
      ]);

      if (!mounted) return;

      const requestsData = requestsResult.status === 'fulfilled' ? requestsResult.value : null;
      const followupsData = followupsResult.status === 'fulfilled' ? followupsResult.value : null;
      const notificationsData = notificationsResult.status === 'fulfilled' ? notificationsResult.value : null;

      setSidebarCounts({
        pendingCount: countPendingRequests(requestsData),
        followupsDue: countOpenFollowups(followupsData),
        unreadNotifications: countUnreadNotifications(notificationsData),
      });
    };
    loadSidebarCounts();
    const timer = setInterval(loadSidebarCounts, 5000);
    window.addEventListener('focus', loadSidebarCounts);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener('focus', loadSidebarCounts);
    };
  }, [isAuthenticated, isDoctor]);

  if (!isAuthenticated) return <Navigate to="/doctor/login" replace />;
  if (!isDoctor) return <Navigate to="/doctor/login" replace />;

  const doctorNav = baseDoctorNav.map((item) => {
    if (!item.badgeKey) return item;
    const count = sidebarCounts[item.badgeKey] ?? 0;
    return { ...item, badge: count > 0 ? String(count) : null };
  });
  
  return (
    <PanelLayout navItems={doctorNav} role="doctor">
      <Outlet />
    </PanelLayout>
  );
}
