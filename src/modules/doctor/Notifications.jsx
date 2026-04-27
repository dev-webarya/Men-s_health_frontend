import React, { useState } from 'react';
import { 
  Bell, CheckCircle, Clock, Calendar, User, MessageSquare, 
  Phone, Video, Pill, DollarSign, Star, AlertCircle, X,
  Settings, Trash2, Archive, MoreVertical, ChevronRight
} from 'lucide-react';

// ============================================================================
// MOCK NOTIFICATIONS DATA
// ============================================================================
const NOTIFICATIONS = [
  {
    id: 1,
    type: 'consultation',
    subtype: 'new_request',
    title: 'New Chat Consultation Request',
    message: 'User4729 has requested a chat consultation for Erectile Dysfunction',
    details: 'Patient age: 32 | Preferred language: English | Urgency: Medium',
    time: '2 min ago',
    isRead: false,
    action: 'Accept',
    actionLink: '/doctor/requests',
    icon: MessageSquare,
    iconColor: 'bg-teal-100 text-teal-700',
  },
  {
    id: 2,
    type: 'consultation',
    subtype: 'waiting',
    title: 'Patient in Waiting Room',
    message: 'User8822 is waiting for your video consultation',
    details: 'Scheduled for: 11:30 AM | Concern: Testosterone & Energy',
    time: '5 min ago',
    isRead: false,
    action: 'Join Now',
    actionLink: '/doctor/ongoing',
    icon: Video,
    iconColor: 'bg-blue-100 text-blue-700',
  },
  {
    id: 3,
    type: 'message',
    subtype: 'new_message',
    title: 'New Message from Patient',
    message: 'User1234 replied to your consultation thread',
    details: 'Hair Loss consultation follow-up',
    time: '15 min ago',
    isRead: false,
    action: 'Reply',
    actionLink: '/doctor/messages',
    icon: MessageSquare,
    iconColor: 'bg-indigo-100 text-indigo-700',
  },
  {
    id: 4,
    type: 'followup',
    subtype: 'due',
    title: 'Follow-up Due Today',
    message: 'Follow-up with User5566 is scheduled for today',
    details: 'Performance Anxiety | Preferred: Video | Notes: Check behavioral progress',
    time: '30 min ago',
    isRead: true,
    action: 'View',
    actionLink: '/doctor/followups',
    icon: Calendar,
    iconColor: 'bg-amber-100 text-amber-700',
  },
  {
    id: 5,
    type: 'prescription',
    subtype: 'refill',
    title: 'Prescription Refill Request',
    message: 'User7891 requested a refill for Sildenafil 50mg',
    details: 'Original prescription: Apr 6, 2026 | 5 days remaining',
    time: '1 hr ago',
    isRead: true,
    action: 'Review',
    actionLink: '/doctor/prescriptions',
    icon: Pill,
    iconColor: 'bg-purple-100 text-purple-700',
  },
  {
    id: 6,
    type: 'payment',
    subtype: 'earnings',
    title: 'Earnings Credited',
    message: '₹2,450 has been credited to your account',
    details: '4 consultations | Settlement ID: #SET-789456',
    time: '3 hrs ago',
    isRead: true,
    action: 'View',
    actionLink: '/doctor/earnings',
    icon: DollarSign,
    iconColor: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 7,
    type: 'rating',
    subtype: 'new_review',
    title: 'New 5-Star Review',
    message: 'User9900 rated your consultation 5 stars',
    details: '"Excellent doctor, very understanding and helpful"',
    time: '5 hrs ago',
    isRead: true,
    action: 'View',
    actionLink: '/doctor/profile',
    icon: Star,
    iconColor: 'bg-yellow-100 text-yellow-700',
  },
  {
    id: 8,
    type: 'system',
    subtype: 'reminder',
    title: 'Complete Your Profile',
    message: 'Your profile is 85% complete. Add your availability schedule.',
    details: 'Complete profile to get more consultation requests',
    time: '1 day ago',
    isRead: true,
    action: 'Update',
    actionLink: '/doctor/schedule',
    icon: AlertCircle,
    iconColor: 'bg-orange-100 text-orange-700',
  },
];

// ============================================================================
// FILTER CONFIG
// ============================================================================
const FILTERS = [
  { key: 'all', label: 'All Notifications', count: null },
  { key: 'unread', label: 'Unread', count: 3 },
  { key: 'consultation', label: 'Consultations', count: null },
  { key: 'message', label: 'Messages', count: null },
  { key: 'payment', label: 'Payments', count: null },
];

// ============================================================================
// NOTIFICATION ITEM COMPONENT
// ============================================================================
function NotificationItem({ notification, onMarkRead, onDelete }) {
  const [showActions, setShowActions] = useState(false);
  const Icon = notification.icon;

  return (
    <div 
      className={`relative p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors ${
        !notification.isRead ? 'bg-blue-50/30' : ''
      }`}
    >
      <div className="flex gap-3">
        {/* Icon */}
        <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${notification.iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-800">{notification.title}</h4>
                {!notification.isRead && (
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                )}
              </div>
              <p className="text-sm text-slate-600 mt-0.5">{notification.message}</p>
              <p className="text-xs text-slate-500 mt-1">{notification.details}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {notification.time}
                </span>
                {!notification.isRead && (
                  <button 
                    onClick={() => onMarkRead(notification.id)}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col items-end gap-2">
              <div className="relative">
                <button 
                  onClick={() => setShowActions(!showActions)}
                  className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                
                {showActions && (
                  <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10">
                    <button 
                      onClick={() => { onDelete(notification.id); setShowActions(false); }}
                      className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                    <button 
                      onClick={() => { setShowActions(false); }}
                      className="w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Archive className="w-4 h-4" />
                      Archive
                    </button>
                  </div>
                )}
              </div>

              <a 
                href={notification.actionLink}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg font-medium whitespace-nowrap"
              >
                {notification.action}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN NOTIFICATIONS COMPONENT
// ============================================================================
export default function DoctorNotifications() {
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const [filter, setFilter] = useState('all');
  const [selectedNotification, setSelectedNotification] = useState(null);

  // Filter notifications
  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.isRead;
    return n.type === filter;
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const consultationCount = notifications.filter(n => n.type === 'consultation' && !n.isRead).length;
  const messageCount = notifications.filter(n => n.type === 'message' && !n.isRead).length;

  // Mark as read
  const handleMarkRead = (id) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, isRead: true } : n
    ));
  };

  // Mark all as read
  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  // Delete notification
  const handleDelete = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Clear all
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all notifications?')) {
      setNotifications([]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Notifications</h1>
          <p className="text-slate-500 text-xs sm:text-sm">
            {unreadCount > 0 && <span className="text-blue-600 font-semibold">{unreadCount} unread </span>}
            · {notifications.length} total
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button 
              onClick={handleMarkAllRead}
              className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg border border-emerald-200"
            >
              <CheckCircle className="w-4 h-4 inline mr-1" />
              Mark all read
            </button>
          )}
          <button 
            onClick={handleClearAll}
            className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
          >
            <Trash2 className="w-4 h-4 inline mr-1" />
            Clear all
          </button>
        </div>
      </div>

      {/* Notification Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'New Requests', value: consultationCount, icon: MessageSquare, color: 'bg-teal-100 text-teal-700' },
          { label: 'Unread Messages', value: messageCount, icon: User, color: 'bg-blue-100 text-blue-700' },
          { label: 'Follow-ups Due', value: 2, icon: Calendar, color: 'bg-amber-100 text-amber-700' },
          { label: 'Total Unread', value: unreadCount, icon: Bell, color: 'bg-purple-100 text-purple-700' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-lg border border-slate-200 p-3 flex items-center gap-3">
            <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center ${stat.color}`}>
              <stat.icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-[10px] sm:text-xs text-slate-500">{stat.label}</p>
              <p className="text-base sm:text-lg font-bold text-slate-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              filter === f.key 
                ? 'bg-emerald-600 text-white' 
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            {f.label}
            {f.count !== null && f.count > 0 && (
              <span className="ml-1.5 bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full text-xs">
                {f.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredNotifications.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium text-slate-500">No notifications</p>
            <p className="text-sm">You're all caught up!</p>
          </div>
        ) : (
          <div>
            {filteredNotifications.map(notification => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={handleMarkRead}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Notification Settings Hint */}
      <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
        <div className="flex items-start gap-3">
          <Settings className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-slate-700">Notification Preferences</p>
            <p className="text-sm text-slate-500">
              Customize how you receive notifications in your <a href="/doctor/settings" className="text-emerald-600 hover:underline">Settings</a>.
              You can choose email, SMS, or in-app notifications for different events.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
