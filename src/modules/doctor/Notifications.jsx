import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle,
  Clock,
  MessageSquare,
  MoreVertical,
  Phone,
  Settings,
  Trash2,
  User,
  Video,
} from 'lucide-react';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { doctorApi } from '../../apis/backendEndpoints';

const FILTERS = [
  { key: 'all', label: 'All Notifications' },
  { key: 'unread', label: 'Unread' },
  { key: 'consultation', label: 'Consultations' },
  { key: 'message', label: 'Messages' },
];

const ICONS = {
  chat: MessageSquare,
  message: MessageSquare,
  audio: Phone,
  video: Video,
  default: AlertCircle,
};

const ICON_COLORS = {
  chat: 'bg-teal-100 text-teal-700',
  message: 'bg-indigo-100 text-indigo-700',
  audio: 'bg-orange-100 text-orange-700',
  video: 'bg-blue-100 text-blue-700',
  default: 'bg-slate-100 text-slate-700',
};

function NotificationItem({ notification, onMarkRead, onArchive }) {
  const [showActions, setShowActions] = useState(false);
  const Icon = ICONS[notification.iconKey] || ICONS.default;
  const iconColor = ICON_COLORS[notification.iconKey] || ICON_COLORS.default;

  return (
    <div className={`relative border-b border-slate-100 p-4 transition-colors hover:bg-slate-50 ${!notification.isRead ? 'bg-blue-50/30' : ''}`}>
      <div className="flex gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-800">{notification.title}</h4>
                {!notification.isRead && <span className="h-2 w-2 rounded-full bg-blue-500" />}
              </div>
              <p className="mt-0.5 text-sm text-slate-600">{notification.message}</p>
              <p className="mt-1 text-xs text-slate-500">{notification.details}</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="h-3 w-3" />
                  {notification.time}
                </span>
                {!notification.isRead && (
                  <button
                    onClick={() => onMarkRead(notification.id)}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="relative">
                <button
                  onClick={() => setShowActions(value => !value)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {showActions && (
                  <div className="absolute right-0 top-full z-10 mt-1 w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                    <button
                      onClick={() => {
                        onArchive(notification.id);
                        setShowActions(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                    <button
                      onClick={() => {
                        onMarkRead(notification.id);
                        setShowActions(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                    >
                      <Archive className="h-4 w-4" />
                      Mark read
                    </button>
                  </div>
                )}
              </div>

              <Link
                to={notification.actionLink}
                onClick={() => onMarkRead(notification.id)}
                className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                {notification.action}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DoctorNotifications() {
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({ total: 0, unread: 0, consultation: 0, message: 0, waitingCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = () => {
    setLoading(true);
    setError('');
    doctorApi.getNotifications({ filter })
      .then((data) => {
        setNotifications((data.notifications || []).map(normalizeNotification));
        setStats({
          ...(data.stats || {}),
          unreadNotifications: data.unreadCount ?? data.stats?.unread ?? 0,
          waitingCount: data.stats?.waitingCount || 0,
        });
      })
      .catch((err) => {
        setNotifications([]);
        setStats({ total: 0, unread: 0, consultation: 0, message: 0, waitingCount: 0, unreadNotifications: 0 });
        setError(err.message || 'Unable to load notifications.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, [filter]);

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.isRead;
    if (filter === 'message') return notification.iconKey === 'message';
    return notification.type === filter;
  });
  const notificationPagination = usePagination(filteredNotifications, 10);

  const unreadCount = stats.unreadNotifications || stats.unread || 0;
  const consultationCount = stats.consultation ?? notifications.filter(notification => notification.type === 'consultation' && !notification.isRead).length;
  const messageCount = stats.message ?? notifications.filter(notification => notification.iconKey === 'message' && !notification.isRead).length;

  const markNotificationRead = async (id) => {
    await doctorApi.markNotificationRead(id);
    loadNotifications();
  };

  const archiveNotification = async (id) => {
    await doctorApi.deleteNotification(id);
    loadNotifications();
  };

  const markAllNotificationsRead = async () => {
    await doctorApi.markAllNotificationsRead();
    loadNotifications();
  };

  const clearNotifications = async () => {
    await doctorApi.clearNotifications();
    loadNotifications();
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all notifications?')) {
      clearNotifications();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Notifications</h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            {unreadCount > 0 && <span className="font-semibold text-blue-600">{unreadCount} unread </span>}
            {notifications.length} total
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-600 hover:bg-emerald-50 sm:px-3 sm:py-1.5 sm:text-sm"
            >
              <CheckCircle className="mr-1 inline h-4 w-4" />
              Mark all read
            </button>
          )}
          <button
            onClick={handleClearAll}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 sm:px-3 sm:py-1.5 sm:text-sm"
          >
            <Trash2 className="mr-1 inline h-4 w-4" />
            Clear all
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'New Requests', value: consultationCount, icon: MessageSquare, color: 'bg-teal-100 text-teal-700' },
          { label: 'Unread Messages', value: messageCount, icon: User, color: 'bg-blue-100 text-blue-700' },
          { label: 'Waiting Rooms', value: stats.waitingCount, icon: Calendar, color: 'bg-amber-100 text-amber-700' },
          { label: 'Total Unread', value: unreadCount, icon: Bell, color: 'bg-purple-100 text-purple-700' },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${stat.color}`}>
              <stat.icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <p className="text-[10px] text-slate-500 sm:text-xs">{stat.label}</p>
              <p className="text-base font-bold text-slate-800 sm:text-lg">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key)}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
              filter === item.key
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <Bell className="mx-auto mb-4 h-12 w-12 opacity-30" />
            <p className="text-lg font-medium text-slate-500">Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="py-10 text-center text-sm text-red-600">{error}</div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Bell className="mx-auto mb-4 h-12 w-12 opacity-30" />
            <p className="text-lg font-medium text-slate-500">No notifications</p>
            <p className="text-sm">You're all caught up.</p>
          </div>
        ) : (
          notificationPagination.paginatedItems.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkRead={markNotificationRead}
              onArchive={archiveNotification}
            />
          ))
        )}
        <Pagination {...notificationPagination} onPageChange={notificationPagination.setPage} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-start gap-3">
          <Settings className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <div>
            <p className="text-sm font-medium text-slate-700">Notification Preferences</p>
            <p className="text-sm text-slate-500">
              Notification feed is synced from the backend and can be updated from Settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function normalizeNotification(item) {
  const type = item.type || 'system';
  const subtype = item.subtype || item.iconKey || type;
  return {
    ...item,
    id: item.id || item._id,
    type,
    iconKey: item.iconKey || subtype || 'default',
    title: item.title || 'Notification',
    message: item.message || '',
    details: item.details || '',
    time: item.time || formatNotificationTime(item.created_at),
    isRead: Boolean(item.isRead ?? item.is_read),
    action: item.action || 'Open',
    actionLink: item.actionLink || item.action_link || '/doctor/dashboard',
  };
}

function formatNotificationTime(value) {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString('en-IN');
}
