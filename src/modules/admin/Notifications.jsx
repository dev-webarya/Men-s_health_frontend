import React, { useEffect, useState } from 'react';
import { adminApi } from '../../apis/backendEndpoints';
import { Pagination } from '../../components/common/Pagination';

// Privacy-focused notification templates
// All notifications are neutral to avoid exposing sensitive context on lock screens
const mockTemplates = [
  { 
    id: 1, 
    name: 'Booking Confirmation', 
    type: 'booking',
    channel: 'SMS + Email', 
    active: true, 
    neutral: true,
    message: 'Your appointment is confirmed. Please check the app for details.',
    detailedMessage: 'Your {type} consultation with {doctor} is confirmed for {date} at {time}. Please join 5 minutes before the scheduled time.'
  },
  { 
    id: 2, 
    name: 'Doctor Assigned', 
    type: 'booking',
    channel: 'Push + Email', 
    active: true, 
    neutral: true,
    message: 'A provider has been assigned to your request. Please check the app.',
    detailedMessage: 'Dr. {doctor} has been assigned to your consultation. You can now connect through the app.'
  },
  { 
    id: 3, 
    name: 'Consultation Reminder', 
    type: 'reminder',
    channel: 'SMS + Push', 
    active: true, 
    neutral: true,
    message: 'Reminder: You have an upcoming appointment. Please check the app.',
    detailedMessage: 'Your {type} consultation is scheduled in {time}. Please be ready to join.'
  },
  { 
    id: 4, 
    name: 'Follow-up Reminder', 
    type: 'reminder',
    channel: 'SMS', 
    active: true, 
    neutral: true,
    message: 'Follow-up reminder: Please check your app for important information.',
    detailedMessage: 'Your follow-up consultation is due. Please book your next appointment through the app.'
  },
  { 
    id: 5, 
    name: 'New Message', 
    type: 'message',
    channel: 'Push + Email', 
    active: true, 
    neutral: true,
    message: 'You have a new message. Please check the app to view.',
    detailedMessage: 'You have received a new message from your provider. Please check the secure messaging section.'
  },
  { 
    id: 6, 
    name: 'Prescription Ready', 
    type: 'booking',
    channel: 'Push + Email', 
    active: true, 
    neutral: true,
    message: 'Your prescription is ready. Please check the app to download.',
    detailedMessage: 'Your prescription has been generated and is available in your records section.'
  },
  { 
    id: 7, 
    name: 'Payment Successful', 
    type: 'booking',
    channel: 'Email', 
    active: true, 
    neutral: false,
    message: 'Payment received. Transaction ID: {transactionId}',
    detailedMessage: 'Your payment of ₹{amount} has been received. Transaction ID: {transactionId}'
  },
  { 
    id: 8, 
    name: 'Missed Consultation', 
    type: 'reminder',
    channel: 'SMS + Email', 
    active: true, 
    neutral: true,
    message: 'You missed your scheduled appointment. Please reschedule through the app.',
    detailedMessage: 'Your scheduled {type} consultation was missed. Please reschedule at your convenience.'
  },
];

export default function AdminNotifications() {
  const [templates, setTemplates] = useState([]);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('all');
  const [sent, setSent] = useState(false);
  const [neutralMode, setNeutralMode] = useState(true);
  const [selectedType, setSelectedType] = useState('all');
  const [notificationType, setNotificationType] = useState('system');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [templatesPage, setTemplatesPage] = useState(1);
  const [logsPage, setLogsPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const loadNotifications = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminApi.getNotifications({ type: selectedType, limit: 50 });
        if (!mounted) return;
        setTemplates(data?.templates || []);
        setLogs(data?.logs || []);
      } catch (err) {
        if (!mounted) return;
        setTemplates([]);
        setLogs([]);
        setError(err.message || 'Unable to load notifications');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadNotifications();
    return () => {
      mounted = false;
    };
  }, [selectedType]);

  const toggleTemplate = async (id) => {
    const current = templates.find(t => t.id === id);
    const nextActive = !current?.active;
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, active: nextActive } : t));
    try {
      const data = await adminApi.updateNotificationTemplate(id, { active: nextActive });
      if (data) setTemplates(prev => prev.map(t => t.id === id ? { ...t, ...data } : t));
    } catch (err) {
      setError(err.message || 'Unable to update notification template');
      setTemplates(prev => prev.map(t => t.id === id ? { ...t, active: current?.active } : t));
    }
  };

  const toggleNeutral = async (id) => {
    const current = templates.find(t => t.id === id);
    const nextNeutral = !current?.neutral;
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, neutral: nextNeutral } : t));
    try {
      const data = await adminApi.updateNotificationTemplate(id, { neutral: nextNeutral });
      if (data) setTemplates(prev => prev.map(t => t.id === id ? { ...t, ...data } : t));
    } catch (err) {
      setError(err.message || 'Unable to update notification template');
      setTemplates(prev => prev.map(t => t.id === id ? { ...t, neutral: current?.neutral } : t));
    }
  };

  const handleSend = async () => {
    if (!message.trim()) return;
    setLoading(true);
    setError('');
    try {
      const result = await adminApi.sendNotification({
        message: message.trim(),
        target,
        type: notificationType,
        channel: 'Push + Email',
        neutral: neutralMode,
      });
      if (result?.notification) setLogs(prev => [result.notification, ...prev]);
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setMessage('');
      }, 2500);
    } catch (err) {
      setError(err.message || 'Unable to send notification');
    } finally {
      setLoading(false);
    }
  };

  const filteredTemplates = selectedType === 'all' 
    ? templates 
    : templates.filter(t => t.type === selectedType);
  const paginatedTemplates = filteredTemplates.slice((templatesPage - 1) * itemsPerPage, templatesPage * itemsPerPage);
  const templatesTotalPages = Math.ceil(filteredTemplates.length / itemsPerPage);
  const displayLogs = logs;
  const paginatedLogs = displayLogs.slice((logsPage - 1) * itemsPerPage, logsPage * itemsPerPage);
  const logsTotalPages = Math.ceil(displayLogs.length / itemsPerPage);

  useEffect(() => {
    setTemplatesPage(1);
  }, [selectedType]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Notifications Management</h1>
        <p className="text-slate-500 text-base">Configure neutral notifications for privacy protection</p>
      </div>
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Privacy Settings */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <span className="text-emerald-600 text-xl">🔒</span>
          <div className="flex-1">
            <p className="font-semibold text-emerald-800">Privacy-First Notification Policy</p>
            <p className="text-sm text-emerald-700 mt-1">
              All notifications are designed to be neutral and discreet. They avoid exposing sensitive health context 
              on lock screens, notification bars, or email previews. Recipients see a neutral message publicly, 
              with full details available only inside the secure app.
            </p>
          </div>
        </div>
      </div>

      {/* Send Notification */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Send System Notification</h3>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Target Audience</label>
              <select
                value={target}
                onChange={e => setTarget(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
              >
                <option value="all">All Users</option>
                <option value="patients">All Patients</option>
                <option value="doctors">All Doctors</option>
                <option value="clinics">All Clinics/Hospitals</option>
                <option value="pending">Pending Verification Users</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Notification Type</label>
              <select
                value={notificationType}
                onChange={e => setNotificationType(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
              >
                <option value="system">System Announcement</option>
                <option value="maintenance">Maintenance Alert</option>
                <option value="update">Feature Update</option>
                <option value="policy">Policy Change</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Message</label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Enter neutral notification message (avoid sensitive health details)..."
              rows={4}
              className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
            <p className="text-xs text-slate-400 mt-1">
              💡 Tip: Keep messages neutral. Avoid mentioning specific health conditions, doctor names, or consultation types in broadcast notifications.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSend}
              disabled={!message.trim() || loading}
              className="bg-purple-600 text-white px-6 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Notification'}
            </button>
            {sent && <span className="text-emerald-600 text-sm">✓ Notification sent!</span>}
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800">Notification Templates</h3>
          <select 
            value={selectedType}
            onChange={e => setSelectedType(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
          >
            <option value="all">All Types</option>
            <option value="booking">Booking Alerts</option>
            <option value="reminder">Reminder Alerts</option>
            <option value="message">Message Alerts</option>
          </select>
        </div>
        <div className="space-y-4">
          {paginatedTemplates.map(t => (
            <div key={t.id} className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <p className="font-semibold text-slate-800">{t.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${t.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                      {t.active ? 'Active' : 'Inactive'}
                    </span>
                    {t.neutral && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                        Neutral
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                      t.type === 'booking' ? 'bg-purple-100 text-purple-700' :
                      t.type === 'reminder' ? 'bg-orange-100 text-orange-700' :
                      'bg-cyan-100 text-cyan-700'
                    }`}>
                      {t.type}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-1">Channel: {t.channel}</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-slate-400">Public/Lock Screen Message:</p>
                      <p className="text-sm text-slate-600 font-mono bg-white px-3 py-2 rounded-lg">{t.message}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">In-App Detailed Message:</p>
                      <p className="text-sm text-slate-500 font-mono bg-slate-100 px-3 py-2 rounded-lg">{t.detailedMessage}</p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => toggleTemplate(t.id)}
                    className={`text-sm px-3 py-1.5 rounded-lg ${t.active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                  >
                    {t.active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => toggleNeutral(t.id)}
                    className={`text-xs px-3 py-1.5 rounded-lg ${t.neutral ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                  >
                    {t.neutral ? 'Neutral: ON' : 'Neutral: OFF'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Pagination
          currentPage={templatesPage}
          totalPages={templatesTotalPages}
          onPageChange={setTemplatesPage}
          itemsPerPage={itemsPerPage}
          totalItems={filteredTemplates.length}
        />
      </div>

      {/* Notification Log */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Recent Notifications</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Time</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Audience</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Channel</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-600">
                    {log.time && String(log.time).includes('T') ? new Date(log.time).toLocaleString('en-IN') : log.time}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{log.type}</td>
                  <td className="px-4 py-3 text-slate-600">{log.audience}</td>
                  <td className="px-4 py-3 text-slate-600">{log.channel}</td>
                  <td className="px-4 py-3"><span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">{log.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={logsPage}
          totalPages={logsTotalPages}
          onPageChange={setLogsPage}
          itemsPerPage={itemsPerPage}
          totalItems={displayLogs.length}
        />
      </div>
    </div>
  );
}
