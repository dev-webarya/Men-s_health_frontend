import React, { useState } from 'react';

const mockTemplates = [
  { id: 1, name: 'Consultation Booked', channel: 'SMS + Email', active: true, message: 'Your {type} consultation with {doctor} is confirmed for {date}.' },
  { id: 2, name: 'Doctor Assigned', channel: 'Push + Email', active: true, message: 'Dr. {doctor} has been assigned to your consultation.' },
  { id: 3, name: 'Follow-up Reminder', channel: 'SMS', active: false, message: 'Reminder: Follow-up consultation is due in {days} days.' },
];

export default function AdminNotifications() {
  const [templates, setTemplates] = useState(mockTemplates);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('all');
  const [sent, setSent] = useState(false);

  const toggleTemplate = (id) => {
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, active: !t.active } : t));
  };

  const handleSend = () => {
    if (!message.trim()) return;
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setMessage('');
    }, 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Notifications Management</h1>
        <p className="text-slate-500 text-base">Send system notifications and manage templates</p>
      </div>

      {/* Send Notification */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Send System Notification</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Target Audience</label>
            <select
              value={target}
              onChange={e => setTarget(e.target.value)}
              className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
            >
              <option value="all">All Users</option>
              <option value="patients">All Patients</option>
              <option value="doctors">All Doctors</option>
              <option value="pending">Pending Verification Users</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Message</label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Enter notification message..."
              rows={4}
              className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSend}
              disabled={!message.trim()}
              className="bg-purple-600 text-white px-6 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700 disabled:opacity-50"
            >
              Send Notification
            </button>
            {sent && <span className="text-emerald-600 text-sm">✓ Notification sent!</span>}
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Notification Templates</h3>
        <div className="space-y-4">
          {templates.map(t => (
            <div key={t.id} className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="font-semibold text-slate-800">{t.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${t.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                      {t.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-1">Channel: {t.channel}</p>
                  <p className="text-sm text-slate-600 font-mono bg-white px-3 py-2 rounded-lg">{t.message}</p>
                </div>
                <button
                  onClick={() => toggleTemplate(t.id)}
                  className={`text-sm px-3 py-1.5 rounded-lg ${t.active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                >
                  {t.active ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
