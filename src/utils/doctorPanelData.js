export const ACTIVE_CONSULTATION_STATUSES = new Set([
  'active',
  'provider_assigned',
  'in_waiting_room',
  'awaiting_doctor_reply',
  'awaiting_patient_reply',
]);

export const PENDING_REQUEST_STATUSES = new Set([
  'created',
  'awaiting_payment',
  'scheduled',
  'in_waiting_room',
]);

export const OPEN_FOLLOWUP_STATUSES = new Set([
  'scheduled',
  'due_soon',
  'overdue',
  'pending',
  'recommended',
]);

export function getResponseList(data, keys) {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  if (Array.isArray(data)) return data;
  return [];
}

export function normalizeStatus(value, fallback = 'scheduled') {
  const status = String(value || fallback).toLowerCase();
  if (['started', 'in_progress'].includes(status)) return 'active';
  if (status === 'waiting') return 'in_waiting_room';
  if (['closed', 'done'].includes(status)) return 'completed';
  return status;
}

export function countPendingRequests(data) {
  const requests = getResponseList(data, ['requests', 'consultationRequests', 'consultations', 'items', 'data']);
  // Only count actual items, don't use stats fallback
  return requests.filter((request) => PENDING_REQUEST_STATUSES.has(normalizeStatus(request.status, 'created'))).length;
}

export function countOpenFollowups(data) {
  const followups = getResponseList(data, ['followUps', 'followups', 'follow_ups', 'items', 'data']);
  // Only count actual items, don't use stats fallback
  return followups.filter((followup) => OPEN_FOLLOWUP_STATUSES.has(normalizeStatus(followup.status))).length;
}

export function countUnreadNotifications(data) {
  // Only return actual unread count if available, otherwise 0
  const notifications = getResponseList(data, ['notifications', 'items', 'data']);
  if (notifications.length) {
    return notifications.filter((notif) => notif.read === false || notif.unread === true).length;
  }
  return Number(data?.unreadCount ?? 0) || 0;
}