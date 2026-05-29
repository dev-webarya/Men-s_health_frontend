import { useEffect, useMemo, useState } from 'react';
import {
  archiveDoctorNotification,
  clearDoctorNotifications,
  getDoctorConsultationRequests,
  getDoctorNotifications,
  getDoctorRequestStats,
  markAllDoctorNotificationsRead,
  markDoctorNotificationRead,
  markDoctorRequestAccepted,
  markDoctorRequestDeclined,
  subscribeDoctorConsultationRequests,
  updateDoctorConsultationRequest,
} from '../services/doctorConsultationStore';

export function useDoctorConsultationRequests() {
  const [requests, setRequests] = useState(() => getDoctorConsultationRequests());

  useEffect(() => {
    return subscribeDoctorConsultationRequests(setRequests);
  }, []);

  const notifications = useMemo(() => getDoctorNotifications(requests), [requests]);
  const stats = useMemo(() => getDoctorRequestStats(requests), [requests]);

  const refresh = () => setRequests(getDoctorConsultationRequests());

  return {
    requests,
    notifications,
    stats,
    refresh,
    acceptRequest: (id) => {
      markDoctorRequestAccepted(id);
      refresh();
    },
    declineRequest: (id) => {
      markDoctorRequestDeclined(id);
      refresh();
    },
    updateRequest: (id, updates) => {
      updateDoctorConsultationRequest(id, updates);
      refresh();
    },
    markNotificationRead: (id) => {
      markDoctorNotificationRead(id);
      refresh();
    },
    archiveNotification: (id) => {
      archiveDoctorNotification(id);
      refresh();
    },
    markAllNotificationsRead: () => {
      markAllDoctorNotificationsRead();
      refresh();
    },
    clearNotifications: () => {
      clearDoctorNotifications();
      refresh();
    },
  };
}
